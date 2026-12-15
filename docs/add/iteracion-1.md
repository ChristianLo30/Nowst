# Criterio 3 · Registro de la primera iteración ADD

## Datos del equipo

- **Proyecto:** Nowst — API de reservas de espacios de estudio.
- **Integrantes:** equipo Nowst (completar nombres oficiales).
- **Repositorio y rama/commit:** https://github.com/ChristianLo30/Nowst — `main`; referencia de partida del ZIP: `bee5d78fefe16ec13a965ed2278fbb9bf4c8870e`. Commit de entrega por generar.
- **Fecha:** 2026-12-09.
- **Iteración:** 1.
- **Módulo o elemento seleccionado:** confirmación de reservas, actualmente en `NowstService`.

## 1. Propósito y alcance de esta iteración

Refinar el flujo de creación de reservas para concentrar la validación y confirmación en un módulo con una responsabilidad clara. El objetivo es preservar la integridad de las reservas cuando dos estudiantes solicitan la misma sala en horarios superpuestos. Se incluye la coordinación con la persistencia, el cálculo de precio y el contrato HTTP vigente. Se excluyen el rediseño de autenticación, el catálogo, la interfaz web, los pagos y la administración general, salvo sus interacciones con la regla de integridad.

## 2. Driver arquitectónico que guiará la iteración

- **ID y nombre:** [QA-06 — Confiabilidad: prevención de reservas superpuestas](../criterio-3/drivers-referencia.md).
- **Tipo:** atributo de calidad.
- **Fuente:** Criterio 1, caso de uso CU-03 y regla R-02; trazado en la bitácora del Criterio 2. Contrastar el árbol original antes de entregar.
- **Prioridad e importancia:** P1. Dos confirmaciones incompatibles comprometen la utilidad del servicio y la confianza de los estudiantes.
- **Riesgo o incertidumbre:** que dos peticiones lean una disponibilidad anterior a la escritura, que existan rutas alternativas que omitan el control o que la contención de SQLite cause errores no controlados. La cobertura actual de conflictos es secuencial, no concurrente.

### 2.1 Escenario de calidad

| Parte | Descripción del equipo |
|---|---|
| Fuente del estímulo | Dos estudiantes autorizados. |
| Estímulo | Envían simultáneamente solicitudes válidas de confirmación para la misma sala y el mismo intervalo inicialmente libre. |
| Artefacto | Flujo de creación de reservas de Nowst y registros persistidos en SQLite. |
| Entorno | Operación normal del servicio con solicitudes concurrentes. |
| Respuesta | El sistema confirma una sola reserva y rechaza la incompatible sin persistirla; mantiene la integridad de los datos. |
| Medida de respuesta | En 100 rondas de dos solicitudes concurrentes: exactamente 100 confirmaciones y 100 rechazos, uno de cada por ronda; cero pares de reservas confirmadas superpuestas. Se propone verificar HTTP 201 y 409 respectivamente. |

### 2.2 Requerimiento funcional y reglas asociados

- **CU-03 / R-02:** confirmar una reserva válida sin superposición. R-01, R-03 y R-04 mantienen aforo, precio y horario.
- **Aceptación:** solo una reserva confirmada por intervalo incompatible; precio calculado con la tarifa vigente y validaciones conservadas.
- **Impacto:** obliga a coordinar lectura, validación y escritura como una unidad atómica; no basta con consultar disponibilidad previamente.

### 2.3 ¿Por qué se toma este driver ahora?

QA-06 es P1 y afecta directamente CU-03, la operación central del producto. Aunque QA-03 y otros drivers también son relevantes, la integridad de una reserva debe quedar establecida antes de ampliar funcionalidades o realizar optimizaciones. La implementación actual dispone de una transacción, pero concentra varias responsabilidades en `NowstService` y todavía no acredita la medida de concurrencia. Refinar este punto reduce el riesgo de regresiones y facilita verificar la regla de negocio.

## 3. Elemento que se va a descomponer

- **Elemento elegido:** `src/application/NowstService.js`, específicamente `crearReserva()`.
- **Situación actual:** el servicio agrupa disponibilidad, sugerencias, cotización, autenticación, creación, consulta, cancelación y administración. `crearReserva()` utiliza una transacción y llama a `consultarSalas()` y `calcularPrecio()`.
- **Motivo:** la confirmación depende de una consulta general que puede generar alternativas innecesarias dentro del bloqueo. Separar el flujo facilita probar y mantener la operación crítica.
- **Drivers asociados:** QA-06, CU-03, R-02 y, como condiciones de la confirmación, QA-07, R-01, R-03 y R-04. Se conserva la protección de acceso existente.

