/**
 * Catálogo de supuestos: etiqueta, grupo, unidad y explicación de cada campo.
 * Alimenta la página "Supuestos y reglas" y documenta el formato nova.json.
 * Los textos de negocio (notas) salen del Excel o de las decisiones de PREGUNTAS.md.
 */
import type { Supuestos } from '../engine/modelo/tipos';

export type Unidad =
  | 'eur' // importe con IVA incluido
  | 'eurBase' // importe sin IVA
  | 'pct'
  | 'num'
  | 'meses' // duración en meses
  | 'mesActividad' // mes de actividad (1 = apertura)
  | 'mesNatural' // 1–12
  | 'anio'
  | 'factor'
  | 'bool'
  | 'factores12' // 12 factores mensuales
  | 'opcional' // número o vacío
  | 'objeto';

export type Grupo =
  | 'general' | 'capacidad' | 'socios' | 'precios' | 'complementarios' | 'gastos' | 'inversion'
  | 'amortizacion' | 'deuda' | 'fiscalidad' | 'expansion';

export const GRUPOS: { id: Grupo; titulo: string; nota?: string }[] = [
  { id: 'general', titulo: 'General y calendario' },
  { id: 'capacidad', titulo: 'Capacidad y ocupación',
    nota: 'El gimnasio debe estar ocupado pero agradable: la sobrecarga provoca bajas. Por encima del confort en hora punta se frenan las altas y suben las bajas.' },
  { id: 'socios', titulo: 'Socios y bajas',
    nota: 'Estacionalidad: propósitos de Año Nuevo (enero), vuelta al curso (septiembre), operación bikini (abril–junio); en verano la gente se despista (vacaciones, helados…): menos altas y más bajas; diciembre flojo.' },
  { id: 'precios', titulo: 'Política de precios',
    nota: 'No revisar precios en enero ni septiembre: son meses de ofertas para captar. Antes del verano hay bajas, así que la subida se aplica en marzo–abril. Ser rentable sin subir precios o lo mínimo; no tiene sentido subir 30 céntimos.' },
  { id: 'complementarios', titulo: 'Ingresos complementarios' },
  { id: 'gastos', titulo: 'Gastos e IPC', nota: 'Negocio estructural: los gastos apenas dependen del número de socios.' },
  { id: 'inversion', titulo: 'Inversión inicial' },
  { id: 'amortizacion', titulo: 'Amortización contable del activo' },
  { id: 'deuda', titulo: 'Deuda y amortización anticipada',
    nota: 'Todo lo que se amortiza por encima del calendario del banco es capacidad para volver a endeudarse y ampliar el negocio.' },
  { id: 'fiscalidad', titulo: 'Fiscalidad' },
  { id: 'expansion', titulo: 'Expansión (meta)',
    nota: 'La expansión a un 2.º gimnasio es una meta, no parte del proyecto: solo se calcula la fecha en que se cumplirían las condiciones.' },
];

export interface DefCampo {
  clave: keyof Supuestos;
  etiqueta: string;
  grupo: Grupo;
  unidad: Unidad;
  ayuda?: string;
  /** Solo lo usa el modo "Excel original"; no se muestra en la app. */
  soloExcel?: boolean;
  /** Fila de la hoja Supuestos del Excel (si viene de allí). */
  filaExcel?: number;
}

