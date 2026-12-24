-- Fresh-project schema for the multi-tenant photographer platform.
-- Every studio-owned record is scoped by studio_id; never remove this boundary.
create extension if not exists pgcrypto;

create type public.studio_status as enum ('draft', 'published', 'suspended');
create type public.studio_member_role as enum ('owner', 'admin', 'photographer', 'editor');
create type public.booking_status as enum ('pending', 'confirmed', 'completed', 'cancelled');
create type public.record_status as enum ('draft', 'published', 'archived');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  email text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.studios (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete restrict,
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$'),
  status public.studio_status not null default 'draft',
  timezone text not null default 'UTC',
  plan_key text not null default 'starter',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id)
);

create table public.studio_memberships (
  studio_id uuid not null references public.studios (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.studio_member_role not null,
  created_at timestamptz not null default now(),
  primary key (studio_id, user_id)
);

create table public.studio_invitations (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  email text not null,
  role public.studio_member_role not null check (role <> 'owner'),
  token_hash text not null unique,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  unique (studio_id, email)
);

create table public.studio_domains (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  domain text not null unique,
  is_primary boolean not null default false,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  check (domain = lower(domain))
);

create table public.studio_settings (
  studio_id uuid primary key references public.studios (id) on delete cascade,
  brand_name text not null,
  tagline text,
  contact_email text,
  logo_path text,
  accent_color text not null default '#2433ff' check (accent_color ~ '^#[0-9a-fA-F]{6}$'),
  background_color text not null default '#f1f1f3' check (background_color ~ '^#[0-9a-fA-F]{6}$'),
  text_color text not null default '#0a0a0c' check (text_color ~ '^#[0-9a-fA-F]{6}$'),
  heading_font text not null default 'Archivo',
  body_font text not null default 'Archivo',
  navigation jsonb not null default '[]'::jsonb,
  homepage_sections jsonb not null default '[]'::jsonb,
  portfolio_layout text not null default 'masonry' check (portfolio_layout in ('masonry', 'grid', 'editorial')),
  gallery_layout text not null default 'masonry' check (gallery_layout in ('masonry', 'grid', 'filmstrip')),
  seo_title text,
  seo_description text,
  updated_at timestamptz not null default now()
);

create table public.site_pages (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  title text not null,
  slug text not null,
  status public.record_status not null default 'draft',
  sections jsonb not null default '[]'::jsonb,
  seo_title text,
  seo_description text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (studio_id, slug)
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  title text not null,
  description text,
  image_path text,
  status public.record_status not null default 'draft',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.pricing_packages (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  title text not null,
  description text,
  price_cents integer check (price_cents >= 0),
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  features jsonb not null default '[]'::jsonb,
  duration_label text check (length(duration_label) <= 60),
  status public.record_status not null default 'draft',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.portfolio_categories (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  name text not null,
  slug text not null,
  sort_order integer not null default 0,
  unique (studio_id, slug),
  unique (id, studio_id)
);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  auth_user_id uuid references auth.users (id) on delete set null,
  name text not null,
  email text not null,
  phone text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (studio_id, email),
  unique (id, studio_id)
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  client_id uuid,
  name text not null,
  description text,
  project_date date,
  status public.record_status not null default 'draft',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, studio_id),
  constraint projects_client_studio_fkey foreign key (client_id, studio_id) references public.clients (id, studio_id)
);

create table public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  project_id uuid,
  category_id uuid,
  title text not null,
  description text,
  image_path text not null,
  comparison_path text,
  image_width integer check (image_width between 1 and 20000),
  image_height integer check (image_height between 1 and 20000),
  alt_text text not null default '',
  featured boolean not null default false,
  status public.record_status not null default 'draft',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, studio_id),
  constraint portfolio_items_project_studio_fkey foreign key (project_id, studio_id) references public.projects (id, studio_id),
  constraint portfolio_items_category_studio_fkey foreign key (category_id, studio_id) references public.portfolio_categories (id, studio_id)
);

