// Convierte dist/index.html (documento completo) en dist/artifact.html para publicarlo
// como Artifact: sin <!doctype>/<html>/<head>/<body>, con título, metas, estilos y el script.
// Se localiza el script por posición (el JS contiene textos como "<body" que confundirían a una regex).
import { readFileSync, writeFileSync } from 'node:fs';
const html = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');
const iniScript = html.indexOf('<script type="module"');
const finScript = html.lastIndexOf('</script>') + '</script>'.length;
const script = html.slice(iniScript, finScript);
const cabeza = html.slice(0, iniScript);
const resto = html.slice(finScript);
const titulo = (cabeza.match(/<title>[\s\S]*?<\/title>/i) ?? [''])[0];
const estilos = [...cabeza.matchAll(/<style[\s\S]*?<\/style>/gi), ...resto.matchAll(/<style[\s\S]*?<\/style>/gi)].map((m) => m[0]).join('\n');
const cuerpo = (resto.match(/<body[^>]*>([\s\S]*?)<\/body>/i) ?? ['', '<div id="root"></div>'])[1].trim();
const out = [
  titulo,
  '<meta name="claude:viewport-fit-sides" content="cover">',
  '<style>html,body{background:#F5F7FA;color:#1A1A2E}</style>',
  estilos,
  cuerpo,
  script,
].join('\n')
  // U+FFFD literal (de librerías) → escape JS equivalente; Artifact lo rechaza como carácter perdido
  .replace(/�/g, '\\uFFFD');
writeFileSync(new URL('../dist/artifact.html', import.meta.url), out);
console.log(`dist/artifact.html: ${(out.length / 1024).toFixed(0)} KB`);
