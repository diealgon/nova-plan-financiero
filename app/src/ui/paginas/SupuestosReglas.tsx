/**
 * Supuestos y reglas: todos los valores únicos del modelo agrupados por tipología,
 * cada uno con su explicación, su nota/origen, la marca "a confirmar" y su historial.
 * Las reglas nuevas aparecen como interruptores dentro de su grupo.
 */
import { useMemo, useState, type ReactNode } from 'react';
import {
  Alert, Box, Button, Card, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, InputAdornment, Stack,
  Switch, TextField, Tooltip, Typography,
} from '@mui/material';
import HistoryIcon from '@mui/icons-material/History';
import EditNoteIcon from '@mui/icons-material/EditNote';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import UndoIcon from '@mui/icons-material/Undo';
import SearchIcon from '@mui/icons-material/Search';
import { CAMPOS, GRUPOS, REGLAS_INFO, type DefCampo, type Grupo } from '../../datos/catalogo';
import { escenario, type Cambio } from '../../datos/archivo';
import type { OtraFinanciacion, Supuestos } from '../../engine/modelo/tipos';
import { CampoNumero, Factores12, Interruptor, SelectorMes } from '../campos';
import { useAlmacen } from '../estado';
import { MESES, num } from '../formato';
import { C } from '../tema';

const fechaCorta = (iso: string) => new Date(iso).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' });
const valorTexto = (v: unknown) => (typeof v === 'number' ? num(v, Number.isInteger(v) ? 0 : 4) : typeof v === 'boolean' ? (v ? 'sí' : 'no') : v == null ? '—' : Array.isArray(v) ? v.map((x) => num(Number(x), 2)).join(' · ') : JSON.stringify(v));

function Historial({ cambios }: { cambios: Cambio[] }) {
  if (cambios.length === 0) return null;
  return (
    <Tooltip
      title={
        <Box sx={{ p: 0.5 }}>
          {cambios.slice(-5).reverse().map((c) => (
            <Box key={c.fecha + c.campo} sx={{ mb: 0.75 }}>
              <b>{fechaCorta(c.fecha)}</b> · {c.escenario === 'presupuesto' ? 'Presupuesto' : c.escenario}<br />
              {valorTexto(c.anterior)} → {valorTexto(c.nuevo)} <i>({c.origen})</i>
            </Box>
          ))}
        </Box>
      }
    >
      <Chip size="small" icon={<HistoryIcon />} label={cambios.length} variant="outlined" sx={{ height: 24 }} />
    </Tooltip>
  );
}

/** Diálogo para editar la nota/origen de un supuesto. */
function EditorNota({ abierto, nota, alCerrar, alGuardar }: { abierto: boolean; nota: string; alCerrar: () => void; alGuardar: (n: string) => void }) {
  const [t, setT] = useState(nota);
  return (
    <Dialog open={abierto} onClose={alCerrar} fullWidth maxWidth="sm" TransitionProps={{ onEnter: () => setT(nota) }}>
      <DialogTitle>Nota y origen del dato</DialogTitle>
      <DialogContent>
        <TextField id="editor-nota" autoFocus fullWidth multiline minRows={3} value={t} onChange={(e) => setT(e.target.value)} sx={{ mt: 1 }}
          helperText='Por ejemplo: "Dato de Víctor (21/10/2026): 200 €/mes con IVA incluido."' />
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={alCerrar}>Cancelar</Button>
        <Button variant="contained" onClick={() => alGuardar(t)}>Guardar nota</Button>
      </DialogActions>
    </Dialog>
  );
}

function Control({ def, valor, cambiar }: { def: DefCampo; valor: unknown; cambiar: (v: unknown) => void }) {
  const id = `campo-${String(def.clave)}`;
  switch (def.unidad) {
    case 'bool':
      return <Interruptor id={id} valor={Boolean(valor)} alCambiar={cambiar} etiqueta={def.etiqueta} />;
    case 'mesNatural':
      return <SelectorMes id={id} valor={Number(valor)} alCambiar={cambiar} />;
    case 'factores12':
      return <Factores12 id={id} valores={valor as number[]} alCambiar={cambiar} />;
    case 'opcional':
      return <CampoNumero id={id} valor={(valor as number | null) ?? null} unidad="num" permitirVacio alCambiar={cambiar} />;
    default:
      return <CampoNumero id={id} valor={valor as number} unidad={def.unidad} alCambiar={(v) => cambiar(v ?? 0)} />;
  }
}

