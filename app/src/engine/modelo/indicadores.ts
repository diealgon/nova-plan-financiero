/**
 * Indicadores (PREGUNTAS.md §7), agrupaciones anuales y semáforos.
 * Todo se calcula a partir del Resultado del motor; nada depende de la interfaz.
 */
import { calcular, type NombreSerie, type Resultado } from './motor';
import type { Proyecto, Supuestos } from './tipos';

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const div = (a: number, b: number): number | null => (b === 0 || !Number.isFinite(b) ? null : a / b);

/** Suma móvil de los últimos n meses (incluido m). */
function movil(serie: number[], n = 12): number[] {
  return serie.map((_, m) => (m === 0 ? 0 : sum(serie.slice(Math.max(1, m - n + 1), m + 1))));
}

export interface ChecklistExpansion {
  libreDeuda: boolean;
  cashFlowPositivo: boolean;
  beneficio: boolean;
  estableSocios: boolean;
  estableIngresos: boolean;
  capacidadEndeudamiento: boolean;
  dscr: boolean;
  deudaNetaEbitda: boolean;
  colchon: boolean;
  mesesPositivos: boolean;
}

export interface Indicadores {
  // Actividad
  churn: number[];
  vidaMediaMeses: (number | null)[];
  arpu: (number | null)[]; // ingreso medio por socio y mes, sin IVA
  ltv: (number | null)[];
  // Gastos
  gastoPorSocio: (number | null)[];
  gastosSobreIngresos: (number | null)[];
  // Rentabilidad
  margenEbitda: (number | null)[];
  resultadoAcumulado: number[];
  equilibrioContable: (number | null)[]; // socios necesarios para resultado ≥ 0
  equilibrioCaja: (number | null)[]; // socios necesarios para cubrir gastos + cuota
  margenSeguridad: (number | null)[]; // socios − equilibrio contable
  roi12: (number | null)[];
  roe12: (number | null)[];
  paybackPct: number[];
  // Liquidez
  runwayMeses: (number | null)[];
  flujoOperativo12: number[];
  // Endeudamiento
  ebitda12: number[];
  dscr12: (number | null)[];
  deudaNeta: number[];
  deudaNetaEbitda: (number | null)[];
  apalancamiento: (number | null)[];
  coberturaIntereses: (number | null)[];
  pctDevuelto: number[];
  capacidadEndeudamiento: number[];
  // Fechas clave (mes de actividad; null = no se alcanza en el horizonte)
  mesPrimerResultadoPositivo: number | null;
  mesAcumuladoPositivo: number | null;
  mesPayback: number | null;
  mesDeudaCero: number | null;
  mesDeudaCeroSinAdelantos: number | null;
  mesExpansion: number | null;
  checklistExpansion: ChecklistExpansion[]; // por mes
}

const primero = (H: number, cond: (m: number) => boolean): number | null => {
  for (let m = 1; m <= H; m++) if (cond(m)) return m;
  return null;
};

