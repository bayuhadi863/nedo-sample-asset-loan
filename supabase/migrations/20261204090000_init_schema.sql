-- Asset loan app: schema, row level security, and loan workflow functions.
-- Loan state changes only happen through the security definer functions below, so the
-- business rules hold for the web app, the REST API, and direct Supabase clients alike.

-- ---------------------------------------------------------------------------
-- Profiles (one per auth user)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  email text not null,
  employee_no text unique,
  department text,
  role text not null default 'employee' check (role in ('employee', 'approver', 'asset_admin')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.current_app_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = auth.uid() and is_active
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    new.email
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- auth.uid() is null for migrations and seeds run by the database owner.
  if auth.uid() is not null
     and (new.role is distinct from old.role or new.is_active is distinct from old.is_active)
     and coalesce(public.current_app_role(), '') <> 'asset_admin' then
    raise exception using
      message = 'Hanya admin aset yang boleh mengubah peran atau status pengguna',
      detail = 'FORBIDDEN', errcode = 'P0001';
  end if;
  if new.email is distinct from old.email then
    new.email := old.email;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_guard_update
  before update on public.profiles
  for each row execute function public.guard_profile_update();

-- ---------------------------------------------------------------------------
-- Master data
-- ---------------------------------------------------------------------------
create table public.asset_categories (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  max_loan_days int not null default 7 check (max_loan_days between 1 and 90),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.locations (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.assets (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  category_id uuid not null references public.asset_categories (id) on delete restrict,
  location_id uuid not null references public.locations (id) on delete restrict,
  serial_number text,
  condition text not null default 'good' check (condition in ('good', 'fair', 'damaged')),
  status text not null default 'available' check (status in ('available', 'on_loan', 'maintenance', 'retired')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index assets_category_idx on public.assets (category_id);
create index assets_location_idx on public.assets (location_id);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger asset_categories_touch before update on public.asset_categories
  for each row execute function public.touch_updated_at();
create trigger locations_touch before update on public.locations
  for each row execute function public.touch_updated_at();

create or replace function public.guard_asset_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Only the loan workflow functions may move an asset in or out of on_loan.
  if coalesce(current_setting('app.via_workflow', true), '') <> '1'
     and new.status is distinct from old.status
     and (old.status = 'on_loan' or new.status = 'on_loan') then
    raise exception using
      message = 'Status "dipinjam" hanya berubah lewat serah terima dan pengembalian',
      detail = 'ASSET_ON_LOAN', errcode = 'P0001';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger assets_guard_update before update on public.assets
  for each row execute function public.guard_asset_update();

-- ---------------------------------------------------------------------------
-- Loans
-- ---------------------------------------------------------------------------
create sequence public.loan_code_seq;

create table public.loans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  borrower_id uuid not null references public.profiles (id),
  purpose text not null,
  start_date date not null,
  due_date date not null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'cancelled', 'handed_over', 'returned')),
  decided_by uuid references public.profiles (id),
  decided_at timestamptz,
  decision_note text,
  handed_over_by uuid references public.profiles (id),
  handed_over_at timestamptz,
  received_by uuid references public.profiles (id),
  returned_at timestamptz,
  return_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint loans_period_check check (due_date >= start_date)
);

create index loans_borrower_idx on public.loans (borrower_id);
create index loans_status_idx on public.loans (status);

create table public.loan_items (
  id uuid primary key default gen_random_uuid(),
  loan_id uuid not null references public.loans (id) on delete cascade,
  asset_id uuid not null references public.assets (id) on delete restrict,
  condition_out text check (condition_out in ('good', 'fair', 'damaged')),
  condition_in text check (condition_in in ('good', 'fair', 'damaged')),
  unique (loan_id, asset_id)
);

create index loan_items_asset_idx on public.loan_items (asset_id);

create table public.loan_events (
  id uuid primary key default gen_random_uuid(),
  loan_id uuid not null references public.loans (id) on delete cascade,
  actor_id uuid references public.profiles (id),
  from_status text,
  to_status text not null,
  note text,
  created_at timestamptz not null default now()
);

create index loan_events_loan_idx on public.loan_events (loan_id);

create or replace function public.set_loan_code()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.code is null then
    new.code := 'PJM-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.loan_code_seq')::text, 4, '0');
  end if;
  return new;