create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  client_id uuid,
  client_name text not null,
  quote text not null,
  attribution text,
  status public.record_status not null default 'draft',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint testimonials_client_studio_fkey foreign key (client_id, studio_id) references public.clients (id, studio_id)
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  client_id uuid,
  client_name text not null,
  client_email text not null,
  client_phone text,
  session_type text not null,
  booking_date date not null,
  preferred_time text not null,
  location text not null,
  notes text,
  reference_url text check (length(reference_url) <= 500 and reference_url ~ '^https?://'),
  status public.booking_status not null default 'pending',
  reminder_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, studio_id),
  constraint bookings_client_studio_fkey foreign key (client_id, studio_id) references public.clients (id, studio_id)
);

-- One planning board per booking request. Cards hold plain text and portfolio picture ids, never HTML.
create table public.planning_boards (
  booking_id uuid primary key,
  studio_id uuid not null references public.studios (id) on delete cascade,
  cards jsonb not null default '[]'::jsonb check (jsonb_typeof(cards) = 'array' and octet_length(cards::text) <= 60000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint planning_boards_booking_studio_fkey foreign key (booking_id, studio_id) references public.bookings (id, studio_id) on delete cascade
);

create table public.availability_rules (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  start_time time not null,
  end_time time not null,
  enabled boolean not null default true,
  check (end_time > start_time),
  unique (studio_id, weekday, start_time)
);

create table public.availability_exceptions (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  exception_date date not null,
  is_blocked boolean not null default true,
  start_time time,
  end_time time,
  note text,
  check ((start_time is null and end_time is null) or end_time > start_time),
  unique (studio_id, exception_date, start_time)
);

create table public.galleries (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  project_id uuid,
  client_id uuid,
  gallery_name text not null,
  share_slug text not null unique,
  share_link text not null,
  qr_code text not null,
  password_hash text,
  downloads_enabled boolean not null default false,
  downloads_expire_at timestamptz,
  view_count bigint not null default 0,
  status public.record_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, studio_id),
  constraint galleries_project_studio_fkey foreign key (project_id, studio_id) references public.projects (id, studio_id),
  constraint galleries_client_studio_fkey foreign key (client_id, studio_id) references public.clients (id, studio_id)
);

create table public.albums (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  gallery_id uuid not null,
  parent_album_id uuid,
  title text not null,
  sort_order integer not null default 0,
  cover_photo_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, studio_id),
  constraint albums_gallery_studio_fkey foreign key (gallery_id, studio_id) references public.galleries (id, studio_id) on delete cascade,
  constraint albums_parent_studio_fkey foreign key (parent_album_id, studio_id) references public.albums (id, studio_id)
);

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  gallery_id uuid not null,
  album_id uuid,
  storage_path text not null unique,
  preview_path text not null unique,
  alt_text text,
  file_size bigint not null default 0 check (file_size >= 0),
  favorite_count bigint not null default 0,
  download_count bigint not null default 0,
  sort_order integer not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (id, gallery_id, studio_id),
  constraint photos_gallery_studio_fkey foreign key (gallery_id, studio_id) references public.galleries (id, studio_id) on delete cascade,
  constraint photos_album_studio_fkey foreign key (album_id, studio_id) references public.albums (id, studio_id)
);
alter table public.albums
  add constraint albums_cover_photo_fkey foreign key (cover_photo_id) references public.photos (id) on delete set null,
  add constraint albums_cover_photo_scope_fkey foreign key (cover_photo_id, gallery_id, studio_id) references public.photos (id, gallery_id, studio_id);

-- Wrong passwords typed at a private gallery's door. Only the server reads or writes this table.
-- The visitor is a keyed hash of their network address, never the address itself.
create table public.gallery_password_tries (
  id bigint generated always as identity primary key,
  gallery_id uuid not null references public.galleries (id) on delete cascade,
  visitor text not null,
  tried_at timestamptz not null default now()
);

create table public.gallery_favorites (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  gallery_id uuid not null,
  photo_id uuid not null,
  visitor_id uuid not null,
  created_at timestamptz not null default now(),
  unique (photo_id, visitor_id),
  constraint favorites_gallery_studio_fkey foreign key (gallery_id, studio_id) references public.galleries (id, studio_id) on delete cascade,
  constraint favorites_photo_gallery_studio_fkey foreign key (photo_id, gallery_id, studio_id) references public.photos (id, gallery_id, studio_id) on delete cascade
);

