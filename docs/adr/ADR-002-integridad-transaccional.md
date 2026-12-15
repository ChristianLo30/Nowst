# ADR-002: Mantener la confirmación atómica con SQLite y control de intervalos

- **Estado:** propuesta de ratificación y refinamiento del mecanismo existente.
- **Fecha:** 2026-12-09.
- **Responsables:** equipo Nowst (por validar).
- **Iteración ADD:** [iteración 1](../add/iteracion-1.md).
- **Módulos:** confirmación de reservas y persistencia.
- **Drivers:** [QA-06, R-02](../criterio-3/drivers-referencia.md).

## 1. Contexto

### Problema que requiere una decisión

La disponibilidad observada por el cliente puede quedar desactualizada. Dos solicitudes podrían intentar reservar la misma sala. El repositorio actual ya usa `BEGIN IMMEDIATE`, `COMMIT`, `ROLLBACK` y una consulta de superposición; debe conservarse la atomicidad al separar el caso de uso. El esquema no incluye una restricción de base de datos que impida por sí sola toda superposición.

### Drivers y restricciones

- QA-06 (P1): una confirmación y un rechazo por ronda, cero superposiciones.
- R-02: no permitir intervalos incompatibles en la misma sala y fecha.
- El incremento actual usa SQLite y un solo establecimiento; no se ha medido la concurrencia objetivo.

### Consecuencia de no decidir

Separar consulta y escritura sin proteger ambas puede producir una condición de carrera y confirmaciones incompatibles.

## 2. Alternativas consideradas

| Alternativa | Cómo funcionaría | Ventajas respecto a los drivers | Costos, riesgos o límites |
|---|---|---|---|
| A. Consultar y después insertar sin transacción común | Verificar disponibilidad antes de guardar. | Sencilla; menor tiempo de bloqueo explícito. | Vulnerable a carreras; no garantiza QA-06. |
| B. Transacción SQLite con verificación de intervalos | Tomar bloqueo de escritura, consultar conflictos e insertar antes del commit. | Protege la unidad lectura-escritura; aprovecha el motor actual; admite intervalos variables. | Serializa escritores; posible `SQLITE_BUSY`; todas las creaciones deben seguir el protocolo. |
| C. PostgreSQL con restricción de exclusión de intervalos | Migrar datos y usar una restricción de solapamiento para reservas activas. | Integridad reforzada en la base de datos y mejores opciones de concurrencia. | Migración, administración y configuración adicional; no es necesaria sin evidencia de escala. |

## 3. Decisión

**Se propone:** B. Conservar `BEGIN IMMEDIATE` y comprobar dentro de la transacción que no exista reserva confirmada con `inicio < finSolicitado` y `fin > inicioSolicitado` para la misma sala y fecha. Guardar solo si no hay conflicto; devolver confirmación después del commit. Mantener intervalos contiguos como compatibles.

**Justificación:** satisface el mecanismo de integridad requerido por QA-06 sin reemplazar SQLite. Una restricción UNIQUE sobre sala, fecha e inicio no detectaría todas las superposiciones parciales. Se acepta la serialización de escrituras, que deberá evaluarse con pruebas. No se garantiza el objetivo si existen escritores que omitan el protocolo.

## 4. Consecuencias

### Positivas

- Control de intervalos parciales y exactos, con rollback ante fallos.
- Aprovecha la implementación actual y permite mantener la respuesta de conflicto HTTP 409.

### Costos o consecuencias negativas

- Contención de escritura, posibilidad de timeout y dependencia de la disciplina de acceso al repositorio.

### Riesgos y mitigaciones

| Riesgo | Mitigación / responsable |
|---|---|
| Bloqueo o `SQLITE_BUSY`. | Equipo: medir contención; mantener la transacción breve; si persiste, diseñar reintento acotado de la operación completa y tratamiento técnico separado del 409. |
| Escritura externa sin comprobación. | Equipo: centralizar creaciones y revisar todos los puntos de acceso; considerar restricciones adicionales si cambia el alcance. |

## 5. Verificación y condiciones para revisar la decisión

- **Evidencia:** 100 rondas con dos peticiones concurrentes, más pruebas con conexiones independientes a un archivo temporal y comprobación de registros persistidos.
- **Resultado esperado:** 100 respuestas 201 y 100 respuestas 409, exactamente una de cada por ronda, cero solapamientos. Los errores técnicos no cuentan como rechazo válido. Pruebas adicionales para intervalos contiguos y cancelados.
- **Se revisará si:** los bloqueos impiden alcanzar el escenario, aumenta la escala, se introducen escritores externos o cambia el motor de base de datos.

## 6. Trazabilidad y referencias

- [QA-06, R-02](../criterio-3/drivers-referencia.md).
- [ADD, secciones 4–6](../add/iteracion-1.md).
- Código actual: `src/persistence/NowstRepository.js` (`transaccion`, `hayReserva`, `guardarReserva`); `src/application/NowstService.js` (`crearReserva`); `tests/nowst.test.js`.
- Fuentes: código de Nowst, bitácora, contrato OpenAPI y material docente Semana 6 y 7.
