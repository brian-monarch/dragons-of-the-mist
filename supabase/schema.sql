-- Dragons of the Mist: cloud save table.
-- Paste this whole file into Supabase > SQL Editor > New query, then click Run. Safe to run twice.
-- Each signed-in Google account gets exactly one campaign save row, readable and writable only by that account.

create table if not exists public.campaign_saves (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  version    integer not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.campaign_saves enable row level security;

drop policy if exists "read own save"   on public.campaign_saves;
drop policy if exists "insert own save" on public.campaign_saves;
drop policy if exists "update own save" on public.campaign_saves;
drop policy if exists "delete own save" on public.campaign_saves;

create policy "read own save"   on public.campaign_saves for select using (auth.uid() = user_id);
create policy "insert own save" on public.campaign_saves for insert with check (auth.uid() = user_id);
create policy "update own save" on public.campaign_saves for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "delete own save" on public.campaign_saves for delete using (auth.uid() = user_id);

-- A size limit for each save (added 2026-12-07). Saves are under 10 KB today; 256 KB leaves lots of room.
alter table public.campaign_saves drop constraint if exists campaign_saves_data_size;
alter table public.campaign_saves add constraint campaign_saves_data_size check (pg_column_size(data) <= 262144);
