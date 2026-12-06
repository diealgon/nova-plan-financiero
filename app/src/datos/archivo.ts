/**
 * Formato del fichero de proyecto `nova.json` y operaciones sobre él:
 * crear, serializar, abrir (con validación y migración), variantes e historial.
 * Documentado en docs/nova-json.md.
 */
import { SUPUESTOS_NUEVOS_DEFECTO } from '../engine/modelo/defectos';
import { UMBRALES_DEFECTO, type UmbralesSemaforo } from '../engine/modelo/indicadores';
import { REGLAS_ACORDADAS, type PlanMensual, type Proyecto, type Reglas, type Supuestos } from '../engine/modelo/tipos';

export const VERSION_FORMATO = 1;

export type EstadoSupuesto = 'confirmado' | 'a-confirmar';

export interface MetaSupuesto {
  nota?: string; // origen / nota de negocio (columna D del Excel)
  estado?: EstadoSupuesto; // semáforo "editable / a confirmar" (fondo amarillo en el Excel)
}

export interface Cambio {
  fecha: string; // ISO
  escenario: string; // 'presupuesto' o id de variante
  campo: string; // ruta: "supuestos.cuotaEstandar", "plan.altas.14", "reglas.confort"…
  anterior: unknown;
  nuevo: unknown;
  origen: string; // p. ej. "Dato de Víctor 21/10/2026", "Importado del Excel", "Simulador"
}

/** Una variante guarda solo lo que cambia respecto al Presupuesto. */
export interface Variante {
  id: string;
  nombre: string;
  descripcion?: string;
  supuestos?: Partial<Supuestos>;
  reglas?: Partial<Reglas>;
  plan?: Partial<PlanMensual>;
}

export interface ArchivoNova {
  formato: 'nova-plan-financiero';
  version: number;
  meta: {
    nombre: string;
    creado: string;
    modificado: string;
    origenExcel?: string;
  };
  presupuesto: Proyecto & { congelado: boolean; congeladoEl?: string };
  variantes: Variante[];
  metaSupuestos: Partial<Record<keyof Supuestos, MetaSupuesto>>;
  umbrales: UmbralesSemaforo;
  historial: Cambio[];
  /** Reservado para la v2 (datos reales mes a mes con su origen). */
  reales: Record<string, unknown>;
}

const ahora = () => new Date().toISOString();

export const VARIANTES_INICIALES: Variante[] = [
  { id: 'pesimista', nombre: 'Pesimista', descripcion: 'Un 30 % menos de altas', supuestos: { factorAltas: 0.7 } },
  { id: 'estres-euribor', nombre: 'Estrés Euríbor 5,5 %', descripcion: 'Tipo del 5,5 % y aval al 2 %',
    supuestos: { tipoInteres: 0.055, comisionAvalSgr: 0.02 } },
];

export function crearArchivo(
  presupuesto: Proyecto,
  opciones: { nombre?: string; metaSupuestos?: ArchivoNova['metaSupuestos']; origenExcel?: string } = {},
): ArchivoNova {
  const t = ahora();
  return {
    formato: 'nova-plan-financiero',
    version: VERSION_FORMATO,
    meta: { nombre: opciones.nombre ?? 'NOVA Fitness · Plan financiero', creado: t, modificado: t, origenExcel: opciones.origenExcel },
    presupuesto: { ...structuredClone(presupuesto), congelado: false },
    variantes: structuredClone(VARIANTES_INICIALES),
    metaSupuestos: structuredClone(opciones.metaSupuestos ?? {}),
    umbrales: structuredClone(UMBRALES_DEFECTO),
    historial: [],
    reales: {},
  };
}

export function serializar(a: ArchivoNova): string {
  return JSON.stringify(a, null, 1);
}

export class ErrorArchivo extends Error {}

/**
 * Abre un nova.json: valida lo esencial y completa con los valores por defecto
 * cualquier campo que falte (ficheros de versiones anteriores de la app).
 */
export function parsear(texto: string): ArchivoNova {
  let d: Partial<ArchivoNova>;
  try {
    d = JSON.parse(texto);
  } catch {
    throw new ErrorArchivo('El fichero no es un JSON válido.');
  }
  if (d.formato !== 'nova-plan-financiero') throw new ErrorArchivo('No es un fichero de proyecto de NOVA (falta "formato").');
  if (typeof d.version !== 'number' || d.version > VERSION_FORMATO) {
    throw new ErrorArchivo(`Versión de fichero no soportada (${d.version}). Actualiza la app.`);
  }
  if (!d.presupuesto?.supuestos || !d.presupuesto.plan?.altas) throw new ErrorArchivo('Falta el presupuesto o su plan mensual.');

  const p = d.presupuesto;
  const supuestos = { ...structuredClone(SUPUESTOS_NUEVOS_DEFECTO), ...p.supuestos } as Supuestos;
  supuestos.expansion = { ...SUPUESTOS_NUEVOS_DEFECTO.expansion, ...p.supuestos.expansion };
  return {
    formato: 'nova-plan-financiero',
    version: VERSION_FORMATO,
    meta: { nombre: 'NOVA Fitness · Plan financiero', creado: ahora(), modificado: ahora(), ...d.meta },
    presupuesto: {
      supuestos,
      reglas: { ...REGLAS_ACORDADAS, ...p.reglas },
      plan: p.plan,
      congelado: p.congelado ?? false,
      congeladoEl: p.congeladoEl,
    },
    variantes: d.variantes ?? [],
    metaSupuestos: d.metaSupuestos ?? {},
    umbrales: { ...UMBRALES_DEFECTO, ...d.umbrales },
    historial: d.historial ?? [],
    reales: d.reales ?? {},
  };
}

