# NOVA Fitness · Plan financiero — Decisiones y preguntas

> Documento vivo. Parte 1 = **lo acordado** (especificación). Parte 2 = **preguntas abiertas**.
> Regla: **no se implementa nada hasta que estemos de acuerdo.**
> Fuentes: conversación con el propietario (5–6/12/2026) + respuestas de Víctor (PDF "Respuestas preguntas modelo financiero 5-12-2026", 34/34).

---

# PARTE 1 · ESPECIFICACIÓN ACORDADA

## 1. Origen: el Excel actual (`Modelo-financiero_escenario-base.xlsx`)

| Hoja | Qué hace |
|---|---|
| **Supuestos** | ~90 inputs con nota de origen: IVA/IS, capacidad, socios y cuotas, servicios complementarios, gastos, inversión, amortización contable, financiación, amortización anticipada. |
| **Inversion** | Usos y fuentes. Superávit de 5.110 €. |
| **Mensual** | Motor de 36 meses + mes 0: socios → ingresos → gastos → EBITDA → préstamos → adelantos → tesorería → crédito de IVA. |
| **Anual** | Cuenta de resultados de los años 1–3, IS, DSCR, deuda, caja y punto de equilibrio. |
| **IVA** | Desglose informativo. |

## 2. Principios

- **Usuario:** solo el propietario. Sin login, sin usuarios ni seguridad.
- **Todo parámetro es editable desde la app.** Nada fijo en el código. Los valores calculados (p. ej. la capacidad máxima) se muestran junto a sus supuestos y se pueden sobrescribir.
- **Cada supuesto** lleva su nota/origen, un semáforo "editable / a confirmar" e **historial de cambios** (fecha, valor anterior y origen, p. ej. "Dato de Víctor 21/10/2026").
- **La app manda; el Excel es solo exportación** (valores, mismo formato y hojas que el actual). Al empezar se **importa** el Excel actual una vez.
- **Idioma:** solo español.

## 3. Stack y arquitectura

- **Vite + TypeScript + React + Material UI**, compilado a **un único `index.html`** que se abre con doble clic y funciona offline. Node solo para desarrollar. Sin Docker.
- **Motor de cálculo propio** en TypeScript puro, sin dependencias de UI, validado contra los valores del Excel. Pensado para que **Víctor lo integre después en NOVA One**.
- **Persistencia:** fichero de proyecto **`nova.json`** + autoguardado en el navegador.
- **Capa de datos con adaptadores:** manual / JSON / CSV del banco (v2) / NOVA One (v3) / ERP de facturas (v3). Cada dato real guarda su origen (`manual` / `banco` / `nova-one` / `factura`). Las facturas guardan proveedor, nº, fecha e id externo del ERP. La conexión futura requerirá una API.
- **Fechas a nivel de día** en todos los movimientos, aunque las vistas sean mensuales.
- **Excel:** ExcelJS para importar y exportar.

## 4. Interfaz

**Estilo:** inspirado en nova-one.es; **solo modo claro**. Fondo `#F5F7FA`, texto `#1A1A2E`/`#0D0D12`; acento naranja en degradado `#FF5A22 → #FF7A1A → #FFB347` (botones `#C2410C → #F26B12`); secundario `#22C7FF → #477BFF → #7B00FF` para series y escenarios; fuente del sistema, titulares 800–900, botones en píldora, tarjetas redondeadas con sombra suave. Tono: tuteo, frases cortas.
**Nombre:** «NOVA Fitness · Plan financiero», con el **logo de NOVA Fitness**.
**Dispositivos:** escritorio para trabajar; móvil para consultar Indicadores y Tesorería.

| Página | Contenido | Versión |
|---|---|---|
| **Supuestos y reglas** | Valores únicos agrupados por tipología, cada uno con explicación y nota de negocio: Capacidad y ocupación · Socios y bajas · Política de precios · Ingresos complementarios · Gastos e IPC · Amortización contable · Deuda y adelantos · Otras financiaciones · Fiscalidad · Expansión · Umbrales de semáforos. | v1 |
| **Plan mensual** | Rejilla de 120 meses: altas, ajustes puntuales, campañas "sin matrícula", adelantos de deuda. Pestaña **Estacionalidad** (editar + analizar). Pestaña **Real** (v2): nunca sustituye al Presupuesto. | v1 (Real en v2) |
| **Proyección** | Cuenta de resultados, tesorería e IVA, mensual y anual, para auditar. | v1 |
| **Indicadores** | Todos los KPI agrupados por naturaleza; los ★ destacados. Selector Presupuesto / Real / Previsión. | v1 |
| **Simulador** | Sliders verticales por mes (altas/socios y precio) + slider global de gastos; resultados en vivo. | v1 |
| **Seguimiento** | Real vs. Presupuesto vs. Previsión, con desviaciones (solo compara). | v2 |
| **Tesorería** | Mesa de tesorería (hoy, saldo a 30/60/90 días) + cash flow previsional; caja en banco vs. caja disponible. | v2 |
| **Deuda** | Cuadro del préstamo, adelantos, simulador, otras financiaciones. | v2 |
| *(conexión NOVA One / ERP)* | | v3 |

