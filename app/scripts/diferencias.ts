/**
 * Genera FASE2-DIFERENCIAS.md: cómo cambia cada cifra del Excel al ir activando,
 * una a una, las reglas acordadas. Uso:  npx vite-node scripts/diferencias.ts
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import fixture from '../src/engine/__fixtures__/excel-original.json';
import { supuestosDesdeFilas } from '../src/engine/legacy/supuestos';
import { etiquetaMes } from '../src/engine/modelo/calendario';
import { proyectoDesdeExcel } from '../src/engine/modelo/defectos';
import { calcularTodo } from '../src/engine/modelo/indicadores';
import { REGLAS_EXCEL, type Reglas } from '../src/engine/modelo/tipos';

const PASOS: [keyof Reglas, string][] = [
  ['estacionalidad', 'Estacionalidad de altas y bajas (enero/septiembre arriba, verano abajo). El total anual de altas no cambia; cambia el reparto y, por tanto, los socios medios.'],
  ['confort', 'Confort al 75 % en hora punta (≈250 socios): freno de altas y más bajas por saturación. Con este plan no se llega a 225 socios, así que no actúa.'],
  ['migracionFundadores', 'Los fundadores conservan 39,99 € hasta que haya 150 socios (antes pasaban a la cuota estándar en el mes 13). Con este plan no se llega a 150: siguen a 39,99 €.'],
  ['matriculaPorNumeroAlta', 'Matrícula desde la alta nº 75 (antes: con 75 socios activos). Se cobra antes y a más gente.'],
  ['preciosIpc', 'Subida de la cuota estándar con IPC del 2 % en marzo, en escalones de ≥ 1 € a ,99: 45,99 € en marzo de 2029.'],
  ['gastosIpc', 'Gastos con IPC del 2,5 % cada enero; alquiler revisado por IPC cada año desde el tramo de 750 €.'],
  ['alquilerConIvaYRetencion', 'Alquiler: 650/750 € son base, se suma IVA (desgravable) y se retiene un 19 % que va a Hacienda (modelo 115).'],
  ['ivaTrimestral', 'IVA (303) trimestral: se paga el mes siguiente al trimestre. Los adelantos al banco respetan la caja disponible (descontando el IVA, las retenciones y el IS pendientes).'],
  ['isCorregido', 'IS por año natural: 15 % el primer ejercicio con beneficio y el siguiente, 25 % después; pago el 25 de julio del año siguiente.'],
  ['pagosFraccionados', 'Pagos fraccionados del IS (modelo 202) en abril, octubre y diciembre.'],
  ['preaperturaAGasto', 'Marketing de preapertura y constitución como gasto del mes 1 (antes no aparecían en resultados).'],
  ['personasEnteras', 'Altas, bajas y socios en personas enteras (el reparto conserva las altas de cada año).'],
  ['funcionalSoloExternos', 'Funcional: solo pagan los externos (módulo de entrenador apagado: sin efecto).'],
];

const legacy = supuestosDesdeFilas(fixture.supuestos);
const eur = (v: number) => Math.round(v).toLocaleString('es-ES');
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

function medir(reglas: Reglas) {
  const p = proyectoDesdeExcel(legacy, fixture.altasBase, reglas);
  const { r, ind } = calcularTodo(p);
  const S = r.s;
  const t = (serie: number[]) => sum(serie.slice(1, 37));
  const f = (m: number | null) => (m == null ? '—' : etiquetaMes(r.fechas[m]));
  return {
    socios36: S.socios[36],
    ingresos: t(S.ingresos),
    ebitda: t(S.ebitda),
    bai: t(S.bai),
    impuestos: -t(S.tIS),
    caja36: S.caja[36],
    deuda36: S.deuda[36],
    deudaCero: f(ind.mesDeudaCero),
    payback: f(ind.mesPayback),
    expansion: f(ind.mesExpansion),
  };
}

const filas: string[] = [];
let reglas: Reglas = { ...REGLAS_EXCEL };
let previo = medir(reglas);
const cab = '| Paso | Socios mes 36 | Ingresos 3 años | EBITDA 3 años | BAI 3 años | IS pagado 3 años | Caja mes 36 | Deuda mes 36 | Deuda cero | Payback | Expansión |';
const sep = '|---|---:|---:|---:|---:|---:|---:|---:|---|---|---|';
const fila = (nombre: string, x: ReturnType<typeof medir>) =>
  `| ${nombre} | ${x.socios36.toFixed(0)} | ${eur(x.ingresos)} | ${eur(x.ebitda)} | ${eur(x.bai)} | ${eur(x.impuestos)} | ${eur(x.caja36)} | ${eur(x.deuda36)} | ${x.deudaCero} | ${x.payback} | ${x.expansion} |`;
filas.push(fila('0. Excel original (36 meses ampliados a 120 con las altas del año 3)', previo));
const notas: string[] = [];
PASOS.forEach(([clave, texto], i) => {
  reglas = { ...reglas, [clave]: true };
  const x = medir(reglas);
  filas.push(fila(`${i + 1}. + ${clave}`, x));
  notas.push(`${i + 1}. **${clave}** — ${texto} Δ caja mes 36: **${eur(x.caja36 - previo.caja36)} €**; Δ BAI 3 años: **${eur(x.bai - previo.bai)} €**.`);
  previo = x;
});

const md = `# Fase 2 · Diferencias con el Excel, regla a regla

> Generado con \`npx vite-node scripts/diferencias.ts\`. Supuestos del Excel + valores por defecto acordados.
> Columnas "3 años" = meses 1–36 de actividad (como el Excel). Las fechas usan el horizonte de 10 años.
> Con todas las reglas apagadas, el motor nuevo da exactamente los números del Excel (test \`reglas-excel.test.ts\`).

${cab}
${sep}
${filas.join('\n')}

## Qué hace cada paso

${notas.join('\n')}
`;
const destino = fileURLToPath(new URL('../../FASE2-DIFERENCIAS.md', import.meta.url));
writeFileSync(destino, md);
console.log(md);