export const CAMPOS: DefCampo[] = [
  // ---- General
  { clave: 'aperturaAnio', etiqueta: 'Año de apertura', grupo: 'general', unidad: 'anio' },
  { clave: 'aperturaMes', etiqueta: 'Mes de apertura', grupo: 'general', unidad: 'mesNatural', ayuda: 'Prevista en marzo de 2027; puede retrasarse. Todo el calendario se recalcula.' },
  { clave: 'horizonteMeses', etiqueta: 'Horizonte de la proyección', grupo: 'general', unidad: 'meses', ayuda: '120 meses = la vida del préstamo.' },
  { clave: 'iva', etiqueta: 'IVA general', grupo: 'general', unidad: 'pct', filaExcel: 6 },
  { clave: 'ivaInversionCompensar', etiqueta: 'IVA de la inversión: compensar en los 303 (1) o pedir devolución (0)', grupo: 'general', unidad: 'num', filaExcel: 8 },
  { clave: 'mesCobroDevolucionIva', etiqueta: 'Mes de cobro de la devolución del IVA de la inversión', grupo: 'general', unidad: 'mesActividad', filaExcel: 9 },
  { clave: 'pctDevolucionAAmortizar', etiqueta: '% de la devolución del IVA que se destina a amortizar el préstamo', grupo: 'general', unidad: 'pct', filaExcel: 10 },

  // ---- Capacidad
  { clave: 'aforoFranja', etiqueta: 'Aforo por franja (usuarios)', grupo: 'capacidad', unidad: 'num', filaExcel: 13 },
  { clave: 'franjasLaborable', etiqueta: 'Franjas por día laborable', grupo: 'capacidad', unidad: 'num', filaExcel: 14 },
  { clave: 'franjasFinde', etiqueta: 'Franjas por día de fin de semana', grupo: 'capacidad', unidad: 'num', filaExcel: 15 },
  { clave: 'franjasPuntaLaborable', etiqueta: 'Franjas de hora punta por día laborable', grupo: 'capacidad', unidad: 'num', filaExcel: 16 },
  { clave: 'visitasSocioSemana', etiqueta: 'Visitas por socio y semana', grupo: 'capacidad', unidad: 'num', filaExcel: 17 },
  { clave: 'pctVisitasPunta', etiqueta: '% de visitas en hora punta', grupo: 'capacidad', unidad: 'pct', filaExcel: 18 },
  { clave: 'capacidadMaximaManual', etiqueta: 'Capacidad máxima (sobrescribir el cálculo)', grupo: 'capacidad', unidad: 'opcional', ayuda: 'Vacío = se calcula con aforo, franjas y visitas.' },
  { clave: 'confortPunta', etiqueta: 'Ocupación de confort en hora punta', grupo: 'capacidad', unidad: 'pct', ayuda: '75 % ≈ 250 socios con los supuestos actuales.' },
  { clave: 'inicioFrenoAltas', etiqueta: 'Las altas empiezan a frenarse al llegar a este % del confort', grupo: 'capacidad', unidad: 'pct' },
  { clave: 'churnExtraPor10Exceso', etiqueta: 'Bajas extra por cada 10 % por encima del confort', grupo: 'capacidad', unidad: 'pct' },

  // ---- Socios
  { clave: 'plazasFundador', etiqueta: 'Plazas de socio fundador', grupo: 'socios', unidad: 'num', filaExcel: 21 },
  { clave: 'factorAltas', etiqueta: 'Factor sobre las altas previstas (1 = plan; 0,7 = 30 % menos)', grupo: 'socios', unidad: 'factor', filaExcel: 30 },
  { clave: 'bajasFundadores', etiqueta: 'Bajas mensuales de fundadores', grupo: 'socios', unidad: 'pct', filaExcel: 28 },
  { clave: 'bajasVeteranos', etiqueta: 'Bajas mensuales de veteranos (fundadores que ya pagan la cuota estándar)', grupo: 'socios', unidad: 'pct' },
  { clave: 'bajasEstandar', etiqueta: 'Bajas mensuales de socios estándar', grupo: 'socios', unidad: 'pct', filaExcel: 29 },
  { clave: 'migracionUmbralSocios', etiqueta: 'Los fundadores empiezan a pasar a la cuota estándar al llegar a estos socios', grupo: 'socios', unidad: 'num' },
  { clave: 'migracionMesFijo', etiqueta: 'O a partir de este mes de actividad (vacío = por número de socios)', grupo: 'socios', unidad: 'opcional' },
  { clave: 'migracionRitmo', etiqueta: '% de fundadores que pasan a la cuota estándar cada mes', grupo: 'socios', unidad: 'pct' },
  { clave: 'estacionalidadAltas', etiqueta: 'Estacionalidad de las altas (ene–dic)', grupo: 'socios', unidad: 'factores12' },
  { clave: 'estacionalidadBajas', etiqueta: 'Estacionalidad de las bajas (ene–dic)', grupo: 'socios', unidad: 'factores12' },

  // ---- Precios
  { clave: 'cuotaFundador', etiqueta: 'Cuota de socio fundador', grupo: 'precios', unidad: 'eur', filaExcel: 22 },
  { clave: 'cuotaEstandar', etiqueta: 'Cuota estándar', grupo: 'precios', unidad: 'eur', filaExcel: 24 },
  { clave: 'descuentoBonos', etiqueta: 'Descuento medio por bonos trimestrales/anuales', grupo: 'precios', unidad: 'pct', filaExcel: 27 },
  { clave: 'matricula', etiqueta: 'Matrícula', grupo: 'precios', unidad: 'eur', filaExcel: 25 },
  { clave: 'umbralMatricula', etiqueta: 'Se cobra matrícula a partir de la alta número', grupo: 'precios', unidad: 'num', filaExcel: 26, ayuda: 'Se puede quitar en campañas desde el Plan mensual.' },
  { clave: 'ipcPrecios', etiqueta: 'IPC anual de la cuota estándar', grupo: 'precios', unidad: 'pct' },
  { clave: 'escalonMinimoSubida', etiqueta: 'Subida mínima (solo se sube si el IPC acumulado llega a)', grupo: 'precios', unidad: 'eur', ayuda: 'El nuevo precio se redondea a ,99 sin pasarse del IPC.' },
  { clave: 'mesRevisionPrecios', etiqueta: 'Mes de revisión de precios', grupo: 'precios', unidad: 'mesNatural' },
  { clave: 'congelarPrecios', etiqueta: 'Congelar precios', grupo: 'precios', unidad: 'bool' },
  { clave: 'mesesPrecioFundador', etiqueta: 'Meses con precio de fundador (regla del Excel)', grupo: 'precios', unidad: 'meses', filaExcel: 23, soloExcel: true },

  // ---- Complementarios
  { clave: 'mesLanzamientoServicios', etiqueta: 'Mes de lanzamiento de los servicios complementarios', grupo: 'complementarios', unidad: 'mesActividad', filaExcel: 33 },
  { clave: 'pctPremium', etiqueta: '% de socios con Plan Premium', grupo: 'complementarios', unidad: 'pct', filaExcel: 34 },
  { clave: 'precioPremium', etiqueta: 'Plan Premium: suplemento mensual', grupo: 'complementarios', unidad: 'eur', filaExcel: 35, ayuda: 'Incluye el funcional.' },
  { clave: 'entrenadoresColaboradores', etiqueta: 'Entrenadores personales colaboradores (autónomos)', grupo: 'complementarios', unidad: 'num', filaExcel: 36 },
  { clave: 'cuotaEntrenadorColaborador', etiqueta: 'Cuota mensual por entrenador colaborador', grupo: 'complementarios', unidad: 'eurBase', filaExcel: 37 },
  { clave: 'moduloEntrenador', etiqueta: 'Módulo entrenador / funcional / entrenamiento personal', grupo: 'complementarios', unidad: 'bool', ayuda: 'Decisión del 10/10/2026: por ahora sin entrenador.' },
  { clave: 'mesContratacionEntrenador', etiqueta: 'Mes de contratación del entrenador', grupo: 'complementarios', unidad: 'mesActividad', filaExcel: 38 },
  { clave: 'salarioEntrenador', etiqueta: 'Salario bruto mensual del entrenador', grupo: 'complementarios', unidad: 'eurBase', filaExcel: 39 },
  { clave: 'seguridadSocial', etiqueta: 'Seguridad Social a cargo de la empresa', grupo: 'complementarios', unidad: 'pct', filaExcel: 40 },
  { clave: 'horasEntrenador', etiqueta: 'Horas semanales del entrenador', grupo: 'complementarios', unidad: 'num', filaExcel: 41 },
  { clave: 'clasesFuncionalDia', etiqueta: 'Clases de funcional al día', grupo: 'complementarios', unidad: 'num', filaExcel: 42 },
  { clave: 'diasFuncional', etiqueta: 'Días a la semana con funcional', grupo: 'complementarios', unidad: 'num', filaExcel: 43 },
  { clave: 'plazasClaseFuncional', etiqueta: 'Plazas por clase de funcional', grupo: 'complementarios', unidad: 'num', filaExcel: 44 },
  { clave: 'clasesUsuarioSemana', etiqueta: 'Clases por usuario a la semana', grupo: 'complementarios', unidad: 'num', filaExcel: 45 },
  { clave: 'ocupacionFuncional', etiqueta: 'Ocupación media de las plazas de funcional', grupo: 'complementarios', unidad: 'pct', filaExcel: 46 },
  { clave: 'pctPremiumHaceFuncional', etiqueta: '% de socios Premium que hacen funcional', grupo: 'complementarios', unidad: 'pct', ayuda: 'Las plazas que no usan los Premium las ocupan externos, que pagan la cuota de funcional.' },
  { clave: 'cuotaFuncional', etiqueta: 'Cuota mensual de funcional (externos)', grupo: 'complementarios', unidad: 'eur', filaExcel: 52 },
  { clave: 'ocupacionPT', etiqueta: 'Ocupación de las horas de entrenamiento personal', grupo: 'complementarios', unidad: 'pct', filaExcel: 48 },
  { clave: 'precioSesionPT', etiqueta: 'Precio por sesión de entrenamiento personal', grupo: 'complementarios', unidad: 'eur', filaExcel: 49 },

  // ---- Gastos
  { clave: 'mesesAlquilerGratis', etiqueta: 'Meses de alquiler gratis desde la apertura', grupo: 'gastos', unidad: 'meses', filaExcel: 55 },
  { clave: 'alquilerTramo1', etiqueta: 'Alquiler tramo 1', grupo: 'gastos', unidad: 'eurBase', filaExcel: 56, ayuda: 'Base: se suma el 21 % de IVA y se retiene el 19 % (respuesta de Víctor).' },
  { clave: 'alquilerTramo1HastaMes', etiqueta: 'Último mes del tramo 1', grupo: 'gastos', unidad: 'mesActividad' },
  { clave: 'alquilerTramo2', etiqueta: 'Alquiler tramo 2 (se revisa por IPC cada año)', grupo: 'gastos', unidad: 'eurBase', filaExcel: 57 },
  { clave: 'alquilerBaseSinIva', etiqueta: 'Los importes del alquiler son base (sin IVA)', grupo: 'gastos', unidad: 'bool' },
  { clave: 'luzAgua', etiqueta: 'Luz y agua', grupo: 'gastos', unidad: 'eur', filaExcel: 58 },
  { clave: 'limpieza', etiqueta: 'Limpieza', grupo: 'gastos', unidad: 'eur', filaExcel: 59 },
  { clave: 'seguros', etiqueta: 'Seguros (sin IVA)', grupo: 'gastos', unidad: 'eurBase', filaExcel: 60 },
  { clave: 'gestoria', etiqueta: 'Gestoría', grupo: 'gastos', unidad: 'eur', filaExcel: 61 },
  { clave: 'marketing', etiqueta: 'Marketing y publicidad', grupo: 'gastos', unidad: 'eur', filaExcel: 62 },
  { clave: 'mantenimiento', etiqueta: 'Mantenimiento de maquinaria y local', grupo: 'gastos', unidad: 'eur', filaExcel: 63 },
  { clave: 'internet', etiqueta: 'Internet y teléfono', grupo: 'gastos', unidad: 'eur', filaExcel: 64 },
  { clave: 'licenciasMusica', etiqueta: 'Licencias de música', grupo: 'gastos', unidad: 'eur', filaExcel: 65 },
  { clave: 'consumibles', etiqueta: 'Consumibles y varios', grupo: 'gastos', unidad: 'eur', filaExcel: 66 },
  { clave: 'software', etiqueta: 'Software de gestión (NOVA One)', grupo: 'gastos', unidad: 'eur', filaExcel: 67 },
  { clave: 'comisionCobroPct', etiqueta: 'Comisión de cobro con tarjeta (% del cobro)', grupo: 'gastos', unidad: 'pct', filaExcel: 68 },
  { clave: 'comisionCobroFija', etiqueta: 'Comisión fija por cobro y socio', grupo: 'gastos', unidad: 'eurBase', filaExcel: 69 },
  { clave: 'comisionesCobroMes', etiqueta: 'Comisiones de cobro al mes', grupo: 'gastos', unidad: 'eurBase', filaExcel: 70 },
  { clave: 'ipcGastos', etiqueta: 'IPC anual de los gastos (se aplica cada enero)', grupo: 'gastos', unidad: 'pct' },

  // ---- Inversión
  { clave: 'invObra', etiqueta: 'Adecuación del local (obra)', grupo: 'inversion', unidad: 'eur', filaExcel: 73 },
  { clave: 'invMaquinaria', etiqueta: 'Maquinaria y equipamiento', grupo: 'inversion', unidad: 'eur', filaExcel: 74 },
  { clave: 'invClimatizacion', etiqueta: 'Climatización', grupo: 'inversion', unidad: 'eur', filaExcel: 75 },
  { clave: 'invDomotica', etiqueta: 'Domótica y control de accesos', grupo: 'inversion', unidad: 'eur', filaExcel: 76 },
  { clave: 'invProyecto', etiqueta: 'Proyecto técnico y licencia de actividad', grupo: 'inversion', unidad: 'eur', filaExcel: 77 },
  { clave: 'invMobiliario', etiqueta: 'Mobiliario, vestuarios y decoración', grupo: 'inversion', unidad: 'eur', filaExcel: 78 },
  { clave: 'invMarketingPreapertura', etiqueta: 'Marketing de preapertura (gasto del año 1)', grupo: 'inversion', unidad: 'eur', filaExcel: 79 },
  { clave: 'invConstitucion', etiqueta: 'Constitución de la sociedad (gasto del año 1)', grupo: 'inversion', unidad: 'eur', filaExcel: 80 },
  { clave: 'fianza', etiqueta: 'Fianza del local (no es gasto)', grupo: 'inversion', unidad: 'eurBase', filaExcel: 81 },
  { clave: 'colchonTesoreria', etiqueta: 'Colchón de tesorería deseado', grupo: 'inversion', unidad: 'eurBase', filaExcel: 82 },

  // ---- Amortización
  { clave: 'amortObra', etiqueta: 'Obra e instalaciones (años)', grupo: 'amortizacion', unidad: 'num', filaExcel: 85 },
  { clave: 'amortMaquinaria', etiqueta: 'Maquinaria y equipamiento deportivo (años)', grupo: 'amortizacion', unidad: 'num', filaExcel: 86 },
  { clave: 'amortResto', etiqueta: 'Climatización, domótica y mobiliario (años)', grupo: 'amortizacion', unidad: 'num', filaExcel: 87 },

  // ---- Deuda
  { clave: 'fondosPropios', etiqueta: 'Fondos propios (capital + aportación)', grupo: 'deuda', unidad: 'eurBase', filaExcel: 90 },
  { clave: 'prestamo', etiqueta: 'Préstamo bancario con aval de la SGR', grupo: 'deuda', unidad: 'eurBase', filaExcel: 91 },
  { clave: 'tipoInteres', etiqueta: 'Tipo de interés anual (Euríbor + 1,50 %)', grupo: 'deuda', unidad: 'pct', filaExcel: 92 },
  { clave: 'plazoMeses', etiqueta: 'Plazo total del préstamo (carencia incluida)', grupo: 'deuda', unidad: 'meses', filaExcel: 93 },
  { clave: 'carenciaMeses', etiqueta: 'Carencia de capital (solo intereses)', grupo: 'deuda', unidad: 'meses', filaExcel: 94 },
  { clave: 'comisionApertura', etiqueta: 'Comisión de apertura del banco', grupo: 'deuda', unidad: 'pct', filaExcel: 95 },
  { clave: 'comisionEstudioSgr', etiqueta: 'Comisión de estudio de Afín SGR', grupo: 'deuda', unidad: 'pct', filaExcel: 96 },
  { clave: 'comisionAvalSgr', etiqueta: 'Comisión anual del aval de Afín SGR (sobre el saldo vivo)', grupo: 'deuda', unidad: 'pct', filaExcel: 97 },
  { clave: 'participacionesSgr', etiqueta: 'Participaciones sociales de Afín SGR (recuperables)', grupo: 'deuda', unidad: 'pct', filaExcel: 98 },
  { clave: 'adelantoImporte', etiqueta: 'Amortización anticipada cada 6 meses', grupo: 'deuda', unidad: 'eurBase', filaExcel: 104 },
  { clave: 'adelantoPrimerMes', etiqueta: 'Primer mes con amortización anticipada', grupo: 'deuda', unidad: 'mesActividad', filaExcel: 105 },
  { clave: 'cajaMinima', etiqueta: 'Caja mínima que debe quedar tras un adelanto', grupo: 'deuda', unidad: 'eurBase', filaExcel: 106 },
  { clave: 'otrasFinanciaciones', etiqueta: 'Otras financiaciones (leasing, proveedor…)', grupo: 'deuda', unidad: 'objeto' },
  { clave: 'techoDeuda', etiqueta: 'Techo de deuda total viva', grupo: 'deuda', unidad: 'eurBase', ayuda: 'Capacidad de endeudamiento = techo − deuda viva.' },
  { clave: 'covenantDscr', etiqueta: 'Covenant del banco: DSCR mínimo', grupo: 'deuda', unidad: 'factor' },
  { clave: 'financiacionProveedor', etiqueta: 'Financiación de Fitness tech (Excel)', grupo: 'deuda', unidad: 'eurBase', filaExcel: 99, soloExcel: true },
  { clave: 'tipoProveedor', etiqueta: 'Tipo de la financiación de Fitness tech (Excel)', grupo: 'deuda', unidad: 'pct', filaExcel: 100, soloExcel: true },
  { clave: 'cuotaProveedor', etiqueta: 'Cuota de la financiación de Fitness tech (Excel)', grupo: 'deuda', unidad: 'eurBase', filaExcel: 101, soloExcel: true },

  // ---- Fiscalidad
  { clave: 'isTipoReducido', etiqueta: 'IS: tipo reducido (primer ejercicio con beneficio y el siguiente)', grupo: 'fiscalidad', unidad: 'pct' },
  { clave: 'isTipoGeneral', etiqueta: 'IS: tipo general', grupo: 'fiscalidad', unidad: 'pct', ayuda: 'Confirmar con la gestoría si aplica un tipo menor para empresas con cifra de negocio < 1 M€.' },
  { clave: 'isMesPago', etiqueta: 'IS: mes de pago (del año siguiente)', grupo: 'fiscalidad', unidad: 'mesNatural' },
  { clave: 'isDiaPago', etiqueta: 'IS: día de pago', grupo: 'fiscalidad', unidad: 'num' },
  { clave: 'pagoFraccionadoPct', etiqueta: 'Pagos fraccionados (modelo 202): % de la cuota del último ejercicio', grupo: 'fiscalidad', unidad: 'pct' },
  { clave: 'pagoFraccionadoMeses', etiqueta: 'Meses de los pagos fraccionados', grupo: 'fiscalidad', unidad: 'objeto' },
  { clave: 'retencionAlquiler', etiqueta: 'Retención sobre el alquiler (modelo 115)', grupo: 'fiscalidad', unidad: 'pct' },
  { clave: 'impSociedades', etiqueta: 'Impuesto de Sociedades (tipo único del Excel)', grupo: 'fiscalidad', unidad: 'pct', filaExcel: 7, soloExcel: true },

  // ---- Expansión
  { clave: 'expansion', etiqueta: 'Condiciones para la fecha de potencial expansión', grupo: 'expansion', unidad: 'objeto' },
];

