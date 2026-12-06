/**
 * Visuales de indicadores (SVG propio, ligeros): gauge, barra bala, progreso,
 * cascada, barra apilada, línea de hitos y anillo de condiciones.
 * Regla: gauge = ratio contra umbral; barras = comparar; líneas = tendencia; progreso = meta.
 */
import { Box, Typography } from '@mui/material';
import { C } from './tema';

const T = { fontSize: 11, fill: C.gris, fontFamily: 'inherit' } as const;

// ---------------- Gauge semicircular con zonas

export interface Zona {
  hasta: number;
  color: string;
}

const punto = (t: number, r: number) => [100 - r * Math.cos(Math.PI * t), 100 - r * Math.sin(Math.PI * t)];
function arco(t0: number, t1: number, r: number) {
  const [x0, y0] = punto(t0, r);
  const [x1, y1] = punto(t1, r);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

export function Gauge({ valor, min, max, zonas, marcas = [], texto, etiqueta, textoMin, textoMax }: {
  valor: number | null; min: number; max: number; zonas: Zona[]; marcas?: { valor: number; texto: string }[];
  texto: string; etiqueta: string; textoMin?: string; textoMax?: string;
}) {
  const t = (v: number) => Math.max(0, Math.min(1, (v - min) / (max - min)));
  let desde = 0;
  const arcos = zonas.map((z) => {
    const hasta = t(z.hasta);
    const d = arco(desde, Math.max(desde + 0.001, hasta), 80);
    desde = hasta;
    return { d, color: z.color };
  });
  const tv = valor == null ? null : t(valor);
  const [ax, ay] = tv == null ? [100, 100] : punto(tv, 64);
  return (
    <svg viewBox="0 0 200 122" width="100%" style={{ maxWidth: 260, display: 'block', margin: '0 auto' }} role="img" aria-label={`${etiqueta}: ${texto}`}>
      {arcos.map((a, i) => <path key={i} d={a.d} fill="none" stroke={a.color} strokeWidth={14} />)}
      {marcas.map((mk) => {
        const [x0, y0] = punto(t(mk.valor), 70);
        const [x1, y1] = punto(t(mk.valor), 92);
        const [xt, yt] = punto(t(mk.valor), 100);
        return (
          <g key={mk.texto}>
            <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={C.texto} strokeWidth={2} />
            <text x={xt} y={yt - 2} textAnchor="middle" style={T}>{mk.texto}</text>
          </g>
        );
      })}
      {tv != null && <line x1={100} y1={100} x2={ax} y2={ay} stroke={C.texto} strokeWidth={3} strokeLinecap="round" />}
      <circle cx={100} cy={100} r={5} fill={C.texto} />
      <text x={20} y={118} textAnchor="middle" style={T}>{textoMin ?? min}</text>
      <text x={180} y={118} textAnchor="middle" style={T}>{textoMax ?? `${max}+`}</text>
    </svg>
  );
}

/** Zonas estándar de semáforo para un "más es mejor" con umbrales (rojo < b ≤ ámbar < a ≤ verde). */
export const zonasMayor = (a: number, b: number, max: number): Zona[] => [
  { hasta: b, color: C.rojo }, { hasta: a, color: C.ambar }, { hasta: max, color: C.verde },
];
/** "Menos es mejor": verde ≤ a < ámbar ≤ b < rojo. */
export const zonasMenor = (a: number, b: number, max: number): Zona[] => [
  { hasta: a, color: C.verde }, { hasta: b, color: C.ambar }, { hasta: max, color: C.rojo },
];

// ---------------- Barra bala: valor frente a una o varias referencias

export function BarraBala({ valor, max, referencias, texto, etiqueta }: {
  valor: number; max: number; referencias: { valor: number; texto: string; discontinua?: boolean }[]; texto: string; etiqueta: string;
}) {
  const x = (v: number) => 4 + (Math.max(0, Math.min(v, max)) / max) * 252;
  return (
    <svg viewBox="0 0 260 74" width="100%" role="img" aria-label={`${etiqueta}: ${texto}`}>
      <rect x={4} y={22} width={252} height={22} rx={4} fill={C.fondo} />
      <rect x={4} y={27} width={Math.max(2, x(valor) - 4)} height={12} rx={3} fill={C.naranja} />
      {referencias.map((r, i) => (
        <g key={r.texto}>
          <line x1={x(r.valor)} y1={16} x2={x(r.valor)} y2={50} stroke={r.discontinua ? C.gris : C.texto} strokeWidth={2} strokeDasharray={r.discontinua ? '3 2' : undefined} />
          <text x={x(r.valor)} y={i % 2 === 0 ? 12 : 64} textAnchor={x(r.valor) > 200 ? 'end' : 'start'} style={T}>{r.texto}</text>
        </g>
      ))}
    </svg>
  );
}

// ---------------- Progreso hacia una meta

export function Progreso({ pct, color = C.naranja, etiqueta }: { pct: number; color?: string; etiqueta: string }) {
  const p = Math.max(0, Math.min(1, pct));
  return (
    <Box role="progressbar" aria-label={etiqueta} aria-valuenow={Math.round(p * 100)} aria-valuemin={0} aria-valuemax={100}
      sx={{ height: 10, borderRadius: 5, background: C.fondo, overflow: 'hidden', mt: 0.5 }}>
      <Box sx={{ width: `${p * 100}%`, height: '100%', background: color, borderRadius: 5 }} />
    </Box>
  );
}

// ---------------- Barra apilada (reparto de un total)

export function BarraApilada({ partes, etiqueta, formato }: {
  partes: { texto: string; valor: number; color: string }[]; etiqueta: string; formato: (v: number) => string;
}) {
  const total = partes.reduce((a, p) => a + Math.max(0, p.valor), 0) || 1;
  return (
    <Box role="img" aria-label={`${etiqueta}: ${partes.map((p) => `${p.texto} ${formato(p.valor)}`).join(', ')}`}>
      <Box sx={{ display: 'flex', gap: '2px', height: 16, borderRadius: 1, overflow: 'hidden', mt: 0.5 }}>
        {partes.filter((p) => p.valor > 0).map((p) => (
          <Box key={p.texto} sx={{ width: `${(p.valor / total) * 100}%`, background: p.color }} />
        ))}
      </Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 0.75 }}>
        {partes.map((p) => (
          <Box key={p.texto} sx={{ display: 'flex', alignItems: 'center', gap: 0.5, fontSize: 12, color: C.gris }}>
            <Box sx={{ width: 10, height: 10, borderRadius: '2px', background: p.color }} />
            {p.texto} {formato(p.valor)}
          </Box>
        ))}
      </Box>
    </Box>
  );
}