/** Proyecto listo para el motor: Presupuesto o Presupuesto + cambios de una variante. */
export function escenario(a: ArchivoNova, varianteId?: string | null): Proyecto {
  const base: Proyecto = {
    supuestos: a.presupuesto.supuestos,
    reglas: a.presupuesto.reglas,
    plan: a.presupuesto.plan,
  };
  if (!varianteId || varianteId === 'presupuesto') return base;
  const v = a.variantes.find((x) => x.id === varianteId);
  if (!v) throw new ErrorArchivo(`No existe la variante "${varianteId}".`);
  return {
    supuestos: { ...base.supuestos, ...v.supuestos },
    reglas: { ...base.reglas, ...v.reglas },
    plan: { ...base.plan, ...v.plan },
  };
}

// ---------------- Cambios con historial (inmutables: devuelven un archivo nuevo)

function leer(obj: unknown, ruta: string[]): unknown {
  return ruta.reduce<unknown>((o, k) => (o == null ? undefined : (o as Record<string, unknown>)[k]), obj);
}

function escribir<T>(obj: T, ruta: string[], valor: unknown): T {
  if (ruta.length === 0) return valor as T;
  const [k, ...resto] = ruta;
  const actual = (obj ?? (/^\d+$/.test(k) ? [] : {})) as Record<string, unknown>;
  const copia = (Array.isArray(actual) ? [...actual] : { ...actual }) as Record<string, unknown>;
  copia[k] = escribir(actual[k], resto, valor);
  return copia as T;
}

/**
 * Cambia un valor del Presupuesto o de una variante y lo anota en el historial.
 * `campo` es una ruta con puntos relativa al escenario: "supuestos.cuotaEstandar", "plan.altas.14"…
 */
export function cambiar(a: ArchivoNova, escenarioId: string, campo: string, valor: unknown, origen: string): ArchivoNova {
  const ruta = campo.split('.');
  let anterior: unknown;
  let nuevo: ArchivoNova;
  if (escenarioId === 'presupuesto') {
    if (a.presupuesto.congelado) throw new ErrorArchivo('El Presupuesto está congelado: los cambios van a una variante o a la Previsión.');
    anterior = leer(a.presupuesto, ruta);
    nuevo = { ...a, presupuesto: escribir(a.presupuesto, ruta, valor) };
  } else {
    const i = a.variantes.findIndex((v) => v.id === escenarioId);
    if (i < 0) throw new ErrorArchivo(`No existe la variante "${escenarioId}".`);
    const efectivo = escenario(a, escenarioId);
    anterior = leer(efectivo, ruta);
    const variantes = [...a.variantes];
    let v = variantes[i];
    // Un mes del plan: la variante guarda la serie completa (copiada del escenario efectivo)
    if (ruta[0] === 'plan' && ruta.length >= 3 && v.plan?.[ruta[1] as keyof PlanMensual] === undefined) {
      const serie = (efectivo.plan as unknown as Record<string, unknown>)[ruta[1]];
      v = escribir(v, ['plan', ruta[1]], Array.isArray(serie) ? [...serie] : []);
    }
    variantes[i] = escribir(v, ruta, valor);
    nuevo = { ...a, variantes };
  }
  if (Object.is(anterior, valor)) return a;
  const t = ahora();
  return {
    ...nuevo,
    meta: { ...nuevo.meta, modificado: t },
    historial: [...a.historial, { fecha: t, escenario: escenarioId, campo, anterior, nuevo: valor, origen }],
  };
}

/** Cambia la nota o el estado ("a confirmar") de un supuesto. */
export function cambiarMeta(a: ArchivoNova, clave: keyof Supuestos, meta: MetaSupuesto, origen: string): ArchivoNova {
  const anterior = a.metaSupuestos[clave];
  const t = ahora();
  return {
    ...a,
    meta: { ...a.meta, modificado: t },
    metaSupuestos: { ...a.metaSupuestos, [clave]: { ...anterior, ...meta } },
    historial: [...a.historial, { fecha: t, escenario: 'presupuesto', campo: `meta.${String(clave)}`, anterior, nuevo: meta, origen }],
  };
}

export function historialDe(a: ArchivoNova, campo: string): Cambio[] {
  return a.historial.filter((c) => c.campo === campo || c.campo === `supuestos.${campo}`);
}

// ---------------- Variantes

const slug = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'variante';

export function crearVariante(a: ArchivoNova, nombre: string, desde?: string): ArchivoNova {
  let id = slug(nombre);
  for (let n = 2; a.variantes.some((v) => v.id === id); n++) id = `${slug(nombre)}-${n}`;
  const origen = desde ? a.variantes.find((v) => v.id === desde) : undefined;
  const v: Variante = { ...(origen ? structuredClone(origen) : {}), id, nombre };
  return { ...a, variantes: [...a.variantes, v], meta: { ...a.meta, modificado: ahora() } };
}

export function borrarVariante(a: ArchivoNova, id: string): ArchivoNova {
  return { ...a, variantes: a.variantes.filter((v) => v.id !== id), meta: { ...a.meta, modificado: ahora() } };
}

export function renombrarVariante(a: ArchivoNova, id: string, nombre: string): ArchivoNova {
  return { ...a, variantes: a.variantes.map((v) => (v.id === id ? { ...v, nombre } : v)), meta: { ...a.meta, modificado: ahora() } };
}

/** "Guardar como previsión" del simulador y otros: congela el Presupuesto como referencia. */
export function congelarPresupuesto(a: ArchivoNova): ArchivoNova {
  const t = ahora();
  return { ...a, presupuesto: { ...a.presupuesto, congelado: true, congeladoEl: t }, meta: { ...a.meta, modificado: t } };
}
