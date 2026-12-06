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

// Arranca con lo último que había en este navegador o, si no hay nada, con el Excel importado.
const recuperado = recuperarAutoguardado();
const almacen = crearAlmacen(recuperado ?? parsear(JSON.stringify(inicial)));
if (recuperado) almacen.reemplazar(recuperado, { nombreFichero: 'nova.json', sinGuardar: true });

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