function Fila({ def, s, base }: { def: DefCampo; s: Supuestos; base: Supuestos }) {
  const { al, estado } = useAlmacen();
  const [editandoNota, setEditandoNota] = useState(false);
  const meta = estado.archivo.metaSupuestos[def.clave];
  const enVariante = estado.escenarioActivo !== 'presupuesto';
  const cambiadoEnVariante = enVariante && JSON.stringify(s[def.clave]) !== JSON.stringify(base[def.clave]);
  const cambios = estado.archivo.historial.filter((c) => c.campo === `supuestos.${String(def.clave)}`);
  const aConfirmar = meta?.estado === 'a-confirmar';
  const ancho = def.unidad === 'factores12';

  return (
    <Box
      sx={{
        display: 'grid', gap: { xs: 1, md: 2 }, py: 1.5, borderTop: `1px solid ${C.borde}`,
        gridTemplateColumns: ancho ? '1fr' : { xs: '1fr', md: 'minmax(0, 1fr) auto' }, alignItems: 'center',
        ...(cambiadoEnVariante ? { background: C.azulSuave, mx: -2, px: 2, borderRadius: 2 } : {}),
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <Typography component="label" htmlFor={`campo-${String(def.clave)}`} sx={{ fontWeight: 700, fontSize: 14.5 }}>
            {def.etiqueta}
          </Typography>
          <Tooltip title={aConfirmar ? 'Pendiente de confirmar. Pulsa para marcarlo como confirmado.' : 'Pulsa para marcarlo como pendiente de confirmar.'}>
            <Chip
              size="small"
              clickable
              onClick={() => al.cambiarMeta(def.clave, { estado: aConfirmar ? 'confirmado' : 'a-confirmar' })}
              label={aConfirmar ? 'A confirmar' : 'Confirmado'}
              sx={aConfirmar ? { background: '#FEF3C7', color: '#92400E', height: 22 } : { background: 'transparent', color: C.grisClaro, height: 22, border: `1px solid ${C.borde}` }}
            />
          </Tooltip>
          {cambiadoEnVariante && (
            <Chip size="small" label="Cambiado en esta variante" onDelete={() => al.cambiar(`supuestos.${String(def.clave)}`, base[def.clave], 'Volver al Presupuesto')}
              deleteIcon={<Tooltip title="Volver al valor del Presupuesto"><UndoIcon /></Tooltip>} sx={{ background: C.azul, color: '#fff', height: 22, '& .MuiChip-deleteIcon': { color: '#fff' } }} />
          )}
          <Historial cambios={cambios} />
        </Box>
        {def.ayuda && <Typography sx={{ fontSize: 13, color: 'text.secondary', mt: 0.25 }}>{def.ayuda}</Typography>}
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.5, mt: 0.25 }}>
          {meta?.nota && <Typography sx={{ fontSize: 12.5, color: C.gris, fontStyle: 'italic', maxWidth: '70ch' }}>{meta.nota}</Typography>}
          <Tooltip title={meta?.nota ? 'Editar la nota' : 'Añadir una nota u origen del dato'}>
            <IconButton size="small" onClick={() => setEditandoNota(true)} aria-label="Editar la nota" sx={{ mt: -0.5, color: C.grisClaro }}>
              <EditNoteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>
      <Box sx={{ justifySelf: { xs: 'start', md: ancho ? 'stretch' : 'end' }, width: ancho ? '100%' : undefined }}>
        <Control def={def} valor={s[def.clave]} cambiar={(v) => al.cambiar(`supuestos.${String(def.clave)}`, v)} />
      </Box>
      <EditorNota
        abierto={editandoNota}
        nota={meta?.nota ?? ''}
        alCerrar={() => setEditandoNota(false)}
        alGuardar={(n) => {
          al.cambiarMeta(def.clave, { nota: n });
          setEditandoNota(false);
        }}
      />
    </Box>
  );
}

