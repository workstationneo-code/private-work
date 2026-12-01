import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient as createSupabaseClient } from "@/lib/supabase/server";
import { ArrowLeft, CalendarClock, CheckCircle2, Clock3, Plus } from "lucide-react";
import { createFollowUpFormAction, updateFollowUpStatusFormAction } from "./actions";

export const dynamic = "force-dynamic";

type FollowUp = {
  id:string; title:string; description:string|null; due_at:string; status:string; priority:string;
  client_id:string|null; enquiry_id:string|null; created_at:string;
};

export default async function FollowUpsPage({searchParams}:{searchParams:Promise<{status?:string}>}) {
  const filters=await searchParams;
  const status=["pending","completed","snoozed","cancelled"].includes(filters.status ?? "") ? filters.status! : "";
  const supabase=await createSupabaseClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user) redirect("/login");
  const [{data,error},{data:clients},{data:enquiries}]=await Promise.all([
    (()=>{let q=supabase.from("follow_ups").select("id,title,description,due_at,status,priority,client_id,enquiry_id,created_at").order("due_at",{ascending:true}); if(status) q=q.eq("status",status); return q.limit(200);})(),
    supabase.from("clients").select("id,display_name").is("archived_at",null).order("display_name"),
    supabase.from("enquiries").select("id,contact_name,company_name").not("status","in",'("converted","invalid","archived")').order("received_at",{ascending:false}).limit(100)
  ]);
  const items=(data ?? []) as FollowUp[];
  const clientNames=new Map((clients ?? []).map(c=>[c.id,c.display_name]));
  const enquiryNames=new Map((enquiries ?? []).map(e=>[e.id,e.contact_name || e.company_name || "Enquiry"]));
  const counts=items.filter(x=>x.status==="pending").length;
  return <main className="min-h-screen bg-[#f6f7fb] px-5 py-8 text-[#202638] md:px-10">
    <div className="mx-auto max-w-6xl">
      <Link href="/" className="mb-7 inline-flex items-center gap-2 text-sm text-slate-500"><ArrowLeft size={16}/> Back to overview</Link>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><div className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-slate-400">Workspace / Relationship management</div><h1 className="text-3xl font-bold tracking-tight">Follow-ups</h1><p className="mt-2 text-sm text-slate-500">Keep every client and enquiry moving with clear next steps.</p></div><div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500"><CalendarClock className="mr-2 inline" size={16}/>{counts} pending in this view</div></div>
      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 flex items-center gap-2 font-semibold"><Plus size={17}/> Create follow-up</h2>
        <form action={createFollowUpFormAction} className="grid gap-3 md:grid-cols-2">
          <label className="text-xs font-semibold text-slate-600">Title<input name="title" required maxLength={160} placeholder="e.g. Call client about proposal" className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal"/></label>
          <label className="text-xs font-semibold text-slate-600">Due date & time<input name="due_at" type="datetime-local" required className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal"/></label>
          <label className="text-xs font-semibold text-slate-600">Related client<select name="client_id" defaultValue="" className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal"><option value="">No client selected</option>{(clients ?? []).map(c=><option key={c.id} value={c.id}>{c.display_name}</option>)}</select></label>
          <label className="text-xs font-semibold text-slate-600">Related enquiry<select name="enquiry_id" defaultValue="" className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal"><option value="">No enquiry selected</option>{(enquiries ?? []).map(e=><option key={e.id} value={e.id}>{e.contact_name || e.company_name || "Enquiry"}</option>)}</select></label>
          <label className="text-xs font-semibold text-slate-600">Priority<select name="priority" defaultValue="normal" className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal"><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option></select></label>
          <label className="text-xs font-semibold text-slate-600">Description<input name="description" maxLength={2000} placeholder="Optional context…" className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal"/></label>
          <p className="text-xs text-slate-400 md:col-span-2">Select either a client or an enquiry, not both. Dates are saved as timestamps.</p>
          <div className="md:col-span-2"><button className="rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white">Save follow-up</button></div>
        </form>
      </section>
      <div className="mb-4 flex flex-wrap gap-2">{["","pending","completed","snoozed","cancelled"].map(s=><Link key={s||"all"} href={s?"/follow-ups?status="+s:"/follow-ups"} className={status===s?"rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold capitalize text-white":"rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold capitalize text-slate-500"}>{s||"All"}</Link>)}</div>
      <section className="space-y-3">{error?<div className="rounded-xl bg-white p-8 text-center text-sm text-rose-600">Could not load follow-ups. Verify the database migration and workspace access.</div>:items.length===0?<div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center"><CheckCircle2 className="mx-auto mb-3 text-slate-300" size={28}/><h2 className="font-semibold">Nothing scheduled here</h2><p className="mt-2 text-sm text-slate-500">Create a follow-up above to plan your next client touchpoint.</p></div>:items.map(item=><article key={item.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{item.title}</h3><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold capitalize text-slate-600">{item.priority}</span><span className="text-xs capitalize text-indigo-600">{item.status}</span></div><p className="mt-1 text-xs text-slate-500">{item.client_id?clientNames.get(item.client_id):item.enquiry_id?enquiryNames.get(item.enquiry_id):"Unlinked"}</p>{item.description&&<p className="mt-2 text-sm text-slate-500">{item.description}</p>}<p className="mt-2 flex items-center gap-1 text-xs text-slate-400"><Clock3 size={13}/>{new Date(item.due_at).toLocaleString()}</p></div>{item.status!=="completed"&&item.status!=="cancelled"&&<form action={updateFollowUpStatusFormAction.bind(null,item.id)} className="flex items-center gap-2"><select name="status" defaultValue={item.status} className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs"><option value="pending">Pending</option><option value="completed">Completed</option><option value="snoozed">Snoozed</option><option value="cancelled">Cancelled</option></select><button className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold">Update</button></form>}</article>)}</section>
    </div>
  </main>;
}
