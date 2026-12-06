/**
 * Test de paridad: el motor "Excel original" debe reproducir celda a celda
 * los valores calculados del Excel (extraídos con scripts/extract_excel_fixture.py).
 */
import { describe, expect, it } from 'vitest';
import fixture from '../__fixtures__/excel-original.json';
import { legacyACeldas } from './celdas';
import { calcularLegacy } from './modelo';
import { supuestosDesdeFilas } from './supuestos';

const TOLERANCIA = 0.005; // medio céntimo

const resultado = calcularLegacy(supuestosDesdeFilas(fixture.supuestos), fixture.altasBase);
const celdas = legacyACeldas(resultado);
const esperado = fixture.expected as Record<string, Record<string, number>>;

describe('Paridad con el Excel original', () => {
  for (const hoja of ['Mensual', 'Anual', 'Inversion', 'IVA'] as const) {
    it(`hoja ${hoja}: todas las celdas numéricas coinciden`, () => {
      const fallos: string[] = [];
      let comparadas = 0;
      let maxDif = 0;
      for (const [celda, valor] of Object.entries(esperado[hoja])) {
        const v = celdas[hoja][celda];
        if (v === undefined) {
          fallos.push(`${celda}: falta (Excel ${valor})`);
          continue;
        }
        comparadas++;
        maxDif = Math.max(maxDif, Math.abs(v - valor));
        if (Math.abs(v - valor) > TOLERANCIA) fallos.push(`${celda}: motor ${v} ≠ Excel ${valor}`);
      }
      console.log(`${hoja}: ${comparadas} celdas comparadas, diferencia máxima ${maxDif.toExponential(2)}`);
      expect(comparadas).toBe(Object.keys(esperado[hoja]).length);
      expect(fallos, fallos.slice(0, 20).join('\n')).toEqual([]);
    });
  }

  it('supuestos calculados (C47, C50, C51)', () => {
    for (const c of ['C47', 'C50', 'C51']) {
      expect(celdas.Supuestos[c]).toBeCloseTo(esperado.Supuestos[c], 9);
    }
  });

  it('cifras clave del escenario base', () => {
    expect(resultado.inversion.superavit).toBeCloseTo(5110, 6);
    expect(resultado.anual.cajaFinAno[2]).toBeCloseTo(69965.42, 1);
    expect(resultado.anual.deudaFinAno[2]).toBeCloseTo(51782.86, 1);
  });
});