function Reglas({ grupo }: { grupo: Grupo }) {
  const { al, estado } = useAlmacen();
  const reglas = escenario(estado.archivo, estado.escenarioActivo).reglas;
  const lista = REGLAS_INFO.filter((r) => r.grupo === grupo);
  if (lista.length === 0) return null;
  return (
    <Stack gap={1} sx={{ mb: 1.5 }}>
      {lista.map((r) => (
        <Box key={r.clave} sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start', p: 1.5, borderRadius: 3, background: reglas[r.clave] ? C.naranjaSuave : C.fondo }}>
          <Switch
            id={`regla-${r.clave}`}
            checked={reglas[r.clave]}
            onChange={(e) => al.cambiar(`reglas.${r.clave}`, e.target.checked, 'Supuestos y reglas')}
            inputProps={{ 'aria-label': r.titulo }}
            sx={{ mt: -0.5 }}
          />
          <Box sx={{ minWidth: 0 }}>
            <Typography component="label" htmlFor={`regla-${r.clave}`} sx={{ fontWeight: 800, fontSize: 14 }}>
              Regla: {r.titulo} {reglas[r.clave] ? '' : '(apagada: se calcula como el Excel)'}
            </Typography>
            <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>{r.texto}</Typography>
          </Box>
        </Box>
      ))}
    </Stack>
  );
}

function OtrasFinanciaciones({ lista }: { lista: OtraFinanciacion[] }) {
  const { al } = useAlmacen();
  const guardar = (l: OtraFinanciacion[]) => al.cambiar('supuestos.otrasFinanciaciones', l, 'Supuestos y reglas');
  const cambiarCampo = (i: number, k: keyof OtraFinanciacion, v: unknown) => guardar(lista.map((o, j) => (j === i ? { ...o, [k]: v } : o)));
  return (
    <Box sx={{ py: 1.5, borderTop: `1px solid ${C.borde}` }}>
      <Typography sx={{ fontWeight: 700, fontSize: 14.5 }}>Otras financiaciones</Typography>
      <Typography sx={{ fontSize: 13, color: 'text.secondary', mb: 1 }}>
        Préstamos, leasing o financiación de proveedores. Cuentan en la deuda total y en el techo de deuda.
      </Typography>
      <Stack gap={1}>
        {lista.map((o, i) => (
          <Box key={o.id} sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center', p: 1.25, borderRadius: 3, background: C.fondo }}>
            <Switch checked={o.activa} onChange={(e) => cambiarCampo(i, 'activa', e.target.checked)} inputProps={{ 'aria-label': 'Activa' }} />
            <TextField id={`of-nombre-${i}`} label="Nombre" defaultValue={o.nombre} onBlur={(e) => e.target.value !== o.nombre && cambiarCampo(i, 'nombre', e.target.value)} sx={{ width: 220, background: '#fff' }} />
            {([['importe', 'Importe', 'eurBase'], ['tipoAnual', 'Tipo anual', 'pct'], ['plazoMeses', 'Plazo', 'meses'], ['carenciaMeses', 'Carencia', 'meses'], ['mesInicio', 'Mes de inicio', 'mesActividad']] as const).map(([k, l, u]) => (
              <Box key={k} sx={{ display: 'flex', flexDirection: 'column' }}>
                <Typography component="label" htmlFor={`of-${k}-${i}`} sx={{ fontSize: 11, fontWeight: 700, color: 'text.secondary' }}>{l}</Typography>
                <CampoNumero id={`of-${k}-${i}`} valor={o[k]} unidad={u} ancho={k === 'importe' ? 150 : 110} alCambiar={(v) => cambiarCampo(i, k, v ?? 0)} />
              </Box>
            ))}
            <Tooltip title="Quitar esta financiación">
              <IconButton onClick={() => guardar(lista.filter((_, j) => j !== i))} aria-label="Quitar esta financiación"><DeleteOutlineIcon /></IconButton>
            </Tooltip>
          </Box>
        ))}
      </Stack>
      <Button startIcon={<AddIcon />} sx={{ mt: 1 }} onClick={() => guardar([...lista, {
        id: `fin-${Date.now()}`, nombre: 'Nueva financiación', activa: true, importe: 10000, tipoAnual: 0.05, plazoMeses: 48, carenciaMeses: 0, mesInicio: 12,
      }])}>
        Añadir financiación
      </Button>
    </Box>
  );
}