**Barra superior:** escenario activo, variante, abrir/guardar `nova.json`, importar Excel, exportar Excel, **informe PDF**.

## 5. Escenarios

- **Presupuesto:** el plan inicial, congelado. Es la referencia de los objetivos.
- **Real:** v1 sin datos; v2 tecleado + **importación de CSV del banco**; v3 NOVA One + ERP.
- **Previsión:** parte automáticamente de los reales del último mes cerrado y aplica las reglas; admite ajustes manuales y guardar lo probado en el Simulador.
- **Variantes de simulación** con nombre, libres + dos ya creadas: **Pesimista** (altas ×0,7) y **Estrés Euríbor 5,5 %** (y aval al 2 %).

## 6. Reglas del modelo

**Calendario y horizonte**
- Apertura en **marzo de 2027** (editable); los meses de obra/preventa van antes. Horizonte de **10 años** (120 meses).
- **Ejercicio fiscal = año natural.**

**Capacidad y ocupación**
- Capacidad máxima calculada (≈ 333 socios) a partir de aforo, franjas, visitas y hora punta.
- **Confort en hora punta = 75 %** (≈ 250 socios). Las altas se frenan al acercarse; por encima, el churn sube (+1 punto por cada 10 % de exceso). Todo editable.

**Socios y bajas**
- Altas del Plan mensual (35 fundadores en el mes de apertura). Años 4–10: altas del último año + reglas.
- **Estacionalidad** (media = 1; se aplica a todas las altas manteniendo el total anual, **excepto el mes de apertura**):

  | | Ene | Feb | Mar | Abr | May | Jun | Jul | Ago | Sep | Oct | Nov | Dic |
  |---|---|---|---|---|---|---|---|---|---|---|---|---|
  | Altas | 1,6 | 1,1 | 1,0 | 1,1 | 1,2 | 0,9 | 0,5 | 0,4 | 1,6 | 1,2 | 0,8 | 0,6 |
  | Bajas | 0,8 | 0,9 | 0,9 | 0,9 | 0,9 | 1,2 | 1,5 | 1,6 | 1,0 | 0,8 | 0,8 | 0,7 |

  Nota visible: propósitos de Año Nuevo, vuelta al curso, operación bikini, despiste de verano, Navidad floja.
- **Fundadores:** migración gradual a la cuota estándar cuando los socios activos llegan a **150**, a razón del **10 %** de los fundadores restantes al mes (o desde una fecha fija).
- **Churn:** fundadores 1 % · veteranos (fundadores migrados) 2 % · estándar 4 %.

**Política de precios**
- Cuota estándar de 44,99 € y de fundador de 39,99 € (IVA incluido); descuento medio por bonos del 3 %.
- **Matrícula de 25 € desde la alta nº 75**; se quita por campañas (marca mensual).
- **Subida anual:** el IPC se acumula y solo se sube si da **≥ 1 €**, redondeando a ,99; **en marzo** (editable); interruptor para congelar. Nota visible: *"No revisar en enero ni septiembre (ofertas); antes del verano hay churn → marzo-abril."*
- Slider de precio del Simulador: **por mes, solo sobre la cuota estándar**.

**Ingresos complementarios**
- Plan Premium (10 % de socios, 14,99 €). Entrenadores colaboradores (2 × 150 € + IVA).
- **Módulo entrenador** (activable: interruptor + mes de inicio): salario + Seguridad Social; **funcional incluido en el Premium**, solo pagan los **externos**; **entrenamiento personal** como ingreso aparte por sesión (25 €), con nº de sesiones/mes editable.

**Gastos**
- Estructurales; IPC del ~2,5 % anual. En el Simulador, **solo un slider global ± %**.
- **Alquiler:** 30 meses gratis; luego **650 € y 750 € de base + 21 % de IVA**, con **retención del 19 %** (al casero se le paga el neto; la retención va a Hacienda cada trimestre, modelo 115). Revisión anual por IPC; tramos parametrizados.
- Marketing de preapertura y constitución → **gasto del año 1**.

