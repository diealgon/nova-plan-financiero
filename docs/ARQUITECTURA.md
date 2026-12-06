# NOVA Fitness · Plan financiero — Documento técnico

Para quien vaya a mantener la app o integrarla en NOVA One. Qué hace, cómo está montada y por dónde empezar.

- **Qué es:** app web que sustituye y amplía el Excel `Modelo-financiero_escenario-base.xlsx`: proyección a 10 años, indicadores, simulador y escenarios. Sin servidor ni usuarios.
- **Decisiones de negocio:** [PREGUNTAS.md](../PREGUNTAS.md) (Parte 1 = especificación acordada).
- **Plan por fases:** [PLAN-V1.md](../PLAN-V1.md).
- **Formato de datos:** [nova-json.md](nova-json.md).
- **Efecto de cada regla frente al Excel:** [FASE2-DIFERENCIAS.md](../FASE2-DIFERENCIAS.md).

## Puesta en marcha

Requisitos: Node 20 o superior.

```bash
cd app && npm install
```

```bash
npm run dev        # servidor de desarrollo en http://localhost:5173
```

```bash
npm test           # tests (motor, reglas, datos, exportación)
```

```bash
npm run build      # dist/index.html (un único fichero) y dist/artifact.html (versión para publicar en Claude)
```

`dist/index.html` lleva todo dentro (JS, CSS, logo y el proyecto inicial). Se abre con doble clic y funciona sin conexión.

## Stack

Vite + TypeScript + React 18 + Material UI 6 + Recharts + ExcelJS. Empaquetado en un único HTML con `vite-plugin-singlefile`. Tests con Vitest.

## Capas

```
app/src/
├── engine/          CÁLCULO (TypeScript puro, sin React ni navegador) ← lo que hay que llevarse a NOVA One
│   ├── legacy/      El Excel original fórmula a fórmula (36 meses). Referencia: cuadra al céntimo
│   ├── modelo/      Motor ampliado (120 meses, reglas activables) e indicadores
│   └── informes/    Filas de la cuenta de resultados, tesorería e IVA (las usan la UI y el Excel)
├── datos/           DATOS (sin React): formato nova.json, catálogo de supuestos, historial,
│                    variantes, importar/exportar Excel, guardar/abrir, almacén de estado
└── ui/              INTERFAZ (React + MUI): páginas, tema NOVA, gráficos
```

Dependencias solo hacia dentro: `ui → datos → engine`. El motor no sabe nada de la interfaz ni del navegador.

### engine/modelo: el cálculo

- `tipos.ts`: `Supuestos` (los del Excel + los nuevos), `Reglas` (interruptores) y `PlanMensual` (datos mes a mes).
- `motor.ts` → `calcular(proyecto): Resultado`. Recorre los meses en orden: socios → ingresos → gastos → EBITDA → préstamos → IVA y retenciones → tesorería → Impuesto de Sociedades → adelantos → caja. Devuelve unas 100 series mensuales (`Resultado.s`) más la inversión y el IS por ejercicio.
- `indicadores.ts` → `calcularTodo(proyecto)`: resultado + indicadores (DSCR, deuda neta/EBITDA, runway, payback, equilibrio, fechas clave, checklist de expansión), agrupación anual (`anos`, `agregar`) y semáforos (`semaforo`, `UMBRALES_DEFECTO`).
- `defectos.ts`: valores por defecto acordados y `proyectoDesdeExcel()`.
- `calendario.ts`: mes de actividad ↔ fecha natural.

**Reglas.** Cada regla nueva (estacionalidad, confort, migración de fundadores, IPC, IVA trimestral, IS corregido, personas enteras…) es un interruptor de `Reglas`. Con `REGLAS_EXCEL` y 36 meses el motor da los números del Excel original. Lo comprueba `reglas-excel.test.ts`, contra el motor `legacy/`, que a su vez cuadra celda a celda con el Excel (`legacy/paridad.test.ts`).

### datos/: el proyecto

- `archivo.ts`: tipo `ArchivoNova` (el `nova.json`), `crearArchivo`, `parsear` (valida y completa ficheros antiguos), `escenario(archivo, id)` (Presupuesto o Presupuesto + cambios de una variante) y `cambiar(...)`. Este último es inmutable y anota cada cambio en el historial con fecha, valor anterior y origen.
- `catalogo.ts`: etiqueta, grupo, unidad y ayuda de cada supuesto, y textos de las reglas. La página Supuestos y reglas y el Excel exportado se generan a partir de aquí.
- `almacen.ts`: estado de la app sin React (proyecto, escenario activo, sin guardar) con caché del cálculo por escenario. La UI se suscribe con `useSyncExternalStore`.
- `importarExcel.ts` / `exportarExcel.ts`: Excel de entrada (hoja Supuestos y altas) y de salida (Supuestos, Inversion, Mensual, Anual, IVA y una Mensual por variante; solo valores).
- `persistencia.ts`, `descargas.ts`: abrir y guardar (File System Access en Chrome/Edge, descarga en el resto, capacidad `downloads` cuando la app está publicada en Claude) y autoguardado en `localStorage`.
- `appConDatos.ts`: "Exportar app con mis datos". Copia el HTML al arrancar e incrusta el proyecto en `<script type="application/json" id="nova-proyecto">`.

## Integrar en NOVA One

1. **Motor:** copia `engine/` tal cual. No tiene dependencias. Entrada: un `Proyecto` (supuestos + reglas + plan). Salida: series mensuales e indicadores. Se puede ejecutar en el navegador o en el servidor (Node).
2. **Datos:** el `nova.json` es el modelo de datos persistible. En NOVA One se puede guardar el mismo JSON por centro, o normalizar `supuestos`, `plan`, `variantes` e `historial` en tablas.
3. **Reales (v2):** el formato reserva `reales`. Cada dato real llevará su origen (`manual` / `banco` / `nova-one` / `factura`). La idea es un adaptador por fuente:
   - **NOVA One:** socios, altas, bajas, cobros y accesos.
   - **ERP de facturas:** gastos con su id externo.
   - **CSV del banco:** el ejemplo está en `datos-ejemplo/`.

   El motor ya admite fijar meses: `plan.sociosObjetivo` y `plan.altasFijas`. La Previsión partirá de los reales.
4. **UI:** las páginas usan MUI con el tema de `ui/tema.ts` (colores de nova-one.es). Se pueden reutilizar o sustituir por los componentes de NOVA One. Lo importante está en `engine/` y `datos/`.

## Regenerar datos de referencia

```bash
python3 scripts/extract_excel_fixture.py ../Modelo-financiero_escenario-base.xlsx   # valores del Excel para el test de paridad (requiere openpyxl)
```

```bash
npx vite-node scripts/generar-proyecto-inicial.ts    # proyecto con el que arranca la app (desde el Excel)
```

```bash
npx vite-node scripts/diferencias.ts                 # FASE2-DIFERENCIAS.md
```

## Pendiente (v2 y siguientes)

Real y Seguimiento, Previsión que parte de los reales, Tesorería (mesa diaria) y Deuda, informe PDF para el banco, importación del CSV del banco y conexión con NOVA One y el ERP.
