/**
 * Indicadores agrupados por naturaleza, cada uno con su visual:
 * líneas = tendencia · barras = comparación · gauge = ratio contra umbral ·
 * progreso = meta · cascada = explicar una desviación · hitos = fechas clave.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { Box, Card, Chip, MenuItem, Select, Typography } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import {
  Area, Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { cumplimiento, semaforo, type ChecklistExpansion } from '../../engine/modelo/indicadores';
import { escenario } from '../../datos/archivo';
import { useAlmacen, useCalculo } from '../estado';
import { eur, MESES, num, pct } from '../formato';
import { Kpi } from '../kpi';
import { C, SERIE } from '../tema';
import { Anillo, BarraApilada, BarraBala, Cascada, Gauge, LineaHitos, Progreso, zonasMayor, zonasMenor } from '../visuales';

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const ejes = { fontSize: 11, fill: C.gris };
const eje = (v: number) => (Math.abs(v) >= 10000 ? `${num(v / 1000)} k` : num(v));

function Bloque({ titulo, texto, children }: { titulo: string; texto?: string; children: ReactNode }) {
  return (
    <Box component="section" sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
      <Box>
        <Typography variant="h2">{titulo}</Typography>
        {texto && <Typography sx={{ fontSize: 13.5, color: 'text.secondary' }}>{texto}</Typography>}
      </Box>
      <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))', alignItems: 'stretch' }}>
        {children}
      </Box>
    </Box>
  );
}

/** Tarjeta ancha (ocupa 2 columnas en escritorio) para gráficos de evolución. */
const ancha = { gridColumn: { xs: 'auto', md: 'span 2' }, display: 'flex', '& > *': { flex: 1 } } as const;

function Linea({ datos, series, alto = 150, refX, refY, refYTexto, formato }: {
  datos: Record<string, number | string>[]; series: { clave: string; color: string; area?: boolean; discontinua?: boolean }[];
  alto?: number; refX?: string; refY?: number; refYTexto?: string; formato: (v: number) => string;
}) {
  return (
    <Box sx={{ height: alto, mt: 1 }}>
      <ResponsiveContainer>
        <ComposedChart data={datos} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={C.borde} />
          <XAxis dataKey="e" tick={ejes} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={28} />
          <YAxis tick={ejes} axisLine={false} tickLine={false} tickFormatter={eje} width={40}
            domain={[(mn: number) => Math.min(0, mn), (mx: number) => (refY != null ? Math.max(mx, refY * 1.05) : mx)]} />
          <Tooltip formatter={(v: number) => formato(v)} />
          {series.length > 1 && <Legend wrapperStyle={{ fontSize: 11.5 }} />}
          {refX && <ReferenceLine x={refX} stroke={C.texto} strokeDasharray="3 3" />}
          {refY != null && <ReferenceLine y={refY} stroke={C.ambar} strokeDasharray="4 4" label={refYTexto ? { value: refYTexto, fontSize: 10.5, fill: C.gris, position: 'insideTopRight' } : undefined} />}
          {series.map((s) => s.area
            ? <Area key={s.clave} type="monotone" dataKey={s.clave} stroke={s.color} fill={s.color} fillOpacity={0.1} strokeWidth={2} dot={false} />
            : <Line key={s.clave} type="monotone" dataKey={s.clave} stroke={s.color} strokeWidth={2} strokeDasharray={s.discontinua ? '5 4' : undefined} dot={false} />)}
        </ComposedChart>
      </ResponsiveContainer>
    </Box>
  );
}

function Columnas({ datos, clave, alto = 130, formato, divergente }: {
  datos: Record<string, number | string>[]; clave: string; alto?: number; formato: (v: number) => string; divergente?: string;
}) {
  return (
    <Box sx={{ height: alto, mt: 1 }}>
      <ResponsiveContainer>
        <BarChart data={datos} margin={{ top: 6, right: 4, left: 0, bottom: 0 }} stackOffset={divergente ? 'sign' : undefined} barCategoryGap={3}>
          <CartesianGrid vertical={false} stroke={C.borde} />
          <XAxis dataKey="e" tick={ejes} axisLine={false} tickLine={false} interval={divergente ? 1 : 'preserveStartEnd'} />
          <YAxis tick={ejes} axisLine={false} tickLine={false} tickFormatter={eje} width={36} />
          <Tooltip formatter={(v: number, n) => [formato(Math.abs(v)), n]} cursor={{ fill: C.fondo }} />
          {divergente && <Legend wrapperStyle={{ fontSize: 11.5 }} />}
          <ReferenceLine y={0} stroke={C.grisClaro} />
          <Bar dataKey={clave} stackId="a" radius={[3, 3, 0, 0]} maxBarSize={18} fill={SERIE.a}>
            {!divergente && datos.map((d, i) => <Cell key={i} fill={(d[clave] as number) < 0 ? C.rojo : SERIE.a} />)}
          </Bar>
          {divergente && <Bar dataKey={divergente} stackId="a" radius={[0, 0, 3, 3]} maxBarSize={18} fill={SERIE.b} />}
        </BarChart>
      </ResponsiveContainer>
    </Box>
  );
}

