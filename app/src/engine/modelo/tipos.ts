/**
 * Tipos del motor ampliado (fase 2).
 *
 * - `Supuestos`: valores únicos (los del Excel + los nuevos acordados). Todos editables.
 * - `Reglas`: interruptores de las reglas nuevas. Con todas apagadas y 36 meses,
 *   el motor reproduce el Excel original (ver reglas-excel.test.ts).
 * - `PlanMensual`: datos mes a mes (altas, ajustes, campañas, adelantos).
 *
 * Convención de importes: igual que el Excel. Cuotas y gastos con IVA incluido
 * salvo que el nombre diga "base" o "sinIva".
 */
import type { SupuestosLegacy } from '../legacy/supuestos';

export interface OtraFinanciacion {
  id: string;
  nombre: string;
  activa: boolean;
  importe: number;
  tipoAnual: number;
  plazoMeses: number; // incluida la carencia
  carenciaMeses: number; // solo intereses
  mesInicio: number; // 0 = preapertura (entra con la inversión)
}

export interface SupuestosNuevos {
  // Calendario
  aperturaAnio: number;
  aperturaMes: number; // 1–12
  horizonteMeses: number; // 120

  // Capacidad y ocupación
  capacidadMaximaManual: number | null; // si se informa, sustituye a la calculada
  confortPunta: number; // 0,75
  inicioFrenoAltas: number; // fracción del confort a partir de la cual se frenan las altas (0,9)
  churnExtraPor10Exceso: number; // +0,01 de bajas/mes por cada 10 % por encima del confort

  // Socios
  migracionUmbralSocios: number; // 150
  migracionMesFijo: number | null; // alternativa: mes de actividad fijo
  migracionRitmo: number; // 0,10 de los fundadores restantes al mes
  bajasVeteranos: number; // 0,02
  estacionalidadAltas: number[]; // 12 factores (ene..dic), media 1
  estacionalidadBajas: number[]; // 12 factores (ene..dic), media 1

  // Precios
  ipcPrecios: number; // anual
  escalonMinimoSubida: number; // 1 €
  mesRevisionPrecios: number; // 3 = marzo
  congelarPrecios: boolean;

  // Ingresos complementarios
  moduloEntrenador: boolean; // interruptor del módulo entrenador/funcional/PT (con mesContratacionEntrenador)
  pctPremiumHaceFuncional: number; // % de socios Premium que usan el funcional

  // Gastos
  ipcGastos: number; // anual, se aplica cada enero
  alquilerTramo1HastaMes: number; // 36 (último mes con el tramo 1)
  alquilerBaseSinIva: boolean; // true: 650/750 son base y se suma IVA (respuesta de Víctor)
  retencionAlquiler: number; // 0,19 (modelo 115)

  // Fiscalidad
  isTipoReducido: number; // 0,15
  isTipoGeneral: number; // 0,25
  isMesPago: number; // 7 = julio (del año siguiente)
  isDiaPago: number; // 25
  pagoFraccionadoPct: number; // 0,18 de la cuota del último ejercicio (modelo 202)
  pagoFraccionadoMeses: number[]; // [4, 10, 12]

  // Deuda
  otrasFinanciaciones: OtraFinanciacion[];
  techoDeuda: number; // 95.000
  covenantDscr: number; // 1,2

  // Expansión (meta)
  expansion: {
    deudaMaxima: number; // 0 = libre de deuda
    prestamoNecesario: number; // para comparar con la capacidad de endeudamiento
    dscrMinimo: number; // 1,5
    deudaNetaEbitdaMax: number; // 3
    fondosPropiosNecesarios: number; // aportación al 2.º
    mesesColchon: number; // 3
    mesesPositivos: number; // 12
    toleranciaSocios: number; // 0,05
  };
}

export type Supuestos = SupuestosLegacy & SupuestosNuevos;

/** Interruptores de las reglas acordadas. false = comportamiento del Excel original. */
export interface Reglas {
  estacionalidad: boolean;
  confort: boolean;
  migracionFundadores: boolean;
  matriculaPorNumeroAlta: boolean;
  preciosIpc: boolean;
  gastosIpc: boolean;
  alquilerConIvaYRetencion: boolean;
  ivaTrimestral: boolean;
  isCorregido: boolean; // tipo reducido 2 ejercicios + general; ejercicio natural; pago 25/7
  pagosFraccionados: boolean;
  preaperturaAGasto: boolean;
  funcionalSoloExternos: boolean;
  personasEnteras: boolean; // altas, bajas, migraciones y socios en personas enteras
}

export const REGLAS_EXCEL: Reglas = {
  estacionalidad: false, confort: false, migracionFundadores: false, matriculaPorNumeroAlta: false,
  preciosIpc: false, gastosIpc: false, alquilerConIvaYRetencion: false, ivaTrimestral: false,
  isCorregido: false, pagosFraccionados: false, preaperturaAGasto: false, funcionalSoloExternos: false, personasEnteras: false,
};

export const REGLAS_ACORDADAS: Reglas = {
  estacionalidad: true, confort: true, migracionFundadores: true, matriculaPorNumeroAlta: true,
  preciosIpc: true, gastosIpc: true, alquilerConIvaYRetencion: true, ivaTrimestral: true,
  isCorregido: true, pagosFraccionados: true, preaperturaAGasto: true, funcionalSoloExternos: true, personasEnteras: true,
};

/** Datos mes a mes. Índice = mes de actividad (0 = preapertura). Huecos = sin ajuste. */
export interface PlanMensual {
  altas: number[]; // altas brutas previstas (antes de factor, estacionalidad y confort)
  altasFijas?: (number | null)[]; // simulador (modo altas): altas del mes fijadas a mano, sin factor ni estacionalidad
  sociosObjetivo?: (number | null)[]; // modo "socios" del simulador: fija el total del mes
  precioEstandar?: (number | null)[]; // cuota estándar (IVA incl.) fijada a mano ese mes
  sinMatricula?: boolean[]; // campañas
  gastoExtraBase?: number[]; // gasto puntual (base, lleva IVA)
  adelantoExtra?: number[]; // amortización anticipada adicional
  factorGastos?: number; // slider global de gastos (1 = previsto)
}

export interface Proyecto {
  supuestos: Supuestos;
  reglas: Reglas;
  plan: PlanMensual;
}