// ---------------- Cascada (de una referencia a un resultado pasando por efectos)

export function Cascada({ pasos, formato, etiqueta }: {
  pasos: { texto: string; valor: number; tipo: 'total' | 'delta' }[]; formato: (v: number) => string; etiqueta: string;
}) {
  let acum = 0;
  const barras = pasos.map((p) => {
    const ini = p.tipo === 'total' ? 0 : acum;
    const fin = p.tipo === 'total' ? p.valor : acum + p.valor;
    acum = fin;
    return { ...p, ini, fin };
  });
  const maxV = Math.max(...barras.flatMap((b) => [b.ini, b.fin]), 1);
  const minV = Math.min(0, ...barras.flatMap((b) => [b.ini, b.fin]));
  const y = (v: number) => 14 + ((maxV - v) / (maxV - minV)) * 70;
  const ancho = 260 / barras.length;
  return (
    <svg viewBox="0 0 260 112" width="100%" role="img" aria-label={`${etiqueta}: ${pasos.map((p) => `${p.texto} ${formato(p.valor)}`).join(', ')}`}>
      <line x1={0} y1={y(0)} x2={260} y2={y(0)} stroke={C.borde} />
      {barras.map((b, i) => {
        const top = y(Math.max(b.ini, b.fin));
        const h = Math.max(2, Math.abs(y(b.ini) - y(b.fin)));
        const color = b.tipo === 'total' ? (i === 0 ? C.grisClaro : C.naranja) : b.valor >= 0 ? C.verde : C.rojo;
        const cx = i * ancho + ancho / 2;
        return (
          <g key={b.texto}>
            <rect x={cx - 16} y={top} width={32} height={h} rx={3} fill={color} />
            <text x={cx} y={top - 3} textAnchor="middle" style={{ ...T, fill: C.texto, fontWeight: 700 }}>
              {b.tipo === 'delta' && b.valor > 0 ? '+' : ''}{formato(b.valor)}
            </text>
            <text x={cx} y={106} textAnchor="middle" style={T}>{b.texto}</text>
          </g>
        );
      })}
    </svg>
  );
}

