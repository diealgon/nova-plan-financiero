/**
 * Supuestos del Excel original (hoja "Supuestos", columna C).
 * Cada campo indica la fila de la que procede, para importar/exportar y auditar.
 * Este módulo describe el modelo TAL CUAL está en el Excel (modo "Excel original").
 */

export interface SupuestosLegacy {
  // General
  iva: number; // C6
  impSociedades: number; // C7
  ivaInversionCompensar: number; // C8 (1 = compensar en 303, 0 = pedir devolución)
  mesCobroDevolucionIva: number; // C9
  pctDevolucionAAmortizar: number; // C10
  // Capacidad
  aforoFranja: number; // C13
  franjasLaborable: number; // C14
  franjasFinde: number; // C15
  franjasPuntaLaborable: number; // C16
  visitasSocioSemana: number; // C17
  pctVisitasPunta: number; // C18
  // Socios y cuotas
  plazasFundador: number; // C21
  cuotaFundador: number; // C22
  mesesPrecioFundador: number; // C23
  cuotaEstandar: number; // C24
  matricula: number; // C25
  umbralMatricula: number; // C26
  descuentoBonos: number; // C27
  bajasFundadores: number; // C28
  bajasEstandar: number; // C29
  factorAltas: number; // C30
  // Servicios complementarios / entrenador
  mesLanzamientoServicios: number; // C33
  pctPremium: number; // C34
  precioPremium: number; // C35
  entrenadoresColaboradores: number; // C36
  cuotaEntrenadorColaborador: number; // C37
  mesContratacionEntrenador: number; // C38
  salarioEntrenador: number; // C39
  seguridadSocial: number; // C40
  horasEntrenador: number; // C41
  clasesFuncionalDia: number; // C42
  diasFuncional: number; // C43
  plazasClaseFuncional: number; // C44
  clasesUsuarioSemana: number; // C45
  ocupacionFuncional: number; // C46
  ocupacionPT: number; // C48
  precioSesionPT: number; // C49
  cuotaFuncional: number; // C52
  // Gastos (IVA incluido salvo indicación)
  mesesAlquilerGratis: number; // C55
  alquilerTramo1: number; // C56
  alquilerTramo2: number; // C57
  luzAgua: number; // C58
  limpieza: number; // C59
  seguros: number; // C60 (sin IVA)
  gestoria: number; // C61
  marketing: number; // C62
  mantenimiento: number; // C63
  internet: number; // C64
  licenciasMusica: number; // C65
  consumibles: number; // C66
  software: number; // C67
  comisionCobroPct: number; // C68
  comisionCobroFija: number; // C69
  comisionesCobroMes: number; // C70
  // Inversión (IVA incluido)
  invObra: number; // C73
  invMaquinaria: number; // C74
  invClimatizacion: number; // C75
  invDomotica: number; // C76
  invProyecto: number; // C77
  invMobiliario: number; // C78
  invMarketingPreapertura: number; // C79
  invConstitucion: number; // C80
  fianza: number; // C81
  colchonTesoreria: number; // C82
  // Amortización (años)
  amortObra: number; // C85
  amortMaquinaria: number; // C86
  amortResto: number; // C87
  // Financiación
  fondosPropios: number; // C90
  prestamo: number; // C91
  tipoInteres: number; // C92
  plazoMeses: number; // C93
  carenciaMeses: number; // C94
  comisionApertura: number; // C95
  comisionEstudioSgr: number; // C96
  comisionAvalSgr: number; // C97
  participacionesSgr: number; // C98
  financiacionProveedor: number; // C99
  tipoProveedor: number; // C100
  cuotaProveedor: number; // C101
  // Amortización anticipada
  adelantoImporte: number; // C104
  adelantoPrimerMes: number; // C105
  cajaMinima: number; // C106
}

/** Fila de la hoja Supuestos de la que sale cada campo. */
export const FILA_SUPUESTO: Record<keyof SupuestosLegacy, number> = {
  iva: 6, impSociedades: 7, ivaInversionCompensar: 8, mesCobroDevolucionIva: 9, pctDevolucionAAmortizar: 10,
  aforoFranja: 13, franjasLaborable: 14, franjasFinde: 15, franjasPuntaLaborable: 16, visitasSocioSemana: 17,
  pctVisitasPunta: 18,
  plazasFundador: 21, cuotaFundador: 22, mesesPrecioFundador: 23, cuotaEstandar: 24, matricula: 25,
  umbralMatricula: 26, descuentoBonos: 27, bajasFundadores: 28, bajasEstandar: 29, factorAltas: 30,
  mesLanzamientoServicios: 33, pctPremium: 34, precioPremium: 35, entrenadoresColaboradores: 36,
  cuotaEntrenadorColaborador: 37, mesContratacionEntrenador: 38, salarioEntrenador: 39, seguridadSocial: 40,
  horasEntrenador: 41, clasesFuncionalDia: 42, diasFuncional: 43, plazasClaseFuncional: 44,
  clasesUsuarioSemana: 45, ocupacionFuncional: 46, ocupacionPT: 48, precioSesionPT: 49, cuotaFuncional: 52,
  mesesAlquilerGratis: 55, alquilerTramo1: 56, alquilerTramo2: 57, luzAgua: 58, limpieza: 59, seguros: 60,
  gestoria: 61, marketing: 62, mantenimiento: 63, internet: 64, licenciasMusica: 65, consumibles: 66,
  software: 67, comisionCobroPct: 68, comisionCobroFija: 69, comisionesCobroMes: 70,
  invObra: 73, invMaquinaria: 74, invClimatizacion: 75, invDomotica: 76, invProyecto: 77, invMobiliario: 78,
  invMarketingPreapertura: 79, invConstitucion: 80, fianza: 81, colchonTesoreria: 82,
  amortObra: 85, amortMaquinaria: 86, amortResto: 87,
  fondosPropios: 90, prestamo: 91, tipoInteres: 92, plazoMeses: 93, carenciaMeses: 94, comisionApertura: 95,
  comisionEstudioSgr: 96, comisionAvalSgr: 97, participacionesSgr: 98, financiacionProveedor: 99,
  tipoProveedor: 100, cuotaProveedor: 101,
  adelantoImporte: 104, adelantoPrimerMes: 105, cajaMinima: 106,
};

/** Construye los supuestos a partir de un mapa {fila: valor} de la hoja Supuestos. */
export function supuestosDesdeFilas(filas: Record<string, number>): SupuestosLegacy {
  const out = {} as SupuestosLegacy;
  for (const [campo, fila] of Object.entries(FILA_SUPUESTO) as [keyof SupuestosLegacy, number][]) {
    const v = filas[String(fila)];
    if (typeof v !== 'number') throw new Error(`Falta el supuesto ${campo} (Supuestos!C${fila})`);
    out[campo] = v;
  }
  return out;
}