export const CAMPO_POR_CLAVE = Object.fromEntries(CAMPOS.map((c) => [c.clave, c])) as Record<keyof Supuestos, DefCampo>;

import type { Reglas } from '../engine/modelo/tipos';

/** Reglas nuevas acordadas: título y explicación para la página "Supuestos y reglas". */
export const REGLAS_INFO: { clave: keyof Reglas; titulo: string; texto: string; grupo: Grupo }[] = [
  { clave: 'personasEnteras', grupo: 'socios', titulo: 'Personas enteras', texto: 'Altas, bajas y socios son personas: se redondean a enteros. El reparto conserva las altas de cada año y las bajas fraccionarias se acumulan al mes siguiente.' },
  { clave: 'estacionalidad', grupo: 'socios', titulo: 'Estacionalidad', texto: 'Reparte las altas y las bajas de cada año según los factores mensuales. El total anual de altas no cambia; el mes de apertura (preventa) queda fuera.' },
  { clave: 'confort', grupo: 'capacidad', titulo: 'Confort en hora punta', texto: 'Al acercarse al confort se frenan las altas; por encima, suben las bajas.' },
  { clave: 'migracionFundadores', grupo: 'socios', titulo: 'Migración gradual de fundadores', texto: 'Los fundadores mantienen su cuota hasta llegar al umbral de socios; después pasan poco a poco a la cuota estándar como "veteranos".' },
  { clave: 'matriculaPorNumeroAlta', grupo: 'precios', titulo: 'Matrícula por número de alta', texto: 'Desde la alta número N, todas las altas nuevas pagan matrícula (salvo en meses de campaña).' },
  { clave: 'preciosIpc', grupo: 'precios', titulo: 'Subida de la cuota con IPC', texto: 'Una vez al año, en el mes de revisión, solo si el IPC acumulado da para subir al menos el escalón mínimo; precio a ,99.' },
  { clave: 'gastosIpc', grupo: 'gastos', titulo: 'Gastos con IPC', texto: 'Los gastos suben con el IPC cada enero; el alquiler del tramo 2 se revisa por IPC cada año.' },
  { clave: 'alquilerConIvaYRetencion', grupo: 'gastos', titulo: 'Alquiler con IVA y retención', texto: 'Al casero se le paga base + IVA − 19 % de retención; la retención se ingresa a Hacienda cada trimestre (modelo 115).' },
  { clave: 'ivaTrimestral', grupo: 'fiscalidad', titulo: 'IVA trimestral (modelo 303)', texto: 'El IVA se liquida el mes siguiente a cada trimestre. La caja disponible descuenta lo devengado y aún no pagado.' },
  { clave: 'isCorregido', grupo: 'fiscalidad', titulo: 'Impuesto de Sociedades por año natural', texto: 'Tipo reducido el primer ejercicio con beneficio y el siguiente; después el general. Compensación de pérdidas y pago en julio del año siguiente.' },
  { clave: 'pagosFraccionados', grupo: 'fiscalidad', titulo: 'Pagos fraccionados del IS (modelo 202)', texto: 'Pagos a cuenta en abril, octubre y diciembre sobre la cuota del último ejercicio.' },
  { clave: 'preaperturaAGasto', grupo: 'inversion', titulo: 'Preapertura como gasto del año 1', texto: 'El marketing de preapertura y la constitución van a la cuenta de resultados del mes de apertura.' },
  { clave: 'funcionalSoloExternos', grupo: 'complementarios', titulo: 'Funcional: solo pagan los externos', texto: 'El funcional va incluido en el Premium; las plazas libres las ocupan externos que pagan la cuota de funcional.' },
];