end;
$$;

create trigger loans_set_code before insert on public.loans
  for each row execute function public.set_loan_code();
create trigger loans_touch before update on public.loans
  for each row execute function public.touch_updated_at();

-- Loan list with derived flags. security_invoker keeps the caller's row level security.
create view public.loans_overview
with (security_invoker = true)
as
select
  l.*,
  p.full_name as borrower_name,
  p.department as borrower_department,
  (select count(*) from public.loan_items li where li.loan_id = l.id)::int as item_count,
  (l.status = 'handed_over' and l.due_date < current_date) as is_overdue,
  (l.status = 'returned' and l.returned_at::date > l.due_date) as returned_late,
  case
    when l.status = 'handed_over' and l.due_date < current_date then current_date - l.due_date
    when l.status = 'returned' and l.returned_at::date > l.due_date then l.returned_at::date - l.due_date
    else 0
  end as days_late
from public.loans l
join public.profiles p on p.id = l.borrower_id;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.asset_categories enable row level security;
alter table public.locations enable row level security;
alter table public.assets enable row level security;
alter table public.loans enable row level security;
alter table public.loan_items enable row level security;
alter table public.loan_events enable row level security;

create policy profiles_select on public.profiles
  for select to authenticated using (true);
create policy profiles_update on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) or (select public.current_app_role()) = 'asset_admin')
  with check (id = (select auth.uid()) or (select public.current_app_role()) = 'asset_admin');

create policy asset_categories_select on public.asset_categories
  for select to authenticated using (true);
create policy asset_categories_write on public.asset_categories
  for all to authenticated
  using ((select public.current_app_role()) = 'asset_admin')
  with check ((select public.current_app_role()) = 'asset_admin');

create policy locations_select on public.locations
  for select to authenticated using (true);
create policy locations_write on public.locations
  for all to authenticated
  using ((select public.current_app_role()) = 'asset_admin')
  with check ((select public.current_app_role()) = 'asset_admin');

create policy assets_select on public.assets
  for select to authenticated using (true);
create policy assets_write on public.assets
  for all to authenticated
  using ((select public.current_app_role()) = 'asset_admin')
  with check ((select public.current_app_role()) = 'asset_admin');

-- Loans are read-only for clients; writes go through the workflow functions.
create policy loans_select on public.loans
  for select to authenticated
  using (
    borrower_id = (select auth.uid())
    or (select public.current_app_role()) in ('approver', 'asset_admin')
  );

create policy loan_items_select on public.loan_items
  for select to authenticated
  using (exists (select 1 from public.loans l where l.id = loan_id));

create policy loan_events_select on public.loan_events
  for select to authenticated
  using (exists (select 1 from public.loans l where l.id = loan_id));

-- ---------------------------------------------------------------------------
-- Workflow functions
-- Errors carry a machine code in DETAIL; the API maps it to an HTTP status.
-- ---------------------------------------------------------------------------
create or replace function public.app_error(p_code text, p_message text)
returns void
language plpgsql
set search_path = ''
as $$
begin
  raise exception using message = p_message, detail = p_code, errcode = 'P0001';
end;
$$;

create or replace function public.require_role(p_roles text[])
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_role text := public.current_app_role();
begin
  if auth.uid() is null or v_role is null then
    perform public.app_error('UNAUTHORIZED', 'Sesi tidak valid atau akun Anda nonaktif');
  end if;
  if p_roles is not null and not (v_role = any (p_roles)) then
    perform public.app_error('FORBIDDEN', 'Peran Anda tidak boleh melakukan tindakan ini');
  end if;
  return auth.uid();
end;
$$;

create or replace function public.check_assets_bookable(
  p_asset_ids uuid[], p_start_date date, p_due_date date, p_exclude_loan uuid
)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_asset record;
  v_days int := p_due_date - p_start_date + 1;
  v_conflict text;
