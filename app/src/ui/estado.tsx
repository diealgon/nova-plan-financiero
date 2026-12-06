/** Conecta el almacén (sin React) con los componentes. */
import { createContext, useContext, useSyncExternalStore, type ReactNode } from 'react';
import type { Almacen } from '../datos/almacen';

const Ctx = createContext<Almacen | null>(null);

export function ProveedorAlmacen({ almacen, children }: { almacen: Almacen; children: ReactNode }) {
  return <Ctx.Provider value={almacen}>{children}</Ctx.Provider>;
}

export function useAlmacen() {
  const al = useContext(Ctx);
  if (!al) throw new Error('Falta ProveedorAlmacen');
  const estado = useSyncExternalStore(al.suscribir, al.obtener);
  return { al, estado };
}

/** Cálculo del escenario activo (memorizado en el almacén). */
export function useCalculo() {
  const { al, estado } = useAlmacen();
  void estado; // re-render al cambiar
  return al.calculo();
}
