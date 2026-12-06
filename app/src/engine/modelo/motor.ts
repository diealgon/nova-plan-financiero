/**
 * Motor ampliado: 120 meses, calendario real y reglas acordadas (todas activables).
 * Con REGLAS_EXCEL y 36 meses reproduce el Excel original (ver reglas-excel.test.ts).
 *
 * Unidades: P&L sin IVA; tesorería con IVA; índice 0 = preapertura.
 */
import { pmt } from '../legacy/modelo';
import { fechaDeMes, mesDeFecha, type FechaMes } from './calendario';
import type { OtraFinanciacion, PlanMensual, Proyecto } from './tipos';

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export const SERIES = [
  // Socios
  'altasPlan', 'altas', 'altasAcumuladas', 'altasFundadores', 'altasEstandar', 'frenoConfort',
  'fundadores', 'veteranos', 'estandar', 'socios', 'bajas', 'migrados', 'capacidad', 'capacidadPunta',
  'ocupacion', 'ocupacionPunta', 'cuotaEstandar',
  // Ingresos (sin IVA)
  'ingFundadores', 'ingVeteranos', 'ingEstandar', 'ingMatriculas', 'ingPremium', 'ingColaboradores', 'ingPT',
  'ingFuncional', 'ingresos',
  // Gastos (sin IVA)
  'gAlquiler', 'gLuzAgua', 'gLimpieza', 'gSeguros', 'gGestoria', 'gMarketing', 'gMantenimiento', 'gInternet',
  'gMusica', 'gConsumibles', 'gSoftware', 'gComisionesCobro', 'gEntrenador', 'gExtra', 'gPreapertura', 'gastos',
  // Resultados
  'ebitda', 'amortizaciones', 'ebit', 'gastosFinancieros', 'bai', 'isDevengado', 'resultadoNeto',
  // Préstamo principal
  'pSaldoInicial', 'pIntereses', 'pComisionAval', 'pCuota', 'pAmortizacion', 'pAdelanto', 'pSaldoFinal',
  // Otras financiaciones (agregadas)
  'oDisposicion', 'oSaldoInicial', 'oIntereses', 'oCuota', 'oAmortizacion', 'oAdelanto', 'oSaldoFinal',
  'servicioDeuda', 'deuda', 'adelantoProgramado', 'adelantoRealizado',
  // IVA y retenciones
  'ivaRepercutido', 'ivaSoportado', 'ivaMes', 'creditoIva', 'ivaPendiente', 'retencionMes', 'retencionPendiente',
  // Tesorería (con IVA)
  'tEntradaFondos', 'tPagoInversion', 'tCobros', 'tPagosGastos', 'tIva', 'tRetenciones', 'tDevolucionIva',
  'tDisposicionFinanciacion', 'tServicioDeuda', 'tIS', 'tCajaAntesAdelanto', 'tAdelantos', 'tFlujo', 'caja',
  'isPendiente', 'cajaDisponible',
] as const;
export type NombreSerie = (typeof SERIES)[number];
export type Series = Record<NombreSerie, number[]>;

export interface Resultado {
  horizonte: number;
  fechas: FechaMes[]; // índice = mes de actividad
  s: Series;
  inversion: {
    totalConIva: number;
    base: number;
    iva: number;
    amortizable: number;
    comisionesApertura: number;
    participacionesSgr: number;
    totalUsos: number;
    totalFuentes: number;
    superavit: number;
  };
  /** Impuesto de Sociedades por ejercicio (natural, o de actividad con la regla apagada). */
  impuestoSociedades: {
    ejercicio: number;
    bai: number;
    base: number;
    tipo: number;
    cuota: number;
    fraccionados: number;
    aPagar: number;
    mesPago: number;
    reducido: boolean;
  }[];
}

/** Reparte las altas de cada año de actividad según la estacionalidad, manteniendo el total
 *  anual. El mes de apertura (preventa) queda fuera (regla C11). */