begin
  if (select count(*) from public.assets where id = any (p_asset_ids))
     <> (select count(distinct x) from unnest(p_asset_ids) as x) then
    perform public.app_error('NOT_FOUND', 'Ada aset yang tidak ditemukan');
  end if;

  for v_asset in
    select a.id, a.code, a.name, a.status, c.max_loan_days
    from public.assets a
    join public.asset_categories c on c.id = a.category_id
    where a.id = any (p_asset_ids)
    order by a.code
  loop
    if v_asset.status in ('maintenance', 'retired') then
      perform public.app_error('ASSET_UNAVAILABLE', format(
        'Aset %s (%s) sedang %s dan tidak bisa dipinjam',
        v_asset.code, v_asset.name,
        case v_asset.status when 'maintenance' then 'dalam perbaikan' else 'tidak dipakai lagi' end));
    end if;
    if v_days > v_asset.max_loan_days then
      perform public.app_error('PERIOD_TOO_LONG', format(
        'Aset %s maksimal dipinjam %s hari, pengajuan ini %s hari',
        v_asset.code, v_asset.max_loan_days, v_days));
    end if;
    select l.code into v_conflict
    from public.loan_items li
    join public.loans l on l.id = li.loan_id
    where li.asset_id = v_asset.id
      and l.status in ('approved', 'handed_over')
      and l.id is distinct from p_exclude_loan
      and l.start_date <= p_due_date
      and l.due_date >= p_start_date
    limit 1;
    if v_conflict is not null then
      perform public.app_error('ASSET_BOOKED', format(
        'Aset %s sudah dipesan pada tanggal yang bertabrakan (%s)', v_asset.code, v_conflict));
    end if;
  end loop;
end;
$$;

