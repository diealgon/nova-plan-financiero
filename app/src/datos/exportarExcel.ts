/**
 * Exporta el proyecto a Excel (valores), con las hojas del Excel original
 * (Supuestos, Inversion, Mensual, Anual, IVA) y una hoja Mensual por escenario.
 * Estilo del original: cabeceras azul marino, datos editables en azul,
 * "a confirmar" con fondo amarillo, importes en euros.
 */
import ExcelJS from 'exceljs';
import { filasIva, filasResultados, filasTesoreria, type FilaTabla } from '../engine/informes/filas';
import { anos, calcularTodo } from '../engine/modelo/indicadores';
import type { Resultado } from '../engine/modelo/motor';
import { escenario, type ArchivoNova } from './archivo';
import { CAMPOS, GRUPOS, REGLAS_INFO, type DefCampo } from './catalogo';

const MARINO = 'FF1F3864';
const AZUL = 'FF0000FF';
const AMARILLO = 'FFFFFF00';
const NARANJA_SUAVE = 'FFFFF1E8';
const GRIS = 'FFF5F7FA';
const FMT_EUR = '#,##0;(#,##0);"-"';
const FMT_EUR2 = '#,##0.00 €;(#,##0.00 €);"-"';
const FMT_PCT = '0.0%;(0.0%);"-"';
const FMT_NUM = '#,##0.##;(#,##0.##);"-"';
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const cabecera = (row: ExcelJS.Row) => {
  row.eachCell((c) => {
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: MARINO } };
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  });
};
const titulo = (ws: ExcelJS.Worksheet, texto: string, sub?: string) => {
  ws.getCell('A1').value = texto;
  ws.getCell('A1').font = { bold: true, size: 14 };
  if (sub) {
    ws.getCell('A2').value = sub;
    ws.getCell('A2').font = { italic: true, color: { argb: 'FF5B5D66' } };
  }
};
const nombreHoja = (s: string) => s.replace(/[[\]:*?/\\]/g, ' ').slice(0, 31);
const etMes = (r: Resultado, m: number) => `${MESES[r.fechas[m].mes - 1]}-${String(r.fechas[m].anio).slice(-2)}`;

// ---------------- Supuestos

function formatoCampo(def: DefCampo): string {
  switch (def.unidad) {
    case 'pct': return FMT_PCT;
    case 'eur': case 'eurBase': return FMT_EUR2;
    default: return FMT_NUM;
  }
}

function hojaSupuestos(wb: ExcelJS.Workbook, a: ArchivoNova) {
  const ws = wb.addWorksheet('Supuestos');
  ws.columns = [{ width: 2 }, { width: 70 }, { width: 18 }, { width: 90 }];
  ws.getCell('B1').value = 'NOVA Fitness · Supuestos del modelo financiero';
  ws.getCell('B1').font = { bold: true, size: 14 };
  ws.getCell('B2').value = 'Leyenda: texto azul = dato editable · fondo amarillo = supuesto a confirmar · importes en euros. Exportado desde la app (valores).';
  ws.getCell('B2').font = { italic: true, color: { argb: 'FF5B5D66' } };
  const s = a.presupuesto.supuestos;
  let fila = 4;
  for (const g of GRUPOS) {
    const campos = CAMPOS.filter((c) => c.grupo === g.id && !c.soloExcel);
    fila++;
    const h = ws.getRow(fila);
    h.values = [null, g.titulo, 'Valor', 'Origen / nota'];
    cabecera(h);
    if (g.nota) {
      fila++;
      ws.getCell(`B${fila}`).value = g.nota;
      ws.getCell(`B${fila}`).font = { italic: true };
      ws.mergeCells(`B${fila}:D${fila}`);
      ws.getCell(`B${fila}`).alignment = { wrapText: true };
      ws.getRow(fila).height = 30;
    }
    for (const r of REGLAS_INFO.filter((x) => x.grupo === g.id)) {
      fila++;
      ws.getRow(fila).values = [null, `Regla: ${r.titulo}`, a.presupuesto.reglas[r.clave] ? 'Sí' : 'No', r.texto];
      ws.getCell(`C${fila}`).font = { color: { argb: AZUL }, bold: true };
    }
    for (const def of campos) {
      const v = s[def.clave] as unknown;
      const meta = a.metaSupuestos[def.clave];
      const filas: [string, unknown, string?][] = [];
      if (def.unidad === 'factores12') filas.push([def.etiqueta, (v as number[]).map((x) => String(x).replace('.', ',')).join(' · '), 'ene → dic']);
      else if (def.clave === 'otrasFinanciaciones') {
        const lista = v as { nombre: string; activa: boolean; importe: number; tipoAnual: number; plazoMeses: number; carenciaMeses: number; mesInicio: number }[];
        if (lista.length === 0) filas.push([def.etiqueta, 'Ninguna']);
        lista.forEach((o) => filas.push([`Financiación: ${o.nombre}${o.activa ? '' : ' (inactiva)'}`, o.importe,
          `Tipo ${(o.tipoAnual * 100).toFixed(2)} % · plazo ${o.plazoMeses} meses · carencia ${o.carenciaMeses} · desde el mes ${o.mesInicio}`]));
      } else if (def.clave === 'expansion') {
        Object.entries(v as Record<string, number>).forEach(([k, x]) => filas.push([`Expansión: ${k}`, x]));
      } else if (def.clave === 'pagoFraccionadoMeses') filas.push([def.etiqueta, (v as number[]).map((x) => MESES[x - 1]).join(', ')]);
      else if (def.unidad === 'bool') filas.push([def.etiqueta, v ? 'Sí' : 'No']);
      else filas.push([def.etiqueta, v ?? '', meta?.nota ?? def.ayuda ?? '']);
      for (const [etq, val, nota] of filas) {
        fila++;
        ws.getRow(fila).values = [null, etq, val as ExcelJS.CellValue, nota ?? ''];
        const c = ws.getCell(`C${fila}`);
        c.font = { color: { argb: AZUL } };
        if (typeof val === 'number') c.numFmt = formatoCampo(def);
        if (meta?.estado === 'a-confirmar') c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AMARILLO } };
        ws.getCell(`D${fila}`).alignment = { wrapText: true, vertical: 'top' };
      }
    }
  }
}

