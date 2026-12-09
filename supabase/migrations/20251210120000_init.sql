-- Version-controlled schema + RLS for `shortlinks`.
-- Mirrors README (nullability/defaults unchanged) and is idempotent, so it is
-- safe to run on a project that already has the table.
-- Owner policies use `auth.uid() is not null`: single-tenant deployment with
-- signups disabled, so no placeholder user id needs to be committed.

begin;

create table if not exists public.shortlinks (
  id uuid not null default gen_random_uuid (),
  created_at timestamp with time zone not null default now(),
  short text not null default ''::text,
  link text not null default ''::text,
  expire timestamp with time zone null,
  constraint shortlinks_pkey primary key (id),
  constraint shortlinks_short_key unique (short)
);

alter table public.shortlinks enable row level security;

drop policy if exists "Allow anyone to read shortlinks" on public.shortlinks;
create policy "Allow anyone to read shortlinks"
  on public.shortlinks for select
  using (true);

drop policy if exists "Allow yourself to create shortlinks" on public.shortlinks;
create policy "Allow yourself to create shortlinks"
  on public.shortlinks for insert
  with check (auth.uid() is not null);

drop policy if exists "Allow yourself to update shortlinks" on public.shortlinks;
create policy "Allow yourself to update shortlinks"
  on public.shortlinks for update
  using (auth.uid() is not null)
  with check (auth.uid() is not null);

drop policy if exists "Allow yourself to delete shortlinks" on public.shortlinks;
create policy "Allow yourself to delete shortlinks"
  on public.shortlinks for delete
  using (auth.uid() is not null);

commit;
