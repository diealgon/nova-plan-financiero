/**
 * Definición de las filas de los informes (cuenta de resultados, tesorería, IVA).
 * Sin React: la usan la página Proyección y la exportación a Excel.
 */
import type { Resultado } from '../modelo/motor';

export type Nivel = 'seccion' | 'normal' | 'subtotal' | 'total' | 'nota';

export interface FilaTabla {
  titulo: string;
  ayuda?: string;
  nivel?: Nivel;
  valor?: (meses: number[]) => number | null;
  formato?: (v: number) => string;
  /** Oculta la fila si vale 0 en todas las columnas. */
  ocultarSiCero?: boolean;
  /** Tipo de número para la exportación. */
  tipo?: 'eur' | 'pct' | 'dec';
}

export const suma = (serie: number[]) => (meses: number[]) => meses.reduce((a, m) => a + (serie[m] ?? 0), 0);
export const fin = (serie: number[]) => (meses: number[]) => serie[meses[meses.length - 1]] ?? null;
export const ratio = (a: (ms: number[]) => number | null, b: (ms: number[]) => number | null) => (meses: number[]) => {
  const x = a(meses);
  const y = b(meses);
  return x == null || y == null || y === 0 ? null : x / y;
};
const nf0 = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });
const num = (v: number, _d = 0) => nf0.format(v);
const pct = (v: number, _d = 0) => `${nf0.format(v * 100)} %`;

const e0 = (v: number) => num(v, 0);

export function filasResultados(r: Resultado): FilaTabla[] {
  const S = r.s;
  return [
    { titulo: 'Ingresos (sin IVA)', nivel: 'seccion' },
    { titulo: 'Cuotas de fundadores', valor: suma(S.ingFundadores), formato: e0 },
    { titulo: 'Cuotas de veteranos', valor: suma(S.ingVeteranos), formato: e0, ocultarSiCero: true, ayuda: 'Fundadores que ya pagan la cuota estándar.' },
    { titulo: 'Cuotas estándar', valor: suma(S.ingEstandar), formato: e0 },
    { titulo: 'Matrículas', valor: suma(S.ingMatriculas), formato: e0 },
    { titulo: 'Plan Premium', valor: suma(S.ingPremium), formato: e0 },
    { titulo: 'Entrenadores colaboradores', valor: suma(S.ingColaboradores), formato: e0 },
    { titulo: 'Entrenamiento personal', valor: suma(S.ingPT), formato: e0, ocultarSiCero: true },
    { titulo: 'Funcional (externos)', valor: suma(S.ingFuncional), formato: e0, ocultarSiCero: true },
    { titulo: 'Total ingresos', nivel: 'subtotal', valor: suma(S.ingresos), formato: e0 },
    { titulo: 'Gastos de explotación (sin IVA)', nivel: 'seccion' },
    { titulo: 'Alquiler', valor: suma(S.gAlquiler), formato: e0 },
    { titulo: 'Luz y agua', valor: suma(S.gLuzAgua), formato: e0 },
    { titulo: 'Limpieza', valor: suma(S.gLimpieza), formato: e0 },
    { titulo: 'Seguros', valor: suma(S.gSeguros), formato: e0 },
    { titulo: 'Gestoría', valor: suma(S.gGestoria), formato: e0 },
    { titulo: 'Marketing', valor: suma(S.gMarketing), formato: e0, ocultarSiCero: true },
    { titulo: 'Mantenimiento', valor: suma(S.gMantenimiento), formato: e0, ocultarSiCero: true },
    { titulo: 'Internet y teléfono', valor: suma(S.gInternet), formato: e0 },
    { titulo: 'Licencias de música', valor: suma(S.gMusica), formato: e0, ocultarSiCero: true },
    { titulo: 'Consumibles y varios', valor: suma(S.gConsumibles), formato: e0 },
    { titulo: 'Software', valor: suma(S.gSoftware), formato: e0, ocultarSiCero: true },
    { titulo: 'Comisiones de cobro', valor: suma(S.gComisionesCobro), formato: e0 },
    { titulo: 'Entrenador (salario + SS)', valor: suma(S.gEntrenador), formato: e0, ocultarSiCero: true },
    { titulo: 'Gastos puntuales', valor: suma(S.gExtra), formato: e0, ocultarSiCero: true },
    { titulo: 'Preapertura (marketing y constitución)', valor: suma(S.gPreapertura), formato: e0, ocultarSiCero: true },
    { titulo: 'Total gastos', nivel: 'subtotal', valor: suma(S.gastos), formato: e0 },
    { titulo: 'Resultado', nivel: 'seccion' },
    { titulo: 'EBITDA', nivel: 'subtotal', valor: suma(S.ebitda), formato: e0 },
    { titulo: 'Margen EBITDA', nivel: 'nota', valor: ratio(suma(S.ebitda), suma(S.ingresos)), formato: (v) => pct(v, 0), tipo: 'pct' },
    { titulo: 'Amortizaciones', valor: (ms) => -suma(S.amortizaciones)(ms), formato: e0 },
    { titulo: 'Resultado de explotación (EBIT)', nivel: 'subtotal', valor: suma(S.ebit), formato: e0 },
    { titulo: 'Intereses, aval y comisiones', valor: (ms) => -suma(S.gastosFinancieros)(ms), formato: e0 },
    { titulo: 'Resultado antes de impuestos', nivel: 'subtotal', valor: suma(S.bai), formato: e0 },
    { titulo: 'Impuesto de Sociedades (devengado)', valor: (ms) => -suma(S.isDevengado)(ms), formato: e0, ayuda: 'Cuota del ejercicio repartida entre los meses con beneficio.' },
    { titulo: 'Resultado neto', nivel: 'total', valor: suma(S.resultadoNeto), formato: e0 },
  ];
}

