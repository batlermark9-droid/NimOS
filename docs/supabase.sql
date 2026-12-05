-- NimOS forum database. Run this once in Supabase: SQL Editor -> New query -> Run.
-- Anyone can read and post under a display name; nobody can edit or delete
-- through the public key. Moderate from the Supabase dashboard (Table Editor).

create table if not exists public.threads (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  category   text not null check (category in ('general','help','desktops','hardware','showcase','dev')),
  title      text not null check (char_length(title) between 3 and 120),
  body       text not null check (char_length(body) between 1 and 8000),
  author     text not null check (char_length(author) between 2 and 24),
  color      text not null default '#1793d1' check (color ~ '^#[0-9a-fA-F]{6}$'),
  likes      integer not null default 0
);

create table if not exists public.replies (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  thread_id  uuid not null references public.threads(id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 8000),
  author     text not null check (char_length(author) between 2 and 24),
  color      text not null default '#1793d1' check (color ~ '^#[0-9a-fA-F]{6}$'),
  likes      integer not null default 0
);

create index if not exists replies_thread_idx on public.replies(thread_id, created_at);

alter table public.threads enable row level security;
alter table public.replies enable row level security;

drop policy if exists "read threads" on public.threads;
drop policy if exists "post threads" on public.threads;
drop policy if exists "read replies" on public.replies;
drop policy if exists "post replies" on public.replies;

create policy "read threads" on public.threads for select using (true);
create policy "post threads" on public.threads for insert with check (likes = 0);
create policy "read replies" on public.replies for select using (true);
create policy "post replies" on public.replies for insert with check (likes = 0);

-- Likes go through this function so the public key can only add one at a time.
create or replace function public.like_post(kind text, post_id uuid)
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if kind = 'thread' then
    update threads set likes = likes + 1 where id = post_id returning likes into n;
  elsif kind = 'reply' then
    update replies set likes = likes + 1 where id = post_id returning likes into n;
  end if;
  return n;
end $$;

grant execute on function public.like_post(text, uuid) to anon;

-- Thread list with reply counts and last activity.
create or replace view public.thread_list with (security_invoker = true) as
select t.*,
       (select count(*) from replies r where r.thread_id = t.id)::int as reply_count,
       greatest(t.created_at, coalesce((select max(r.created_at) from replies r where r.thread_id = t.id), t.created_at)) as last_activity
from threads t;

grant select on public.thread_list to anon;
