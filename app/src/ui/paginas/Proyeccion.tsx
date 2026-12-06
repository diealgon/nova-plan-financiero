/**
 * Proyección: las tablas del modelo para revisar y auditar los números.
 * Cuenta de resultados, tesorería e impuestos, por meses o por años (natural o de actividad).
 */
import { useMemo, useState } from 'react';
import { Box, Card, Chip, Tab, Tabs, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { anos, type ModoAnual } from '../../engine/modelo/indicadores';
import type { Resultado } from '../../engine/modelo/motor';
import { useAlmacen, useCalculo } from '../estado';
import { eur, MESES, num, pct } from '../formato';
import { fin, ratio, suma, TablaFinanciera, type Columna, type FilaTabla } from '../tabla';
import { C } from '../tema';

const e0 = (v: number) => num(v, 0);

function filasResultados(r: Resultado): FilaTabla[] {
  const S = r.s;
  return [
    { titulo: 'Ingresos (sin IVA)', nivel: 'seccion' },
    { titulo: 'Cuotas de fundadores', valor: suma(S.ingFundadores), formato: e0 },
    { titulo: 'Cuotas de veteranos', valor: suma(S.ingVeteranos), formato: e0, ocultarSiCero: true, ayuda: 'Fundadores que ya pagan la cuota estándar.' },
    { titulo: 'Cuotas estándar', valor: suma(S.ingEstandar), formato: e0 },
    { titulo: 'Matrículas', valor: suma(S.ingMatriculas), formato: e0 },
    { titulo: 'Plan Premium', valor: suma(S.ingPremium), formato: e0 },
    { titulo: 'Entrenadores colaboradores', valor: suma(S.ingColaboradores), formato: e0 },
    { titulo: 'Entrenamiento personal', valor: suma(S.ingPT), formato: e0, ocultarSiCero: true },
    { titulo: 'Funcional (externos)', valor: suma(S.ingFuncional), formato: e0, ocultarSiCero: true },
    { titulo: 'Total ingresos', nivel: 'subtotal', valor: suma(S.ingresos), formato: e0 },
    { titulo: 'Gastos de explotación (sin IVA)', nivel: 'seccion' },
    { titulo: 'Alquiler', valor: suma(S.gAlquiler), formato: e0 },
    { titulo: 'Luz y agua', valor: suma(S.gLuzAgua), formato: e0 },
    { titulo: 'Limpieza', valor: suma(S.gLimpieza), formato: e0 },
    { titulo: 'Seguros', valor: suma(S.gSeguros), formato: e0 },
    { titulo: 'Gestoría', valor: suma(S.gGestoria), formato: e0 },
    { titulo: 'Marketing', valor: suma(S.gMarketing), formato: e0, ocultarSiCero: true },
    { titulo: 'Mantenimiento', valor: suma(S.gMantenimiento), formato: e0, ocultarSiCero: true },
    { titulo: 'Internet y teléfono', valor: suma(S.gInternet), formato: e0 },
    { titulo: 'Licencias de música', valor: suma(S.gMusica), formato: e0, ocultarSiCero: true },
    { titulo: 'Consumibles y varios', valor: suma(S.gConsumibles), formato: e0 },
    { titulo: 'Software', valor: suma(S.gSoftware), formato: e0, ocultarSiCero: true },
    { titulo: 'Comisiones de cobro', valor: suma(S.gComisionesCobro), formato: e0 },
    { titulo: 'Entrenador (salario + SS)', valor: suma(S.gEntrenador), formato: e0, ocultarSiCero: true },
    { titulo: 'Gastos puntuales', valor: suma(S.gExtra), formato: e0, ocultarSiCero: true },
    { titulo: 'Preapertura (marketing y constitución)', valor: suma(S.gPreapertura), formato: e0, ocultarSiCero: true },
    { titulo: 'Total gastos', nivel: 'subtotal', valor: suma(S.gastos), formato: e0 },
    { titulo: 'Resultado', nivel: 'seccion' },
    { titulo: 'EBITDA', nivel: 'subtotal', valor: suma(S.ebitda), formato: e0 },
    { titulo: 'Margen EBITDA', nivel: 'nota', valor: ratio(suma(S.ebitda), suma(S.ingresos)), formato: (v) => pct(v, 0) },
    { titulo: 'Amortizaciones', valor: (ms) => -suma(S.amortizaciones)(ms), formato: e0 },
    { titulo: 'Resultado de explotación (EBIT)', nivel: 'subtotal', valor: suma(S.ebit), formato: e0 },
    { titulo: 'Intereses, aval y comisiones', valor: (ms) => -suma(S.gastosFinancieros)(ms), formato: e0 },
    { titulo: 'Resultado antes de impuestos', nivel: 'subtotal', valor: suma(S.bai), formato: e0 },
    { titulo: 'Impuesto de Sociedades (devengado)', valor: (ms) => -suma(S.isDevengado)(ms), formato: e0, ayuda: 'Cuota del ejercicio repartida entre los meses con beneficio.' },
    { titulo: 'Resultado neto', nivel: 'total', valor: suma(S.resultadoNeto), formato: e0 },
  ];
}

function filasTesoreria(r: Resultado): FilaTabla[] {
  const S = r.s;
  return [
    { titulo: 'Entradas y salidas de caja (con IVA)', nivel: 'seccion' },
    { titulo: 'Fondos propios y préstamos', valor: suma(S.tEntradaFondos), formato: e0, ocultarSiCero: true },
    { titulo: 'Inversión, fianza y comisiones', valor: suma(S.tPagoInversion), formato: e0, ocultarSiCero: true },
    { titulo: 'Cobros de clientes', valor: suma(S.tCobros), formato: e0 },
    { titulo: 'Pagos de gastos', valor: suma(S.tPagosGastos), formato: e0, ayuda: 'Al casero se le paga base + IVA − retención.' },
    { titulo: 'IVA a Hacienda (303)', valor: suma(S.tIva), formato: e0 },
    { titulo: 'Retenciones del alquiler (115)', valor: suma(S.tRetenciones), formato: e0, ocultarSiCero: true },
    { titulo: 'Devolución del IVA de la inversión', valor: suma(S.tDevolucionIva), formato: e0, ocultarSiCero: true },
    { titulo: 'Otras financiaciones recibidas', valor: suma(S.tDisposicionFinanciacion), formato: e0, ocultarSiCero: true },
    { titulo: 'Cuotas de préstamos y aval', valor: suma(S.tServicioDeuda), formato: e0 },
    { titulo: 'Impuesto de Sociedades (pagos)', valor: suma(S.tIS), formato: e0, ocultarSiCero: true },
    { titulo: 'Amortización anticipada', valor: suma(S.tAdelantos), formato: e0, ocultarSiCero: true },
    { titulo: 'Flujo de caja', nivel: 'subtotal', valor: suma(S.tFlujo), formato: e0 },
    { titulo: 'Saldo', nivel: 'seccion' },
    { titulo: 'Caja en banco (fin del periodo)', nivel: 'total', valor: fin(S.caja), formato: e0 },
    { titulo: 'IVA devengado pendiente', nivel: 'nota', valor: (ms) => -(fin(S.ivaPendiente)(ms) ?? 0), formato: e0 },
    { titulo: 'Retenciones pendientes', nivel: 'nota', valor: (ms) => -(fin(S.retencionPendiente)(ms) ?? 0), formato: e0, ocultarSiCero: true },
    { titulo: 'Impuesto de Sociedades pendiente', nivel: 'nota', valor: (ms) => -(fin(S.isPendiente)(ms) ?? 0), formato: e0 },
    { titulo: 'Caja disponible', nivel: 'subtotal', valor: fin(S.cajaDisponible), formato: e0, ayuda: 'Caja en banco menos lo que ya es de Hacienda.' },
    { titulo: 'Deuda', nivel: 'seccion' },
    { titulo: 'Préstamo SGR (saldo)', valor: fin(S.pSaldoFinal), formato: e0 },
    { titulo: 'Otras financiaciones (saldo)', valor: fin(S.oSaldoFinal), formato: e0, ocultarSiCero: true },
    { titulo: 'Deuda total', nivel: 'subtotal', valor: fin(S.deuda), formato: e0 },
  ];
}

function filasIva(r: Resultado): FilaTabla[] {
  const S = r.s;
  return [
    { titulo: 'IVA', nivel: 'seccion' },
    { titulo: 'IVA repercutido (cobrado en cuotas)', valor: suma(S.ivaRepercutido), formato: e0 },
    { titulo: 'IVA soportado (gastos)', valor: (ms) => -suma(S.ivaSoportado)(ms), formato: e0 },
    { titulo: 'IVA de la explotación', nivel: 'subtotal', valor: suma(S.ivaMes), formato: e0 },
    { titulo: 'IVA pagado a Hacienda', valor: suma(S.tIva), formato: e0 },
    { titulo: 'Crédito de IVA de la inversión pendiente', nivel: 'nota', valor: fin(S.creditoIva), formato: e0 },
    { titulo: 'Retenciones (modelo 115)', nivel: 'seccion' },
    { titulo: 'Retención practicada al casero', valor: suma(S.retencionMes), formato: e0 },
    { titulo: 'Retenciones ingresadas', valor: suma(S.tRetenciones), formato: e0 },
  ];
}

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
