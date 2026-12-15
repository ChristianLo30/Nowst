# Análisis del grafo de dependencias — estado actual

El grafo preliminar se obtuvo de los imports estáticos de los cinco archivos de `src/` del proyecto Nowst. Posteriormente, se generó el grafo definitivo mediante Dependency Cruiser y se exportó a formato SVG utilizando Graphviz 16.1.1. La flecha A → B significa que A importa B, no el orden de ejecución.


## Hallazgos

| ID | Hallazgo verificable | Módulos afectados | Riesgo / costo | Mejora propuesta |
|---|---|---|---|---|
| H-01 | `server.js` importa `app.js` y `NowstRepository.js`; `app.js` importa rutas y servicio. | Composición | Es composición de dependencias, no un atajo de presentación. | Mantener la creación e inyección del repositorio en el punto de composición. |
| H-02 | `routes.js` importa Express; no importa el repositorio ni el motor. | Presentación | No se observa acceso directo a persistencia. | Conservar el paso por aplicación. |
| H-03 | `NowstService` recibe el repositorio por constructor; no importa la clase SQLite. | Aplicación / persistencia | El contrato es implícito; el grafo de imports no muestra llamadas por inyección. | Formalizar el contrato (ADR-003). |
| H-04 | `NowstService` agrupa múltiples casos de uso y autenticación; `crearReserva` llama a `consultarSalas` durante la transacción. | Aplicación | Responsabilidades mezcladas y posibles consultas/sugerencias innecesarias bajo bloqueo. | Extraer confirmación (ADR-001) y acotar la transacción (ADR-002). |
| H-05 | No se detectan ciclos en los imports estáticos internos examinados. No existe carpeta `src/domain/` en el ZIP. | Capas | Las reglas de dominio están dentro del servicio; no se debe dibujar una capa existente que no está implementada. | Extraer reglas puras en la propuesta ADD; verificar con dependency-cruiser. |

El cliente `public/script.js` usa HTTP, no imports de `src`; queda fuera del alcance del comando docente sobre `src`. La interacción ruta → servicio → repositorio se produce mediante objetos inyectados y llamadas a métodos, aunque no todas aparezcan en un grafo estático.

## Evidencia disponible y pendiente

- [Grafo preliminar SVG](dependency-graph-preliminar.svg) y [fuente DOT](dependency-graph-preliminar.dot).
- [Grafo definitivo SVG](../dependency-graph-graphviz.svg).
- [Grafo definitivo DOT](../dependency-graph.dot).
- Pruebas funcionales ejecutadas mediante `npm test` el 14 de diciembre de 2026: 5 aprobadas y 0 fallidas.
- Se ejecutó Dependency Cruiser sobre el directorio `src` del proyecto Nowst. Se analizaron 10 módulos y 10 dependencias, sin detectar infracciones de las reglas arquitectónicas configuradas.
- El grafo de dependencias fue generado en formato DOT y exportado a SVG mediante Graphviz 16.1.1.
- La prueba de 100 rondas concurrentes correspondiente a QA-06 queda pendiente para la validación del módulo propuesto en la primera iteración ADD.
