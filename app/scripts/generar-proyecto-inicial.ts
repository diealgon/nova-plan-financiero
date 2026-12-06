/**
 * Genera src/datos/proyecto-inicial.json importando el Excel del modelo.
 * Es el proyecto con el que arranca la app la primera vez.
 * Uso:  npx vite-node scripts/generar-proyecto-inicial.ts [ruta/al/excel.xlsx]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serializar } from '../src/datos/archivo';
import { importarExcel } from '../src/datos/importarExcel';

const ruta = process.argv[2] ?? fileURLToPath(new URL('../../Modelo-financiero_escenario-base.xlsx', import.meta.url));
const { archivo, avisos } = await importarExcel(readFileSync(ruta), basename(ruta));
const destino = fileURLToPath(new URL('../src/datos/proyecto-inicial.json', import.meta.url));
writeFileSync(destino, serializar(archivo));
console.log(`OK -> ${destino}`);
avisos.forEach((a) => console.log(`Aviso: ${a}`));
