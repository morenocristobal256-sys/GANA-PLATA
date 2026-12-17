-- GANA PLATA: límite de solicitudes para la función pública de registro.
-- Ejecutar una sola vez en SQL Editor antes de desplegar register-interest.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.registration_rate_limits (
  key_hash text primary key,
  window_started_at timestamptz not null,
  request_count integer not null check (request_count > 0)
);

revoke all on private.registration_rate_limits from public, anon, authenticated;
create index if not exists registration_rate_limits_window_idx
  on private.registration_rate_limits(window_started_at);

create or replace function public.consume_registration_rate_limit(p_key_hash text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := now();
  v_window_start timestamptz;
  v_count integer;
begin
  if p_key_hash is null or length(p_key_hash) <> 64 then
    return false;
  end if;

  v_window_start := to_timestamp(floor(extract(epoch from v_now) / 600) * 600);

  delete from private.registration_rate_limits
  where window_started_at < v_now - interval '1 day';

  insert into private.registration_rate_limits(key_hash, window_started_at, request_count)
  values (p_key_hash, v_window_start, 1)
  on conflict (key_hash) do update
    set window_started_at = excluded.window_started_at,
        request_count = case
          when private.registration_rate_limits.window_started_at = excluded.window_started_at
            then private.registration_rate_limits.request_count + 1
          else 1
        end
  returning request_count into v_count;

  return v_count <= 5;
end;
$$;

revoke all on function public.consume_registration_rate_limit(text) from public, anon, authenticated;
grant execute on function public.consume_registration_rate_limit(text) to service_role;
