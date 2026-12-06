// Primero: copia del HTML original (para "Exportar app con mis datos")
import { proyectoIncrustado } from './datos/appConDatos';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { CssBaseline, ThemeProvider } from '@mui/material';
import App from './App';
import { tema } from './ui/tema';
import { ProveedorAlmacen } from './ui/estado';
import { crearAlmacen } from './datos/almacen';
import { parsear } from './datos/archivo';
import { recuperarAutoguardado } from './datos/persistencia';
import inicial from './datos/proyecto-inicial.json';

// Arranque:
// 1) HTML con datos incrustados: esos datos (o el autoguardado si es una versión posterior del mismo proyecto).
// 2) Si no: lo último que había en este navegador o, si no hay nada, el Excel importado.
const incrustado = proyectoIncrustado();
const recuperado = recuperarAutoguardado();
const usarRecuperado = recuperado && (!incrustado || (recuperado.meta.creado === incrustado.meta.creado && recuperado.meta.modificado >= incrustado.meta.modificado));
const almacen = crearAlmacen(incrustado ?? parsear(JSON.stringify(inicial)));
if (usarRecuperado) almacen.reemplazar(recuperado!, { nombreFichero: 'nova.json', sinGuardar: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={tema}>
      <CssBaseline />
      <ProveedorAlmacen almacen={almacen}>
        <App />
      </ProveedorAlmacen>
    </ThemeProvider>
  </StrictMode>,
);
