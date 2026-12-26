create table if not exists public.hr_app_state (
  id text primary key check (id = 'primary'),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.hr_app_state enable row level security;

revoke all on table public.hr_app_state from anon, authenticated;
grant all on table public.hr_app_state to service_role;
