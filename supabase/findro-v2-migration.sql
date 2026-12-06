-- FINDRO v2 schema — run on a NEW Supabase project.
-- For an existing project created from the earlier prototype, run findro-v2-migration.sql instead.
create extension if not exists pgcrypto;

do $$ begin
  create type public.account_role as enum ('student','landlord','admin');
exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.account_role not null default 'student',
  requested_role text not null default 'student' check (requested_role in ('student','landlord')),
  landlord_status text not null default 'not_requested' check (landlord_status in ('not_requested','pending','approved','rejected','suspended')),
  first_name text not null default '', last_name text not null default '',
  email text, phone_e164 text, college text, gender text, business_name text, city text default 'Kolkata',
  phone_verified boolean not null default false, contact_verified boolean not null default false,
  identity_verification_status text not null default 'not_submitted' check (identity_verification_status in ('not_submitted','pending','approved','rejected')),
  account_status text not null default 'active' check (account_status in ('active','suspended')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.owner_contacts (
  owner_id uuid primary key references public.profiles(id) on delete cascade,
  phone_e164 text not null, whatsapp_e164 text not null, email text,
  updated_at timestamptz not null default now()
);

create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(), slug text not null unique,
  owner_id uuid not null references public.profiles(id),
  title text not null, property_type text not null, room_type text not null,
  city text not null default 'Kolkata' check (city = 'Kolkata'), locality text not null, address text not null, university text,
  monthly_rent integer not null check(monthly_rent > 0), security_deposit integer not null default 0 check(security_deposit >= 0),
  available_rooms integer not null default 1 check(available_rooms >= 0), description text not null default '',
  amenities text[] not null default '{}', gender_preference text not null default 'Unisex' check(gender_preference in ('Boys','Girls','Unisex')),
  furnishing text not null default 'Unfurnished' check(furnishing in ('Furnished','Semi-furnished','Unfurnished')),
  food_included boolean not null default false, owner_verified boolean not null default false,
  average_rating numeric(2,1) not null default 0, review_count integer not null default 0,
  status text not null default 'pending' check(status in ('pending','published','rejected','occupied')),
  admin_note text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.property_rooms (
  id uuid primary key default gen_random_uuid(), property_id uuid not null references public.properties(id) on delete cascade,
  room_name text not null, room_type text not null,
  gender_preference text not null default 'Unisex' check(gender_preference in ('Boys','Girls','Unisex')),
  monthly_rent integer not null check(monthly_rent > 0), security_deposit integer not null default 0 check(security_deposit >= 0),
  status text not null default 'available' check(status in ('available','occupied','unavailable')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.property_images (
  id uuid primary key default gen_random_uuid(), property_id uuid not null references public.properties(id) on delete cascade,
  storage_path text not null, sort_order integer not null default 0
);
create table if not exists public.favourites (
  student_id uuid not null references public.profiles(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  created_at timestamptz not null default now(), primary key(student_id,property_id)
);
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(), student_id uuid not null references public.profiles(id),
  owner_id uuid not null references public.profiles(id), property_id uuid not null references public.properties(id),
  status text not null default 'new' check(status in ('new','responded','closed')),
  created_at timestamptz not null default now(), unique(student_id,property_id)
);
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(), student_id uuid not null references public.profiles(id),
  property_id uuid not null references public.properties(id), rating int not null check(rating between 1 and 5),
  body text not null default '', display_name text not null default 'Verified student',
  verification_type text not null default 'verified_visit' check(verification_type in ('verified_visit','former_tenant')),
  status text not null default 'published' check(status in ('published','hidden')),
  created_at timestamptz not null default now(), unique(student_id,property_id)
);
create table if not exists public.review_eligibilities (
  id uuid primary key default gen_random_uuid(), student_id uuid not null references public.profiles(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  verification_type text not null check(verification_type in ('verified_visit','former_tenant')),
  verified_by uuid not null references public.profiles(id), verified_at timestamptz not null default now(),
  unique(student_id,property_id)
);
create table if not exists public.property_reports (
  id uuid primary key default gen_random_uuid(), property_id uuid not null references public.properties(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id), reason text not null, details text not null default '',
  status text not null default 'open' check(status in ('open','investigating','resolved','dismissed')),
  created_at timestamptz not null default now(), reviewed_at timestamptz
);
create table if not exists public.property_views (
  id uuid primary key default gen_random_uuid(), property_id uuid not null references public.properties(id) on delete cascade,
  viewer_id uuid references public.profiles(id) on delete set null, viewed_at timestamptz not null default now()
);
create table if not exists public.owner_verification_documents (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null references public.profiles(id) on delete cascade,
  document_type text not null, storage_path text not null,
  status text not null default 'pending' check(status in ('pending','approved','rejected')),
  reviewed_by uuid references public.profiles(id), created_at timestamptz not null default now()
);
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id),
  title text not null, body text not null default '', read_at timestamptz, created_at timestamptz not null default now()
);

-- Add newer columns when applying this file to the earlier prototype schema.
alter table public.profiles add column if not exists phone_e164 text;
alter table public.profiles add column if not exists requested_role text not null default 'student';
alter table public.profiles add column if not exists landlord_status text not null default 'not_requested';
alter table public.profiles add column if not exists phone_verified boolean not null default false;
alter table public.profiles add column if not exists contact_verified boolean not null default false;
alter table public.profiles add column if not exists identity_verification_status text not null default 'not_submitted';
alter table public.profiles add column if not exists account_status text not null default 'active';
alter table public.profiles add column if not exists updated_at timestamptz not null default now();
alter table public.owner_contacts add column if not exists email text;
alter table public.properties add column if not exists gender_preference text not null default 'Unisex';
alter table public.properties add column if not exists furnishing text not null default 'Unfurnished';
alter table public.properties add column if not exists food_included boolean not null default false;
alter table public.properties add column if not exists owner_verified boolean not null default false;
alter table public.properties add column if not exists average_rating numeric(2,1) not null default 0;
alter table public.properties add column if not exists review_count integer not null default 0;
alter table public.properties add column if not exists admin_note text;
alter table public.properties add column if not exists updated_at timestamptz not null default now();
alter table public.reviews add column if not exists display_name text not null default 'Verified student';
alter table public.reviews add column if not exists verification_type text not null default 'verified_visit';
alter table public.reviews add column if not exists status text not null default 'published';
alter table public.enquiries add column if not exists status text not null default 'new';

-- Admin helper; SECURITY DEFINER avoids recursive profile RLS checks.
create or replace function public.is_findro_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin' and p.account_status = 'active');
$$;
revoke all on function public.is_findro_admin() from public;
grant execute on function public.is_findro_admin() to anon, authenticated;

-- SECURITY DEFINER helper lets public listing policies check owner status without exposing profiles.
create or replace function public.is_active_findro_owner(p_owner_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles p where p.id=p_owner_id and p.role='landlord' and p.landlord_status='approved' and p.account_status='active');
$$;
revoke all on function public.is_active_findro_owner(uuid) from public;
grant execute on function public.is_active_findro_owner(uuid) to anon, authenticated;

-- Create a student profile by default. Landlord applicants remain students until admin approval.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare requested text;
begin
  requested := case when new.raw_user_meta_data->>'requested_role' = 'landlord' then 'landlord' else 'student' end;
  insert into public.profiles(id, role, requested_role, landlord_status, first_name, last_name, email, phone_e164, college, gender, business_name, city, phone_verified)
  values(new.id, 'student', requested, case when requested = 'landlord' then 'pending' else 'not_requested' end,
    coalesce(new.raw_user_meta_data->>'first_name',''), coalesce(new.raw_user_meta_data->>'last_name',''),
    coalesce(new.email,new.raw_user_meta_data->>'email'), new.phone, coalesce(new.raw_user_meta_data->>'college',''),
    coalesce(new.raw_user_meta_data->>'gender',''), coalesce(new.raw_user_meta_data->>'business_name',''), 'Kolkata', new.phone_confirmed_at is not null)
  on conflict(id) do nothing;
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

create or replace function public.sync_phone_verified() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.phone_confirmed_at is not null then
    update public.profiles set phone_verified = true, phone_e164 = new.phone, updated_at = now() where id = new.id;
  end if;
  return new;
end; $$;
drop trigger if exists on_auth_phone_verified on auth.users;
create trigger on_auth_phone_verified after update of phone_confirmed_at on auth.users for each row execute procedure public.sync_phone_verified();

-- Block privilege/status escalation through direct profile updates.
create or replace function public.guard_profile_privileges() returns trigger
language plpgsql as $$
begin
  if (new.role is distinct from old.role or new.landlord_status is distinct from old.landlord_status or
      new.identity_verification_status is distinct from old.identity_verification_status or new.account_status is distinct from old.account_status)
      and current_setting('app.findro_admin_action', true) is distinct from 'on' then
    raise exception 'Account privileges and verification status are managed by Findro administration';
  end if;
  return new;
end; $$;
drop trigger if exists protect_profile_role on public.profiles;
-- Backfill verified phone state when upgrading the earlier Findro schema.
update public.profiles p set phone_e164=coalesce(nullif(p.phone_e164,''),u.phone), phone_verified=(u.phone_confirmed_at is not null)
from auth.users u where u.id=p.id;
-- Existing prototype landlords must complete the new admin verification workflow before they can publish.
update public.profiles set requested_role='landlord', landlord_status='pending', role='student'::public.account_role
where role='landlord' and landlord_status='not_requested';
create trigger protect_profile_privileges before update on public.profiles for each row execute procedure public.guard_profile_privileges();

create or replace function public.guard_property_approval() returns trigger
language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    if new.status <> 'pending' or new.owner_verified then raise exception 'New properties must be submitted for admin approval'; end if;
    new.average_rating := 0;
    new.review_count := 0;
  elsif current_setting('app.findro_admin_action', true) is distinct from 'on' then
    if new.owner_id is distinct from old.owner_id or new.slug is distinct from old.slug or new.city is distinct from old.city or
       new.created_at is distinct from old.created_at then
      raise exception 'Property ownership, URL and location fields are system-managed';
    end if;
    if (new.average_rating is distinct from old.average_rating or new.review_count is distinct from old.review_count) and
       current_setting('app.findro_rating_action', true) is distinct from 'on' then
      raise exception 'Property ratings are calculated from verified student reviews';
    end if;
    if (new.status is distinct from old.status or new.owner_verified is distinct from old.owner_verified or new.admin_note is distinct from old.admin_note) then
      raise exception 'Only Findro admins can approve or reject listings';
    end if;
    if old.status = 'published' and (
      new.title is distinct from old.title or new.property_type is distinct from old.property_type or
      new.room_type is distinct from old.room_type or new.locality is distinct from old.locality or
      new.address is distinct from old.address or new.university is distinct from old.university or
      new.monthly_rent is distinct from old.monthly_rent or new.security_deposit is distinct from old.security_deposit or
      new.description is distinct from old.description or new.amenities is distinct from old.amenities or
      new.gender_preference is distinct from old.gender_preference or new.furnishing is distinct from old.furnishing or
      new.food_included is distinct from old.food_included
    ) then
      new.status := 'pending';
      new.owner_verified := false;
      new.admin_note := 'Listing details changed and require admin re-approval';
    end if;
  end if;
  return new;
end; $$;
drop trigger if exists guard_property_approval_trigger on public.properties;
create trigger guard_property_approval_trigger before insert or update on public.properties for each row execute procedure public.guard_property_approval();
-- Rebuild cached rating totals from published reviews when installing/upgrading the schema.
select set_config('app.findro_rating_action','on',true);
update public.properties p set
  review_count=(select count(*) from public.reviews r where r.property_id=p.id and r.status='published'),
  average_rating=coalesce((select round(avg(r.rating)::numeric,1) from public.reviews r where r.property_id=p.id and r.status='published'),0);
select set_config('app.findro_rating_action','off',true);

-- Admin workflows.
create or replace function public.admin_review_owner(p_owner_id uuid, p_approve boolean, p_identity_approved boolean default true)
returns void language plpgsql security definer set search_path = public as $$
declare owner_profile public.profiles%rowtype;
begin
  if not public.is_findro_admin() then raise exception 'Admin access required'; end if;
  select * into owner_profile from public.profiles where id = p_owner_id for update;
  if not found then raise exception 'Owner account not found'; end if;
  if p_approve and (not owner_profile.phone_verified or not p_identity_approved or not exists(select 1 from public.owner_verification_documents d where d.owner_id=p_owner_id and d.status='pending')) then raise exception 'Verified phone and a pending identity document must be checked before approval'; end if;
  perform set_config('app.findro_admin_action','on',true);
  update public.profiles set identity_verification_status = case when p_identity_approved and p_approve then 'approved' else 'rejected' end,
    contact_verified = false, landlord_status = case when p_approve then 'approved' else 'rejected' end,
    role = case when p_approve then 'landlord'::public.account_role else 'student'::public.account_role end,
    updated_at = now() where id = p_owner_id;
  update public.owner_verification_documents set status = case when p_approve then 'approved' else 'rejected' end, reviewed_by=auth.uid() where owner_id=p_owner_id and status='pending';
  insert into public.notifications(user_id,title,body)
  values(p_owner_id,case when p_approve then 'Landlord identity approved' else 'Landlord application not approved' end,
    case when p_approve then 'Your identity has been approved. Add your private contact details for admin verification.' else 'Your landlord application was not approved. Please contact Findro support for next steps.' end);
end; $$;

create or replace function public.admin_review_property(p_property_id uuid, p_approve boolean, p_note text default '')
returns void language plpgsql security definer set search_path = public as $$
declare property_owner uuid;
begin
  if not public.is_findro_admin() then raise exception 'Admin access required'; end if;
  select owner_id into property_owner from public.properties where id = p_property_id;
  if property_owner is null then raise exception 'Property not found'; end if;
  if p_approve and not exists(select 1 from public.profiles p where p.id = property_owner and p.role = 'landlord' and p.landlord_status = 'approved' and p.phone_verified and p.identity_verification_status = 'approved' and p.contact_verified = true and p.account_status = 'active') then
    raise exception 'Verify the landlord identity and contact before publishing this listing';
  end if;
  perform set_config('app.findro_admin_action','on',true);
  update public.properties set status = case when p_approve then 'published' else 'rejected' end,
    owner_verified = p_approve, admin_note = p_note, updated_at = now() where id = p_property_id;
  insert into public.notifications(user_id,title,body)
  values(property_owner, case when p_approve then 'Your property is approved' else 'Your property needs changes' end,
    case when p_approve then 'Your listing is now visible to students in Findro.' else coalesce(nullif(p_note,''),'Your listing was not approved. Please review and update it.') end);
end; $$;

create or replace function public.admin_get_owner_contact(p_owner_id uuid)
returns table(phone_e164 text, whatsapp_e164 text, email text)
language plpgsql security definer set search_path=public as $$
begin
  if not public.is_findro_admin() then raise exception 'Admin access required'; end if;
  return query select c.phone_e164,c.whatsapp_e164,c.email from public.owner_contacts c where c.owner_id=p_owner_id;
end; $$;

create or replace function public.admin_verify_owner_contact(p_owner_id uuid, p_approve boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_findro_admin() then raise exception 'Admin access required'; end if;
  if p_approve and not exists(select 1 from public.profiles p join public.owner_contacts c on c.owner_id=p.id where p.id=p_owner_id and p.role='landlord' and p.phone_verified and p.identity_verification_status='approved') then
    raise exception 'Owner phone, identity and private contact details must be present before verification';
  end if;
  update public.profiles set contact_verified=p_approve, updated_at=now() where id=p_owner_id;
end; $$;

create or replace function public.admin_set_account_status(p_user_id uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
declare target_role public.account_role;
begin
  if not public.is_findro_admin() then raise exception 'Admin access required'; end if;
  if p_status not in ('active','suspended') then raise exception 'Invalid account status'; end if;
  select role into target_role from public.profiles where id=p_user_id;
  if target_role is null then raise exception 'Account not found'; end if;
  perform set_config('app.findro_admin_action','on',true);
  update public.profiles set account_status = p_status, updated_at = now() where id = p_user_id;
  if p_status='suspended' and target_role='landlord' then
    update public.properties set status='pending', owner_verified=false, admin_note='Owner account suspended; listing requires admin review before republication', updated_at=now()
    where owner_id=p_user_id and status='published';
  end if;
end; $$;

create or replace function public.admin_update_report(p_report_id uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_findro_admin() then raise exception 'Admin access required'; end if;
  if p_status not in ('investigating','resolved','dismissed') then raise exception 'Invalid report status'; end if;
  update public.property_reports set status = p_status, reviewed_at = now() where id = p_report_id;
end; $$;

create or replace function public.admin_grant_review_eligibility(p_student_id uuid, p_property_id uuid, p_verification_type text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_findro_admin() then raise exception 'Admin access required'; end if;
  if p_verification_type not in ('verified_visit','former_tenant') then raise exception 'Invalid verification type'; end if;
  if not exists(select 1 from public.profiles p where p.id=p_student_id and p.role='student' and p.account_status='active') then raise exception 'Review eligibility can only be granted to an active student account'; end if;
  if not exists(select 1 from public.properties p where p.id=p_property_id) then raise exception 'Property not found'; end if;
  insert into public.review_eligibilities(student_id,property_id,verification_type,verified_by)
  values(p_student_id,p_property_id,p_verification_type,auth.uid())
  on conflict(student_id,property_id) do update set verification_type=excluded.verification_type, verified_by=excluded.verified_by, verified_at=now();
end; $$;

create or replace function public.notify_owner_of_enquiry() returns trigger
language plpgsql security definer set search_path=public as $$
declare listing_title text;
begin
  select title into listing_title from public.properties where id=new.property_id;
  insert into public.notifications(user_id,title,body)
  values(new.owner_id,'New student enquiry',coalesce(listing_title,'Your property') || ' has a new student enquiry.');
  return new;
end; $$;
drop trigger if exists notify_owner_of_enquiry_trigger on public.enquiries;
create trigger notify_owner_of_enquiry_trigger after insert on public.enquiries for each row execute procedure public.notify_owner_of_enquiry();

-- Authenticated student-only contact release. Owner contacts are never directly selectable.
drop function if exists public.get_property_contact(text);
create or replace function public.get_property_contact(p_property_slug text)
returns table(owner_name text, phone_e164 text, whatsapp_e164 text, email text)
language plpgsql security definer set search_path = public as $$
declare caller_role public.account_role;
declare caller_status text;
begin
  if auth.uid() is null then raise exception 'Login required'; end if;
  select role, account_status into caller_role, caller_status from public.profiles where id=auth.uid();
  if caller_role is distinct from 'student' or caller_status is distinct from 'active' then raise exception 'Active student account required'; end if;
  insert into public.enquiries(student_id, owner_id, property_id)
  select auth.uid(), prop.owner_id, prop.id from public.properties prop
  where prop.slug=p_property_slug and prop.status='published' and prop.owner_verified
    and exists(select 1 from public.profiles owner_profile where owner_profile.id=prop.owner_id and owner_profile.account_status='active' and owner_profile.contact_verified=true)
  on conflict(student_id, property_id) do nothing;
  return query select concat_ws(' ', prof.first_name, prof.last_name), c.phone_e164, c.whatsapp_e164, c.email
  from public.properties prop join public.profiles prof on prof.id=prop.owner_id join public.owner_contacts c on c.owner_id=prop.owner_id
  where prop.slug=p_property_slug and prop.status='published' and prop.owner_verified and prof.account_status='active' and prof.contact_verified=true;
end; $$;

drop function if exists public.save_owner_contact(text,text);
create or replace function public.save_owner_contact(p_phone_e164 text, p_whatsapp_e164 text, p_email text default null)
returns void language plpgsql security definer set search_path=public as $$
declare caller_role public.account_role;
begin
  if auth.uid() is null then raise exception 'Login required'; end if;
  select role into caller_role from public.profiles where id=auth.uid();
  if caller_role is distinct from 'landlord' then raise exception 'Approved landlord account required'; end if;
  if not exists(select 1 from public.profiles p join auth.users u on u.id=p.id where p.id=auth.uid() and p.phone_verified=true and u.phone=p_phone_e164) then raise exception 'Use your verified sign-in phone number as the owner phone contact'; end if;
  if p_phone_e164 !~ '^\+[1-9][0-9]{7,14}$' or p_whatsapp_e164 !~ '^\+[1-9][0-9]{7,14}$' then raise exception 'Phone numbers must use E.164 format'; end if;
  insert into public.owner_contacts(owner_id,phone_e164,whatsapp_e164,email) values(auth.uid(),p_phone_e164,p_whatsapp_e164,p_email)
  on conflict(owner_id) do update set phone_e164=excluded.phone_e164,whatsapp_e164=excluded.whatsapp_e164,email=excluded.email,updated_at=now();
  update public.profiles set contact_verified=false, updated_at=now() where id=auth.uid();
end; $$;

create or replace function public.track_property_view(p_property_slug text)
returns void language plpgsql security definer set search_path=public as $$
begin
  insert into public.property_views(property_id,viewer_id)
  select id, auth.uid() from public.properties where slug=p_property_slug and status='published';
end; $$;

create or replace function public.can_review_property(p_property_slug text)
returns boolean language sql stable security definer set search_path=public as $$
  select auth.uid() is not null and exists(select 1 from public.profiles pr where pr.id=auth.uid() and pr.role='student' and pr.account_status='active') and exists(
    select 1 from public.review_eligibilities e join public.properties p on p.id=e.property_id
    where e.student_id=auth.uid() and p.slug=p_property_slug and not exists(select 1 from public.reviews r where r.student_id=auth.uid() and r.property_id=p.id)
  );
$$;

create or replace function public.submit_property_review(p_property_slug text, p_rating integer, p_body text)
returns void language plpgsql security definer set search_path=public as $$
declare target_property uuid; declare display text; declare verification text;
begin
  if auth.uid() is null then raise exception 'Login required'; end if;
  if p_rating not between 1 and 5 or length(trim(p_body)) < 10 then raise exception 'Please provide a rating and at least 10 characters'; end if;
  select p.id, concat_ws(' ',pr.first_name,pr.last_name), e.verification_type into target_property, display, verification
  from public.properties p join public.review_eligibilities e on e.property_id=p.id
  join public.profiles pr on pr.id=auth.uid()
  where p.slug=p_property_slug and e.student_id=auth.uid() and pr.role='student' and pr.account_status='active';
  if target_property is null then raise exception 'Only verified visitors and former tenants can review this property'; end if;
  insert into public.reviews(student_id,property_id,rating,body,display_name,verification_type)
  values(auth.uid(),target_property,p_rating,trim(p_body),coalesce(nullif(display,''),'Verified student'),verification);
  perform set_config('app.findro_rating_action','on',true);
  update public.properties set review_count=(select count(*) from public.reviews where property_id=target_property and status='published'),
    average_rating=coalesce((select round(avg(rating)::numeric,1) from public.reviews where property_id=target_property and status='published'),0) where id=target_property;
end; $$;

create or replace function public.admin_set_review_status(p_review_id uuid, p_status text)
returns void language plpgsql security definer set search_path=public as $$
declare target_property uuid;
begin
  if not public.is_findro_admin() then raise exception 'Admin access required'; end if;
  if p_status not in ('published','hidden') then raise exception 'Invalid review status'; end if;
  update public.reviews set status=p_status where id=p_review_id returning property_id into target_property;
  if target_property is null then raise exception 'Review not found'; end if;
  perform set_config('app.findro_rating_action','on',true);
  update public.properties set
    review_count=(select count(*) from public.reviews where property_id=target_property and status='published'),
    average_rating=coalesce((select round(avg(rating)::numeric,1) from public.reviews where property_id=target_property and status='published'),0)
  where id=target_property;
end; $$;

-- RLS policies.
alter table public.profiles enable row level security;
alter table public.owner_contacts enable row level security;
alter table public.properties enable row level security;
alter table public.property_rooms enable row level security;
alter table public.property_images enable row level security;
alter table public.favourites enable row level security;
alter table public.enquiries enable row level security;
alter table public.reviews enable row level security;
alter table public.review_eligibilities enable row level security;
alter table public.property_reports enable row level security;
alter table public.property_views enable row level security;
alter table public.owner_verification_documents enable row level security;
alter table public.notifications enable row level security;

-- Reset policies so schema can safely be re-run after a partial setup.
drop policy if exists "profiles readable by owner" on public.profiles;
drop policy if exists "owners read student profiles on their enquiries" on public.profiles;
drop policy if exists "users create own profile" on public.profiles;
drop policy if exists "users update own profile" on public.profiles;
drop policy if exists "admin reads all profiles" on public.profiles;
create policy "profiles readable by owner" on public.profiles for select to authenticated using (id=auth.uid());
create policy "owners read student profiles on their enquiries" on public.profiles for select to authenticated using (exists(select 1 from public.enquiries e where e.student_id=profiles.id and e.owner_id=auth.uid()));
create policy "admin reads all profiles" on public.profiles for select to authenticated using (public.is_findro_admin());
drop policy if exists "students update own profile basics" on public.profiles;
create policy "students update own profile basics" on public.profiles for update to authenticated using (id=auth.uid()) with check (id=auth.uid());
revoke update on public.profiles from authenticated;
grant update(first_name,last_name,email,college,gender,business_name,city) on public.profiles to authenticated;

revoke all on public.owner_contacts from anon, authenticated;

drop policy if exists "published properties public" on public.properties;
drop policy if exists "landlords insert own properties" on public.properties;
drop policy if exists "landlords update own properties" on public.properties;
drop policy if exists "landlords delete own properties" on public.properties;
drop policy if exists "admin manages properties" on public.properties;
create policy "published properties public" on public.properties for select using ((status='published' and public.is_active_findro_owner(owner_id)) or owner_id=auth.uid() or public.is_findro_admin());
create policy "landlords insert pending properties" on public.properties for insert to authenticated with check (owner_id=auth.uid() and status='pending' and not owner_verified and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='landlord' and p.landlord_status='approved' and p.account_status='active'));
create policy "landlords update own properties" on public.properties for update to authenticated using (owner_id=auth.uid()) with check (owner_id=auth.uid());
create policy "landlords delete own properties" on public.properties for delete to authenticated using (owner_id=auth.uid() or public.is_findro_admin());
create policy "admin manages properties" on public.properties for all to authenticated using (public.is_findro_admin()) with check (public.is_findro_admin());

drop policy if exists "rooms visible with property" on public.property_rooms;
drop policy if exists "landlords manage own rooms" on public.property_rooms;
drop policy if exists "admin manages rooms" on public.property_rooms;
create policy "rooms visible with property" on public.property_rooms for select using (exists(select 1 from public.properties p where p.id=property_id and ((p.status='published' and public.is_active_findro_owner(p.owner_id)) or p.owner_id=auth.uid() or public.is_findro_admin())));
create policy "landlords manage own rooms" on public.property_rooms for all to authenticated using (exists(select 1 from public.properties p where p.id=property_id and p.owner_id=auth.uid())) with check (exists(select 1 from public.properties p where p.id=property_id and p.owner_id=auth.uid()));
create policy "admin manages rooms" on public.property_rooms for all to authenticated using (public.is_findro_admin()) with check (public.is_findro_admin());

drop policy if exists "published property images public" on public.property_images;
drop policy if exists "owner manages property images" on public.property_images;
create policy "published property images public" on public.property_images for select using (exists(select 1 from public.properties p where p.id=property_id and ((p.status='published' and public.is_active_findro_owner(p.owner_id)) or public.is_findro_admin())));
create policy "owner manages property images" on public.property_images for all to authenticated using (exists(select 1 from public.properties p where p.id=property_id and p.owner_id=auth.uid())) with check (exists(select 1 from public.properties p where p.id=property_id and p.owner_id=auth.uid()));
drop policy if exists "students manage own favourites" on public.favourites;
drop policy if exists "students and owners read related enquiries" on public.enquiries;
drop policy if exists "students create own enquiries" on public.enquiries;
drop policy if exists "landlords update enquiry status" on public.enquiries;
drop policy if exists "reviews public read" on public.reviews;
drop policy if exists "students create own reviews" on public.reviews;
drop policy if exists "admins manage reviews" on public.reviews;
drop policy if exists "review eligibility admin read" on public.review_eligibilities;
drop policy if exists "admin manages review eligibility" on public.review_eligibilities;
drop policy if exists "students create own property reports" on public.property_reports;
drop policy if exists "admins read and manage property reports" on public.property_reports;
drop policy if exists "owners view their property views" on public.property_views;
drop policy if exists "admins read owner verification docs" on public.owner_verification_documents;
drop policy if exists "owners upload verification docs" on public.owner_verification_documents;
drop policy if exists "users read own notifications" on public.notifications;
drop policy if exists "users update own notifications" on public.notifications;
create policy "students manage own favourites" on public.favourites for all to authenticated using (student_id=auth.uid()) with check (student_id=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='student' and p.account_status='active'));
create policy "students and owners read related enquiries" on public.enquiries for select to authenticated using (student_id=auth.uid() or owner_id=auth.uid() or public.is_findro_admin());
create policy "students create own enquiries" on public.enquiries for insert to authenticated with check (student_id=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='student' and p.account_status='active'));
create policy "landlords update enquiry status" on public.enquiries for update to authenticated using (owner_id=auth.uid()) with check (owner_id=auth.uid());
grant update(status) on public.enquiries to authenticated;
create policy "reviews public read" on public.reviews for select using ((status='published' and exists(select 1 from public.properties p where p.id=property_id and p.status='published' and public.is_active_findro_owner(p.owner_id))) or public.is_findro_admin());
create policy "admins manage reviews" on public.reviews for all to authenticated using (public.is_findro_admin()) with check (public.is_findro_admin());
revoke insert, update, delete on public.reviews from authenticated;
create policy "review eligibility admin read" on public.review_eligibilities for select to authenticated using (student_id=auth.uid() or public.is_findro_admin());
create policy "admin manages review eligibility" on public.review_eligibilities for all to authenticated using (public.is_findro_admin()) with check (public.is_findro_admin());
create policy "students create own property reports" on public.property_reports for insert to authenticated with check (reporter_id=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='student' and p.account_status='active'));
create policy "admins read and manage property reports" on public.property_reports for all to authenticated using (public.is_findro_admin()) with check (public.is_findro_admin());
create policy "owners view their property views" on public.property_views for select to authenticated using (exists(select 1 from public.properties p where p.id=property_id and p.owner_id=auth.uid()) or public.is_findro_admin());
create policy "admins read owner verification docs" on public.owner_verification_documents for select to authenticated using (public.is_findro_admin() or owner_id=auth.uid());
create policy "owners upload verification docs" on public.owner_verification_documents for insert to authenticated with check (owner_id=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and (p.requested_role='landlord' or p.role='landlord')));
create policy "users read own notifications" on public.notifications for select to authenticated using (user_id=auth.uid());
create policy "users update own notifications" on public.notifications for update to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());

