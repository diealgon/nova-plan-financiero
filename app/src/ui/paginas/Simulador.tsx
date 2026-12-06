/**
 * Simulador: sliders verticales por mes para las altas (o los socios) y la cuota
 * estándar, y un slider global de gastos. El resultado se recalcula en vivo y se
 * compara con el escenario de partida. Lo simulado se puede guardar como variante
 * o aplicar al escenario activo.
 */
import { useDeferredValue, useMemo, useState } from 'react';
import {
  Alert, Box, Button, Card, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Slider, TextField,
  ToggleButton, ToggleButtonGroup, Tooltip as Tip, Typography,
} from '@mui/material';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import EastIcon from '@mui/icons-material/East';
import WavesIcon from '@mui/icons-material/Waves';
import { CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { escenario } from '../../datos/archivo';
import { calcularTodo } from '../../engine/modelo/indicadores';
import type { PlanMensual, Proyecto } from '../../engine/modelo/tipos';
import { useAlmacen, useCalculo } from '../estado';
import { eur, MESES, num, pct } from '../formato';
import { C, SERIE } from '../tema';

type Modo = 'altas' | 'socios';
type FilaSlider = 'clientes' | 'precio';
interface Sim {
  altasFijas: (number | null)[];
  sociosObjetivo: (number | null)[];
  precioEstandar: (number | null)[];
  factorGastos: number; // multiplicador sobre el del escenario
}
const VACIA: Sim = { altasFijas: [], sociosObjetivo: [], precioEstandar: [], factorGastos: 1 };

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const fusionar = (a: (number | null)[] | undefined, b: (number | null)[]) => {
  const out = [...(a ?? [])];
  b.forEach((v, i) => v != null && (out[i] = v));
  return out;
};
const hayCambios = (s: Sim) => s.factorGastos !== 1 || [s.altasFijas, s.sociosObjetivo, s.precioEstandar].some((xs) => xs.some((v) => v != null));

function planSimulado(base: PlanMensual, s: Sim): PlanMensual {
  return {
    ...base,
    altasFijas: fusionar(base.altasFijas, s.altasFijas),
    sociosObjetivo: fusionar(base.sociosObjetivo, s.sociosObjetivo),
    precioEstandar: fusionar(base.precioEstandar, s.precioEstandar),
    factorGastos: (base.factorGastos ?? 1) * s.factorGastos,
  };
}

function ColumnaSlider({ etiqueta, sub, valor, base, min, max, paso, formato, cambiado, seleccionado, alCambiar, alSeleccionar, id }: {
  etiqueta: string; sub: string; valor: number; base: number; min: number; max: number; paso: number;
  formato: (v: number) => string; cambiado: boolean; seleccionado: boolean;
  alCambiar: (v: number) => void; alSeleccionar: () => void; id: string;
}) {
  return (
    <Box
      onClick={alSeleccionar}
      sx={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5, py: 1, borderRadius: 3, minWidth: 0, cursor: 'pointer',
        background: seleccionado ? C.naranjaSuave : 'transparent', outline: seleccionado ? `1px solid #FFD9C2` : 'none',
      }}
    >
      <Typography className="num" sx={{ fontSize: 12.5, fontWeight: 900, color: cambiado ? C.naranjaOscuro : C.texto, fontVariantNumeric: 'tabular-nums' }}>
        {formato(valor)}
      </Typography>
      <Box sx={{ height: 150, py: 0.5 }}>
        <Slider
          id={id}
          orientation="vertical"
          value={valor}
          min={min}
          max={max}
          step={paso}
          marks={[{ value: base }]}
          onChange={(_, v) => alCambiar(v as number)}
          aria-label={`${etiqueta} ${sub}`}
          getAriaValueText={formato}
          sx={{
            color: cambiado ? C.naranja : C.grisClaro,
            '& .MuiSlider-mark': { width: 14, height: 2, background: C.texto, opacity: 0.5, left: '50%', transform: 'translateX(-50%)' },
            '& .MuiSlider-thumb': { width: 16, height: 16 },
          }}
        />
      </Box>
      <Typography sx={{ fontSize: 11.5, fontWeight: 800, color: C.texto }}>{etiqueta}</Typography>
      <Typography sx={{ fontSize: 10.5, color: C.grisClaro }}>{sub}</Typography>
    </Box>
  );
}

