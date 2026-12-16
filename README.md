# GANA PLATA — Tu tiempo vale

Portal de reclutamiento y gestión de participantes para proyectos externos de recopilación de datos y entrenamiento de IA.

## Estado del proyecto

Este repositorio contiene la base inicial de desarrollo. No está listo para captar participantes ni para procesar pagos. El registro público permanece en modo demostración hasta configurar y probar el backend.

## Alcance
- Landing page responsive y PWA.
- Países objetivo iniciales: Chile, Colombia, Perú y Estados Unidos; la elegibilidad depende de cada proveedor externo.
- Backend previsto con Supabase Edge Functions y PostgreSQL.
- Panel administrativo privado.
- Consentimientos y trazabilidad de cambios.

## Transparencia
GANA PLATA no es propietario de las plataformas de trabajo ni garantiza tareas, aceptación, ingresos o fechas de pago. No se deben publicar testimonios inventados ni promesas de ganancias. Cualquier testimonio futuro debe ser auténtico, verificable y autorizado.

## Seguridad
Nunca subir claves privadas, contraseñas ni `SUPABASE_SERVICE_ROLE_KEY` al repositorio. La clave de servicio solo debe existir como secreto del servidor. No activar el registro real hasta configurar una política de privacidad revisada para las jurisdicciones aplicables.

## Guía de configuración
Consulta [SUPABASE_SETUP.md](SUPABASE_SETUP.md) para crear el proyecto backend y seguir el procedimiento de forma segura. No actives el registro real hasta completar sus bloqueos de lanzamiento.

## Próximos pasos
1. Crear/configurar el proyecto Supabase siguiendo la guía.
3. Revisar privacidad, consentimiento y retención de datos.
4. Conectar el formulario a la Edge Function.
5. Probar registro, acceso administrativo, RLS y auditoría.
6. Desplegar y verificar el sitio antes de anunciarlo.


## Publicación web

El sitio está preparado para desplegarse en GitHub Pages mediante GitHub Actions. En el repositorio, abre **Settings → Pages** y selecciona **GitHub Actions** como fuente de publicación. Cada actualización de `main` ejecutará el despliegue automático.
