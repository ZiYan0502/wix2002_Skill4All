create table if not exists learning_modules (
  id uuid primary key default gen_random_uuid(), title text not null, description text,
  position integer not null default 0, published boolean not null default false
);
create table if not exists module_units (
  id uuid primary key default gen_random_uuid(), module_id uuid not null references learning_modules(id) on delete cascade,
  title text not null, content jsonb not null default '{"blocks":[]}'::jsonb, position integer not null default 0,
  unit_type text not null default 'LEARNING' check (unit_type in ('LEARNING', 'QUIZ'))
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

create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users(id) on delete cascade,
  event_type text not null check (event_type in ('VOLUNTEER', 'LEARNING')),
  title text not null,
  slots integer,
  joined_count integer not null default 0,
  event_date date not null,
  end_date date,
  event_time text,
  volunteer_hours numeric not null default 0 check (volunteer_hours >= 0),
  learning_hours numeric not null default 0 check (learning_hours >= 0),
  location text,
  description text not null,
  image_url text,
  custom_fields jsonb not null default '[]'::jsonb check (jsonb_typeof(custom_fields) = 'array'),
  status text not null default 'DRAFT' check (status in ('DRAFT', 'PUBLISHED')),
  created_at timestamptz not null default now(),
  published_at timestamptz
);

alter table events add column if not exists end_date date;
alter table events add column if not exists learning_hours numeric not null default 0 check (learning_hours >= 0);
alter table events add column if not exists pic_email text;
alter table events add column if not exists pic_phone text;
alter table if exists public.programmes add column if not exists pic_email text;
alter table if exists public.programmes add column if not exists pic_phone text;
alter table events alter column slots drop not null;
alter table events alter column event_time drop not null;
alter table events alter column location drop not null;
alter table events drop constraint if exists events_slots_check;
alter table events drop constraint if exists events_joined_count_check;
alter table events drop constraint if exists events_end_date_check;
update events set slots = null where event_type = 'LEARNING';
alter table events add constraint events_slots_check
  check ((event_type = 'VOLUNTEER' and slots > 0) or (event_type = 'LEARNING' and slots is null));
alter table events add constraint events_joined_count_check
  check (joined_count >= 0 and (slots is null or joined_count <= slots));
alter table events add constraint events_end_date_check check (end_date is null or end_date >= event_date);

alter table module_units add column if not exists unit_type text not null default 'LEARNING';
alter table module_units drop constraint if exists module_units_unit_type_check;
alter table module_units add constraint module_units_unit_type_check check (unit_type in ('LEARNING', 'QUIZ'));
alter table module_units alter column content set default '{"blocks":[]}'::jsonb;

alter table learning_modules add column if not exists event_id uuid references events(id) on delete cascade;
create unique index if not exists learning_modules_event_id_idx on learning_modules(event_id) where event_id is not null;

create table if not exists event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  student_profile jsonb not null check (jsonb_typeof(student_profile) = 'object'),
  custom_responses jsonb not null default '{}'::jsonb check (jsonb_typeof(custom_responses) = 'object'),
  review_status text not null default 'PENDING' check (review_status in ('PENDING', 'APPROVED', 'REJECTED')),
  reviewed_at timestamptz,
  review_notification_status text not null default 'NOT_SENT' check (review_notification_status in ('NOT_SENT', 'SENT', 'FAILED')),
  review_notification_error text,
  created_at timestamptz not null default now(),
  unique (event_id, user_id)
);

alter table event_registrations add column if not exists review_status text not null default 'PENDING';
alter table event_registrations add column if not exists reviewed_at timestamptz;
alter table event_registrations add column if not exists review_notification_status text not null default 'NOT_SENT';
alter table event_registrations add column if not exists review_notification_error text;
alter table event_registrations drop constraint if exists event_registrations_review_status_check;
alter table event_registrations add constraint event_registrations_review_status_check
  check (review_status in ('PENDING', 'APPROVED', 'REJECTED'));
