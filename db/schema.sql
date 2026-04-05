create table if not exists users (
  id text primary key,
  name text not null,
  email text not null unique,
  verified_human boolean not null default false,
  provider text not null default 'mock_pending',
  role text not null default 'reviewer',
  created_at timestamptz not null default now()
);

create table if not exists products (
  id text primary key,
  slug text not null unique,
  name text not null,
  category text not null,
  price numeric(10, 2) not null,
  description text not null,
  image text
);

create table if not exists verification_status (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  verified_human boolean not null default false,
  provider text not null,
  status text not null,
  verified_at timestamptz
);

create table if not exists reviews (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  product_id text not null references products(id) on delete cascade,
  title text not null,
  body text not null,
  rating integer not null check (rating between 1 and 5),
  verified_human boolean not null default false,
  provider text not null default 'mock_pending',
  created_at timestamptz not null default now(),
  authenticity_score numeric(4, 3) not null default 0.5,
  usefulness_score numeric(4, 3) not null default 0.5,
  spam_score numeric(4, 3) not null default 0.5,
  is_filtered boolean not null default false,
  duplicate_cluster_id text
);

create table if not exists ml_scores (
  id text primary key,
  review_id text not null references reviews(id) on delete cascade,
  authenticity_score numeric(4, 3) not null,
  usefulness_score numeric(4, 3) not null,
  spam_score numeric(4, 3) not null,
  duplicate_cluster_id text,
  model_version text not null,
  explanation jsonb not null default '[]'::jsonb
);

create table if not exists review_flags (
  id text primary key,
  review_id text not null references reviews(id) on delete cascade,
  reason text not null,
  severity text not null
);