// ---------------- Inversión

function hojaInversion(wb: ExcelJS.Workbook, a: ArchivoNova, r: Resultado) {
  const ws = wb.addWorksheet('Inversion');
  ws.columns = [{ width: 2 }, { width: 52 }, { width: 18 }, { width: 16 }, { width: 16 }];
  ws.getCell('B1').value = 'Plan de inversión y financiación inicial';
  ws.getCell('B1').font = { bold: true, size: 14 };
  const s = a.presupuesto.supuestos;
  const k = 1 + s.iva;
  const conceptos: [string, number][] = [
    ['Adecuación del local (obra)', s.invObra], ['Maquinaria y equipamiento', s.invMaquinaria], ['Climatización', s.invClimatizacion],
    ['Domótica y control de accesos', s.invDomotica], ['Proyecto técnico y licencia de actividad', s.invProyecto],
    ['Mobiliario, vestuarios y decoración', s.invMobiliario], ['Marketing de preapertura', s.invMarketingPreapertura],
    ['Constitución de la sociedad', s.invConstitucion],
  ];
  cabecera(ws.addRow([null, 'Concepto', 'Total (IVA incl.)', 'Base', 'IVA']));
  conceptos.forEach(([t, v]) => ws.addRow([null, t, v, v / k, v - v / k]));
  const I = r.inversion;
  const tot = ws.addRow([null, 'Total inversión', I.totalConIva, I.base, I.iva]);
  tot.font = { bold: true };
  ws.addRow([null, 'Fianza del local', s.fianza]);
  ws.addRow([null, 'Colchón de tesorería', s.colchonTesoreria]);
  ws.addRow([null, 'Comisiones de apertura (banco) y estudio (SGR)', I.comisionesApertura]);
  ws.addRow([null, 'Participaciones sociales de la SGR (recuperables)', I.participacionesSgr]);
  ws.addRow([null, 'Total necesidades (usos)', I.totalUsos]).font = { bold: true };
  ws.addRow([]);
  ws.addRow([null, 'Fondos propios', s.fondosPropios]);
  ws.addRow([null, 'Préstamo bancario con aval de la SGR', s.prestamo]);
  ws.addRow([null, 'Otras financiaciones en la apertura', I.totalFuentes - s.fondosPropios - s.prestamo]);
  ws.addRow([null, 'Total financiación (fuentes)', I.totalFuentes]).font = { bold: true };
  ws.addRow([null, 'Superávit / (déficit) de financiación', I.superavit]).font = { bold: true };
  ws.addRow([null, 'IVA de la inversión (se recupera en los 303)', I.iva]);
  ws.addRow([null, '% de la inversión financiada con fondos propios', I.totalUsos ? s.fondosPropios / I.totalUsos : 0]);
  ws.eachRow((row, n) => {
    if (n < 3) return;
    [3, 4, 5].forEach((c) => (row.getCell(c).numFmt = FMT_EUR));
  });
  ws.getCell(`C${ws.rowCount}`).numFmt = FMT_PCT;
}