-- RPC access grants.
revoke all on function public.get_property_contact(text) from public, anon;
grant execute on function public.get_property_contact(text) to authenticated;
revoke all on function public.save_owner_contact(text,text,text) from public, anon;
grant execute on function public.save_owner_contact(text,text,text) to authenticated;
revoke all on function public.track_property_view(text) from public;
grant execute on function public.track_property_view(text) to anon, authenticated;
revoke all on function public.can_review_property(text) from public;
grant execute on function public.can_review_property(text) to authenticated;
revoke all on function public.submit_property_review(text,integer,text) from public, anon;
grant execute on function public.submit_property_review(text,integer,text) to authenticated;
revoke all on function public.admin_review_owner(uuid,boolean,boolean) from public, anon;
grant execute on function public.admin_review_owner(uuid,boolean,boolean) to authenticated;
revoke all on function public.admin_review_property(uuid,boolean,text) from public, anon;
grant execute on function public.admin_review_property(uuid,boolean,text) to authenticated;
revoke all on function public.admin_get_owner_contact(uuid) from public, anon;
grant execute on function public.admin_get_owner_contact(uuid) to authenticated;
revoke all on function public.admin_verify_owner_contact(uuid,boolean) from public, anon;
grant execute on function public.admin_verify_owner_contact(uuid,boolean) to authenticated;
revoke all on function public.admin_set_account_status(uuid,text) from public, anon;
grant execute on function public.admin_set_account_status(uuid,text) to authenticated;
revoke all on function public.admin_update_report(uuid,text) from public, anon;
grant execute on function public.admin_update_report(uuid,text) to authenticated;
revoke all on function public.admin_set_review_status(uuid,text) from public, anon;
grant execute on function public.admin_set_review_status(uuid,text) to authenticated;
revoke all on function public.admin_grant_review_eligibility(uuid,uuid,text) from public, anon;
grant execute on function public.admin_grant_review_eligibility(uuid,uuid,text) to authenticated;