export function calcularIndicadores(r: Resultado, s: Supuestos, sinAdelantos?: Resultado): Indicadores {
  const S = r.s;
  const H = r.horizonte;
  const idx = Array.from({ length: H + 1 }, (_, m) => m);

  const churn = idx.map((m) => (m === 0 ? 0 : div(S.bajas[m], S.socios[m - 1]) ?? 0));
  const churn12 = movil(churn).map((v, m) => (m === 0 ? 0 : v / Math.min(12, m)));
  const ingSocios = idx.map((m) => S.ingFundadores[m] + S.ingVeteranos[m] + S.ingEstandar[m] + S.ingMatriculas[m] + S.ingPremium[m]);
  const ingOtros = idx.map((m) => S.ingColaboradores[m] + S.ingPT[m] + S.ingFuncional[m]);
  const arpu = idx.map((m) => (m === 0 ? null : div(ingSocios[m], S.socios[m])));
  const vidaMediaMeses = churn12.map((c, m) => (m === 0 || c <= 0 ? null : 1 / c));
  const ltv = idx.map((m) => (arpu[m] != null && vidaMediaMeses[m] != null ? arpu[m]! * vidaMediaMeses[m]! : null));

  const resultadoAcumulado: number[] = [];
  idx.forEach((m) => (resultadoAcumulado[m] = (m === 0 ? 0 : resultadoAcumulado[m - 1]) + (m === 0 ? 0 : S.bai[m])));

  const equilibrioContable = idx.map((m) =>
    m === 0 || !arpu[m] ? null : (S.gastos[m] + S.amortizaciones[m] + S.gastosFinancieros[m] - ingOtros[m]) / arpu[m]!);
  const equilibrioCaja = idx.map((m) =>
    m === 0 || !arpu[m] ? null : (S.gastos[m] + S.servicioDeuda[m] - ingOtros[m]) / arpu[m]!);

  const ebitda12 = movil(S.ebitda);
  const ingresos12 = movil(S.ingresos);
  const servicio12 = movil(S.servicioDeuda);
  const isPagado12 = movil(S.tIS.map((v) => -v));
  const intereses12 = movil(idx.map((m) => S.pIntereses[m] + S.oIntereses[m]));
  const neto12 = movil(idx.map((m) => S.bai[m] - S.isDevengado[m]));
  const flujoOperativo = idx.map((m) => (m === 0 ? 0 : S.tFlujo[m] - S.tAdelantos[m] - S.tDisposicionFinanciacion[m]));
  const flujoOperativo12 = movil(flujoOperativo);
  const caja = S.caja;

  const generado: number[] = [];
  idx.forEach((m) => {
    const g = m === 0 ? 0 : S.tCobros[m] + S.tPagosGastos[m] + S.tIva[m] + S.tRetenciones[m] + S.tIS[m] + S.tDevolucionIva[m];
    generado[m] = (m === 0 ? 0 : generado[m - 1]) + g;
  });
  const paybackPct = generado.map((g) => g / r.inversion.totalConIva);

  const deudaInicial = s.prestamo + sum(s.otrasFinanciaciones.filter((o) => o.activa).map((o) => o.importe));
  const deudaNeta = idx.map((m) => S.deuda[m] - caja[m]);
  const patrimonio = idx.map((m) => s.fondosPropios + sum(idx.slice(1, m + 1).map((i) => S.bai[i] - S.isDevengado[i])));
  const salidasMes = idx.map((m) => -(S.tPagosGastos[m] + S.tServicioDeuda[m]));

  const dscr12 = idx.map((m) => (m === 0 ? null : div(ebitda12[m] - isPagado12[m], servicio12[m])));
  const deudaNetaEbitda = idx.map((m) => (ebitda12[m] > 0 ? deudaNeta[m] / ebitda12[m] : null));

  const E = s.expansion;
  const mediaSociosPrevia = (m: number) => {
    const prev = idx.slice(Math.max(1, m - 23), Math.max(1, m - 11)).map((i) => S.socios[i]);
    return prev.length ? sum(prev) / prev.length : Infinity;
  };
  const checklistExpansion: ChecklistExpansion[] = idx.map((m) => {
    const ultimos = idx.slice(Math.max(1, m - 11), m + 1);
    const completos = m >= 24;
    const socios12 = ultimos.map((i) => S.socios[i]);
    const mediaSocios = sum(socios12) / Math.max(1, socios12.length);
    return {
      libreDeuda: S.deuda[m] <= E.deudaMaxima + 0.01,
      cashFlowPositivo: m >= 12 && flujoOperativo12[m] > 0,
      beneficio: m >= 12 && neto12[m] > 0,
      // Comparar medias de 12 meses neutraliza la estacionalidad (el bache de verano no cuenta como caída)
      estableSocios: completos && mediaSocios >= mediaSociosPrevia(m) * (1 - E.toleranciaSocios),
      estableIngresos: completos && ingresos12[m] >= ingresos12[m - 12],
      capacidadEndeudamiento: s.techoDeuda - S.deuda[m] >= E.prestamoNecesario,
      dscr: servicio12[m] === 0 || (dscr12[m] ?? 0) >= E.dscrMinimo,
      deudaNetaEbitda: deudaNeta[m] <= 0 || (deudaNetaEbitda[m] != null && deudaNetaEbitda[m]! <= E.deudaNetaEbitdaMax),
      colchon: S.cajaDisponible[m] - E.fondosPropiosNecesarios >= E.mesesColchon * salidasMes[m],
      mesesPositivos: m >= E.mesesPositivos && ultimos.slice(-E.mesesPositivos).every((i) => S.bai[i] > 0),
    };
  });

  const mesAcumuladoPositivo = (() => {
    let estuvoNegativo = false;
    for (let m = 1; m <= H; m++) {
      if (resultadoAcumulado[m] < 0) estuvoNegativo = true;
      else if (estuvoNegativo || m === 1) return m;
    }
    return null;
  })();

  return {
    churn,
    vidaMediaMeses,
    arpu,
    ltv,
    gastoPorSocio: idx.map((m) => (m === 0 ? null : div(S.gastos[m], S.socios[m]))),
    gastosSobreIngresos: idx.map((m) => (m === 0 ? null : div(S.gastos[m], S.ingresos[m]))),
    margenEbitda: idx.map((m) => (m === 0 ? null : div(S.ebitda[m], S.ingresos[m]))),
    resultadoAcumulado,
    equilibrioContable,
    equilibrioCaja,
    margenSeguridad: idx.map((m) => (equilibrioContable[m] == null ? null : S.socios[m] - equilibrioContable[m]!)),
    roi12: idx.map((m) => (m < 12 ? null : div(ebitda12[m], r.inversion.base))),
    roe12: idx.map((m) => (m < 12 ? null : div(neto12[m], s.fondosPropios))),
    paybackPct,
    runwayMeses: idx.map((m) => (salidasMes[m] > 0 ? Math.max(0, S.cajaDisponible[m]) / salidasMes[m] : null)),
    flujoOperativo12,
    ebitda12,
    dscr12,
    deudaNeta,
    deudaNetaEbitda,
    apalancamiento: idx.map((m) => div(S.deuda[m], patrimonio[m])),
    coberturaIntereses: idx.map((m) => (m < 1 ? null : div(ebitda12[m], intereses12[m]))),
    pctDevuelto: idx.map((m) => (deudaInicial === 0 ? 1 : 1 - S.deuda[m] / deudaInicial)),
    capacidadEndeudamiento: idx.map((m) => s.techoDeuda - S.deuda[m]),
    mesPrimerResultadoPositivo: primero(H, (m) => S.bai[m] > 0),
    mesAcumuladoPositivo,
    mesPayback: primero(H, (m) => paybackPct[m] >= 1),
    mesDeudaCero: primero(H, (m) => S.deuda[m] <= 0.01),
    mesDeudaCeroSinAdelantos: sinAdelantos ? primero(H, (m) => sinAdelantos.s.deuda[m] <= 0.01) : null,
    mesExpansion: primero(H, (m) => Object.values(checklistExpansion[m]).every(Boolean)),
    checklistExpansion,
  };
}