// ---------------- Tablas de filas (Mensual / Anual / IVA)

function escribirFilas(ws: ExcelJS.Worksheet, columnas: { meses: number[] }[], filas: FilaTabla[], colInicio = 2) {
  for (const f of filas) {
    const n = f.nivel ?? 'normal';
    if (n === 'seccion') {
      const row = ws.addRow([f.titulo.toUpperCase()]);
      row.font = { bold: true, color: { argb: 'FFEA580C' } };
      continue;
    }
    if (f.ocultarSiCero && f.valor && columnas.every((c) => Math.abs(f.valor!(c.meses) ?? 0) < 0.005)) continue;
    const vals = columnas.map((c) => (f.valor ? f.valor(c.meses) : null));
    const row = ws.addRow([f.titulo, ...Array(colInicio - 2).fill(null), ...vals]);
    row.eachCell((c, i) => {
      if (i >= colInicio) c.numFmt = f.tipo === 'pct' ? FMT_PCT : f.tipo === 'dec' ? '#,##0.00;(#,##0.00);"-"' : FMT_EUR;
    });
    if (n === 'subtotal' || n === 'total') {
      row.font = { bold: true };
      row.eachCell((c) => (c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: n === 'total' ? NARANJA_SUAVE : GRIS } }));
    }
    if (n === 'nota') row.font = { italic: true, color: { argb: 'FF5B5D66' } };
  }
}

function filasSocios(r: Resultado): FilaTabla[] {
  const S = r.s;
  const v = (serie: number[]) => (ms: number[]) => serie[ms[ms.length - 1]];
  const sm = (serie: number[]) => (ms: number[]) => ms.reduce((a, m) => a + serie[m], 0);
  return [
    { titulo: 'Socios', nivel: 'seccion' },
    { titulo: 'Altas', valor: sm(S.altas) },
    { titulo: 'Bajas', valor: sm(S.bajas) },
    { titulo: 'Socios fundadores', valor: v(S.fundadores) },
    { titulo: 'Socios veteranos', valor: v(S.veteranos), ocultarSiCero: true },
    { titulo: 'Socios estándar', valor: v(S.estandar) },
    { titulo: 'Total socios activos', nivel: 'subtotal', valor: v(S.socios) },
    { titulo: 'Ocupación en hora punta', valor: v(S.ocupacionPunta), tipo: 'pct' },
    { titulo: 'Cuota estándar (IVA incl.)', valor: v(S.cuotaEstandar), tipo: 'dec' },
  ];
}

function hojaMensual(wb: ExcelJS.Workbook, nombre: string, etiqueta: string, r: Resultado) {
  const ws = wb.addWorksheet(nombreHoja(nombre), { views: [{ state: 'frozen', xSplit: 1, ySplit: 4 }] });
  titulo(ws, `Previsión mensual · ${etiqueta}`, `${r.horizonte} meses desde la apertura. Mes 0 = preapertura (inversión y financiación). Resultados sin IVA; tesorería con IVA.`);
  const meses = Array.from({ length: r.horizonte + 1 }, (_, m) => m);
  ws.getColumn(1).width = 44;
  for (let c = 2; c <= meses.length + 1; c++) ws.getColumn(c).width = 11;
  cabecera(ws.addRow(['Mes', ...meses]));
  cabecera(ws.addRow(['Fecha', ...meses.map((m) => (m === 0 ? 'preap.' : etMes(r, m)))]));
  const cols = meses.map((m) => ({ meses: [m] }));
  escribirFilas(ws, cols, filasSocios(r));
  escribirFilas(ws, cols, filasResultados(r));
  escribirFilas(ws, cols, filasTesoreria(r));
  escribirFilas(ws, cols, filasIva(r));
}

