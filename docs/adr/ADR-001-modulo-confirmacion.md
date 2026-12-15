# ADR-001: Separar la confirmación de reservas en un caso de uso cohesivo

- **Estado:** propuesta.
- **Fecha:** 2026-12-09.
- **Responsables:** equipo Nowst (por validar).
- **Iteración ADD:** [iteración 1](../add/iteracion-1.md).
- **Módulos:** aplicación, presentación, confirmación de reservas.
- **Drivers:** [QA-06, CU-03, R-02](../criterio-3/drivers-referencia.md).

## 1. Contexto

### Problema que requiere una decisión

`NowstService` reúne la autenticación, consulta de salas, cotización, creación y cancelación de reservas, sugerencias y administración. `crearReserva()` llama a una consulta general de salas dentro de la transacción; esto dificulta localizar las reglas críticas y puede ampliar el trabajo bajo bloqueo.

### Drivers y restricciones

- QA-06 (P1): impedir confirmaciones superpuestas.
- CU-03 y R-02: conservar el caso de uso y la regla de exclusión de intervalos.
- Alcance inicial de un establecimiento y continuidad del API REST y monolito existente.

### Consecuencia de no decidir

Los cambios en búsqueda, cotizaciones o administración pueden afectar la confirmación; se dificulta verificar en aislamiento la operación crítica.

## 2. Alternativas consideradas

| Alternativa | Cómo funcionaría | Ventajas respecto a los drivers | Costos, riesgos o límites |
|---|---|---|---|
| A. Mantener el servicio general | Todas las operaciones siguen en `NowstService`. | Cambio inmediato mínimo; conserva la transacción actual. | Baja separación de responsabilidades; pruebas y cambios más acoplados. |
| B. Caso de uso cohesivo en monolito | Extraer confirmación, validación y cálculo; conservar fachada y API. | Aísla QA-06 y permite probar la operación sin modificar clientes; reduce trabajo innecesario bajo bloqueo. | Requiere extraer reglas y evitar duplicación de validaciones. |
| C. Microservicio de reservas | Desplegar la confirmación como servicio separado. | Posible escalado independiente. | Comunicación remota, despliegue y consistencia entre servicios más complejos; excesivo para un establecimiento. |

## 3. Decisión

**Se propone:** B, un `ConfirmarReservaService` dentro del monolito, invocado desde `NowstService` y conservando `POST /api/reservas`.

**Justificación:** localiza la responsabilidad de confirmar, facilita verificar QA-06 y evita la complejidad operativa de microservicios. Se acepta el trabajo de refactorización y pruebas, sin cambiar la tecnología ni duplicar reglas de precio.

## 4. Consecuencias

### Positivas

- Mayor cohesión y mejor aislamiento de la prueba del caso de uso.
- Los clientes conservan el contrato HTTP existente.

### Costos o consecuencias negativas

- Nuevos archivos y coordinación entre componentes; riesgo de duplicación de reglas.

### Riesgos y mitigaciones

| Riesgo | Mitigación / responsable |
|---|---|
| Regresiones en consultas o cotizaciones. | Equipo: reutilizar reglas extraídas y ejecutar las cinco pruebas de regresión. |
| Desviar la creación por otra ruta. | Equipo: centralizar creación en el caso de uso y revisar las dependencias. |

## 5. Verificación y condiciones para revisar la decisión

- **Evidencia:** revisión de responsabilidades, grafo de imports actualizado tras una futura implementación y pruebas HTTP de regresión.
- **Resultado esperado:** una vía de confirmación, cero ciclos o atajos de capa, 201 para creación válida y 409 para conflicto; QA-06 se valida junto con ADR-002.
- **Se revisará si:** el alcance cambia a múltiples establecimientos o la extracción incrementa complejidad sin mejorar aislamiento comprobable.

## 6. Trazabilidad y referencias

- [Drivers QA-06, CU-03 y R-02](../criterio-3/drivers-referencia.md).
- [ADD, secciones 3–5](../add/iteracion-1.md).
- Código actual: `src/application/NowstService.js`, `src/presentation/routes.js`; previsto: `src/application/ConfirmarReservaService.js` y reglas extraídas.
- Fuentes: material docente Semana 6 y 7 (modularidad, ADD y ADR); código y bitácora del proyecto.