**Inversión y amortización contable**
- Obra 10 años; maquinaria 8; climatización, domótica y mobiliario 8.

**Deuda**
- Préstamo SGR de 95.000 €, 4,45 %, 120 meses con 24 de carencia.
- **Comisión del aval sobre el saldo vivo** (baja con los adelantos).
- Adelantos de 6.000 € cada 6 meses, respetando la caja mínima de 5.000 €.
- **Otras financiaciones** genéricas y activables (importe, tipo, plazo, carencia; sustituye a "Fitness tech"): cuentan en la deuda y en el techo.
- **Techo de deuda total viva = 95.000 €** (editable). Capacidad disponible = techo − deuda viva.
- **Covenant del banco: DSCR ≥ 1,2.**

**Fiscalidad**
- **IVA:** modelo 303 **trimestral** (20 de abril, julio y octubre; 30 de enero). El IVA de la inversión se compensa.
- **IS:** 15 % en el primer ejercicio con base positiva y el siguiente; luego el tipo general (25 % por defecto; **confirmar con la gestoría** si aplica el tipo de empresas < 1 M€). Compensación de bases negativas. **Pago el 25 de julio del año siguiente** (editable). Estrategia: que el año 1 no dé beneficio; la app muestra en qué ejercicios cae el 15 %.
- Tesorería: **caja en banco** y **caja disponible** (= caja − IVA devengado pendiente − retenciones pendientes − IS devengado). El runway y las alertas usan la disponible.

**Expansión (meta, no se aborda)**
- Solo un indicador: **"Fecha de potencial expansión = mm-aaaa"** (la fecha más temprana según lo real + la Previsión) + checklist de condiciones: 1.º **libre de deuda**, cash flow positivo, beneficio, **estable** (socios de los últimos 12 meses con caída ≤ 5 % sobre su media, descontando la estacionalidad; ingresos de los últimos 12 meses ≥ los de los 12 anteriores), capacidad de endeudamiento ≥ préstamo necesario, DSCR de 12 meses ≥ 1,5, Deuda neta/EBITDA ≤ 3, colchón ≥ 3 meses, ≥ 12 meses seguidos en positivo. Todo editable.

## 7. Indicadores (★ = destacados)

| Bloque | Indicador |
|---|---|
| **Actividad** | ★ Socios activos · altas, bajas, churn % · vida media y LTV · ★ ocupación (y en hora punta) · mix fundadores/veteranos/estándar, % Premium · fundadores restantes · visitas (manual en v1; NOVA One en v3) |
| **Cumplimiento** (vs. Presupuesto) | ★ Socios real vs. objetivo · ★ precio medio (ARPU) real vs. objetivo · ingresos con desviación descompuesta en efecto volumen y efecto precio |
| **Gastos** | Real vs. presupuesto por partida · gasto por socio · gastos / ingresos |
| **Rentabilidad** | ★ EBITDA y margen · resultado neto mensual y acumulado · ★ **punto de equilibrio**: (a) contable, (b) de caja y (c) mes de resultado positivo / mes en que el acumulado deja de ser negativo, con margen de seguridad · ROI, ROE · ★ **payback** (% recuperado + fecha) |
| **Liquidez / Tesorería** | ★ Caja (en banco / disponible) · ★ **runway** · flujo de caja libre · crédito de IVA pendiente |
| **Endeudamiento** (con evolución) | ★ Deuda viva y deuda neta · ★ DSCR (covenant 1,2) · Deuda neta/EBITDA de 12 meses · deuda / fondos propios · EBITDA / intereses · ★ % devuelto + **fecha de deuda cero** (con y sin adelantos) · capacidad de endeudamiento disponible |
| **Expansión (meta)** | ★ Fecha de potencial expansión + checklist |

**Semáforos** (verde / ámbar / rojo, editables): DSCR ≥1,5 / 1,2–1,5 / <1,2 · Deuda neta/EBITDA ≤3 / 3–4 / >4 · Runway ≥6 / 3–6 / <3 meses · Ocupación en hora punta 60–75 % / 75–85 % / >85 % o <30 % · Cumplimiento ≥100 % / 90–100 % / <90 % · Margen EBITDA ≥30 % / 15–30 % / <15 % · Gasto vs. presupuesto ≤100 % / 100–110 % / >110 %.

## 8. Simulador (sliders; antes "Hipótesis")

