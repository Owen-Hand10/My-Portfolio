-- Apply this file in the Supabase SQL editor before connecting the app.
create extension if not exists pgcrypto;

create type public.profile_role as enum ('admin', 'client');
create type public.booking_status as enum ('pending', 'confirmed', 'completed', 'cancelled');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  email text not null unique,
  role public.profile_role not null default 'client',
  created_at timestamptz not null default now()
);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users (id) on delete set null,
  name text not null,
  email text not null unique,
  phone text,
  created_at timestamptz not null default now()
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients (id) on delete set null,
  client_name text not null,
  client_email text not null,
  client_phone text,
  session_type text not null,
  booking_date date not null,
  preferred_time text not null,
  location text not null,
  notes text,
  status public.booking_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.galleries (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients (id) on delete set null,
  gallery_name text not null,
  share_slug text not null unique,
  share_link text not null,
  qr_code text not null,
  password_hash text,
  downloads_enabled boolean not null default false,
  view_count bigint not null default 0,
  created_at timestamptz not null default now()
);

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  gallery_id uuid not null references public.galleries (id) on delete cascade,
  storage_path text not null unique,
  preview_path text not null unique,
  alt_text text,
  file_size bigint not null default 0,
  favorite_count bigint not null default 0,
  download_count bigint not null default 0,
  created_at timestamptz not null default now()
);

create table public.gallery_favorites (
  id uuid primary key default gen_random_uuid(),
  photo_id uuid not null references public.photos (id) on delete cascade,
  visitor_id uuid not null,
  created_at timestamptz not null default now(),
  unique (photo_id, visitor_id)
);

create index bookings_date_status_idx on public.bookings (booking_date, status);
create index galleries_client_idx on public.galleries (client_id);
create index photos_gallery_idx on public.photos (gallery_id, created_at);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger bookings_updated_at before update on public.bookings
for each row execute function public.set_updated_at();

create or replace function public.update_photo_favorite_count()
returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    update public.photos set favorite_count = favorite_count + 1 where id = new.photo_id;
    return new;
  end if;
  update public.photos set favorite_count = greatest(favorite_count - 1, 0) where id = old.photo_id;
  return old;
end;
$$;
create trigger gallery_favorite_count after insert or delete on public.gallery_favorites
for each row execute function public.update_photo_favorite_count();

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    new.email
  );
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_auth_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

create or replace function public.record_gallery_view(gallery_id_input uuid)
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  update public.galleries
  set view_count = view_count + 1
  where id = gallery_id_input;
$$;

create or replace function public.record_photo_download(photo_id_input uuid)
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  update public.photos
  set download_count = download_count + 1
  where id = photo_id_input;
$$;

revoke all on function public.record_gallery_view(uuid) from public, anon, authenticated;
revoke all on function public.record_photo_download(uuid) from public, anon, authenticated;
grant execute on function public.record_gallery_view(uuid) to service_role;
grant execute on function public.record_photo_download(uuid) to service_role;

alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.bookings enable row level security;
alter table public.galleries enable row level security;
alter table public.photos enable row level security;
alter table public.gallery_favorites enable row level security;

create policy "Profiles are visible to their owner and staff"
on public.profiles for select to authenticated
using (id = (select auth.uid()) or public.is_admin());

create policy "Staff manage client records"
on public.clients for all to authenticated
using (public.is_admin()) with check (public.is_admin());

create policy "Anyone can request a booking"
on public.bookings for insert to anon, authenticated
with check (status = 'pending' and client_id is null);

create policy "Staff manage bookings"
on public.bookings for all to authenticated
using (public.is_admin()) with check (public.is_admin());

create policy "Staff manage galleries"
on public.galleries for all to authenticated
using (public.is_admin()) with check (public.is_admin());

create policy "Staff manage photos"
on public.photos for all to authenticated
using (public.is_admin()) with check (public.is_admin());

create policy "Gallery favorites are private"
on public.gallery_favorites for all to authenticated
using (public.is_admin()) with check (public.is_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gallery-images', 'gallery-images', false, 26214400, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = 26214400;

create policy "Staff read private gallery files"
on storage.objects for select to authenticated
using (bucket_id = 'gallery-images' and public.is_admin());

create policy "Staff upload private gallery files"
on storage.objects for insert to authenticated
with check (bucket_id = 'gallery-images' and public.is_admin());

create policy "Staff update private gallery files"
on storage.objects for update to authenticated
using (bucket_id = 'gallery-images' and public.is_admin())
with check (bucket_id = 'gallery-images' and public.is_admin());

create policy "Staff delete private gallery files"
on storage.objects for delete to authenticated
using (bucket_id = 'gallery-images' and public.is_admin());
