/**
 * Con todas las reglas nuevas apagadas y 36 meses, el motor ampliado debe dar
 * los mismos números que el motor "Excel original" (que a su vez cuadra con el Excel).
 */
import { describe, expect, it } from 'vitest';
import fixture from '../__fixtures__/excel-original.json';
import { calcularLegacy, type MensualLegacy } from '../legacy/modelo';
import { supuestosDesdeFilas } from '../legacy/supuestos';
import { proyectoDesdeExcel } from './defectos';
import { calcular, type NombreSerie } from './motor';
import { REGLAS_EXCEL } from './tipos';

const legacySup = supuestosDesdeFilas(fixture.supuestos);
const L = calcularLegacy(legacySup, fixture.altasBase).mensual;
const p = proyectoDesdeExcel(legacySup, fixture.altasBase, REGLAS_EXCEL);
p.supuestos.horizonteMeses = 36;
p.plan.altas = p.plan.altas.slice(0, 37);
const N = calcular(p).s;

const pares: [NombreSerie, (m: MensualLegacy, i: number) => number][] = [
  ['altas', (m, i) => m.altasBrutas[i]],
  ['fundadores', (m, i) => m.fundadoresActivos[i]],
  ['estandar', (m, i) => m.estandarActivos[i]],
  ['socios', (m, i) => m.sociosActivos[i]],
  ['ingFundadores', (m, i) => m.ingCuotasFundadores[i]],
  ['ingEstandar', (m, i) => m.ingCuotasEstandar[i]],
  ['ingMatriculas', (m, i) => m.ingMatriculas[i]],
  ['ingresos', (m, i) => m.ingresos[i]],
  ['gAlquiler', (m, i) => m.gAlquiler[i]],
  ['gastos', (m, i) => m.gastos[i]],
  ['ebitda', (m, i) => m.ebitda[i]],
  ['gastosFinancieros', (m, i) => m.gastosFinancieros[i]],
  ['bai', (m, i) => m.bai[i]],
  ['pCuota', (m, i) => m.pCuota[i]],
  ['pSaldoFinal', (m, i) => m.pSaldoFinal[i]],
  ['servicioDeuda', (m, i) => m.totalCuotas[i]],
  ['tCobros', (m, i) => m.tCobros[i]],
  ['tPagosGastos', (m, i) => m.tPagosGastos[i]],
  ['tIva', (m, i) => m.tIvaNeto[i]],
  ['tIS', (m, i) => m.tPagoIS[i]],
  ['tAdelantos', (m, i) => m.tAmortAnticipada[i]],
  ['tFlujo', (m, i) => m.tFlujo[i]],
  ['caja', (m, i) => m.tSaldoCaja[i]],
  ['creditoIva', (m, i) => m.creditoIvaPendiente[i]],
];

describe('Motor ampliado con las reglas apagadas = Excel original', () => {
  for (const [serie, legacy] of pares) {
    it(serie, () => {
      for (let i = 0; i <= 36; i++) {
        expect(N[serie][i], `${serie}[${i}]`).toBeCloseTo(legacy(L, i), 6);
      }
    });
  }
});
