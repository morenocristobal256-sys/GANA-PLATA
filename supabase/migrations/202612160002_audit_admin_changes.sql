-- GANA PLATA: auditoría de cambios administrativos.
-- Ejecutar después de 202612160001_initial_schema.sql.

-- Los administradores activos pueden consultar los nombres de otros administradores
-- para identificar quién realizó cada cambio en el historial.
drop policy if exists "active admins read admins" on public.admins;
create policy "active admins read admins"
on public.admins for select to authenticated
using (public.is_active_admin());

-- Registrar automáticamente cambios de estado y de notas internas.
-- No se copian los textos de las notas al historial para evitar duplicar datos personales.
create or replace function public.log_admin_participant_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.status is distinct from new.status then
    insert into public.audit_log(actor_id, action, entity_type, entity_id, details)
    values (
      auth.uid(),
      'participant_status_changed',
      'participant',
      new.id::text,
      jsonb_build_object('before', old.status::text, 'after', new.status::text)
    );
  end if;

  if old.admin_notes is distinct from new.admin_notes then
    insert into public.audit_log(actor_id, action, entity_type, entity_id, details)
    values (
      auth.uid(),
      'participant_notes_changed',
      'participant',
      new.id::text,
      jsonb_build_object('notes_updated', true)
    );
  end if;

  return new;
end;
$$;

drop trigger if exists participants_audit_changes on public.participants;
create trigger participants_audit_changes
after update of status, admin_notes on public.participants
for each row
execute function public.log_admin_participant_changes();