/** Desviación de ingresos frente a una referencia (Presupuesto), descompuesta en volumen y precio. */
export function cumplimiento(r: Resultado, ref: Resultado, ind: Indicadores, indRef: Indicadores, m: number) {
  const socios = r.s.socios[m];
  const sociosRef = ref.s.socios[m];
  const arpu = ind.arpu[m] ?? 0;
  const arpuRef = indRef.arpu[m] ?? 0;
  return {
    sociosPct: div(socios, sociosRef),
    arpuPct: div(arpu, arpuRef),
    ingresosDesviacion: r.s.ingresos[m] - ref.s.ingresos[m],
    efectoVolumen: (socios - sociosRef) * arpuRef,
    efectoPrecio: (arpu - arpuRef) * socios,
  };
}

/** Cálculo completo: escenario + variante sin adelantos (para la fecha de deuda cero "solo banco"). */
export function calcularTodo(p: Proyecto) {
  const r = calcular(p);
  const sinAd = calcular({
    ...p,
    supuestos: { ...p.supuestos, adelantoImporte: 0, pctDevolucionAAmortizar: 0 },
    plan: { ...p.plan, adelantoExtra: undefined },
  });
  return { r, ind: calcularIndicadores(r, p.supuestos, sinAd), sinAdelantos: sinAd };
}

