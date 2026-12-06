/**
 * "Exportar app con mis datos": genera un único HTML que lleva dentro el proyecto
 * actual. Quien lo abra ve exactamente lo mismo, sin tener que abrir un nova.json.
 *
 * Se apoya en una copia del HTML de la propia app tomada al arrancar (antes de que
 * React pinte nada) y en un bloque <script type="application/json" id="nova-proyecto">.
 */
import { parsear, serializar, type ArchivoNova } from './archivo';

const ID = 'nova-proyecto';

/** Copia del documento tal como se cargó. Debe importarse antes que nada en main.tsx. */
export const HTML_ORIGINAL: string =
  typeof document !== 'undefined' ? `<!doctype html>\n${document.documentElement.outerHTML}` : '';

/** Proyecto incrustado en este HTML (si lo hay). */
export function proyectoIncrustado(): ArchivoNova | null {
  try {
    const t = document.getElementById(ID)?.textContent;
    return t ? parsear(t) : null;
  } catch {
    return null;
  }
}

export function htmlConDatos(a: ArchivoNova, base = HTML_ORIGINAL): string {
  if (!base) throw new Error('No se ha podido copiar la app. Recarga la página e inténtalo de nuevo.');
  const json = serializar(a).replace(/</g, '\\u003c');
  const bloque = `<script type="application/json" id="${ID}">${json}</script>`;
  let html = base
    .replace(new RegExp(`<script[^>]*id="${ID}"[^>]*>[\\s\\S]*?</script>`, 'g'), '')
    // nada externo ni políticas del visor: el fichero debe funcionar solo
    .replace(/<script[^>]*\ssrc=["'][^"']*["'][^>]*>\s*<\/script>/gi, '')
    .replace(/<meta[^>]*http-equiv=["']?content-security-policy["']?[^>]*>/gi, '');
  html = /<body[^>]*>/i.test(html) ? html.replace(/<body[^>]*>/i, (b) => `${b}${bloque}`) : bloque + html;
  return html;
}
