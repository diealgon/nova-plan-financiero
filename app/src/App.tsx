import { Box, Card, Typography } from '@mui/material';
import { Marco, PAGINAS, usePagina, type IdPagina } from './ui/Marco';
import { SupuestosReglas } from './ui/paginas/SupuestosReglas';
import { PlanMensual } from './ui/paginas/PlanMensual';
import { Proyeccion } from './ui/paginas/Proyeccion';
import { Indicadores } from './ui/paginas/Indicadores';
import { Simulador } from './ui/paginas/Simulador';

const PROXIMAMENTE: Partial<Record<IdPagina, string>> = {
  indicadores: 'Todos los indicadores agrupados por bloques (actividad, cumplimiento, gastos, rentabilidad, liquidez, endeudamiento y expansión), con los esenciales destacados y sus semáforos.',
  simulador: 'Sliders verticales por mes para las altas (o los socios) y el precio, y un slider global de gastos, con el resultado en vivo.',
  proyeccion: 'Cuenta de resultados, tesorería e IVA mes a mes y por año (natural o de actividad).',
  seguimiento: 'Real frente a Presupuesto y Previsión, con las desviaciones explicadas.',
  tesoreria: 'Mesa de tesorería de hoy y cash flow previsional.',
  deuda: 'Cuadro del préstamo, adelantos y simulador de amortización anticipada.',
};

function Proximamente({ id }: { id: IdPagina }) {
  const p = PAGINAS.find((x) => x.id === id)!;
  return (
    <Box sx={{ maxWidth: 760, mx: 'auto' }}>
      <Typography variant="overline">Llega en la {p.version}</Typography>
      <Typography variant="h1" sx={{ mb: 2 }}>{p.titulo}</Typography>
      <Card sx={{ p: 3 }}>
        <Typography sx={{ color: 'text.secondary' }}>{PROXIMAMENTE[id]}</Typography>
      </Card>
    </Box>
  );
}

export default function App() {
  const [pagina, ir] = usePagina();
  return (
    <Marco activa={pagina} ir={ir}>
      {pagina === 'supuestos' && <SupuestosReglas />}
      {pagina === 'plan-mensual' && <PlanMensual />}
      {pagina === 'proyeccion' && <Proyeccion />}
      {pagina === 'indicadores' && <Indicadores />}
      {pagina === 'simulador' && <Simulador />}
      {!['supuestos', 'plan-mensual', 'proyeccion', 'indicadores', 'simulador'].includes(pagina) && <Proximamente id={pagina} />}
    </Marco>
  );
}
