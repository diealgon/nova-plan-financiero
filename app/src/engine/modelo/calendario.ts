/** Calendario: mes de actividad (0 = preapertura) ↔ fecha natural. */

export interface FechaMes {
  anio: number;
  mes: number; // 1–12
}

/** Fecha natural del mes de actividad m (m = 1 es el mes de apertura). */
export function fechaDeMes(aperturaAnio: number, aperturaMes: number, m: number): FechaMes {
  const idx = aperturaAnio * 12 + (aperturaMes - 1) + (m - 1);
  return { anio: Math.floor(idx / 12), mes: (idx % 12) + 1 };
}

/** Mes de actividad que corresponde a una fecha natural (puede ser ≤ 0 o > horizonte). */
export function mesDeFecha(aperturaAnio: number, aperturaMes: number, anio: number, mes: number): number {
  return anio * 12 + (mes - 1) - (aperturaAnio * 12 + (aperturaMes - 1)) + 1;
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** "mar-27" */
export function etiquetaMes(f: FechaMes): string {
  return `${MESES[f.mes - 1]}-${String(f.anio).slice(-2)}`;
}

/** "03-2027" (formato de las fechas de los indicadores: mm-aaaa) */
export function mmaaaa(f: FechaMes): string {
  return `${String(f.mes).padStart(2, '0')}-${f.anio}`;
}
