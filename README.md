# FINDRO — Student Accommodation Platform

Findro is a Kolkata-only student accommodation marketplace built on the supplied Findro UI reference. The project keeps the existing visual direction (deep green `#075333`, cream `#F8F5EC`, light green `#DFF0DC`, white cards, rounded controls and compact navigation) and extends it for desktop and mobile use.

## Stack
- Next.js 15 App Router + React 19 + TypeScript
- Custom CSS matching the uploaded Findro reference
- Lucide icons
- Supabase Auth, Postgres, Row Level Security and Storage

## Run locally
1. Install Node.js 20.9 or newer.
2. Open this folder in VS Code.
3. Run `npm install`.
4. Copy `.env.example` to `.env.local` and add your Supabase project URL and anon key.
5. Run `npm run dev` and open `http://localhost:3000`.
6. Run `npm run typecheck` and `npm run build` before deployment.

### Preview mode
The app can open without Supabase credentials. It then displays clearly labelled sample listings for Kolkata. Landlord preview listings and moderation actions are saved only in the current browser using local storage. This mode is for UI testing only: it is not multi-user, does not send OTPs, does not store uploads in the cloud and does not release owner contact details.

## Product scope included

### Student experience
- Search by university, city or locality (Kolkata only; no university-distance calculation in this release).
- Accommodation types: PG accommodation, private hostel, shared apartment, private room, studio apartment, 1 BHK / 2 BHK flats and co-living spaces.
- Filters for rent and deposit ranges, Boys / Girls / Unisex, single / double / triple sharing, furnishing, food and amenities.
- Property cards, photo gallery, individual room availability, rent and deposit details, owner verification status, ratings, reviews and similar properties.
- Saved homes and enquiry history.
- Owner phone, WhatsApp and email remain locked for logged-out visitors. The only real contact release path is the authenticated student RPC `get_property_contact`; owner contact fields are not selectable from public property rows.

### Landlord experience
- Landlord signup creates a pending landlord application. The account remains a student-level account until an admin reviews phone and identity verification.
- Private owner contact settings and identity-document upload.
- Add properties with multiple photos, amenity selection and individual room records.
- Each room has its own status: available, occupied or unavailable.
- Edit and delete listings, update individual room availability, see database-backed views, enquiries and review metrics.
- All new properties are submitted as pending and require admin approval before publication.

### Admin experience
- Review owner identity documents and verify owner contact details.
- Approve or reject every submitted property.
- Suspend/reactivate accounts.
- Review reported properties and hide/publish reviews.
- View recent student enquiries and platform-wide user, listing, report, enquiry and property-view statistics.
- Grant review eligibility to a verified visitor or former tenant.
- View platform-level user, listing, report and property-view counts.

## Supabase setup

1. Create a Supabase project.
2. For a fresh project, run `supabase/schema.sql` in the SQL editor. If you already ran the earlier Findro prototype schema, run `supabase/findro-v2-migration.sql` instead; it adds the new tables, policies and functions, backfills confirmed phone state, and moves existing landlord accounts into the new verification queue so they must be re-verified before their listings return to search.
3. Enable Phone authentication and configure an SMS provider. Set the local and production Site URL / redirect URLs in Supabase Auth.
4. Create `.env.local` from `.env.example` and set:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
5. Register the account that will become your first administrator, verify its phone, then find its profile UUID in `public.profiles`. In the SQL editor run:

   ```sql
   select set_config('app.findro_admin_action','on',true);
   update public.profiles set role='admin' where id='YOUR_AUTH_USER_UUID';
   ```

6. Sign in with that admin account at `/login?next=/admin`.
7. A landlord applicant must verify their phone, upload an identity document, receive admin approval, save their private contact details and receive admin contact verification before property submission/publication. Every property still needs its own admin approval.

## Important security behavior
- Public property reads expose only public listing fields. Owner phone, WhatsApp and email live in `owner_contacts`, with direct table access revoked.
- `get_property_contact(slug)` is a `SECURITY DEFINER` function that requires an active authenticated student and a published, owner-verified property whose owner contact has been verified. It logs an enquiry when it releases contact details.
- Requested role metadata cannot grant landlord or admin privileges. New users become students; a landlord role is granted only by an admin function after phone and identity review.
- Property insert is restricted to approved landlords and new rows must be pending. A database trigger prevents landlords from changing publication status or verification fields.
- Reviews are submitted through a function only after an admin grants a verified-visitor or former-tenant eligibility record.
- Verification documents use a private storage bucket. Public property photos use a separate public bucket.

## Before production launch
This codebase and schema provide the implementation foundation, but deployment is not complete until a real Supabase project, SMS provider, domain, storage configuration and administrator account are set up and tested. Also conduct a security review, test RLS policies using separate student/landlord/admin accounts, add abuse/rate-limiting controls, test image-size limits and accessibility, and publish clear privacy/verification policies. Never expose a Supabase service-role key in the browser.

## Validation note for this delivery

The source was checked for TypeScript/TSX parse errors and unresolved local identifiers. A full dependency-backed typecheck and Next.js production build were not completed in the packaging environment because `npm install` could not reach the npm registry. Run `npm install`, `npm run typecheck`, and `npm run build` locally before production deployment, then test the student, landlord and admin workflows with separate accounts.
