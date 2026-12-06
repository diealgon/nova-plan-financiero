/**
 * Estructura de la app: barra lateral oscura (como el panel de NOVA One) con la
 * navegación, barra superior con escenario y fichero, y la página activa.
 * Rutas por hash (#supuestos, #plan-mensual…) para poder enlazar cada página.
 */
import { useEffect, useState, type ReactNode } from 'react';
import {
  Box, Chip, Drawer, IconButton, List, ListItemButton, ListItemIcon, ListItemText, ListSubheader, Tooltip,
  Typography, useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import MenuIcon from '@mui/icons-material/Menu';
import SpeedIcon from '@mui/icons-material/Speed';
import TuneIcon from '@mui/icons-material/Tune';
import RuleIcon from '@mui/icons-material/Rule';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import TableChartIcon from '@mui/icons-material/TableChart';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import { Logo } from './Logo';
import { C } from './tema';
import { BarraSuperior } from './BarraSuperior';

export type IdPagina = 'indicadores' | 'simulador' | 'supuestos' | 'plan-mensual' | 'proyeccion' | 'seguimiento' | 'tesoreria' | 'deuda';

interface DefPagina {
  id: IdPagina;
  titulo: string;
  icono: ReactNode;
  disponible: boolean;
  version?: string;
}

export const PAGINAS: DefPagina[] = [
  { id: 'indicadores', titulo: 'Indicadores', icono: <SpeedIcon />, disponible: false, version: 'fase 5' },
  { id: 'simulador', titulo: 'Simulador', icono: <TuneIcon />, disponible: false, version: 'fase 6' },
  { id: 'supuestos', titulo: 'Supuestos y reglas', icono: <RuleIcon />, disponible: true },
  { id: 'plan-mensual', titulo: 'Plan mensual', icono: <CalendarMonthIcon />, disponible: true },
  { id: 'proyeccion', titulo: 'Proyección', icono: <TableChartIcon />, disponible: false, version: 'fase 5' },
  { id: 'seguimiento', titulo: 'Seguimiento', icono: <CompareArrowsIcon />, disponible: false, version: 'v2' },
  { id: 'tesoreria', titulo: 'Tesorería', icono: <AccountBalanceWalletIcon />, disponible: false, version: 'v2' },
  { id: 'deuda', titulo: 'Deuda', icono: <AccountBalanceIcon />, disponible: false, version: 'v2' },
];

const ANCHO = 248;

function leerHash(): IdPagina {
  const h = (typeof location !== 'undefined' ? location.hash.slice(1) : '') as IdPagina;
  return PAGINAS.some((p) => p.id === h) ? h : 'supuestos';
}

export function usePagina(): [IdPagina, (p: IdPagina) => void] {
  const [p, setP] = useState<IdPagina>(leerHash);
  useEffect(() => {
    const f = () => setP(leerHash());
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  return [p, (id) => (location.hash = id)];
}

function Navegacion({ activa, ir }: { activa: IdPagina; ir: (p: IdPagina) => void }) {
  const item = (p: DefPagina) => (
    <ListItemButton
      key={p.id}
      selected={p.id === activa}
      onClick={() => ir(p.id)}
      sx={{
        borderRadius: 3, mx: 1.5, mb: 0.5, color: p.disponible ? 'rgba(255,255,255,.86)' : 'rgba(255,255,255,.42)',
        '&.Mui-selected, &.Mui-selected:hover': { background: 'rgba(255,122,26,.16)', color: '#fff' },
        '&.Mui-selected .MuiListItemIcon-root': { color: '#FF7A1A' },
        '&:hover': { background: 'rgba(255,255,255,.06)' },
      }}
    >
      <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}>{p.icono}</ListItemIcon>
      <ListItemText primary={p.titulo} primaryTypographyProps={{ fontWeight: 700, fontSize: 14 }} />
      {!p.disponible && (
        <Chip label={p.version} size="small" sx={{ height: 20, fontSize: 10.5, color: 'rgba(255,255,255,.6)', background: 'rgba(255,255,255,.08)' }} />
      )}
    </ListItemButton>
  );
  const sub = (t: string) => (
    <ListSubheader disableSticky sx={{ background: 'transparent', color: 'rgba(255,255,255,.4)', fontWeight: 800, fontSize: 11, letterSpacing: '.08em', lineHeight: '32px', mt: 1 }}>
      {t}
    </ListSubheader>
  );
  return (
    <Box sx={{ height: '100%', background: C.negro, display: 'flex', flexDirection: 'column', pt: 'env(safe-area-inset-top, 0px)' }}>
      <Box sx={{ px: 2.5, py: 2.5 }}>
        <Logo claro />
      </Box>
      <List dense disablePadding>
        {sub('ANALIZAR')}
        {PAGINAS.slice(0, 2).map(item)}
        {sub('PLANIFICAR')}
        {PAGINAS.slice(2, 5).map(item)}
        {sub('SEGUIR LA REALIDAD')}
        {PAGINAS.slice(5).map(item)}
      </List>
      <Box sx={{ flex: 1 }} />
      <Typography sx={{ px: 2.5, pb: 2, fontSize: 11.5, color: 'rgba(255,255,255,.38)' }}>
        Versión 1 en construcción
      </Typography>
    </Box>
  );
}

export function Marco({ activa, ir, children }: { activa: IdPagina; ir: (p: IdPagina) => void; children: ReactNode }) {
  const theme = useTheme();
  const escritorio = useMediaQuery(theme.breakpoints.up('md'));
  const [abierto, setAbierto] = useState(false);
  const navegar = (p: IdPagina) => {
    ir(p);
    setAbierto(false);
  };
  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      {escritorio ? (
        <Box component="nav" sx={{ width: ANCHO, flexShrink: 0, position: 'sticky', top: 0, height: '100vh' }}>
          <Navegacion activa={activa} ir={navegar} />
        </Box>
      ) : (
        <Drawer open={abierto} onClose={() => setAbierto(false)} PaperProps={{ sx: { width: ANCHO, border: 0 } }}>
          <Navegacion activa={activa} ir={navegar} />
        </Drawer>
      )}
      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <BarraSuperior
          menu={
            !escritorio && (
              <Tooltip title="Menú">
                <IconButton onClick={() => setAbierto(true)} edge="start" aria-label="Abrir el menú">
                  <MenuIcon />
                </IconButton>
              </Tooltip>
            )
          }
        />
        <Box
          component="main"
          sx={{
            flex: 1, minWidth: 0, pb: 6, pt: 3,
            pl: { xs: 'max(16px, env(safe-area-inset-left, 0px))', md: 4 },
            pr: { xs: 'max(16px, env(safe-area-inset-right, 0px))', md: 4 },
          }}
        >
          {children}
        </Box>
      </Box>
    </Box>
  );
}
