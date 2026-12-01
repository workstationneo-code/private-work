create table if not exists public.notifications (
 id uuid primary key default gen_random_uuid(),
 recipient_id uuid not null references auth.users(id) on delete cascade,
 category text not null default 'general',
 title text not null,
 body text,
 href text,
 read_at timestamptz,
 created_at timestamptz not null default now()
);
create index if not exists notifications_recipient_created_idx on public.notifications(recipient_id,created_at desc);
create index if not exists notifications_unread_idx on public.notifications(recipient_id,created_at desc) where read_at is null;
alter table public.notifications enable row level security;
drop policy if exists "approved partner workspace access" on public.notifications;
create policy "approved partners manage own notifications" on public.notifications
 for all to authenticated using (public.is_clientflow_member() and recipient_id=(select auth.uid()))
 with check (public.is_clientflow_member() and recipient_id=(select auth.uid()));
grant select,insert,update,delete on public.notifications to authenticated;

create or replace function public.notify_clientflow_partners()
returns trigger language plpgsql security definer set search_path = public, auth
as $$
declare recipient record; notification_title text; notification_body text;
 notification_href text; notification_category text;
begin
 if tg_table_name='enquiries' then
  notification_title:='New enquiry received';
  notification_body:=coalesce(new.contact_name,'A new contact') || ' sent an enquiry via ' || new.source_name;
  notification_href:='/enquiries'; notification_category:='enquiry';
 elsif tg_table_name='support_tickets' then
  notification_title:='New support ticket'; notification_body:=new.subject;
  notification_href:='/support'; notification_category:='support';
 else return new;
 end if;
 for recipient in select id from auth.users
  where lower(email) in ('beshoy1959@gmail.com','omarsubzero09@gmail.com')
 loop
  insert into public.notifications(recipient_id,category,title,body,href)
  values(recipient.id,notification_category,notification_title,notification_body,notification_href);
 end loop;
 return new;
end;
$$;
revoke all on function public.notify_clientflow_partners() from anon, authenticated, public;
grant execute on function public.notify_clientflow_partners() to service_role;
drop trigger if exists clientflow_notify_new_enquiry on public.enquiries;
create trigger clientflow_notify_new_enquiry after insert on public.enquiries
 for each row execute function public.notify_clientflow_partners();
drop trigger if exists clientflow_notify_new_support_ticket on public.support_tickets;
create trigger clientflow_notify_new_support_ticket after insert on public.support_tickets
 for each row execute function public.notify_clientflow_partners();
