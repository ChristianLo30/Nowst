
# Referencia de drivers — Nowst (Criterio 1)

Los siguientes drivers se obtuvieron del documento del Criterio 1, Parte 2, correspondiente a los escenarios de calidad y al árbol de utilidad del proyecto Nowst. Se conservan las prioridades y medidas establecidas originalmente.

| ID | Driver | Prioridad | Medida o regla relevante |
|---|---|---|---|
| QA-06 | Confiabilidad: prevención de reservas superpuestas | P1 | 100 rondas de dos confirmaciones concurrentes para una sala y un horario inicialmente libre; exactamente una confirmación y un rechazo por ronda; cero solapamientos confirmados. |
| QA-03 | Seguridad: protección de reservas ajenas | P1 | 100 intentos de modificación ajena rechazados; cero cambios no autorizados. |
| QA-07 | Validación de capacidad y horarios | P2 | 50 solicitudes fuera de aforo y 50 fuera de horario; 100 rechazos y cero reservas inválidas. |
| CU-03 | Realizar reserva | Funcional | Confirmar una reserva válida. |
| R-01 | Capacidad máxima | Regla | No superar el aforo. |
| R-02 | Evitar reservas superpuestas | Regla | No confirmar dos reservas incompatibles para la misma sala. |
| R-03 | Cálculo del costo | Regla | Tarifa por persona y hora × personas × duración. |
| R-04 | Horarios habilitados | Regla | Reservar solo dentro del horario de la sala. |

## Restricciones

- Operación dentro de un único establecimiento.
- Sin pagos electrónicos ni biometría.
- Se conserva Node.js, Express y SQLite como decisión de continuidad tecnológica de esta iteración.

## Justificación de la selección

QA-06 ocupa el primer lugar en la priorización del árbol de utilidad debido a su alta importancia para el negocio y su alto riesgo técnico. Por esta razón, se selecciona como driver principal de la primera iteración ADD.

## Fuente de referencia

Criterio 1, Parte 2: Escenarios de calidad y árbol de utilidad del proyecto Nowst (2026). Documento C1P2_Nowst_Lopez_Christian.pdf.

Documentación relacionada:

- [Primera iteración ADD](../add/iteracion-1.md).
- [Bitácora del proyecto](../bitacora.md).
- [Análisis del grafo de dependencias](analisis-grafo.md).
