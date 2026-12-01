import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  Activity, ArrowRight, Bell, CalendarClock, CircleHelp, FileText,
  LifeBuoy, MessageCircle, Plus, Users, Wallet
} from "lucide-react";

export const dynamic = "force-dynamic";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-EG", {
    day: "numeric", month: "short", year: "numeric",
    timeZone: "Africa/Cairo"
  }).format(new Date(value));
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-EG", {
    style: "currency", currency: "EGP", maximumFractionDigits: 0
  }).format(value);
}

export default async function Dashboard() {
  const supabase = await createClient();
  const [{ data: { user } }, profileResult] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from("profiles").select("display_name,preferred_language").eq("id", user?.id ?? "").maybeSingle()
  ]);
  if (!user) redirect("/login");

  const [
    clientsResult, enquiriesResult, followUpsResult, dealsResult,
    supportResult, recentClientsResult, recentEnquiriesResult, recentFollowUpsResult
  ] = await Promise.all([
    supabase.from("clients").select("id", { count: "exact", head: true }).is("archived_at", null),
    supabase.from("enquiries").select("id", { count: "exact", head: true }).in("status", ["new", "reviewing", "qualified"]),
    supabase.from("follow_ups").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("sales_deals").select("amount,currency_code").not("stage", "in", '("won","lost")'),
    supabase.from("support_tickets").select("id", { count: "exact", head: true }).in("status", ["open", "in_progress", "waiting"]),
    supabase.from("clients").select("id,display_name,company_name,lifecycle_stage,created_at").is("archived_at", null).order("created_at", { ascending: false }).limit(5),
    supabase.from("enquiries").select("id,contact_name,company_name,source_name,status,received_at").order("received_at", { ascending: false }).limit(5),
    supabase.from("follow_ups").select("id,title,due_at,priority,status").eq("status", "pending").order("due_at", { ascending: true }).limit(5)
  ]);

  const displayName = profileResult.data?.display_name || user.user_metadata?.display_name || user.email?.split("@")[0] || "Partner";
  const pipelineEGP = (dealsResult.data ?? []).filter((deal) => deal.currency_code === "EGP").reduce((sum, deal) => sum + Number(deal.amount || 0), 0);
  const hasDataError = [clientsResult, enquiriesResult, followUpsResult, dealsResult, supportResult, recentClientsResult, recentEnquiriesResult, recentFollowUpsResult].some((result) => result.error);

  return (
    <main className="min-h-screen bg-[#f6f7fb] px-5 py-8 text-[#202638] md:px-10">
      <div className="mx-auto max-w-6xl">
        <header className="mb-9 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-slate-400">Clientflow / Private workspace</div>
            <h1 className="text-3xl font-bold tracking-tight">Good morning, {displayName}</h1>
            <p className="mt-2 text-sm text-slate-500">Your shared business overview with Beshoy.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/clients" className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white"><Plus size={16}/> New client</Link>
            <Link href="/enquiries" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600"><MessageCircle size={16}/> Inbox</Link>\n            <Link href="/proposals" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600"><FileText size={16}/> Proposals</Link>
            <Link href="/partner-chat" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600"><MessageCircle size={16}/> Partner chat</Link>
          </div>
        </header>

        {hasDataError && <div role="status" className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Some dashboard data is unavailable until all Clientflow database migrations have been applied.</div>}

        <section className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric icon={<Users size={18}/>} label="Active clients" value={clientsResult.count ?? 0} href="/clients" detail="Shared client directory"/>
          <Metric icon={<MessageCircle size={18}/>} label="Open enquiries" value={enquiriesResult.count ?? 0} href="/enquiries" detail="Waiting for review"/>
          <Metric icon={<CalendarClock size={18}/>} label="Pending follow-ups" value={followUpsResult.count ?? 0} href="/follow-ups" detail="Next client touchpoints"/>
          <Metric icon={<LifeBuoy size={18}/>} label="Open support tickets" value={supportResult.count ?? 0} href="/support" detail="Customer support queue"/>
        </section>

        <section className="mb-7 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div><h2 className="font-semibold">Sales pipeline</h2><p className="mt-1 text-sm text-slate-500">Open deal value recorded in EGP</p></div>
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><Wallet size={19}/></span>
            </div>
            <div className="mt-5 text-3xl font-bold tracking-tight">{formatMoney(pipelineEGP)}</div>
            <p className="mt-2 text-xs text-slate-400">Other currencies are kept separate and are not converted into EGP.</p>
            <Link href="/pipeline" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600">Open pipeline <ArrowRight size={15}/></Link>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-start gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-600"><Activity size={19}/></span><div><h2 className="font-semibold">Workspace health</h2><p className="mt-1 text-sm text-slate-500">Live connection status</p></div></div>
            <div className="mt-5 flex items-center gap-2 text-sm font-semibold text-emerald-700"><span className="h-2 w-2 rounded-full bg-emerald-500"/> Signed in securely</div>
            <p className="mt-2 text-xs text-slate-400">You and Beshoy share the same workspace permissions.</p>
            <Link href="/settings" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600">Workspace settings <ArrowRight size={15}/></Link>
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-3">
          <DataPanel title="Recent clients" icon={<Users size={17}/>} href="/clients" empty="New clients will appear here.">
            {(recentClientsResult.data ?? []).map((item) => <div key={item.id} className="flex items-center justify-between gap-3 border-b border-slate-100 py-3 last:border-0"><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-700">{item.display_name}</p><p className="mt-1 truncate text-xs text-slate-400">{item.company_name || "Individual client"}</p></div><span className="shrink-0 text-[11px] capitalize text-slate-500">{item.lifecycle_stage}</span></div>)}
          </DataPanel>
          <DataPanel title="Latest enquiries" icon={<MessageCircle size={17}/>} href="/enquiries" empty="Connected website enquiries will appear here.">
            {(recentEnquiriesResult.data ?? []).map((item) => <div key={item.id} className="flex items-center justify-between gap-3 border-b border-slate-100 py-3 last:border-0"><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-700">{item.contact_name || item.company_name || "Unnamed enquiry"}</p><p className="mt-1 truncate text-xs text-slate-400">{item.source_name}</p></div><span className="shrink-0 text-[11px] capitalize text-indigo-600">{item.status}</span></div>)}
          </DataPanel>
          <DataPanel title="Upcoming follow-ups" icon={<CalendarClock size={17}/>} href="/follow-ups" empty="No pending follow-ups.">
            {(recentFollowUpsResult.data ?? []).map((item) => <div key={item.id} className="flex items-center justify-between gap-3 border-b border-slate-100 py-3 last:border-0"><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-700">{item.title}</p><p className="mt-1 text-xs text-slate-400">{formatDate(item.due_at)}</p></div><span className="shrink-0 text-[11px] capitalize text-slate-500">{item.priority}</span></div>)}
          </DataPanel>
        </section>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
          <span>Clientflow CRM · Private partner workspace</span>
          <span className="inline-flex items-center gap-2"><Bell size={13}/> Data updates when you refresh the dashboard</span>
        </footer>
      </div>
    </main>
  );
}

function Metric({ icon, label, value, href, detail }: { icon: React.ReactNode; label: string; value: number; href: string; detail: string }) {
  return <Link href={href} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
    <div className="flex items-center justify-between text-slate-400"><span className="text-sm font-medium">{label}</span><span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-50 text-indigo-600">{icon}</span></div>
    <div className="mt-4 text-3xl font-bold tracking-tight text-slate-800">{value.toLocaleString("en-EG")}</div>
    <p className="mt-1 text-xs text-slate-400">{detail}</p>
  </Link>;
}

function DataPanel({ title, icon, href, empty, children }: { title: string; icon: React.ReactNode; href: string; empty: string; children: React.ReactNode }) {
  const hasChildren = Array.isArray(children) ? children.length > 0 : Boolean(children);
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="mb-2 flex items-center justify-between"><h2 className="flex items-center gap-2 font-semibold">{icon}{title}</h2><Link href={href} aria-label={"View " + title} className="text-slate-400 hover:text-indigo-600"><ArrowRight size={16}/></Link></div>
    {hasChildren ? children : <p className="py-8 text-center text-sm text-slate-400">{empty}</p>}
  </section>;
}
