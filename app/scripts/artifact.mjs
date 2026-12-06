// Convierte dist/index.html (documento completo) en dist/artifact.html para publicarlo
// como Artifact: sin <!doctype>/<html>/<head>/<body>, con título, metas, estilos y scripts.
import { readFileSync, writeFileSync } from 'node:fs';
const html = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');
const head = html.match(/<head>([\s\S]*?)<\/head>/i)[1];
const body = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)[1];
const keep = (re) => [...head.matchAll(re)].map((m) => m[0]).join('\n');
const out = [
  keep(/<title>[\s\S]*?<\/title>/gi),
  '<meta name="claude:viewport-fit-sides" content="cover">',
  '<style>html,body{background:#F5F7FA;color:#1A1A2E}</style>',
  keep(/<style[\s\S]*?<\/style>/gi),
  body.trim(),
  keep(/<script[\s\S]*?<\/script>/gi),
].join('\n')
  // U+FFFD literal (de librerías) → escape JS equivalente; Artifact lo rechaza como carácter perdido
  .replace(/\uFFFD/g, '\\uFFFD');
writeFileSync(new URL('../dist/artifact.html', import.meta.url), out);
console.log(`dist/artifact.html: ${(out.length / 1024).toFixed(0)} KB`);
