-- Run once on a database created from schema.sql before this file was added.
-- A new database needs only schema.sql, which already includes these changes.
-- It adds picture sizes, session lengths, reference links and planning boards, and the default look of new sites.
begin;
alter table public.studio_settings
  alter column accent_color set default '#2433ff',
  alter column background_color set default '#f1f1f3',
  alter column text_color set default '#0a0a0c',
  alter column heading_font set default 'Archivo',
  alter column body_font set default 'Archivo';
alter table public.pricing_packages add column duration_label text check (length(duration_label) <= 60);
alter table public.portfolio_items
  add column image_width integer check (image_width between 1 and 20000),
  add column image_height integer check (image_height between 1 and 20000);
alter table public.bookings
  add column reference_url text check (length(reference_url) <= 500 and reference_url ~ '^https?://'),
  add unique (id, studio_id);

-- One planning board per booking request. Cards hold plain text and portfolio picture ids, never HTML.
create table public.planning_boards (
  booking_id uuid primary key,
  studio_id uuid not null references public.studios (id) on delete cascade,
  cards jsonb not null default '[]'::jsonb check (jsonb_typeof(cards) = 'array' and octet_length(cards::text) <= 60000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint planning_boards_booking_studio_fkey foreign key (booking_id, studio_id) references public.bookings (id, studio_id) on delete cascade
);
create trigger planning_boards_updated_at before update on public.planning_boards
for each row execute function public.set_updated_at();
alter table public.planning_boards enable row level security;
revoke all on public.planning_boards from anon;
grant select, insert, update, delete on public.planning_boards to authenticated, service_role;
create policy "Photographers manage planning boards" on public.planning_boards for all to authenticated using (public.has_studio_role(studio_id, array['owner','admin','photographer']::public.studio_member_role[])) with check (public.has_studio_role(studio_id, array['owner','admin','photographer']::public.studio_member_role[]));
commit;
