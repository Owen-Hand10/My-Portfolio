-- Run once on a database created from schema.sql before 2026-12-23.
-- A new database needs only schema.sql, which already includes these rules.
begin;
drop policy if exists "Studio owners update their studio" on public.studios;
create policy "Studio owners update their studio" on public.studios for update to authenticated
using (owner_id = (select auth.uid()) and status <> 'suspended')
with check (owner_id = (select auth.uid()) and status <> 'suspended');
-- Owners may edit these columns only. The plan is changed by the server, never by the browser.
revoke update on public.studios from anon, authenticated;
grant update (name, slug, status, timezone) on public.studios to authenticated;

drop policy if exists "Studio admins manage subscriptions" on public.studio_subscriptions;
drop policy if exists "Studio admins read subscriptions" on public.studio_subscriptions;
create policy "Studio admins read subscriptions" on public.studio_subscriptions for select to authenticated using (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]));

drop policy if exists "Public can request bookings for published studios" on public.bookings;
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
);
commit;
