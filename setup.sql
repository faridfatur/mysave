alter table posts add column gone boolean default false, add column fails int default 0, add column checked_at timestamptz default now();