const ETIQUETAS_EXPANSION: Record<keyof Supuestos['expansion'], [string, 'eurBase' | 'factor' | 'num' | 'pct' | 'meses']> = {
  deudaMaxima: ['Deuda máxima del 1.º gimnasio (0 = libre de deuda)', 'eurBase'],
  prestamoNecesario: ['Préstamo necesario para el 2.º (capacidad de endeudamiento mínima)', 'eurBase'],
  dscrMinimo: ['DSCR mínimo de los últimos 12 meses', 'factor'],
  deudaNetaEbitdaMax: ['Deuda neta / EBITDA máxima', 'factor'],
  fondosPropiosNecesarios: ['Fondos propios a aportar al 2.º', 'eurBase'],
  mesesColchon: ['Colchón de caja que debe quedar (meses de pagos)', 'meses'],
  mesesPositivos: ['Meses seguidos con resultado positivo', 'meses'],
  toleranciaSocios: ['Caída máxima de socios para considerarlo estable', 'pct'],
};

function Expansion({ e }: { e: Supuestos['expansion'] }) {
  const { al } = useAlmacen();
  return (
    <Box sx={{ borderTop: `1px solid ${C.borde}` }}>
      {(Object.keys(ETIQUETAS_EXPANSION) as (keyof Supuestos['expansion'])[]).map((k) => (
        <Box key={k} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0,1fr) auto' }, gap: 1, py: 1.25, alignItems: 'center', borderBottom: `1px solid ${C.borde}` }}>
          <Typography component="label" htmlFor={`exp-${k}`} sx={{ fontWeight: 700, fontSize: 14.5 }}>{ETIQUETAS_EXPANSION[k][0]}</Typography>
          <CampoNumero id={`exp-${k}`} valor={e[k]} unidad={ETIQUETAS_EXPANSION[k][1]} alCambiar={(v) => al.cambiar(`supuestos.expansion.${k}`, v ?? 0)} />
        </Box>
      ))}
      <Typography sx={{ fontSize: 13, color: 'text.secondary', mt: 1 }}>
        Además: cash flow positivo y beneficio en los últimos 12 meses, ingresos que no bajan respecto a los 12 anteriores.
      </Typography>
    </Box>
  );
}

function MesesFraccionados({ meses }: { meses: number[] }) {
  const { al } = useAlmacen();
  return (
    <Box sx={{ py: 1.5, borderTop: `1px solid ${C.borde}` }}>
      <Typography sx={{ fontWeight: 700, fontSize: 14.5, mb: 1 }}>Meses de los pagos fraccionados</Typography>
      <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
        {MESES.map((m, i) => {
          const on = meses.includes(i + 1);
          return (
            <Chip key={m} label={m} clickable color={on ? 'primary' : 'default'} variant={on ? 'filled' : 'outlined'}
              onClick={() => al.cambiar('supuestos.pagoFraccionadoMeses', on ? meses.filter((x) => x !== i + 1) : [...meses, i + 1].sort((a, b) => a - b))} />
          );
        })}
      </Box>
    </Box>
  );
}

function Calculados({ grupo, s }: { grupo: Grupo; s: Supuestos }) {
  if (grupo !== 'capacidad') return null;
  const capTotal = ((s.franjasLaborable * 5 + s.franjasFinde * 2) * s.aforoFranja) / s.visitasSocioSemana;
  const capPunta = (s.franjasPuntaLaborable * 5 * s.aforoFranja) / (s.visitasSocioSemana * s.pctVisitasPunta);
  const cap = s.capacidadMaximaManual ?? Math.min(capTotal, capPunta);
  return (
    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1.5 }}>
      <Chip label={`Capacidad máxima: ${num(cap)} socios${s.capacidadMaximaManual != null ? ' (manual)' : ''}`} sx={{ background: C.fondo }} />
      <Chip label={`Por horario: ${num(capTotal)} · por hora punta: ${num(capPunta)}`} sx={{ background: C.fondo }} />
      <Chip label={`Confort (${num(s.confortPunta * 100)} % de la hora punta): ${num(s.confortPunta * capPunta)} socios`} sx={{ background: C.naranjaSuave, color: C.naranjaOscuro }} />
    </Box>
  );
}

