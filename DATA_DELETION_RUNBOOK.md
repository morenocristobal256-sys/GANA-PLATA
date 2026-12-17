# Procedimiento interno de solicitudes y eliminación de datos — GANA PLATA

**Estado: borrador operativo. No ejecutar sobre datos reales hasta revisión jurídica y prueba en un entorno de prueba.**

## Regla principal

No activar registros reales mientras el aviso de privacidad no esté aprobado, el responsable no esté identificado y no exista un plazo de conservación documentado. No realizar borrados masivos ni configurar purgas automáticas con plazos inventados.

## 1. Recepción de una solicitud

1. Recibir la solicitud en el canal de privacidad que se publique en el aviso vigente.
2. Registrar solo fecha de recepción, tipo de solicitud, identificador interno del caso y estado.
3. No copiar documentos de identidad, datos bancarios ni información sensible a las notas internas del panel.
4. Verificar razonablemente que quien solicita es la persona titular. Pedir solo la información mínima necesaria y usar un canal seguro.
5. Identificar los datos y sistemas relacionados con la solicitud.
6. Evaluar si existe una obligación legal que requiera conservar alguna información.
7. Responder dentro del plazo aplicable a la jurisdicción de la persona y documentar la resolución.

## 2. Datos y sistemas que deben revisarse

| Ubicación | Datos o rastro | Tratamiento a evaluar |
|---|---|---|
| `public.participants` | Nombre, correo, teléfono, país, dispositivo, disponibilidad, estado y notas | Corregir, exportar, restringir o eliminar según corresponda. |
| `public.participant_consents` | Documento aceptado, fecha y user-agent | Eliminar o conservar solo lo necesario para demostrar consentimiento, según obligación legal. |
| `public.audit_log` | Actor, acción, ID del participante, cambios de estado y nota actualizada | Evaluar anonimización o conservación limitada; no contiene el texto de la nota en el trigger actual, pero sí el ID del participante. |
| Exportaciones y descargas | Copias manuales del panel | Localizar y eliminar copias no necesarias, incluidas las compartidas. |
| Copias de seguridad | Copias administradas por proveedores | Aplicar el ciclo documentado del proveedor; no prometer borrado inmediato si no es técnicamente posible. |
| Correo y soporte | Mensajes relacionados con la solicitud | Aplicar el mismo criterio de finalidad y conservación. |

## 3. Comportamiento técnico conocido

- La clave foránea de `participant_consents.participant_id` tiene `ON DELETE CASCADE`: borrar el participante elimina sus filas de consentimiento asociadas.
- El historial de `audit_log` no tiene una clave foránea hacia `participants`; por tanto, borrar el participante no elimina automáticamente las entradas de auditoría.
- El historial registra el ID del participante como texto, el actor, el tipo de acción y detalles del cambio de estado. El trigger actual no copia el texto de las notas, pero la referencia al participante puede seguir siendo dato personal si permite identificar a alguien.
- El panel administrativo actual no ofrece una función de eliminación de participantes.
- No se ha implementado una purga automática ni se ha probado un proceso completo de eliminación de copias de seguridad.

## 4. Antes de ejecutar un borrado

- [ ] Confirmar que la solicitud corresponde a la persona titular o a representante autorizado.
- [ ] Confirmar el alcance: acceso, corrección, eliminación, oposición u otra solicitud.
- [ ] Revisar obligaciones legales de conservación y posibles excepciones.
- [ ] Determinar qué debe pasar con el registro de auditoría y evidencia de consentimiento.
- [ ] Confirmar si existen exportaciones o copias fuera de Supabase.
- [ ] Realizar primero una prueba con datos ficticios en un entorno de prueba.
- [ ] Registrar quién autorizó y ejecutó la operación, sin duplicar los datos eliminados.
- [ ] Verificar el resultado y responder a la persona.

## 5. Restricciones

- No ejecutar `DELETE` directo en producción desde SQL Editor como procedimiento habitual.
- No borrar el historial de auditoría sin una política aprobada.
- No guardar el contenido de solicitudes de privacidad en `admin_notes`.
- No prometer que una eliminación se propaga instantáneamente a todas las copias de seguridad.
- No usar este documento como sustituto de asesoría legal local.

## 6. Próxima implementación técnica

Después de aprobar el calendario de conservación y la política de auditoría, diseñar una acción administrativa de eliminación con:
- Confirmación explícita y doble revisión cuando corresponda.
- Comprobación de rol administrativo y MFA AAL2 en el servidor.
- Registro mínimo de la operación, sin copiar datos personales eliminados.
- Tratamiento definido de consentimientos, auditoría, exportaciones y respaldos.
- Pruebas automatizadas con datos ficticios y verificación de que un usuario anónimo no puede invocarla.

**Estado actual:** solo documentado. No existe una función de eliminación en el panel y no debe asumirse que los datos pueden borrarse de todas las ubicaciones mediante una sola acción.
