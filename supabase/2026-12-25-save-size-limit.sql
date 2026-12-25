-- Dragons of the Mist: put the save size limit from schema.sql on the live database.
-- NOT RUN YET. Paste into Supabase > SQL Editor > New query, then click Run. Safe to run twice.
-- Saves are under 10 KB today; 256 KB leaves lots of room. No save is changed or removed: if one were ever bigger than
-- the limit, this stops with an error and changes nothing.
begin;
alter table public.campaign_saves drop constraint if exists campaign_saves_data_size;
alter table public.campaign_saves add constraint campaign_saves_data_size check (pg_column_size(data) <= 262144);
commit;

-- To undo:
-- alter table public.campaign_saves drop constraint if exists campaign_saves_data_size;