function Seccion({ id, titulo, nota, children }: { id: string; titulo: string; nota?: string; children: ReactNode }) {
  return (
    <Card id={`grupo-${id}`} sx={{ p: { xs: 2, md: 3 }, scrollMarginTop: 90 }}>
      <Typography variant="h2" sx={{ mb: nota ? 1 : 1.5 }}>{titulo}</Typography>
      {nota && (
        <Alert severity="info" icon={false} sx={{ mb: 1.5, background: C.azulSuave, color: C.texto, borderRadius: 3, fontSize: 13.5 }}>
          {nota}
        </Alert>
      )}
      {children}
    </Card>
  );
}

export function SupuestosReglas() {
  const { estado } = useAlmacen();
  const [filtro, setFiltro] = useState('');
  const esc = escenario(estado.archivo, estado.escenarioActivo);
  const base = estado.archivo.presupuesto.supuestos;
  const s = esc.supuestos;
  const variante = estado.archivo.variantes.find((v) => v.id === estado.escenarioActivo);
  const pendientes = Object.values(estado.archivo.metaSupuestos).filter((m) => m?.estado === 'a-confirmar').length;

  const visibles = useMemo(() => {
    const f = filtro.trim().toLowerCase();
    return CAMPOS.filter((c) => !c.soloExcel && !['otrasFinanciaciones', 'expansion', 'pagoFraccionadoMeses'].includes(c.clave as string))
      .filter((c) => !f || c.etiqueta.toLowerCase().includes(f) || (c.ayuda ?? '').toLowerCase().includes(f));
  }, [filtro]);

  return (
    <Box sx={{ maxWidth: 1100, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <Box>
        <Typography variant="overline">Planificar</Typography>
        <Typography variant="h1">Supuestos y reglas</Typography>
        <Typography sx={{ color: 'text.secondary', mt: 0.5, maxWidth: '70ch' }}>
          {variante
            ? <>Estás editando la variante <b>{variante.nombre}</b>. Lo que cambies aquí solo afecta a esta variante; lo cambiado se marca en azul.</>
            : <>Todos los valores del modelo, con su explicación y su origen. Los cambios quedan en el historial de cada campo.</>}
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
        <TextField
          id="buscar-supuesto"
          placeholder="Buscar un supuesto…"
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          sx={{ width: { xs: '100%', sm: 260 }, background: '#fff', borderRadius: 2 }}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }}
        />
        <Chip label={`${pendientes} datos a confirmar`} sx={{ background: '#FEF3C7', color: '#92400E' }} />
      </Box>

      <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
        {GRUPOS.map((g) => (
          <Chip key={g.id} label={g.titulo} clickable variant="outlined" onClick={() => document.getElementById(`grupo-${g.id}`)?.scrollIntoView({ behavior: 'smooth' })} sx={{ background: '#fff' }} />
        ))}
      </Box>

      {GRUPOS.map((g) => {
        const campos = visibles.filter((c) => c.grupo === g.id);
        const extra = !filtro && (g.id === 'deuda' || g.id === 'expansion' || g.id === 'fiscalidad');
        if (campos.length === 0 && !extra) return null;
        return (
          <Seccion key={g.id} id={g.id} titulo={g.titulo} nota={g.nota}>
            {!filtro && <Reglas grupo={g.id} />}
            {!filtro && <Calculados grupo={g.id} s={s} />}
            {g.id === 'expansion' ? <Expansion e={s.expansion} /> : campos.map((def) => <Fila key={String(def.clave)} def={def} s={s} base={base} />)}
            {!filtro && g.id === 'deuda' && <OtrasFinanciaciones lista={s.otrasFinanciaciones} />}
            {!filtro && g.id === 'fiscalidad' && <MesesFraccionados meses={s.pagoFraccionadoMeses} />}
          </Seccion>
        );
      })}
    </Box>
  );
}
