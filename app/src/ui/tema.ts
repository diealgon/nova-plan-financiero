/**
 * Tema visual inspirado en nova-one.es (mismo diseñador): base clara, texto casi negro,
 * acento naranja en degradado, secundario azul-violeta, fuente del sistema,
 * titulares muy pesados, botones en píldora y tarjetas redondeadas con sombra suave.
 * Solo modo claro (decisión B3f).
 */
import { createTheme } from '@mui/material/styles';

export const C = {
  fondo: '#F5F7FA',
  superficie: '#FFFFFF',
  texto: '#1A1A2E',
  negro: '#0D0D12',
  gris: '#5B5D66',
  grisClaro: '#A6A8B0',
  borde: '#E4E6EC',
  naranja: '#EA580C',
  naranjaOscuro: '#C2410C',
  naranjaSuave: '#FFF1E8',
  azul: '#477BFF',
  azulSuave: '#EEF3FF',
  verde: '#16A34A',
  ambar: '#D97706',
  rojo: '#DC2626',
  degradado: 'linear-gradient(135deg, #FF5A22 0%, #FF7A1A 50%, #FFB347 100%)',
  degradadoBoton: 'linear-gradient(135deg, #C2410C 0%, #E4570C 50%, #F26B12 100%)',
  degradadoAzul: 'linear-gradient(135deg, #22C7FF 0%, #477BFF 52%, #7B00FF 100%)',
} as const;

/** Colores de series en gráficos (validados: contraste y separación para daltonismo). */
export const SERIE = { a: '#E4570C', b: '#477BFF', referencia: '#A6A8B0' } as const;

export const FUENTE = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

export const tema = createTheme({
  palette: {
    mode: 'light',
    primary: { main: C.naranja, dark: C.naranjaOscuro, contrastText: '#fff' },
    secondary: { main: C.azul },
    success: { main: C.verde },
    warning: { main: C.ambar },
    error: { main: C.rojo },
    background: { default: C.fondo, paper: C.superficie },
    text: { primary: C.texto, secondary: C.gris },
    divider: C.borde,
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: FUENTE,
    h1: { fontWeight: 900, fontSize: '2rem', letterSpacing: '-0.02em' },
    h2: { fontWeight: 800, fontSize: '1.45rem', letterSpacing: '-0.01em' },
    h3: { fontWeight: 800, fontSize: '1.1rem' },
    subtitle2: { fontWeight: 700 },
    overline: { fontWeight: 800, letterSpacing: '0.08em', color: C.naranja },
    body2: { fontSize: '0.875rem' },
    button: { textTransform: 'none', fontWeight: 700 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { background: C.fondo, color: C.texto, WebkitFontSmoothing: 'antialiased' },
        '.num': { fontVariantNumeric: 'tabular-nums' },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 999, paddingInline: 16 },
        containedPrimary: { background: C.degradadoBoton },
      },
    },
    MuiPaper: { styleOverrides: { rounded: { borderRadius: 20 } } },
    MuiCard: {
      styleOverrides: { root: { borderRadius: 20, boxShadow: '0 1px 2px rgba(13,13,18,.04), 0 6px 20px rgba(13,13,18,.05)' } },
    },
    MuiChip: { styleOverrides: { root: { fontWeight: 700 } } },
    MuiTextField: { defaultProps: { size: 'small' } },
    MuiSelect: { defaultProps: { size: 'small' } },
    MuiTooltip: { defaultProps: { arrow: true } },
  },
});
