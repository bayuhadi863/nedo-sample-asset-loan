-- Upcoming bookings of one asset. Row level security hides other people's loans from
-- employees, yet they still need to see when an asset is taken before they submit a request.
-- Only the loan code and dates are exposed, never the borrower.
create or replace function public.asset_bookings(p_asset_id uuid)
returns table (loan_code text, start_date date, due_date date, status text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_role(null);
  return query
  select l.code, l.start_date, l.due_date, l.status
  from public.loan_items li
  join public.loans l on l.id = li.loan_id
  where li.asset_id = p_asset_id
    and l.status in ('approved', 'handed_over')
    and (l.due_date >= current_date or l.status = 'handed_over')
  order by l.start_date;
end;
$$;

revoke execute on function public.asset_bookings(uuid) from public, anon;
grant execute on function public.asset_bookings(uuid) to authenticated;
