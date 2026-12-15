# ADR-003: Formalizar el contrato de persistencia e inyectar el repositorio

- **Estado:** propuesta.
- **Fecha:** 2026-12-09.
- **Responsables:** equipo Nowst (por validar).
- **Iteración ADD:** [iteración 1](../add/iteracion-1.md).
- **Módulos:** confirmación, reglas de negocio y persistencia.
- **Drivers:** [QA-06, QA-07, R-01, R-03, R-04](../criterio-3/drivers-referencia.md).

## 1. Contexto

### Problema que requiere una decisión

El repositorio ya se inyecta en `NowstService` mediante su constructor. Sin embargo, el contrato es implícito en JavaScript y el servicio mezcla reglas con operaciones de persistencia. Al extraer la confirmación conviene declarar qué operaciones requiere, cómo se comporta la transacción y qué datos utiliza, sin importar la implementación concreta.

### Drivers y restricciones

- QA-06: conservar la atomicidad en cualquier adaptador utilizado para confirmar.
- QA-07, R-01 y R-04: validar aforo y horario; R-03: calcular el costo vigente.
- JavaScript, Node.js y SQLite se mantienen; no se requiere migrar a TypeScript ni introducir un framework adicional.

### Consecuencia de no decidir

Un repositorio sustituto podría respetar los nombres de métodos pero incumplir la atomicidad o la semántica de los intervalos. Las pruebas de negocio quedarían demasiado ligadas al motor.

## 2. Alternativas consideradas

| Alternativa | Cómo funcionaría | Ventajas respecto a los drivers | Costos, riesgos o límites |
|---|---|---|---|
| A. Conservar contrato implícito | El servicio recibe cualquier objeto con los métodos que utiliza, sin documentar semántica. | Poco código; mantiene la inyección actual. | Cambios de comportamiento difíciles de detectar; una prueba con doble puede dar falsa confianza. |
| B. Contrato explícito e inyección | Documentar firmas y comportamiento transaccional (p. ej., JSDoc), usar adaptador SQLite y pruebas de contrato. | Aísla reglas y facilita verificación de QA-06 y QA-07 sin depender del SQL para pruebas unitarias. | Documentación y pruebas adicionales; JavaScript no verifica tipos de manera automática. |
| C. Acceso directo a SQLite desde el servicio | Incorporar consultas y transacciones en el caso de uso. | Acceso inmediato a las capacidades del motor. | Acopla negocio y almacenamiento; aumenta costo de pruebas y contradice límites de capas. |

## 3. Decisión

**Se propone:** B. Formalizar el contrato con `transaccion`, `buscarSala`, `hayReserva` y `guardarReserva`, incluyendo el comportamiento de rollback y las garantías del intervalo. Inyectar `NowstRepository` desde la composición existente. Las validaciones y cálculo reciben datos y no conocen SQL.

**Justificación:** mantiene el desacoplamiento que ya existe en el constructor y hace explícita la semántica necesaria para QA-06. Permite probar reglas de aforo, horarios y precio en aislamiento y verificar por separado el adaptador real. Se acepta el costo de documentar y mantener pruebas de contrato, sin convertir el sistema a otra tecnología.

## 4. Consecuencias

### Positivas

- Persistencia oculta detalles de SQLite y SQL.
- Reglas de negocio más fáciles de probar; contratos de colaboración explícitos.

### Costos o consecuencias negativas

- Esfuerzo adicional de documentación, pruebas y mantenimiento de las firmas.

### Riesgos y mitigaciones

| Riesgo | Mitigación / responsable |
|---|---|
| Doble de prueba que no simula la semántica transaccional real. | Equipo: ejecutar pruebas de contrato también sobre SQLite; usar conexiones reales para QA-06. |
| Cambio de firma o contrato HTTP. | Equipo: ejecutar pruebas de regresión y contrastar con OpenAPI; preservar la fachada existente. |

## 5. Verificación y condiciones para revisar la decisión

- **Evidencia:** revisión del grafo, pruebas de contrato con adaptador SQLite y pruebas unitarias de reglas con dobles controlados.
- **Resultado esperado:** ninguna importación de SQLite desde aplicación/dominio, ningún acceso desde presentación a persistencia, rollback sin registros parciales, 100/100 solicitudes inválidas de QA-07 rechazadas (50 fuera de aforo, 50 fuera de horario), y cumplimiento de QA-06 según ADR-002.
- **Se revisará si:** se incorpora un adaptador asíncrono, otro motor o una nueva garantía de consistencia que obligue a redefinir el contrato.

## 6. Trazabilidad y referencias

- [QA-06, QA-07 y reglas R-01/R-03/R-04](../criterio-3/drivers-referencia.md).
- [ADD, secciones 4–6](../add/iteracion-1.md).
- Código actual: `src/app.js`, `src/server.js`, `src/application/NowstService.js`, `src/persistence/NowstRepository.js`; previsto: contrato y reglas de negocio extraídas.
- Fuentes: código del proyecto; guía docente de modularidad y ocultamiento de información; plantilla ADD/ADR.