// ---------------- Agrupación anual

export type ModoAnual = 'natural' | 'actividad';
export type Agregado = 'suma' | 'fin' | 'min' | 'max' | 'media';

export function anos(r: Resultado, modo: ModoAnual): { etiqueta: string; meses: number[] }[] {
  const grupos = new Map<string, number[]>();
  for (let m = 1; m <= r.horizonte; m++) {
    const clave = modo === 'natural' ? String(r.fechas[m].anio) : `Año ${Math.ceil(m / 12)}`;
    if (!grupos.has(clave)) grupos.set(clave, []);
    grupos.get(clave)!.push(m);
  }
  return [...grupos.entries()].map(([etiqueta, meses]) => ({ etiqueta, meses }));
}

export function agregar(serie: (number | null)[], meses: number[], como: Agregado): number | null {
  const vals = meses.map((m) => serie[m]).filter((v): v is number => v != null);
  if (vals.length === 0) return null;
  switch (como) {
    case 'suma': return sum(vals);
    case 'fin': return serie[meses[meses.length - 1]] ?? null;
    case 'min': return Math.min(...vals);
    case 'max': return Math.max(...vals);
    case 'media': return sum(vals) / vals.length;
  }
}

export function anual(r: Resultado, serie: NombreSerie, modo: ModoAnual, como: Agregado) {
  return anos(r, modo).map((a) => ({ etiqueta: a.etiqueta, valor: agregar(r.s[serie], a.meses, como) }));
}

// ---------------- Semáforos (umbrales acordados, editables)

export type Color = 'verde' | 'ambar' | 'rojo';
export interface Umbral {
  verde: (v: number) => boolean;
  ambar: (v: number) => boolean;
}

export interface UmbralesSemaforo {
  dscr: [number, number]; // verde ≥ a, ámbar ≥ b
  deudaNetaEbitda: [number, number]; // verde ≤ a, ámbar ≤ b
  runway: [number, number]; // verde ≥ a, ámbar ≥ b
  ocupacionPunta: [number, number, number]; // verde entre a y b, ámbar ≤ c, rojo > c o < bajo
  ocupacionPuntaBaja: number;
  cumplimiento: [number, number]; // verde ≥ a, ámbar ≥ b
  margenEbitda: [number, number]; // verde ≥ a, ámbar ≥ b
  gastoVsPresupuesto: [number, number]; // verde ≤ a, ámbar ≤ b
}

export const UMBRALES_DEFECTO: UmbralesSemaforo = {
  dscr: [1.5, 1.2],
  deudaNetaEbitda: [3, 4],
  runway: [6, 3],
  ocupacionPunta: [0.6, 0.75, 0.85],
  ocupacionPuntaBaja: 0.3,
  cumplimiento: [1, 0.9],
  margenEbitda: [0.3, 0.15],
  gastoVsPresupuesto: [1, 1.1],
};

export function semaforo(clave: keyof Omit<UmbralesSemaforo, 'ocupacionPuntaBaja'>, v: number | null, u = UMBRALES_DEFECTO): Color | null {
  if (v == null || Number.isNaN(v)) return null;
  const mayor = (a: number, b: number): Color => (v >= a ? 'verde' : v >= b ? 'ambar' : 'rojo');
  const menor = (a: number, b: number): Color => (v <= a ? 'verde' : v <= b ? 'ambar' : 'rojo');
  switch (clave) {
    case 'dscr': return mayor(...u.dscr);
    case 'runway': return mayor(...u.runway);
    case 'cumplimiento': return mayor(...u.cumplimiento);
    case 'margenEbitda': return mayor(...u.margenEbitda);
    case 'deudaNetaEbitda': return menor(...u.deudaNetaEbitda);
    case 'gastoVsPresupuesto': return menor(...u.gastoVsPresupuesto);
    case 'ocupacionPunta': {
      const [a, b, c] = u.ocupacionPunta;
      if (v < u.ocupacionPuntaBaja || v > c) return 'rojo';
      if (v >= a && v <= b) return 'verde';
      return 'ambar';
    }
  }
}
