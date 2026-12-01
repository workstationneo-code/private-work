drop policy if exists "workspace members read profiles" on public.profiles;
create policy "workspace members read profiles" on public.profiles for select to authenticated using ((select auth.uid()) is not null);
drop policy if exists "users update own profile" on public.profiles;
create policy "users update own profile" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
do $$
declare t text;
begin
  foreach t in array array['clients','enquiries','follow_ups','sales_deals','proposals','proposal_versions','support_tickets','partner_messages','activity_logs']
  loop
    execute format('drop policy if exists %I on public.%I', 'shared authenticated access', t);
    execute format('create policy %I on public.%I for all to authenticated using ((select auth.uid()) is not null) with check ((select auth.uid()) is not null)', 'shared authenticated access', t);
  end loop;
end $$;
