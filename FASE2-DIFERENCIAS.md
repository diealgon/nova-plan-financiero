# Fase 2 · Diferencias con el Excel, regla a regla

> Generado con `npx vite-node scripts/diferencias.ts`. Supuestos del Excel + valores por defecto acordados.
> Columnas "3 años" = meses 1–36 de actividad (como el Excel). Las fechas usan el horizonte de 10 años.
> Con todas las reglas apagadas, el motor nuevo da exactamente los números del Excel (test `reglas-excel.test.ts`).

| Paso | Socios mes 36 | Ingresos 3 años | EBITDA 3 años | BAI 3 años | IS pagado 3 años | Caja mes 36 | Deuda mes 36 | Deuda cero | Payback | Expansión |
|---|---:|---:|---:|---:|---:|---:|---:|---|---|---|
| 0. Excel original (36 meses ampliados a 120 con las altas del año 3) | 117 | 142.179 | 109.840 | 68.476 | 5642 | 69.965 | 51.783 | ago-33 | jul-29 | — |
| 1. + estacionalidad | 119 | 140.707 | 108.369 | 66.918 | 5386 | 69.219 | 52.339 | ago-33 | jul-29 | — |
| 2. + confort | 119 | 140.707 | 108.369 | 66.918 | 5386 | 69.219 | 52.339 | ago-33 | jul-29 | — |
| 3. + migracionFundadores | 119 | 138.709 | 106.371 | 64.920 | 5227 | 67.380 | 52.339 | ago-33 | ago-29 | — |
| 4. + matriculaPorNumeroAlta | 119 | 138.914 | 106.576 | 65.125 | 5258 | 67.554 | 52.339 | ago-33 | ago-29 | — |
| 5. + preciosIpc | 119 | 139.783 | 107.445 | 65.994 | 5258 | 68.423 | 52.339 | ago-33 | ago-29 | ago-33 |
| 6. + gastosIpc | 119 | 139.783 | 106.586 | 65.136 | 5209 | 67.613 | 52.339 | ago-33 | ago-29 | ago-33 |
| 7. + alquilerConIvaYRetencion | 119 | 139.783 | 105.910 | 64.459 | 5209 | 66.936 | 52.339 | ago-33 | ago-29 | ago-33 |
| 8. + ivaTrimestral | 119 | 139.783 | 105.910 | 64.459 | 5209 | 68.646 | 52.339 | ago-33 | jul-29 | ago-33 |
| 9. + isCorregido | 119 | 139.783 | 105.910 | 64.459 | 4392 | 69.463 | 52.339 | ago-33 | ago-29 | ago-33 |
| 10. + pagosFraccionados | 119 | 139.783 | 105.910 | 64.459 | 6527 | 67.329 | 52.339 | ago-33 | ago-29 | ago-33 |
| 11. + preaperturaAGasto | 119 | 139.783 | 105.496 | 64.046 | 6465 | 67.391 | 52.339 | ago-33 | ago-29 | ago-33 |
| 12. + personasEnteras | 119 | 140.905 | 106.618 | 65.198 | 6621 | 68.187 | 52.143 | ago-33 | ago-29 | ago-33 |
| 13. + funcionalSoloExternos | 119 | 140.905 | 106.618 | 65.198 | 6621 | 68.187 | 52.143 | ago-33 | ago-29 | ago-33 |

## Qué hace cada paso

1. **estacionalidad** — Estacionalidad de altas y bajas (enero/septiembre arriba, verano abajo). El total anual de altas no cambia; cambia el reparto y, por tanto, los socios medios. Δ caja mes 36: **-747 €**; Δ BAI 3 años: **-1559 €**.
2. **confort** — Confort al 75 % en hora punta (≈250 socios): freno de altas y más bajas por saturación. Con este plan no se llega a 225 socios, así que no actúa. Δ caja mes 36: **0 €**; Δ BAI 3 años: **0 €**.
3. **migracionFundadores** — Los fundadores conservan 39,99 € hasta que haya 150 socios (antes pasaban a la cuota estándar en el mes 13). Con este plan no se llega a 150: siguen a 39,99 €. Δ caja mes 36: **-1839 €**; Δ BAI 3 años: **-1998 €**.
4. **matriculaPorNumeroAlta** — Matrícula desde la alta nº 75 (antes: con 75 socios activos). Se cobra antes y a más gente. Δ caja mes 36: **174 €**; Δ BAI 3 años: **205 €**.
5. **preciosIpc** — Subida de la cuota estándar con IPC del 2 % en marzo, en escalones de ≥ 1 € a ,99: 45,99 € en marzo de 2029. Δ caja mes 36: **869 €**; Δ BAI 3 años: **869 €**.
6. **gastosIpc** — Gastos con IPC del 2,5 % cada enero; alquiler revisado por IPC cada año desde el tramo de 750 €. Δ caja mes 36: **-810 €**; Δ BAI 3 años: **-858 €**.
7. **alquilerConIvaYRetencion** — Alquiler: 650/750 € son base, se suma IVA (desgravable) y se retiene un 19 % que va a Hacienda (modelo 115). Δ caja mes 36: **-677 €**; Δ BAI 3 años: **-677 €**.
8. **ivaTrimestral** — IVA (303) trimestral: se paga el mes siguiente al trimestre. Los adelantos al banco respetan la caja disponible (descontando el IVA, las retenciones y el IS pendientes). Δ caja mes 36: **1710 €**; Δ BAI 3 años: **0 €**.
9. **isCorregido** — IS por año natural: 15 % el primer ejercicio con beneficio y el siguiente, 25 % después; pago el 25 de julio del año siguiente. Δ caja mes 36: **817 €**; Δ BAI 3 años: **0 €**.
10. **pagosFraccionados** — Pagos fraccionados del IS (modelo 202) en abril, octubre y diciembre. Δ caja mes 36: **-2134 €**; Δ BAI 3 años: **0 €**.
11. **preaperturaAGasto** — Marketing de preapertura y constitución como gasto del mes 1 (antes no aparecían en resultados). Δ caja mes 36: **62 €**; Δ BAI 3 años: **-413 €**.
12. **personasEnteras** — Altas, bajas y socios en personas enteras (el reparto conserva las altas de cada año). Δ caja mes 36: **796 €**; Δ BAI 3 años: **1152 €**.
13. **funcionalSoloExternos** — Funcional: solo pagan los externos (módulo de entrenador apagado: sin efecto). Δ caja mes 36: **0 €**; Δ BAI 3 años: **0 €**.
