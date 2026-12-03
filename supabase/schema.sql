-- Oui Chef! database setup.
-- Paste this whole file into Supabase → SQL Editor → New query, then click Run.
-- Safe to run more than once.
--
-- What it stores per signed-in user:
--   preferences    — pantry items, diet, allergens to avoid, time range, kitchen gear
--   saved_recipes  — one row per saved recipe
-- Guests store nothing here.
--
-- Row-level security: every table only lets a signed-in user read and change their OWN rows.
-- The publishable key in the app can't get around this; only the secret key can.

-- 1. Preferences (one row per user) ------------------------------------------
create table if not exists public.preferences (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  pantry      jsonb not null default '[]'::jsonb,
  diet        jsonb not null default '{}'::jsonb,
  avoid       jsonb not null default '[]'::jsonb,
  time_range  text,
  gear        jsonb not null default '[]'::jsonb,
  updated_at  timestamptz not null default now(),
  -- keep rows small so one account can't fill the database
  constraint preferences_size check (
    pg_column_size(pantry) < 20000 and pg_column_size(diet) < 2000
    and pg_column_size(avoid) < 2000 and pg_column_size(gear) < 2000
    and (time_range is null or char_length(time_range) <= 20)
  )
);

-- 2. Saved recipes ----------------------------------------------------------
create table if not exists public.saved_recipes (
  user_id    uuid not null references auth.users (id) on delete cascade,
  recipe_id  text not null check (char_length(recipe_id) between 1 and 100),
  saved_at   timestamptz not null default now(),
  primary key (user_id, recipe_id)
);

-- 3. Row-level security -----------------------------------------------------
alter table public.preferences   enable row level security;
alter table public.saved_recipes enable row level security;

drop policy if exists "own preferences: read"   on public.preferences;
drop policy if exists "own preferences: insert" on public.preferences;
drop policy if exists "own preferences: update" on public.preferences;
drop policy if exists "own preferences: delete" on public.preferences;
create policy "own preferences: read"   on public.preferences for select to authenticated using ((select auth.uid()) = user_id);
create policy "own preferences: insert" on public.preferences for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own preferences: update" on public.preferences for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own preferences: delete" on public.preferences for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "own saves: read"   on public.saved_recipes;
drop policy if exists "own saves: insert" on public.saved_recipes;
drop policy if exists "own saves: delete" on public.saved_recipes;
create policy "own saves: read"   on public.saved_recipes for select to authenticated using ((select auth.uid()) = user_id);
create policy "own saves: insert" on public.saved_recipes for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own saves: delete" on public.saved_recipes for delete to authenticated using ((select auth.uid()) = user_id);

-- Guests (not signed in) get nothing.
revoke all on public.preferences, public.saved_recipes from anon;
grant select, insert, update, delete on public.preferences to authenticated;
grant select, insert, delete on public.saved_recipes to authenticated;

-- 4. Delete my account ------------------------------------------------------
-- App stores require users to be able to delete their account from inside the app.
-- Deleting the auth user cascades to preferences and saved_recipes.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
