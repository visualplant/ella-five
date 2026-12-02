-- Flag a Directory claim when someone asks for removal via /privacy/remove.
-- The claim is not deleted here; Ella reviews it from the directory queue and email.

alter table private.profile_claim add column if not exists removal_requested_at timestamptz;

create or replace function public.ella_list_claims_by_name(write_token text, p_name text)
returns jsonb language plpgsql security definer set search_path = private, public as $$
begin
  perform private.ella_check_write(write_token);
  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', c.id,
        'full_name', c.full_name,
        'status', c.status,
        'auth_provider', c.auth_provider,
        'auth_login', c.auth_login,
        'links', c.links,
        'site_verified_url', c.site_verified_url,
        'removal_requested_at', c.removal_requested_at
      )
      order by c.created_at desc
    )
    from private.profile_claim c
    where lower(c.full_name) = lower(trim(p_name))
      and c.status <> 'rejected'
  ), '[]'::jsonb);
end $$;

create or replace function public.ella_flag_claim_removal(write_token text, p_id uuid)
returns jsonb language plpgsql security definer set search_path = private, public as $$
declare n int;
begin
  perform private.ella_check_write(write_token);
  update private.profile_claim
    set removal_requested_at = coalesce(removal_requested_at, now()), updated_at = now()
    where id = p_id and status <> 'rejected';
  get diagnostics n = row_count;
  return jsonb_build_object('ok', n = 1);
end $$;

revoke all on function public.ella_list_claims_by_name(text, text) from public;
revoke all on function public.ella_flag_claim_removal(text, uuid) from public;
grant execute on function public.ella_list_claims_by_name(text, text) to anon;
grant execute on function public.ella_flag_claim_removal(text, uuid) to anon;