alter table event_registrations drop constraint if exists event_registrations_review_notification_status_check;
alter table event_registrations add constraint event_registrations_review_notification_status_check
  check (review_notification_status in ('NOT_SENT', 'SENT', 'FAILED'));

alter table volunteer_completions add column if not exists registration_id uuid references event_registrations(id) on delete set null;
create unique index if not exists volunteer_completions_registration_id_idx
  on volunteer_completions(registration_id) where registration_id is not null;

create index if not exists events_published_date_idx on events(status, event_date);
create index if not exists event_registrations_event_idx on event_registrations(event_id);

create or replace function prevent_event_overbooking()
returns trigger
language plpgsql
as $$
declare
  event_status text;
begin
  update events
  set joined_count = joined_count + 1
  where id = new.event_id
    and status = 'PUBLISHED'
    and joined_count < slots;

  if not found then
    select status into event_status from events where id = new.event_id;
    if event_status is distinct from 'PUBLISHED' then
      raise exception 'Event is not open for registration' using errcode = 'P0001';
    end if;
    raise exception 'Event has no remaining slots' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists event_registration_capacity on event_registrations;
create trigger event_registration_capacity
before insert on event_registrations
for each row execute function prevent_event_overbooking();

create or replace function release_event_registration_slot()
returns trigger
language plpgsql
as $$
begin
  update events
  set joined_count = greatest(joined_count - 1, 0)
  where id = old.event_id;
  return old;
end;
$$;

drop trigger if exists event_registration_release_capacity on event_registrations;
create trigger event_registration_release_capacity
after delete on event_registrations
for each row execute function release_event_registration_slot();

create or replace function sync_learning_module_from_event()
returns trigger
language plpgsql
as $$
begin
  if new.event_type = 'LEARNING' then
    update learning_modules
    set title = new.title,
        description = new.description,
        published = (new.status = 'PUBLISHED')
    where event_id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists sync_learning_module_event on events;
create trigger sync_learning_module_event
after update of title, description, status on events
for each row execute function sync_learning_module_from_event();

create or replace function review_event_registration(
  p_event_id uuid,
  p_registration_id uuid,
  p_reviewer_id uuid,
  p_decision text
)
returns table (registration_id uuid, user_id uuid, review_status text, reviewed_at timestamptz)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_event_type text;
  v_hours numeric;
  v_user_id uuid;
  v_current_status text;
  v_reviewed_at timestamptz := now();
begin
  if p_decision not in ('APPROVED', 'REJECTED') then
    raise exception 'Invalid review decision.' using errcode = 'P0001';
  end if;

  select event_type, volunteer_hours into v_event_type, v_hours
  from events
  where id = p_event_id and created_by = p_reviewer_id;
  if not found or v_event_type <> 'VOLUNTEER' then
    raise exception 'Event not found.' using errcode = 'P0002';
  end if;

  select er.user_id, er.review_status into v_user_id, v_current_status
  from event_registrations er
  where er.id = p_registration_id and er.event_id = p_event_id
  for update;
  if not found then
    raise exception 'Registration not found.' using errcode = 'P0002';
  end if;
  if v_current_status <> 'PENDING' then
    raise exception 'Registration already reviewed.' using errcode = 'P0001';
  end if;

  update event_registrations
  set review_status = p_decision, reviewed_at = v_reviewed_at
  where id = p_registration_id;

  if p_decision = 'APPROVED' then
    insert into volunteer_completions (user_id, opportunity_id, hours, status, registration_id)
    values (v_user_id, p_event_id, v_hours, 'APPROVED', p_registration_id);
  end if;

  return query select p_registration_id, v_user_id, p_decision, v_reviewed_at;
end;
$$;

revoke all on function review_event_registration(uuid, uuid, uuid, text) from public, anon, authenticated;
grant execute on function review_event_registration(uuid, uuid, uuid, text) to service_role;
