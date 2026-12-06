# NOVA Fitness · Plan financiero — Plan de implementación v1

> **Estado:** aprobado el 6/12/2026. ✅ Fase 1 (paridad con el Excel) · ✅ Fase 2 (motor ampliado + indicadores; ver [FASE2-DIFERENCIAS.md](FASE2-DIFERENCIAS.md)) · ✅ Fase 3 (datos; ver [docs/nova-json.md](docs/nova-json.md)) · ✅ Fase 4 (interfaz base: Supuestos y reglas, Plan mensual, Estacionalidad) · ✅ Fase 5 (Proyección e Indicadores) · ✅ Fase 6 (Simulador) · ✅ Fase 7 (exportar Excel, app con datos, nova.json; docs/ARQUITECTURA.md).
> Enlace de la app publicada: https://claude.ai/artifact/Ux4VC7xZYCHYoW7yA3qju3 (privado).
> Decisiones: informe PDF → v2; repositorio privado en GitHub (diealgon/nova-plan-financiero).
> La especificación está en [PREGUNTAS.md](PREGUNTAS.md) (Parte 1).

## Alcance de la v1

Páginas: **Supuestos y reglas · Plan mensual (+ Estacionalidad) · Proyección · Indicadores · Simulador**.
Escenarios en v1: **Presupuesto** + **variantes** (Pesimista y Estrés Euríbor 5,5 %, más las que crees). Real/Seguimiento, Tesorería y Deuda → v2.

## Entorno

- Carpeta `app/` dentro de NOVA. Node 20 y npm ya están instalados en tu Mac; no hace falta nada más.
- Vite + TypeScript + React + Material UI + ExcelJS + una librería de gráficos ligera. Test con Vitest.
- Resultado: `app/dist/index.html`, **un único fichero** que se abre con doble clic.

## Fases (con un punto de revisión al final de cada una)

| # | Fase | Qué se entrega | Revisas |
|---|---|---|---|
| 1 | **Motor en modo "Excel original"** | Motor TS que reproduce el Excel actual (36 meses, reglas antiguas). Test automático que compara **celda a celda** con los valores del Excel. | Que cuadra al céntimo. |
| 2 | **Motor ampliado** | Reglas acordadas activables: calendario real, 120 meses, estacionalidad, confort/saturación, migración de fundadores, precios con IPC, alquiler con IVA + retención, IVA trimestral, IS corregido + 202, otras financiaciones, caja disponible, indicadores y fecha de expansión. Tabla de **diferencias vs. el Excel explicada regla a regla**. | Que cada cambio de cifra tiene su porqué. |
| 3 | **Datos** | Modelo `nova.json` documentado; importar el Excel actual; abrir/guardar proyecto + autoguardado; historial de cambios por supuesto; variantes. | Importar tu Excel y ver los supuestos. |
| 4 | **Interfaz (base + 2 páginas)** | Estilo NOVA (logo, colores, tipografía), navegación, barra superior; **Supuestos y reglas** y **Plan mensual** con Estacionalidad. | Aspecto y usabilidad antes de seguir. |
| 5 | **Proyección + Indicadores** | Tablas mensual/anual (selector año natural/actividad) y dashboard por bloques con ★ y semáforos; vista móvil de Indicadores. | Los KPI y su lectura. |
| 6 | **Simulador** | Sliders verticales por mes (altas/socios, precio), slider global de gastos, atajos, actuar sobre Presupuesto/variante, "guardar como previsión". | Que se juegue con fluidez. |
| 7 | **Salidas** | Exportar Excel (5 hojas + una por escenario, formato del actual). Build en un único HTML. README técnico para Víctor (arquitectura, motor, modelo de datos, cómo integrarlo en NOVA One). | Abrir el Excel exportado. |

## Decisiones que necesito antes de empezar

1. **¿Apruebas este plan y este orden?**
2. **Informe PDF para el banco:** ¿entra en la v1 (fase 7) o en la v2? *Recomiendo v2*: tiene más sentido cuando haya datos reales.
3. **Control de versiones:** ¿inicializo un repositorio git local en `NOVA/`, para tener historial y facilitar el traspaso a Víctor? *Recomendado*; no se sube a ningún sitio.
