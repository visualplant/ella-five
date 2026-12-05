-- Tips are stored for real, and a tipped person joins the directory right away.
--
-- * private.person_tip holds every confirmed tip (Rising Stars and People page).
--   It is private: RLS on, no policies, no anon/authenticated grants. Tip notes and
--   who sent them never reach a public page or API. No email address is stored;
--   a list member is recorded by their public list slug and name only.
-- * A tipped person who is not already known is inserted into public.person
--   (tier 'directory', the same Ella-owned fields as ella_insert_directory_person)
--   with status 'pending'. VISIBILITY SETTING: public.person.status. 'pending' rows are
--   not public anywhere (the anon RLS policy only exposes status = 'published', and the
--   live site's search does not read public.person at all). Ella publishes a tipped
--   person by setting status = 'published' (ella_tipped_person_review below).
-- * Suppressed names (public.suppression, typo and partial last-name variants included)
--   are never added, and the tip itself is dropped, not stored.
-- * private.person_suggestion is left as it is (legacy queue for /api/directory/suggest);
--   new tips no longer write to it.
-- Additive only: no existing column, row, or function signature changes.

alter table public.person add column if not exists added_via text;
comment on column public.person.added_via is
  'How the row entered the directory when not by Ella''s research: ''tip'' = added from a confirmed tip. Null for research and list rows.';

-- Name folding shared by matching and suppression (accents, case, punctuation).
create or replace function private.ella_fold_name(s text)
returns text language sql immutable set search_path = private, public as $$
  select trim(regexp_replace(lower(translate(coalesce(s, ''),
    'ÀÁÂÃÄÅàáâãäåÈÉÊËèéêëÌÍÎÏìíîïÒÓÔÕÖØòóôõöøÙÚÛÜùúûüÝýÿÑñÇçŠšŽžŁłĆćŃńŚśŹźŻżĘęĄąŐőŰűČčŘřĎďŤťŇňĚěŮůĞğİıŞşȘșȚțĀāĒēĪīŌōŪū',
    'AAAAAAaaaaaaEEEEeeeeIIIIiiiiOOOOOOooooooUUUUuuuuYyyNnCcSsZzLlCcNnSsZzZzEeAaOoUuCcRrDdTtNnEeUuGgIiSsSsTtAaEeIiOoUu')),
    '[^a-z0-9]+', ' ', 'g'));
$$;

-- Same rule as the site's nameMatchesSuppression: exact, or same first names with a last
-- name that is an extension or a 3+ letter prefix of the suppressed one.
create or replace function private.ella_name_suppressed(p_name text)
returns boolean language plpgsql stable security definer set search_path = private, public as $$
declare q text := private.ella_fold_name(p_name); s text; qw text[]; sw text[]; ql text; sl text;
begin
  if q = '' then return false; end if;
  for s in select private.ella_fold_name(normalized_name) from public.suppression loop
    if s = '' then continue; end if;
    if q = s then return true; end if;
    qw := regexp_split_to_array(q, ' '); sw := regexp_split_to_array(s, ' ');
    if array_length(qw, 1) < 2 or array_length(sw, 1) < 2 then continue; end if;
    if array_to_string(qw[1:array_length(qw, 1) - 1], ' ') <> array_to_string(sw[1:array_length(sw, 1) - 1], ' ') then continue; end if;
    ql := qw[array_length(qw, 1)]; sl := sw[array_length(sw, 1)];
    if ql = sl or (length(sl) >= 3 and left(ql, length(sl)) = sl) or (length(ql) >= 3 and left(sl, length(ql)) = ql) then
      return true;
    end if;
  end loop;
  return exists (select 1 from public.person p
                 where p.status = 'suppressed' and private.ella_fold_name(p.full_name) = q);
end $$;

create table if not exists private.person_tip (
  id uuid primary key default gen_random_uuid(),
  -- The directory person this tip is about (new or existing). Deleting the person deletes its tips.
  person_id uuid references public.person(id) on delete cascade,
  -- Set when the person is on Ella's lists (site files) but has no public.person row yet.
  list_slug text check (list_slug is null or length(list_slug) <= 120),
  -- Set when the person matched an approved self-claimed Directory listing.
  claim_id uuid references private.profile_claim(id) on delete cascade,
  name_submitted text not null check (length(name_submitted) between 1 and 120),
  url text check (url is null or length(url) <= 300),
  category text check (category is null or category in ('technical', 'design', 'research', 'product', 'growth')),
  note text check (note is null or length(note) <= 1000),
  query text check (query is null or length(query) <= 100),
  source text not null check (source in ('rising', 'people')),
  -- A list member's public slug and name. Null for anyone else (their email is never stored).
  submitted_by_slug text check (submitted_by_slug is null or length(submitted_by_slug) <= 120),
  submitted_by_name text check (submitted_by_name is null or length(submitted_by_name) <= 120),
  ip_hash text,
  matched_existing boolean not null,
  created_person boolean not null default false,
  status text not null default 'new' check (status in ('new', 'reviewed', 'dismissed')),
  created_at timestamptz not null default now()
);
create index if not exists person_tip_created_idx on private.person_tip (created_at desc);
create index if not exists person_tip_ip_idx on private.person_tip (ip_hash, created_at desc);
create index if not exists person_tip_person_idx on private.person_tip (person_id);
alter table private.person_tip enable row level security;
revoke all on table private.person_tip from public, anon, authenticated;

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

  -- One tip per person per IP per day; repeats are a quiet success with no notice.
  if exists (select 1 from private.person_tip t
             where t.ip_hash is not distinct from p_ip_hash and t.created_at > now() - interval '1 day'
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

-- Ella's review of a tipped (or other directory-tier) person: the one visibility switch.
create or replace function public.ella_tipped_person_review(write_token text, p_person_id uuid, p_status text)
returns jsonb language plpgsql security definer set search_path = private, public as $$
declare n int;
begin
  perform private.ella_check_write(write_token);
  if p_status not in ('pending', 'published', 'hidden') then raise exception 'bad status'; end if;
  update public.person set status = p_status::person_status, updated_at = now()
    where id = p_person_id and tier = 'directory' and status <> 'suppressed';
  get diagnostics n = row_count;
  update private.person_tip set status = 'reviewed' where person_id = p_person_id and status = 'new' and n = 1;
  return jsonb_build_object('ok', n = 1);
end $$;

-- Admin queue: now also returns tips (with the person they point to). IPs stay hidden.
create or replace function public.ella_directory_queue(write_token text, p_limit int default 200)
returns jsonb language plpgsql security definer set search_path = private, public as $$
begin
  perform private.ella_check_write(write_token);
  return jsonb_build_object(
    'suggestions', coalesce((select jsonb_agg(to_jsonb(s) - 'ip_hash' order by s.created_at desc)
      from (select * from private.person_suggestion order by created_at desc limit p_limit) s), '[]'::jsonb),
    'claims', coalesce((select jsonb_agg(
        (to_jsonb(c) - 'key_hash' - 'email' - 'email_code_hash' - 'ip_hash' - 'verify_token' - 'auth_subject') order by c.created_at desc)
      from (select * from private.profile_claim order by created_at desc limit p_limit) c), '[]'::jsonb),
    'tips', coalesce((select jsonb_agg((to_jsonb(t) - 'ip_hash') || jsonb_build_object(
        'person_slug', p.slug, 'person_status', p.status, 'person_tier', p.tier) order by t.created_at desc)
      from (select * from private.person_tip order by created_at desc limit p_limit) t
      left join public.person p on p.id = t.person_id), '[]'::jsonb)
  );
end $$;

revoke all on function private.ella_fold_name(text) from public, anon, authenticated;
revoke all on function private.ella_name_suppressed(text) from public, anon, authenticated;
revoke all on function public.ella_record_tip(text, text, text, text, text, text, text, text, text, text, text) from public;
revoke all on function public.ella_tipped_person_review(text, uuid, text) from public;
grant execute on function public.ella_record_tip(text, text, text, text, text, text, text, text, text, text, text) to anon;
grant execute on function public.ella_tipped_person_review(text, uuid, text) to anon;
