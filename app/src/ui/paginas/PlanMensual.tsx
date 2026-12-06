/**
 * Plan mensual: todo lo que va mes a mes (altas, campañas sin matrícula, gastos
 * puntuales, adelantos extra), por año natural, con lo calculado al lado.
 * Pestaña Estacionalidad: factores mensuales y su efecto.
 */
import { useMemo, useState } from 'react';
import { Box, Button, Card, Checkbox, Chip, MenuItem, Select, Tab, Tabs, Tooltip, Typography } from '@mui/material';
import { escenario } from '../../datos/archivo';
import { anos } from '../../engine/modelo/indicadores';
import { CampoNumero } from '../campos';
import { useAlmacen, useCalculo } from '../estado';
import { eur, MESES, num } from '../formato';
import { C } from '../tema';
import { Estacionalidad } from './Estacionalidad';

type Fila =
  | { tipo: 'editable'; clave: 'altas' | 'gastoExtraBase' | 'adelantoExtra'; titulo: string; ayuda: string; unidad: 'num' | 'eurBase' }
  | { tipo: 'check'; clave: 'sinMatricula'; titulo: string; ayuda: string }
  | { tipo: 'calculo'; titulo: string; ayuda: string; valor: (m: number) => number; formato: (v: number) => string; total?: 'suma' | 'fin' };

