-- Limits password guesses on private galleries. Run once, after 004 and before the code that uses it goes live.
-- It changes no existing rows.
begin;

-- Wrong passwords typed at a private gallery's door. Only the server reads or writes this table.
-- The visitor is a keyed hash of their network address, never the address itself.
create table public.gallery_password_tries (
  id bigint generated always as identity primary key,
  gallery_id uuid not null references public.galleries (id) on delete cascade,
  visitor text not null,
  tried_at timestamptz not null default now()
);
create index gallery_password_tries_idx on public.gallery_password_tries (gallery_id, tried_at);
alter table public.gallery_password_tries enable row level security;
revoke all on public.gallery_password_tries from anon, authenticated;
grant select, insert, delete on public.gallery_password_tries to service_role;

-- Counts a password try before the password is checked, and returns the seconds to wait, or 0 to go ahead.
-- One visitor gets 10 tries in 15 minutes. All visitors together get 60 an hour, so changing address doesn't help.
create or replace function public.start_gallery_password_try(gallery_id_input uuid, visitor_input text)
returns integer language plpgsql security definer
set search_path = public, pg_temp
as $$
declare free_at timestamptz;
begin
  -- Tries at one gallery are counted one at a time, so a burst can't slip past the limits.
  perform pg_advisory_xact_lock(hashtextextended('gallery-password:' || gallery_id_input::text, 0));
  delete from public.gallery_password_tries where gallery_id = gallery_id_input and tried_at <= now() - interval '1 hour';

  -- The 10th newest try (or 60th for everyone) is the one that has to grow old before the next is allowed.
  select greatest(
    (select t.tried_at + interval '15 minutes' from public.gallery_password_tries t
     where t.gallery_id = gallery_id_input and t.visitor = visitor_input order by t.tried_at desc offset 9 limit 1),
    (select t.tried_at + interval '1 hour' from public.gallery_password_tries t
     where t.gallery_id = gallery_id_input order by t.tried_at desc offset 59 limit 1)
  ) into free_at;
  if free_at > now() then return ceil(extract(epoch from free_at - now())); end if;

  insert into public.gallery_password_tries (gallery_id, visitor) values (gallery_id_input, visitor_input);
  return 0;
end;
$$;

revoke all on function public.start_gallery_password_try(uuid, text) from public, anon, authenticated;
grant execute on function public.start_gallery_password_try(uuid, text) to service_role;
commit;
