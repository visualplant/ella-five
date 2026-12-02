-- Directory v2: a suggest-a-person queue and self-claimed profiles.
-- Both tables live in the private schema with RLS on and no policies, so the
-- anon role can never read or write them directly. The site server calls the
-- security-definer functions below with the directory write token; only
-- approved, email-free claim fields are ever readable without that token.

create table if not exists private.person_suggestion (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 3 and 80),
  link text check (link is null or length(link) <= 300),
  note text check (note is null or length(note) <= 500),
  query text check (query is null or length(query) <= 100),
  ip_hash text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'duplicate')),
  review_note text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index if not exists person_suggestion_created_idx on private.person_suggestion (created_at desc);
create index if not exists person_suggestion_ip_idx on private.person_suggestion (ip_hash, created_at desc);
alter table private.person_suggestion enable row level security;

create table if not exists private.profile_claim (
  id uuid primary key default gen_random_uuid(),
  key_hash text not null,
  verify_token text not null unique,
  full_name text not null check (length(full_name) between 3 and 80),
  role text check (role is null or length(role) <= 80),
  org text check (org is null or length(org) <= 80),
  bio text check (bio is null or length(bio) <= 300),
  links jsonb not null default '[]'::jsonb,
  email text check (email is null or length(email) <= 200),
  email_domain text,
  email_code_hash text,
  email_code_expires timestamptz,
  email_sends int not null default 0,
  email_verified_at timestamptz,
  site_verified_at timestamptz,
  site_verified_url text,
  github_verified_at timestamptz,
  github_verified_login text,
  status text not null default 'unverified' check (status in ('unverified', 'verified', 'approved', 'rejected')),
  review_note text,
  ip_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index if not exists profile_claim_created_idx on private.profile_claim (created_at desc);
create index if not exists profile_claim_ip_idx on private.profile_claim (ip_hash, created_at desc);
create index if not exists profile_claim_name_idx on private.profile_claim (lower(full_name));
alter table private.profile_claim enable row level security;

create or replace function private.ella_check_write(write_token text)
returns void language plpgsql security definer set search_path = private, public as $$
declare expected text; given text;
begin
  select s.sha256 into expected from private.app_secret s where s.name = 'directory_write';
  given := encode(extensions.digest(convert_to(coalesce(write_token, ''), 'utf8'), 'sha256'), 'hex');
  if expected is null or given is distinct from expected then
    raise exception 'not authorized';
  end if;
end $$;
revoke all on function private.ella_check_write(text) from public, anon, authenticated;

-- Suggest a person. Rate limited per hashed IP and globally.
create or replace function public.ella_suggest_person(
  write_token text, p_name text, p_link text default null, p_note text default null,
  p_query text default null, p_ip_hash text default null
) returns jsonb language plpgsql security definer set search_path = private, public as $$
declare recent int; total int; new_id uuid;
begin
  perform private.ella_check_write(write_token);
  select count(*) into recent from private.person_suggestion
    where ip_hash = p_ip_hash and created_at > now() - interval '1 hour';
  select count(*) into total from private.person_suggestion
    where created_at > now() - interval '1 day';
  if recent >= 5 or total >= 500 then
    return jsonb_build_object('ok', false, 'error', 'rate_limited');
  end if;
  if exists (select 1 from private.person_suggestion
             where lower(name) = lower(trim(p_name)) and status = 'pending') then
    return jsonb_build_object('ok', true, 'duplicate', true);
  end if;
  insert into private.person_suggestion (name, link, note, query, ip_hash)
    values (trim(p_name), nullif(trim(p_link), ''), nullif(trim(p_note), ''), p_query, p_ip_hash)
    returning id into new_id;
  return jsonb_build_object('ok', true, 'id', new_id);
end $$;

-- Create a claim. Returns the id; the caller already holds the plain key and token.
create or replace function public.ella_create_claim(
  write_token text, p_key_hash text, p_verify_token text, p_full_name text,
  p_role text, p_org text, p_bio text, p_links jsonb, p_email text, p_email_domain text,
  p_ip_hash text
) returns jsonb language plpgsql security definer set search_path = private, public as $$
declare recent int; total int; new_id uuid;
begin
  perform private.ella_check_write(write_token);
  select count(*) into recent from private.profile_claim
    where ip_hash = p_ip_hash and created_at > now() - interval '1 hour';
  select count(*) into total from private.profile_claim
    where created_at > now() - interval '1 day';
  if recent >= 5 or total >= 300 then
    return jsonb_build_object('ok', false, 'error', 'rate_limited');
  end if;
  insert into private.profile_claim (key_hash, verify_token, full_name, role, org, bio, links, email, email_domain, ip_hash)
    values (p_key_hash, p_verify_token, trim(p_full_name), nullif(trim(p_role), ''), nullif(trim(p_org), ''),
            nullif(trim(p_bio), ''), coalesce(p_links, '[]'::jsonb), nullif(lower(trim(p_email)), ''),
            nullif(lower(trim(p_email_domain)), ''), p_ip_hash)
    returning id into new_id;
  return jsonb_build_object('ok', true, 'id', new_id);
end $$;

-- Server-side read of one claim (includes the email; never returned to browsers).
create or replace function public.ella_get_claim(write_token text, p_id uuid)
returns jsonb language plpgsql security definer set search_path = private, public as $$
declare r jsonb;
begin
  perform private.ella_check_write(write_token);
  select to_jsonb(c) into r from private.profile_claim c where c.id = p_id;
  return r;
end $$;

-- Record a verification step. p_method: 'site' | 'github' | 'email_code' | 'email_verified'.
create or replace function public.ella_claim_mark(
  write_token text, p_id uuid, p_method text, p_value text default null, p_expires timestamptz default null
) returns jsonb language plpgsql security definer set search_path = private, public as $$
begin
  perform private.ella_check_write(write_token);
  if p_method = 'site' then
    update private.profile_claim set site_verified_at = now(), site_verified_url = p_value, updated_at = now() where id = p_id;
  elsif p_method = 'github' then
    update private.profile_claim set github_verified_at = now(), github_verified_login = p_value, updated_at = now() where id = p_id;
  elsif p_method = 'email_code' then
    update private.profile_claim set email_code_hash = p_value, email_code_expires = p_expires,
      email_sends = email_sends + 1, updated_at = now() where id = p_id;
  elsif p_method = 'email_verified' then
    update private.profile_claim set email_verified_at = now(), email_code_hash = null, updated_at = now() where id = p_id;
  else
    raise exception 'bad method';
  end if;
  update private.profile_claim set status = 'verified'
    where id = p_id and status = 'unverified'
      and (site_verified_at is not null or github_verified_at is not null or email_verified_at is not null);
  return (select jsonb_build_object('ok', true, 'status', status) from private.profile_claim where id = p_id);
end $$;

-- Admin queue: suggestions and claims, emails reduced to their domain.
create or replace function public.ella_directory_queue(write_token text, p_limit int default 200)
returns jsonb language plpgsql security definer set search_path = private, public as $$
begin
  perform private.ella_check_write(write_token);
  return jsonb_build_object(
    'suggestions', coalesce((select jsonb_agg(to_jsonb(s) - 'ip_hash' order by s.created_at desc)
      from (select * from private.person_suggestion order by created_at desc limit p_limit) s), '[]'::jsonb),
    'claims', coalesce((select jsonb_agg(
        (to_jsonb(c) - 'key_hash' - 'email' - 'email_code_hash' - 'ip_hash' - 'verify_token') order by c.created_at desc)
      from (select * from private.profile_claim order by created_at desc limit p_limit) c), '[]'::jsonb)
  );
end $$;

-- Admin review. p_kind: 'suggestion' | 'claim'. A claim can only be approved once verified.
create or replace function public.ella_directory_review(
  write_token text, p_kind text, p_id uuid, p_status text, p_note text default null
) returns jsonb language plpgsql security definer set search_path = private, public as $$
declare n int;
begin
  perform private.ella_check_write(write_token);
  if p_kind = 'suggestion' then
    update private.person_suggestion set status = p_status, review_note = p_note, reviewed_at = now() where id = p_id;
  elsif p_kind = 'claim' then
    if p_status = 'approved' and not exists (select 1 from private.profile_claim where id = p_id and status in ('verified', 'approved')) then
      return jsonb_build_object('ok', false, 'error', 'not_verified');
    end if;
    update private.profile_claim set status = p_status, review_note = p_note, reviewed_at = now(), updated_at = now() where id = p_id;
  else
    raise exception 'bad kind';
  end if;
  get diagnostics n = row_count;
  return jsonb_build_object('ok', n = 1);
end $$;

-- Public read: approved claims only, no email or tokens.
create or replace function public.ella_approved_claims(p_name text default null)
returns table (id uuid, full_name text, role text, org text, bio text, links jsonb,
               email_domain_verified boolean, site_verified_url text, github_verified_login text, reviewed_at timestamptz)
language sql security definer set search_path = private, public stable as $$
  select c.id, c.full_name, c.role, c.org, c.bio, c.links,
         c.email_verified_at is not null, c.site_verified_url, c.github_verified_login, c.reviewed_at
  from private.profile_claim c
  where c.status = 'approved' and (p_name is null or lower(c.full_name) = lower(trim(p_name)))
  order by c.reviewed_at desc
  limit 20;
$$;

revoke all on function public.ella_suggest_person(text, text, text, text, text, text) from public;
revoke all on function public.ella_create_claim(text, text, text, text, text, text, text, jsonb, text, text, text) from public;
revoke all on function public.ella_get_claim(text, uuid) from public;
revoke all on function public.ella_claim_mark(text, uuid, text, text, timestamptz) from public;
revoke all on function public.ella_directory_queue(text, int) from public;
revoke all on function public.ella_directory_review(text, text, uuid, text, text) from public;
revoke all on function public.ella_approved_claims(text) from public;
grant execute on function public.ella_suggest_person(text, text, text, text, text, text) to anon;
grant execute on function public.ella_create_claim(text, text, text, text, text, text, text, jsonb, text, text, text) to anon;
grant execute on function public.ella_get_claim(text, uuid) to anon;
grant execute on function public.ella_claim_mark(text, uuid, text, text, timestamptz) to anon;
grant execute on function public.ella_directory_queue(text, int) to anon;
grant execute on function public.ella_directory_review(text, text, uuid, text, text) to anon;
grant execute on function public.ella_approved_claims(text) to anon;
