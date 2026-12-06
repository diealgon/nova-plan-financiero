/** Tarjeta de indicador (normal o destacada ★) con semáforo. */
import type { ReactNode } from 'react';
import { Box, Card, Chip, Tooltip, Typography } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import StarIcon from '@mui/icons-material/Star';
import type { Color } from '../engine/modelo/indicadores';
import { C } from './tema';

const SEMAFORO: Record<Color, { texto: string; color: string; fondo: string; icono: ReactNode }> = {
  verde: { texto: 'Bien', color: '#166534', fondo: '#DCFCE7', icono: <CheckCircleIcon sx={{ fontSize: 16 }} /> },
  ambar: { texto: 'Atención', color: '#92400E', fondo: '#FEF3C7', icono: <WarningAmberIcon sx={{ fontSize: 16 }} /> },
  rojo: { texto: 'Riesgo', color: '#991B1B', fondo: '#FEE2E2', icono: <ErrorOutlineIcon sx={{ fontSize: 16 }} /> },
};

export function Semaforo({ color }: { color: Color | null }) {
  if (!color) return null;
  const s = SEMAFORO[color];
  return <Chip size="small" icon={s.icono as never} label={s.texto} sx={{ height: 22, color: s.color, background: s.fondo, '& .MuiChip-icon': { color: s.color } }} />;
}

export interface PropsKpi {
  titulo: string;
  valor: ReactNode;
  detalle?: ReactNode;
  semaforo?: Color | null;
  estrella?: boolean;
  ayuda?: string;
  children?: ReactNode;
}

export function Kpi({ titulo, valor, detalle, semaforo, estrella, ayuda, children }: PropsKpi) {
  return (
    <Card
      sx={{
        p: estrella ? 2.25 : 1.75, display: 'flex', flexDirection: 'column', gap: 0.5, minWidth: 0,
        ...(estrella
          ? { background: 'linear-gradient(160deg, #FFFFFF 55%, #FFF1E8 100%)', boxShadow: '0 2px 4px rgba(194,65,12,.08), 0 12px 32px rgba(194,65,12,.12)', border: '1px solid #FFD9C2' }
          : { boxShadow: 'none', border: `1px solid ${C.borde}` }),
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, minHeight: 24 }}>
        {estrella && <StarIcon sx={{ fontSize: 16, color: C.naranja }} aria-label="Indicador clave" />}
        <Tooltip title={ayuda ?? ''} disableHoverListener={!ayuda}>
          <Typography sx={{ fontSize: 12.5, fontWeight: 800, color: C.gris, letterSpacing: '.02em', flex: 1, minWidth: 0, ...(ayuda ? { textDecoration: 'underline dotted', textUnderlineOffset: 3 } : {}) }}>
            {titulo}
          </Typography>
        </Tooltip>
        <Semaforo color={semaforo ?? null} />
      </Box>
      <Typography className="num" sx={{ fontSize: estrella ? 30 : 21, fontWeight: 900, letterSpacing: '-0.02em', lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }}>
        {valor}
      </Typography>
      {detalle && <Typography sx={{ fontSize: 12.5, color: C.gris }}>{detalle}</Typography>}
      {children}
    </Card>
  );
}
