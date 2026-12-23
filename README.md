# Stillside

Stillside is a multi-tenant photography studio platform built with Next.js App Router, React, TypeScript, Tailwind CSS, Supabase, FullCalendar, and QRCode. Each studio has its own public website, client bookings, and private gallery data.

## Architecture

- **Next.js App Router** renders the platform landing page, studio storefronts, booking flows, and client galleries. Route handlers validate public and authenticated writes.
- **Supabase Auth** manages studio accounts. A verified account provisions its first studio through a server-checked database function.
- **Postgres + Row Level Security** scope studio-owned records by `studio_id`. Authenticated dashboard requests use the caller's Supabase session so database policies remain active.
- **Supabase Storage** keeps gallery originals and previews private. Public website assets use a separate public bucket. Private gallery APIs issue signed URLs only after gallery access checks.
- **Tenant resolution** uses `/s/[slug]` for local previews and verified custom domains for production storefronts.
- **Database schema** is in `supabase/schema.sql`. It includes studio identity, memberships, domains, site content, bookings, galleries, analytics, plans, and future Lightroom-sync records.

## Folder map

```text
app/
  api/                 Booking, studio setup, gallery, and dashboard route handlers
  auth/callback/       Supabase email-confirmation callback
  dashboard/           Studio dashboard and calendar
  gallery/[slug]/      Private client gallery
  onboarding/          First-studio setup
  s/[slug]/            Public tenant storefront, work, and booking pages
  sign-in/             Studio sign-in
  sign-up/             Account registration
components/            Public, client, onboarding, and dashboard UI
lib/                   Tenant resolution, gallery access, and Supabase helpers
supabase/schema.sql    Tables, RLS policies, storage buckets, and database functions
```

## Database design

`profiles` extends Supabase Auth users. `studios` is the tenant root; `studio_memberships` assigns users a role in each studio. Tenant-owned content and operations—including settings, pages, services, clients, projects, bookings, galleries, photos, favorites, downloads, and analytics—carry a `studio_id`. Composite foreign keys protect important relationships from crossing studio boundaries.

`studio_domains` maps verified custom hostnames to studios. Public-facing site content is read only for published studios and published records. Booking requests may only be inserted as `pending` for a published studio. Private gallery storage paths begin with the owning studio ID so storage policies can enforce the same boundary.

`plans`, subscription records, and Lightroom-sync tables are data-model foundations; billing and Adobe's own API are not implemented.

## Authentication and studio setup

1. Configure Supabase Auth email confirmation and allow the local and production `/auth/callback` URLs.
2. A user registers at `/sign-up` or signs in at `/sign-in`.
3. Email confirmation exchanges the Supabase code for a session, then sends a new account to `/onboarding`.
4. Onboarding calls `provision_studio_for_user`, which creates the profile-linked studio, owner membership, default settings, starter subscription, and home page.
5. `/dashboard` requires an authenticated studio member. Dashboard data is queried through the user's session and protected by RLS; no global admin role or client-supplied service key is used.

## Client gallery workflow

1. A studio member creates a gallery in the dashboard. The server associates it with a studio the user belongs to and stores only a bcrypt password hash.
2. The gallery receives a random share slug. A QR code can be generated and downloaded from the dashboard.
3. The photographer uploads a watermarked preview and the full-resolution original. Gallery objects are private; dashboard access is governed by studio membership.
4. A client unlocks a gallery with its optional password. The server verifies the password and issues a short-lived, HTTP-only access ticket.
5. Previews are resized and sharpened per screen by a route that checks the gallery ticket, and stay in the visitor's own browser cache. Original downloads use signed storage URLs after gallery-ticket and download-permission checks.
6. `/gallery/sample` is demonstration content only. Never use it to deliver private client work.

The upload workflow expects watermarked previews to be prepared before upload. “Download all” is split into ZIP files of about 150 MB on a computer; phones save the originals directly, in groups through the share sheet on iPhone and as downloads on Android. The QR image is currently generated in the dashboard; automatic QR record management and gallery analytics UI remain future work.

## Studio site and workspace

- `/s/[slug]` is the public site: camera opening, stream of pictures, work, sessions. `/s/[slug]/book` opens the same page with the booking panel, and `/s/[slug]/work` shows the work alone. The code is in `components/studio/`.
- `/dashboard/work` adds, edits and orders pictures. The browser resizes each photo, which also drops location details, and uploads it to the studio's folder in `studio-public-assets`.
- `/dashboard/lightroom` follows a folder on the photographer's computer (Chrome or Edge) and shows photos exported from Lightroom, ready to add to Work or a client gallery. The folder and what was already added are remembered in that browser only. It does not use Adobe's API, because basic access stops at 2048 pixels, smaller than the 3840 this site stores.
- `/dashboard/sessions` manages what clients can book. Booking requests must match a published session.
- `/dashboard/planning` holds one private board per booking request, saved in `planning_boards`.

## Booking workflow

1. A public studio booking form submits its studio slug and contact/session details to `/api/bookings`.
2. The API validates the request, resolves only a published studio, and inserts a pending booking through the anon Supabase client.
3. RLS allows public inserts only for pending bookings belonging to published studios. Studio members can review and update bookings in the dashboard.
4. Availability rules are represented in the schema, but availability editing, conflict prevention, and confirmation messaging are not implemented yet.

## Local setup

```bash
npm install
cp .env.example .env.local
```

Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (client galleries need it), and `NEXT_PUBLIC_SITE_URL`. Optionally set `GALLERY_ACCESS_SECRET` (at least 32 random characters); without it, one is derived from the service role key. Optionally set `NEXT_PUBLIC_DEFAULT_STUDIO_SLUG` to preview a studio at `localhost:3000`. Apply `supabase/schema.sql` to a **fresh Supabase project**, configure Auth email-confirmation URLs, and run:

```bash
npm run dev
```

If your database was created from an earlier copy of `schema.sql`, run the files in `supabase/updates/` that are newer than your copy, in order and once each, instead of re-running the schema.

The service-role key is used only by server-side private-gallery operations. Do not expose it through a `NEXT_PUBLIC_` variable. The schema is a fresh-project setup, not a migration from the earlier single-studio schema.

## Current scope and production work

Implemented: tenant-aware public storefront and portfolio reads, basic website identity/homepage editing and publishing, slug/custom-domain resolution, account registration and first-studio provisioning, workspace selection, RLS-scoped dashboard booking/gallery operations, private gallery delivery, and public booking requests.

Not yet implemented: full website-builder editing, team invitation acceptance, custom-domain verification UI, full CRM/project workflows, testimonial management UI, persistent QR management, billing, Lightroom OAuth/sync, and rate limiting for gallery passwords. These schema or roadmap placeholders should not be treated as live features.

Before production, add rate limiting for the gallery unlock endpoint; configure backups, monitoring, privacy/retention policies, and transactional email; verify custom-domain ownership; and test RLS and storage policies against real Supabase roles.