create or replace function public.create_loan(
  p_purpose text, p_start_date date, p_due_date date, p_asset_ids uuid[]
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public.require_role(null);
  v_ids uuid[];
  v_loan uuid;
begin
  if coalesce(trim(p_purpose), '') = '' then
    perform public.app_error('VALIDATION', 'Keperluan peminjaman wajib diisi');
  end if;
  if p_start_date is null or p_due_date is null then
    perform public.app_error('VALIDATION', 'Tanggal mulai dan tanggal kembali wajib diisi');
  end if;
  if p_start_date < current_date then
    perform public.app_error('START_IN_PAST', 'Tanggal mulai tidak boleh sebelum hari ini');
  end if;
  if p_due_date < p_start_date then
    perform public.app_error('INVALID_PERIOD', 'Tanggal kembali tidak boleh sebelum tanggal mulai');
  end if;

  select array_agg(distinct x) into v_ids from unnest(p_asset_ids) as x where x is not null;
  if v_ids is null then
    perform public.app_error('VALIDATION', 'Pilih minimal satu aset');
  end if;
  if cardinality(v_ids) > 5 then
    perform public.app_error('TOO_MANY_ITEMS', 'Satu pengajuan paling banyak 5 aset');
  end if;

  if exists (
    select 1 from public.loans
    where borrower_id = v_uid and status = 'handed_over' and due_date < current_date
  ) then
    perform public.app_error('BORROWER_HAS_OVERDUE',
      'Anda masih punya pinjaman yang terlambat dikembalikan. Kembalikan dulu sebelum mengajukan lagi');
  end if;

  perform public.check_assets_bookable(v_ids, p_start_date, p_due_date, null);

  insert into public.loans (borrower_id, purpose, start_date, due_date)
  values (v_uid, trim(p_purpose), p_start_date, p_due_date)
  returning id into v_loan;

  insert into public.loan_items (loan_id, asset_id)
  select v_loan, x from unnest(v_ids) as x;

  insert into public.loan_events (loan_id, actor_id, from_status, to_status)
  values (v_loan, v_uid, null, 'pending');

  return v_loan;
end;
$$;

create or replace function public.lock_loan(p_loan_id uuid)
returns public.loans
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_loan public.loans;
begin
  select * into v_loan from public.loans where id = p_loan_id for update;
  if not found then
    perform public.app_error('NOT_FOUND', 'Pengajuan peminjaman tidak ditemukan');
  end if;
  return v_loan;
end;
$$;

create or replace function public.log_loan_event(
  p_loan_id uuid, p_actor uuid, p_from text, p_to text, p_note text
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.loan_events (loan_id, actor_id, from_status, to_status, note)
  values (p_loan_id, p_actor, p_from, p_to, nullif(trim(p_note), ''));
$$;

create or replace function public.approve_loan(p_loan_id uuid, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public.require_role(array['approver']);
  v_loan public.loans := public.lock_loan(p_loan_id);
  v_ids uuid[];
begin
  if v_loan.status <> 'pending' then
    perform public.app_error('INVALID_STATE', 'Hanya pengajuan berstatus "menunggu" yang bisa disetujui');
  end if;
  if v_loan.borrower_id = v_uid then
    perform public.app_error('SELF_APPROVAL', 'Anda tidak boleh menyetujui pengajuan sendiri');
  end if;
  select array_agg(asset_id) into v_ids from public.loan_items where loan_id = p_loan_id;
  perform public.check_assets_bookable(v_ids, v_loan.start_date, v_loan.due_date, p_loan_id);

  update public.loans
  set status = 'approved', decided_by = v_uid, decided_at = now(), decision_note = nullif(trim(p_note), '')
  where id = p_loan_id;
  perform public.log_loan_event(p_loan_id, v_uid, 'pending', 'approved', p_note);
end;
$$;

create or replace function public.reject_loan(p_loan_id uuid, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public.require_role(array['approver']);
  v_loan public.loans := public.lock_loan(p_loan_id);
begin
  if v_loan.status <> 'pending' then
    perform public.app_error('INVALID_STATE', 'Hanya pengajuan berstatus "menunggu" yang bisa ditolak');
  end if;
  if v_loan.borrower_id = v_uid then
    perform public.app_error('SELF_APPROVAL', 'Anda tidak boleh memutuskan pengajuan sendiri');
  end if;
  if coalesce(trim(p_note), '') = '' then
    perform public.app_error('VALIDATION', 'Alasan penolakan wajib diisi');
  end if;

  update public.loans
  set status = 'rejected', decided_by = v_uid, decided_at = now(), decision_note = trim(p_note)
  where id = p_loan_id;
  perform public.log_loan_event(p_loan_id, v_uid, 'pending', 'rejected', p_note);
end;
$$;

create or replace function public.cancel_loan(p_loan_id uuid, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public.require_role(null);
  v_loan public.loans := public.lock_loan(p_loan_id);
begin
  if v_loan.borrower_id <> v_uid then
    perform public.app_error('FORBIDDEN', 'Hanya peminjam yang boleh membatalkan pengajuannya');
  end if;
  if v_loan.status not in ('pending', 'approved') then
    perform public.app_error('INVALID_STATE', 'Pengajuan yang sudah diserahkan, ditolak, atau selesai tidak bisa dibatalkan');
  end if;

  update public.loans set status = 'cancelled' where id = p_loan_id;
  perform public.log_loan_event(p_loan_id, v_uid, v_loan.status, 'cancelled', p_note);
end;
$$;

create or replace function public.hand_over_loan(p_loan_id uuid, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public.require_role(array['asset_admin']);
  v_loan public.loans := public.lock_loan(p_loan_id);
  v_busy text;
begin
  if v_loan.status <> 'approved' then
    perform public.app_error('INVALID_STATE', 'Hanya pengajuan yang sudah disetujui yang bisa diserahkan');
  end if;
  if current_date > v_loan.due_date then
    perform public.app_error('PERIOD_PASSED', 'Masa pinjam sudah lewat. Batalkan pengajuan ini dan ajukan ulang');
  end if;

  select string_agg(a.code, ', ') into v_busy
  from public.loan_items li join public.assets a on a.id = li.asset_id
  where li.loan_id = p_loan_id and a.status <> 'available';
  if v_busy is not null then
    perform public.app_error('ASSET_NOT_READY', format('Aset berikut belum tersedia di gudang: %s', v_busy));
  end if;

  perform set_config('app.via_workflow', '1', true);
  update public.loan_items li set condition_out = a.condition
  from public.assets a where a.id = li.asset_id and li.loan_id = p_loan_id;
  update public.assets set status = 'on_loan'
  where id in (select asset_id from public.loan_items where loan_id = p_loan_id);
  perform set_config('app.via_workflow', '', true);

  update public.loans set status = 'handed_over', handed_over_by = v_uid, handed_over_at = now()
  where id = p_loan_id;
  perform public.log_loan_event(p_loan_id, v_uid, 'approved', 'handed_over', p_note);
end;
$$;

-- p_items: [{"asset_id": "...", "condition": "good|fair|damaged"}], one entry per loan item.
create or replace function public.return_loan(p_loan_id uuid, p_items jsonb, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public.require_role(array['asset_admin']);
  v_loan public.loans := public.lock_loan(p_loan_id);
  v_item record;
  v_condition text;
begin
  if v_loan.status <> 'handed_over' then
    perform public.app_error('INVALID_STATE', 'Hanya pinjaman yang sedang dipinjam yang bisa dikembalikan');
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    perform public.app_error('VALIDATION', 'Kondisi setiap aset yang dikembalikan wajib diisi');
  end if;

  perform set_config('app.via_workflow', '1', true);
  for v_item in select li.id, li.asset_id, a.code from public.loan_items li
                join public.assets a on a.id = li.asset_id where li.loan_id = p_loan_id
  loop
    select e ->> 'condition' into v_condition
    from jsonb_array_elements(p_items) e
    where e ->> 'asset_id' = v_item.asset_id::text
    limit 1;
    if v_condition is null or v_condition not in ('good', 'fair', 'damaged') then
      perform public.app_error('VALIDATION', format('Kondisi aset %s saat kembali wajib dipilih', v_item.code));
    end if;
    update public.loan_items set condition_in = v_condition where id = v_item.id;
    update public.assets
    set condition = v_condition,
        status = case when v_condition = 'damaged' then 'maintenance' else 'available' end
    where id = v_item.asset_id;
  end loop;
  perform set_config('app.via_workflow', '', true);

  update public.loans
  set status = 'returned', received_by = v_uid, returned_at = now(), return_note = nullif(trim(p_note), '')
  where id = p_loan_id;
  perform public.log_loan_event(p_loan_id, v_uid, 'handed_over', 'returned', p_note);
end;
$$;

-- ---------------------------------------------------------------------------
-- Reports (approver and asset admin only)
-- ---------------------------------------------------------------------------
create or replace function public.report_top_assets(p_from date, p_to date, p_limit int default 10)
returns table (asset_id uuid, code text, name text, category_name text, loan_count bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_role(array['approver', 'asset_admin']);
  return query
  select a.id, a.code, a.name, c.name, count(l.id)
  from public.assets a
  join public.asset_categories c on c.id = a.category_id
  join public.loan_items li on li.asset_id = a.id
  join public.loans l on l.id = li.loan_id
  where l.status in ('handed_over', 'returned')
    and (p_from is null or l.start_date >= p_from)
    and (p_to is null or l.start_date <= p_to)
  group by a.id, a.code, a.name, c.name
  order by count(l.id) desc, a.code
  limit greatest(1, least(coalesce(p_limit, 10), 50));
end;
$$;

-- Lock down function execution: helpers are internal, workflow functions need a signed-in user.
revoke execute on all functions in schema public from public, anon;
grant execute on function
  public.create_loan(text, date, date, uuid[]),
  public.approve_loan(uuid, text),
  public.reject_loan(uuid, text),
  public.cancel_loan(uuid, text),
  public.hand_over_loan(uuid, text),
  public.return_loan(uuid, jsonb, text),
  public.report_top_assets(date, date, int),
  public.current_app_role()
to authenticated;
revoke execute on function
  public.app_error(text, text),
  public.require_role(text[]),
  public.check_assets_bookable(uuid[], date, date, uuid),
  public.lock_loan(uuid),
  public.log_loan_event(uuid, uuid, text, text, text),
  public.handle_new_user(),
  public.guard_profile_update(),
  public.guard_asset_update(),
  public.set_loan_code(),
  public.touch_updated_at()
from authenticated;