function hojaAnual(wb: ExcelJS.Workbook, r: Resultado, ind: ReturnType<typeof calcularTodo>['ind']) {
  const ws = wb.addWorksheet('Anual', { views: [{ state: 'frozen', xSplit: 1, ySplit: 3 }] });
  titulo(ws, 'Cuenta de resultados y ratios anuales (año natural)');
  const grupos = anos(r, 'natural');
  ws.getColumn(1).width = 52;
  grupos.forEach((_, i) => (ws.getColumn(i + 2).width = 13));
  cabecera(ws.addRow(['Ejercicio', ...grupos.map((g) => (g.meses.length < 12 ? `${g.etiqueta} (${g.meses.length} m)` : g.etiqueta))]));
  const cols = grupos.map((g, i) => ({ meses: i === 0 ? [0, ...g.meses] : g.meses }));
  escribirFilas(ws, grupos, filasSocios(r));
  escribirFilas(ws, grupos, filasResultados(r));
  escribirFilas(ws, cols, filasTesoreria(r));
  const finM = (ms: number[]) => ms[ms.length - 1];
  escribirFilas(ws, grupos, [
    { titulo: 'Ratios', nivel: 'seccion' },
    { titulo: 'DSCR (12 meses, a fin de año)', valor: (ms) => ind.dscr12[finM(ms)] },
    { titulo: 'Deuda neta / EBITDA (12 meses)', valor: (ms) => ind.deudaNetaEbitda[finM(ms)] },
    { titulo: 'Punto de equilibrio contable (socios)', valor: (ms) => ind.equilibrioContable[finM(ms)] },
    { titulo: 'Runway (meses)', valor: (ms) => ind.runwayMeses[finM(ms)] },
    { titulo: 'Inversión recuperada (payback)', valor: (ms) => ind.paybackPct[finM(ms)], tipo: 'pct' },
    { titulo: 'Préstamo devuelto', valor: (ms) => ind.pctDevuelto[finM(ms)], tipo: 'pct' },
  ]);
  ws.eachRow((row) => row.eachCell((c, i) => {
    const t = String(row.getCell(1).value ?? '');
    if (i > 1 && /DSCR|EBITDA \(12|equilibrio|Runway/.test(t)) c.numFmt = '0.00;(0.00);"-"';
  }));
}

function hojaIva(wb: ExcelJS.Workbook, r: Resultado) {
  const ws = wb.addWorksheet('IVA');
  titulo(ws, 'IVA e Impuesto de Sociedades', 'La SL repercute el 21 % en sus cuotas y se desgrava el IVA de sus compras; liquida cada trimestre (modelo 303).');
  const grupos = anos(r, 'natural');
  ws.getColumn(1).width = 52;
  grupos.forEach((_, i) => (ws.getColumn(i + 2).width = 13));
  cabecera(ws.addRow(['Ejercicio', ...grupos.map((g) => g.etiqueta)]));
  escribirFilas(ws, grupos, filasIva(r));
  ws.addRow([]);
  cabecera(ws.addRow(['Impuesto de Sociedades', 'Resultado', 'Base', 'Tipo', 'Cuota', 'Fraccionados', 'A pagar', 'Pago']));
  for (const x of r.impuestoSociedades) {
    const row = ws.addRow([x.ejercicio + (x.reducido ? ' (tipo reducido)' : ''), x.bai, x.base, x.tipo, x.cuota, x.fraccionados, x.aPagar,
      x.mesPago <= r.horizonte ? etMes(r, x.mesPago) : 'fuera del horizonte']);
    [2, 3, 5, 6, 7].forEach((c) => (row.getCell(c).numFmt = FMT_EUR));
    row.getCell(4).numFmt = '0%';
  }
}

export async function exportarExcel(a: ArchivoNova): Promise<Blob> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'NOVA Fitness · Plan financiero';
  wb.created = new Date();
  const pres = calcularTodo(escenario(a));
  hojaSupuestos(wb, a);
  hojaInversion(wb, a, pres.r);
  hojaMensual(wb, 'Mensual', 'Presupuesto', pres.r);
  hojaAnual(wb, pres.r, pres.ind);
  hojaIva(wb, pres.r);
  const usados = new Set(['Mensual']);
  for (const v of a.variantes) {
    let nombre = nombreHoja(`Mensual · ${v.nombre}`);
    for (let n = 2; usados.has(nombre); n++) nombre = nombreHoja(`Mensual · ${v.nombre}`.slice(0, 27) + ` (${n})`);
    usados.add(nombre);
    hojaMensual(wb, nombre, `Variante "${v.nombre}"`, calcularTodo(escenario(a, v.id)).r);
  }
  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