function TablaAno({ meses }: { meses: number[] }) {
  const { al, estado } = useAlmacen();
  const { r } = useCalculo();
  const plan = escenario(estado.archivo, estado.escenarioActivo).plan;
  const S = r.s;

  const filas: Fila[] = [
    { tipo: 'editable', clave: 'altas', titulo: 'Altas previstas', ayuda: 'Altas brutas del plan, antes del factor de altas, la estacionalidad y el confort.', unidad: 'num' },
    { tipo: 'calculo', titulo: 'Altas tras estacionalidad', ayuda: 'Las altas del año repartidas según los factores mensuales.', valor: (m) => S.altasPlan[m], formato: (v) => num(v, 0), total: 'suma' },
    { tipo: 'calculo', titulo: 'Altas efectivas', ayuda: 'Tras el freno por confort.', valor: (m) => S.altas[m], formato: (v) => num(v, 0), total: 'suma' },
    { tipo: 'calculo', titulo: 'Bajas', ayuda: 'Según el % de bajas de cada tipo de socio y la estacionalidad.', valor: (m) => S.bajas[m], formato: (v) => num(v, 0), total: 'suma' },
    { tipo: 'calculo', titulo: 'Socios activos', ayuda: 'A final de mes.', valor: (m) => S.socios[m], formato: (v) => num(v, 0), total: 'fin' },
    { tipo: 'calculo', titulo: 'Cuota estándar', ayuda: 'Con IVA. Sube en el mes de revisión si el IPC acumulado lo permite.', valor: (m) => S.cuotaEstandar[m], formato: (v) => num(v, 2), total: 'fin' },
    { tipo: 'check', clave: 'sinMatricula', titulo: 'Campaña sin matrícula', ayuda: 'Marca los meses en que no se cobra matrícula.' },
    { tipo: 'editable', clave: 'gastoExtraBase', titulo: 'Gasto puntual (base)', ayuda: 'Un gasto extra de ese mes, sin IVA (lleva IVA desgravable).', unidad: 'eurBase' },
    { tipo: 'editable', clave: 'adelantoExtra', titulo: 'Adelanto extra al banco', ayuda: 'Amortización anticipada adicional a la programada cada 6 meses.', unidad: 'eurBase' },
    { tipo: 'calculo', titulo: 'Ingresos (sin IVA)', ayuda: '', valor: (m) => S.ingresos[m], formato: (v) => num(v, 0), total: 'suma' },
    { tipo: 'calculo', titulo: 'EBITDA', ayuda: '', valor: (m) => S.ebitda[m], formato: (v) => num(v, 0), total: 'suma' },
    { tipo: 'calculo', titulo: 'Caja a fin de mes', ayuda: '', valor: (m) => S.caja[m], formato: (v) => num(v, 0), total: 'fin' },
  ];

  const celda = { px: 0.75, py: 0.75, borderBottom: `1px solid ${C.borde}`, fontSize: 13, textAlign: 'right' as const, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' as const };
  const total = (f: Fila) => {
    if (f.tipo === 'calculo') {
      if (!f.total) return '';
      return f.formato(f.total === 'suma' ? meses.reduce((a, m) => a + f.valor(m), 0) : f.valor(meses[meses.length - 1]));
    }
    if (f.tipo === 'editable') return num(meses.reduce((a, m) => a + (plan[f.clave]?.[m] ?? 0), 0), 0);
    return `${meses.filter((m) => plan.sinMatricula?.[m]).length} meses`;
  };

  return (
    <Box sx={{ overflowX: 'auto', border: `1px solid ${C.borde}`, borderRadius: 3, background: '#fff' }}>
      <Box component="table" sx={{ borderCollapse: 'collapse', width: '100%', minWidth: 980 }}>
        <thead>
          <tr>
            <Box component="th" sx={{ ...celda, textAlign: 'left', position: 'sticky', left: 0, background: '#fff', zIndex: 1, minWidth: 200 }}>Concepto</Box>
            {meses.map((m) => (
              <Box component="th" key={m} sx={{ ...celda, fontWeight: 800, color: r.fechas[m].mes === 1 || r.fechas[m].mes === 9 ? C.naranja : C.texto }}>
                {MESES[r.fechas[m].mes - 1]}
                <Box sx={{ fontSize: 10.5, fontWeight: 600, color: C.grisClaro }}>mes {m}</Box>
              </Box>
            ))}
            <Box component="th" sx={{ ...celda, fontWeight: 800, background: C.fondo }}>Año</Box>
          </tr>
        </thead>
        <tbody>
          {filas.map((f) => (
            <Box component="tr" key={f.titulo} sx={{ background: f.tipo === 'calculo' ? 'transparent' : C.naranjaSuave + '80' }}>
              <Box component="th" scope="row" sx={{ ...celda, textAlign: 'left', position: 'sticky', left: 0, background: f.tipo === 'calculo' ? '#fff' : '#FFF8F3', zIndex: 1, fontWeight: f.tipo === 'calculo' ? 600 : 800 }}>
                <Tooltip title={f.ayuda} placement="right"><span>{f.titulo}</span></Tooltip>
              </Box>
              {meses.map((m) => (
                <Box component="td" key={m} sx={celda}>
                  {f.tipo === 'calculo' && f.formato(f.valor(m))}
                  {f.tipo === 'editable' && (
                    <CampoNumero
                      id={`plan-${f.clave}-${m}`}
                      compacto
                      ancho={64}
                      unidad={f.unidad}
                      ariaLabel={`${f.titulo}, mes ${m}`}
                      valor={plan[f.clave]?.[m] ?? (f.clave === 'altas' ? 0 : null)}
                      permitirVacio={f.clave !== 'altas'}
                      alCambiar={(v) => al.cambiar(`plan.${f.clave}.${m}`, v ?? (f.clave === 'altas' ? 0 : 0), 'Plan mensual')}
                    />
                  )}
                  {f.tipo === 'check' && (
                    <Checkbox
                      size="small"
                      checked={!!plan.sinMatricula?.[m]}
                      onChange={(e) => al.cambiar(`plan.sinMatricula.${m}`, e.target.checked, 'Plan mensual')}
                      inputProps={{ 'aria-label': `Sin matrícula en el mes ${m}` }}
                      sx={{ p: 0.25 }}
                    />
                  )}
                </Box>
              ))}
              <Box component="td" sx={{ ...celda, fontWeight: 800, background: C.fondo }}>{total(f)}</Box>
            </Box>
          ))}
        </tbody>
      </Box>
    </Box>
  );
}

/** Rellenar altas de varios meses a la vez. */
function Rellenar({ maximo }: { maximo: number }) {
  const { al, estado } = useAlmacen();
  const { r } = useCalculo();
  const [valor, setValor] = useState<number | null>(5);
  const [desde, setDesde] = useState(13);
  const [hasta, setHasta] = useState(maximo);
  const opcion = (m: number) => (
    <MenuItem key={m} value={m}>{`${MESES[r.fechas[m].mes - 1]}-${String(r.fechas[m].anio).slice(-2)} (mes ${m})`}</MenuItem>
  );
  const meses = Array.from({ length: maximo }, (_, i) => i + 1);
  return (
    <Card sx={{ p: 2, display: 'flex', gap: 1.25, flexWrap: 'wrap', alignItems: 'center' }}>
      <Typography sx={{ fontWeight: 800 }}>Rellenar altas previstas:</Typography>
      <CampoNumero id="rellenar-valor" valor={valor} unidad="num" ancho={90} alCambiar={setValor} ariaLabel="Altas al mes" />
      <Typography>al mes, desde</Typography>
      <Select id="rellenar-desde" value={desde} onChange={(e) => setDesde(Number(e.target.value))} sx={{ background: '#fff' }}>{meses.map(opcion)}</Select>
      <Typography>hasta</Typography>
      <Select id="rellenar-hasta" value={hasta} onChange={(e) => setHasta(Number(e.target.value))} sx={{ background: '#fff' }}>{meses.map(opcion)}</Select>
      <Button
        variant="outlined"
        disabled={valor == null || hasta < desde}
        onClick={() => {
          const plan = escenario(estado.archivo, estado.escenarioActivo).plan;
          const altas = [...plan.altas];
          for (let m = desde; m <= hasta; m++) altas[m] = valor!;
          al.cambiar('plan.altas', altas, `Rellenar altas (${num(valor)} al mes, meses ${desde}–${hasta})`);
        }}
      >
        Aplicar
      </Button>
    </Card>
  );
}

export function PlanMensual() {
  const { estado } = useAlmacen();
  const { r } = useCalculo();
  const [pestana, setPestana] = useState(0);
  const grupos = useMemo(() => anos(r, 'natural'), [r]);
  const [anoSel, setAnoSel] = useState(grupos[0]?.etiqueta ?? '');
  const grupo = grupos.find((g) => g.etiqueta === anoSel) ?? grupos[0];
  const variante = estado.archivo.variantes.find((v) => v.id === estado.escenarioActivo);

  return (
    <Box sx={{ maxWidth: 1400, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <Box>
        <Typography variant="overline">Planificar</Typography>
        <Typography variant="h1">Plan mensual</Typography>
        <Typography sx={{ color: 'text.secondary', mt: 0.5, maxWidth: '75ch' }}>
          Lo que cambia mes a mes. Las filas en naranja se editan; el resto se calcula.
          Apertura: <b>{MESES[r.fechas[1].mes - 1]} de {r.fechas[1].anio}</b> (mes 1).
          {variante && <> Editando la variante <b>{variante.nombre}</b>.</>}
        </Typography>
      </Box>
      <Tabs value={pestana} onChange={(_, v) => setPestana(v)} sx={{ '& .MuiTab-root': { fontWeight: 800 } }}>
        <Tab label="Altas, campañas y ajustes" id="tab-plan" />
        <Tab label="Estacionalidad" id="tab-estacionalidad" />
      </Tabs>
      {pestana === 0 && (
        <>
          <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
            {grupos.map((g) => (
              <Chip key={g.etiqueta} label={g.etiqueta} clickable onClick={() => setAnoSel(g.etiqueta)}
                color={g.etiqueta === grupo.etiqueta ? 'primary' : 'default'} variant={g.etiqueta === grupo.etiqueta ? 'filled' : 'outlined'} sx={{ background: g.etiqueta === grupo.etiqueta ? undefined : '#fff' }} />
            ))}
          </Box>
          <TablaAno meses={grupo.meses} />
          <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
            Importes en euros. Ingresos y EBITDA sin IVA; caja con IVA. Ejercicio {grupo.etiqueta}: {grupo.meses.length} meses.
            Las altas del Excel cubren 36 meses; del mes 37 en adelante se repiten las del año 3.
            Caja a final de {grupo.etiqueta}: <b>{eur(r.s.caja[grupo.meses[grupo.meses.length - 1]])}</b>.
          </Typography>
          <Rellenar maximo={r.horizonte} />
        </>
      )}
      {pestana === 1 && <Estacionalidad />}
    </Box>
  );
}
