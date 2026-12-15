-- SEJAL TUITION CLASS database schema
-- Run this in Supabase SQL Editor for a new project.
create extension if not exists pgcrypto;

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  parent_name text,
  parent_phone text,
  standard text not null,
  school_name text,
  monthly_fee numeric(10,2) not null default 0,
  admission_date date default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.fee_payments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  amount numeric(10,2) not null check (amount > 0),
  month text not null,
  payment_method text not null default 'Cash',
  payment_date date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  exam_name text not null,
  standard text not null,
  subject text not null,
  exam_date date not null,
  start_time time,
  end_time time,
  instructions text,
  created_at timestamptz not null default now()
);

create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  attendance_date date not null default current_date,
  status text not null check (status in ('Present','Absent')),
  created_at timestamptz not null default now(),
  unique(student_id, attendance_date)
);

create table if not exists public.sms_logs (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.students(id) on delete set null,
  recipient_phone text not null,
  message text not null,
  message_type text not null,
  provider_message_id text,
  status text not null default 'queued',
  provider_response jsonb,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security. Production access should be authenticated admin only.
alter table public.students enable row level security;
alter table public.fee_payments enable row level security;
alter table public.exams enable row level security;
alter table public.attendance enable row level security;
alter table public.sms_logs enable row level security;

-- Initial owner-only policy pattern: authenticated users only.
-- For a single-admin deployment, create an admin user in Supabase Auth.
do $$ declare t text; begin
  foreach t in array array['students','fee_payments','exams','attendance','sms_logs'] loop
    execute format('drop policy if exists "admin_access_%s" on public.%I',t,t);
    execute format('create policy "admin_access_%s" on public.%I for all to authenticated using (true) with check (true)',t,t);
  end loop;
end $$;

-- Enable Realtime for live dashboard refresh if desired.
alter publication supabase_realtime add table public.students;
alter publication supabase_realtime add table public.fee_payments;
alter publication supabase_realtime add table public.exams;
alter publication supabase_realtime add table public.attendance;
