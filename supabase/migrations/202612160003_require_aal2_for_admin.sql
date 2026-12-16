-- GANA PLATA: exigir MFA (AAL2) para todas las operaciones administrativas protegidas por RLS.
-- Ejecutar después de 202612160002_audit_admin_changes.sql.
--
-- La función se usa en las políticas de countries, participants, consent_documents,
-- participant_consents, admins (lectura de administradores) y audit_log.
-- Al exigir AAL2 aquí, esas políticas dejan de autorizar sesiones con solo contraseña (AAL1).

create or replace function public.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    coalesce((auth.jwt() ->> 'aal') = 'aal2', false)
    and exists (
      select 1
      from public.admins
      where user_id = auth.uid()
        and active = true
    );
$$;

-- La política de lectura de la propia fila de administrador no usaba
-- is_active_admin(); también debe exigir AAL2 para no dejar una excepción.
drop policy if exists "admin own row" on public.admins;

create policy "admin own row"
on public.admins
for select
to authenticated
using (
  user_id = auth.uid()
  and coalesce((auth.jwt() ->> 'aal') = 'aal2', false)
);

-- Verificación orientativa: las políticas RLS siguen activas.
-- La prueba real de AAL1/AAL2 se hará después desde la aplicación y la API.
