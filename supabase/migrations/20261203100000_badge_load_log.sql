-- Per-load log for Ella 5x5 badge SVGs. Written by Next.js middleware (waitUntil) on every
-- /badge/... request, including CDN cache hits. Same pattern as the directory tables:
-- private schema, RLS on with no policies (anon can never read or write the table), and
-- security-definer RPCs in public that check the directory write token via ella_check_write.
-- No IP addresses and no raw user agent are stored: only a coarse ua_class.

create table if not exists private.badge_load (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  path text not null check (length(path) <= 80),
  week date not null,
  category text not null check (category in ('design', 'technical', 'product', 'research', 'growth')),
  rank smallint not null check (rank between 1 and 5),
  variant text not null check (variant in ('light', 'dark')),
  referer text check (referer is null or length(referer) <= 500),
  referer_host text check (referer_host is null or length(referer_host) <= 200),
  origin text check (origin is null or length(origin) <= 200),
  ua_class text not null check (ua_class in ('browser', 'bot', 'github-camo', 'email-proxy', 'social-preview', 'other'))
);
create index if not exists badge_load_created_idx on private.badge_load (created_at desc);
create index if not exists badge_load_host_idx on private.badge_load (referer_host, created_at desc);
alter table private.badge_load enable row level security;
revoke all on private.badge_load from public, anon, authenticated;

-- Record one badge load. Returns true when a row was written, false for a path that is not a badge.
create or replace function public.ella_log_badge_load(
  write_token text, p_path text, p_referer text default null, p_origin text default null,
  p_referer_host text default null, p_ua_class text default 'other'
) returns boolean language plpgsql security definer set search_path = private, public as $$
declare m text[];
begin
  perform private.ella_check_write(write_token);
  m := regexp_match(coalesce(p_path, ''), '^/badge/(\d{4}-\d{2}-\d{2})/(design|technical|product|research|growth)/0([1-5])-(light|dark)\.svg$');
  if m is null then return false; end if;
  insert into private.badge_load (path, week, category, rank, variant, referer, referer_host, origin, ua_class)
  values (p_path, m[1]::date, m[2], m[3]::smallint, m[4],
          nullif(left(p_referer, 500), ''), nullif(left(lower(p_referer_host), 200), ''), nullif(left(p_origin, 200), ''),
          case when p_ua_class in ('browser', 'bot', 'github-camo', 'email-proxy', 'social-preview') then p_ua_class else 'other' end);
  return true;
end $$;

-- Read the log: aggregates by referer host and badge, plus optional raw rows.
create or replace function public.ella_badge_loads(
  write_token text, p_since timestamptz default null, p_raw boolean default false, p_limit int default 200
) returns jsonb language plpgsql security definer set search_path = private, public as $$
declare res jsonb; lim int := greatest(1, least(coalesce(p_limit, 200), 1000));
begin
  perform private.ella_check_write(write_token);
  select jsonb_build_object(
    'since', p_since,
    'total', (select count(*) from private.badge_load where p_since is null or created_at >= p_since),
    'by_host', coalesce((select jsonb_agg(x order by x.loads desc, x.referer_host) from (
        select coalesce(referer_host, '(none)') as referer_host, count(*) as loads, min(created_at) as first_seen, max(created_at) as last_seen
        from private.badge_load where p_since is null or created_at >= p_since group by 1) x), '[]'::jsonb),
    'by_host_and_badge', coalesce((select jsonb_agg(x order by x.loads desc, x.referer_host, x.badge) from (
        select coalesce(referer_host, '(none)') as referer_host, week::text || '/' || category || '/0' || rank as badge,
               count(*) as loads, min(created_at) as first_seen, max(created_at) as last_seen
        from private.badge_load where p_since is null or created_at >= p_since group by 1, 2) x), '[]'::jsonb),
    'by_ua_class', coalesce((select jsonb_agg(x order by x.loads desc) from (
        select ua_class, count(*) as loads from private.badge_load where p_since is null or created_at >= p_since group by 1) x), '[]'::jsonb)
  ) into res;
  if p_raw then
    res := res || jsonb_build_object('raw', coalesce((select jsonb_agg(r) from (
      select id, created_at, path, week, category, rank, variant, referer, referer_host, origin, ua_class
      from private.badge_load where p_since is null or created_at >= p_since order by created_at desc, id desc limit lim) r), '[]'::jsonb));
  end if;
  return res;
end $$;

revoke all on function public.ella_log_badge_load(text, text, text, text, text, text) from public;
revoke all on function public.ella_badge_loads(text, timestamptz, boolean, int) from public;
grant execute on function public.ella_log_badge_load(text, text, text, text, text, text) to anon;
grant execute on function public.ella_badge_loads(text, timestamptz, boolean, int) to anon;
