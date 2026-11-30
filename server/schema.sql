create table if not exists learning_modules (
  id uuid primary key default gen_random_uuid(), title text not null, description text,
  position integer not null default 0, published boolean not null default false
);
create table if not exists module_units (
  id uuid primary key default gen_random_uuid(), module_id uuid not null references learning_modules(id) on delete cascade,
  title text not null, content jsonb not null default '{}'::jsonb, position integer not null default 0
);
create table if not exists quizzes (
  id uuid primary key default gen_random_uuid(), module_id uuid not null references learning_modules(id) on delete cascade,
  unit_id uuid references module_units(id) on delete set null, title text not null,
  pass_mark integer not null default 70, position integer not null default 0
);
create table if not exists quiz_questions (
  id uuid primary key default gen_random_uuid(), quiz_id uuid not null references quizzes(id) on delete cascade,
  prompt text not null, options jsonb not null default '[]'::jsonb, correct_answer text not null,
  points integer not null default 1, position integer not null default 0
);
create table if not exists user_unit_progress (
  user_id uuid not null references auth.users(id) on delete cascade, unit_id uuid not null references module_units(id) on delete cascade,
  module_id uuid not null references learning_modules(id) on delete cascade, completed boolean not null default false,
  completed_at timestamptz, primary key (user_id, unit_id)
);
create table if not exists user_module_progress (
  user_id uuid not null references auth.users(id) on delete cascade, module_id uuid not null references learning_modules(id) on delete cascade,
  completed_at timestamptz, primary key (user_id, module_id)
);
create table if not exists quiz_attempts (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  quiz_id uuid not null references quizzes(id) on delete cascade, score integer not null, percentage integer not null,
  passed boolean not null, answers jsonb not null, created_at timestamptz not null default now()
);
create table if not exists volunteer_completions (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  opportunity_id uuid not null, hours numeric not null default 0, status text not null default 'PENDING',
  completed_at timestamptz not null default now()
);
create table if not exists badges (
  id uuid primary key default gen_random_uuid(), name text not null, description text, image_url text,
  criteria_type text not null check (criteria_type in ('MODULE_COMPLETE','MODULE_COUNT','VOLUNTEER_COUNT')),
  threshold integer not null default 1, module_id uuid references learning_modules(id) on delete cascade,
  position integer not null default 0, active boolean not null default true
);
create table if not exists user_badges (
  user_id uuid not null references auth.users(id) on delete cascade, badge_id uuid not null references badges(id) on delete cascade,
  awarded_at timestamptz not null default now(), primary key (user_id, badge_id)
);