function aplicarEstacionalidad(altas: number[], fechas: FechaMes[], factores: number[], H: number): number[] {
  const out = [...altas];
  for (let inicio = 1; inicio <= H; inicio += 12) {
    const meses: number[] = [];
    for (let m = inicio; m < inicio + 12 && m <= H; m++) if (m !== 1) meses.push(m);
    const total = sum(meses.map((m) => altas[m] ?? 0));
    const pesos = meses.map((m) => factores[fechas[m].mes - 1]);
    const sp = sum(pesos);
    if (sp <= 0) continue;
    meses.forEach((m, i) => (out[m] = (total * pesos[i]) / sp));
  }
  return out;
}

/** Redondea cada año de actividad a enteros conservando el total del año (mayor resto). */
function enterosPorAno(xs: number[], H: number): number[] {
  const out = [...xs];
  for (let inicio = 1; inicio <= H; inicio += 12) {
    const meses: number[] = [];
    for (let m = inicio; m < inicio + 12 && m <= H; m++) meses.push(m);
    const total = Math.round(sum(meses.map((m) => xs[m])));
    const base = meses.map((m) => Math.floor(xs[m] + 1e-9));
    let resto = total - sum(base);
    const orden = meses.map((m, i) => ({ i, f: xs[m] - base[i] })).sort((a, b) => b.f - a.f);
    for (const o of orden) {
      if (resto <= 0) break;
      base[o.i] += 1;
      resto -= 1;
    }
    meses.forEach((m, i) => (out[m] = base[i]));
  }
  return out;
}

/** Convierte flujos fraccionarios en personas enteras arrastrando el resto de un mes al siguiente. */
function acumulador() {
  let resto = 0;
  return (x: number, maximo = Infinity) => {
    resto += x;
    const n = Math.min(maximo, Math.max(0, Math.floor(resto + 1e-9)));
    resto -= n;
    return n;
  };
}

const get = <T,>(arr: (T | null | undefined)[] | undefined, m: number): T | null | undefined => arr?.[m];

