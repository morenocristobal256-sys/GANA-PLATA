-- GANA PLATA: borrado administrativo individual, protegido por MFA AAL2.
-- Esta migración SOLO crea la función; no borra registros al ejecutarse.
-- Probar primero con un participante ficticio en un entorno de prueba.

create or replace function public.admin_delete_participant(
  p_participant_id uuid,
  p_confirmation text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_deleted integer := 0;
begin
  if v_actor is null then
    raise exception 'Se requiere una sesión autenticada';
  end if;

  if coalesce(auth.jwt() ->> 'aal', '') <> 'aal2' then
    raise exception 'Se requiere verificación MFA AAL2';
  end if;

  if p_confirmation is distinct from 'ELIMINAR' then
    raise exception 'Falta la confirmación explícita';
  end if;

  if not exists (
    select 1
    from public.admins a
    where a.user_id = v_actor
      and a.active = true
  ) then
    raise exception 'Administrador no autorizado';
  end if;

  -- Bloquea el registro mientras se registra la operación y se elimina.
  perform 1
  from public.participants p
  where p.id = p_participant_id
  for update;

  if not found then
    raise exception 'El participante no existe';
  end if;

  -- Conserva una evidencia mínima sin copiar nombre, correo, teléfono ni notas.
  insert into public.audit_log(actor_id, action, entity_type, entity_id, details)
  values (
    v_actor,
    'participant_deleted',
    'participant',
    p_participant_id::text,
    jsonb_build_object('confirmation', 'explicit', 'personal_fields_copied', false)
  );

  delete from public.participants
  where id = p_participant_id;

  get diagnostics v_deleted = row_count;
  if v_deleted <> 1 then
    raise exception 'No se pudo completar la eliminación';
  end if;

  return true;
end;
$$;

revoke all on function public.admin_delete_participant(uuid, text) from public, anon;
grant execute on function public.admin_delete_participant(uuid, text) to authenticated;
