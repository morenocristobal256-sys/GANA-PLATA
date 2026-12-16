-- GANA PLATA: esquema inicial. Ejecutar solo en un proyecto Supabase independiente.
create extension if not exists pgcrypto;
create type public.participant_status as enum ('nuevo','en_revision','aprobado','en_espera','rechazado','inactivo');
create table public.countries(code text primary key check(code ~ '^[A-Z]{2}$'),name text not null unique,active boolean not null default true,created_at timestamptz not null default now());
insert into public.countries(code,name) values ('CL','Chile'),('CO','Colombia'),('PE','Perú'),('US','Estados Unidos') on conflict do nothing;
create table public.participants(
 id uuid primary key default gen_random_uuid(), full_name text not null check(char_length(full_name) between 2 and 100),
 email text not null, phone text not null check(char_length(phone) between 6 and 32),
 country_code text not null references public.countries(code),
 device text not null check(device in ('Android','iPhone','Computadora','Teléfono y computadora')),
 availability text not null, status public.participant_status not null default 'nuevo',
 source text not null default 'web', created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(), admin_notes text,
 email_normalized text generated always as(lower(trim(email))) stored);
create unique index participants_email_country_unique on public.participants(email_normalized,country_code);
create table public.consent_documents(
 id uuid primary key default gen_random_uuid(), document_type text not null check(document_type in ('privacy_notice','participation_agreement')),
 version text not null,title text not null,body text not null,effective_at timestamptz not null default now(),
 active boolean not null default false,created_at timestamptz not null default now(),unique(document_type,version));
create unique index one_active_document_per_type on public.consent_documents(document_type) where active;
create table public.participant_consents(
 id uuid primary key default gen_random_uuid(),participant_id uuid not null references public.participants(id) on delete cascade,
 document_id uuid not null references public.consent_documents(id),accepted boolean not null check(accepted=true),
 accepted_at timestamptz not null default now(),ip_hash text,user_agent text,unique(participant_id,document_id));
create table public.admins(user_id uuid primary key references auth.users(id) on delete cascade,display_name text,active boolean not null default true,created_at timestamptz not null default now());
create table public.audit_log(id bigint generated always as identity primary key,actor_id uuid references auth.users(id),action text not null,entity_type text not null,entity_id text,details jsonb not null default '{}'::jsonb,created_at timestamptz not null default now());
create index participants_status_created_idx on public.participants(status,created_at desc);
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$ begin new.updated_at=now(); return new; end; $$;
create trigger participants_touch_updated_at before update on public.participants for each row execute function public.touch_updated_at();
create or replace function public.is_active_admin() returns boolean language sql stable security definer set search_path=public,auth as $$ select exists(select 1 from public.admins where user_id=auth.uid() and active=true); $$;
alter table public.countries enable row level security;
alter table public.participants enable row level security;
alter table public.consent_documents enable row level security;
alter table public.participant_consents enable row level security;
alter table public.admins enable row level security;
alter table public.audit_log enable row level security;
create policy "admin countries read" on public.countries for select to authenticated using(public.is_active_admin());
create policy "admin countries manage" on public.countries for all to authenticated using(public.is_active_admin()) with check(public.is_active_admin());
create policy "admin participants read" on public.participants for select to authenticated using(public.is_active_admin());
create policy "admin participants update" on public.participants for update to authenticated using(public.is_active_admin()) with check(public.is_active_admin());
create policy "admin docs read" on public.consent_documents for select to authenticated using(public.is_active_admin());
create policy "admin docs manage" on public.consent_documents for all to authenticated using(public.is_active_admin()) with check(public.is_active_admin());
create policy "admin consents read" on public.participant_consents for select to authenticated using(public.is_active_admin());
create policy "admin own row" on public.admins for select to authenticated using(user_id=auth.uid());
create policy "admin audit read" on public.audit_log for select to authenticated using(public.is_active_admin());
revoke all on public.participants,public.participant_consents,public.admins,public.audit_log from anon,authenticated;
grant select on public.countries,public.consent_documents to authenticated;
grant select,update on public.participants to authenticated;
grant select on public.participant_consents,public.admins,public.audit_log to authenticated;
grant select,insert,update,delete on public.countries,public.consent_documents to authenticated;
-- Crear usuario en Auth y autorizarlo: insert into public.admins(user_id,display_name) values ('UUID_AUTH','Administrador');
