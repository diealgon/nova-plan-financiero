/** Tests de las reglas nuevas acordadas (PREGUNTAS.md). */
import { describe, expect, it } from 'vitest';
import fixture from '../__fixtures__/excel-original.json';
import { supuestosDesdeFilas } from '../legacy/supuestos';
import { proyectoDesdeExcel } from './defectos';
import { calcularTodo } from './indicadores';
import { calcular } from './motor';
import { REGLAS_ACORDADAS, REGLAS_EXCEL, type Proyecto } from './tipos';

const base = (): Proyecto => proyectoDesdeExcel(supuestosDesdeFilas(fixture.supuestos), fixture.altasBase);
const r = calcular(base());
const S = r.s;
const H = r.horizonte;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

describe('Identidades contables', () => {
  it('la caja de cada mes = caja anterior + flujo', () => {
    for (let m = 1; m <= H; m++) expect(S.caja[m]).toBeCloseTo(S.caja[m - 1] + S.tFlujo[m], 6);
  });
  it('la deuda nunca es negativa y la caja disponible ≤ caja', () => {
    for (let m = 0; m <= H; m++) {
      expect(S.deuda[m]).toBeGreaterThanOrEqual(-0.01);
      expect(S.cajaDisponible[m]).toBeLessThanOrEqual(S.caja[m] + 1e-6);
    }
  });
  it('socios = fundadores + veteranos + estándar, nunca por encima de la capacidad', () => {
    for (let m = 1; m <= H; m++) {
      expect(S.socios[m]).toBeCloseTo(S.fundadores[m] + S.veteranos[m] + S.estandar[m], 9);
      expect(S.socios[m]).toBeLessThanOrEqual(S.capacidad[m] + 1e-9);
    }
  });
  it('el adelanto nunca deja la caja de referencia por debajo del mínimo', () => {
    for (let m = 1; m <= H; m++) if (S.adelantoRealizado[m] > 0) expect(S.cajaDisponible[m]).toBeGreaterThanOrEqual(4999.99);
  });
});

describe('Personas enteras', () => {
  it('altas, bajas, migrados y socios son números enteros', () => {
    for (let m = 1; m <= H; m++) {
      for (const k of ['altas', 'bajas', 'migrados', 'fundadores', 'veteranos', 'estandar', 'socios'] as const) {
        expect(Number.isInteger(Math.round(S[k][m] * 1e6) / 1e6), `${k}[${m}] = ${S[k][m]}`).toBe(true);
      }
    }
  });
  it('el redondeo conserva las altas de cada año', () => {
    const p = base();
    const sinRedondeo = calcular({ ...p, reglas: { ...p.reglas, personasEnteras: false, confort: false } }).s;
    const con = calcular({ ...p, reglas: { ...p.reglas, confort: false } }).s;
    for (let y = 0; y < 10; y++) {
      const ms = Array.from({ length: 12 }, (_, i) => y * 12 + 1 + i);
      expect(sum(ms.map((m) => con.altas[m]))).toBe(Math.round(sum(ms.map((m) => sinRedondeo.altas[m]))));
    }
  });
});

describe('Calendario y estacionalidad', () => {
  it('el mes 1 es la apertura (marzo de 2027)', () => {
    expect(r.fechas[1]).toEqual({ anio: 2027, mes: 3 });
    expect(r.fechas[0]).toEqual({ anio: 2027, mes: 2 });
  });
  it('mantiene el total de altas de cada año de actividad y no toca el mes de apertura', () => {
    const p = base();
    p.reglas.confort = false;
    const sin = calcular({ ...p, reglas: { ...p.reglas, estacionalidad: false } }).s;
    const con = calcular(p).s;
    expect(con.altas[1]).toBeCloseTo(sin.altas[1], 9);
    for (let y = 0; y < 10; y++) {
      const meses = Array.from({ length: 12 }, (_, i) => y * 12 + 1 + i);
      expect(sum(meses.map((m) => con.altas[m]))).toBeCloseTo(sum(meses.map((m) => sin.altas[m])), 6);
    }
    // enero y septiembre captan más que agosto
    const idx = (anio: number, mes: number) => r.fechas.findIndex((f) => f.anio === anio && f.mes === mes);
    expect(con.altas[idx(2028, 1)]).toBeGreaterThan(con.altas[idx(2028, 8)]);
  });
});