create table public.gallery_downloads (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  gallery_id uuid not null,
  photo_id uuid references public.photos (id) on delete set null,
  download_type text not null check (download_type in ('photo', 'gallery')),
  created_at timestamptz not null default now(),
  constraint downloads_gallery_studio_fkey foreign key (gallery_id, studio_id) references public.galleries (id, studio_id) on delete cascade,
  constraint downloads_photo_gallery_studio_fkey foreign key (photo_id, gallery_id, studio_id) references public.photos (id, gallery_id, studio_id)
);

create table public.qr_codes (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  gallery_id uuid not null,
  destination text not null,
  scan_count bigint not null default 0,
  last_scanned_at timestamptz,
  created_at timestamptz not null default now(),
  unique (gallery_id),
  constraint qr_gallery_studio_fkey foreign key (gallery_id, studio_id) references public.galleries (id, studio_id) on delete cascade
);

create table public.analytics_events (
  id bigint generated always as identity primary key,
  studio_id uuid not null references public.studios (id) on delete cascade,
  event_type text not null,
  resource_id uuid,
  source text,
  occurred_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  studio_id uuid not null references public.studios (id) on delete cascade,
  actor_id uuid references auth.users (id) on delete set null,
  action text not null,
  resource_type text not null,
  resource_id uuid,
  occurred_at timestamptz not null default now(),
  details jsonb not null default '{}'::jsonb
);

create table public.plans (
  plan_key text primary key,
  name text not null,
  monthly_price_cents integer not null default 0 check (monthly_price_cents >= 0),
  limits jsonb not null default '{}'::jsonb,
  active boolean not null default true
);
alter table public.studios
  add constraint studios_plan_key_fkey foreign key (plan_key) references public.plans (plan_key);

create table public.studio_subscriptions (
  studio_id uuid primary key references public.studios (id) on delete cascade,
  plan_key text not null references public.plans (plan_key),
  provider text,
  provider_customer_id text,
  provider_subscription_id text,
  status text not null default 'trialing',
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.lightroom_connections (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null unique references public.studios (id) on delete cascade,
  provider text not null default 'adobe',
  external_account_id text,
  secret_reference text,
  status text not null default 'disconnected',
  connected_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, studio_id)
);

create table public.lightroom_sync_jobs (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  connection_id uuid,
  source_collection_id text not null,
  source_collection_name text,
  status text not null default 'queued' check (status in ('queued', 'running', 'completed', 'failed')),
  cursor text,
  imported_count integer not null default 0,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (studio_id, source_collection_id),
  unique (id, studio_id),
  constraint lightroom_jobs_connection_studio_fkey foreign key (connection_id, studio_id) references public.lightroom_connections (id, studio_id)
);

create table public.lightroom_assets (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  sync_job_id uuid,
  source_asset_id text not null,
  portfolio_item_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  imported_at timestamptz not null default now(),
  unique (studio_id, source_asset_id),
  constraint lightroom_assets_job_studio_fkey foreign key (sync_job_id, studio_id) references public.lightroom_sync_jobs (id, studio_id),
  constraint lightroom_assets_portfolio_studio_fkey foreign key (portfolio_item_id, studio_id) references public.portfolio_items (id, studio_id)
);

create index memberships_user_idx on public.studio_memberships (user_id);
create index domains_studio_idx on public.studio_domains (studio_id);
create index bookings_studio_date_idx on public.bookings (studio_id, booking_date, status);
-- One whole-day entry per date, and no second copy of a request that is still waiting for an answer.
create unique index availability_whole_day_idx on public.availability_exceptions (studio_id, exception_date) where start_time is null;
create index bookings_studio_created_idx on public.bookings (studio_id, created_at);
create unique index bookings_waiting_once_idx on public.bookings (studio_id, client_email, booking_date, session_type) where status = 'pending';
create index galleries_studio_client_idx on public.galleries (studio_id, client_id);
create index albums_gallery_order_idx on public.albums (gallery_id, sort_order);
create index photos_gallery_order_idx on public.photos (gallery_id, sort_order);
create index gallery_password_tries_idx on public.gallery_password_tries (gallery_id, tried_at);
create index analytics_studio_type_idx on public.analytics_events (studio_id, event_type, occurred_at desc);
create index audit_studio_recent_idx on public.audit_logs (studio_id, occurred_at desc);