export function calcular(p: Proyecto): Resultado {
  const { supuestos: s, reglas: R } = p;
  const plan: PlanMensual = p.plan;
  const H = s.horizonteMeses;
  const k = 1 + s.iva;
  const fechas = Array.from({ length: H + 1 }, (_, m) => fechaDeMes(s.aperturaAnio, s.aperturaMes, m));
  const S = Object.fromEntries(SERIES.map((n) => [n, new Array<number>(H + 1).fill(0)])) as Series;
  const factorGastos = plan.factorGastos ?? 1;

  // ---------- Inversión y amortización (igual que el Excel)
  const inv = [s.invObra, s.invMaquinaria, s.invClimatizacion, s.invDomotica, s.invProyecto, s.invMobiliario,
    s.invMarketingPreapertura, s.invConstitucion];
  const totalConIva = sum(inv);
  const base = totalConIva / k;
  const ivaInv = totalConIva - base;
  const [bObra, bMaq, bClima, bDomo, bProy, bMob] = inv.map((x) => x / k);
  const amortMensual = (bObra + bProy) / s.amortObra / 12 + bMaq / s.amortMaquinaria / 12 +
    (bClima + bDomo + bMob) / s.amortResto / 12;
  const comisionesApertura = s.prestamo * (s.comisionApertura + s.comisionEstudioSgr);
  const participacionesSgr = s.prestamo * s.participacionesSgr;
  const otras: OtraFinanciacion[] = s.otrasFinanciaciones.filter((o) => o.activa);
  const otrasEnMes0 = sum(otras.filter((o) => o.mesInicio === 0).map((o) => o.importe));
  const totalUsos = totalConIva + s.fianza + s.colchonTesoreria + comisionesApertura + participacionesSgr;
  const totalFuentes = s.fondosPropios + s.prestamo + otrasEnMes0;

  // ---------- Mes 0
  S.pSaldoFinal[0] = s.prestamo;
  S.oSaldoFinal[0] = otrasEnMes0;
  S.deuda[0] = s.prestamo + otrasEnMes0;
  S.tEntradaFondos[0] = totalFuentes;
  S.tPagoInversion[0] = -(totalConIva + s.fianza + comisionesApertura + participacionesSgr);
  S.tFlujo[0] = S.tEntradaFondos[0] + S.tPagoInversion[0];
  S.caja[0] = S.tFlujo[0];
  S.creditoIva[0] = s.ivaInversionCompensar === 1 ? ivaInv : 0;
  S.cajaDisponible[0] = S.caja[0];

  // ---------- Capacidad
  const capTotal = ((s.franjasLaborable * 5 + s.franjasFinde * 2) * s.aforoFranja) / s.visitasSocioSemana;
  const capPunta = (s.franjasPuntaLaborable * 5 * s.aforoFranja) / (s.visitasSocioSemana * s.pctVisitasPunta);
  const capacidadCalc = s.capacidadMaximaManual ?? Math.min(capTotal, capPunta);
  const capacidad = R.personasEnteras ? Math.floor(capacidadCalc) : capacidadCalc;
  const confortSocios = s.confortPunta * capPunta;

  // ---------- Altas previstas (factor + estacionalidad)
  let altasPrev = Array.from({ length: H + 1 }, (_, m) => (m === 0 ? 0 : (plan.altas[m] ?? 0) * s.factorAltas));
  if (R.estacionalidad) altasPrev = aplicarEstacionalidad(altasPrev, fechas, s.estacionalidadAltas, H);
  plan.altasFijas?.forEach((v, m) => {
    if (v != null && m >= 1 && m <= H) altasPrev[m] = v;
  });
  if (R.personasEnteras) altasPrev = enterosPorAno(altasPrev, H);
  const entero = R.personasEnteras;
  const accFreno = acumulador();
  const accBajasF = acumulador();
  const accBajasV = acumulador();
  const accBajasE = acumulador();
  const accMigr = acumulador();

  // ---------- Supuestos calculados del entrenador
  const horasFuncional = s.clasesFuncionalDia * s.diasFuncional;
  const sesionesPT = (((s.horasEntrenador - horasFuncional) * 52) / 12) * s.ocupacionPT;
  const usuariosFuncional =
    (s.clasesFuncionalDia * s.diasFuncional * s.plazasClaseFuncional * s.ocupacionFuncional) / s.clasesUsuarioSemana;

  // ---------- Estado que se arrastra
  let migracionIniciada = false;
  let cuotaVigente = s.cuotaEstandar; // IVA incluido
  let factorIpcPrecio = 1; // acumulado teórico
  const oSaldos = otras.map((o) => (o.mesInicio === 0 ? o.importe : 0));
  let ivaTrimestre = 0;
  let retTrimestre = 0;
  const pagosIva: Record<number, number> = {};
  const pagosRet: Record<number, number> = {};
  const pagosIS: Record<number, number> = {};
  const isRes: Resultado['impuestoSociedades'] = [];
  // IS: estado para la regla corregida
  let perdidasPendientes = 0;
  let primerEjercicioPositivo: number | null = null;
  let cuotaUltimoEjercicio = 0;
  let fraccionadosEjercicio = 0;
  const legacyBases: number[] = [];

  const esFinEjercicio = (m: number) => (R.isCorregido ? fechas[m].mes === 12 || m === H : m % 12 === 0);
  const ejercicioDe = (m: number) => (R.isCorregido ? fechas[m].anio : Math.ceil(m / 12));

  for (let m = 1; m <= H; m++) {
    const q = m - 1;
    const f = fechas[m];
    const anosDesdeApertura = f.anio - s.aperturaAnio; // años naturales completos transcurridos (para IPC de gastos)
    const ipcG = R.gastosIpc ? Math.pow(1 + s.ipcGastos, anosDesdeApertura) : 1;

    // ----- Precio de la cuota estándar (IVA incl.)
    if (R.preciosIpc && !s.congelarPrecios && f.mes === s.mesRevisionPrecios && m > 12) {
      factorIpcPrecio *= 1 + s.ipcPrecios;
      const objetivo = s.cuotaEstandar * factorIpcPrecio;
      const candidato = Math.floor(objetivo + 0.01) - 0.01; // precio comercial ,99 sin pasarse del IPC
      if (candidato - cuotaVigente >= s.escalonMinimoSubida - 1e-9) cuotaVigente = candidato;
    }
    const cuotaMes = get(plan.precioEstandar, m) ?? cuotaVigente;
    S.cuotaEstandar[m] = cuotaMes;
    const cuotaNeta = cuotaMes * (1 - s.descuentoBonos);

    // ----- Socios
    const sociosPrev = S.socios[q];
    let altas = altasPrev[m];
    S.altasPlan[m] = altas;
    let freno = 1;
    if (R.confort) {
      const inicio = s.inicioFrenoAltas * confortSocios;
      freno = sociosPrev <= inicio ? 1 : sociosPrev >= confortSocios ? 0 : (confortSocios - sociosPrev) / (confortSocios - inicio);
      if (m === 1) freno = 1; // la preventa no se frena
      altas = entero ? accFreno(altas * freno) : altas * freno;
    }
    S.frenoConfort[m] = freno;
    S.altas[m] = altas;
    S.altasAcumuladas[m] = S.altasAcumuladas[q] + altas;
    S.altasFundadores[m] = Math.max(0, Math.min(altas, s.plazasFundador - S.altasAcumuladas[q]));
    S.altasEstandar[m] = altas - S.altasFundadores[m];

    const fb = R.estacionalidad ? s.estacionalidadBajas[f.mes - 1] : 1;
    const extra = R.confort ? (s.churnExtraPor10Exceso * Math.max(0, sociosPrev / confortSocios - 1)) / 0.1 : 0;
    const tasa = (base0: number) => Math.min(1, base0 * fb + extra);

    if (R.migracionFundadores && !migracionIniciada) {
      migracionIniciada = s.migracionMesFijo != null ? m >= s.migracionMesFijo : sociosPrev >= s.migracionUmbralSocios;
    }
    const bajasF = entero ? accBajasF(S.fundadores[q] * tasa(s.bajasFundadores), S.fundadores[q]) : S.fundadores[q] * tasa(s.bajasFundadores);
    const fundTrasBajas = S.fundadores[q] - bajasF;
    const migrRaw = R.migracionFundadores && migracionIniciada ? fundTrasBajas * s.migracionRitmo : 0;
    const migrados = entero ? accMigr(migrRaw, fundTrasBajas) : migrRaw;
    S.migrados[m] = migrados;
    S.fundadores[m] = fundTrasBajas - migrados + S.altasFundadores[m];
    const bajasV = entero ? accBajasV(S.veteranos[q] * tasa(s.bajasVeteranos), S.veteranos[q]) : S.veteranos[q] * tasa(s.bajasVeteranos);
    S.veteranos[m] = S.veteranos[q] - bajasV + migrados;
    S.capacidad[m] = capacidad;
    S.capacidadPunta[m] = capPunta;
    S.estandar[m] = Math.min(
      capacidad - S.fundadores[m] - S.veteranos[m],
      S.estandar[q] - (entero ? accBajasE(S.estandar[q] * tasa(s.bajasEstandar), S.estandar[q]) : S.estandar[q] * tasa(s.bajasEstandar)) + S.altasEstandar[m],
    );
    const objetivo = get(plan.sociosObjetivo, m);
    if (objetivo != null) S.estandar[m] = Math.max(0, (entero ? Math.round(objetivo) : objetivo) - S.fundadores[m] - S.veteranos[m]);
    S.socios[m] = S.fundadores[m] + S.veteranos[m] + S.estandar[m];
    S.bajas[m] = Math.max(0, sociosPrev + altas - S.socios[m]);
    S.ocupacion[m] = capacidad === 0 ? 0 : S.socios[m] / capacidad;
    S.ocupacionPunta[m] = capPunta === 0 ? 0 : S.socios[m] / capPunta;

    // ----- Ingresos (sin IVA)
    const precioFund = R.migracionFundadores ? s.cuotaFundador : m <= s.mesesPrecioFundador ? s.cuotaFundador : cuotaNeta;
    S.ingFundadores[m] = (S.fundadores[m] * precioFund) / k;
    S.ingVeteranos[m] = (S.veteranos[m] * cuotaNeta) / k;
    S.ingEstandar[m] = (S.estandar[m] * cuotaNeta) / k;
    let pagadoresMatricula: number;
    if (R.matriculaPorNumeroAlta) {
      pagadoresMatricula = Math.min(S.altasEstandar[m], Math.max(0, S.altasAcumuladas[m] - (s.umbralMatricula - 1)));
    } else {
      pagadoresMatricula = sociosPrev >= s.umbralMatricula ? S.altasEstandar[m] : 0;
    }
    if (plan.sinMatricula?.[m]) pagadoresMatricula = 0;
    S.ingMatriculas[m] = (pagadoresMatricula * s.matricula) / k;
    S.ingPremium[m] = m >= s.mesLanzamientoServicios ? (S.socios[m] * s.pctPremium * s.precioPremium) / k : 0;
    S.ingColaboradores[m] = m >= s.mesLanzamientoServicios ? s.entrenadoresColaboradores * s.cuotaEntrenadorColaborador : 0;
    const entrenadorActivo = s.moduloEntrenador && m >= s.mesContratacionEntrenador;
    S.ingPT[m] = entrenadorActivo ? (sesionesPT * s.precioSesionPT) / k : 0;
    const usuariosPagan = R.funcionalSoloExternos
      ? Math.max(0, usuariosFuncional - S.socios[m] * s.pctPremium * s.pctPremiumHaceFuncional)
      : usuariosFuncional;
    S.ingFuncional[m] = entrenadorActivo ? (usuariosPagan * s.cuotaFuncional) / k : 0;
    S.ingresos[m] = S.ingFundadores[m] + S.ingVeteranos[m] + S.ingEstandar[m] + S.ingMatriculas[m] + S.ingPremium[m] +
      S.ingColaboradores[m] + S.ingPT[m] + S.ingFuncional[m];

    // ----- Gastos (sin IVA)
    const g = (conIva: number) => ((conIva / k) * ipcG * factorGastos);
    let alquilerBase: number;
    if (m <= s.mesesAlquilerGratis) alquilerBase = 0;
    else if (m <= s.alquilerTramo1HastaMes) alquilerBase = s.alquilerTramo1;
    else {
      const revisiones = R.gastosIpc ? Math.floor((m - s.alquilerTramo1HastaMes - 1) / 12) : 0;
      alquilerBase = s.alquilerTramo2 * Math.pow(1 + s.ipcGastos, revisiones);
    }
    const alquilerSinIva = R.alquilerConIvaYRetencion && s.alquilerBaseSinIva ? alquilerBase : alquilerBase / k;
    S.gAlquiler[m] = alquilerSinIva * factorGastos;
    S.gLuzAgua[m] = g(s.luzAgua);
    S.gLimpieza[m] = g(s.limpieza);
    S.gSeguros[m] = s.seguros * ipcG * factorGastos;
    S.gGestoria[m] = g(s.gestoria);
    S.gMarketing[m] = g(s.marketing);
    S.gMantenimiento[m] = g(s.mantenimiento);
    S.gInternet[m] = g(s.internet);
    S.gMusica[m] = g(s.licenciasMusica);
    S.gConsumibles[m] = g(s.consumibles);
    S.gSoftware[m] = g(s.software);
    S.gComisionesCobro[m] = (S.ingresos[m] * k * s.comisionCobroPct + S.socios[m] * s.comisionCobroFija +
      s.comisionesCobroMes * ipcG) * factorGastos;
    S.gEntrenador[m] = entrenadorActivo ? s.salarioEntrenador * (1 + s.seguridadSocial) * ipcG * factorGastos : 0;
    S.gExtra[m] = plan.gastoExtraBase?.[m] ?? 0;
    S.gPreapertura[m] = R.preaperturaAGasto && m === 1 ? (s.invMarketingPreapertura + s.invConstitucion) / k : 0;
    S.gastos[m] = S.gAlquiler[m] + S.gLuzAgua[m] + S.gLimpieza[m] + S.gSeguros[m] + S.gGestoria[m] + S.gMarketing[m] +
      S.gMantenimiento[m] + S.gInternet[m] + S.gMusica[m] + S.gConsumibles[m] + S.gSoftware[m] + S.gComisionesCobro[m] +
      S.gEntrenador[m] + S.gExtra[m] + S.gPreapertura[m];

    S.ebitda[m] = S.ingresos[m] - S.gastos[m];
    S.amortizaciones[m] = amortMensual;
    S.ebit[m] = S.ebitda[m] - S.amortizaciones[m];

    // ----- Préstamo principal
    S.pSaldoInicial[m] = S.pSaldoFinal[q];
    S.pIntereses[m] = (S.pSaldoInicial[m] * s.tipoInteres) / 12;
    S.pComisionAval[m] = (S.pSaldoInicial[m] * s.comisionAvalSgr) / 12;
    S.pCuota[m] = S.pSaldoInicial[m] <= 0.01 ? 0
      : m <= s.carenciaMeses ? S.pIntereses[m]
        : pmt(s.tipoInteres / 12, s.plazoMeses - m + 1, -S.pSaldoInicial[m]);
    S.pAmortizacion[m] = S.pCuota[m] - S.pIntereses[m];

    // ----- Otras financiaciones
    const oInt: number[] = [];
    const oAm: number[] = [];
    otras.forEach((o, i) => {
      if (o.mesInicio === m) {
        oSaldos[i] += o.importe;
        S.oDisposicion[m] += o.importe;
      }
      const saldo = oSaldos[i];
      const t = m - o.mesInicio; // mes de vida de la financiación (1 = primera cuota)
      const interes = (saldo * o.tipoAnual) / 12;
      let cuota = 0;
      if (saldo > 0.01 && t >= 1) {
        cuota = t <= o.carenciaMeses ? interes : pmt(o.tipoAnual / 12, Math.max(1, o.plazoMeses - t + 1), -saldo);
      }
      oInt[i] = t >= 1 ? interes : 0;
      oAm[i] = Math.min(saldo, cuota - oInt[i]);
      S.oIntereses[m] += oInt[i];
      S.oCuota[m] += oAm[i] + oInt[i];
      S.oAmortizacion[m] += oAm[i];
    });
    S.oSaldoInicial[m] = S.oSaldoFinal[q] + S.oDisposicion[m];

    S.gastosFinancieros[m] = S.pIntereses[m] + S.oIntereses[m] + S.pComisionAval[m] + (m === 1 ? comisionesApertura : 0);
    S.bai[m] = S.ebit[m] - S.gastosFinancieros[m];
    S.servicioDeuda[m] = S.pCuota[m] + S.oCuota[m] + S.pComisionAval[m];

    // ----- IVA y retenciones
    const sinIvaSoportado = S.gSeguros[m] + S.gComisionesCobro[m] + S.gEntrenador[m] + S.gPreapertura[m];
    const conIvaSoportado = S.gastos[m] - sinIvaSoportado; // incluye el alquiler y los gastos extra
    S.ivaRepercutido[m] = S.ingresos[m] * s.iva;
    S.ivaSoportado[m] = conIvaSoportado * s.iva;
    S.ivaMes[m] = S.ivaRepercutido[m] - S.ivaSoportado[m];
    const retencion = R.alquilerConIvaYRetencion ? S.gAlquiler[m] * s.retencionAlquiler : 0;
    S.retencionMes[m] = retencion;
    let credito = S.creditoIva[q];
    if (!R.ivaTrimestral) {
      const comp = Math.min(credito, Math.max(0, S.ivaMes[m]));
      S.tIva[m] = -(S.ivaMes[m] - comp);
      credito -= comp;
      S.tRetenciones[m] = -retencion;
    } else {
      ivaTrimestre += S.ivaMes[m];
      retTrimestre += retencion;
      if (f.mes % 3 === 0 || m === H) {
        let aPagar = 0;
        if (ivaTrimestre > 0) {
          const comp = Math.min(credito, ivaTrimestre);
          credito -= comp;
          aPagar = ivaTrimestre - comp;
        } else credito += -ivaTrimestre; // a compensar en los siguientes
        if (f.mes % 3 === 0) {
          pagosIva[m + 1] = (pagosIva[m + 1] ?? 0) + aPagar;
          pagosRet[m + 1] = (pagosRet[m + 1] ?? 0) + retTrimestre;
          ivaTrimestre = 0;
          retTrimestre = 0;
        }
      }
      S.tIva[m] = -(pagosIva[m] ?? 0);
      S.tRetenciones[m] = -(pagosRet[m] ?? 0);
    }
    S.creditoIva[m] = credito;
    S.tDevolucionIva[m] = s.ivaInversionCompensar === 0 && m === s.mesCobroDevolucionIva ? ivaInv : 0;

    // ----- Tesorería de la explotación
    S.tCobros[m] = S.ingresos[m] * k;
    // La preapertura es gasto del mes 1 pero se pagó con la inversión (mes 0): no sale de caja aquí.
    // Al casero se le paga base + IVA − retención; la retención va a Hacienda (modelo 115).
    S.tPagosGastos[m] = -(conIvaSoportado * k + (sinIvaSoportado - S.gPreapertura[m]) - retencion);
    S.tDisposicionFinanciacion[m] = S.oDisposicion[m];
    S.tServicioDeuda[m] = -S.servicioDeuda[m];

    // ----- Impuesto de Sociedades: pagos fraccionados y pago del ejercicio anterior
    if (R.isCorregido && R.pagosFraccionados && s.pagoFraccionadoMeses.includes(f.mes) && cuotaUltimoEjercicio > 0) {
      const fr = cuotaUltimoEjercicio * s.pagoFraccionadoPct;
      fraccionadosEjercicio += fr;
      pagosIS[m] = (pagosIS[m] ?? 0) + fr;
    }
    S.tIS[m] = -(pagosIS[m] ?? 0);

    const sumTes = S.tCobros[m] + S.tPagosGastos[m] + S.tIva[m] + S.tRetenciones[m] + S.tDevolucionIva[m] +
      S.tDisposicionFinanciacion[m] + S.tServicioDeuda[m] + S.tIS[m];
    S.tCajaAntesAdelanto[m] = S.caja[q] + sumTes;

    // ----- Cierre de ejercicio: IS (antes de los adelantos, que no afectan al resultado)
    if (esFinEjercicio(m)) {
      const ej = ejercicioDe(m);
      const mesesEj: number[] = [];
      for (let i = 1; i <= m; i++) if (ejercicioDe(i) === ej) mesesEj.push(i);
      const baiEj = sum(mesesEj.map((i) => S.bai[i]));
      let baseEj: number;
      let tipo: number;
      let reducido = false;
      if (R.isCorregido) {
        baseEj = Math.max(0, baiEj - perdidasPendientes);
        perdidasPendientes = baiEj < 0 ? perdidasPendientes - baiEj : Math.max(0, perdidasPendientes - baiEj);
        if (baseEj > 0 && primerEjercicioPositivo === null) primerEjercicioPositivo = ej;
        reducido = primerEjercicioPositivo !== null && ej - primerEjercicioPositivo <= 1;
        tipo = reducido ? s.isTipoReducido : s.isTipoGeneral;
      } else {
        // Fórmula del Excel: base = máx(0, Σ BAI hasta el año − Σ bases anteriores), tipo único
        const baisHasta = isRes.map((r) => r.bai).concat(baiEj);
        baseEj = Math.max(0, sum(baisHasta) - sum(legacyBases));
        legacyBases.push(baseEj);
        tipo = s.impSociedades;
      }
      const cuota = baseEj * tipo;
      const fraccionados = R.isCorregido ? fraccionadosEjercicio : 0;
      const aPagar = cuota - fraccionados;
      const mesPago = R.isCorregido ? mesDeFecha(s.aperturaAnio, s.aperturaMes, ej + 1, s.isMesPago) : ej * 12 + 7;
      if (fechas[m].mes === 12 || !R.isCorregido) {
        pagosIS[mesPago] = (pagosIS[mesPago] ?? 0) + aPagar;
        cuotaUltimoEjercicio = cuota;
        fraccionadosEjercicio = 0;
        isRes.push({ ejercicio: ej, bai: baiEj, base: baseEj, tipo, cuota, fraccionados, aPagar, mesPago, reducido });
      }
      // IS devengado: se reparte en los meses del ejercicio para el resultado neto mensual
      const baiPos = sum(mesesEj.map((i) => Math.max(0, S.bai[i])));
      mesesEj.forEach((i) => {
        S.isDevengado[i] = baiPos > 0 ? (cuota * Math.max(0, S.bai[i])) / baiPos : 0;
        S.resultadoNeto[i] = S.bai[i] - S.isDevengado[i];
      });
    }

    // ----- Pendientes fiscales (para la caja disponible)
    let ivaPendiente = 0;
    let retPendiente = 0;
    if (R.ivaTrimestral) {
      ivaPendiente = Math.max(0, ivaTrimestre - credito);
      retPendiente = retTrimestre;
      for (const [mes, v] of Object.entries(pagosIva)) if (Number(mes) > m) ivaPendiente += v;
      for (const [mes, v] of Object.entries(pagosRet)) if (Number(mes) > m) retPendiente += v;
    }
    S.ivaPendiente[m] = ivaPendiente;
    S.retencionPendiente[m] = retPendiente;
    let isPend = 0;
    for (const [mes, v] of Object.entries(pagosIS)) if (Number(mes) > m) isPend += v;
    if (!esFinEjercicio(m)) {
      // estimación del ejercicio en curso
      const ej = ejercicioDe(m);
      let baiYtd = 0;
      for (let i = 1; i <= m; i++) if (ejercicioDe(i) === ej) baiYtd += S.bai[i];
      const tipoEst = R.isCorregido
        ? primerEjercicioPositivo === null || ej - primerEjercicioPositivo <= 1 ? s.isTipoReducido : s.isTipoGeneral
        : s.impSociedades;
      isPend += Math.max(0, Math.max(0, baiYtd - (R.isCorregido ? perdidasPendientes : 0)) * tipoEst - fraccionadosEjercicio);
    }
    S.isPendiente[m] = isPend;

    // ----- Amortización anticipada
    S.adelantoProgramado[m] =
      (m % 6 === 0 && m >= s.adelantoPrimerMes ? s.adelantoImporte : 0) +
      (s.ivaInversionCompensar === 0 && m === s.mesCobroDevolucionIva ? s.pctDevolucionAAmortizar * ivaInv : 0) +
      (plan.adelantoExtra?.[m] ?? 0);
    const cajaReferencia = R.ivaTrimestral
      ? S.tCajaAntesAdelanto[m] - ivaPendiente - retPendiente - isPend
      : S.tCajaAntesAdelanto[m];
    S.adelantoRealizado[m] = Math.max(0, Math.min(S.adelantoProgramado[m], cajaReferencia - s.cajaMinima));
    S.pAdelanto[m] = Math.min(S.adelantoRealizado[m], S.pSaldoInicial[m] - S.pAmortizacion[m]);
    let restante = S.adelantoRealizado[m] - S.pAdelanto[m];
    otras.forEach((_, i) => {
      const disponible = oSaldos[i] - oAm[i];
      const a = Math.max(0, Math.min(restante, disponible));
      oSaldos[i] = disponible - a;
      restante -= a;
      S.oAdelanto[m] += a;
    });
    S.adelantoRealizado[m] -= restante; // lo que no se pudo aplicar no sale de caja
    S.pSaldoFinal[m] = S.pSaldoInicial[m] - S.pAmortizacion[m] - S.pAdelanto[m];
    S.oSaldoFinal[m] = sum(oSaldos);
    S.deuda[m] = S.pSaldoFinal[m] + S.oSaldoFinal[m];

    S.tAdelantos[m] = -(S.pAdelanto[m] + S.oAdelanto[m]);
    S.tFlujo[m] = sumTes + S.tAdelantos[m];
    S.caja[m] = S.caja[q] + S.tFlujo[m];
    S.cajaDisponible[m] = S.caja[m] - ivaPendiente - retPendiente - isPend;
  }

  return {
    horizonte: H,
    fechas,
    s: S,
    inversion: {
      totalConIva, base, iva: ivaInv, amortizable: (bObra + bMaq + bClima + bDomo + bProy + bMob),
      comisionesApertura, participacionesSgr, totalUsos, totalFuentes, superavit: totalFuentes - totalUsos,
    },
    impuestoSociedades: isRes,
  };
}
