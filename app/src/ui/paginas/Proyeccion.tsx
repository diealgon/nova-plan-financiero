/**
 * Proyección: las tablas del modelo para revisar y auditar los números.
 * Cuenta de resultados, tesorería e impuestos, por meses o por años (natural o de actividad).
 */
import { useMemo, useState } from 'react';
import { Box, Card, Chip, Tab, Tabs, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { anos, type ModoAnual } from '../../engine/modelo/indicadores';
import { useAlmacen, useCalculo } from '../estado';
import { eur, MESES, pct } from '../formato';
import { TablaFinanciera, type Columna } from '../tabla';
import { filasIva, filasResultados, filasTesoreria } from '../../engine/informes/filas';
import { C } from '../tema';

export function Proyeccion() {
  const { estado } = useAlmacen();
  const { r } = useCalculo();
  const [pestana, setPestana] = useState(0);
  const [vista, setVista] = useState<'mensual' | 'anual'>('anual');
  const [modo, setModo] = useState<ModoAnual>('natural');
  const grupos = useMemo(() => anos(r, modo), [r, modo]);
  const gruposNat = useMemo(() => anos(r, 'natural'), [r]);
  const [anoSel, setAnoSel] = useState(gruposNat[0]?.etiqueta ?? '');
  const grupo = gruposNat.find((g) => g.etiqueta === anoSel) ?? gruposNat[0];
  const variante = estado.archivo.variantes.find((v) => v.id === estado.escenarioActivo);

  // La preapertura (mes 0: inversión y financiación) cuenta en la tesorería del primer año
  const conPreapertura = (i: number, meses: number[]) => (pestana === 1 && i === 0 ? [0, ...meses] : meses);
  const columnas: Columna[] = vista === 'anual'
    ? grupos.map((g, i) => ({ clave: g.etiqueta, etiqueta: g.etiqueta, sub: g.meses.length < 12 ? `${g.meses.length} meses` : undefined, meses: conPreapertura(i, g.meses) }))
    : [
        ...(grupo === gruposNat[0] && pestana === 1 ? [{ clave: 'm0', etiqueta: 'preap.', sub: 'mes 0', meses: [0] }] : []),
        ...grupo.meses.map((m) => ({ clave: String(m), etiqueta: MESES[r.fechas[m].mes - 1], sub: `mes ${m}`, meses: [m] })),
        { clave: 'total', etiqueta: grupo.etiqueta, sub: 'año', meses: conPreapertura(gruposNat.indexOf(grupo), grupo.meses), destacada: true },
      ];
  const filas = pestana === 0 ? filasResultados(r) : pestana === 1 ? filasTesoreria(r) : filasIva(r);

  return (
    <Box sx={{ maxWidth: 1500, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <Box>
        <Typography variant="overline">Planificar</Typography>
        <Typography variant="h1">Proyección</Typography>
        <Typography sx={{ color: 'text.secondary', mt: 0.5, maxWidth: '75ch' }}>
          Las cifras del modelo a 10 años para revisarlas en detalle. {variante ? <>Variante <b>{variante.nombre}</b>.</> : 'Presupuesto.'}
          {' '}Resultados sin IVA; tesorería con IVA.
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
        <ToggleButtonGroup exclusive size="small" value={vista} onChange={(_, v) => v && setVista(v)} sx={{ background: '#fff' }}>
          <ToggleButton value="anual" id="vista-anual">Por años</ToggleButton>
          <ToggleButton value="mensual" id="vista-mensual">Por meses</ToggleButton>
        </ToggleButtonGroup>
        {vista === 'anual' && (
          <ToggleButtonGroup exclusive size="small" value={modo} onChange={(_, v) => v && setModo(v)} sx={{ background: '#fff' }}>
            <ToggleButton value="natural" id="modo-natural">Año natural</ToggleButton>
            <ToggleButton value="actividad" id="modo-actividad">Año de actividad</ToggleButton>
          </ToggleButtonGroup>
        )}
        {vista === 'mensual' && (
          <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
            {gruposNat.map((g) => (
              <Chip key={g.etiqueta} label={g.etiqueta} clickable onClick={() => setAnoSel(g.etiqueta)}
                color={g.etiqueta === grupo.etiqueta ? 'primary' : 'default'} variant={g.etiqueta === grupo.etiqueta ? 'filled' : 'outlined'}
                sx={{ background: g.etiqueta === grupo.etiqueta ? undefined : '#fff' }} />
            ))}
          </Box>
        )}
      </Box>

      <Tabs value={pestana} onChange={(_, v) => setPestana(v)} variant="scrollable" sx={{ '& .MuiTab-root': { fontWeight: 800 } }}>
        <Tab label="Cuenta de resultados" id="tab-resultados" />
        <Tab label="Tesorería" id="tab-tesoreria" />
        <Tab label="IVA e impuestos" id="tab-iva" />
      </Tabs>

      <TablaFinanciera columnas={columnas} filas={filas} minAncho={vista === 'anual' ? 1000 : 1200} />

      {pestana === 2 && (
        <Card sx={{ p: { xs: 2, md: 3 } }}>
          <Typography variant="h3" sx={{ mb: 1 }}>Impuesto de Sociedades por ejercicio</Typography>
          <Box sx={{ overflowX: 'auto' }}>
            <Box component="table" sx={{ borderCollapse: 'collapse', width: '100%', minWidth: 640, '& td, & th': { px: 1, py: 0.75, borderBottom: `1px solid ${C.borde}`, fontSize: 13, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }, '& th:first-of-type, & td:first-of-type': { textAlign: 'left' } }}>
              <thead>
                <tr><th>Ejercicio</th><th>Resultado</th><th>Base imponible</th><th>Tipo</th><th>Cuota</th><th>Pagos fraccionados</th><th>A pagar</th><th>Fecha de pago</th></tr>
              </thead>
              <tbody>
                {r.impuestoSociedades.map((x) => (
                  <tr key={x.ejercicio}>
                    <td><b>{x.ejercicio}</b>{x.reducido && <Chip size="small" label="tipo reducido" sx={{ ml: 1, height: 20, background: C.naranjaSuave, color: C.naranjaOscuro }} />}</td>
                    <td>{eur(x.bai)}</td><td>{eur(x.base)}</td><td>{pct(x.tipo, 0)}</td><td>{eur(x.cuota)}</td><td>{eur(x.fraccionados)}</td><td><b>{eur(x.aPagar)}</b></td>
                    <td>{x.mesPago <= r.horizonte ? `${MESES[r.fechas[x.mesPago].mes - 1]}-${r.fechas[x.mesPago].anio}` : 'fuera del horizonte'}</td>
                  </tr>
                ))}
              </tbody>
            </Box>
          </Box>
        </Card>
      )}
    </Box>
  );
}
