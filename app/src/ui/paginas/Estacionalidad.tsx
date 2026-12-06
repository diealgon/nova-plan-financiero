/** Estacionalidad: editar los factores mensuales y ver su efecto en socios y caja. */
import { useMemo } from 'react';
import { Alert, Box, Button, Card, Chip, Switch, Typography } from '@mui/material';
import {
  Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { escenario } from '../../datos/archivo';
import { GRUPOS } from '../../datos/catalogo';
import { calcular } from '../../engine/modelo/motor';
import { Factores12 } from '../campos';
import { useAlmacen, useCalculo } from '../estado';
import { MESES, num } from '../formato';
import { C, SERIE } from '../tema';

const media = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const ejes = { fontSize: 12, fill: C.gris };

export function Estacionalidad() {
  const { al, estado } = useAlmacen();
  const { r } = useCalculo();
  const p = escenario(estado.archivo, estado.escenarioActivo);
  const s = p.supuestos;
  const activa = p.reglas.estacionalidad;
  const nota = GRUPOS.find((g) => g.id === 'socios')?.nota;

  const sin = useMemo(() => calcular({ ...p, reglas: { ...p.reglas, estacionalidad: false } }), [p]);
  const factores = MESES.map((m, i) => ({ mes: m, Altas: s.estacionalidadAltas[i], Bajas: s.estacionalidadBajas[i] }));
  const socios = Array.from({ length: 36 }, (_, i) => {
    const m = i + 1;
    const f = r.fechas[m];
    return { etiqueta: `${MESES[f.mes - 1]}-${String(f.anio).slice(-2)}`, 'Con estacionalidad': r.s.socios[m], 'Sin estacionalidad': sin.s.socios[m] };
  });
  const mA = media(s.estacionalidadAltas);
  const mB = media(s.estacionalidadBajas);
  const normalizar = (clave: 'estacionalidadAltas' | 'estacionalidadBajas', xs: number[]) =>
    al.cambiar(`supuestos.${clave}`, xs.map((x) => Math.round((x / media(xs)) * 100) / 100), 'Normalizar estacionalidad');

  const mediaChip = (v: number) => (
    <Chip size="small" label={`media ${num(v, 2)}`} sx={Math.abs(v - 1) > 0.005 ? { background: '#FEF3C7', color: '#92400E' } : { background: C.fondo }} />
  );

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <Card sx={{ p: { xs: 2, md: 3 }, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Switch id="regla-estacionalidad" checked={activa} onChange={(e) => al.cambiar('reglas.estacionalidad', e.target.checked, 'Estacionalidad')} />
          <Typography component="label" htmlFor="regla-estacionalidad" sx={{ fontWeight: 800 }}>
            {activa ? 'Estacionalidad activada' : 'Estacionalidad apagada (todos los meses iguales, como el Excel)'}
          </Typography>
        </Box>
        {nota && <Alert severity="info" icon={false} sx={{ background: C.azulSuave, color: C.texto, borderRadius: 3 }}>{nota}</Alert>}
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, flexWrap: 'wrap' }}>
            <Typography sx={{ fontWeight: 800 }}>Altas</Typography>
            {mediaChip(mA)}
            <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>1 = un mes normal; 1,6 = un 60 % más de altas que la media.</Typography>
            {Math.abs(mA - 1) > 0.005 && <Button size="small" onClick={() => normalizar('estacionalidadAltas', s.estacionalidadAltas)}>Ajustar a media 1</Button>}
          </Box>
          <Factores12 id="est-altas" valores={s.estacionalidadAltas} alCambiar={(v) => al.cambiar('supuestos.estacionalidadAltas', v, 'Estacionalidad')} />
        </Box>
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, flexWrap: 'wrap' }}>
            <Typography sx={{ fontWeight: 800 }}>Bajas</Typography>
            {mediaChip(mB)}
            <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>Multiplica el % de bajas de ese mes.</Typography>
            {Math.abs(mB - 1) > 0.005 && <Button size="small" onClick={() => normalizar('estacionalidadBajas', s.estacionalidadBajas)}>Ajustar a media 1</Button>}
          </Box>
          <Factores12 id="est-bajas" valores={s.estacionalidadBajas} alCambiar={(v) => al.cambiar('supuestos.estacionalidadBajas', v, 'Estacionalidad')} />
        </Box>
        <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
          El total de altas de cada año no cambia: solo se reparte distinto. El mes de apertura (los 35 fundadores de la preventa) no se toca.
        </Typography>
      </Card>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1.4fr' }, gap: 2.5 }}>
        <Card sx={{ p: { xs: 2, md: 3 }, minWidth: 0 }}>
          <Typography variant="h3">Factores por mes</Typography>
          <Typography sx={{ fontSize: 13, color: 'text.secondary', mb: 1 }}>Por encima de la línea de 1, más que un mes normal.</Typography>
          <Box sx={{ height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={factores} barGap={2} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={C.borde} />
                <XAxis dataKey="mes" tick={ejes} axisLine={false} tickLine={false} />
                <YAxis tick={ejes} axisLine={false} tickLine={false} domain={[0, 'auto']} tickFormatter={(v) => num(v, 1)} />
                <Tooltip formatter={(v: number) => num(v, 2)} cursor={{ fill: C.fondo }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <ReferenceLine y={1} stroke={C.gris} strokeDasharray="4 4" />
                <Bar dataKey="Altas" fill={SERIE.a} radius={[4, 4, 0, 0]} maxBarSize={14} />
                <Bar dataKey="Bajas" fill={SERIE.b} radius={[4, 4, 0, 0]} maxBarSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </Box>
        </Card>
        <Card sx={{ p: { xs: 2, md: 3 }, minWidth: 0 }}>
          <Typography variant="h3">Socios activos, primeros 3 años</Typography>
          <Typography sx={{ fontSize: 13, color: 'text.secondary', mb: 1 }}>
            Con estacionalidad, el verano frena y enero y septiembre empujan. Mes 36: {num(r.s.socios[36])} socios con, {num(sin.s.socios[36])} sin.
          </Typography>
          <Box sx={{ height: 260 }}>
            <ResponsiveContainer>
              <LineChart data={socios} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={C.borde} />
                <XAxis dataKey="etiqueta" tick={ejes} axisLine={false} tickLine={false} interval={5} />
                <YAxis tick={ejes} axisLine={false} tickLine={false} tickFormatter={(v) => num(v)} />
                <Tooltip formatter={(v: number) => num(v, 0)} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="Sin estacionalidad" stroke={SERIE.referencia} strokeWidth={2} strokeDasharray="5 4" dot={false} />
                <Line type="monotone" dataKey="Con estacionalidad" stroke={SERIE.a} strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          </Box>
        </Card>
      </Box>
    </Box>
  );
}
