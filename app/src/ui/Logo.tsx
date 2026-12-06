/** Símbolo de llama de nova-one.es (decisión P5) + nombre de la app. */
import { Box, Typography } from '@mui/material';

export function Llama({ size = 28 }: { size?: number }) {
  return (
    <svg width={size * (288 / 348)} height={size} viewBox="-14 -14 288 348" aria-hidden="true">
      <defs>
        <linearGradient id="novaGradient" x1="0%" y1="0%" x2="55%" y2="100%">
          <stop offset="0%" stopColor="#FF5A22" />
          <stop offset="50%" stopColor="#FF7A1A" />
          <stop offset="100%" stopColor="#FFB347" />
        </linearGradient>
      </defs>
      <path fill="url(#novaGradient)" d="M245 0 C174 12 104 47 60 99 C30 135 12 177 6 220 C44 178 91 149 145 132 C190 118 224 79 245 0 Z" />
      <path fill="url(#novaGradient)" d="M213 118 C164 130 119 154 83 188 C50 220 28 258 15 305 C72 295 126 269 164 229 C190 202 205 166 213 118 Z" />
    </svg>
  );
}

export function Logo({ claro = false }: { claro?: boolean }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
      <Llama />
      <Box sx={{ lineHeight: 1.05 }}>
        <Typography sx={{ fontWeight: 900, fontSize: 17, color: claro ? '#fff' : 'text.primary', letterSpacing: '-0.01em' }}>
          NOVA Fitness
        </Typography>
        <Typography sx={{ fontWeight: 700, fontSize: 12, color: claro ? 'rgba(255,255,255,.62)' : 'text.secondary' }}>
          Plan financiero
        </Typography>
      </Box>
    </Box>
  );
}
