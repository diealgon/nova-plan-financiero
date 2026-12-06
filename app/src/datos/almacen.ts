/**
 * Estado de la app (sin dependencias de React): el proyecto abierto, el escenario
 * activo, si hay cambios sin guardar, y el cálculo del escenario activo (en caché).
 * La interfaz se suscribe con `suscribir` (p. ej. useSyncExternalStore).
 */
import { calcularTodo } from '../engine/modelo/indicadores';
import type { Supuestos } from '../engine/modelo/tipos';
import {
  borrarVariante, cambiar, cambiarMeta, crearVariante, escenario, renombrarVariante, type ArchivoNova, type MetaSupuesto,
} from './archivo';
import { abrir, autoguardar, guardar, type Manejador } from './persistencia';

export interface Estado {
  archivo: ArchivoNova;
  escenarioActivo: string; // 'presupuesto' o id de variante
  manejador: Manejador;
  nombreFichero: string;
  sinGuardar: boolean;
  avisos: string[];
}

export function crearAlmacen(archivoInicial: ArchivoNova, opciones: { autoguardadoMs?: number } = {}) {
  let estado: Estado = {
    archivo: archivoInicial,
    escenarioActivo: 'presupuesto',
    manejador: null,
    nombreFichero: 'nova.json',
    sinGuardar: false,
    avisos: [],
  };
  const oyentes = new Set<() => void>();
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  let cache: { archivo: ArchivoNova; porEscenario: Map<string, ReturnType<typeof calcularTodo>> } | null = null;

  const emitir = () => oyentes.forEach((f) => f());
  const set = (parcial: Partial<Estado>, sucio = true) => {
    estado = { ...estado, ...parcial, sinGuardar: sucio ? true : parcial.sinGuardar ?? estado.sinGuardar };
    if (sucio) {
      clearTimeout(temporizador);
      temporizador = setTimeout(() => autoguardar(estado.archivo), opciones.autoguardadoMs ?? 500);
    }
    emitir();
  };

  return {
    obtener: () => estado,
    suscribir(f: () => void) {
      oyentes.add(f);
      return () => oyentes.delete(f);
    },

    /** Cálculo del escenario activo (se recalcula solo si cambia el proyecto o el escenario). */
    calculo() {
      return this.calculoDe(estado.escenarioActivo);
    },

    /** Cálculo de cualquier escenario (p. ej. el Presupuesto como referencia de los objetivos). */
    calculoDe(id: string) {
      if (!cache || cache.archivo !== estado.archivo) cache = { archivo: estado.archivo, porEscenario: new Map() };
      let v = cache.porEscenario.get(id);
      if (!v) {
        v = calcularTodo(escenario(estado.archivo, id));
        cache.porEscenario.set(id, v);
      }
      return v;
    },

    seleccionarEscenario(id: string) {
      escenario(estado.archivo, id); // valida que existe
      set({ escenarioActivo: id }, false);
    },
    cambiar(campo: string, valor: unknown, origen = 'Edición manual') {
      set({ archivo: cambiar(estado.archivo, estado.escenarioActivo, campo, valor, origen) });
    },
    cambiarMeta(clave: keyof Supuestos, meta: MetaSupuesto, origen = 'Edición manual') {
      set({ archivo: cambiarMeta(estado.archivo, clave, meta, origen) });
    },
    crearVariante(nombre: string, desde?: string) {
      const archivo = crearVariante(estado.archivo, nombre, desde);
      set({ archivo, escenarioActivo: archivo.variantes[archivo.variantes.length - 1].id });
    },
    renombrarVariante(id: string, nombre: string) {
      set({ archivo: renombrarVariante(estado.archivo, id, nombre) });
    },
    borrarVariante(id: string) {
      set({ archivo: borrarVariante(estado.archivo, id), escenarioActivo: estado.escenarioActivo === id ? 'presupuesto' : estado.escenarioActivo });
    },
    cerrarAvisos() {
      set({ avisos: [] }, false);
    },
    reemplazar(archivo: ArchivoNova, extra: Partial<Estado> = {}) {
      cache = null;
      set({ archivo, escenarioActivo: 'presupuesto', ...extra });
    },

    async abrir() {
      const r = await abrir();
      if (!r) return false;
      cache = null;
      estado = { ...estado, archivo: r.archivo, manejador: r.manejador, nombreFichero: r.nombre, escenarioActivo: 'presupuesto',
        avisos: r.avisos, sinGuardar: r.manejador === null };
      autoguardar(estado.archivo);
      emitir();
      return true;
    },
    async guardar() {
      const manejador = await guardar(estado.archivo, estado.manejador, estado.nombreFichero);
      set({ manejador, sinGuardar: false }, false);
    },
  };
}

export type Almacen = ReturnType<typeof crearAlmacen>;
