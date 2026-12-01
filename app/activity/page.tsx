import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ArrowLeft, Activity, UserRound, Clock3 } from "lucide-react";

export const dynamic = "force-dynamic";

const labels: Record<string,string> = {
  "client.created":"Client created",
  "client.updated":"Client updated",
  "client.archived":"Client archived",
  "enquiry.status_changed":"Enquiry status changed",
  "enquiry.converted":"Enquiry converted",
  "follow_up.created":"Follow-up created",
  "follow_up.status_changed":"Follow-up updated",
  "proposal.created":"Proposal created",
  "proposal.status_changed":"Proposal status changed",
  "support_ticket.created":"Support ticket created",
  "support_ticket.status_changed":"Support ticket updated",
  "communication.logged":"Client conversation recorded",
  "sales_deal.created":"Sales opportunity created",
  "sales_deal.stage_changed":"Sales opportunity moved",
  "proposal.version_created":"Proposal version saved",
  "task.created":"Task created",
  "task.status_changed":"Task status changed",
  "invoice.created":"Invoice created",
  "invoice.status_changed":"Invoice status changed",
  "invoice.payment_recorded":"Invoice payment recorded",
  "service_package.created":"Service package created",
  "service_package.updated":"Service package updated"
};

export default async function ActivityPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{data:events,error},{data:profiles}] = await Promise.all([
    supabase.from("activity_logs").select("id,actor_id,entity_type,entity_id,action,details,created_at").order("created_at",{ascending:false}).limit(150),
    supabase.from("profiles").select("id,display_name")
  ]);
  const names = new Map((profiles ?? []).map(p => [p.id,p.display_name || "Partner"]));
  return <main className="min-h-screen bg-[#f7f5f0] px-5 py-8 text-[#292820] md:px-10"><div className="mx-auto max-w-5xl">
    <Link href="/" className="mb-7 inline-flex items-center gap-2 text-sm text-slate-500"><ArrowLeft size={16}/> Back to overview</Link>
    <header className="mb-7"><div className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-slate-400">Team / Workspace history</div><h1 className="text-3xl font-bold tracking-tight">Activity log</h1><p className="mt-2 text-sm text-slate-500">A shared timeline of changes made by you and your partner.</p></header>
    {error ? <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">Activity history is unavailable. Check the database migrations and workspace access.</div> :
    !(events ?? []).length ? <section className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center"><Activity className="mx-auto mb-3 text-slate-300" size={28}/><h2 className="font-semibold">No activity yet</h2><p className="mt-2 text-sm text-slate-500">Actions across clients, enquiries and proposals will appear here.</p></section> :
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">{(events ?? []).map((event) => <article key={event.id} className="flex gap-4 border-b border-slate-100 p-5 last:border-0">
      <span className="grid h-10 w-10 flex-none place-items-center rounded-xl bg-[#f5e9e2] text-[#a96143]"><Activity size={18}/></span>
      <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="text-sm font-semibold">{labels[event.action] || event.action.replace(/[._]/g," ")}</h2><span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] capitalize text-slate-500">{event.entity_type}</span></div>
      <p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><UserRound size={12}/>{names.get(event.actor_id) || "Workspace partner"}</p>
      <p className="mt-2 text-xs text-slate-400"><Clock3 className="mr-1 inline" size={12}/>{new Date(event.created_at).toLocaleString()}</p>
      </div>
    </article>)}</section>}
  </div></main>;
}