export function filasTesoreria(r: Resultado): FilaTabla[] {
  const S = r.s;
  return [
    { titulo: 'Entradas y salidas de caja (con IVA)', nivel: 'seccion' },
    { titulo: 'Fondos propios y préstamos', valor: suma(S.tEntradaFondos), formato: e0, ocultarSiCero: true },
    { titulo: 'Inversión, fianza y comisiones', valor: suma(S.tPagoInversion), formato: e0, ocultarSiCero: true },
    { titulo: 'Cobros de clientes', valor: suma(S.tCobros), formato: e0 },
    { titulo: 'Pagos de gastos', valor: suma(S.tPagosGastos), formato: e0, ayuda: 'Al casero se le paga base + IVA − retención.' },
    { titulo: 'IVA a Hacienda (303)', valor: suma(S.tIva), formato: e0 },
    { titulo: 'Retenciones del alquiler (115)', valor: suma(S.tRetenciones), formato: e0, ocultarSiCero: true },
    { titulo: 'Devolución del IVA de la inversión', valor: suma(S.tDevolucionIva), formato: e0, ocultarSiCero: true },
    { titulo: 'Otras financiaciones recibidas', valor: suma(S.tDisposicionFinanciacion), formato: e0, ocultarSiCero: true },
    { titulo: 'Cuotas de préstamos y aval', valor: suma(S.tServicioDeuda), formato: e0 },
    { titulo: 'Impuesto de Sociedades (pagos)', valor: suma(S.tIS), formato: e0, ocultarSiCero: true },
    { titulo: 'Amortización anticipada', valor: suma(S.tAdelantos), formato: e0, ocultarSiCero: true },
    { titulo: 'Flujo de caja', nivel: 'subtotal', valor: suma(S.tFlujo), formato: e0 },
    { titulo: 'Saldo', nivel: 'seccion' },
    { titulo: 'Caja en banco (fin del periodo)', nivel: 'total', valor: fin(S.caja), formato: e0 },
    { titulo: 'IVA devengado pendiente', nivel: 'nota', valor: (ms) => -(fin(S.ivaPendiente)(ms) ?? 0), formato: e0 },
    { titulo: 'Retenciones pendientes', nivel: 'nota', valor: (ms) => -(fin(S.retencionPendiente)(ms) ?? 0), formato: e0, ocultarSiCero: true },
    { titulo: 'Impuesto de Sociedades pendiente', nivel: 'nota', valor: (ms) => -(fin(S.isPendiente)(ms) ?? 0), formato: e0 },
    { titulo: 'Caja disponible', nivel: 'subtotal', valor: fin(S.cajaDisponible), formato: e0, ayuda: 'Caja en banco menos lo que ya es de Hacienda.' },
    { titulo: 'Deuda', nivel: 'seccion' },
    { titulo: 'Préstamo SGR (saldo)', valor: fin(S.pSaldoFinal), formato: e0 },
    { titulo: 'Otras financiaciones (saldo)', valor: fin(S.oSaldoFinal), formato: e0, ocultarSiCero: true },
    { titulo: 'Deuda total', nivel: 'subtotal', valor: fin(S.deuda), formato: e0 },
  ];
}

export function filasIva(r: Resultado): FilaTabla[] {
  const S = r.s;
  return [
    { titulo: 'IVA', nivel: 'seccion' },
    { titulo: 'IVA repercutido (cobrado en cuotas)', valor: suma(S.ivaRepercutido), formato: e0 },
    { titulo: 'IVA soportado (gastos)', valor: (ms) => -suma(S.ivaSoportado)(ms), formato: e0 },
    { titulo: 'IVA de la explotación', nivel: 'subtotal', valor: suma(S.ivaMes), formato: e0 },
    { titulo: 'IVA pagado a Hacienda', valor: suma(S.tIva), formato: e0 },
    { titulo: 'Crédito de IVA de la inversión pendiente', nivel: 'nota', valor: fin(S.creditoIva), formato: e0 },
    { titulo: 'Retenciones (modelo 115)', nivel: 'seccion' },
    { titulo: 'Retención practicada al casero', valor: suma(S.retencionMes), formato: e0 },
    { titulo: 'Retenciones ingresadas', valor: suma(S.tRetenciones), formato: e0 },
  ];
}