create or replace function public.is_studio_member(studio_id_input uuid)
returns boolean language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.studio_memberships m
    where m.studio_id = studio_id_input and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.has_studio_role(studio_id_input uuid, allowed_roles public.studio_member_role[])
returns boolean language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.studio_memberships m
    where m.studio_id = studio_id_input
      and m.user_id = (select auth.uid())
      and m.role = any (allowed_roles)
  );
$$;

create or replace function public.is_studio_published(studio_id_input uuid)
returns boolean language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (select 1 from public.studios s where s.id = studio_id_input and s.status = 'published');
$$;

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

create trigger limit_booking_requests before insert on public.bookings
for each row execute function public.limit_booking_requests();

create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, display_name, email)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', ''), new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_auth_user();

create or replace function public.provision_studio_for_user(studio_name_input text, studio_slug_input text)
returns uuid language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  owner_uuid uuid := auth.uid();
  studio_uuid uuid;
begin
  if owner_uuid is null then raise exception 'Authentication required'; end if;
  if length(trim(studio_name_input)) not between 2 and 100 then raise exception 'Studio name must be 2–100 characters'; end if;
  if studio_slug_input !~ '^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$' then raise exception 'Studio URL is invalid'; end if;

  insert into public.studios (owner_id, name, slug)
  values (owner_uuid, trim(studio_name_input), studio_slug_input)
  returning id into studio_uuid;
  insert into public.studio_memberships (studio_id, user_id, role)
  values (studio_uuid, owner_uuid, 'owner');
  insert into public.studio_settings (studio_id, brand_name)
  values (studio_uuid, trim(studio_name_input));
  insert into public.studio_subscriptions (studio_id, plan_key)
  values (studio_uuid, 'starter');
  insert into public.site_pages (studio_id, title, slug)
  values (studio_uuid, 'Home', 'home');
  return studio_uuid;
end;
$$;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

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

create or replace function public.record_gallery_view(gallery_id_input uuid, source_input text default 'link')
returns void language plpgsql security definer
set search_path = public, pg_temp
as $$
declare studio_uuid uuid;
begin
  update public.galleries set view_count = view_count + 1
  where id = gallery_id_input and status = 'published'
  returning studio_id into studio_uuid;
  if studio_uuid is not null then
    insert into public.analytics_events (studio_id, event_type, resource_id, source)
    values (studio_uuid, 'gallery_view', gallery_id_input, left(source_input, 80));
  end if;
end;
$$;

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

create or replace function public.record_photo_download(photo_id_input uuid, gallery_input uuid)
returns void language plpgsql security definer
set search_path = public, pg_temp
as $$
declare studio_uuid uuid;
begin
  update public.photos set download_count = download_count + 1
  where id = photo_id_input and gallery_id = gallery_input
  returning studio_id into studio_uuid;
  if studio_uuid is not null then
    insert into public.gallery_downloads (studio_id, gallery_id, photo_id, download_type)
    values (studio_uuid, gallery_input, photo_id_input, 'photo');
    insert into public.analytics_events (studio_id, event_type, resource_id)
    values (studio_uuid, 'photo_download', photo_id_input);
  end if;
end;
$$;

revoke all on function public.provision_studio_for_user(text, text) from public, anon;
grant execute on function public.provision_studio_for_user(text, text) to authenticated;
revoke all on function public.unavailable_days(uuid) from public;
revoke all on function public.limit_booking_requests() from public, anon, authenticated;
grant execute on function public.unavailable_days(uuid) to anon, authenticated, service_role;
revoke all on function public.record_gallery_view(uuid, text) from public, anon, authenticated;
revoke all on function public.record_photo_download(uuid, uuid) from public, anon, authenticated;
grant execute on function public.record_gallery_view(uuid, text) to service_role;
grant execute on function public.record_photo_download(uuid, uuid) to service_role;
revoke all on function public.start_gallery_password_try(uuid, text) from public, anon, authenticated;
grant execute on function public.start_gallery_password_try(uuid, text) to service_role;

insert into public.plans (plan_key, name, monthly_price_cents, limits) values
  ('starter', 'Starter', 0, '{"galleries":25,"storage_gb":10,"team_members":1}'::jsonb),
  ('studio', 'Studio', 2900, '{"galleries":-1,"storage_gb":250,"team_members":10}'::jsonb)
