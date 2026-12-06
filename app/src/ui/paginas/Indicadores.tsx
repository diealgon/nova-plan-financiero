/**
 * Indicadores: todos, agrupados por naturaleza (actividad, cumplimiento, gastos,
 * rentabilidad, liquidez, endeudamiento, expansión), con los clave (★) destacados,
 * semáforos y gráficos de evolución. Situación a un mes elegido.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { Box, Card, Chip, MenuItem, Select, Typography } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import {
  Area, CartesianGrid, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { cumplimiento, semaforo, type ChecklistExpansion } from '../../engine/modelo/indicadores';
import { escenario } from '../../datos/archivo';
import { useAlmacen, useCalculo } from '../estado';
import { eur, MESES, num, pct } from '../formato';
import { Kpi } from '../kpi';
import { C, SERIE } from '../tema';

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

function Bloque({ titulo, texto, children, grafico }: { titulo: string; texto?: string; children: ReactNode; grafico?: ReactNode }) {
  return (
    <Box component="section" sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
      <Box>
        <Typography variant="h2">{titulo}</Typography>
        {texto && <Typography sx={{ fontSize: 13.5, color: 'text.secondary' }}>{texto}</Typography>}
      </Box>
      <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 230px), 1fr))', alignItems: 'stretch' }}>
        {children}
      </Box>
      {grafico}
    </Box>
  );
}

function GraficoLinea({ datos, series, refMes, refY, refYTexto, formatoY }: {
  datos: Record<string, number | string>[];
  series: { clave: string; color: string; discontinua?: boolean; area?: boolean }[];
  refMes?: string;
  refY?: number;
  refYTexto?: string;
  formatoY: (v: number) => string;
}) {
  const ejes = { fontSize: 11.5, fill: C.gris };
  const eje = (v: number) => (Math.abs(v) >= 10000 ? `${num(v / 1000)} k` : num(v));
  return (
    <Card sx={{ p: 2, boxShadow: 'none', border: `1px solid ${C.borde}` }}>
      <Box sx={{ height: 220 }}>
        <ResponsiveContainer>
          <ComposedChart data={datos} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={C.borde} />
            <XAxis dataKey="etiqueta" tick={ejes} axisLine={false} tickLine={false} interval={11} />
            <YAxis tick={ejes} axisLine={false} tickLine={false} tickFormatter={eje} width={52}
              domain={[(min: number) => Math.min(0, min), (max: number) => (refY != null ? Math.max(max, refY * 1.05) : max)]} />
            <Tooltip formatter={(v: number) => formatoY(v)} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            {refMes && <ReferenceLine x={refMes} stroke={C.texto} strokeDasharray="3 3" label={{ value: 'mes elegido', fontSize: 11, fill: C.gris, position: 'insideTopRight' }} />}
            {refY != null && <ReferenceLine y={refY} stroke={C.ambar} strokeDasharray="4 4" label={{ value: refYTexto, fontSize: 11, fill: C.gris, position: 'insideBottomRight' }} />}
            {series.map((s) =>
              s.area ? (
                <Area key={s.clave} type="monotone" dataKey={s.clave} stroke={s.color} fill={s.color} fillOpacity={0.12} strokeWidth={2} dot={false} />
              ) : (
                <Line key={s.clave} type="monotone" dataKey={s.clave} stroke={s.color} strokeWidth={2} strokeDasharray={s.discontinua ? '5 4' : undefined} dot={false} />
              ),
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </Box>
    </Card>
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

export function Indicadores() {
  const { al, estado } = useAlmacen();
  const { r, ind } = useCalculo();
  const ref = al.calculoDe('presupuesto');
  const esPresupuesto = estado.escenarioActivo === 'presupuesto';
  const s = escenario(estado.archivo, estado.escenarioActivo).supuestos;
  const u = estado.archivo.umbrales;
  const S = r.s;
  const H = r.horizonte;
  const et = (m: number) => `${MESES[r.fechas[m].mes - 1]}-${String(r.fechas[m].anio).slice(-2)}`;
  const fecha = (m: number | null) => (m == null ? 'No se alcanza' : `${MESES[r.fechas[m].mes - 1]} ${r.fechas[m].anio}`);

  // Mes de referencia: hoy si ya se ha abierto; si no, el final del primer año
  const hoy = new Date();
  const mesHoy = r.fechas.findIndex((f, i) => i > 0 && f.anio === hoy.getFullYear() && f.mes === hoy.getMonth() + 1);
  const [m, setM] = useState(mesHoy > 0 ? mesHoy : 12);
  const atajos = useMemo(() => [12, 24, 36, 60, 84, H].filter((x) => x <= H), [H]);

  const ult12 = (serie: number[]) => sum(serie.slice(Math.max(1, m - 11), m + 1));
  const cumpl = cumplimiento(r, ref.r, ind, ref.ind, m);
  const check = ind.checklistExpansion[m];
  const gastoVsPres = ref.r.s.gastos[m] ? S.gastos[m] / ref.r.s.gastos[m] : null;

  const serie = (fn: (i: number) => Record<string, number>) =>
    Array.from({ length: H }, (_, i) => ({ etiqueta: et(i + 1), ...fn(i + 1) }));

  return (
    <Box sx={{ maxWidth: 1300, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 3.5 }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'flex-end' }}>
        <Box sx={{ flex: 1, minWidth: 260 }}>
          <Typography variant="overline">Analizar</Typography>
          <Typography variant="h1">Indicadores</Typography>
          <Typography sx={{ color: 'text.secondary', mt: 0.5, maxWidth: '70ch' }}>
            Situación a <b>{fecha(m)}</b> (mes {m} de actividad) en el escenario{' '}
            <b>{esPresupuesto ? 'Presupuesto' : estado.archivo.variantes.find((v) => v.id === estado.escenarioActivo)?.nombre}</b>.
            {' '}Los indicadores clave llevan ★. Los "12 meses" son los doce últimos hasta el mes elegido.
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
          <Typography sx={{ fontSize: 12, fontWeight: 800, color: 'text.secondary', letterSpacing: '.06em' }}>SITUACIÓN A</Typography>
          <Select id="mes-referencia" value={m} onChange={(e) => setM(Number(e.target.value))} sx={{ background: '#fff', minWidth: 150 }} MenuProps={{ PaperProps: { sx: { maxHeight: 360 } } }}>
            {Array.from({ length: H }, (_, i) => i + 1).map((x) => (
              <MenuItem key={x} value={x}>{`${et(x)} · mes ${x}`}</MenuItem>
            ))}
          </Select>
          {atajos.map((x) => (
            <Chip key={x} label={`Fin año ${Math.ceil(x / 12)}`} clickable onClick={() => setM(x)} color={x === m ? 'primary' : 'default'} variant={x === m ? 'filled' : 'outlined'} sx={{ background: x === m ? undefined : '#fff' }} />
          ))}
        </Box>
      </Box>

      {/* Fechas clave */}
      <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 200px), 1fr))' }}>
        <Kpi titulo="Primer mes con beneficio" valor={fecha(ind.mesPrimerResultadoPositivo)} detalle="Resultado mensual antes de impuestos > 0" />
        <Kpi titulo="Acumulado en positivo" valor={fecha(ind.mesAcumuladoPositivo)} detalle="Se recuperan las pérdidas iniciales" />
        <Kpi estrella titulo="Payback" valor={fecha(ind.mesPayback)} detalle="La caja generada iguala la inversión" />
        <Kpi estrella titulo="Deuda cero" valor={fecha(ind.mesDeudaCero)} detalle={`Solo con el calendario del banco: ${fecha(ind.mesDeudaCeroSinAdelantos)}`} />
        <Kpi estrella titulo="Fecha de potencial expansión" valor={fecha(ind.mesExpansion)} detalle="Cuando se cumplen todas las condiciones (meta)" />
      </Box>

      <Bloque titulo="Actividad" texto="Socios, captación, retención y ocupación del local."
        grafico={<GraficoLinea datos={serie((i) => ({ 'Socios activos': S.socios[i] }))} series={[{ clave: 'Socios activos', color: SERIE.a, area: true }]}
          refMes={et(m)} refY={s.confortPunta * S.capacidadPunta[1]} refYTexto={`confort (${num(s.confortPunta * S.capacidadPunta[1])} socios)`} formatoY={(v) => num(v)} />}>
        <Kpi estrella titulo="Socios activos" valor={num(S.socios[m])} detalle={`${num(S.altas[m], 1)} altas y ${num(S.bajas[m], 1)} bajas este mes`} />
        <Kpi estrella titulo="Ocupación en hora punta" valor={pct(S.ocupacionPunta[m], 0)} semaforo={semaforo('ocupacionPunta', S.ocupacionPunta[m], u)}
          detalle={`Sobre la capacidad: ${pct(S.ocupacion[m], 0)} (${num(S.capacidad[m])} socios)`} ayuda="Socios / capacidad en hora punta. Confort = 75 %." />
        <Kpi titulo="Bajas mensuales (churn)" valor={pct(ind.churn[m], 1)} detalle={`Media de 12 meses: ${pct(ult12(ind.churn) / Math.min(12, m), 1)}`} />
        <Kpi titulo="Vida media y valor del socio" valor={ind.vidaMediaMeses[m] ? `${num(ind.vidaMediaMeses[m], 0)} meses` : '—'} detalle={`LTV: ${eur(ind.ltv[m])} (ingreso medio × vida media)`} />
        <Kpi titulo="Mix de socios" valor={`${num(S.fundadores[m])} · ${num(S.veteranos[m])} · ${num(S.estandar[m])}`} detalle={`Fundadores · veteranos · estándar. Premium: ${pct(s.pctPremium, 0)}`} />
      </Bloque>

      <Bloque titulo="Cumplimiento de objetivos" texto={esPresupuesto
        ? 'Los objetivos son los del Presupuesto. Elige una variante arriba para compararla; con datos reales (v2) se comparará la realidad.'
        : 'Escenario activo frente a los objetivos del Presupuesto en el mes elegido.'}>
        <Kpi estrella titulo="Socios frente al objetivo" valor={pct(cumpl.sociosPct, 0)} semaforo={semaforo('cumplimiento', cumpl.sociosPct, u)}
          detalle={`${num(S.socios[m])} frente a ${num(ref.r.s.socios[m])} previstos`} />
        <Kpi estrella titulo="Precio medio por socio (ARPU)" valor={eur(ind.arpu[m], 2)} semaforo={semaforo('cumplimiento', cumpl.arpuPct, u)}
          detalle={`Objetivo ${eur(ref.ind.arpu[m], 2)} · ${pct(cumpl.arpuPct, 0)}`} ayuda="Ingreso de socios (cuotas, matrícula y Premium) por socio y mes, sin IVA." />
        <Kpi titulo="Desviación de ingresos del mes" valor={eur(cumpl.ingresosDesviacion)}
          detalle={`Por volumen (socios): ${eur(cumpl.efectoVolumen)} · por precio: ${eur(cumpl.efectoPrecio)}`} />
      </Bloque>

      <Bloque titulo="Gastos" texto="Negocio estructural: los gastos casi no dependen de los socios, así que crecer los diluye.">
        <Kpi titulo="Gasto frente al presupuesto" valor={pct(gastoVsPres, 0)} semaforo={semaforo('gastoVsPresupuesto', gastoVsPres, u)} detalle={`${eur(S.gastos[m])} este mes (sin IVA)`} />
        <Kpi titulo="Gasto por socio" valor={eur(ind.gastoPorSocio[m], 2)} detalle="Gastos de explotación del mes / socios" />
        <Kpi titulo="Gastos sobre ingresos" valor={pct(ind.gastosSobreIngresos[m], 0)} detalle="Del mes elegido" />
      </Bloque>

      <Bloque titulo="Rentabilidad">
        <Kpi estrella titulo="EBITDA (12 meses)" valor={eur(ind.ebitda12[m])} semaforo={semaforo('margenEbitda', ult12(S.ingresos) ? ind.ebitda12[m] / ult12(S.ingresos) : null, u)}
          detalle={`Margen EBITDA: ${pct(ult12(S.ingresos) ? ind.ebitda12[m] / ult12(S.ingresos) : null, 0)}`} />
        <Kpi titulo="Resultado neto" valor={eur(ult12(S.resultadoNeto))} detalle={`12 meses · acumulado desde la apertura: ${eur(sum(S.resultadoNeto.slice(1, m + 1)))}`} />
        <Kpi estrella titulo="Punto de equilibrio" valor={`${num(ind.equilibrioContable[m])} socios`}
          detalle={`Para no perder dinero. Para cubrir además la cuota del préstamo: ${num(ind.equilibrioCaja[m])}. Margen de seguridad: ${num(ind.margenSeguridad[m])} socios.`} />
        <Kpi titulo="ROI y ROE (12 meses)" valor={`${pct(ind.roi12[m], 0)} · ${pct(ind.roe12[m], 0)}`} detalle="EBITDA / inversión · resultado neto / fondos propios" />
        <Kpi estrella titulo="Inversión recuperada (payback)" valor={pct(Math.min(ind.paybackPct[m], 9.99), 0)} detalle={`Caja generada acumulada / inversión. Al 100 %: ${fecha(ind.mesPayback)}`} />
      </Bloque>

      <Bloque titulo="Liquidez y tesorería"
        grafico={<GraficoLinea datos={serie((i) => ({ 'Caja en banco': S.caja[i], 'Caja disponible': S.cajaDisponible[i] }))}
          series={[{ clave: 'Caja en banco', color: SERIE.b }, { clave: 'Caja disponible', color: SERIE.a }]} refMes={et(m)} refY={s.cajaMinima} refYTexto="caja mínima" formatoY={(v) => eur(v)} />}>
        <Kpi estrella titulo="Caja" valor={eur(S.cajaDisponible[m])} detalle={`Disponible. En banco: ${eur(S.caja[m])} (el resto es IVA e impuestos pendientes)`} />
        <Kpi estrella titulo="Runway" valor={ind.runwayMeses[m] == null ? '—' : `${num(ind.runwayMeses[m], 1)} meses`} semaforo={semaforo('runway', ind.runwayMeses[m], u)}
          detalle="Meses que aguanta la caja disponible pagando gastos y cuotas sin ingresar nada" />
        <Kpi titulo="Flujo de caja operativo (12 meses)" valor={eur(ind.flujoOperativo12[m])} detalle="Antes de adelantos al banco" />
        <Kpi titulo="Crédito de IVA pendiente" valor={eur(S.creditoIva[m])} detalle="IVA de la inversión aún por compensar en los 303" />
      </Bloque>

      <Bloque titulo="Endeudamiento"
        grafico={<GraficoLinea datos={serie((i) => ({ 'Deuda viva': S.deuda[i], 'Deuda neta (deuda − caja)': ind.deudaNeta[i] }))}
          series={[{ clave: 'Deuda viva', color: SERIE.a, area: true }, { clave: 'Deuda neta (deuda − caja)', color: SERIE.b }]} refMes={et(m)} refY={0} refYTexto="" formatoY={(v) => eur(v)} />}>
        <Kpi estrella titulo="Deuda viva" valor={eur(S.deuda[m])} detalle={`Deuda neta: ${eur(ind.deudaNeta[m])}`} />
        <Kpi estrella titulo="DSCR (12 meses)" valor={ind.dscr12[m] == null ? 'Sin cuotas' : `${num(ind.dscr12[m], 2)}×`} semaforo={semaforo('dscr', ind.dscr12[m], u)}
          detalle={`Caja operativa / cuotas. El banco exige ≥ ${num(s.covenantDscr, 1)}×`} ayuda="Debt Service Coverage Ratio: cuántas veces cubre el negocio las cuotas del préstamo." />
        <Kpi titulo="Deuda neta / EBITDA" valor={ind.deudaNetaEbitda[m] == null ? '—' : `${num(ind.deudaNetaEbitda[m], 1)}×`} semaforo={semaforo('deudaNetaEbitda', ind.deudaNetaEbitda[m], u)}
          detalle="Años de EBITDA para pagar la deuda neta (negativo = más caja que deuda)" />
        <Kpi titulo="Apalancamiento" valor={ind.apalancamiento[m] == null ? '—' : `${num(ind.apalancamiento[m], 2)}×`} detalle="Deuda / fondos propios (capital + resultados acumulados)" />
        <Kpi titulo="Cobertura de intereses" valor={ind.coberturaIntereses[m] == null ? '—' : `${num(ind.coberturaIntereses[m], 1)}×`} detalle="EBITDA / intereses (12 meses)" />
        <Kpi estrella titulo="Préstamo devuelto" valor={pct(ind.pctDevuelto[m], 0)} detalle={`Deuda cero: ${fecha(ind.mesDeudaCero)} (solo banco: ${fecha(ind.mesDeudaCeroSinAdelantos)})`} />
        <Kpi titulo="Capacidad de endeudamiento" valor={eur(ind.capacidadEndeudamiento[m])} detalle={`Techo de ${eur(s.techoDeuda)} − deuda viva`} />
      </Bloque>

      <Bloque titulo="Expansión (meta)" texto="Un 2.º gimnasio no forma parte del proyecto: esto solo indica cuándo se cumplirían las condiciones.">
        <Kpi estrella titulo="Fecha de potencial expansión" valor={fecha(ind.mesExpansion)} detalle={`Condiciones cumplidas a ${fecha(m)}:`}>
          <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, mt: 0.5, display: 'grid', gap: 0.25 }}>
            {(Object.keys(ETIQUETAS_CHECK) as (keyof ChecklistExpansion)[]).map((k) => (
              <Box component="li" key={k} sx={{ display: 'flex', alignItems: 'center', gap: 0.75, fontSize: 13 }}>
                {check[k] ? <CheckIcon sx={{ fontSize: 16, color: C.verde }} aria-label="cumple" /> : <CloseIcon sx={{ fontSize: 16, color: C.rojo }} aria-label="no cumple" />}
                {ETIQUETAS_CHECK[k]}
              </Box>
            ))}
          </Box>
        </Kpi>
      </Bloque>
    </Box>
  );
}
