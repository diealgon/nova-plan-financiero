/**
 * Motor en modo "Excel original": reproduce fórmula a fórmula el fichero
 * Modelo-financiero_escenario-base.xlsx (36 meses + mes 0).
 *
 * Sirve de referencia: el motor ampliado (fase 2) debe poder volver a estos
 * números con las reglas nuevas desactivadas. Los nombres de las series
 * indican la fila de la hoja Mensual de la que proceden.
 */
import type { SupuestosLegacy } from './supuestos';

export const MESES_LEGACY = 36;

/** Excel PMT(tasa, nper, va) con vf = 0 y tipo = 0. */
export function pmt(tasa: number, nper: number, va: number): number {
  if (tasa === 0) return -va / nper;
  const f = Math.pow(1 + tasa, nper);
  return (-va * tasa * f) / (f - 1);
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export interface InversionLegacy {
  conceptos: { nombre: string; total: number; base: number; iva: number }[];
  totalInversion: number; // C12
  baseInversion: number; // D12
  ivaInversion: number; // E12 = C24
  fianza: number; // C13
  colchon: number; // C14
  comisionesApertura: number; // C15
  participacionesSgr: number; // C16
  totalUsos: number; // C17
  fondosPropios: number; // C19
  prestamo: number; // C20
  financiacionProveedor: number; // C21
  totalFuentes: number; // C22
  superavit: number; // C23
  pctFondosPropios: number; // C25
}

/** Serie mensual: índice 0 = mes 0 (preapertura), 1..36 = meses de actividad. */
export type Serie = number[];

export interface MensualLegacy {
  mes: Serie; // 3
  altasBrutas: Serie; // 7
  altasAcumuladas: Serie; // 8
  altasFundadores: Serie; // 9
  altasEstandar: Serie; // 10
  fundadoresActivos: Serie; // 11
  estandarActivos: Serie; // 12
  sociosActivos: Serie; // 13
  capacidadMaxima: Serie; // 14
  ocupacion: Serie; // 15
  ingCuotasFundadores: Serie; // 18
  ingCuotasEstandar: Serie; // 19
  ingMatriculas: Serie; // 20
  ingPremium: Serie; // 21
  ingEntrenadoresColab: Serie; // 22
  ingPT: Serie; // 23
  ingFuncional: Serie; // 24
  ingresos: Serie; // 25
  gAlquiler: Serie; // 28
  gLuzAgua: Serie; // 29
  gLimpieza: Serie; // 30
  gSeguros: Serie; // 31
  gGestoria: Serie; // 32
  gMarketing: Serie; // 33
  gMantenimiento: Serie; // 34
  gInternet: Serie; // 35
  gMusica: Serie; // 36
  gConsumibles: Serie; // 37
  gSoftware: Serie; // 38
  gComisionesCobro: Serie; // 39
  gEntrenador: Serie; // 40
  gastos: Serie; // 41
  ebitda: Serie; // 43
  amortizaciones: Serie; // 44
  ebit: Serie; // 45
  gastosFinancieros: Serie; // 46
  bai: Serie; // 47
  pSaldoInicial: Serie; // 50
  pIntereses: Serie; // 51
  pComisionAval: Serie; // 52
  pCuota: Serie; // 53
  pAmortizacion: Serie; // 54
  pSaldoFinal: Serie; // 55
  fSaldoInicial: Serie; // 58
  fIntereses: Serie; // 59
  fCuota: Serie; // 60
  fAmortizacion: Serie; // 61
  fSaldoFinal: Serie; // 62
  totalCuotas: Serie; // 64
  adelantoProgramado: Serie; // 67
  adelantoRealizado: Serie; // 68
  adelantoProveedor: Serie; // 69
  adelantoPrestamo: Serie; // 70
  salidaMensual: Serie; // 71
  tEntradaFondos: Serie; // 74
  tPagoInversion: Serie; // 75
  tCobros: Serie; // 76
  tPagosGastos: Serie; // 77
  tIvaNeto: Serie; // 78
  tDevolucionIva: Serie; // 79
  tCuotaPrestamo: Serie; // 80
  tPagoIS: Serie; // 81
  tCajaAntesAdelanto: Serie; // 82
  tAmortAnticipada: Serie; // 83
  tFlujo: Serie; // 84
  tSaldoCaja: Serie; // 85
  ivaExplotacion: Serie; // 87
  creditoIvaPendiente: Serie; // 88
}

export interface AnualLegacy {
  /** Cada array tiene 3 posiciones: años 1, 2 y 3. */
  sociosFinAno: number[]; // 4
  ingresos: number[]; // 5
  cuotas: number[]; // 6
  complementarios: number[]; // 7
  gastos: number[]; // 8
  ebitda: number[]; // 9
  amortizaciones: number[]; // 10
  gastosFinancieros: number[]; // 11
  bai: number[]; // 12
  baseImponible: number[]; // 13
  impuesto: number[]; // 14
  resultadoNeto: number[]; // 15
  servicioDeuda: number[]; // 17
  amortAnticipada: number[]; // 18
  salidaMaxima: number[]; // 19
  deudaFinAno: number[]; // 20
  dscr: number[]; // 21
  margenEbitda: number[]; // 22
  cajaFinAno: number[]; // 23
  cajaMinima: number[]; // 24
  ingresoMedioSocio: number; // B27
  /** Punto de equilibrio: [costes fijos/mes, socios necesarios] para las filas 29–34. */
  equilibrio: { concepto: string; costesFijos: number; socios: number }[];
  capacidadMaxima: number; // C36
}

export interface IvaLegacy {
  gastos: { concepto: string; base: number; iva: number; total: number }[]; // filas 5–14
  totalGastosFijos: { base: number; iva: number; total: number }; // 15
  alquilerDesde37: { base: number; iva: number; total: number }; // 16
  entrenador: { base: number; iva: number; total: number }; // 17
  repercutido: number[]; // 20
  soportado: number[]; // 21
  explotacion: number[]; // 22
  ingresado: number[]; // 23
  creditoInversion: number; // B24
}

export interface ResultadoLegacy {
  calculados: { horasFuncional: number; sesionesPT: number; usuariosFuncional: number }; // Supuestos C47, C50, C51
  inversion: InversionLegacy;
  mensual: MensualLegacy;
  anual: AnualLegacy;
  iva: IvaLegacy;
}

export function calcularLegacy(s: SupuestosLegacy, altasBase: number[]): ResultadoLegacy {
  const N = MESES_LEGACY;
  if (altasBase.length !== N) throw new Error(`Se esperaban ${N} meses de altas`);
  const k = 1 + s.iva;
  const sinIva = (x: number) => x / k;

  // --- Supuestos calculados
  const horasFuncional = s.clasesFuncionalDia * s.diasFuncional; // C47
  const sesionesPT = ((s.horasEntrenador - horasFuncional) * 52) / 12 * s.ocupacionPT; // C50
  const usuariosFuncional =
    (s.clasesFuncionalDia * s.diasFuncional * s.plazasClaseFuncional * s.ocupacionFuncional) /
    s.clasesUsuarioSemana; // C51

  // --- Inversión
  const conceptosInv: [string, number][] = [
    ['Adecuación del local (obra)', s.invObra],
    ['Maquinaria y equipamiento', s.invMaquinaria],
    ['Climatización', s.invClimatizacion],
    ['Domótica y control de accesos', s.invDomotica],
    ['Proyecto técnico y licencia de actividad', s.invProyecto],
    ['Mobiliario, vestuarios y decoración', s.invMobiliario],
    ['Marketing de preapertura', s.invMarketingPreapertura],
    ['Constitución de la sociedad', s.invConstitucion],
  ];
  const conceptos = conceptosInv.map(([nombre, total]) => {
    const base = total / k;
    return { nombre, total, base, iva: total - base };
  });
  const totalInversion = sum(conceptos.map((c) => c.total));
  const baseInversion = sum(conceptos.map((c) => c.base));
  const ivaInversion = sum(conceptos.map((c) => c.iva));
  const comisionesApertura = s.prestamo * (s.comisionApertura + s.comisionEstudioSgr);
  const participacionesSgr = s.prestamo * s.participacionesSgr;
  const totalUsos = totalInversion + s.fianza + s.colchonTesoreria + comisionesApertura + participacionesSgr;
  const totalFuentes = s.fondosPropios + s.prestamo + s.financiacionProveedor;
  const inversion: InversionLegacy = {
    conceptos,
    totalInversion,
    baseInversion,
    ivaInversion,
    fianza: s.fianza,
    colchon: s.colchonTesoreria,
    comisionesApertura,
    participacionesSgr,
    totalUsos,
    fondosPropios: s.fondosPropios,
    prestamo: s.prestamo,
    financiacionProveedor: s.financiacionProveedor,
    totalFuentes,
    superavit: totalFuentes - totalUsos,
    pctFondosPropios: totalUsos === 0 ? 0 : s.fondosPropios / totalUsos,
  };
  const [bObra, bMaq, bClima, bDomo, bProy, bMob] = conceptos.map((c) => c.base);
  const amortMensual =
    (bObra + bProy) / s.amortObra / 12 + bMaq / s.amortMaquinaria / 12 + (bClima + bDomo + bMob) / s.amortResto / 12;

  // --- Serie mensual
  const z = () => new Array<number>(N + 1).fill(0);
  const M: MensualLegacy = Object.fromEntries(
    [
      'mes', 'altasBrutas', 'altasAcumuladas', 'altasFundadores', 'altasEstandar', 'fundadoresActivos',
      'estandarActivos', 'sociosActivos', 'capacidadMaxima', 'ocupacion', 'ingCuotasFundadores',
      'ingCuotasEstandar', 'ingMatriculas', 'ingPremium', 'ingEntrenadoresColab', 'ingPT', 'ingFuncional',
      'ingresos', 'gAlquiler', 'gLuzAgua', 'gLimpieza', 'gSeguros', 'gGestoria', 'gMarketing', 'gMantenimiento',
      'gInternet', 'gMusica', 'gConsumibles', 'gSoftware', 'gComisionesCobro', 'gEntrenador', 'gastos', 'ebitda',
      'amortizaciones', 'ebit', 'gastosFinancieros', 'bai', 'pSaldoInicial', 'pIntereses', 'pComisionAval',
      'pCuota', 'pAmortizacion', 'pSaldoFinal', 'fSaldoInicial', 'fIntereses', 'fCuota', 'fAmortizacion',
      'fSaldoFinal', 'totalCuotas', 'adelantoProgramado', 'adelantoRealizado', 'adelantoProveedor',
      'adelantoPrestamo', 'salidaMensual', 'tEntradaFondos', 'tPagoInversion', 'tCobros', 'tPagosGastos',
      'tIvaNeto', 'tDevolucionIva', 'tCuotaPrestamo', 'tPagoIS', 'tCajaAntesAdelanto', 'tAmortAnticipada',
      'tFlujo', 'tSaldoCaja', 'ivaExplotacion', 'creditoIvaPendiente',
    ].map((key) => [key, z()]),
  ) as unknown as MensualLegacy;

  // Mes 0 (preapertura)
  M.pSaldoFinal[0] = s.prestamo; // B55
  M.fSaldoFinal[0] = s.financiacionProveedor; // B62
  M.tEntradaFondos[0] = totalFuentes; // B74
  M.tPagoInversion[0] = -(totalInversion + s.fianza + comisionesApertura + participacionesSgr); // B75
  M.tFlujo[0] = M.tEntradaFondos[0] + M.tPagoInversion[0]; // B84
  M.tSaldoCaja[0] = M.tFlujo[0]; // B85
  M.creditoIvaPendiente[0] = s.ivaInversionCompensar === 1 ? ivaInversion : 0; // B88

  const capacidad = Math.min(
    ((s.franjasLaborable * 5 + s.franjasFinde * 2) * s.aforoFranja) / s.visitasSocioSemana,
    (s.franjasPuntaLaborable * 5 * s.aforoFranja) / (s.visitasSocioSemana * s.pctVisitasPunta),
  );
  const cuotaEstandarNeta = s.cuotaEstandar * (1 - s.descuentoBonos);

  // El IS de los años 1 y 2 se paga en los meses 19 y 31: se calcula tras cerrar cada año.
  const isAno = [0, 0, 0];

  for (let m = 1; m <= N; m++) {
    const p = m - 1;
    M.mes[m] = m;
    // Socios
    M.altasBrutas[m] = altasBase[p] * s.factorAltas;
    M.altasAcumuladas[m] = M.altasAcumuladas[p] + M.altasBrutas[m];
    M.altasFundadores[m] = Math.max(0, Math.min(M.altasBrutas[m], s.plazasFundador - M.altasAcumuladas[p]));
    M.altasEstandar[m] = M.altasBrutas[m] - M.altasFundadores[m];
    M.fundadoresActivos[m] = M.fundadoresActivos[p] * (1 - s.bajasFundadores) + M.altasFundadores[m];
    M.capacidadMaxima[m] = capacidad;
    M.estandarActivos[m] = Math.min(
      capacidad - M.fundadoresActivos[m],
      M.estandarActivos[p] * (1 - s.bajasEstandar) + M.altasEstandar[m],
    );
    M.sociosActivos[m] = M.fundadoresActivos[m] + M.estandarActivos[m];
    M.ocupacion[m] = capacidad === 0 ? 0 : M.sociosActivos[m] / capacidad;

    // Ingresos (sin IVA)
    M.ingCuotasFundadores[m] =
      (M.fundadoresActivos[m] * (m <= s.mesesPrecioFundador ? s.cuotaFundador : cuotaEstandarNeta)) / k;
    M.ingCuotasEstandar[m] = (M.estandarActivos[m] * cuotaEstandarNeta) / k;
    M.ingMatriculas[m] = (M.sociosActivos[p] >= s.umbralMatricula ? M.altasEstandar[m] * s.matricula : 0) / k;
    M.ingPremium[m] = m >= s.mesLanzamientoServicios ? (M.sociosActivos[m] * s.pctPremium * s.precioPremium) / k : 0;
    M.ingEntrenadoresColab[m] =
      m >= s.mesLanzamientoServicios ? s.entrenadoresColaboradores * s.cuotaEntrenadorColaborador : 0;
    M.ingPT[m] = (m >= s.mesContratacionEntrenador ? sesionesPT * s.precioSesionPT : 0) / k;
    M.ingFuncional[m] = (m >= s.mesContratacionEntrenador ? usuariosFuncional * s.cuotaFuncional : 0) / k;
    M.ingresos[m] =
      M.ingCuotasFundadores[m] + M.ingCuotasEstandar[m] + M.ingMatriculas[m] + M.ingPremium[m] +
      M.ingEntrenadoresColab[m] + M.ingPT[m] + M.ingFuncional[m];

    // Gastos (sin IVA)
    M.gAlquiler[m] = m <= s.mesesAlquilerGratis ? 0 : m <= 36 ? sinIva(s.alquilerTramo1) : sinIva(s.alquilerTramo2);
    M.gLuzAgua[m] = sinIva(s.luzAgua);
    M.gLimpieza[m] = sinIva(s.limpieza);
    M.gSeguros[m] = s.seguros;
    M.gGestoria[m] = sinIva(s.gestoria);
    M.gMarketing[m] = sinIva(s.marketing);
    M.gMantenimiento[m] = sinIva(s.mantenimiento);
    M.gInternet[m] = sinIva(s.internet);
    M.gMusica[m] = sinIva(s.licenciasMusica);
    M.gConsumibles[m] = sinIva(s.consumibles);
    M.gSoftware[m] = sinIva(s.software);
    M.gComisionesCobro[m] =
      M.ingresos[m] * k * s.comisionCobroPct + M.sociosActivos[m] * s.comisionCobroFija + s.comisionesCobroMes;
    M.gEntrenador[m] = m >= s.mesContratacionEntrenador ? s.salarioEntrenador * (1 + s.seguridadSocial) : 0;
    M.gastos[m] =
      M.gAlquiler[m] + M.gLuzAgua[m] + M.gLimpieza[m] + M.gSeguros[m] + M.gGestoria[m] + M.gMarketing[m] +
      M.gMantenimiento[m] + M.gInternet[m] + M.gMusica[m] + M.gConsumibles[m] + M.gSoftware[m] +
      M.gComisionesCobro[m] + M.gEntrenador[m];
    M.ebitda[m] = M.ingresos[m] - M.gastos[m];
    M.amortizaciones[m] = amortMensual;
    M.ebit[m] = M.ebitda[m] - M.amortizaciones[m];

    // Préstamo SGR
    M.pSaldoInicial[m] = M.pSaldoFinal[p];
    M.pIntereses[m] = (M.pSaldoInicial[m] * s.tipoInteres) / 12;
    M.pComisionAval[m] = (M.pSaldoInicial[m] * s.comisionAvalSgr) / 12;
    M.pCuota[m] =
      M.pSaldoInicial[m] <= 0.01
        ? 0
        : m <= s.carenciaMeses
          ? M.pIntereses[m]
          : pmt(s.tipoInteres / 12, s.plazoMeses - m + 1, -M.pSaldoInicial[m]);
    M.pAmortizacion[m] = M.pCuota[m] - M.pIntereses[m];

    // Financiación del proveedor
    M.fSaldoInicial[m] = M.fSaldoFinal[p];
    M.fIntereses[m] = (M.fSaldoInicial[m] * s.tipoProveedor) / 12;
    M.fCuota[m] = M.fSaldoInicial[m] <= 0.01 ? 0 : Math.min(s.cuotaProveedor, M.fSaldoInicial[m] + M.fIntereses[m]);
    M.fAmortizacion[m] = M.fCuota[m] - M.fIntereses[m];

    M.gastosFinancieros[m] = M.pIntereses[m] + M.fIntereses[m] + M.pComisionAval[m] + (m === 1 ? comisionesApertura : 0);
    M.bai[m] = M.ebit[m] - M.gastosFinancieros[m];
    M.totalCuotas[m] = M.pCuota[m] + M.fCuota[m] + M.pComisionAval[m];

    // Tesorería (con IVA)
    const gastosSinIvaSoportado = M.gSeguros[m] + M.gComisionesCobro[m] + M.gEntrenador[m];
    const gastosConIva = M.gastos[m] - gastosSinIvaSoportado;
    M.tCobros[m] = M.ingresos[m] * k;
    M.tPagosGastos[m] = -(gastosConIva * k + gastosSinIvaSoportado);
    M.ivaExplotacion[m] = (M.ingresos[m] - gastosConIva) * s.iva;
    const compensado = Math.min(M.creditoIvaPendiente[p], Math.max(0, M.ivaExplotacion[m]));
    M.tIvaNeto[m] = -(M.ivaExplotacion[m] - compensado);
    M.creditoIvaPendiente[m] = M.creditoIvaPendiente[p] - compensado;
    M.tDevolucionIva[m] = s.ivaInversionCompensar === 0 && m === s.mesCobroDevolucionIva ? ivaInversion : 0;
    M.tCuotaPrestamo[m] = -M.totalCuotas[m];
    M.tPagoIS[m] = m === 19 ? -isAno[0] : m === 31 ? -isAno[1] : 0;
    const sumTes =
      M.tEntradaFondos[m] + M.tPagoInversion[m] + M.tCobros[m] + M.tPagosGastos[m] + M.tIvaNeto[m] +
      M.tDevolucionIva[m] + M.tCuotaPrestamo[m] + M.tPagoIS[m];
    M.tCajaAntesAdelanto[m] = M.tSaldoCaja[p] + sumTes;

    // Amortización anticipada
    M.adelantoProgramado[m] =
      (m % 6 === 0 && m >= s.adelantoPrimerMes ? s.adelantoImporte : 0) +
      (s.ivaInversionCompensar === 0 && m === s.mesCobroDevolucionIva ? s.pctDevolucionAAmortizar * ivaInversion : 0);
    M.adelantoRealizado[m] = Math.max(0, Math.min(M.adelantoProgramado[m], M.tCajaAntesAdelanto[m] - s.cajaMinima));
    M.adelantoPrestamo[m] = Math.min(M.adelantoRealizado[m], M.pSaldoInicial[m] - M.pAmortizacion[m]);
    M.adelantoProveedor[m] = Math.min(M.adelantoRealizado[m] - M.adelantoPrestamo[m], M.fSaldoInicial[m] - M.fAmortizacion[m]);
    M.pSaldoFinal[m] = M.pSaldoInicial[m] - M.pAmortizacion[m] - M.adelantoPrestamo[m];
    M.fSaldoFinal[m] = M.fSaldoInicial[m] - M.fAmortizacion[m] - M.adelantoProveedor[m];
    M.salidaMensual[m] = -M.tPagosGastos[m] + M.totalCuotas[m];

    M.tAmortAnticipada[m] = -(M.adelantoProveedor[m] + M.adelantoPrestamo[m]);
    M.tFlujo[m] = sumTes + M.tAmortAnticipada[m];
    M.tSaldoCaja[m] = M.tSaldoCaja[p] + M.tFlujo[m];

    // Cierre de año: calcula el IS (necesario para el pago de los meses 19 y 31)
    if (m % 12 === 0) {
      const y = m / 12 - 1;
      const baiAnos = [0, 1, 2].map((i) => (i <= y ? sum(M.bai.slice(i * 12 + 1, i * 12 + 13)) : 0));
      const bases: number[] = [];
      for (let i = 0; i <= y; i++) {
        bases[i] = Math.max(0, sum(baiAnos.slice(0, i + 1)) - sum(bases.slice(0, i)));
      }
      isAno[y] = bases[y] * s.impSociedades;
    }
  }

  // --- Anual
  const ano = (serie: Serie, y: number) => serie.slice(y * 12 + 1, y * 12 + 13);
  const A = [0, 1, 2];
  const ingresosA = A.map((y) => sum(ano(M.ingresos, y)));
  const ebitdaA = A.map((y) => sum(ano(M.ebitda, y)));
  const baiA = A.map((y) => sum(ano(M.bai, y)));
  const baseA: number[] = [];
  A.forEach((y) => {
    baseA[y] = Math.max(0, sum(baiA.slice(0, y + 1)) - sum(baseA.slice(0, y)));
  });
  const impA = baseA.map((b) => b * s.impSociedades);
  const servicioA = A.map((y) => sum(ano(M.totalCuotas, y)));
  const ingresoMedioSocio = cuotaEstandarNeta / k;
  const costesFijosBase =
    sinIva(s.luzAgua) + sinIva(s.limpieza) + s.seguros + sinIva(s.gestoria) + sinIva(s.marketing) +
    sinIva(s.mantenimiento) + sinIva(s.internet) + sinIva(s.licenciasMusica) + sinIva(s.consumibles) +
    sinIva(s.software) + s.comisionesCobroMes;
  const margenSocio = ingresoMedioSocio - s.cuotaEstandar * s.comisionCobroPct - s.comisionCobroFija;
  const filasEq: [string, number][] = [
    ['Gastos fijos solos (sin alquiler ni préstamos)', costesFijosBase],
    [
      'Meses 1–12: intereses + aval (carencia) (+ financiación del proveedor)',
      costesFijosBase + (s.prestamo * (s.tipoInteres + s.comisionAvalSgr)) / 12 + s.cuotaProveedor,
    ],
    ['Meses 13–24: intereses + aval (carencia)', costesFijosBase + (s.prestamo * (s.tipoInteres + s.comisionAvalSgr)) / 12],
    [
      'Meses 25–30 sin adelantos: cuota completa + aval',
      costesFijosBase + pmt(s.tipoInteres / 12, s.plazoMeses - s.carenciaMeses, -s.prestamo) + (s.prestamo * s.comisionAvalSgr) / 12,
    ],
    ['Meses 25–30 con amortizaciones anticipadas', costesFijosBase + M.totalCuotas[25]],
    ['Desde el mes 31 con adelantos: alquiler + cuota del préstamo', costesFijosBase + sinIva(s.alquilerTramo2) + M.totalCuotas[31]],
  ];
  const anual: AnualLegacy = {
    sociosFinAno: A.map((y) => M.sociosActivos[(y + 1) * 12]),
    ingresos: ingresosA,
    cuotas: A.map((y) => sum(ano(M.ingCuotasFundadores, y)) + sum(ano(M.ingCuotasEstandar, y)) + sum(ano(M.ingMatriculas, y))),
    complementarios: A.map(
      (y) => sum(ano(M.ingPremium, y)) + sum(ano(M.ingEntrenadoresColab, y)) + sum(ano(M.ingPT, y)) + sum(ano(M.ingFuncional, y)),
    ),
    gastos: A.map((y) => sum(ano(M.gastos, y))),
    ebitda: ebitdaA,
    amortizaciones: A.map((y) => sum(ano(M.amortizaciones, y))),
    gastosFinancieros: A.map((y) => sum(ano(M.gastosFinancieros, y))),
    bai: baiA,
    baseImponible: baseA,
    impuesto: impA,
    resultadoNeto: A.map((y) => baiA[y] - impA[y]),
    servicioDeuda: servicioA,
    amortAnticipada: A.map((y) => sum(ano(M.adelantoProveedor, y)) + sum(ano(M.adelantoPrestamo, y))),
    salidaMaxima: A.map((y) => Math.max(...ano(M.salidaMensual, y))),
    deudaFinAno: A.map((y) => M.pSaldoFinal[(y + 1) * 12] + M.fSaldoFinal[(y + 1) * 12]),
    dscr: A.map((y) => (servicioA[y] === 0 ? 0 : (ebitdaA[y] - impA[y]) / servicioA[y])),
    margenEbitda: A.map((y) => (ingresosA[y] === 0 ? 0 : ebitdaA[y] / ingresosA[y])),
    cajaFinAno: A.map((y) => M.tSaldoCaja[(y + 1) * 12]),
    cajaMinima: A.map((y) => Math.min(...ano(M.tSaldoCaja, y))),
    ingresoMedioSocio,
    equilibrio: filasEq.map(([concepto, costesFijos]) => ({ concepto, costesFijos, socios: costesFijos / margenSocio })),
    capacidadMaxima: M.capacidadMaxima[1],
  };

  // --- IVA
  const linea = (concepto: string, base: number, conIva: boolean) => {
    const iva = conIva ? base * s.iva : 0;
    return { concepto, base, iva, total: base + iva };
  };
  const gastosIva = [
    linea('Luz y agua', sinIva(s.luzAgua), true),
    linea('Limpieza', sinIva(s.limpieza), true),
    linea('Gestoría', sinIva(s.gestoria), true),
    linea('Internet y teléfono', sinIva(s.internet), true),
    linea('Consumibles y varios', sinIva(s.consumibles), true),
    linea('Marketing', sinIva(s.marketing), true),
    linea('Mantenimiento', sinIva(s.mantenimiento), true),
    linea('Licencias de música', sinIva(s.licenciasMusica), true),
    linea('Seguros (exentos de IVA)', s.seguros, false),
    linea('Comisiones de cobro (exentas de IVA)', s.comisionesCobroMes, false),
  ];
  const ent = s.salarioEntrenador * (1 + s.seguridadSocial);
  const iva: IvaLegacy = {
    gastos: gastosIva,
    totalGastosFijos: {
      base: sum(gastosIva.map((g) => g.base)),
      iva: sum(gastosIva.map((g) => g.iva)),
      total: sum(gastosIva.map((g) => g.total)),
    },
    alquilerDesde37: linea('Alquiler desde el mes 37', sinIva(s.alquilerTramo2), true),
    entrenador: { base: ent, iva: 0, total: ent },
    repercutido: A.map((y) => ingresosA[y] * s.iva),
    soportado: A.map((y) => ingresosA[y] * s.iva - sum(ano(M.ivaExplotacion, y))),
    explotacion: A.map((y) => sum(ano(M.ivaExplotacion, y))),
    ingresado: A.map((y) => -sum(ano(M.tIvaNeto, y))),
    creditoInversion: ivaInversion,
  };

  return { calculados: { horasFuncional, sesionesPT, usuariosFuncional }, inversion, mensual: M, anual, iva };
}