on conflict (plan_key) do nothing;

do $$
declare table_name text;
begin
  foreach table_name in array array['studios','studio_settings','site_pages','services','pricing_packages','clients','projects','portfolio_items','testimonials','bookings','planning_boards','galleries','albums','studio_subscriptions','lightroom_connections','lightroom_sync_jobs'] loop
    execute format('create trigger %I_updated_at before update on public.%I for each row execute function public.set_updated_at()', table_name, table_name);
  end loop;
end;
$$;

alter table public.profiles enable row level security;
alter table public.studios enable row level security;
alter table public.studio_memberships enable row level security;
alter table public.studio_invitations enable row level security;
alter table public.studio_domains enable row level security;
alter table public.studio_settings enable row level security;
alter table public.site_pages enable row level security;
alter table public.services enable row level security;
alter table public.pricing_packages enable row level security;
alter table public.portfolio_categories enable row level security;
alter table public.clients enable row level security;
alter table public.projects enable row level security;
alter table public.portfolio_items enable row level security;
alter table public.testimonials enable row level security;
alter table public.bookings enable row level security;
alter table public.planning_boards enable row level security;
alter table public.availability_rules enable row level security;
alter table public.availability_exceptions enable row level security;
alter table public.galleries enable row level security;
alter table public.albums enable row level security;
alter table public.photos enable row level security;
alter table public.gallery_favorites enable row level security;
alter table public.gallery_password_tries enable row level security;
alter table public.gallery_downloads enable row level security;
alter table public.qr_codes enable row level security;
alter table public.analytics_events enable row level security;
alter table public.audit_logs enable row level security;
alter table public.studio_subscriptions enable row level security;
alter table public.plans enable row level security;
alter table public.lightroom_connections enable row level security;
alter table public.lightroom_sync_jobs enable row level security;
alter table public.lightroom_assets enable row level security;

-- New Supabase projects no longer open public tables to the app automatically, so grant
-- access explicitly. The row level security policies below still decide which rows are visible.
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
-- Password tries are for the server only.
revoke all on public.gallery_password_tries from anon, authenticated;
grant select on public.studios, public.studio_domains, public.studio_settings, public.site_pages, public.services,
  public.pricing_packages, public.portfolio_categories, public.portfolio_items, public.testimonials, public.plans to anon;
grant insert on public.bookings to anon;
grant execute on function public.is_studio_member(uuid), public.is_studio_published(uuid),
  public.has_studio_role(uuid, public.studio_member_role[]) to anon, authenticated, service_role;

create policy "Profiles readable by self" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "Studios are public when published" on public.studios for select to anon, authenticated using (status = 'published' or public.is_studio_member(id));
create policy "Studio owners update their studio" on public.studios for update to authenticated
using (owner_id = (select auth.uid()) and status <> 'suspended')
with check (owner_id = (select auth.uid()) and status <> 'suspended');
-- Owners may edit these columns only. The plan is changed by the server, never by the browser.
revoke update on public.studios from anon, authenticated;
grant update (name, slug, status, timezone) on public.studios to authenticated;
create policy "Studio members list their own memberships" on public.studio_memberships for select to authenticated using (user_id = (select auth.uid()) or public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]));
create policy "Studio admins manage invitations" on public.studio_invitations for all to authenticated using (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[])) with check (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]));
create policy "Verified domains resolve publicly" on public.studio_domains for select to anon, authenticated using (verified_at is not null or public.is_studio_member(studio_id));
create policy "Studio admins request domains" on public.studio_domains for insert to authenticated
with check (verified_at is null and public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]));
create policy "Studio admins edit unverified domains" on public.studio_domains for update to authenticated
using (verified_at is null and public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]))
with check (verified_at is null and public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]));
create policy "Studio admins remove domains" on public.studio_domains for delete to authenticated
using (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]));

create policy "Public can read settings for published studios" on public.studio_settings for select to anon, authenticated using (public.is_studio_published(studio_id) or public.is_studio_member(studio_id));
create policy "Studio admins manage settings" on public.studio_settings for all to authenticated using (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[])) with check (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]));