## 4. Concepto de diseño seleccionado

- **Patrón, táctica o principio:** monolito modular por capas, caso de uso cohesivo, contrato de repositorio inyectado y táctica de consistencia mediante transacción y comprobación de intervalos.
- **Cómo responde al driver:** un único servicio coordina la confirmación y el repositorio garantiza que la comprobación de solapamiento y la escritura ocurran bajo la misma transacción. La aplicación depende de operaciones del contrato, no de SQLite ni de SQL directamente.
- **Alternativa:** mantener toda la lógica dentro de `NowstService` o distribuirla en microservicios; ambas se comparan en [ADR-001](../adr/ADR-001-modulo-confirmacion.md). Las alternativas de persistencia y control se analizan en ADR-002 y ADR-003.
- **Compromiso:** nuevos límites, archivos y pruebas de contrato; SQLite serializa escritores y puede incrementar la espera. Se acepta por el alcance de un establecimiento y se limita el trabajo dentro de la transacción.

## 5. Diseño propuesto del módulo

- **Nombre:** Confirmación de reservas.
- **Responsabilidad:** confirmar una reserva válida y persistirla sin superponerse con otra confirmada para la misma sala y fecha.
- **Límites:** no autentica claves, no administra salas, no sugiere horarios, no gestiona la interfaz web ni procesa pagos. Consulta y cancelación conservan su flujo actual en esta iteración.
- **Información que oculta:** secuencia de validaciones, coordinación transaccional y cálculo interno de intervalos; el repositorio oculta SQL, archivo SQLite y gestión del bloqueo.

| Elemento interno propuesto | Responsabilidad | Colabora con / depende de |
|---|---|---|
| `ConfirmarReservaService` | Orquestar el caso de uso y devolver resultado o error de negocio. | `ValidarReserva`, `CalcularPrecio`, contrato `ReservaRepository`. |
| `ValidarReserva` | Comprobar fecha, formato y orden de horas, aforo y horario de la sala. | Datos del comando y de la sala; sin Express ni SQLite. |
| `CalcularPrecio` | Calcular el total con tarifa vigente, personas y duración; compartir lógica con CU-02. | Datos validados; sin acceso directo a persistencia. |
| `ReservaRepository` (contrato) | Definir operaciones sin exponer SQL ni el motor de datos. | Adaptador existente `NowstRepository`, que implementará el contrato. |

### 5.1 Interfaz y colaboración

| Operación | Entrada | Salida / error |
|---|---|---|
| `confirmar(datos, usuario)` | `salaId`, `fecha`, `inicio`, `fin`, `personas`; identidad autenticada del estudiante. | Reserva persistida (`id`, `sala_id`, `usuario_id`, `fecha`, `inicio`, `fin`, `personas`, `total`, `estado`); error 400, 404 o 409 según causa, mapeado por presentación. |
| `transaccion(accion)` | Operación síncrona de lectura y escritura. | Resultado confirmado o excepción tras rollback; bloqueo no resuelto es un error técnico. |
| `buscarSala(id)` | Identificador de sala. | Datos vigentes de la sala o ausencia. |
| `hayReserva(salaId, fecha, inicio, fin)` | Sala, fecha e intervalo. | Booleano de conflicto con una reserva confirmada. |
| `guardarReserva(reserva)` | Datos validados de la reserva. | Registro persistido. |

- **Dependencias permitidas:** rutas/fachada de aplicación hacia `ConfirmarReservaService`; servicio hacia validación, cálculo y contrato de repositorio; adaptador SQLite hacia su motor. El punto de composición inyecta las implementaciones. La interfaz HTTP se conserva (`POST /api/reservas`).
- **Dependencias que deben evitarse:** rutas hacia SQLite; reglas de dominio hacia Express o persistencia; servicio hacia clase concreta del repositorio; importaciones circulares; escrituras que omitan la operación de confirmación.

Flujo principal:

1. La ruta autentica al estudiante mediante el mecanismo existente y delega la solicitud en la fachada `NowstService`, que invoca `confirmar()`.
2. Se validan los datos básicos y se abre una transacción de escritura.
3. Se recupera la sala y se valida aforo y horario usando sus datos vigentes.
4. Se consulta si existe una reserva confirmada que se superpone (`inicioExistente < finSolicitado` y `finExistente > inicioSolicitado`). Si existe, se aborta con conflicto.
5. Se calcula el precio con la tarifa vigente, se genera un identificador y se guarda el registro confirmado.
6. Se ejecuta el commit; solo entonces la ruta devuelve HTTP 201. Ante conflicto se revierte y devuelve 409; otros errores conservan su tratamiento contractual.

