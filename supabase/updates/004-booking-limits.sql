-- Stops the booking form from being flooded. Run once, after 003. It changes no existing rows.
begin;

-- Limits requests from visitors: 3 waiting per email address and 30 an hour for each studio.
-- It lives in the database because the public key lets anyone skip the website's own checks.
create or replace function public.limit_booking_requests()
returns trigger language plpgsql security definer
set search_path = public, pg_temp
as $$
begin
  if coalesce(auth.role(), '') not in ('anon', 'authenticated') or public.is_studio_member(new.studio_id) then
    return new;
  end if;

  -- The hourly limit counts by this time, so a visitor can't choose it.
  new.created_at := now();
  -- Requests to one studio are counted one at a time, so a burst can't slip past the limits.
  perform pg_advisory_xact_lock(hashtextextended('booking:' || new.studio_id::text, 0));

  if (select count(*) from public.bookings b where b.studio_id = new.studio_id and b.status = 'pending' and lower(b.client_email) = lower(new.client_email)) >= 3 then
    raise exception 'too_many_waiting' using errcode = 'PT429';
  end if;
  if (select count(*) from public.bookings b where b.studio_id = new.studio_id and b.created_at > now() - interval '1 hour') >= 30 then
    raise exception 'studio_busy' using errcode = 'PT429';
  end if;
  return new;
end;
$$;

revoke all on function public.limit_booking_requests() from public, anon, authenticated;

create index bookings_studio_created_idx on public.bookings (studio_id, created_at);

create trigger limit_booking_requests before insert on public.bookings
for each row execute function public.limit_booking_requests();
commit;
