-- Lets a studio close days, keeps confirmed days from being requested again, and refuses repeated copies of a request.
-- Run once, after 002. It changes no existing rows.
begin;

-- Days a visitor can't ask for: days the studio closed, and days with a confirmed shoot the studio hasn't reopened.
-- Visitors only ever learn the dates, never why a day is taken or by whom.
create or replace function public.unavailable_days(studio_id_input uuid)
returns setof date language sql stable security definer
set search_path = public, pg_temp
as $$
  select days.day from (
    select e.exception_date as day from public.availability_exceptions e
    where e.studio_id = studio_id_input and e.is_blocked and e.start_time is null
    union
    select b.booking_date from public.bookings b
    where b.studio_id = studio_id_input and b.status = 'confirmed'
      and not exists (
        select 1 from public.availability_exceptions o
        where o.studio_id = b.studio_id and o.exception_date = b.booking_date and not o.is_blocked and o.start_time is null
      )
  ) days
  where days.day >= current_date - 1
    and (public.is_studio_published(studio_id_input) or public.is_studio_member(studio_id_input))
  order by days.day;
$$;

revoke all on function public.unavailable_days(uuid) from public;
grant execute on function public.unavailable_days(uuid) to anon, authenticated, service_role;

-- One whole-day entry per date, and no second copy of a request that is still waiting for an answer.
create unique index availability_whole_day_idx on public.availability_exceptions (studio_id, exception_date) where start_time is null;
create unique index bookings_waiting_once_idx on public.bookings (studio_id, client_email, booking_date, session_type) where status = 'pending';

drop policy "Public can request bookings for published studios" on public.bookings;
create policy "Public can request bookings for published studios" on public.bookings for insert to anon, authenticated
with check (
  status = 'pending'
  and client_id is null
  and reminder_at is null
  and booking_date >= current_date - 1
  and length(client_name) between 1 and 120
  and length(client_email) <= 254 and client_email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
  and length(coalesce(client_phone, '')) <= 40
  and length(session_type) between 1 and 80
  and length(preferred_time) between 1 and 40
  and length(location) between 1 and 240
  and length(coalesce(notes, '')) <= 1500
  and exists (select 1 from public.studios s where s.id = studio_id and s.status = 'published')
  and booking_date not in (select public.unavailable_days(studio_id))
);
commit;