create policy "Published pages are public" on public.site_pages for select to anon, authenticated using (status = 'published' and public.is_studio_published(studio_id) or public.is_studio_member(studio_id));
create policy "Editors manage pages" on public.site_pages for all to authenticated using (public.has_studio_role(studio_id, array['owner','admin','editor']::public.studio_member_role[])) with check (public.has_studio_role(studio_id, array['owner','admin','editor']::public.studio_member_role[]));
create policy "Published services are public" on public.services for select to anon, authenticated using (status = 'published' and public.is_studio_published(studio_id) or public.is_studio_member(studio_id));
create policy "Editors manage services" on public.services for all to authenticated using (public.has_studio_role(studio_id, array['owner','admin','editor']::public.studio_member_role[])) with check (public.has_studio_role(studio_id, array['owner','admin','editor']::public.studio_member_role[]));
create policy "Published packages are public" on public.pricing_packages for select to anon, authenticated using (status = 'published' and public.is_studio_published(studio_id) or public.is_studio_member(studio_id));
create policy "Editors manage packages" on public.pricing_packages for all to authenticated using (public.has_studio_role(studio_id, array['owner','admin','editor']::public.studio_member_role[])) with check (public.has_studio_role(studio_id, array['owner','admin','editor']::public.studio_member_role[]));
create policy "Categories readable by studio" on public.portfolio_categories for select to anon, authenticated using (public.is_studio_published(studio_id) or public.is_studio_member(studio_id));
create policy "Editors manage categories" on public.portfolio_categories for all to authenticated using (public.has_studio_role(studio_id, array['owner','admin','editor']::public.studio_member_role[])) with check (public.has_studio_role(studio_id, array['owner','admin','editor']::public.studio_member_role[]));
create policy "Published portfolio is public" on public.portfolio_items for select to anon, authenticated using (status = 'published' and public.is_studio_published(studio_id) or public.is_studio_member(studio_id));
create policy "Editors manage portfolio" on public.portfolio_items for all to authenticated using (public.has_studio_role(studio_id, array['owner','admin','editor','photographer']::public.studio_member_role[])) with check (public.has_studio_role(studio_id, array['owner','admin','editor','photographer']::public.studio_member_role[]));
create policy "Published testimonials are public" on public.testimonials for select to anon, authenticated using (status = 'published' and public.is_studio_published(studio_id) or public.is_studio_member(studio_id));
create policy "Editors manage testimonials" on public.testimonials for all to authenticated using (public.has_studio_role(studio_id, array['owner','admin','editor']::public.studio_member_role[])) with check (public.has_studio_role(studio_id, array['owner','admin','editor']::public.studio_member_role[]));

