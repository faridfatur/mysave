-- Jalankan di Supabase > SQL Editor. Aman dijalankan berulang kali.
create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  url text unique not null,
  platform text,
  author text,
  body text default '',
  topics text[] not null default '{}',
  images text[] not null default '{}',
  is_video boolean not null default false,
  created_at timestamptz not null default now(),
  gone boolean default false,
  fails int default 0,
  checked_at timestamptz default now()
);
alter table posts add column if not exists fav boolean not null default false;
alter table posts add column if not exists price text;
alter table posts enable row level security;

insert into storage.buckets (id, name, public)
values ('media', 'media', false)
on conflict do nothing;

grant usage on schema public to service_role;
grant all on table public.posts to service_role;
notify pgrst, 'reload schema';
