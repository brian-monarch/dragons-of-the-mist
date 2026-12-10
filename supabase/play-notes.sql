-- Dragons of the Mist: play notes for the tester dashboard (dragonsofthemist.com/dash).
-- Paste this whole file into Supabase > SQL Editor > New query, change the email on the LAST line to your own
-- Google address, then click Run. Safe to run twice.
--
-- What it makes:
--   play_events  the game adds small notes (adventure started/ended, heroes picked, badges, crashes). Anyone playing
--                can ADD a note; nobody can change or delete one; only dashboard owners can READ them.
--                The server fills in who sent it (the signed-in Google account, if any) so a phone can't fake it.
--   dash_owners  the Google accounts allowed to open the dashboard.

create table if not exists public.play_events (
  id         bigint generated always as identity primary key,
  at         timestamptz not null default now(),   -- when the server got it
  client_at  timestamptz,                          -- when it happened on the phone (may be earlier if offline)
  eid        text not null,                        -- the note's own id (a note sent twice is counted once)
  device     text not null,                        -- a random id for the phone/browser, nothing more
  session    text not null,                        -- a random id for one visit
  user_id    uuid,                                 -- filled in by the server: the signed-in account, or empty
  email      text,                                 -- filled in by the server: that account's email, or empty
  kind       text not null,
  data       jsonb not null default '{}'::jsonb,
  app        text,
  constraint play_events_sizes check (
    char_length(eid) <= 64 and char_length(device) <= 64 and char_length(session) <= 64
    and char_length(kind) <= 32 and char_length(coalesce(app, '')) <= 60
    and pg_column_size(data) <= 4096)
);
create index if not exists play_events_at on public.play_events (at desc);
create index if not exists play_events_device on public.play_events (device);

-- who sent it comes from the sign-in token, never from the phone
create or replace function public.play_events_stamp() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.at := now();
  new.user_id := auth.uid();
  new.email := nullif(auth.jwt() ->> 'email', '');
  return new;
end $$;
drop trigger if exists play_events_stamp on public.play_events;
create trigger play_events_stamp before insert on public.play_events for each row execute function public.play_events_stamp();

create table if not exists public.dash_owners (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.play_events enable row level security;
alter table public.dash_owners enable row level security;

revoke all on public.play_events from anon, authenticated;
revoke all on public.dash_owners from anon, authenticated;
grant insert on public.play_events to anon, authenticated;
grant select on public.play_events to authenticated;
grant select on public.dash_owners to authenticated;

drop policy if exists "anyone adds a note"   on public.play_events;
drop policy if exists "owners read notes"    on public.play_events;
drop policy if exists "owner sees own row"   on public.dash_owners;

create policy "anyone adds a note" on public.play_events for insert to anon, authenticated with check (true);
create policy "owners read notes"  on public.play_events for select to authenticated
  using (exists (select 1 from public.dash_owners o where o.user_id = auth.uid()));
create policy "owner sees own row" on public.dash_owners for select to authenticated using (user_id = auth.uid());

-- YOU: put your own Google address here (sign in to the game with it at least once first).
insert into public.dash_owners (user_id) select id from auth.users where email = 'YOUR-GOOGLE-EMAIL@gmail.com' on conflict do nothing;