### 5.2 Representación propuesta (no implementada)

```mermaid
flowchart LR
    R[Rutas HTTP] --> F[NowstService: fachada]
    F --> C[ConfirmarReservaService]
    C --> V[ValidarReserva]
    C --> P[CalcularPrecio]
    C --> K[Contrato ReservaRepository]
    A[NowstRepository SQLite] -. implementa .-> K
    A --> DB[(SQLite)]
    S[Composición] --> A
    S --> F
```

Flechas sólidas: dependencia de uso o composición prevista. Flecha discontinua: implementación del contrato. No es el grafo de imports del estado actual; ver [análisis del grafo actual](../criterio-3/analisis-grafo.md).

## 6. Verificación del driver y refinamiento

- **Evidencia existente:** las cinco pruebas del ZIP se ejecutaron con Node.js 22.16.0 y aprobaron (5/5). La prueba CU-03 comprueba un conflicto secuencial; no acredita QA-06 completo.
- **Verificación propuesta:** 100 rondas independientes sobre una base de prueba, enviando dos solicitudes válidas concurrentes al mismo intervalo libre. Confirmar un 201 y un 409 por ronda, y consultar los registros para comprobar cero solapamientos. Repetir casos de intervalos parcialmente superpuestos, contiguos, salas distintas y reservas canceladas. Probar también con dos conexiones independientes sobre el mismo archivo de prueba para evaluar contención real, no solamente peticiones que un único proceso síncrono serializa.
- **Medida esperada:** 100/100 rondas correctas; cero duplicados o solapamientos; ningún rechazo por error técnico contado como conflicto válido. Aún no ejecutado.
- **Reglas:** conservar R-01 a R-04; usar exclusivamente la vía de confirmación para crear reservas; no compartir información de reservas ajenas; revertir cualquier transacción fallida. Mantener la respuesta HTTP definida por OpenAPI.
- **Riesgos abiertos:** `SQLITE_BUSY`, latencia de bloqueo, escritura por vías externas, consistencia al modificar horarios o capacidad. Registrar duración del bloqueo y comprobar regresiones de administración; no se declara un umbral adicional como requisito original.
- **Siguiente iteración:** revisar autenticación y autorización (QA-03), manteniendo el contrato de identidad del módulo. Posteriormente evaluar rendimiento y contención según resultados.

## 7. Resumen de la iteración

La primera iteración ADD de Nowst prioriza QA-06, relacionado con la confiabilidad del sistema y la prevención de reservas superpuestas establecida en R-02. Se selecciona el flujo de confirmación de `NowstService` porque actualmente comparte responsabilidades con la disponibilidad, el cálculo de precios, la autenticación y la administración. Se propone descomponerlo en un servicio cohesivo de confirmación que colabore con reglas de validación, cálculo de precio y un contrato de repositorio. El diseño mantiene el monolito por capas, el contrato HTTP y SQLite, preservando la transacción de escritura existente y acotando su duración. La comprobación de horarios superpuestos y la persistencia deben ejecutarse dentro de la misma unidad atómica, de manera que una reserva incompatible no pueda confirmarse. Las tres decisiones arquitectónicas se registran de forma independiente mediante ADR y se vinculan con el driver. La evaluación prevista comprende cien rondas de solicitudes concurrentes y la comprobación de los datos persistidos; las pruebas secuenciales existentes son evidencia parcial, no una validación completa del atributo.

## 8. Trazabilidad

| Driver | Decisión de diseño | Módulo / interfaz | ADR | Evidencia prevista |
|---|---|---|---|---|
| QA-06, CU-03 | Separar confirmación en caso de uso cohesivo dentro del monolito. | `ConfirmarReservaService` | [ADR-001](../adr/ADR-001-modulo-confirmacion.md) | Pruebas de contrato HTTP y regresión. |
| QA-06, R-02 | Mantener transacción y verificación de intervalos. | `transaccion()`, `hayReserva()`, `guardarReserva()` | [ADR-002](../adr/ADR-002-integridad-transaccional.md) | 100 pares concurrentes, cero solapamientos. |
| QA-06, QA-07, R-01/R-03/R-04 | Inyectar contrato de persistencia y aislar reglas. | `ReservaRepository`, `ValidarReserva`, `CalcularPrecio` | [ADR-003](../adr/ADR-003-contrato-repositorio.md) | Pruebas con repositorio doble y SQLite; validación de reglas. |
