# Lista de puesta en marcha — GANA PLATA

## A. Repositorio y control de versiones
- [ ] Repositorio creado como `morenocristobal256-sys/GANA-PLATA` (actualmente público); revisar si conviene cambiarlo a privado antes de incorporar información sensible.
- [ ] Subir esta carpeta como primer commit.
- [ ] Mantener secretos fuera del repositorio (`admin/config.js`, `.env`, claves de Supabase).
- [ ] Activar protección de rama principal y revisar cambios antes de publicar.

## B. Supabase
- [ ] Crear proyecto separado de MotoYa y OSIRIS.
- [ ] Ejecutar la migración SQL inicial.
- [ ] Revisar RLS y probar que un usuario anónimo no puede consultar datos personales.
- [ ] Configurar proveedor de autenticación y MFA para administradores si está disponible.
- [ ] Crear primer usuario administrador y registrar su UUID en `public.admins`.
- [ ] Redactar/revisar legalmente el aviso de privacidad y publicarlo como documento activo.
- [ ] Configurar secretos de servidor y desplegar `register-interest`.

## C. Sitio y panel
- [ ] Configurar `admin/config.js` con URL y clave pública/anon.
- [ ] Verificar login, rol de administrador, filtros y cambios de estado.
- [ ] Añadir CAPTCHA y rate limiting antes de aceptar registros.
- [ ] Conectar formulario público a la Edge Function; mantenerlo desactivado hasta superar las pruebas.
- [ ] Probar con datos ficticios: validación, duplicados, rechazo, errores, consentimiento y borrado.

## D. Publicación
- [ ] Confirmar dominio, HTTPS, política de privacidad y contacto responsable.
- [ ] Verificar textos y países de cada convocatoria externa; no prometer ingresos.
- [ ] Realizar prueba de seguridad y revisión legal aplicable a cada país.
- [ ] Publicar solo después de completar todos los puntos críticos.
