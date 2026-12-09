# Northlight Photo Studio

A cinematic photography website and client-delivery starter built with Next.js App Router, React, TypeScript, Tailwind CSS, Framer Motion, Supabase, FullCalendar, and QRCode.

## Architecture

- **Next.js App Router** renders the public pages and provides server-side route handlers for bookings, galleries, downloads, and staff actions.
- **React client components** provide portfolio filtering/lightbox, booking forms, private gallery interactions, the calendar, and dashboard actions.
- **Supabase Auth + Postgres + private Storage** are the production data and identity boundary. Browser clients use only the anon key. The service-role key is read only by server route handlers.
- **The visual system** lives in `app/globals.css` and `components/`; shared photography fixtures are in `lib/data.ts`.
- **Supabase integration** lives in `lib/supabase/`; signed gallery tickets are implemented in `lib/gallery-access.ts`; staff access is checked by `lib/admin-auth.ts` and the dashboard middleware.
- **Database and RLS** are defined in `supabase/schema.sql`.

## Folder map

```text
app/
  api/                 Booking, secure gallery, and admin route handlers
  book/                Session enquiry form
  dashboard/           Studio dashboard and calendar
  gallery/[slug]/      Client gallery route
  sign-in/             Supabase staff sign-in
  work/                Filterable portfolio
components/            Public, client, and dashboard UI
lib/                   Shared data, auth, and Supabase helpers
supabase/schema.sql    Tables, RLS policies, storage bucket, and counters
```

## Database design

`profiles` extends Supabase Auth users with a role. `clients` stores customer contact records; `bookings` stores enquiry details and a constrained status; `galleries` stores a client association, unguessable share slug, share URL/QR destination, optional bcrypt password hash, download permission, and view count; `photos` stores private original and watermarked-preview paths plus counters. `gallery_favorites` records favorites per browser visitor. Storage is a private `gallery-images` bucket. Public booking requests can only be inserted as `pending`; client and gallery data are not readable through anon PostgREST access.

The server-only `record_gallery_view` and `record_photo_download` functions increment analytics without exposing update permissions to browser clients.

## Authentication and authorization

1. Staff accounts are created in the Supabase project (disable public signup for a private studio).
2. The database trigger creates each account's `profiles` row with the safe `client` default.
3. Promote the studio owner in the SQL editor, using their exact account email:

   ```sql
   update public.profiles set role = 'admin' where email = 'owner@example.com';
   ```

4. Staff sign in at `/sign-in`. Middleware refreshes Supabase cookies and redirects unauthenticated dashboard requests. The page and every admin API verify the `admin` profile role.
5. Supabase service-role access is restricted to server code. Never prefix `SUPABASE_SERVICE_ROLE_KEY` with `NEXT_PUBLIC_` or expose it in client code.

## Client gallery workflow

1. An authenticated admin creates a gallery in `/dashboard`. The server stores only a bcrypt password hash and assigns a random, non-guessable share slug.
2. A QR code is generated from the full gallery URL and can be saved as a PNG.
3. Admin uploads two files per photograph: a watermarked preview and the full-resolution original. The private gallery view receives a one-hour signed URL for the preview only.
4. If password protected, the client unlocks the gallery. The server verifies the hash and issues a short-lived, HTTP-only, signed access cookie tied to that gallery.
5. Downloads are available only when allowed by the gallery record, after ticket verification. A fresh signed Storage URL is made for one minute and download analytics are recorded.
6. The demo gallery at `/gallery/sample` is intentionally public sample content; do not use it to deliver real client work.

The upload workflow expects the photographer to supply watermarked preview files. Generate those previews before upload; originals are never used as previews. Favorites persist in the client browser and are recorded server-side against a per-browser visitor ID after gallery-ticket verification. The “Download all” action streams a ZIP of originals, limited to 100 images and 500 MB per archive.

## Booking workflow

1. The public form validates required contact/session/date/location fields and posts to `/api/bookings`.
2. The server validates the payload again and inserts a `pending` booking through the anon Supabase client, constrained by RLS.
3. An authenticated admin sees requests in the dashboard and FullCalendar month/week/day views, then changes status to confirmed, completed, or cancelled.
4. Email/SMS reminders and automated confirmation messages are not enabled; connect a trusted transactional provider before sending client communications.

## Local setup

```bash
npm install
cp .env.example .env.local
```

Set the Supabase project URL, anon key, service-role key, public site URL, and a random `GALLERY_ACCESS_SECRET` of at least 32 characters. Apply `supabase/schema.sql` in the Supabase SQL editor, create/promote an admin account as above, and run:

```bash
npm run dev
```

Without Supabase credentials, the public portfolio and explicitly labelled dashboard/gallery previews remain available. Booking submission and private gallery/admin operations will return setup/authentication errors rather than claiming data was saved.

## Production checklist

- Use separate Supabase projects for development and production, rotate secrets, and configure Vercel environment variables.
- Disable public account registration; invite staff accounts only.
- Enable email confirmation and configure redirect URLs for the production domain.
- Add rate limiting/WAF protection for password unlock and booking endpoints before accepting public traffic.
- Generate and inspect watermarked previews before uploading; verify the Supabase bucket remains private.
- Configure backups, alerting, privacy/retention policies, and a transactional email provider.
- Replace the example photographer identity, contact details, sample copy, and image fixtures with licensed client-approved content.
- Add content-management screens for portfolio/testimonials and configurable availability rules before treating this starter as a complete production platform.
