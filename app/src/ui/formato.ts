/** Formato de números en español y conversión según la unidad del catálogo. */
import type { Unidad } from '../datos/catalogo';

const nf = (dec: number) => new Intl.NumberFormat('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: true });
const cache = new Map<number, Intl.NumberFormat>();
const fmt = (dec: number) => {
  if (!cache.has(dec)) cache.set(dec, nf(dec));
  return cache.get(dec)!;
};

export const num = (v: number | null | undefined, dec = 0) => (v == null || !Number.isFinite(v) ? '—' : fmt(dec).format(v));
export const eur = (v: number | null | undefined, dec = 0) => (v == null || !Number.isFinite(v) ? '—' : `${num(v, dec)} €`);
export const pct = (v: number | null | undefined, dec = 1) => (v == null || !Number.isFinite(v) ? '—' : `${num(v * 100, dec)} %`);

export const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** Lee un número escrito en español ("1.234,5", "21 %", "44,99 €"). Devuelve null si no es válido. */
export function leerNumero(texto: string): number | null {
  const limpio = texto.replace(/[€%\s]/g, '').replace(/\./g, '').replace(',', '.');
  if (limpio === '' || limpio === '-') return null;
  const n = Number(limpio);
  return Number.isFinite(n) ? n : null;
}

/** Valor del modelo → texto del campo (los % se muestran ×100). */
export function aTexto(v: number | null | undefined, unidad: Unidad): string {
  if (v == null) return '';
  switch (unidad) {
    case 'anio':
    case 'mesActividad':
      return String(v);
    case 'pct': return num(v * 100, decimales(v * 100));
    case 'eur':
    case 'eurBase': return num(v, Number.isInteger(v) ? 0 : 2);
    default: return num(v, decimales(v));
  }
}

/** Texto del campo → valor del modelo. */
export function deTexto(t: string, unidad: Unidad): number | null {
  const n = leerNumero(t);
  if (n == null) return null;
  return unidad === 'pct' ? n / 100 : n;
}

function decimales(v: number): number {
  if (Number.isInteger(v)) return 0;
  const s = String(Math.round(v * 10000) / 10000);
  return Math.min(4, (s.split('.')[1] ?? '').length);
}

export const sufijo = (u: Unidad): string =>
  u === 'pct' ? '%' : u === 'eur' ? '€ IVA incl.' : u === 'eurBase' ? '€ sin IVA' : u === 'meses' ? 'meses' : '';
