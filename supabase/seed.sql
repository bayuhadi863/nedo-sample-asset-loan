-- Synthetic demo data. Every account uses the password: Demo12345!
-- Dates are relative to the day the seed runs, so the overdue example stays overdue.
-- Run once on an empty database (Supabase SQL editor or `supabase db reset`).

-- ---------------------------------------------------------------------------
-- Demo accounts
-- ---------------------------------------------------------------------------
with demo (id, email, full_name) as (
  values
    ('11111111-1111-4111-8111-111111111111'::uuid, 'admin@contoh.test', 'Rina Admin Aset'),
    ('22222222-2222-4222-8222-222222222222'::uuid, 'atasan@contoh.test', 'Budi Atasan'),
    ('33333333-3333-4333-8333-333333333333'::uuid, 'karyawan1@contoh.test', 'Sari Karyawan'),
    ('44444444-4444-4444-8444-444444444444'::uuid, 'karyawan2@contoh.test', 'Dodi Karyawan')
)
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select
  '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', email,
  extensions.crypt('Demo12345!', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('full_name', full_name), now(), now(),
  '', '', '', ''
from demo;

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text,
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
       'email', now(), now(), now()
from auth.users u
where u.id in (
  '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222',
  '33333333-3333-4333-8333-333333333333', '44444444-4444-4444-8444-444444444444'
);

update public.profiles set role = 'asset_admin', employee_no = 'EMP-001', department = 'Umum'
where id = '11111111-1111-4111-8111-111111111111';
update public.profiles set role = 'approver', employee_no = 'EMP-002', department = 'Operasional'
where id = '22222222-2222-4222-8222-222222222222';
update public.profiles set employee_no = 'EMP-003', department = 'Pemasaran'
where id = '33333333-3333-4333-8333-333333333333';
update public.profiles set employee_no = 'EMP-004', department = 'Keuangan'
where id = '44444444-4444-4444-8444-444444444444';

-- ---------------------------------------------------------------------------
-- Master data
-- ---------------------------------------------------------------------------
insert into public.asset_categories (code, name, description, max_loan_days) values
  ('LAP', 'Laptop', 'Laptop kantor untuk kerja di luar meja', 7),
  ('PRY', 'Proyektor', 'Proyektor portabel untuk presentasi', 3),
  ('KAM', 'Kamera', 'Kamera dan lensa untuk dokumentasi kegiatan', 5),
  ('AUD', 'Perlengkapan Audio', 'Mikrofon, speaker portabel, dan mixer', 3);

insert into public.locations (code, name, description) values
  ('GDG-1', 'Gudang Lantai 1', 'Gudang utama di samping resepsionis'),
  ('IT-3', 'Ruang IT Lantai 3', 'Lemari aset IT, kunci dipegang admin aset');

insert into public.assets (code, name, category_id, location_id, serial_number, condition, status, notes)
select v.code, v.name, c.id, l.id, v.serial, v.condition, v.status, v.notes
from (values
  ('LAP-001', 'Laptop ThinkPad E14', 'LAP', 'IT-3', 'SN-LAP-0001', 'good', 'available', null),
  ('LAP-002', 'Laptop ThinkPad E14', 'LAP', 'IT-3', 'SN-LAP-0002', 'good', 'available', null),
  ('LAP-003', 'Laptop MacBook Air 13', 'LAP', 'IT-3', 'SN-LAP-0003', 'fair', 'available', 'Baterai cepat habis'),
  ('LAP-004', 'Laptop ASUS Vivobook', 'LAP', 'IT-3', 'SN-LAP-0004', 'damaged', 'maintenance', 'Engsel layar patah, menunggu servis'),
  ('PRY-001', 'Proyektor Epson EB-X51', 'PRY', 'GDG-1', 'SN-PRY-0001', 'good', 'available', null),
  ('PRY-002', 'Proyektor BenQ MS560', 'PRY', 'GDG-1', 'SN-PRY-0002', 'good', 'available', null),
  ('KAM-001', 'Kamera Sony A6400', 'KAM', 'GDG-1', 'SN-KAM-0001', 'good', 'available', 'Termasuk lensa kit 16-50mm'),
  ('KAM-002', 'Kamera Canon EOS M50', 'KAM', 'GDG-1', 'SN-KAM-0002', 'fair', 'available', null),
  ('AUD-001', 'Mikrofon Nirkabel Shure', 'AUD', 'GDG-1', 'SN-AUD-0001', 'good', 'available', null),
  ('AUD-002', 'Speaker Portabel JBL', 'AUD', 'GDG-1', 'SN-AUD-0002', 'good', 'available', null),
  ('AUD-003', 'Mixer Audio Yamaha MG10', 'AUD', 'GDG-1', 'SN-AUD-0003', 'good', 'retired', 'Sudah diganti unit baru')
) as v (code, name, category_code, location_code, serial, condition, status, notes)
join public.asset_categories c on c.code = v.category_code
join public.locations l on l.code = v.location_code;

-- ---------------------------------------------------------------------------
-- Example loans in every state. Inserted directly, bypassing the workflow
-- functions, so one of them can start in the past.
-- ---------------------------------------------------------------------------
do $$
declare
  v_admin uuid := '11111111-1111-4111-8111-111111111111';
  v_approver uuid := '22222222-2222-4222-8222-222222222222';
  v_sari uuid := '33333333-3333-4333-8333-333333333333';
  v_dodi uuid := '44444444-4444-4444-8444-444444444444';
  v_loan uuid;
begin
  perform set_config('app.via_workflow', '1', true);

  -- 1. Returned on time
  insert into public.loans (borrower_id, purpose, start_date, due_date, status, decided_by, decided_at,
    handed_over_by, handed_over_at, received_by, returned_at, created_at)
  values (v_sari, 'Presentasi ke klien di Bandung', current_date - 20, current_date - 18, 'returned',
    v_approver, now() - interval '21 days', v_admin, now() - interval '20 days',
    v_admin, now() - interval '18 days', now() - interval '22 days')
  returning id into v_loan;
  insert into public.loan_items (loan_id, asset_id, condition_out, condition_in)
  select v_loan, id, 'good', 'good' from public.assets where code in ('PRY-001', 'LAP-001');
  insert into public.loan_events (loan_id, actor_id, from_status, to_status, created_at) values
    (v_loan, v_sari, null, 'pending', now() - interval '22 days'),
    (v_loan, v_approver, 'pending', 'approved', now() - interval '21 days'),
    (v_loan, v_admin, 'approved', 'handed_over', now() - interval '20 days'),
    (v_loan, v_admin, 'handed_over', 'returned', now() - interval '18 days');

  -- 2. Returned late, item came back damaged (that is why LAP-004 is in maintenance)
  insert into public.loans (borrower_id, purpose, start_date, due_date, status, decided_by, decided_at,
    handed_over_by, handed_over_at, received_by, returned_at, return_note, created_at)
  values (v_dodi, 'Kerja lapangan audit cabang Surabaya', current_date - 15, current_date - 10, 'returned',
    v_approver, now() - interval '16 days', v_admin, now() - interval '15 days',
    v_admin, now() - interval '8 days', 'Engsel layar patah saat perjalanan', now() - interval '17 days')
  returning id into v_loan;
  insert into public.loan_items (loan_id, asset_id, condition_out, condition_in)
  select v_loan, id, 'good', 'damaged' from public.assets where code = 'LAP-004';
  insert into public.loan_events (loan_id, actor_id, from_status, to_status, note, created_at) values
    (v_loan, v_dodi, null, 'pending', null, now() - interval '17 days'),
    (v_loan, v_approver, 'pending', 'approved', null, now() - interval '16 days'),
    (v_loan, v_admin, 'approved', 'handed_over', null, now() - interval '15 days'),
    (v_loan, v_admin, 'handed_over', 'returned', 'Engsel layar patah saat perjalanan', now() - interval '8 days');

  -- 3. Still out and overdue: Dodi cannot submit a new request until it comes back
  insert into public.loans (borrower_id, purpose, start_date, due_date, status, decided_by, decided_at,
    handed_over_by, handed_over_at, created_at)
  values (v_dodi, 'Dokumentasi acara gathering kantor', current_date - 6, current_date - 2, 'handed_over',
    v_approver, now() - interval '7 days', v_admin, now() - interval '6 days', now() - interval '8 days')
  returning id into v_loan;
  insert into public.loan_items (loan_id, asset_id, condition_out)
  select v_loan, id, 'good' from public.assets where code = 'KAM-001';
  update public.assets set status = 'on_loan' where code = 'KAM-001';
  insert into public.loan_events (loan_id, actor_id, from_status, to_status, created_at) values
    (v_loan, v_dodi, null, 'pending', now() - interval '8 days'),
    (v_loan, v_approver, 'pending', 'approved', now() - interval '7 days'),
    (v_loan, v_admin, 'approved', 'handed_over', now() - interval '6 days');

  -- 4. Out, not yet due
  insert into public.loans (borrower_id, purpose, start_date, due_date, status, decided_by, decided_at,
    handed_over_by, handed_over_at, created_at)
  values (v_sari, 'Kerja dari rumah selama renovasi ruangan', current_date - 1, current_date + 4, 'handed_over',
    v_approver, now() - interval '2 days', v_admin, now() - interval '1 day', now() - interval '3 days')
  returning id into v_loan;
  insert into public.loan_items (loan_id, asset_id, condition_out)
  select v_loan, id, 'good' from public.assets where code = 'LAP-002';
  update public.assets set status = 'on_loan' where code = 'LAP-002';
  insert into public.loan_events (loan_id, actor_id, from_status, to_status, created_at) values
    (v_loan, v_sari, null, 'pending', now() - interval '3 days'),
    (v_loan, v_approver, 'pending', 'approved', now() - interval '2 days'),
    (v_loan, v_admin, 'approved', 'handed_over', now() - interval '1 day');

  -- 5. Approved, waiting for hand-over
  insert into public.loans (borrower_id, purpose, start_date, due_date, status, decided_by, decided_at, created_at)
  values (v_sari, 'Rapat kerja tahunan di aula', current_date + 2, current_date + 3, 'approved',
    v_approver, now() - interval '1 day', now() - interval '2 days')
  returning id into v_loan;
  insert into public.loan_items (loan_id, asset_id)
  select v_loan, id from public.assets where code in ('PRY-002', 'AUD-001', 'AUD-002');
  insert into public.loan_events (loan_id, actor_id, from_status, to_status, created_at) values
    (v_loan, v_sari, null, 'pending', now() - interval '2 days'),
    (v_loan, v_approver, 'pending', 'approved', now() - interval '1 day');

  -- 6. Pending decision
  insert into public.loans (borrower_id, purpose, start_date, due_date, status, created_at)
  values (v_sari, 'Liputan peluncuran produk', current_date + 5, current_date + 7, 'pending', now() - interval '3 hours')
  returning id into v_loan;
  insert into public.loan_items (loan_id, asset_id)
  select v_loan, id from public.assets where code = 'KAM-002';
  insert into public.loan_events (loan_id, actor_id, from_status, to_status, created_at)
  values (v_loan, v_sari, null, 'pending', now() - interval '3 hours');

  -- 7. Rejected
  insert into public.loans (borrower_id, purpose, start_date, due_date, status, decided_by, decided_at,
    decision_note, created_at)
  values (v_dodi, 'Keperluan pribadi akhir pekan', current_date - 4, current_date - 3, 'rejected',
    v_approver, now() - interval '5 days', 'Aset kantor tidak untuk keperluan pribadi', now() - interval '6 days')
  returning id into v_loan;
  insert into public.loan_items (loan_id, asset_id)
  select v_loan, id from public.assets where code = 'LAP-003';
  insert into public.loan_events (loan_id, actor_id, from_status, to_status, note, created_at) values
    (v_loan, v_dodi, null, 'pending', null, now() - interval '6 days'),
    (v_loan, v_approver, 'pending', 'rejected', 'Aset kantor tidak untuk keperluan pribadi', now() - interval '5 days');

  perform set_config('app.via_workflow', '', true);
end;
$$;