// ---------------- Línea de hitos (fechas clave)

export function LineaHitos({ hitos, desde, hasta }: {
  hitos: { texto: string; t: number | null; clave?: boolean; hueco?: boolean; fecha: string }[];
  desde: number; // año
  hasta: number;
}) {
  const ancho = 1000;
  const x = (t: number) => 40 + ((t - desde) / (hasta - desde)) * (ancho - 80);
  const visibles = hitos.filter((h) => h.t != null).sort((a, b) => a.t! - b.t!);
  const anos = Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i);
  return (
    <Box sx={{ overflowX: 'auto' }}>
      <svg viewBox={`0 0 ${ancho} 112`} width="100%" style={{ minWidth: 640 }} role="img"
        aria-label={`Fechas clave: ${visibles.map((h) => `${h.texto} ${h.fecha}`).join(', ')}`}>
        <line x1={40} y1={56} x2={ancho - 40} y2={56} stroke={C.borde} strokeWidth={3} />
        {anos.map((a) => (
          <g key={a}>
            <line x1={x(a)} y1={50} x2={x(a)} y2={62} stroke={C.grisClaro} />
            <text x={x(a)} y={78} textAnchor="middle" style={T}>{a}</text>
          </g>
        ))}
        {visibles.map((h, i) => {
          const arriba = i % 2 === 0;
          const cx = x(h.t!);
          return (
            <g key={h.texto}>
              <line x1={cx} y1={arriba ? 30 : 82} x2={cx} y2={56} stroke={h.clave ? C.naranja : C.grisClaro} strokeWidth={1.5} />
              {h.hueco
                ? <circle cx={cx} cy={56} r={6} fill="#fff" stroke={C.gris} strokeWidth={2} />
                : <circle cx={cx} cy={56} r={h.clave ? 8 : 6} fill={h.clave ? C.naranja : C.verde} stroke="#fff" strokeWidth={2} />}
              <text x={cx} y={arriba ? 14 : 96} textAnchor="middle" style={{ ...T, fill: C.texto, fontWeight: 800 }}>{h.texto}</text>
              <text x={cx} y={arriba ? 26 : 108} textAnchor="middle" style={T}>{h.fecha}</text>
            </g>
          );
        })}
      </svg>
    </Box>
  );
}

// ---------------- Anillo "n de N"

export function Anillo({ n, total, etiqueta }: { n: number; total: number; etiqueta: string }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
      <svg viewBox="0 0 80 80" width={72} height={72} role="img" aria-label={`${etiqueta}: ${n} de ${total}`}>
        <circle cx={40} cy={40} r={r} fill="none" stroke={C.fondo} strokeWidth={9} />
        <circle cx={40} cy={40} r={r} fill="none" stroke={n === total ? C.verde : C.naranja} strokeWidth={9} strokeLinecap="round"
          strokeDasharray={`${(n / total) * c} ${c}`} transform="rotate(-90 40 40)" />
        <text x={40} y={45} textAnchor="middle" style={{ fontSize: 16, fontWeight: 900, fill: C.texto }}>{n}/{total}</text>
      </svg>
      <Typography sx={{ fontSize: 12.5, color: C.gris }}>condiciones cumplidas</Typography>
    </Box>
  );
}
