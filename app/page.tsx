import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  ArrowUpRight, CalendarClock, CheckCircle2, CircleDollarSign,
  FileText, LifeBuoy, MessageSquareText, Plus, Users
} from "lucide-react";

export const dynamic = "force-dynamic";

const dateLabel = new Intl.DateTimeFormat("en-EG", {
  weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Cairo"
}).format(new Date());

function money(value: number) {
  return new Intl.NumberFormat("en-EG", {
    style: "currency", currency: "EGP", maximumFractionDigits: 0
  }).format(value);
}

export default async function Dashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles")
    .select("display_name").eq("id", user.id).maybeSingle();

  const [clients, enquiries, followUps, deals, support, recentClients, recentEnquiries, dueFollowUps] =
    await Promise.all([
      supabase.from("clients").select("id", { count: "exact", head: true }).is("archived_at", null),
      supabase.from("enquiries").select("id", { count: "exact", head: true }).in("status", ["new", "reviewing", "qualified"]),
      supabase.from("follow_ups").select("id", { count: "exact", head: true }).eq("status", "pending"),
      supabase.from("sales_deals").select("amount,currency_code").not("stage", "in", '("won","lost")'),
      supabase.from("support_tickets").select("id", { count: "exact", head: true }).in("status", ["open", "in_progress", "waiting"]),
      supabase.from("clients").select("id,display_name,company_name,lifecycle_stage,created_at").is("archived_at", null).order("created_at", { ascending: false }).limit(4),
      supabase.from("enquiries").select("id,contact_name,company_name,source_name,status,received_at").order("received_at", { ascending: false }).limit(4),
      supabase.from("follow_ups").select("id,title,due_at,priority").eq("status", "pending").order("due_at", { ascending: true }).limit(4)
    ]);

  const name = profile?.display_name || user.user_metadata?.display_name || user.email?.split("@")[0] || "there";
  const pipeline = (deals.data ?? []).filter((item) => item.currency_code === "EGP")
    .reduce((total, item) => total + Number(item.amount || 0), 0);
  const hasError = [clients,enquiries,followUps,deals,support,recentClients,recentEnquiries,dueFollowUps].some((r) => r.error);

  return (
    <main className="cf-dashboard">
      <div className="cf-dashboard-inner">
        <header className="cf-dash-heading">
          <div>
            <p className="cf-eyebrow">VELTRIX WORKSPACE <span>·</span> {dateLabel}</p>
            <h1>Good morning, {name}.</h1>
            <p className="cf-subheading">Here’s what’s happening across your business today.</p>
          </div>
          <div className="cf-dash-actions">
            <Link href="/enquiries" className="cf-button-secondary"><MessageSquareText size={16}/> View inbox</Link>
            <Link href="/clients" className="cf-button-primary"><Plus size={16}/> Add client</Link>
          </div>
        </header>

        {hasError && <div className="cf-data-alert" role="status">Some information couldn’t be loaded. Check your workspace connection and database permissions.</div>}

        <section className="cf-metrics" aria-label="Business overview">
          <Metric href="/clients" label="Active clients" value={clients.count ?? 0} detail="In your shared directory" icon={<Users size={18}/>} />
          <Metric href="/enquiries" label="Open enquiries" value={enquiries.count ?? 0} detail="Waiting for a response" icon={<MessageSquareText size={18}/>} />
          <Metric href="/follow-ups" label="Follow-ups due" value={followUps.count ?? 0} detail="Pending touchpoints" icon={<CalendarClock size={18}/>} />
          <Metric href="/support" label="Support requests" value={support.count ?? 0} detail="Need attention" icon={<LifeBuoy size={18}/>} />
        </section>

        <section className="cf-dash-main">
          <div className="cf-panel cf-pipeline-panel">
            <div className="cf-panel-heading">
              <div><p className="cf-eyebrow">SALES OVERVIEW</p><h2>Pipeline value</h2><p>Open opportunities currently recorded in EGP</p></div>
              <span className="cf-panel-icon"><CircleDollarSign size={20}/></span>
            </div>
            <p className="cf-pipeline-value">{money(pipeline)}</p>
            <div className="cf-panel-foot"><span>Other currencies are shown separately in the pipeline.</span><Link href="/pipeline">View pipeline <ArrowUpRight size={15}/></Link></div>
          </div>
          <div className="cf-panel cf-focus-panel">
            <div className="cf-panel-heading">
              <div><p className="cf-eyebrow">YOUR WORKSPACE</p><h2>Keep things moving</h2><p>A few useful places to pick up from.</p></div>
              <span className="cf-panel-icon sage"><CheckCircle2 size={20}/></span>
            </div>
            <div className="cf-shortcuts">
              <Shortcut href="/proposals" icon={<FileText size={16}/>} title="Proposals & websites" detail="Track delivery and versions"/>
              <Shortcut href="/partner-chat" icon={<Users size={16}/>} title="Partner conversation" detail="Stay aligned with your partner"/>
              <Shortcut href="/support" icon={<LifeBuoy size={16}/>} title="Customer support" detail="Review open requests"/>
            </div>
          </div>
        </section>

        <section className="cf-lists">
          <DataPanel title="Recently added clients" href="/clients" empty="Your new client records will appear here.">
            {(recentClients.data ?? []).map((item) => <div className="cf-list-row" key={item.id}>
              <div className="cf-list-avatar">{(item.display_name || "?").slice(0,1).toUpperCase()}</div>
              <div className="cf-list-copy"><b>{item.display_name}</b><span>{item.company_name || "Individual client"}</span></div>
              <span className="cf-stage">{item.lifecycle_stage}</span>
            </div>)}
          </DataPanel>
          <DataPanel title="Latest enquiries" href="/enquiries" empty="Website enquiries will appear here as they arrive.">
            {(recentEnquiries.data ?? []).map((item) => <div className="cf-list-row" key={item.id}>
              <div className="cf-list-avatar warm">{(item.contact_name || item.company_name || "?").slice(0,1).toUpperCase()}</div>
              <div className="cf-list-copy"><b>{item.contact_name || item.company_name || "New enquiry"}</b><span>{item.source_name || "Website enquiry"}</span></div>
              <span className="cf-stage">{item.status}</span>
            </div>)}
          </DataPanel>
          <DataPanel title="Upcoming follow-ups" href="/follow-ups" empty="You’re all caught up. No pending follow-ups.">
            {(dueFollowUps.data ?? []).map((item) => <div className="cf-list-row" key={item.id}>
              <div className="cf-list-avatar sage"><CalendarClock size={16}/></div>
              <div className="cf-list-copy"><b>{item.title}</b><span>{new Intl.DateTimeFormat("en-EG",{day:"numeric",month:"short",timeZone:"Africa/Cairo"}).format(new Date(item.due_at))}</span></div>
              <span className="cf-stage">{item.priority}</span>
            </div>)}
          </DataPanel>
        </section>
        <section className="cf-launchpad">
          <div className="cf-launchpad-heading"><div><p className="cf-eyebrow">YOUR BUSINESS, IN ONE PLACE</p><h2>Move Veltrix forward</h2><p>Jump straight into the work that grows and delivers your business.</p></div><Link href="/search">Find anything <ArrowUpRight size={15}/></Link></div>
          <div className="cf-launchpad-grid">
            <Link href="/enquiries"><span className="cf-launchpad-icon terracotta"><MessageSquareText size={19}/></span><b>Capture a new lead</b><small>Review enquiries from your proposal websites</small><i>Open inbox <ArrowUpRight size={13}/></i></Link>
            <Link href="/pipeline"><span className="cf-launchpad-icon sage"><CircleDollarSign size={19}/></span><b>Grow your sales</b><small>Move opportunities toward a signed deal</small><i>View pipeline <ArrowUpRight size={13}/></i></Link>
            <Link href="/projects"><span className="cf-launchpad-icon sand"><CheckCircle2 size={19}/></span><b>Deliver client work</b><small>Organise projects, progress and deadlines</small><i>Manage projects <ArrowUpRight size={13}/></i></Link>
            <Link href="/marketing"><span className="cf-launchpad-icon sage"><Users size={19}/></span><b>Understand marketing</b><small>Track campaigns and lead sources</small><i>View campaigns <ArrowUpRight size={13}/></i></Link>
            <Link href="/portfolio"><span className="cf-launchpad-icon sand"><FileText size={19}/></span><b>Manage your websites</b><small>Keep live links and repositories together</small><i>Open portfolio <ArrowUpRight size={13}/></i></Link>
            <Link href="/calendar"><span className="cf-launchpad-icon terracotta"><CalendarClock size={19}/></span><b>Plan with Omar</b><small>Keep meetings and shared dates visible</small><i>Open calendar <ArrowUpRight size={13}/></i></Link>
          </div>
        </section>
        <section className="cf-dash-bottom-grid">
          <div className="cf-panel cf-dash-note"><p className="cf-eyebrow">A SHARED WORKSPACE</p><h2>One team. One source of truth.</h2><p>Clients, proposals, enquiries and delivery records stay together so neither partner has to chase updates across separate tools.</p><Link href="/partner-chat">Talk with your partner <ArrowUpRight size={14}/></Link></div>
          <div className="cf-panel cf-dash-note"><p className="cf-eyebrow">KEEP YOUR WORKSPACE HEALTHY</p><h2>Make the next step clear.</h2><p>Use follow-ups for client promises, activity for accountability and settings to configure your business workspace.</p><Link href="/settings">Review workspace settings <ArrowUpRight size={14}/></Link></div>
        </section>
        <footer className="cf-dash-footer">Clientflow <span>·</span> A private workspace for your team</footer>
      </div>
    </main>
  );
}

function Metric({href,label,value,detail,icon}:{href:string;label:string;value:number;detail:string;icon:React.ReactNode}) {
  return <Link href={href} className="cf-metric">
    <div className="cf-metric-top"><span>{label}</span><i>{icon}</i></div>
    <strong>{value.toLocaleString("en-EG")}</strong><small>{detail}</small>
  </Link>;
}
function Shortcut({href,icon,title,detail}:{href:string;icon:React.ReactNode;title:string;detail:string}) {
  return <Link href={href} className="cf-shortcut"><i>{icon}</i><span><b>{title}</b><small>{detail}</small></span><ArrowUpRight size={15}/></Link>;
}
function DataPanel({title,href,empty,children}:{title:string;href:string;empty:string;children:React.ReactNode}) {
  const rows = Array.isArray(children) ? children.filter(Boolean) : children ? [children] : [];
  return <section className="cf-panel cf-data-panel">
    <header><h2>{title}</h2><Link href={href}>View all <ArrowUpRight size={14}/></Link></header>
    {rows.length ? <div>{rows}</div> : <p className="cf-empty">{empty}</p>}
  </section>;
}
