/** Barra superior: escenario activo, variantes, fichero (abrir / guardar) y avisos. */
import { useState, type ReactNode } from 'react';
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Divider, IconButton, ListItemIcon,
  ListItemText, Menu, MenuItem, Select, Snackbar, TextField, Tooltip, Typography,
} from '@mui/material';
import FolderOpenIcon from '@mui/icons-material/FolderOpen';
import SaveIcon from '@mui/icons-material/Save';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import TableViewIcon from '@mui/icons-material/TableView';
import WebIcon from '@mui/icons-material/Web';
import DataObjectIcon from '@mui/icons-material/DataObject';
import { ofrecerFichero } from '../datos/descargas';
import { htmlConDatos } from '../datos/appConDatos';
import { serializar } from '../datos/archivo';

const hoy = () => new Date().toISOString().slice(0, 10);
import { useAlmacen } from './estado';
import { C } from './tema';

type Dialogo = null | { tipo: 'nueva' | 'renombrar'; valor: string } | { tipo: 'borrar' };

export function BarraSuperior({ menu }: { menu?: ReactNode }) {
  const { al, estado } = useAlmacen();
  const { archivo, escenarioActivo } = estado;
  const [ancla, setAncla] = useState<HTMLElement | null>(null);
  const [anclaExportar, setAnclaExportar] = useState<HTMLElement | null>(null);
  const [dialogo, setDialogo] = useState<Dialogo>(null);
  const [mensaje, setMensaje] = useState<{ texto: string; tipo: 'success' | 'error' | 'info' } | null>(null);
  const variante = archivo.variantes.find((v) => v.id === escenarioActivo);

  const accion = async (f: () => Promise<unknown> | unknown, ok?: string) => {
    try {
      const r = await f();
      if (ok && r !== false) setMensaje({ texto: ok, tipo: 'success' });
    } catch (e) {
      setMensaje({ texto: (e as Error).message, tipo: 'error' });
    }
  };

  const confirmarDialogo = () => {
    if (!dialogo) return;
    if (dialogo.tipo === 'nueva' && dialogo.valor.trim()) al.crearVariante(dialogo.valor.trim(), variante?.id);
    if (dialogo.tipo === 'renombrar' && variante && dialogo.valor.trim()) al.renombrarVariante(variante.id, dialogo.valor.trim());
    if (dialogo.tipo === 'borrar' && variante) al.borrarVariante(variante.id);
    setDialogo(null);
  };

  return (
    <Box
      component="header"
      sx={{
        position: 'sticky', top: 'env(safe-area-inset-top, 0px)', zIndex: 5, background: 'rgba(245,247,250,.92)',
        backdropFilter: 'blur(8px)', borderBottom: `1px solid ${C.borde}`,
        pl: { xs: 'max(16px, env(safe-area-inset-left, 0px))', md: 4 }, pr: { xs: 'max(16px, env(safe-area-inset-right, 0px))', md: 4 },
        py: 1.25, display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap',
      }}
    >
      {menu}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
        <Typography sx={{ fontSize: 12, fontWeight: 800, color: 'text.secondary', letterSpacing: '.06em' }}>ESCENARIO</Typography>
        <Select
          id="selector-escenario"
          value={escenarioActivo}
          onChange={(e) => al.seleccionarEscenario(e.target.value)}
          sx={{ minWidth: 190, background: C.superficie, borderRadius: 999, fontWeight: 700 }}
        >
          <MenuItem value="presupuesto">Presupuesto</MenuItem>
          <Divider />
          {archivo.variantes.map((v) => (
            <MenuItem key={v.id} value={v.id}>
              {v.nombre}
            </MenuItem>
          ))}
        </Select>
        <Tooltip title="Variantes">
          <IconButton aria-label="Opciones de variantes" onClick={(e) => setAncla(e.currentTarget)}>
            <MoreVertIcon />
          </IconButton>
        </Tooltip>
        <Menu anchorEl={ancla} open={!!ancla} onClose={() => setAncla(null)}>
          <MenuItem onClick={() => { setAncla(null); setDialogo({ tipo: 'nueva', valor: '' }); }}>
            <ListItemIcon><AddIcon fontSize="small" /></ListItemIcon>
            {variante ? `Nueva variante a partir de "${variante.nombre}"` : 'Nueva variante'}
          </MenuItem>
          <MenuItem disabled={!variante} onClick={() => { setAncla(null); setDialogo({ tipo: 'renombrar', valor: variante?.nombre ?? '' }); }}>
            <ListItemIcon><EditIcon fontSize="small" /></ListItemIcon>
            Renombrar variante
          </MenuItem>
          <MenuItem disabled={!variante} onClick={() => { setAncla(null); setDialogo({ tipo: 'borrar' }); }}>
            <ListItemIcon><DeleteOutlineIcon fontSize="small" /></ListItemIcon>
            Borrar variante
          </MenuItem>
        </Menu>
      </Box>

      <Box sx={{ flex: 1 }} />

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        <Typography noWrap sx={{ fontSize: 13, color: 'text.secondary', maxWidth: 200, display: { xs: 'none', sm: 'block' } }} title={estado.nombreFichero}>
          {estado.nombreFichero}
        </Typography>
        {estado.sinGuardar ? (
          <Chip size="small" label="Sin guardar" sx={{ background: C.naranjaSuave, color: C.naranjaOscuro }} />
        ) : (
          <Chip size="small" label="Guardado" variant="outlined" />
        )}
        <Button startIcon={<FolderOpenIcon />} variant="outlined" color="inherit" onClick={() => accion(() => al.abrir())}>
          Abrir
        </Button>
        <Button startIcon={<SaveIcon />} variant="contained" onClick={() => accion(() => al.guardar(), 'Proyecto guardado')}>
          Guardar
        </Button>
        <Button startIcon={<FileDownloadIcon />} color="inherit" onClick={(e) => setAnclaExportar(e.currentTarget)} aria-haspopup="menu">
          Exportar
        </Button>
        <Menu anchorEl={anclaExportar} open={!!anclaExportar} onClose={() => setAnclaExportar(null)}>
          <MenuItem onClick={() => { setAnclaExportar(null); accion(async () => {
            const { exportarExcel } = await import('../datos/exportarExcel');
            return ofrecerFichero(`NOVA-plan-financiero-${hoy()}.xlsx`, await exportarExcel(archivo));
          }, 'Excel exportado'); }}>
            <ListItemIcon><TableViewIcon fontSize="small" /></ListItemIcon>
            <ListItemText primary="Excel (.xlsx)" secondary="Hojas del modelo + una mensual por escenario" />
          </MenuItem>
          <MenuItem onClick={() => { setAnclaExportar(null); accion(() => ofrecerFichero(`NOVA-plan-financiero-${hoy()}.html`, htmlConDatos(archivo), 'text/html'), 'App con tus datos exportada'); }}>
            <ListItemIcon><WebIcon fontSize="small" /></ListItemIcon>
            <ListItemText primary="App con mis datos (.html)" secondary="Un único fichero: quien lo abra ve lo mismo que tú" />
          </MenuItem>
          <MenuItem onClick={() => { setAnclaExportar(null); accion(() => ofrecerFichero('nova.json', serializar(archivo), 'application/json'), 'Proyecto descargado'); }}>
            <ListItemIcon><DataObjectIcon fontSize="small" /></ListItemIcon>
            <ListItemText primary="Proyecto (nova.json)" secondary="Para abrirlo en otra copia de la app" />
          </MenuItem>
        </Menu>
      </Box>

      <Dialog open={!!dialogo} onClose={() => setDialogo(null)} fullWidth maxWidth="xs">
        {dialogo?.tipo === 'borrar' ? (
          <>
            <DialogTitle>Borrar "{variante?.nombre}"</DialogTitle>
            <DialogContent>
              <Typography>Se borran sus cambios. El Presupuesto y las demás variantes no se tocan.</Typography>
            </DialogContent>
          </>
        ) : (
          <>
            <DialogTitle>{dialogo?.tipo === 'nueva' ? 'Nueva variante' : 'Renombrar variante'}</DialogTitle>
            <DialogContent>
              <TextField
                id="nombre-variante"
                autoFocus
                fullWidth
                label="Nombre"
                value={dialogo && 'valor' in dialogo ? dialogo.valor : ''}
                onChange={(e) => dialogo && 'valor' in dialogo && setDialogo({ ...dialogo, valor: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && confirmarDialogo()}
                sx={{ mt: 1 }}
                helperText={dialogo?.tipo === 'nueva' ? 'Por ejemplo: "Apertura en junio" o "Cuota a 42,99 €".' : undefined}
              />
            </DialogContent>
          </>
        )}
        <DialogActions>
          <Button color="inherit" onClick={() => setDialogo(null)}>Cancelar</Button>
          <Button variant="contained" color={dialogo?.tipo === 'borrar' ? 'error' : 'primary'} onClick={confirmarDialogo}>
            {dialogo?.tipo === 'borrar' ? 'Borrar' : dialogo?.tipo === 'nueva' ? 'Crear' : 'Renombrar'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={!!mensaje} autoHideDuration={5000} onClose={() => setMensaje(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        {mensaje ? <Alert severity={mensaje.tipo} variant="filled" onClose={() => setMensaje(null)}>{mensaje.texto}</Alert> : <span />}
      </Snackbar>
      <Snackbar open={estado.avisos.length > 0} onClose={(_, motivo) => motivo !== 'clickaway' && al.cerrarAvisos()}>
        <Alert severity="info" onClose={() => al.cerrarAvisos()}>
          {estado.avisos.map((a) => <div key={a}>{a}</div>)}
        </Alert>
      </Snackbar>
    </Box>
  );
}
