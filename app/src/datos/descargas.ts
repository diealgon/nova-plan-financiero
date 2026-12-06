/**
 * Ofrecer un fichero generado por la app:
 * - Publicada en Claude: a través de la capacidad "downloads" del visor (pide confirmación).
 * - En local (index.html o servidor): descarga normal del navegador.
 */
type Descargas = { save(r: { filename: string; data: Blob | string }): Promise<{ status: string }> };
type ClaudeVisor = { use(nombre: string): Promise<unknown> };

export function enMarco(): boolean {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    return true;
  }
}

async function capacidadDescargas(): Promise<Descargas | null> {
  const claude = (window as unknown as { claude?: ClaudeVisor }).claude;
  if (!claude?.use) return null;
  try {
    return (await claude.use('downloads')) as Descargas | null;
  } catch {
    return null;
  }
}

/** Devuelve true si se guardó/descargó; false si el usuario lo rechazó. */
export async function ofrecerFichero(nombre: string, datos: Blob | string, tipo = 'application/octet-stream'): Promise<boolean> {
  const blob = typeof datos === 'string' ? new Blob([datos], { type: tipo }) : datos;
  const d = await capacidadDescargas();
  if (d) {
    try {
      await d.save({ filename: nombre, data: blob });
      return true;
    } catch (e) {
      const code = (e as { code?: string })?.code;
      if (code === 'declined') return false;
      if (code === 'rate_limited') throw new Error('Ya hay una descarga pendiente de confirmar. Inténtalo en unos segundos.');
      if (code === 'host_unavailable') throw new Error('Esta app de Claude no puede guardar ficheros. Abre el enlace en un navegador o en el ordenador.');
      throw new Error('No se ha podido descargar el fichero aquí. Usa la app local (index.html).');
    }
  }
  if (enMarco()) throw new Error('No se pueden descargar ficheros en esta vista. Usa la app local (index.html).');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return true;
}
