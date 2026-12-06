/** Controles de edición reutilizables: número en español, mes, interruptor, factores mensuales. */
import { useEffect, useState } from 'react';
import { Box, InputAdornment, MenuItem, Select, Switch, TextField } from '@mui/material';
import type { Unidad } from '../datos/catalogo';
import { aTexto, deTexto, MESES, MESES_LARGOS, sufijo } from './formato';

/** Campo numérico que se confirma al salir o con Enter; admite "44,99", "21 %", "1.250". */
export function CampoNumero({
  id, valor, unidad, alCambiar, permitirVacio = false, ancho = 150, ariaLabel, compacto = false,
}: {
  id: string;
  valor: number | null;
  unidad: Unidad;
  alCambiar: (v: number | null) => void;
  permitirVacio?: boolean;
  ancho?: number | string;
  ariaLabel?: string;
  compacto?: boolean;
}) {
  const [texto, setTexto] = useState(aTexto(valor, unidad));
  const [error, setError] = useState(false);
  useEffect(() => setTexto(aTexto(valor, unidad)), [valor, unidad]);
  const confirmar = () => {
    const v = deTexto(texto, unidad);
    if (v == null && !(permitirVacio && texto.trim() === '')) {
      setError(true);
      return;
    }
    setError(false);
    if (v !== valor) alCambiar(v);
    setTexto(aTexto(v, unidad));
  };
  const suf = compacto ? (unidad === 'pct' ? '%' : '') : sufijo(unidad);
  return (
    <TextField
      id={id}
      value={texto}
      error={error}
      onChange={(e) => setTexto(e.target.value)}
      onBlur={confirmar}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
        if (e.key === 'Escape') setTexto(aTexto(valor, unidad));
      }}
      inputProps={{ inputMode: 'decimal', 'aria-label': ariaLabel, style: { textAlign: 'right', fontVariantNumeric: 'tabular-nums' } }}
      InputProps={suf ? { endAdornment: <InputAdornment position="end" sx={{ '& p': { fontSize: 12 } }}>{suf}</InputAdornment> } : undefined}
      placeholder={permitirVacio ? 'auto' : undefined}
      sx={{ width: ancho, '& .MuiInputBase-root': { background: '#fff' }, ...(compacto ? { '& input': { px: 0.75, py: 0.6, fontSize: 13 } } : {}) }}
    />
  );
}

export function SelectorMes({ id, valor, alCambiar }: { id: string; valor: number; alCambiar: (v: number) => void }) {
  return (
    <Select id={id} value={valor} onChange={(e) => alCambiar(Number(e.target.value))} sx={{ width: 150, background: '#fff' }}>
      {MESES_LARGOS.map((m, i) => (
        <MenuItem key={m} value={i + 1}>{m}</MenuItem>
      ))}
    </Select>
  );
}

export function Interruptor({ id, valor, alCambiar, etiqueta }: { id: string; valor: boolean; alCambiar: (v: boolean) => void; etiqueta: string }) {
  return <Switch id={id} checked={valor} onChange={(e) => alCambiar(e.target.checked)} inputProps={{ 'aria-label': etiqueta }} />;
}

/** 12 factores mensuales (enero–diciembre). */
export function Factores12({ id, valores, alCambiar }: { id: string; valores: number[]; alCambiar: (v: number[]) => void }) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(6, minmax(0, 1fr))', sm: 'repeat(12, minmax(0, 1fr))' }, gap: 0.75, width: '100%' }}>
      {MESES.map((m, i) => (
        <Box key={m} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 0.25 }}>
          <Box component="label" htmlFor={`${id}-${i}`} sx={{ fontSize: 11, fontWeight: 700, color: 'text.secondary', textAlign: 'center' }}>{m}</Box>
          <CampoNumero
            id={`${id}-${i}`}
            valor={valores[i]}
            unidad="factor"
            compacto
            ancho="100%"
            ariaLabel={`Factor de ${MESES_LARGOS[i]}`}
            alCambiar={(v) => {
              const nuevo = [...valores];
              nuevo[i] = v ?? 1;
              alCambiar(nuevo);
            }}
          />
        </Box>
      ))}
    </Box>
  );
}