- Clientes por mes con **modo "altas" (por defecto)** o "socios". Precio por mes (cuota estándar). Gastos: slider global ± %.
- Actúan **por defecto sobre la Previsión**, con opción de usar el Presupuesto. Botón **"guardar como previsión"**.
- Atajos: aplicar a los meses siguientes, suavizar, restablecer.

## 9. Entregables

- Excel exportado (valores, formato y hojas como el actual; ver P2).
- **Informe PDF de 2–3 páginas** para el banco o la SGR: KPIs, gráficos, cuenta de resultados anual y deuda.
- `nova.json` del proyecto.

---

# PARTE 2 · PREGUNTAS ABIERTAS

- [x] **P1.** → Resuelto (6/12/2026): el Excel estaba en Descargas, idéntico al original. Copiado a la carpeta del proyecto.
  - (original) **El Excel ya no está en la carpeta.** Solo quedan este fichero y el PDF de respuestas. Lo necesito para validar que el motor da los mismos números y como plantilla del Excel exportado (mismo formato). ¿Lo vuelves a dejar aquí? (El PDF de Víctor viene de `D:/NOVA ONE BUSINESS SL/carpeta-banco/02_Modelo-financiero/`; quizá esté allí la versión buena.)
- [x] **P2.** → Sí: las mismas 5 hojas con su formato (Mensual de 120 columnas con fecha, Anual de 10 ejercicios, Supuestos ampliada) **+ una hoja Mensual por escenario** (Presupuesto / Real / Previsión).
  - (original) **Excel exportado "mismas hojas y formato", pero el modelo crece** (120 meses, años naturales, estacionalidad, escenarios). Propuesta: las mismas 5 hojas con su formato; **Mensual** ampliada a 120 columnas con la fecha (mmm-aa); **Anual** con 10 ejercicios naturales; **Supuestos** con los nuevos parámetros. Opcionalmente, una hoja extra por escenario (Presupuesto / Real / Previsión).
- [x] **P3.** → **Selector** año natural / año de actividad, con **año natural por defecto** (en la app, en la hoja Anual exportada y en el informe PDF).
  - (original) **Año natural vs. año de actividad.** Con apertura en marzo, el ejercicio 2027 tiene 10 meses. ¿La hoja Anual y los KPI anuales van por **año natural** (cuadra con el IS y el banco), por año de actividad, o con un selector?
- [x] **P4.** → **Sí, se incluyen** los pagos fraccionados del IS (modelo 202: abril, octubre y diciembre), activables, con fechas y % editables.
- [x] **P5.** → El logo **se toma de nova-one.es** (símbolo de llama en degradado naranja `#FF5A22 → #FF7A1A → #FFB347`, SVG), acompañado del texto «NOVA Fitness · Plan financiero».
- [x] **P7.** → Banco del préstamo: desconocido (el Excel solo cita "el banco" y el aval de Afín SGR). Se ha generado un **extracto de ejemplo** con el formato típico de exportación CSV de la banca española (`;` como separador, coma decimal, fechas dd/mm/aaaa, columnas Fecha · Fecha valor · Movimiento · Más datos · Importe · Saldo): [datos-ejemplo/extracto-banco-ejemplo.csv](datos-ejemplo/extracto-banco-ejemplo.csv). Son 3 meses (mar–may 2027) coherentes con el plan: remesas SEPA, devoluciones, suministros, cuota del préstamo en carencia, comisión del aval, entrenadores colaboradores. El importador (v2) admitirá mapear columnas y, más adelante, el estándar bancario **Norma 43 (AEB/CSB 43)**.
  - (original P4) **Pagos fraccionados del IS (modelo 202).** Las empresas nuevas suelen no tenerlos los primeros años, pero luego sí (abril, octubre, diciembre). ¿Los incluimos (activables) o lo confirma la gestoría?
- [ ] **P5. Logo de NOVA Fitness:** ¿me pasas el fichero (SVG o PNG)?
- [x] **P6.** → **Calculado:** plazas de funcional × ocupación − plazas usadas por socios Premium = plazas para externos (60 €/mes). Nuevo parámetro editable: % de Premium que hace funcional.
  - (original) **Funcional para externos:** ¿cuántos externos? Propuesta: plazas de funcional × ocupación − plazas usadas por socios Premium = plazas para externos, que pagan 60 €. ¿O un nº de externos fijo editable?
- [ ] **P7 (para v2, no urgente).** CSV del banco: ¿qué banco? Un extracto de ejemplo ayudaría a preparar la importación.
