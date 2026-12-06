/** Valores por defecto acordados (PREGUNTAS.md) y construcción de un proyecto desde el Excel. */
import type { SupuestosLegacy } from '../legacy/supuestos';
import { REGLAS_ACORDADAS, type PlanMensual, type Proyecto, type Reglas, type SupuestosNuevos } from './tipos';

export const SUPUESTOS_NUEVOS_DEFECTO: SupuestosNuevos = {
  aperturaAnio: 2027,
  aperturaMes: 3,
  horizonteMeses: 120,

  capacidadMaximaManual: null,
  confortPunta: 0.75,
  inicioFrenoAltas: 0.9,
  churnExtraPor10Exceso: 0.01,

  migracionUmbralSocios: 150,
  migracionMesFijo: null,
  migracionRitmo: 0.1,
  bajasVeteranos: 0.02,
  //                    ene  feb  mar  abr  may  jun  jul  ago  sep  oct  nov  dic
  estacionalidadAltas: [1.6, 1.1, 1.0, 1.1, 1.2, 0.9, 0.5, 0.4, 1.6, 1.2, 0.8, 0.6],
  estacionalidadBajas: [0.8, 0.9, 0.9, 0.9, 0.9, 1.2, 1.5, 1.6, 1.0, 0.8, 0.8, 0.7],

  ipcPrecios: 0.02,
  escalonMinimoSubida: 1,
  mesRevisionPrecios: 3,
  congelarPrecios: false,

  moduloEntrenador: false,
  pctPremiumHaceFuncional: 0.5,

  ipcGastos: 0.025,
  alquilerTramo1HastaMes: 36,
  alquilerBaseSinIva: true,
  retencionAlquiler: 0.19,

  isTipoReducido: 0.15,
  isTipoGeneral: 0.25,
  isMesPago: 7,
  isDiaPago: 25,
  pagoFraccionadoPct: 0.18,
  pagoFraccionadoMeses: [4, 10, 12],

  otrasFinanciaciones: [],
  techoDeuda: 95000,
  covenantDscr: 1.2,

  expansion: {
    deudaMaxima: 0,
    prestamoNecesario: 95000,
    dscrMinimo: 1.5,
    deudaNetaEbitdaMax: 3,
    fondosPropiosNecesarios: 13000,
    mesesColchon: 3,
    mesesPositivos: 12,
    toleranciaSocios: 0.05,
  },
};

/**
 * Plan mensual a partir de las altas del Excel (36 meses). Del mes 37 en adelante
 * se repiten las altas del último año (regla C1a), mes a mes.
 */
export function planDesdeAltas(altas36: number[], horizonte: number): PlanMensual {
  const altas = [0, ...altas36];
  for (let m = altas.length; m <= horizonte; m++) altas[m] = altas[m - 12];
  return { altas: altas.slice(0, horizonte + 1) };
}

export function proyectoDesdeExcel(
  legacy: SupuestosLegacy,
  altas36: number[],
  reglas: Reglas = REGLAS_ACORDADAS,
): Proyecto {
  const supuestos = { ...legacy, ...structuredClone(SUPUESTOS_NUEVOS_DEFECTO) };
  // En el Excel, "mes 99" significa "sin entrenador": con 120 meses hace falta un interruptor explícito.
  supuestos.moduloEntrenador = legacy.mesContratacionEntrenador < 99;
  return { supuestos, reglas: { ...reglas }, plan: planDesdeAltas(altas36, supuestos.horizonteMeses) };
}

/** Variantes ya creadas (respuesta de Víctor, C2). */
export const VARIANTES_PREDEFINIDAS: { nombre: string; cambios: Partial<SupuestosLegacy> }[] = [
  { nombre: 'Pesimista (altas −30 %)', cambios: { factorAltas: 0.7 } },
  { nombre: 'Estrés Euríbor 5,5 %', cambios: { tipoInteres: 0.055, comisionAvalSgr: 0.02 } },
];
