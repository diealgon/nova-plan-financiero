/**
 * Importa el Excel del plan financiero (formato de Modelo-financiero_escenario-base.xlsx):
 * supuestos (hoja Supuestos, columna C), notas (columna D), marca "a confirmar"
 * (fondo amarillo) y altas mensuales (hoja Mensual, fila 7).
 * Funciona en el navegador y en Node (recibe los bytes del fichero).
 */
import ExcelJS from 'exceljs';
import { FILA_SUPUESTO, type SupuestosLegacy } from '../engine/legacy/supuestos';
import { proyectoDesdeExcel } from '../engine/modelo/defectos';
import type { Supuestos } from '../engine/modelo/tipos';
import { crearArchivo, type ArchivoNova, type MetaSupuesto } from './archivo';

export interface ResultadoImportacion {
  archivo: ArchivoNova;
  avisos: string[];
}

const AMARILLO = /FFFF00$/i;

function numero(v: ExcelJS.CellValue): number | null {
  if (typeof v === 'number') return v;
  if (v && typeof v === 'object' && 'result' in v && typeof v.result === 'number') return v.result;
  return null;
}

function texto(v: ExcelJS.CellValue): string {
  if (v == null) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'object' && 'richText' in v) return v.richText.map((t) => t.text).join('');
  return String(v);
}

export async function importarExcel(bytes: ArrayBuffer | Uint8Array, nombreFichero = 'Excel'): Promise<ResultadoImportacion> {
  const wb = new ExcelJS.Workbook();
  // ExcelJS acepta ArrayBuffer/Buffer; en Node se le pasa un Buffer
  await wb.xlsx.load(bytes as ArrayBuffer);
  const sup = wb.getWorksheet('Supuestos');
  const men = wb.getWorksheet('Mensual');
  if (!sup || !men) throw new Error('El Excel no tiene las hojas "Supuestos" y "Mensual" del modelo.');

  const avisos: string[] = [];
  const legacy = {} as SupuestosLegacy;
  const meta: Partial<Record<keyof Supuestos, MetaSupuesto>> = {};
  for (const [campo, fila] of Object.entries(FILA_SUPUESTO) as [keyof SupuestosLegacy, number][]) {
    const celda = sup.getCell(`C${fila}`);
    const v = numero(celda.value);
    if (v == null) throw new Error(`Supuestos!C${fila} (${texto(sup.getCell(`B${fila}`).value) || campo}) no es un número.`);
    legacy[campo] = v;
    const fill = celda.fill as ExcelJS.FillPattern | undefined;
    const argb = fill?.type === 'pattern' ? fill.fgColor?.argb : undefined;
    const nota = texto(sup.getCell(`D${fila}`).value).trim();
    meta[campo] = { ...(nota ? { nota } : {}), estado: argb && AMARILLO.test(argb) ? 'a-confirmar' : 'confirmado' };
  }

  // Altas: fórmulas "=N*Supuestos!$C$30" (o números) desde la columna C (mes 1)
  const altas: number[] = [];
  for (let c = 3; ; c++) {
    const celda = men.getCell(7, c);
    if (celda.value == null || celda.value === '') break;
    const v = celda.value;
    let n: number | null = null;
    if (typeof v === 'number') n = v;
    else if (typeof v === 'object' && v && 'formula' in v) {
      const m = /^([\d.]+)\s*\*\s*Supuestos!\$?C\$?30$/.exec(String(v.formula));
      if (m) n = Number(m[1]);
      else if (typeof v.result === 'number') {
        n = v.result / (legacy.factorAltas || 1);
        avisos.push(`Mensual!${celda.address}: fórmula no reconocida; se usa su valor.`);
      }
    }
    if (n == null) throw new Error(`Mensual!${celda.address}: no se reconocen las altas del mes.`);
    altas.push(n);
  }
  if (altas.length !== 36) avisos.push(`Se esperaban 36 meses de altas y hay ${altas.length}.`);
  while (altas.length < 36) altas.push(altas[altas.length - 1] ?? 0);

  // Decisiones posteriores al Excel (respuestas de Víctor) que cambian el significado de algunos datos
  avisos.push('El alquiler (650/750 €) se toma como base sin IVA, según la respuesta de Víctor (D10).');
  if (legacy.financiacionProveedor > 0) avisos.push('Hay financiación de proveedor en el Excel: revísala en "Otras financiaciones".');

  const proyecto = proyectoDesdeExcel(legacy, altas.slice(0, 36));
  if (legacy.financiacionProveedor > 0) {
    proyecto.supuestos.otrasFinanciaciones.push({
      id: 'proveedor', nombre: 'Financiación del proveedor de maquinaria', activa: true, importe: legacy.financiacionProveedor,
      tipoAnual: legacy.tipoProveedor, plazoMeses: legacy.cuotaProveedor > 0 ? Math.ceil(legacy.financiacionProveedor / legacy.cuotaProveedor) : 12,
      carenciaMeses: 0, mesInicio: 0,
    });
  }
  return { archivo: crearArchivo(proyecto, { metaSupuestos: meta, origenExcel: nombreFichero }), avisos };
}