-- Public listing images; verification documents are private.
insert into storage.buckets(id,name,public) values('property-images','property-images',true) on conflict(id) do nothing;
insert into storage.buckets(id,name,public) values('owner-verification','owner-verification',false) on conflict(id) do nothing;
update storage.buckets set file_size_limit=5242880, allowed_mime_types=array['image/jpeg','image/png','image/webp'] where id='property-images';
update storage.buckets set file_size_limit=10485760, allowed_mime_types=array['image/jpeg','image/png','image/webp','application/pdf'] where id='owner-verification';
drop policy if exists "public can view property images" on storage.objects;
drop policy if exists "landlords upload own property images" on storage.objects;
drop policy if exists "landlords update own property images" on storage.objects;
drop policy if exists "landlords delete own property images" on storage.objects;
create policy "public can view property images" on storage.objects for select using (bucket_id='property-images');
create policy "landlords upload own property images" on storage.objects for insert to authenticated with check (bucket_id='property-images' and (storage.foldername(name))[1]=auth.uid()::text and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='landlord' and p.landlord_status='approved'));
create policy "landlords update own property images" on storage.objects for update to authenticated using (bucket_id='property-images' and (storage.foldername(name))[1]=auth.uid()::text) with check (bucket_id='property-images' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "landlords delete own property images" on storage.objects for delete to authenticated using (bucket_id='property-images' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "owners upload private verification documents" on storage.objects;
drop policy if exists "owners and admins read private verification documents" on storage.objects;
create policy "owners upload private verification documents" on storage.objects for insert to authenticated with check (bucket_id='owner-verification' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "owners and admins read private verification documents" on storage.objects for select to authenticated using (bucket_id='owner-verification' and ((storage.foldername(name))[1]=auth.uid()::text or public.is_findro_admin()));

-- First administrator must be assigned manually in the Supabase SQL editor after verifying the account:
-- select set_config('app.findro_admin_action','on',true);
-- update public.profiles set role='admin' where id='YOUR_AUTH_USER_UUID';