const ETIQUETAS_CHECK: Record<keyof ChecklistExpansion, string> = {
  libreDeuda: 'Libre de deuda',
  cashFlowPositivo: 'Cash flow positivo (12 meses)',
  beneficio: 'Con beneficio (12 meses)',
  estableSocios: 'Socios estables',
  estableIngresos: 'Ingresos estables o al alza',
  capacidadEndeudamiento: 'Capacidad de endeudamiento suficiente',
  dscr: 'DSCR por encima del mínimo',
  deudaNetaEbitda: 'Deuda neta / EBITDA bajo el máximo',
  colchon: 'Colchón de caja tras aportar fondos propios',
  mesesPositivos: 'Meses seguidos con resultado positivo',
};

const PARTIDAS: [string, string][] = [
  ['gAlquiler', 'Alquiler'], ['gLuzAgua', 'Luz y agua'], ['gLimpieza', 'Limpieza'], ['gSeguros', 'Seguros'], ['gGestoria', 'Gestoría'],
  ['gInternet', 'Internet'], ['gConsumibles', 'Consumibles'], ['gComisionesCobro', 'Comisiones'], ['gMarketing', 'Marketing'],
  ['gEntrenador', 'Entrenador'], ['gExtra', 'Puntuales'],
];

export function Indicadores() {
  const { al, estado } = useAlmacen();
  const { r, ind, sinAdelantos } = useCalculo();
  const ref = al.calculoDe('presupuesto');
  const esPresupuesto = estado.escenarioActivo === 'presupuesto';
  const s = escenario(estado.archivo, estado.escenarioActivo).supuestos;
  const u = estado.archivo.umbrales;
  const S = r.s;
  const H = r.horizonte;
  const et = (m: number) => `${MESES[r.fechas[m].mes - 1]}-${String(r.fechas[m].anio).slice(-2)}`;
  const fecha = (m: number | null) => (m == null ? 'No se alcanza' : `${MESES[r.fechas[m].mes - 1]} ${r.fechas[m].anio}`);
  const tAno = (m: number | null) => (m == null ? null : r.fechas[m].anio + (r.fechas[m].mes - 1) / 12);

  const hoy = new Date();
  const mesHoy = r.fechas.findIndex((f, i) => i > 0 && f.anio === hoy.getFullYear() && f.mes === hoy.getMonth() + 1);
  const [m, setM] = useState(mesHoy > 0 ? mesHoy : 12);
  const atajos = useMemo(() => [12, 24, 36, 60, 84, H].filter((x) => x <= H), [H]);

  const ultimos = (n: number) => Array.from({ length: Math.min(n, m) }, (_, i) => m - Math.min(n, m) + 1 + i);
  const u12 = ultimos(12);
  const s12 = (serie: number[]) => sum(u12.map((i) => serie[i]));
  const cumpl = cumplimiento(r, ref.r, ind, ref.ind, m);
  const check = ind.checklistExpansion[m];
  const nCheck = Object.values(check).filter(Boolean).length;
  const gastoVsPres = s12(ref.r.s.gastos) ? s12(S.gastos) / s12(ref.r.s.gastos) : null;
  const margen = s12(S.ingresos) ? s12(S.ebitda) / s12(S.ingresos) : null;
  const todo = (fn: (i: number) => Record<string, number>) => Array.from({ length: H }, (_, i) => ({ e: et(i + 1), ...fn(i + 1) }));
  const ventana = (n: number, fn: (i: number) => Record<string, number>) => ultimos(n).map((i) => ({ e: MESES[r.fechas[i].mes - 1], ...fn(i) }));
  const creditoInicial = S.creditoIva[0] || 1;
  const resAcum: number[] = [];
  S.resultadoNeto.forEach((v, i) => (resAcum[i] = (i === 0 ? 0 : resAcum[i - 1]) + (i === 0 ? 0 : v)));
  const partidas = PARTIDAS.map(([k, t]) => ({
    t, real: s12(S[k as keyof typeof S] as number[]), pres: s12(ref.r.s[k as keyof typeof S] as number[]),
  })).filter((p) => p.real > 0.5 || p.pres > 0.5);
  const zonasCumpl = [{ hasta: u.cumplimiento[1] * 100, color: C.rojo }, { hasta: u.cumplimiento[0] * 100, color: C.ambar }, { hasta: 130, color: C.verde }];

  return (
    <Box sx={{ maxWidth: 1300, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 3.5 }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'flex-end' }}>
        <Box sx={{ flex: 1, minWidth: 260 }}>
          <Typography variant="overline">Analizar</Typography>
          <Typography variant="h1">Indicadores</Typography>
          <Typography sx={{ color: 'text.secondary', mt: 0.5, maxWidth: '70ch' }}>
            Situación a <b>{fecha(m)}</b> (mes {m} de actividad) en el escenario{' '}
            <b>{esPresupuesto ? 'Presupuesto' : estado.archivo.variantes.find((v) => v.id === estado.escenarioActivo)?.nombre}</b>.
            {' '}Los clave llevan ★. "12 meses" = los doce últimos hasta el mes elegido.
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
          <Typography sx={{ fontSize: 12, fontWeight: 800, color: 'text.secondary', letterSpacing: '.06em' }}>SITUACIÓN A</Typography>
          <Select id="mes-referencia" value={m} onChange={(e) => setM(Number(e.target.value))} sx={{ background: '#fff', minWidth: 150 }} MenuProps={{ PaperProps: { sx: { maxHeight: 360 } } }}>
            {Array.from({ length: H }, (_, i) => i + 1).map((x) => <MenuItem key={x} value={x}>{`${et(x)} · mes ${x}`}</MenuItem>)}
          </Select>
          {atajos.map((x) => (
            <Chip key={x} label={`Fin año ${Math.ceil(x / 12)}`} clickable onClick={() => setM(x)} color={x === m ? 'primary' : 'default'}
              variant={x === m ? 'filled' : 'outlined'} sx={{ background: x === m ? undefined : '#fff' }} />
          ))}
        </Box>
      </Box>

      <Card sx={{ p: { xs: 1.5, md: 2.5 } }}>
        <Typography variant="h3" sx={{ mb: 0.5 }}>Fechas clave</Typography>
        <LineaHitos desde={r.fechas[1].anio} hasta={r.fechas[H].anio} hitos={[
          { texto: '1.er beneficio', t: tAno(ind.mesPrimerResultadoPositivo), fecha: fecha(ind.mesPrimerResultadoPositivo) },
          { texto: 'Acumulado +', t: tAno(ind.mesAcumuladoPositivo), fecha: fecha(ind.mesAcumuladoPositivo) },
          { texto: '★ Payback', t: tAno(ind.mesPayback), fecha: fecha(ind.mesPayback), clave: true },
          { texto: '★ Deuda cero', t: tAno(ind.mesDeudaCero), fecha: fecha(ind.mesDeudaCero), clave: true },
          { texto: '★ Expansión', t: tAno(ind.mesExpansion), fecha: fecha(ind.mesExpansion), clave: true },
          { texto: 'Deuda cero solo banco', t: tAno(ind.mesDeudaCeroSinAdelantos), fecha: fecha(ind.mesDeudaCeroSinAdelantos), hueco: true },
          { texto: 'Mes elegido', t: tAno(m), fecha: et(m), hueco: true },
        ]} />
      </Card>

      <Bloque titulo="Actividad" texto="Socios, captación, retención y ocupación del local.">
        <Kpi estrella titulo="Socios activos" valor={num(S.socios[m])} detalle={`${num(S.altas[m])} altas y ${num(S.bajas[m])} bajas este mes`}>
          <Linea datos={todo((i) => ({ Socios: S.socios[i] }))} series={[{ clave: 'Socios', color: SERIE.a, area: true }]} refX={et(m)}
            refY={s.confortPunta * S.capacidadPunta[1]} refYTexto="confort" formato={(v) => num(v)} />
        </Kpi>
        <Kpi estrella titulo="Ocupación en hora punta" valor={pct(S.ocupacionPunta[m], 0)} semaforo={semaforo('ocupacionPunta', S.ocupacionPunta[m], u)}
          detalle={`Confort: ${pct(s.confortPunta, 0)} · capacidad total ${num(S.capacidad[m])} socios`}>
          <Gauge etiqueta="Ocupación en hora punta" texto={pct(S.ocupacionPunta[m], 0)} valor={S.ocupacionPunta[m] * 100} min={0} max={100} textoMax="100 %"
            zonas={[{ hasta: u.ocupacionPuntaBaja * 100, color: C.rojo }, { hasta: u.ocupacionPunta[0] * 100, color: C.ambar }, { hasta: u.ocupacionPunta[1] * 100, color: C.verde }, { hasta: u.ocupacionPunta[2] * 100, color: C.ambar }, { hasta: 100, color: C.rojo }]}
            marcas={[{ valor: s.confortPunta * 100, texto: 'confort' }]} />
        </Kpi>
        <Kpi titulo="Altas y bajas (12 meses)" valor={`+${num(s12(S.altas))} / −${num(s12(S.bajas))}`} detalle="Altas arriba, bajas abajo">
          <Columnas datos={ventana(12, (i) => ({ Altas: S.altas[i], Bajas: -S.bajas[i] }))} clave="Altas" divergente="Bajas" formato={(v) => num(v)} />
        </Kpi>
        <Kpi titulo="Bajas mensuales (churn)" valor={pct(ind.churn[m], 1)} detalle={`Media 12 meses: ${pct(sum(u12.map((i) => ind.churn[i])) / u12.length, 1)} · referencia estándar ${pct(s.bajasEstandar, 0)}`}>
          <Linea datos={ventana(24, (i) => ({ Churn: ind.churn[i] * 100 }))} series={[{ clave: 'Churn', color: SERIE.b }]} refY={s.bajasEstandar * 100} formato={(v) => `${num(v, 1)} %`} alto={110} />
        </Kpi>
        <Kpi titulo="Mix de socios" valor={num(S.socios[m])} detalle={`Premium: ${pct(s.pctPremium, 0)} de los socios`}>
          <BarraApilada etiqueta="Mix de socios" formato={(v) => num(v)} partes={[
            { texto: 'Fundadores', valor: S.fundadores[m], color: SERIE.a },
            { texto: 'Veteranos', valor: S.veteranos[m], color: '#F5A97B' },
            { texto: 'Estándar', valor: S.estandar[m], color: SERIE.b },
          ]} />
        </Kpi>
        <Kpi titulo="Vida media y valor del socio" valor={ind.vidaMediaMeses[m] ? `${num(ind.vidaMediaMeses[m], 0)} meses` : '—'} detalle={`LTV: ${eur(ind.ltv[m])} (ingreso medio × vida media)`} />
      </Bloque>

      <Bloque titulo="Cumplimiento de objetivos" texto={esPresupuesto
        ? 'Los objetivos son los del Presupuesto. Elige una variante arriba para compararla; con datos reales (v2) se comparará la realidad.'
        : 'Escenario activo frente a los objetivos del Presupuesto en el mes elegido.'}>
        <Kpi estrella titulo="Socios frente al objetivo" valor={pct(cumpl.sociosPct, 0)} semaforo={semaforo('cumplimiento', cumpl.sociosPct, u)}
          detalle={`${num(S.socios[m])} frente a ${num(ref.r.s.socios[m])} previstos`}>
          <Gauge etiqueta="Cumplimiento de socios" texto={pct(cumpl.sociosPct, 0)} valor={(cumpl.sociosPct ?? 0) * 100} min={50} max={130} textoMin="50 %" textoMax="130 %"
            zonas={zonasCumpl} marcas={[{ valor: 100, texto: 'objetivo' }]} />
        </Kpi>
        <Kpi estrella titulo="Precio medio por socio (ARPU)" valor={eur(ind.arpu[m], 2)} semaforo={semaforo('cumplimiento', cumpl.arpuPct, u)}
          detalle={`Objetivo ${eur(ref.ind.arpu[m], 2)} · sin IVA`}>
          <Gauge etiqueta="Cumplimiento de precio" texto={pct(cumpl.arpuPct, 0)} valor={(cumpl.arpuPct ?? 0) * 100} min={50} max={130} textoMin="50 %" textoMax="130 %"
            zonas={zonasCumpl} marcas={[{ valor: 100, texto: 'objetivo' }]} />
        </Kpi>
        <Kpi titulo="Por qué se desvían los ingresos" valor={eur(cumpl.ingresosDesviacion)} detalle="Del mes: objetivo → efecto socios → efecto precio → resultado">
          <Cascada etiqueta="Desviación de ingresos" formato={(v) => eur(v)} pasos={[
            { texto: 'Objetivo', valor: ref.r.s.ingresos[m], tipo: 'total' },
            { texto: 'Socios', valor: cumpl.efectoVolumen, tipo: 'delta' },
            { texto: 'Precio', valor: cumpl.efectoPrecio, tipo: 'delta' },
            { texto: 'Resultado', valor: S.ingresos[m], tipo: 'total' },
          ]} />
        </Kpi>
      </Bloque>

      <Bloque titulo="Gastos" texto="Negocio estructural: los gastos casi no dependen de los socios, así que crecer los diluye.">
        <Box sx={ancha}>
          <Kpi titulo="Gasto frente al presupuesto (12 meses)" valor={pct(gastoVsPres, 0)} semaforo={semaforo('gastoVsPresupuesto', gastoVsPres, u)}
            detalle={`${eur(s12(S.gastos))} frente a ${eur(s12(ref.r.s.gastos))} previstos (sin IVA)`}>
            <Box sx={{ height: Math.max(140, partidas.length * 26 + 40), mt: 1 }}>
              <ResponsiveContainer>
                <BarChart data={partidas} layout="vertical" margin={{ top: 0, right: 8, left: 0, bottom: 0 }} barGap={2}>
                  <CartesianGrid horizontal={false} stroke={C.borde} />
                  <XAxis type="number" tick={ejes} axisLine={false} tickLine={false} tickFormatter={eje} />
                  <YAxis type="category" dataKey="t" tick={ejes} axisLine={false} tickLine={false} width={86} />
                  <Tooltip formatter={(v: number) => eur(v)} cursor={{ fill: C.fondo }} />
                  <Legend wrapperStyle={{ fontSize: 11.5 }} />
                  <Bar dataKey="pres" name="Presupuesto" fill={SERIE.referencia} radius={[0, 3, 3, 0]} maxBarSize={10} />
                  <Bar dataKey="real" name="Escenario" fill={SERIE.a} radius={[0, 3, 3, 0]} maxBarSize={10} />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </Kpi>
        </Box>
        <Kpi titulo="Gasto por socio" valor={eur(ind.gastoPorSocio[m], 2)} detalle="Gastos del mes / socios: baja al crecer">
          <Linea datos={todo((i) => ({ 'Gasto por socio': ind.gastoPorSocio[i] ?? 0 }))} series={[{ clave: 'Gasto por socio', color: SERIE.a }]} refX={et(m)} formato={(v) => eur(v, 2)} alto={120} />
        </Kpi>
        <Kpi titulo="Gastos sobre ingresos" valor={pct(ind.gastosSobreIngresos[m], 0)} detalle="Del mes elegido">
          <Progreso pct={ind.gastosSobreIngresos[m] ?? 0} color={SERIE.b} etiqueta="Gastos sobre ingresos" />
        </Kpi>
      </Bloque>

      <Bloque titulo="Rentabilidad">
        <Kpi estrella titulo="EBITDA (12 meses)" valor={eur(ind.ebitda12[m])} semaforo={semaforo('margenEbitda', margen, u)} detalle={`Margen EBITDA: ${pct(margen, 0)} · por mes:`}>
          <Columnas datos={ventana(12, (i) => ({ EBITDA: S.ebitda[i] }))} clave="EBITDA" formato={(v) => eur(v)} />
        </Kpi>
        <Kpi estrella titulo="Punto de equilibrio" valor={`${num(ind.equilibrioContable[m])} socios`}
          detalle={`Margen de seguridad: ${num(ind.margenSeguridad[m])} socios por encima`}>
          <BarraBala etiqueta="Punto de equilibrio" texto={`${num(S.socios[m])} socios`} valor={S.socios[m]}
            max={Math.max(S.socios[m], ind.equilibrioContable[m] ?? 0, ind.equilibrioCaja[m] ?? 0) * 1.25}
            referencias={[
              { valor: ind.equilibrioContable[m] ?? 0, texto: `${num(ind.equilibrioContable[m])} sin pérdidas` },
              { valor: ind.equilibrioCaja[m] ?? 0, texto: `${num(ind.equilibrioCaja[m])} cubre cuotas`, discontinua: true },
            ]} />
          <Typography sx={{ fontSize: 12, color: C.gris }}>Barra naranja: tus {num(S.socios[m])} socios.</Typography>
        </Kpi>
        <Kpi estrella titulo="Inversión recuperada (payback)" valor={pct(Math.min(ind.paybackPct[m], 9.99), 0)} detalle={`Al 100 %: ${fecha(ind.mesPayback)}`}>
          <Progreso pct={ind.paybackPct[m]} etiqueta="Inversión recuperada" />
        </Kpi>
        <Box sx={ancha}>
          <Kpi titulo="Resultado neto acumulado" valor={eur(resAcum[m])} detalle={`12 meses: ${eur(s12(S.resultadoNeto))}`}>
            <Linea datos={todo((i) => ({ 'Resultado acumulado': resAcum[i] }))} series={[{ clave: 'Resultado acumulado', color: SERIE.a, area: true }]} refX={et(m)} refY={0} formato={(v) => eur(v)} />
          </Kpi>
        </Box>
        <Kpi titulo="ROI y ROE (12 meses)" valor={`${pct(ind.roi12[m], 0)} · ${pct(ind.roe12[m], 0)}`} detalle="EBITDA / inversión · resultado neto / fondos propios" />
      </Bloque>

      <Bloque titulo="Liquidez y tesorería">
        <Box sx={ancha}>
          <Kpi estrella titulo="Caja" valor={eur(S.cajaDisponible[m])} detalle={`Disponible. En banco: ${eur(S.caja[m])}; el resto es IVA e impuestos pendientes`}>
            <Linea datos={todo((i) => ({ 'Caja en banco': S.caja[i], 'Caja disponible': S.cajaDisponible[i] }))}
              series={[{ clave: 'Caja en banco', color: SERIE.b }, { clave: 'Caja disponible', color: SERIE.a }]} refX={et(m)} refY={s.cajaMinima} refYTexto="caja mínima" formato={(v) => eur(v)} alto={170} />
          </Kpi>
        </Box>
        <Kpi estrella titulo="Runway" valor={ind.runwayMeses[m] == null ? '—' : `${num(ind.runwayMeses[m], 1)} meses`} semaforo={semaforo('runway', ind.runwayMeses[m], u)}
          detalle="Meses que aguanta la caja disponible sin ingresar nada">
          <Gauge etiqueta="Runway" texto={`${num(ind.runwayMeses[m], 1)} meses`} valor={ind.runwayMeses[m]} min={0} max={24} textoMax="24 m+"
            zonas={zonasMayor(u.runway[0], u.runway[1], 24)} />
        </Kpi>
        <Kpi titulo="Flujo de caja operativo (12 meses)" valor={eur(ind.flujoOperativo12[m])} detalle="Antes de adelantos al banco · por mes:">
          <Columnas datos={ventana(12, (i) => ({ Flujo: S.tFlujo[i] - S.tAdelantos[i] - S.tDisposicionFinanciacion[i] }))} clave="Flujo" formato={(v) => eur(v)} />
        </Kpi>
        <Kpi titulo="Crédito de IVA de la inversión" valor={eur(S.creditoIva[m])} detalle={`Pendiente de compensar · usado ${pct(1 - S.creditoIva[m] / creditoInicial, 0)}`}>
          <Progreso pct={1 - S.creditoIva[m] / creditoInicial} color={SERIE.b} etiqueta="Crédito de IVA usado" />
        </Kpi>
      </Bloque>

      <Bloque titulo="Endeudamiento">
        <Box sx={ancha}>
          <Kpi estrella titulo="Deuda viva" valor={eur(S.deuda[m])} detalle={`Deuda neta (deuda − caja): ${eur(ind.deudaNeta[m])}`}>
            <Linea datos={todo((i) => ({ 'Deuda viva': S.deuda[i], 'Deuda neta': ind.deudaNeta[i] }))}
              series={[{ clave: 'Deuda viva', color: SERIE.a, area: true }, { clave: 'Deuda neta', color: SERIE.b }]} refX={et(m)} refY={0} formato={(v) => eur(v)} alto={170} />
          </Kpi>
        </Box>
        <Kpi estrella titulo="DSCR (12 meses)" valor={ind.dscr12[m] == null ? 'Sin cuotas' : `${num(ind.dscr12[m], 2)}×`} semaforo={semaforo('dscr', ind.dscr12[m], u)}
          detalle={`Caja operativa / cuotas. El banco exige ≥ ${num(s.covenantDscr, 1)}×`} ayuda="Debt Service Coverage Ratio: cuántas veces cubre el negocio las cuotas del préstamo.">
          <Gauge etiqueta="DSCR" texto={`${num(ind.dscr12[m], 2)}×`} valor={ind.dscr12[m]} min={0} max={5}
            zonas={zonasMayor(u.dscr[0], u.dscr[1], 5)} marcas={[{ valor: s.covenantDscr, texto: 'banco' }]} />
        </Kpi>
        <Kpi titulo="Deuda neta / EBITDA" valor={ind.deudaNetaEbitda[m] == null ? '—' : `${num(ind.deudaNetaEbitda[m], 1)}×`} semaforo={semaforo('deudaNetaEbitda', ind.deudaNetaEbitda[m], u)}
          detalle="Años de EBITDA para pagar la deuda neta (≤ 0 = más caja que deuda)">
          <Gauge etiqueta="Deuda neta sobre EBITDA" texto={`${num(ind.deudaNetaEbitda[m], 1)}×`} valor={Math.max(0, ind.deudaNetaEbitda[m] ?? 0)} min={0} max={6}
            zonas={zonasMenor(u.deudaNetaEbitda[0], u.deudaNetaEbitda[1], 6)} />
        </Kpi>
        <Kpi estrella titulo="Préstamo devuelto" valor={pct(ind.pctDevuelto[m], 0)} detalle={`Deuda cero: ${fecha(ind.mesDeudaCero)} · solo banco: ${fecha(ind.mesDeudaCeroSinAdelantos)}`}>
          <Progreso pct={ind.pctDevuelto[m]} etiqueta="Préstamo devuelto" />
          <Linea datos={todo((i) => ({ 'Con adelantos': S.deuda[i], 'Solo banco': sinAdelantos.s.deuda[i] }))}
            series={[{ clave: 'Solo banco', color: SERIE.referencia, discontinua: true }, { clave: 'Con adelantos', color: SERIE.a }]} refX={et(m)} formato={(v) => eur(v)} alto={130} />
        </Kpi>
        <Kpi titulo="Capacidad de endeudamiento" valor={eur(ind.capacidadEndeudamiento[m])} detalle={`Techo de ${eur(s.techoDeuda)} = deuda viva + capacidad`}>
          <BarraApilada etiqueta="Techo de deuda" formato={(v) => eur(v)} partes={[
            { texto: 'Deuda', valor: S.deuda[m], color: SERIE.a },
            { texto: 'Capacidad', valor: Math.max(0, ind.capacidadEndeudamiento[m]), color: C.verde },
          ]} />
        </Kpi>
        <Kpi titulo="Apalancamiento y cobertura" valor={`${num(ind.apalancamiento[m], 2)}× · ${num(ind.coberturaIntereses[m], 1)}×`}
          detalle="Deuda / fondos propios · EBITDA / intereses (12 meses)" />
      </Bloque>

      <Bloque titulo="Expansión (meta)" texto="Un 2.º gimnasio no forma parte del proyecto: esto solo indica cuándo se cumplirían las condiciones.">
        <Box sx={ancha}>
          <Kpi estrella titulo="Fecha de potencial expansión" valor={fecha(ind.mesExpansion)} detalle={`A ${fecha(m)}:`}>
            <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap', alignItems: 'center', mt: 0.5 }}>
              <Anillo n={nCheck} total={Object.keys(check).length} etiqueta="Condiciones de expansión" />
              <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gap: 0.25, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, columnGap: 2, flex: 1, minWidth: 0 }}>
                {(Object.keys(ETIQUETAS_CHECK) as (keyof ChecklistExpansion)[]).map((k) => (
                  <Box component="li" key={k} sx={{ display: 'flex', alignItems: 'center', gap: 0.75, fontSize: 13 }}>
                    {check[k] ? <CheckIcon sx={{ fontSize: 16, color: C.verde }} aria-label="cumple" /> : <CloseIcon sx={{ fontSize: 16, color: C.rojo }} aria-label="no cumple" />}
                    {ETIQUETAS_CHECK[k]}
                  </Box>
                ))}
              </Box>
            </Box>
          </Kpi>
        </Box>
      </Bloque>
    </Box>
  );
}
