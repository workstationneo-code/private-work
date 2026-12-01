create extension if not exists pg_net with schema extensions;

create table if not exists public.notification_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  push_enabled boolean not null default true,
  email_enabled boolean not null default true,
  whatsapp_enabled boolean not null default true,
  whatsapp_phone text,
  updated_at timestamptz not null default now()
);
alter table public.notification_preferences enable row level security;
drop policy if exists "partners manage own notification preferences" on public.notification_preferences;
create policy "partners manage own notification preferences" on public.notification_preferences
  for all to authenticated
  using (public.is_clientflow_member() and user_id = (select auth.uid()))
  with check (public.is_clientflow_member() and user_id = (select auth.uid()));
grant select, insert, update, delete on public.notification_preferences to authenticated;

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions(user_id);
alter table public.push_subscriptions enable row level security;
drop policy if exists "partners manage own push subscriptions" on public.push_subscriptions;
create policy "partners manage own push subscriptions" on public.push_subscriptions
  for all to authenticated
  using (public.is_clientflow_member() and user_id = (select auth.uid()))
  with check (public.is_clientflow_member() and user_id = (select auth.uid()));
grant select, insert, update, delete on public.push_subscriptions to authenticated;

create or replace function public.dispatch_clientflow_notification()
returns trigger
language plpgsql
security definer
set search_path = public, auth, vault, net
as $$
declare
  app_url text;
  webhook_secret text;
  recipient_payload jsonb;
begin
  select
    jsonb_build_object(
      'id', u.id,
      'email', u.email,
      'whatsapp_phone', p.whatsapp_phone,
      'push_enabled', coalesce(p.push_enabled, true),
      'email_enabled', coalesce(p.email_enabled, true),
      'whatsapp_enabled', coalesce(p.whatsapp_enabled, true),
      'subscriptions', coalesce((
        select jsonb_agg(jsonb_build_object(
          'endpoint', s.endpoint,
          'keys', jsonb_build_object('p256dh', s.p256dh, 'auth', s.auth)
        )) from public.push_subscriptions s where s.user_id = u.id
      ), '[]'::jsonb)
    )
  into recipient_payload
  from auth.users u
  left join public.notification_preferences p on p.user_id = u.id
  where u.id = new.recipient_id;

  select decrypted_secret into app_url from vault.decrypted_secrets where name = 'clientflow_app_url';
  select decrypted_secret into webhook_secret from vault.decrypted_secrets where name = 'clientflow_notification_webhook_secret';

  if app_url is null or webhook_secret is null or recipient_payload is null then
    raise warning 'Clientflow notification dispatcher is not configured';
    return new;
  end if;

  perform net.http_post(
    url := rtrim(app_url, '/') || '/api/notifications/dispatch',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-clientflow-secret', webhook_secret
    ),
    body := jsonb_build_object(
      'notification', jsonb_build_object(
        'id', new.id, 'title', new.title, 'body', new.body,
        'href', new.href, 'category', new.category
      ),
      'recipient', recipient_payload
    ),
    timeout_milliseconds := 10000
  );
  return new;
end;
$$;
revoke all on function public.dispatch_clientflow_notification() from public, anon, authenticated;
drop trigger if exists dispatch_clientflow_notification_after_insert on public.notifications;
create trigger dispatch_clientflow_notification_after_insert
  after insert on public.notifications
  for each row execute function public.dispatch_clientflow_notification();

create or replace function public.notify_clientflow_activity()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  recipient record;
  notification_title text;
  notification_body text;
  notification_href text;
  notification_category text;
begin
  if tg_table_name = 'partner_messages' then
    notification_title := 'New message from your partner';
    notification_body := left(coalesce(new.body, 'Shared a file'), 180);
    notification_href := '/partner-chat';
    notification_category := 'partner_chat';
  elsif tg_table_name = 'tasks' then
    notification_title := 'New task added';
    notification_body := new.title;
    notification_href := '/tasks';
    notification_category := 'task';
  elsif tg_table_name = 'follow_ups' then
    notification_title := 'New follow-up scheduled';
    notification_body := new.title;
    notification_href := '/follow-ups';
    notification_category := 'follow_up';
  elsif tg_table_name = 'proposals' then
    notification_title := 'Proposal added to the workspace';
    notification_body := new.title;
    notification_href := '/proposals';
    notification_category := 'proposal';
  else
    return new;
  end if;

  for recipient in
    select id from auth.users
    where lower(email) in ('beshoy1959@gmail.com', 'omarsubzero09@gmail.com')
      and (tg_table_name <> 'partner_messages' or id <> new.sender_id)
  loop
    insert into public.notifications(recipient_id, category, title, body, href)
    values (recipient.id, notification_category, notification_title, notification_body, notification_href);
  end loop;
  return new;
end;
$$;
revoke all on function public.notify_clientflow_activity() from public, anon, authenticated;
grant execute on function public.notify_clientflow_activity() to service_role;

drop trigger if exists clientflow_notify_partner_message on public.partner_messages;
create trigger clientflow_notify_partner_message after insert on public.partner_messages
  for each row execute function public.notify_clientflow_activity();
drop trigger if exists clientflow_notify_new_task on public.tasks;
create trigger clientflow_notify_new_task after insert on public.tasks
  for each row execute function public.notify_clientflow_activity();
drop trigger if exists clientflow_notify_new_follow_up on public.follow_ups;
create trigger clientflow_notify_new_follow_up after insert on public.follow_ups
  for each row execute function public.notify_clientflow_activity();
drop trigger if exists clientflow_notify_new_proposal on public.proposals;
create trigger clientflow_notify_new_proposal after insert on public.proposals
  for each row execute function public.notify_clientflow_activity();
