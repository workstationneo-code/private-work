import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ArrowLeft, CalendarClock, CheckCircle2, Clock3, Plus, AlertCircle } from "lucide-react";
import { createFollowUpFormAction, updateFollowUpStatusFormAction } from "./actions";

export const dynamic = "force-dynamic";

type FollowUp = {
  id: string; title: string; description: string | null; due_at: string; status: string;
  priority: string; client_id: string | null; enquiry_id: string | null; created_at: string;
};

export default async function FollowUpsPage({ searchParams }: { searchParams: Promise<{ status?: string; saved?: string; error?: string }> }) {
  const params = await searchParams;
  const status = ["pending", "completed", "snoozed", "cancelled"].includes(params.status ?? "") ? params.status! : "";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{ data, error }, { data: clients }, { data: enquiries }] = await Promise.all([
    supabase.from("follow_ups").select("id,title,description,due_at,status,priority,client_id,enquiry_id,created_at").order("due_at", { ascending: true }).limit(200),
    supabase.from("clients").select("id,display_name").is("archived_at", null).order("display_name"),
    supabase.from("enquiries").select("id,contact_name,company_name").not("status", "in", '("converted","invalid","archived")').order("received_at", { ascending: false }).limit(100)
  ]);
  const items = (data ?? []) as FollowUp[];
  const clientNames = new Map((clients ?? []).map(c => [c.id, c.display_name]));
  const enquiryNames = new Map((enquiries ?? []).map(e => [e.id, e.contact_name || e.company_name || "Enquiry"]));
  const visibleItems = status ? items.filter(item => item.status === status) : items;\n  const pending = items.filter(item => item.status === "pending").length;
  const overdue = items.filter(item => item.status === "pending" && new Date(item.due_at).getTime() < Date.now()).length;
  const tabs = ["", "pending", "completed", "snoozed", "cancelled"];

  return <main className="cf-module-page"><div className="cf-module-wrap">
    <Link href="/" className="cf-module-back"><ArrowLeft size={15}/> Overview</Link>
    <header className="cf-module-heading"><div><span className="cf-module-kicker">Relationships / Next actions</span><h1>Follow-ups</h1><p>Keep promises visible and every prospect moving toward a decision.</p></div>
      <div className="cf-followup-stats"><div><b>{pending}</b><span>Pending</span></div><div><b>{overdue}</b><span>Overdue</span></div></div>
    </header>
    {params.saved === "1" && <p className="cf-module-notice success"><CheckCircle2 size={15}/> Follow-up created and added to the shared workspace.</p>}
    {params.error && <p className="cf-module-notice warning"><AlertCircle size={15}/>{params.error === "invalid" ? "Choose a title, due date and exactly one related client or enquiry." : params.error === "update" ? "The status could not be updated. Please try again." : "The follow-up could not be saved. Please check your connection."}</p>}
    <section className="cf-module-panel cf-followup-create">
      <div className="cf-module-panel-head"><div><span className="cf-module-kicker">Plan the next step</span><h2><Plus size={17}/> Create follow-up</h2><p>Every follow-up must be connected to one client or enquiry.</p></div></div>
      <form action={createFollowUpFormAction} className="cf-followup-form">
        <label>Follow-up title<input name="title" required maxLength={160} placeholder="Call about the proposal"/></label>
        <label>Due date & time<input name="due_at" type="datetime-local" required/></label>
        <label>Related client<select name="client_id" defaultValue=""><option value="">Select a client (optional)</option>{(clients ?? []).map(c => <option key={c.id} value={c.id}>{c.display_name}</option>)}</select></label>
        <label>Related enquiry<select name="enquiry_id" defaultValue=""><option value="">Select an enquiry (optional)</option>{(enquiries ?? []).map(e => <option key={e.id} value={e.id}>{e.contact_name || e.company_name || "Enquiry"}</option>)}</select></label>
        <label>Priority<select name="priority" defaultValue="normal"><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option></select></label>
        <label className="cf-followup-description">Notes<input name="description" maxLength={2000} placeholder="Context for the next conversation (optional)"/></label>
        <div className="cf-followup-form-foot"><span>Dates use the workspace timezone (Africa/Cairo).</span><button className="cf-button cf-button-primary" type="submit"><Plus size={15}/> Add follow-up</button></div>
      </form>
    </section>
    <nav className="cf-followup-tabs" aria-label="Filter follow-ups">{tabs.map(tab => <Link key={tab || "all"} href={tab ? "/follow-ups?status=" + tab : "/follow-ups"} className={status === tab ? "active" : ""}>{tab || "All"}</Link>)}</nav>
    {error ? <div className="cf-module-empty"><AlertCircle size={24}/><b>Could not load follow-ups</b><span>Check the workspace database connection and try again.</span></div> :
      !visibleItems.length ? <div className="cf-module-empty"><CalendarClock size={25}/><b>Nothing scheduled here</b><span>Create a follow-up above to plan your next client touchpoint.</span></div> :
      <section className="cf-followup-list">{visibleItems.map(item => {
        const isOverdue = item.status === "pending" && new Date(item.due_at).getTime() < Date.now();
        const related = item.client_id ? clientNames.get(item.client_id) : item.enquiry_id ? enquiryNames.get(item.enquiry_id) : "Unlinked record";
        return <article key={item.id} className="cf-followup-card">
          <div className="cf-followup-card-main"><div className="cf-followup-title-row"><h2>{item.title}</h2><span className={"cf-followup-priority " + item.priority}>{item.priority}</span><span className={"cf-followup-status " + item.status}>{item.status.replace("_", " ")}</span>{isOverdue && <span className="cf-followup-overdue">Overdue</span>}</div>
            <p className="cf-followup-related">{related}</p>{item.description && <p className="cf-followup-notes">{item.description}</p>}
            <p className="cf-followup-due"><Clock3 size={13}/>{new Date(item.due_at).toLocaleString("en-EG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" })}</p>
          </div>
          {item.status !== "completed" && item.status !== "cancelled" && <form action={updateFollowUpStatusFormAction.bind(null, item.id)} className="cf-followup-update"><select name="status" defaultValue={item.status} aria-label={"Update " + item.title}><option value="pending">Pending</option><option value="completed">Completed</option><option value="snoozed">Snoozed</option><option value="cancelled">Cancelled</option></select><button className="cf-button cf-button-secondary">Update</button></form>}
        </article>;
      })}</section>}
  </div></main>;
}
