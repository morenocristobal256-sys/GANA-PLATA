# Prueba controlada del borrado administrativo — GANA PLATA

**Estado: pendiente. No ejecutar en producción con personas reales.**

La migración `202612170002_admin_delete_participant.sql` crea una función de borrado individual, pero no borra nada al aplicarla.

## Qué exige la función

- Sesión autenticada.
- JWT con nivel MFA `aal2`.
- Cuenta presente y activa en `public.admins`.
- Confirmación literal `ELIMINAR`.
- UUID de un participante existente.

## Qué hace al ejecutarse

1. Bloquea el registro seleccionado durante la operación.
2. Inserta una línea mínima en `audit_log` con actor, fecha, ID aleatorio del participante y acción `participant_deleted`.
3. No copia nombre, correo, teléfono ni notas al historial.
4. Elimina el participante.
5. La relación configurada con `ON DELETE CASCADE` elimina sus consentimientos asociados.

La entrada de auditoría permanece después del borrado y conserva el UUID interno. Eso debe ser compatible con la política de conservación aprobada; no equivale a anonimización absoluta.

## Secuencia de prueba en entorno de prueba

1. Crear un participante totalmente ficticio, con correo de ejemplo no operativo y sin datos de una persona real.
2. Iniciar sesión en el panel y completar TOTP para obtener AAL2.
3. Ejecutar la función desde la sesión autenticada con el UUID ficticio y la confirmación literal.
4. Comprobar que la función devuelve `true`.
5. Comprobar que el participante ya no aparece en `public.participants`.
6. Comprobar que sus consentimientos ya no aparecen en `public.participant_consents`.
7. Comprobar que existe una sola entrada `participant_deleted` en `public.audit_log`, sin campos personales en `details`.
8. Repetir las pruebas negativas: sesión AAL1, usuario no administrador, confirmación incorrecta y UUID inexistente. Todas deben fallar sin borrar datos.
9. Confirmar que el panel y el historial siguen funcionando.

## Límites conocidos

- La función aún no tiene botón en el panel administrativo.
- La función no borra exportaciones, correos ni copias de seguridad del proveedor.
- La auditoría mantiene el ID interno y debe someterse a la política de retención.
- No se debe conceder permiso SQL directo de DELETE a `authenticated` sobre la tabla.
- No activar el formulario público ni introducir datos reales por haber creado esta función.
