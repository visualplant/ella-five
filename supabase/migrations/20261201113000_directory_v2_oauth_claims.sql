-- Claims now require an OAuth sign-in (GitHub or LinkedIn via Supabase Auth).
-- The provider identity is stored on the claim; no email is stored.
alter table private.profile_claim add column if not exists auth_provider text
  check (auth_provider is null or auth_provider in ('github', 'linkedin_oidc'));
alter table private.profile_claim add column if not exists auth_subject text;
alter table private.profile_claim add column if not exists auth_login text;
alter table private.profile_claim add column if not exists auth_name text;
alter table private.profile_claim add column if not exists auth_verified_at timestamptz;
create unique index if not exists profile_claim_identity_open_idx
  on private.profile_claim (auth_provider, auth_subject)
  where auth_provider is not null and status <> 'rejected';

-- Create or update the one open claim for a signed-in identity. Verified at once; approval is Ella's.
create or replace function public.ella_upsert_auth_claim(
  write_token text, p_key_hash text, p_verify_token text, p_provider text, p_subject text,
  p_login text, p_auth_name text, p_full_name text, p_role text, p_org text, p_bio text,
  p_links jsonb, p_ip_hash text
) returns jsonb language plpgsql security definer set search_path = private, public as $$
declare recent int; existing uuid; new_id uuid;
begin
  perform private.ella_check_write(write_token);
  if p_provider not in ('github', 'linkedin_oidc') or coalesce(p_subject, '') = '' then
    raise exception 'bad identity';
  end if;
  select count(*) into recent from private.profile_claim
    where ip_hash = p_ip_hash and updated_at > now() - interval '1 hour';
  if recent >= 10 then
    return jsonb_build_object('ok', false, 'error', 'rate_limited');
  end if;
  select id into existing from private.profile_claim
    where auth_provider = p_provider and auth_subject = p_subject and status <> 'rejected';
  if existing is not null then
    update private.profile_claim set key_hash = p_key_hash, full_name = trim(p_full_name),
      role = nullif(trim(p_role), ''), org = nullif(trim(p_org), ''), bio = nullif(trim(p_bio), ''),
      links = coalesce(p_links, '[]'::jsonb), auth_login = p_login, auth_name = p_auth_name,
      auth_verified_at = now(), updated_at = now(),
      -- An edit to an approved listing goes back to Ella for review.
      status = 'verified', reviewed_at = null
    where id = existing;
    return jsonb_build_object('ok', true, 'id', existing, 'updated', true);
  end if;
  insert into private.profile_claim (key_hash, verify_token, full_name, role, org, bio, links, ip_hash,
      auth_provider, auth_subject, auth_login, auth_name, auth_verified_at, status)
    values (p_key_hash, p_verify_token, trim(p_full_name), nullif(trim(p_role), ''), nullif(trim(p_org), ''),
      nullif(trim(p_bio), ''), coalesce(p_links, '[]'::jsonb), p_ip_hash,
      p_provider, p_subject, p_login, p_auth_name, now(), 'verified')
    returning id into new_id;
  return jsonb_build_object('ok', true, 'id', new_id);
end $$;
revoke all on function public.ella_upsert_auth_claim(text, text, text, text, text, text, text, text, text, text, text, jsonb, text) from public;
grant execute on function public.ella_upsert_auth_claim(text, text, text, text, text, text, text, text, text, text, text, jsonb, text) to anon;

-- The old email/site-only create path is retired: claims must come from a signed-in identity.
revoke execute on function public.ella_create_claim(text, text, text, text, text, text, text, jsonb, text, text, text) from anon;

-- Queue: also hide the provider subject id.
create or replace function public.ella_directory_queue(write_token text, p_limit int default 200)
returns jsonb language plpgsql security definer set search_path = private, public as $$
begin
  perform private.ella_check_write(write_token);
  return jsonb_build_object(
    'suggestions', coalesce((select jsonb_agg(to_jsonb(s) - 'ip_hash' order by s.created_at desc)
      from (select * from private.person_suggestion order by created_at desc limit p_limit) s), '[]'::jsonb),
    'claims', coalesce((select jsonb_agg(
        (to_jsonb(c) - 'key_hash' - 'email' - 'email_code_hash' - 'ip_hash' - 'verify_token' - 'auth_subject') order by c.created_at desc)
      from (select * from private.profile_claim order by created_at desc limit p_limit) c), '[]'::jsonb)
  );
end $$;

-- Public read of approved, self-described directory listings.
drop function if exists public.ella_approved_claims(text);
create function public.ella_approved_claims(p_name text default null)
returns table (id uuid, full_name text, role text, org text, bio text, links jsonb,
               auth_provider text, auth_login text, site_verified_url text, reviewed_at timestamptz)
language sql security definer set search_path = private, public stable as $$
  select c.id, c.full_name, c.role, c.org, c.bio, c.links, c.auth_provider, c.auth_login,
         c.site_verified_url, c.reviewed_at
  from private.profile_claim c
  where c.status = 'approved' and c.auth_provider is not null
    and (p_name is null or lower(c.full_name) = lower(trim(p_name)))
  order by c.reviewed_at desc
  limit 20;
$$;
revoke all on function public.ella_approved_claims(text) from public;
grant execute on function public.ella_approved_claims(text) to anon;