create policy "Photographers manage clients" on public.clients for all to authenticated using (public.has_studio_role(studio_id, array['owner','admin','photographer']::public.studio_member_role[])) with check (public.has_studio_role(studio_id, array['owner','admin','photographer']::public.studio_member_role[]));
create policy "Photographers manage projects" on public.projects for all to authenticated using (public.has_studio_role(studio_id, array['owner','admin','photographer']::public.studio_member_role[])) with check (public.has_studio_role(studio_id, array['owner','admin','photographer']::public.studio_member_role[]));
create policy "Photographers manage bookings" on public.bookings for all to authenticated using (public.has_studio_role(studio_id, array['owner','admin','photographer']::public.studio_member_role[])) with check (public.has_studio_role(studio_id, array['owner','admin','photographer']::public.studio_member_role[]));
create policy "Photographers manage planning boards" on public.planning_boards for all to authenticated using (public.has_studio_role(studio_id, array['owner','admin','photographer']::public.studio_member_role[])) with check (public.has_studio_role(studio_id, array['owner','admin','photographer']::public.studio_member_role[]));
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
create policy "Studio admins manage availability rules" on public.availability_rules for all to authenticated using (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[])) with check (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]));
create policy "Studio admins manage availability exceptions" on public.availability_exceptions for all to authenticated using (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[])) with check (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]));
create policy "Photographers manage galleries" on public.galleries for all to authenticated using (public.has_studio_role(studio_id, array['owner','admin','photographer']::public.studio_member_role[])) with check (public.has_studio_role(studio_id, array['owner','admin','photographer']::public.studio_member_role[]));
create policy "Photographers manage albums" on public.albums for all to authenticated using (public.has_studio_role(studio_id, array['owner','admin','photographer']::public.studio_member_role[])) with check (public.has_studio_role(studio_id, array['owner','admin','photographer']::public.studio_member_role[]));
create policy "Photographers manage photos" on public.photos for all to authenticated using (public.has_studio_role(studio_id, array['owner','admin','photographer']::public.studio_member_role[])) with check (public.has_studio_role(studio_id, array['owner','admin','photographer']::public.studio_member_role[]));
create policy "Photographers manage favorites" on public.gallery_favorites for all to authenticated using (public.has_studio_role(studio_id, array['owner','admin','photographer']::public.studio_member_role[])) with check (public.has_studio_role(studio_id, array['owner','admin','photographer']::public.studio_member_role[]));
create policy "Studio staff read downloads" on public.gallery_downloads for select to authenticated using (public.is_studio_member(studio_id));
create policy "Photographers manage QR codes" on public.qr_codes for all to authenticated using (public.has_studio_role(studio_id, array['owner','admin','photographer']::public.studio_member_role[])) with check (public.has_studio_role(studio_id, array['owner','admin','photographer']::public.studio_member_role[]));
create policy "Studio staff read analytics" on public.analytics_events for select to authenticated using (public.is_studio_member(studio_id));
create policy "Studio admins read audit logs" on public.audit_logs for select to authenticated using (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]));
create policy "Studio admins read subscriptions" on public.studio_subscriptions for select to authenticated using (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]));
create policy "Active plans are public" on public.plans for select to anon, authenticated using (active);
create policy "Studio admins manage Lightroom connection" on public.lightroom_connections for all to authenticated using (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[])) with check (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]));
create policy "Photographers manage Lightroom jobs" on public.lightroom_sync_jobs for all to authenticated using (public.has_studio_role(studio_id, array['owner','admin','photographer']::public.studio_member_role[])) with check (public.has_studio_role(studio_id, array['owner','admin','photographer']::public.studio_member_role[]));
create policy "Studio staff read Lightroom assets" on public.lightroom_assets for select to authenticated using (public.is_studio_member(studio_id));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('gallery-images', 'gallery-images', false, 26214400, array['image/jpeg','image/png','image/webp']),
  ('studio-public-assets', 'studio-public-assets', true, 26214400, array['image/jpeg','image/png','image/webp','image/svg+xml'])
on conflict (id) do nothing;

create policy "Studio staff read private gallery objects" on storage.objects for select to authenticated
using (bucket_id = 'gallery-images' and public.has_studio_role((storage.foldername(name))[1]::uuid, array['owner','admin','photographer']::public.studio_member_role[]));
create policy "Studio staff upload private gallery objects" on storage.objects for insert to authenticated
with check (bucket_id = 'gallery-images' and public.has_studio_role((storage.foldername(name))[1]::uuid, array['owner','admin','photographer']::public.studio_member_role[]));
create policy "Studio staff delete private gallery objects" on storage.objects for delete to authenticated
using (bucket_id = 'gallery-images' and public.has_studio_role((storage.foldername(name))[1]::uuid, array['owner','admin','photographer']::public.studio_member_role[]));
create policy "Public can read published studio assets" on storage.objects for select to anon, authenticated
using (bucket_id = 'studio-public-assets');
create policy "Studio staff upload public assets" on storage.objects for insert to authenticated
with check (bucket_id = 'studio-public-assets' and public.has_studio_role((storage.foldername(name))[1]::uuid, array['owner','admin','editor']::public.studio_member_role[]));
create policy "Studio staff update public assets" on storage.objects for update to authenticated
using (bucket_id = 'studio-public-assets' and public.has_studio_role((storage.foldername(name))[1]::uuid, array['owner','admin','editor']::public.studio_member_role[]))
with check (bucket_id = 'studio-public-assets' and public.has_studio_role((storage.foldername(name))[1]::uuid, array['owner','admin','editor']::public.studio_member_role[]));
create policy "Studio staff delete public assets" on storage.objects for delete to authenticated
using (bucket_id = 'studio-public-assets' and public.has_studio_role((storage.foldername(name))[1]::uuid, array['owner','admin','editor']::public.studio_member_role[]));
