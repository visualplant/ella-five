-- Duplicate tips: also treat a repeat from the same list member (any IP) as a duplicate.
-- Function body only; no table changes.

-- Record one confirmed tip. Matches an existing person first; otherwise inserts a pending
-- directory person. Returns what happened so the server can send one notice.
create or replace function public.ella_record_tip(
  write_token text, p_source text, p_name text, p_url text default null, p_category text default null,
  p_note text default null, p_query text default null, p_submitted_by_slug text default null,
  p_submitted_by_name text default null, p_ip_hash text default null, p_list_slug text default null
) returns jsonb language plpgsql security definer set search_path = private, public as $$
declare
  clean_name text := trim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  folded text := private.ella_fold_name(p_name);
  norm_url text := case when nullif(trim(coalesce(p_url, '')), '') is null then null else public.normalize_person_url(trim(p_url)) end;
  url_host text;
  shared text[] := array['github.com','gist.github.com','linkedin.com','x.com','twitter.com','medium.com','substack.com',
    'youtube.com','instagram.com','facebook.com','threads.net','bsky.app','huggingface.co','scholar.google.com',
    'google.com','wikipedia.org','en.wikipedia.org','wikidata.org','notion.site','vercel.app','github.io','netlify.app',
    'pages.dev','blogspot.com','wordpress.com'];
  recent int; total int;
  v_person public.person%rowtype;
  v_claim uuid;
  v_list text := nullif(trim(coalesce(p_list_slug, '')), '');
  v_created boolean := false;
  v_matched boolean := false;
  v_tip uuid;
begin
  perform private.ella_check_write(write_token);
  if p_source not in ('rising', 'people') then raise exception 'bad source'; end if;
  if length(clean_name) < 3 or length(clean_name) > 120 or folded = '' then
    return jsonb_build_object('ok', false, 'error', 'name');
  end if;

  -- Same limits as the old suggestion queue: 5 per hashed IP per hour, 500 a day overall.
  select count(*) into recent from private.person_tip
    where ip_hash = p_ip_hash and created_at > now() - interval '1 hour';
  select count(*) into total from private.person_tip where created_at > now() - interval '1 day';
  if recent >= 5 or total >= 500 then
    return jsonb_build_object('ok', false, 'error', 'rate_limited');
  end if;

  -- Suppressed or removed: never added, and the tip is dropped (nothing stored).
  if private.ella_name_suppressed(clean_name) then
    return jsonb_build_object('ok', true, 'suppressed', true);
  end if;

  url_host := case when norm_url is null then null else split_part(regexp_replace(norm_url, '^https://', ''), '/', 1) end;

  -- 1) The person is on Ella's lists: link by slug (current or retired).
  if v_list is not null then
    select p.* into v_person from public.person p
      where p.status <> 'suppressed'
        and (p.slug = v_list or exists (select 1 from public.slug_history h where h.person_id = p.id and h.slug = v_list))
      limit 1;
    v_matched := true;
  end if;

  -- 2) Same folded name; prefer a matching link (exact URL, or the same personal-site host),
  --    then featured > rising > directory, then published, then oldest.
  if v_person.id is null then
    select p.* into v_person from public.person p
      where p.status <> 'suppressed' and private.ella_fold_name(p.full_name) = folded
      order by
        (norm_url is not null and exists (
          select 1 from public.person_link l where l.person_id = p.id and (
            l.normalized_url = norm_url
            or (url_host <> all(shared) and split_part(regexp_replace(l.normalized_url, '^https://', ''), '/', 1) = url_host)))) desc,
        case p.tier when 'featured' then 0 when 'rising' then 1 else 2 end,
        (p.status = 'published') desc,
        p.created_at
      limit 1;
    if v_person.id is not null then v_matched := true; end if;
  end if;

  -- 3) An approved self-claimed Directory listing with the same name.
  if v_person.id is null and not v_matched then
    select c.id into v_claim from private.profile_claim c
      where c.status = 'approved' and private.ella_fold_name(c.full_name) = folded
      order by c.reviewed_at desc nulls last limit 1;
    if v_claim is not null then v_matched := true; end if;
  end if;

  -- One tip per person per day from the same IP or the same list member; repeats are a
  -- quiet success with no notice.
  if exists (select 1 from private.person_tip t
             where t.created_at > now() - interval '1 day'
               and (t.ip_hash is not distinct from p_ip_hash
                 or (nullif(trim(coalesce(p_submitted_by_slug, '')), '') is not null and t.submitted_by_slug = trim(p_submitted_by_slug)))
               and ((v_person.id is not null and t.person_id = v_person.id)
                 or (v_list is not null and t.list_slug = v_list)
                 or (v_claim is not null and t.claim_id = v_claim))) then
    return jsonb_build_object('ok', true, 'duplicate', true);
  end if;

  -- 4) Unknown: insert a pending directory person with Ella-owned fields only
  --    (same shape as ella_insert_directory_person, but status 'pending' and added_via 'tip').
  if v_person.id is null and not v_matched then
    insert into public.person (slug, full_name, tier, status, ai_associated, qualification_notes,
        indexable, provider_used, added_via)
      values (public.next_person_slug(clean_name), clean_name, 'directory', 'pending', null,
        'Added from a tip; awaiting Ella''s review.', false, 'ella', 'tip')
      returning * into v_person;
    v_created := true;
  end if;

  insert into private.person_tip (person_id, list_slug, claim_id, name_submitted, url, category, note, query,
      source, submitted_by_slug, submitted_by_name, ip_hash, matched_existing, created_person)
    values (v_person.id, case when v_person.id is null then v_list end, v_claim, clean_name,
      nullif(trim(coalesce(p_url, '')), ''), p_category, nullif(trim(coalesce(p_note, '')), ''),
      nullif(trim(coalesce(p_query, '')), ''), p_source, nullif(trim(coalesce(p_submitted_by_slug, '')), ''),
      nullif(trim(coalesce(p_submitted_by_name, '')), ''), p_ip_hash, v_matched, v_created)
    returning id into v_tip;

  return jsonb_build_object(
    'ok', true, 'tip_id', v_tip, 'matched_existing', v_matched, 'created_person', v_created,
    'person', case when v_person.id is null then null else jsonb_build_object(
      'id', v_person.id, 'slug', v_person.slug, 'full_name', v_person.full_name,
      'tier', v_person.tier, 'status', v_person.status) end,
    'list_slug', case when v_person.id is null then v_list end,
    'claim_id', v_claim);
end $$;

