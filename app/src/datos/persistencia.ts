/**
 * Guardar y abrir en el navegador:
 * - Fichero de proyecto nova.json (File System Access API en Chrome/Edge: guarda encima
 *   del mismo fichero; en otros navegadores, descarga una copia).
 * - Autoguardado en el navegador (localStorage), por si se cierra la pestaña sin guardar.
 * Abrir acepta tanto nova.json como el Excel del modelo.
 */
import { parsear, serializar, type ArchivoNova } from './archivo';
import { importarExcel } from './importarExcel';

const CLAVE_AUTOGUARDADO = 'nova-plan-financiero:autoguardado';

// Tipos mínimos de la File System Access API (no están en lib.dom de todos los TS)
interface ManejadorFichero {
  name: string;
  getFile(): Promise<File>;
  createWritable(): Promise<{ write(d: Blob | string): Promise<void>; close(): Promise<void> }>;
}
type VentanaFS = Window & {
  showOpenFilePicker?: (o?: unknown) => Promise<ManejadorFichero[]>;
  showSaveFilePicker?: (o?: unknown) => Promise<ManejadorFichero>;
};
const w = (): VentanaFS | null => (typeof window === 'undefined' ? null : (window as VentanaFS));

export type Manejador = ManejadorFichero | null;

// ---------------- Autoguardado

export function autoguardar(a: ArchivoNova): boolean {
  try {
    localStorage.setItem(CLAVE_AUTOGUARDADO, serializar(a));
    return true;
  } catch {
    return false; // navegación privada, cuota llena…: la app sigue funcionando
  }
}

export function recuperarAutoguardado(): ArchivoNova | null {
  try {
    const t = localStorage.getItem(CLAVE_AUTOGUARDADO);
    return t ? parsear(t) : null;
  } catch {
    return null;
  }
}

export function borrarAutoguardado(): void {
  try {
    localStorage.removeItem(CLAVE_AUTOGUARDADO);
  } catch {
    /* sin almacenamiento */
  }
}

// ---------------- Abrir

export interface Abierto {
  archivo: ArchivoNova;
  manejador: Manejador; // null si viene de Excel o el navegador no permite reescribir
  nombre: string;
  avisos: string[];
}

export async function leerFichero(f: File): Promise<Omit<Abierto, 'manejador'>> {
  if (/\.xlsx$/i.test(f.name)) {
    const { archivo, avisos } = await importarExcel(await f.arrayBuffer(), f.name);
    return { archivo, nombre: f.name.replace(/\.xlsx$/i, '.json'), avisos };
  }
  return { archivo: parsear(await f.text()), nombre: f.name, avisos: [] };
}

function elegirConInput(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,.xlsx,application/json';
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.oncancel = () => resolve(null);
    input.click();
  });
}

const TIPOS = [
  { description: 'Proyecto NOVA o Excel del modelo', accept: { 'application/json': ['.json'],
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'] } },
];

/** Devuelve null si el usuario cancela. */
export async function abrir(): Promise<Abierto | null> {
  const v = w();
  if (v?.showOpenFilePicker) {
    try {
      const [h] = await v.showOpenFilePicker({ types: TIPOS, multiple: false });
      const r = await leerFichero(await h.getFile());
      return { ...r, manejador: /\.json$/i.test(h.name) ? h : null };
    } catch (e) {
      if ((e as DOMException)?.name === 'AbortError') return null;
      throw e;
    }
  }
  const f = await elegirConInput();
  return f ? { ...(await leerFichero(f)), manejador: null } : null;
}

// ---------------- Guardar

/** Guarda en el mismo fichero si hay manejador; si no, pide dónde o descarga. Devuelve el manejador usado. */
export async function guardar(a: ArchivoNova, manejador: Manejador, nombre = 'nova.json'): Promise<Manejador> {
  const blob = new Blob([serializar(a)], { type: 'application/json' });
  const v = w();
  let h = manejador;
  if (!h && v?.showSaveFilePicker) {
    try {
      h = await v.showSaveFilePicker({ suggestedName: nombre, types: [TIPOS[0]].map((t) => ({ ...t, accept: { 'application/json': ['.json'] } })) });
    } catch (e) {
      if ((e as DOMException)?.name === 'AbortError') return manejador;
      throw e;
    }
  }
  if (h) {
    const out = await h.createWritable();
    await out.write(blob);
    await out.close();
    return h;
  }
  if (enMarcoProtegido()) {
    throw new Error('En la versión publicada en Claude no se pueden descargar ficheros. Tus cambios quedan guardados en este navegador; para guardar nova.json, usa la app local (index.html).');
  }
  descargar(blob, nombre);
  return null;
}

/** La app está dentro de un marco (p. ej. publicada como artifact), donde las descargas están bloqueadas. */
export function enMarcoProtegido(): boolean {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    return true;
  }
}

export function descargar(blob: Blob, nombre: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
