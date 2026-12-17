# Privacidad, minimización y eliminación — GANA PLATA

**Estado: documento interno de trabajo. No es un aviso legal vigente ni autoriza recopilar datos reales.**

## Decisión provisional recomendada

Mientras GANA PLATA no tenga una entidad legal constituida y revisada, no debe presentarse como empresa ni inventar una razón social. Antes de operar públicamente debe definirse quién será el responsable real del tratamiento, con su identidad legal y un canal de contacto válido. La opción de operar como persona natural solo debe adoptarse después de confirmar que es legal y adecuada para los países donde se invitará a participantes.

No publicar domicilio particular ni datos personales del responsable por iniciativa propia. Un profesional local debe determinar qué domicilio o dirección de contacto exige cada jurisdicción y qué alternativa legal puede utilizarse.

## 1. Minimización de datos

No habilitar el formulario público mientras el aviso siga marcado como preliminar.

Antes de habilitarlo, revisar cada campo y conservarlo únicamente si existe una finalidad concreta y necesaria:

| Campo actual | Recomendación provisional |
|---|---|
| Nombre | Mantener solo si se necesita identificar y contactar a la persona. |
| Correo | Mantener como canal principal de contacto, si es suficiente. |
| Teléfono | Quitar del primer registro si el correo basta; solicitarlo después solo si una convocatoria concreta lo necesita y se informa su finalidad. |
| País de residencia | Mantener solo los países que una convocatoria real acepte y explicar por qué se solicita. |
| Dispositivo | Mantener solo cuando los requisitos técnicos de una convocatoria lo hagan necesario. |
| Disponibilidad | Mantener en rangos amplios y solo si sirve para filtrar una convocatoria real. |
| Confirmación de residencia | Mantener únicamente si es necesaria para comprobar un requisito del proyecto. |
| Aceptación del aviso | Registrar la versión exacta del aviso, fecha y acción afirmativa; no usar un borrador como consentimiento válido. |
| User-agent / IP | No conservarlos por defecto salvo necesidad de seguridad documentada, con acceso restringido y plazo definido. |

No solicitar documentos de identidad, datos bancarios, contraseñas ni datos sensibles en el formulario general.

## 2. Conservación

**No se ha fijado un plazo de conservación.** No debe inventarse un número de días sin conocer las finalidades reales, obligaciones legales y países aplicables.

Antes del lanzamiento, aprobar una tabla que indique por cada dato: finalidad, base legal, plazo, evento que inicia el plazo, responsable de la eliminación y tratamiento de copias de seguridad. Si no existe una finalidad vigente, no recopilar el dato.

## 3. Solicitudes de privacidad

Antes de recibir datos reales, establecer un procedimiento para:
1. Recibir solicitudes por el canal de privacidad publicado.
2. Verificar la identidad de quien solicita sin pedir más información de la necesaria.
3. Registrar fecha, tipo de solicitud y estado, evitando copiar datos sensibles en notas internas.
4. Responder dentro del plazo legal aplicable al país correspondiente.
5. Corregir, exportar, restringir o eliminar los datos cuando corresponda.
6. Informar si alguna obligación legal impide borrar ciertos registros y explicar el motivo.
7. Documentar la resolución y limitar el acceso al expediente.

No utilizar las notas internas del panel para guardar documentos de identidad, datos bancarios ni información sensible.

## 4. Eliminación técnica

La eliminación de una persona debe contemplar, según corresponda:
- Registro principal en `participants`.
- Consentimientos asociados en `participant_consents` (la relación actual tiene eliminación en cascada desde el participante).
- Notas internas y datos derivados.
- Exportaciones y copias operativas.
- Copias de seguridad, conforme a su ciclo documentado.
- Registros de auditoría: conservar solo lo que sea necesario y legal, evitando que el historial revele el contenido de notas o datos personales innecesarios.

La migración actual permite que al eliminar un participante se eliminen en cascada sus consentimientos. Sin embargo, las entradas de auditoría pueden conservar el identificador del participante y deben revisarse antes de definir un procedimiento definitivo. No ejecutar borrados masivos ni crear una tarea automática de purga hasta aprobar el plazo de conservación y el tratamiento de auditoría.

## 5. Proveedores y transferencias

Antes de publicar el aviso definitivo, documentar los proveedores utilizados (alojamiento web, base de datos, CAPTCHA, correo y analítica si se incorpora), sus funciones, ubicaciones de tratamiento, condiciones contractuales y transferencias internacionales. No afirmar que los datos permanecen en un país sin comprobarlo.

## 6. Condiciones de apertura

- [ ] Responsable legal identificado y validado.
- [ ] Países y convocatorias reales definidos; no asumir que todos los proyectos aceptan los mismos países.
- [ ] Campos reducidos a los estrictamente necesarios.
- [ ] Finalidad y base legal documentadas por campo.
- [ ] Plazos de conservación aprobados.
- [ ] Procedimiento de acceso, corrección, eliminación y retiro del consentimiento definido.
- [ ] Proveedores, ubicaciones y transferencias documentados.
- [ ] Aviso revisado por profesional competente para cada jurisdicción pertinente.
- [ ] Pruebas de seguridad, consentimiento, borrado y copias de seguridad completadas.
- [ ] Formulario público conectado solo después de superar todos los puntos anteriores.

**Estado actual:** mantener el formulario de demostración. No introducir datos personales reales ni activar el registro público.
