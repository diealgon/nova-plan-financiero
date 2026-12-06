/** Tabla financiera reutilizable: filas de conceptos × columnas (meses o años). */
import { Box, Tooltip } from '@mui/material';
import type { ReactNode } from 'react';
import { C } from './tema';

export interface Columna {
  clave: string;
  etiqueta: ReactNode;
  sub?: ReactNode;
  meses: number[]; // meses de actividad que agrega la columna
  destacada?: boolean;
}

export type Nivel = 'seccion' | 'normal' | 'subtotal' | 'total' | 'nota';

export interface FilaTabla {
  titulo: string;
  ayuda?: string;
  nivel?: Nivel;
  valor?: (meses: number[]) => number | null;
  formato?: (v: number) => string;
  /** Oculta la fila si vale 0 en todas las columnas. */
  ocultarSiCero?: boolean;
}

export function TablaFinanciera({ columnas, filas, minAncho = 900 }: { columnas: Columna[]; filas: FilaTabla[]; minAncho?: number }) {
  const celda = {
    px: 1, py: 0.7, borderBottom: `1px solid ${C.borde}`, fontSize: 13, textAlign: 'right' as const,
    fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' as const,
  };
  const visibles = filas.filter(
    (f) => !f.ocultarSiCero || !f.valor || columnas.some((c) => Math.abs(f.valor!(c.meses) ?? 0) > 0.005),
  );
  return (
    <Box sx={{ overflowX: 'auto', border: `1px solid ${C.borde}`, borderRadius: 3, background: '#fff' }}>
      <Box component="table" sx={{ borderCollapse: 'collapse', width: '100%', minWidth: minAncho }}>
        <thead>
          <tr>
            <Box component="th" sx={{ ...celda, textAlign: 'left', position: 'sticky', left: 0, background: '#fff', zIndex: 1, minWidth: 220 }}>
              Concepto
            </Box>
            {columnas.map((c) => (
              <Box component="th" key={c.clave} sx={{ ...celda, fontWeight: 800, background: c.destacada ? C.fondo : undefined }}>
                {c.etiqueta}
                {c.sub && <Box sx={{ fontSize: 10.5, fontWeight: 600, color: C.grisClaro }}>{c.sub}</Box>}
              </Box>
            ))}
          </tr>
        </thead>
        <tbody>
          {visibles.map((f, i) => {
            const n = f.nivel ?? 'normal';
            if (n === 'seccion') {
              return (
                <tr key={i}>
                  <Box component="th" colSpan={columnas.length + 1} sx={{ ...celda, textAlign: 'left', pt: 2, fontSize: 11.5, fontWeight: 800, letterSpacing: '.08em', color: C.naranja, background: '#fff', position: 'sticky', left: 0 }}>
                    {f.titulo.toUpperCase()}
                  </Box>
                </tr>
              );
            }
            const fondo = n === 'total' ? C.naranjaSuave : n === 'subtotal' ? C.fondo : '#fff';
            const peso = n === 'total' ? 900 : n === 'subtotal' ? 800 : 500;
            return (
              <Box component="tr" key={i} sx={{ background: fondo }}>
                <Box component="th" scope="row" sx={{ ...celda, textAlign: 'left', position: 'sticky', left: 0, background: fondo, zIndex: 1, fontWeight: peso, color: n === 'nota' ? C.gris : C.texto, pl: n === 'normal' || n === 'nota' ? 2 : 1 }}>
                  {f.ayuda ? <Tooltip title={f.ayuda} placement="right"><span style={{ borderBottom: `1px dotted ${C.grisClaro}` }}>{f.titulo}</span></Tooltip> : f.titulo}
                </Box>
                {columnas.map((c) => {
                  const v = f.valor ? f.valor(c.meses) : null;
                  return (
                    <Box component="td" key={c.clave} sx={{ ...celda, fontWeight: peso, color: v != null && v < -0.005 ? C.rojo : n === 'nota' ? C.gris : C.texto, background: c.destacada ? 'rgba(13,13,18,.025)' : undefined }}>
                      {v == null ? '—' : (f.formato ?? String)(v)}
                    </Box>
                  );
                })}
              </Box>
            );
          })}
        </tbody>
      </Box>
    </Box>
  );
}

/** Agregadores sobre series mensuales. */
export const suma = (serie: number[]) => (meses: number[]) => meses.reduce((a, m) => a + (serie[m] ?? 0), 0);
export const fin = (serie: number[]) => (meses: number[]) => serie[meses[meses.length - 1]] ?? null;
export const ratio = (a: (ms: number[]) => number | null, b: (ms: number[]) => number | null) => (meses: number[]) => {
  const x = a(meses);
  const y = b(meses);
  return x == null || y == null || y === 0 ? null : x / y;
};