describe('Política de precios', () => {
  it('solo sube en marzo, a precio ,99 y en escalones de al menos 1 €', () => {
    for (let m = 2; m <= H; m++) {
      const d = S.cuotaEstandar[m] - S.cuotaEstandar[m - 1];
      if (Math.abs(d) > 1e-9) {
        expect(r.fechas[m].mes).toBe(3);
        expect(d).toBeGreaterThanOrEqual(1 - 1e-9);
        expect(Math.round(S.cuotaEstandar[m] * 100) % 100).toBe(99);
      }
    }
  });
  it('congelar precios mantiene la cuota', () => {
    const p = base();
    p.supuestos.congelarPrecios = true;
    const c = calcular(p).s.cuotaEstandar;
    expect(new Set(c.slice(1)).size).toBe(1);
  });
});

describe('Fiscalidad', () => {
  it('el IVA (303) solo se paga en enero, abril, julio y octubre', () => {
    for (let m = 1; m <= H; m++) if (S.tIva[m] !== 0) expect([1, 4, 7, 10]).toContain(r.fechas[m].mes);
  });
  it('IS: tipo reducido solo en el primer ejercicio positivo y el siguiente; pago en julio del año siguiente', () => {
    const reducidos = r.impuestoSociedades.filter((x) => x.reducido);
    expect(reducidos.length).toBe(2);
    expect(reducidos[1].ejercicio).toBe(reducidos[0].ejercicio + 1);
    for (const x of r.impuestoSociedades) {
      if (x.mesPago <= H) expect(r.fechas[x.mesPago]).toEqual({ anio: x.ejercicio + 1, mes: 7 });
    }
  });
  it('alquiler: se paga base + IVA − retención, y la retención va a Hacienda', () => {
    const m = 40;
    expect(S.gAlquiler[m]).toBeGreaterThan(0);
    expect(S.retencionMes[m]).toBeCloseTo(S.gAlquiler[m] * 0.19, 9);
    // ene-feb del último año quedan pendientes de ingresar
    expect(sum(S.tRetenciones)).toBeCloseTo(-sum(S.retencionMes.slice(0, H - 1)), 0);
  });
  it('la preapertura es gasto del mes 1', () => {
    expect(S.gPreapertura[1]).toBeCloseTo((500 + 0) / 1.21, 9);
  });
});

describe('Módulos y simulador', () => {
  it('sin módulo de entrenador no hay coste ni ingresos de entrenador en 10 años', () => {
    expect(sum(S.gEntrenador)).toBe(0);
    expect(sum(S.ingPT) + sum(S.ingFuncional)).toBe(0);
  });
  it('el slider global de gastos escala los gastos', () => {
    const p = base();
    p.plan.factorGastos = 1.1;
    const g = calcular(p).s;
    expect(g.gLuzAgua[20]).toBeCloseTo(S.gLuzAgua[20] * 1.1, 9);
  });
  it('simulador: altas fijadas a mano en un mes (sin estacionalidad)', () => {
    const p = base();
    p.plan.altasFijas = [];
    p.plan.altasFijas[20] = 12;
    const s2 = calcular(p).s;
    expect(s2.altasPlan[20]).toBe(12);
    expect(s2.altasPlan[21]).toBeCloseTo(S.altasPlan[21], 9);
  });
  it('modo socios: fija el total del mes', () => {
    const p = base();
    p.plan.sociosObjetivo = [];
    p.plan.sociosObjetivo[20] = 150;
    expect(calcular(p).s.socios[20]).toBeCloseTo(150, 9);
  });
  it('todas las reglas apagadas = todas encendidas cambian el resultado (sanidad)', () => {
    const p = base();
    const a = calcular({ ...p, reglas: REGLAS_EXCEL }).s.caja[36];
    const b = calcular({ ...p, reglas: REGLAS_ACORDADAS }).s.caja[36];
    expect(a).not.toBeCloseTo(b, 0);
  });
});

describe('Indicadores', () => {
  const { ind } = calcularTodo(base());
  it('fechas clave coherentes', () => {
    expect(ind.mesDeudaCero).not.toBeNull();
    expect(ind.mesDeudaCeroSinAdelantos!).toBeGreaterThanOrEqual(ind.mesDeudaCero!);
    expect(ind.mesExpansion!).toBeGreaterThanOrEqual(ind.mesDeudaCero!); // exige estar libre de deuda
    expect(ind.mesPayback).not.toBeNull();
  });
  it('capacidad de endeudamiento = techo − deuda', () => {
    expect(ind.capacidadEndeudamiento[60]).toBeCloseTo(95000 - S.deuda[60], 6);
  });
});