function Comparacion({ filas }: { filas: { titulo: string; base: string; sim: string; dif?: string; mejor?: boolean | null }[] }) {
  const celda = { px: 1, py: 0.75, borderBottom: `1px solid ${C.borde}`, fontSize: 13, textAlign: 'right' as const, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' as const };
  return (
    <Box sx={{ overflowX: 'auto' }}>
      <Box component="table" sx={{ borderCollapse: 'collapse', width: '100%', minWidth: 420 }}>
        <thead>
          <tr>
            <Box component="th" sx={{ ...celda, textAlign: 'left' }}>Resultado</Box>
            <Box component="th" sx={celda}>Escenario</Box>
            <Box component="th" sx={{ ...celda, color: C.naranjaOscuro }}>Simulación</Box>
            <Box component="th" sx={celda}>Diferencia</Box>
          </tr>
        </thead>
        <tbody>
          {filas.map((f) => (
            <tr key={f.titulo}>
              <Box component="th" scope="row" sx={{ ...celda, textAlign: 'left', fontWeight: 700, whiteSpace: 'normal' }}>{f.titulo}</Box>
              <Box component="td" sx={celda}>{f.base}</Box>
              <Box component="td" sx={{ ...celda, fontWeight: 800 }}>{f.sim}</Box>
              <Box component="td" sx={{ ...celda, fontWeight: 700, color: f.mejor == null ? C.gris : f.mejor ? C.verde : C.rojo }}>{f.dif ?? ''}</Box>
            </tr>
          ))}
        </tbody>
      </Box>
    </Box>
  );
}

export function Simulador() {
  const { al, estado } = useAlmacen();
  const base = useCalculo();
  const pBase: Proyecto = escenario(estado.archivo, estado.escenarioActivo);
  const nombreEsc = estado.escenarioActivo === 'presupuesto' ? 'Presupuesto' : estado.archivo.variantes.find((v) => v.id === estado.escenarioActivo)?.nombre ?? '';
  const R = base.r;
  const H = R.horizonte;

  const [modo, setModo] = useState<Modo>('altas');
  const [inicio, setInicio] = useState(1);
  const [ventana, setVentana] = useState(12);
  const [sim, setSim] = useState<Sim>(VACIA);
  const [sel, setSel] = useState<{ fila: FilaSlider; m: number } | null>(null);
  const [dialogo, setDialogo] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const simDiferida = useDeferredValue(sim);
  const simulado = useMemo(
    () => (hayCambios(simDiferida) ? calcularTodo({ ...pBase, plan: planSimulado(pBase.plan, simDiferida) }) : base),
    [simDiferida, pBase, base],
  );
  const S = simulado.r.s;
  const B = R.s;
  const meses = Array.from({ length: ventana }, (_, i) => inicio + i).filter((m) => m <= H);
  const finV = meses[meses.length - 1];
  const et = (m: number) => `${MESES[R.fechas[m].mes - 1]}-${String(R.fechas[m].anio).slice(-2)}`;
  const fecha = (m: number | null) => (m == null ? 'no se alcanza' : `${MESES[R.fechas[m].mes - 1]} ${R.fechas[m].anio}`);
  const difMeses = (a: number | null, b: number | null) => (a == null || b == null ? null : b - a);

  const claveClientes = modo === 'altas' ? 'altasFijas' : 'sociosObjetivo';
  const valorClientes = (m: number) => sim[claveClientes][m] ?? (modo === 'altas' ? B.altasPlan[m] : B.socios[m]);
  const baseClientes = (m: number) => (modo === 'altas' ? B.altasPlan[m] : B.socios[m]);
  const valorPrecio = (m: number) => sim.precioEstandar[m] ?? B.cuotaEstandar[m];

  const fijar = (clave: keyof Omit<Sim, 'factorGastos'>, m: number, v: number | null) =>
    setSim((s) => {
      const arr = [...s[clave]];
      arr[m] = v;
      return { ...s, [clave]: arr };
    });

  // ---- Atajos
  const aplicarSiguientes = () => {
    if (!sel) return;
    const clave = sel.fila === 'precio' ? 'precioEstandar' : claveClientes;
    const v = sel.fila === 'precio' ? valorPrecio(sel.m) : valorClientes(sel.m);
    setSim((s) => {
      const arr = [...s[clave]];
      for (let m = sel.m + 1; m <= H; m++) arr[m] = v;
      return { ...s, [clave]: arr };
    });
  };
  const suavizar = () => {
    const fila = sel?.fila ?? 'clientes';
    const clave = fila === 'precio' ? 'precioEstandar' : claveClientes;
    const val = fila === 'precio' ? valorPrecio : valorClientes;
    setSim((s) => {
      const arr = [...s[clave]];
      meses.forEach((m) => {
        const vecinos = [m - 1, m, m + 1].filter((x) => x >= 1 && x <= H).map(val);
        arr[m] = Math.round((sum(vecinos) / vecinos.length) * (fila === 'precio' ? 100 : 10)) / (fila === 'precio' ? 100 : 10);
      });
      return { ...s, [clave]: arr };
    });
  };
  const restablecerMes = () => {
    if (!sel) return;
    fijar(sel.fila === 'precio' ? 'precioEstandar' : claveClientes, sel.m, null);
  };

  // ---- Guardar
  const planFinal = () => planSimulado(pBase.plan, sim);
  const guardarVariante = (nombre: string) => {
    al.crearVariante(nombre, estado.escenarioActivo === 'presupuesto' ? undefined : estado.escenarioActivo);
    al.cambiar('plan', planFinal(), `Simulador (desde ${nombreEsc})`);
    setSim(VACIA);
    setDialogo(null);
    setAviso(`Guardada la variante "${nombre}". Ahora es el escenario activo.`);
  };
  const aplicar = () => {
    try {
      al.cambiar('plan', planFinal(), 'Simulador');
      setSim(VACIA);
      setAviso(`Aplicado a ${nombreEsc}.`);
    } catch (e) {
      setAviso((e as Error).message);
    }
  };

  // ---- Comparación
  const sumV = (serie: number[]) => sum(meses.map((m) => serie[m]));
  const minDscr = (ind: typeof base.ind) => {
    const xs = ind.dscr12.slice(12).filter((v): v is number => v != null);
    return xs.length ? Math.min(...xs) : null;
  };
  const dif = (a: number, b: number, f: (v: number) => string, masEsMejor = true) => {
    const d = b - a;
    return { dif: Math.abs(d) < 0.5 ? '=' : `${d > 0 ? '+' : ''}${f(d)}`, mejor: Math.abs(d) < 0.5 ? null : masEsMejor ? d > 0 : d < 0 };
  };
  const difFecha = (a: number | null, b: number | null) => {
    const d = difMeses(a, b);
    return { dif: d == null ? '' : d === 0 ? '=' : `${d > 0 ? '+' : ''}${d} meses`, mejor: d == null || d === 0 ? null : d < 0 };
  };
  const filas = [
    { titulo: `Socios a ${et(finV)}`, base: num(B.socios[finV]), sim: num(S.socios[finV]), ...dif(B.socios[finV], S.socios[finV], (v) => num(v)) },
    { titulo: `Ingresos ${et(inicio)} – ${et(finV)}`, base: eur(sumV(B.ingresos)), sim: eur(sumV(S.ingresos)), ...dif(sumV(B.ingresos), sumV(S.ingresos), (v) => eur(v)) },
    { titulo: `Gastos ${et(inicio)} – ${et(finV)}`, base: eur(sumV(B.gastos)), sim: eur(sumV(S.gastos)), ...dif(sumV(B.gastos), sumV(S.gastos), (v) => eur(v), false) },
    { titulo: `EBITDA ${et(inicio)} – ${et(finV)}`, base: eur(sumV(B.ebitda)), sim: eur(sumV(S.ebitda)), ...dif(sumV(B.ebitda), sumV(S.ebitda), (v) => eur(v)) },
    { titulo: 'Resultado neto a 10 años', base: eur(sum(B.resultadoNeto)), sim: eur(sum(S.resultadoNeto)), ...dif(sum(B.resultadoNeto), sum(S.resultadoNeto), (v) => eur(v)) },
    { titulo: `Caja disponible a ${et(finV)}`, base: eur(B.cajaDisponible[finV]), sim: eur(S.cajaDisponible[finV]), ...dif(B.cajaDisponible[finV], S.cajaDisponible[finV], (v) => eur(v)) },
    { titulo: 'Caja mínima en 10 años', base: eur(Math.min(...B.caja.slice(1))), sim: eur(Math.min(...S.caja.slice(1))), ...dif(Math.min(...B.caja.slice(1)), Math.min(...S.caja.slice(1)), (v) => eur(v)) },
    { titulo: `Punto de equilibrio a ${et(finV)}`, base: `${num(base.ind.equilibrioContable[finV])} socios`, sim: `${num(simulado.ind.equilibrioContable[finV])} socios`, dif: '', mejor: null },
    { titulo: 'DSCR mínimo (12 meses)', base: minDscr(base.ind) == null ? '—' : `${num(minDscr(base.ind), 2)}×`, sim: minDscr(simulado.ind) == null ? '—' : `${num(minDscr(simulado.ind), 2)}×`, dif: '', mejor: null },
    { titulo: 'Payback', base: fecha(base.ind.mesPayback), sim: fecha(simulado.ind.mesPayback), ...difFecha(base.ind.mesPayback, simulado.ind.mesPayback) },
    { titulo: 'Deuda cero', base: fecha(base.ind.mesDeudaCero), sim: fecha(simulado.ind.mesDeudaCero), ...difFecha(base.ind.mesDeudaCero, simulado.ind.mesDeudaCero) },
    { titulo: 'Fecha de potencial expansión', base: fecha(base.ind.mesExpansion), sim: fecha(simulado.ind.mesExpansion), ...difFecha(base.ind.mesExpansion, simulado.ind.mesExpansion) },
  ];

  const datosSocios = Array.from({ length: Math.min(H, finV + 12) }, (_, i) => ({ etiqueta: et(i + 1), Escenario: B.socios[i + 1], Simulación: S.socios[i + 1] }));
  const datosCaja = Array.from({ length: H }, (_, i) => ({ etiqueta: et(i + 1), Escenario: B.cajaDisponible[i + 1], Simulación: S.cajaDisponible[i + 1] }));
  const ejes = { fontSize: 11.5, fill: C.gris };
  const eje = (v: number) => (Math.abs(v) >= 10000 ? `${num(v / 1000)} k` : num(v));
  const maxClientes = modo === 'altas'
    ? Math.max(20, Math.ceil(Math.max(0, ...meses.filter((m) => m !== 1).map((m) => baseClientes(m))) * 3))
    : Math.ceil(R.s.capacidad[1]);
  const cambiadoGastos = sim.factorGastos !== 1;

  const grafico = (datos: Record<string, number | string>[], formato: (v: number) => string, intervalo: number) => (
    <Box sx={{ height: 210 }}>
      <ResponsiveContainer>
        <ComposedChart data={datos} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={C.borde} />
          <XAxis dataKey="etiqueta" tick={ejes} axisLine={false} tickLine={false} interval={intervalo} />
          <YAxis tick={ejes} axisLine={false} tickLine={false} tickFormatter={eje} width={48} />
          <Tooltip formatter={(v: number) => formato(v)} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Line type="monotone" dataKey="Escenario" stroke={SERIE.referencia} strokeWidth={2} strokeDasharray="5 4" dot={false} />
          <Line type="monotone" dataKey="Simulación" stroke={SERIE.a} strokeWidth={2} dot={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </Box>
  );

  return (
    <Box sx={{ maxWidth: 1400, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <Box>
        <Typography variant="overline">Analizar</Typography>
        <Typography variant="h1">Simulador</Typography>
        <Typography sx={{ color: 'text.secondary', mt: 0.5, maxWidth: '75ch' }}>
          ¿Y si vienen más clientes, cambias el precio o los gastos se desvían? Mueve los sliders y mira cómo reacciona el resultado.
          Partes de <b>{nombreEsc}</b>; nada se guarda hasta que pulses Guardar o Aplicar. La marca en cada slider es el valor de partida.
        </Typography>
      </Box>

      <Card sx={{ p: { xs: 2, md: 2.5 }, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
          <ToggleButtonGroup exclusive size="small" value={modo} onChange={(_, v) => v && setModo(v)}>
            <ToggleButton value="altas" id="modo-altas">Altas del mes</ToggleButton>
            <ToggleButton value="socios" id="modo-socios">Socios activos</ToggleButton>
          </ToggleButtonGroup>
          <ToggleButtonGroup exclusive size="small" value={ventana} onChange={(_, v) => v && setVentana(v)}>
            <ToggleButton value={12} id="ventana-12">12 meses</ToggleButton>
            <ToggleButton value={24} id="ventana-24">24 meses</ToggleButton>
          </ToggleButtonGroup>
          <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
            <Button size="small" disabled={inicio <= 1} onClick={() => setInicio(Math.max(1, inicio - 12))}>← 12 meses</Button>
            <Chip label={`${et(inicio)} – ${et(finV)}`} sx={{ background: C.fondo }} />
            <Button size="small" disabled={inicio + 12 > H} onClick={() => setInicio(Math.min(H - ventana + 1, inicio + 12))}>12 meses →</Button>
          </Box>
          <Box sx={{ flex: 1 }} />
          <Tip title={sel ? `Copia el valor de ${et(sel.m)} a todos los meses siguientes` : 'Pulsa primero sobre un mes'}>
            <span><Button size="small" startIcon={<EastIcon />} disabled={!sel} onClick={aplicarSiguientes}>Aplicar a los siguientes</Button></span>
          </Tip>
          <Tip title="Media móvil de 3 meses sobre los meses visibles de la fila elegida">
            <Button size="small" startIcon={<WavesIcon />} onClick={suavizar}>Suavizar</Button>
          </Tip>
          <Button size="small" disabled={!sel} onClick={restablecerMes}>Restablecer mes</Button>
          <Button size="small" color="inherit" startIcon={<RestartAltIcon />} disabled={!hayCambios(sim)} onClick={() => setSim(VACIA)}>Restablecer todo</Button>
        </Box>

        <Box>
          <Typography sx={{ fontWeight: 800, mb: 0.5 }}>
            {modo === 'altas' ? 'Altas del mes' : 'Socios activos a final de mes'}
            <Typography component="span" sx={{ fontWeight: 500, fontSize: 13, color: 'text.secondary', ml: 1 }}>
              {modo === 'altas' ? 'Lo que cambies se arrastra a los meses siguientes con las bajas.' : 'Fija el total del mes; los siguientes parten de ahí.'}
            </Typography>
          </Typography>
          <Box sx={{ overflowX: 'auto' }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${meses.length}, minmax(52px, 1fr))`, gap: 0.5, minWidth: meses.length * 56 }}>
              {meses.map((m) => (
                <ColumnaSlider key={`c-${modo}-${m}`} id={`slider-clientes-${m}`} etiqueta={MESES[R.fechas[m].mes - 1]} sub={`mes ${m}`}
                  valor={valorClientes(m)} base={baseClientes(m)} min={0} max={m === 1 && modo === 'altas' ? Math.max(maxClientes, Math.ceil(baseClientes(1) * 1.5)) : maxClientes} paso={modo === 'altas' ? 0.5 : 1}
                  formato={(v) => num(v, modo === 'altas' && !Number.isInteger(v) ? 1 : 0)} cambiado={sim[claveClientes][m] != null}
                  seleccionado={sel?.fila === 'clientes' && sel.m === m} alSeleccionar={() => setSel({ fila: 'clientes', m })}
                  alCambiar={(v) => fijar(claveClientes, m, v)} />
              ))}
            </Box>
          </Box>
        </Box>

        <Box>
          <Typography sx={{ fontWeight: 800, mb: 0.5 }}>
            Cuota estándar (€ con IVA)
            <Typography component="span" sx={{ fontWeight: 500, fontSize: 13, color: 'text.secondary', ml: 1 }}>
              Solo la cuota estándar; los fundadores mantienen su precio. Útil para simular ofertas en enero y septiembre.
            </Typography>
          </Typography>
          <Box sx={{ overflowX: 'auto' }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${meses.length}, minmax(52px, 1fr))`, gap: 0.5, minWidth: meses.length * 56 }}>
              {meses.map((m) => (
                <ColumnaSlider key={`p-${m}`} id={`slider-precio-${m}`} etiqueta={MESES[R.fechas[m].mes - 1]} sub={`mes ${m}`}
                  valor={valorPrecio(m)} base={B.cuotaEstandar[m]} min={29.99} max={64.99} paso={1}
                  formato={(v) => num(v, 2)} cambiado={sim.precioEstandar[m] != null}
                  seleccionado={sel?.fila === 'precio' && sel.m === m} alSeleccionar={() => setSel({ fila: 'precio', m })}
                  alCambiar={(v) => fijar('precioEstandar', m, v)} />
              ))}
            </Box>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
          <Typography component="label" htmlFor="slider-gastos" sx={{ fontWeight: 800 }}>Gastos de explotación</Typography>
          <Slider id="slider-gastos" value={Math.round((sim.factorGastos - 1) * 100)} min={-30} max={30} step={1}
            marks={[{ value: 0, label: 'previsto' }]} onChange={(_, v) => setSim((s) => ({ ...s, factorGastos: 1 + (v as number) / 100 }))}
            valueLabelDisplay="auto" valueLabelFormat={(v) => `${v > 0 ? '+' : ''}${v} %`} aria-label="Variación de los gastos"
            sx={{ flex: 1, minWidth: 220, maxWidth: 520, color: cambiadoGastos ? C.naranja : C.grisClaro }} />
          <Chip label={`${sim.factorGastos >= 1 ? '+' : ''}${num((sim.factorGastos - 1) * 100)} % sobre lo previsto (todos los meses)`}
            sx={cambiadoGastos ? { background: C.naranjaSuave, color: C.naranjaOscuro } : { background: C.fondo }} />
        </Box>
      </Card>

      {aviso && <Alert severity="success" onClose={() => setAviso(null)}>{aviso}</Alert>}

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1.1fr 1fr' }, gap: 2.5 }}>
        <Card sx={{ p: { xs: 2, md: 2.5 }, minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, flexWrap: 'wrap' }}>
            <Typography variant="h3" sx={{ flex: 1 }}>Cómo reacciona el resultado</Typography>
            <Button variant="outlined" disabled={!hayCambios(sim)} onClick={() => setDialogo(`${nombreEsc} · simulación`)}>Guardar como variante</Button>
            <Tip title={estado.archivo.presupuesto.congelado && estado.escenarioActivo === 'presupuesto' ? 'El Presupuesto está congelado' : `Guarda estos cambios en ${nombreEsc}`}>
              <span><Button variant="contained" disabled={!hayCambios(sim)} onClick={aplicar}>Aplicar a {nombreEsc}</Button></span>
            </Tip>
          </Box>
          {!hayCambios(sim) && <Typography sx={{ fontSize: 13, color: 'text.secondary', mb: 1 }}>Mueve algún slider para ver la diferencia.</Typography>}
          <Comparacion filas={filas} />
          <Typography sx={{ fontSize: 12, color: 'text.secondary', mt: 1 }}>
            Margen EBITDA simulado en el periodo: {pct(sumV(S.ingresos) ? sumV(S.ebitda) / sumV(S.ingresos) : null, 0)}.
          </Typography>
        </Card>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, minWidth: 0 }}>
          <Card sx={{ p: { xs: 2, md: 2.5 } }}>
            <Typography variant="h3">Socios activos</Typography>
            {grafico(datosSocios, (v) => num(v), 5)}
          </Card>
          <Card sx={{ p: { xs: 2, md: 2.5 } }}>
            <Typography variant="h3">Caja disponible a 10 años</Typography>
            {grafico(datosCaja, (v) => eur(v), 11)}
          </Card>
        </Box>
      </Box>

      <Dialog open={dialogo != null} onClose={() => setDialogo(null)} fullWidth maxWidth="xs">
        <DialogTitle>Guardar como variante</DialogTitle>
        <DialogContent>
          <TextField id="nombre-simulacion" autoFocus fullWidth label="Nombre" value={dialogo ?? ''} onChange={(e) => setDialogo(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && dialogo?.trim() && guardarVariante(dialogo.trim())} sx={{ mt: 1 }} />
        </DialogContent>
        <DialogActions>
          <Button color="inherit" onClick={() => setDialogo(null)}>Cancelar</Button>
          <Button variant="contained" disabled={!dialogo?.trim()} onClick={() => guardarVariante(dialogo!.trim())}>Guardar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
