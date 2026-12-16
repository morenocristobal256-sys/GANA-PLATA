# Configuración de Supabase — GANA PLATA

Esta guía prepara el backend. **No habilites todavía el registro público**: el formulario web actual es una demostración y aún no recoge todos los campos que exige la función de registro. Tampoco existe todavía un aviso de privacidad aprobado.

## 1. Crear un proyecto separado
1. Entra en https://supabase.com/ y crea una cuenta o inicia sesión.
2. Crea un proyecto llamado `GANA-PLATA`. No reutilices los proyectos de MotoYa u OSIRIS.
3. Guarda la contraseña de la base de datos en un gestor seguro. No la publiques ni la envíes por el chat.
4. Espera a que el proyecto termine de aprovisionarse.

## 2. Ejecutar la migración inicial
1. Abre el proyecto y entra en **SQL Editor**.
2. En GitHub abre `supabase/migrations/202612160001_initial_schema.sql`.
3. Copia el contenido completo en una consulta nueva del SQL Editor.
4. Revisa que estás en el proyecto GANA-PLATA y pulsa **Run** una sola vez.
5. Si aparece un error, detente y comparte el mensaje exacto; no ejecutes fragmentos al azar.

La migración crea las tablas de participantes, países, consentimientos, administradores y auditoría, además de las políticas RLS iniciales.

## 3. Datos de conexión
En **Project Settings → API** localiza:
- Project URL.
- Publishable key (o la clave pública/anon que muestre el panel).

Esos dos valores podrán configurarse en el navegador cuando terminemos el panel. Nunca uses una clave secreta o `service_role` en archivos web, HTML, JavaScript público, capturas ni mensajes.

## 4. No crear todavía el administrador
Primero confirma que la migración terminó correctamente. Después se creará el usuario desde **Authentication → Users** y se autorizará su UUID en `public.admins`. No compartas contraseñas ni códigos de acceso.

## 5. Requisitos antes de desplegar la función
La función `supabase/functions/register-interest/index.ts` requiere secretos de servidor:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `ALLOWED_ORIGIN` con el dominio exacto de producción.

La clave `SUPABASE_SERVICE_ROLE_KEY` solo se configura como secreto de la función en Supabase. Nunca se incorpora al repositorio.

## 6. Bloqueos de lanzamiento
Antes de aceptar datos reales todavía debemos:
- Adaptar el formulario para solicitar los campos que exige el backend: teléfono, disponibilidad, confirmación de residencia y aceptación expresa del aviso.
- Publicar un aviso de privacidad revisado para los países en los que se invite a participar.
- Definir retención, eliminación y atención de solicitudes de privacidad.
- Añadir CAPTCHA y límites contra envíos automatizados.
- Probar duplicados, errores, consentimiento y acceso administrativo con datos ficticios.
- Verificar que usuarios anónimos no pueden leer datos personales.

**Estado actual:** sitio público publicado; formulario en modo demostración; backend no conectado; no se deben introducir datos personales reales.
