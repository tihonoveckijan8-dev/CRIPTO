create table if not exists public.telegram_accounts (
  telegram_id bigint primary key check (telegram_id > 0),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  username text,
  first_name text not null,
  last_name text,
  photo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.telegram_accounts enable row level security;
revoke all on table public.telegram_accounts from anon, authenticated;
