/**
 * Traduce el resultado del motor "Excel original" a celdas del Excel
 * (hoja!celda → valor). Se usa en el test de paridad y servirá para exportar.
 */
import type { MensualLegacy, ResultadoLegacy } from './modelo';

export const FILA_MENSUAL: Record<keyof MensualLegacy, number> = {
  mes: 3, altasBrutas: 7, altasAcumuladas: 8, altasFundadores: 9, altasEstandar: 10, fundadoresActivos: 11,
  estandarActivos: 12, sociosActivos: 13, capacidadMaxima: 14, ocupacion: 15,
  ingCuotasFundadores: 18, ingCuotasEstandar: 19, ingMatriculas: 20, ingPremium: 21, ingEntrenadoresColab: 22,
  ingPT: 23, ingFuncional: 24, ingresos: 25,
  gAlquiler: 28, gLuzAgua: 29, gLimpieza: 30, gSeguros: 31, gGestoria: 32, gMarketing: 33, gMantenimiento: 34,
  gInternet: 35, gMusica: 36, gConsumibles: 37, gSoftware: 38, gComisionesCobro: 39, gEntrenador: 40, gastos: 41,
  ebitda: 43, amortizaciones: 44, ebit: 45, gastosFinancieros: 46, bai: 47,
  pSaldoInicial: 50, pIntereses: 51, pComisionAval: 52, pCuota: 53, pAmortizacion: 54, pSaldoFinal: 55,
  fSaldoInicial: 58, fIntereses: 59, fCuota: 60, fAmortizacion: 61, fSaldoFinal: 62, totalCuotas: 64,
  adelantoProgramado: 67, adelantoRealizado: 68, adelantoProveedor: 69, adelantoPrestamo: 70, salidaMensual: 71,
  tEntradaFondos: 74, tPagoInversion: 75, tCobros: 76, tPagosGastos: 77, tIvaNeto: 78, tDevolucionIva: 79,
  tCuotaPrestamo: 80, tPagoIS: 81, tCajaAntesAdelanto: 82, tAmortAnticipada: 83, tFlujo: 84, tSaldoCaja: 85,
  ivaExplotacion: 87, creditoIvaPendiente: 88,
};

/** Letra de columna Excel (1 = A). */
export function columna(n: number): string {
  let s = '';
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

export type Celdas = Record<string, Record<string, number>>;

export function legacyACeldas(r: ResultadoLegacy): Celdas {
  const mensual: Record<string, number> = {};
  for (const [campo, fila] of Object.entries(FILA_MENSUAL) as [keyof MensualLegacy, number][]) {
    r.mensual[campo].forEach((v, i) => {
      mensual[`${columna(2 + i)}${fila}`] = v; // índice 0 → columna B (mes 0)
    });
  }

  const anual: Record<string, number> = {};
  const A = r.anual;
  const filasAnuales: [number[], number][] = [
    [A.sociosFinAno, 4], [A.ingresos, 5], [A.cuotas, 6], [A.complementarios, 7], [A.gastos, 8], [A.ebitda, 9],
    [A.amortizaciones, 10], [A.gastosFinancieros, 11], [A.bai, 12], [A.baseImponible, 13], [A.impuesto, 14],
    [A.resultadoNeto, 15], [A.servicioDeuda, 17], [A.amortAnticipada, 18], [A.salidaMaxima, 19],
    [A.deudaFinAno, 20], [A.dscr, 21], [A.margenEbitda, 22], [A.cajaFinAno, 23], [A.cajaMinima, 24],
  ];
  for (const [vals, fila] of filasAnuales) vals.forEach((v, i) => (anual[`${'BCD'[i]}${fila}`] = v));
  anual.B27 = A.ingresoMedioSocio;
  A.equilibrio.forEach((e, i) => {
    anual[`B${29 + i}`] = e.costesFijos;
    anual[`C${29 + i}`] = e.socios;
  });
  anual.C36 = A.capacidadMaxima;

  const I = r.inversion;
  const inversion: Record<string, number> = {};
  I.conceptos.forEach((c, i) => {
    inversion[`C${4 + i}`] = c.total;
    inversion[`D${4 + i}`] = c.base;
    inversion[`E${4 + i}`] = c.iva;
  });
  Object.assign(inversion, {
    C12: I.totalInversion, D12: I.baseInversion, E12: I.ivaInversion, C13: I.fianza, C14: I.colchon,
    C15: I.comisionesApertura, C16: I.participacionesSgr, C17: I.totalUsos, C19: I.fondosPropios,
    C20: I.prestamo, C21: I.financiacionProveedor, C22: I.totalFuentes, C23: I.superavit,
    C24: I.ivaInversion, C25: I.pctFondosPropios,
  });

  const V = r.iva;
  const iva: Record<string, number> = {};
  V.gastos.forEach((g, i) => {
    iva[`B${5 + i}`] = g.base;
    iva[`C${5 + i}`] = g.iva;
    iva[`D${5 + i}`] = g.total;
  });
  const trio = (fila: number, t: { base: number; iva: number; total: number }) => {
    iva[`B${fila}`] = t.base;
    iva[`C${fila}`] = t.iva;
    iva[`D${fila}`] = t.total;
  };
  trio(15, V.totalGastosFijos);
  trio(16, V.alquilerDesde37);
  trio(17, V.entrenador);
  const filasIva: [number[], number][] = [[V.repercutido, 20], [V.soportado, 21], [V.explotacion, 22], [V.ingresado, 23]];
  for (const [vals, fila] of filasIva) vals.forEach((v, i) => (iva[`${'BCD'[i]}${fila}`] = v));
  iva.B24 = V.creditoInversion;

  const supuestos = { C47: r.calculados.horasFuncional, C50: r.calculados.sesionesPT, C51: r.calculados.usuariosFuncional };

  return { Mensual: mensual, Anual: anual, Inversion: inversion, IVA: iva, Supuestos: supuestos };
}
