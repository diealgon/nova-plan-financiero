# Formato del fichero de proyecto `nova.json`

Es el fichero en el que la app guarda todo el proyecto. Es texto JSON legible, se puede mandar por email y versionar. Lo definen `app/src/datos/archivo.ts` (tipos y operaciones) y `app/src/datos/catalogo.ts` (descripción de cada supuesto).

## Estructura

```jsonc
{
  "formato": "nova-plan-financiero",   // identifica el fichero
  "version": 1,                         // versión del formato (la app migra ficheros antiguos)
  "meta": { "nombre": "...", "creado": "ISO", "modificado": "ISO", "origenExcel": "Modelo-...xlsx" },

  "presupuesto": {                      // el plan inicial (referencia de los objetivos)
    "supuestos": { ... },               // valores únicos: ver catalogo.ts (etiqueta, grupo, unidad, ayuda)
    "reglas":    { "estacionalidad": true, ... },  // interruptores de las reglas nuevas (false = como el Excel)
    "plan": {                           // datos mes a mes; índice = mes de actividad (0 = preapertura)
      "altas": [0, 35, 10, ...],        // 121 posiciones (120 meses)
      "sociosObjetivo": [],             // opcional: modo "socios" del simulador
      "precioEstandar": [],             // opcional: cuota estándar fijada a mano en un mes
      "sinMatricula": [],               // opcional: campañas sin matrícula
      "gastoExtraBase": [],             // opcional: gastos puntuales (base, con IVA)
      "adelantoExtra": [],              // opcional: amortizaciones anticipadas adicionales
      "factorGastos": 1                 // slider global de gastos
    },
    "congelado": false                  // al congelarlo, los cambios van a variantes / previsión
  },

  "variantes": [                        // solo guardan lo que cambia respecto al presupuesto
    { "id": "pesimista", "nombre": "Pesimista", "supuestos": { "factorAltas": 0.7 } },
    { "id": "estres-euribor", "nombre": "Estrés Euríbor 5,5 %", "supuestos": { "tipoInteres": 0.055, "comisionAvalSgr": 0.02 } }
  ],

  "metaSupuestos": {                    // nota/origen y semáforo de cada supuesto
    "tipoInteres": { "nota": "Oferta del banco (19/10/2026)…", "estado": "a-confirmar" }
  },

  "umbrales": { "dscr": [1.5, 1.2], ... },   // semáforos (verde / ámbar)

  "historial": [                        // cada cambio: fecha, escenario, campo, valor anterior y nuevo, origen
    { "fecha": "2026-12-06T…", "escenario": "presupuesto", "campo": "supuestos.cuotaEstandar",
      "anterior": 44.99, "nuevo": 46.99, "origen": "Dato de Víctor 21/10/2026" }
  ],

  "reales": {}                          // reservado para la v2 (datos reales con su origen)
}
```

## Convenciones

- **Importes:** como en el Excel. Cuotas y gastos con IVA incluido; en el catálogo, la unidad `eurBase` indica importe sin IVA (alquiler, seguros, salarios, préstamo…).
- **Porcentajes:** en tanto por uno (0,21 = 21 %).
- **Meses:** `mesActividad` = mes desde la apertura (1 = mes de apertura); `mesNatural` = 1–12.
- **Abrir un fichero antiguo:** los campos que falten se completan con los valores por defecto acordados.

## Importar el Excel

`importarExcel()` lee la hoja **Supuestos** (columna C = valor, D = nota, fondo amarillo = "a confirmar") y la fila 7 de **Mensual** (altas). Las altas del año 3 se repiten hasta el mes 120. La app arranca con `proyecto-inicial.json`, que se regenera con:

```bash
cd app && npx vite-node scripts/generar-proyecto-inicial.ts
```
