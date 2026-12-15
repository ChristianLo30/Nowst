# Referencia de drivers — Nowst (Criterio 1)

Reconstrucción parcial para la iteración 1, basada en los antecedentes del Criterio 1 recuperados y la bitácora existente (`../bitacora.md`). No sustituye el árbol de utilidad original; contrastar con el documento oficial antes del commit de entrega. No se modifica ninguna prioridad conocida.

| ID | Driver | Prioridad recuperada | Medida o regla relevante |
|---|---|---|---|
| QA-06 | Confiabilidad: prevención de reservas superpuestas | P1 | 100 rondas de dos confirmaciones concurrentes para una sala y un horario inicialmente libre; exactamente una confirmación y un rechazo por ronda; cero solapamientos confirmados. |
| QA-03 | Seguridad: protección de reservas ajenas | P1 | 100 intentos de modificación ajena rechazados; cero cambios no autorizados. |
| QA-07 | Validación de capacidad y horarios | Por contrastar | 50 solicitudes fuera de aforo y 50 fuera de horario; 100 rechazos y cero reservas inválidas. |
| CU-03 | Realizar reserva | Por contrastar | Confirmar una reserva válida. |
| R-01 | Capacidad máxima | Regla | No superar el aforo. |
| R-02 | Evitar reservas superpuestas | Regla | No confirmar dos reservas incompatibles para la misma sala. |
| R-03 | Cálculo del costo | Regla | Tarifa por persona y hora × personas × duración. |
| R-04 | Horarios habilitados | Regla | Reservar solo dentro del horario de la sala. |

Restricciones de alcance recuperadas: un establecimiento, sin pagos electrónicos ni biometría. Restricción técnica de esta propuesta (decisión de continuidad, no driver formal adicional): conservar Node.js, Express y SQLite del incremento existente.

Fuente original a incorporar: documento del Criterio 1 y árbol de utilidad del equipo Nowst. La prioridad de QA-06 y su medida se recuperaron del trabajo anterior; las demás prioridades no se necesitan para elegir este driver.
