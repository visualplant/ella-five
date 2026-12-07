-- Anon can read published people (RLS already limits SELECT to status = published).
-- Writes go through SECURITY DEFINER RPCs that check the directory write token;
-- table-level INSERT/UPDATE/DELETE/TRUNCATE were unused and are revoked here.
revoke insert, update, delete, truncate, trigger, references on table public.person from anon;
