-- Restrict the private Clientflow workspace to the two approved partner accounts.
create or replace function public.is_clientflow_member()
returns boolean language sql stable security invoker set search_path = public, auth
as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) in (
    'beshoy1959@gmail.com',
    'omarsubzero09@gmail.com'
  );
$$;
revoke all on function public.is_clientflow_member() from public;
grant execute on function public.is_clientflow_member() to authenticated;

drop policy if exists "workspace members read profiles" on public.profiles;
drop policy if exists "users update own profile" on public.profiles;
drop policy if exists "approved partners read profiles" on public.profiles;
drop policy if exists "approved partners update own profile" on public.profiles;
create policy "approved partners read profiles" on public.profiles
 for select to authenticated using (public.is_clientflow_member());
create policy "approved partners update own profile" on public.profiles
 for update to authenticated using (public.is_clientflow_member() and id=(select auth.uid()))
 with check (public.is_clientflow_member() and id=(select auth.uid()));

do $$ declare t text; begin
 foreach t in array array[
  'clients','enquiries','follow_ups','sales_deals','proposals','proposal_versions',
  'support_tickets','partner_messages','activity_logs','workspace_settings',
  'service_packages','tasks','invoices','invoice_payments'
 ] loop
  execute format('drop policy if exists %I on public.%I','shared authenticated access',t);
  execute format('drop policy if exists %I on public.%I','authenticated workspace access',t);
  execute format('drop policy if exists %I on public.%I','approved partner workspace access',t);
  execute format('create policy %I on public.%I for all to authenticated using (public.is_clientflow_member()) with check (public.is_clientflow_member())','approved partner workspace access',t);
 end loop;
end $$;
