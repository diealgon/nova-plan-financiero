/** Tests de la capa de datos: importación del Excel, nova.json, historial y variantes. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import fixture from '../engine/__fixtures__/excel-original.json';
import { SUPUESTOS_NUEVOS_DEFECTO } from '../engine/modelo/defectos';
import { calcular } from '../engine/modelo/motor';
import { FILA_SUPUESTO } from '../engine/legacy/supuestos';
import {
  cambiar, cambiarMeta, congelarPresupuesto, crearVariante, ErrorArchivo, escenario, parsear, serializar,
  type ArchivoNova,
} from './archivo';
import { CAMPOS } from './catalogo';
import { importarExcel } from './importarExcel';

const RUTA_EXCEL = fileURLToPath(new URL('../../../Modelo-financiero_escenario-base.xlsx', import.meta.url));
let archivo: ArchivoNova;
let avisos: string[];

beforeAll(async () => {
  const r = await importarExcel(readFileSync(RUTA_EXCEL), 'Modelo-financiero_escenario-base.xlsx');
  archivo = r.archivo;
  avisos = r.avisos;
});

describe('Importar el Excel', () => {
  it('lee todos los supuestos con los mismos valores que el Excel', () => {
    for (const [campo, fila] of Object.entries(FILA_SUPUESTO)) {
      expect(archivo.presupuesto.supuestos[campo as keyof typeof FILA_SUPUESTO], campo)
        .toBe((fixture.supuestos as Record<string, number>)[String(fila)]);
    }
  });
  it('lee las 36 altas y las amplía a 120 meses', () => {
    expect(archivo.presupuesto.plan.altas.slice(1, 37)).toEqual(fixture.altasBase);
    expect(archivo.presupuesto.plan.altas.length).toBe(121);
  });
  it('lee las notas y la marca "a confirmar" (fondo amarillo)', () => {
    expect(archivo.metaSupuestos.cuotaEstandar?.nota).toContain('44,99');
    expect(archivo.metaSupuestos.tipoInteres?.estado).toBe('a-confirmar');
    expect(archivo.metaSupuestos.aforoFranja?.estado).toBe('confirmado');
  });
  it('avisa de las decisiones que cambian el significado de los datos', () => {
    expect(avisos.join(' ')).toMatch(/alquiler/i);
  });
  it('el proyecto importado calcula 10 años', () => {
    expect(calcular(escenario(archivo)).horizonte).toBe(120);
  });
});

describe('Catálogo', () => {
  it('describe todos los supuestos (sin huecos ni duplicados)', () => {
    const claves = new Set([...Object.keys(FILA_SUPUESTO), ...Object.keys(SUPUESTOS_NUEVOS_DEFECTO)]);
    const enCatalogo = CAMPOS.map((c) => c.clave as string);
    expect(new Set(enCatalogo).size).toBe(enCatalogo.length);
    expect([...claves].filter((c) => !enCatalogo.includes(c))).toEqual([]);
  });
});

describe('nova.json', () => {
  it('guardar y abrir devuelve lo mismo', () => {
    expect(parsear(serializar(archivo))).toEqual(archivo);
  });
  it('completa campos que falten (ficheros antiguos)', () => {
    const viejo = JSON.parse(serializar(archivo));
    delete viejo.presupuesto.supuestos.confortPunta;
    delete viejo.umbrales;
    const a = parsear(JSON.stringify(viejo));
    expect(a.presupuesto.supuestos.confortPunta).toBe(0.75);
    expect(a.umbrales.dscr).toEqual([1.5, 1.2]);
  });
  it('rechaza ficheros que no son de NOVA', () => {
    expect(() => parsear('{"hola":1}')).toThrow(ErrorArchivo);
    expect(() => parsear('no json')).toThrow(ErrorArchivo);
  });
});

describe('Historial y variantes', () => {
  it('cada cambio guarda fecha, valor anterior y origen', () => {
    const a = cambiar(archivo, 'presupuesto', 'supuestos.cuotaEstandar', 46.99, 'Dato de Víctor 21/10/2026');
    expect(a.presupuesto.supuestos.cuotaEstandar).toBe(46.99);
    expect(archivo.presupuesto.supuestos.cuotaEstandar).toBe(44.99); // inmutable
    const c = a.historial[a.historial.length - 1];
    expect(c).toMatchObject({ campo: 'supuestos.cuotaEstandar', anterior: 44.99, nuevo: 46.99, origen: 'Dato de Víctor 21/10/2026' });
    expect(Date.parse(c.fecha)).not.toBeNaN();
  });
  it('cambia un mes del plan', () => {
    const a = cambiar(archivo, 'presupuesto', 'plan.altas.14', 9, 'Plan mensual');
    expect(a.presupuesto.plan.altas[14]).toBe(9);
    expect(a.presupuesto.plan.altas[15]).toBe(archivo.presupuesto.plan.altas[15]);
  });
  it('cambiar al mismo valor no ensucia el historial', () => {
    expect(cambiar(archivo, 'presupuesto', 'supuestos.cuotaEstandar', 44.99, 'x').historial.length).toBe(archivo.historial.length);
  });
  it('las variantes solo guardan diferencias y no tocan el Presupuesto', () => {
    expect(escenario(archivo, 'pesimista').supuestos.factorAltas).toBe(0.7);
    expect(escenario(archivo, 'estres-euribor').supuestos.tipoInteres).toBe(0.055);
    let a = crearVariante(archivo, 'Apertura en junio');
    a = cambiar(a, 'apertura-en-junio', 'supuestos.aperturaMes', 6, 'Simulación');
    expect(escenario(a, 'apertura-en-junio').supuestos.aperturaMes).toBe(6);
    expect(escenario(a).supuestos.aperturaMes).toBe(3);
    expect(a.variantes.find((v) => v.id === 'apertura-en-junio')!.supuestos).toEqual({ aperturaMes: 6 });
  });
  it('cambiar un mes del plan en una variante guarda la serie completa', () => {
    const a = cambiar(archivo, 'pesimista', 'plan.altas.14', 3, 'Plan mensual');
    const altas = escenario(a, 'pesimista').plan.altas;
    expect(altas.length).toBe(121);
    expect(altas[14]).toBe(3);
    expect(altas[13]).toBe(archivo.presupuesto.plan.altas[13]);
    expect(escenario(a).plan.altas[14]).toBe(archivo.presupuesto.plan.altas[14]);
  });
  it('notas y estado de cada supuesto, con historial', () => {
    const a = cambiarMeta(archivo, 'tipoInteres', { estado: 'confirmado', nota: 'Confirmado por el banco' }, 'Víctor');
    expect(a.metaSupuestos.tipoInteres).toMatchObject({ estado: 'confirmado', nota: 'Confirmado por el banco' });
    expect(a.historial[a.historial.length - 1].campo).toBe('meta.tipoInteres');
  });
  it('con el Presupuesto congelado no se puede cambiar', () => {
    const a = congelarPresupuesto(archivo);
    expect(() => cambiar(a, 'presupuesto', 'supuestos.cuotaEstandar', 50, 'x')).toThrow(ErrorArchivo);
  });
});

import inicial from './proyecto-inicial.json';
import { crearAlmacen } from './almacen';

describe('Almacén de la app', () => {
  it('arranca con el proyecto inicial (generado del Excel) y calcula', () => {
    const al = crearAlmacen(parsear(JSON.stringify(inicial)), { autoguardadoMs: 0 });
    const { r } = al.calculo();
    expect(r.horizonte).toBe(120);
    expect(al.obtener().sinGuardar).toBe(false);
  });
  it('cambiar marca "sin guardar", avisa a los suscriptores y recalcula', () => {
    const al = crearAlmacen(parsear(JSON.stringify(inicial)), { autoguardadoMs: 0 });
    let avisos = 0;
    al.suscribir(() => avisos++);
    const antes = al.calculo();
    expect(al.calculo()).toBe(antes); // caché
    al.cambiar('supuestos.cuotaEstandar', 49.99, 'Prueba');
    expect(al.obtener().sinGuardar).toBe(true);
    expect(avisos).toBe(1);
    expect(al.calculo()).not.toBe(antes);
    expect(al.calculo().r.s.cuotaEstandar[1]).toBe(49.99);
  });
  it('las variantes se editan sin tocar el Presupuesto', () => {
    const al = crearAlmacen(parsear(JSON.stringify(inicial)), { autoguardadoMs: 0 });
    al.seleccionarEscenario('pesimista');
    al.cambiar('supuestos.cuotaEstandar', 39.99);
    expect(escenario(al.obtener().archivo, 'pesimista').supuestos.cuotaEstandar).toBe(39.99);
    expect(escenario(al.obtener().archivo).supuestos.cuotaEstandar).toBe(44.99);
    expect(() => al.seleccionarEscenario('no-existe')).toThrow();
  });
});

import ExcelJS from 'exceljs';
import { exportarExcel } from './exportarExcel';
import { calcularTodo } from '../engine/modelo/indicadores';

describe('Exportar a Excel', () => {
  it('genera las hojas del original más una Mensual por variante, con valores del motor', async () => {
    const a = parsear(JSON.stringify(inicial));
    const blob = await exportarExcel(a);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await blob.arrayBuffer());
    const hojas = wb.worksheets.map((w) => w.name);
    expect(hojas.slice(0, 5)).toEqual(['Supuestos', 'Inversion', 'Mensual', 'Anual', 'IVA']);
    expect(hojas).toContain('Mensual · Pesimista');
    expect(hojas.some((h) => h.startsWith('Mensual · Estrés'))).toBe(true);
    // La caja final del Presupuesto en la hoja Mensual coincide con el motor
    const ws = wb.getWorksheet('Mensual')!;
    let filaCaja = 0;
    ws.eachRow((row, n) => { if (row.getCell(1).value === 'Caja en banco (fin del periodo)') filaCaja = n; });
    const { r } = calcularTodo(escenario(a));
    expect(Number(ws.getRow(filaCaja).getCell(2 + r.horizonte).value)).toBeCloseTo(r.s.caja[r.horizonte], 2);
    // Supuesto "a confirmar" con fondo amarillo
    const sup = wb.getWorksheet('Supuestos')!;
    let amarillo = false;
    sup.eachRow((row) => {
      if (String(row.getCell(2).value).startsWith('Tipo de interés')) amarillo = (row.getCell(3).fill as ExcelJS.FillPattern)?.fgColor?.argb === 'FFFFFF00';
    });
    expect(amarillo).toBe(true);
  });
});
