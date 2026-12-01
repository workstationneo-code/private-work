import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ArrowLeft, LifeBuoy, Plus } from "lucide-react";
import { createSupportTicketAction, updateSupportTicketAction } from "./actions";
export const dynamic = "force-dynamic";
export default async function SupportPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {\n const params=await searchParams;
 const supabase=await createClient(); const {data:{user}}=await supabase.auth.getUser(); if(!user) redirect("/login");
 const [{data:tickets,error},{data:clients}]=await Promise.all([
  supabase.from("support_tickets").select("id,client_id,subject,category,status,priority,due_at,created_at").order("created_at",{ascending:false}).limit(200),
  supabase.from("clients").select("id,display_name").is("archived_at",null).order("display_name")
 ]);
 const clientNames=new Map((clients??[]).map(c=>[c.id,c.display_name]));
 return <main className="min-h-screen bg-[#f6f7fb] px-5 py-8 text-[#202638] md:px-10"><div className="mx-auto max-w-6xl"><Link href="/" className="mb-7 inline-flex items-center gap-2 text-sm text-slate-500"><ArrowLeft size={16}/> Overview</Link>
 <div className="mb-7"><div className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-slate-400">Customers / Service</div><h1 className="text-3xl font-bold">Customer support</h1><p className="mt-2 text-sm text-slate-500">Track questions, issues, revisions and maintenance requests.</p></div>
 {params.error && <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">The support ticket could not be saved or updated. Check the details and try again.</p>}\n <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5"><h2 className="mb-4 flex items-center gap-2 font-semibold"><Plus size={17}/> Create support ticket</h2><form action={createSupportTicketAction} className="grid gap-3 md:grid-cols-4">
 <label className="text-xs font-semibold text-slate-600 md:col-span-2">Subject<input name="subject" required maxLength={180} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal" placeholder="Describe the issue"/></label>
 <label className="text-xs font-semibold text-slate-600">Client<select name="client_id" defaultValue="" className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal"><option value="">No client linked</option>{(clients??[]).map(c=><option key={c.id} value={c.id}>{c.display_name}</option>)}</select></label>
 <label className="text-xs font-semibold text-slate-600">Priority<select name="priority" className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal"><option>normal</option><option>low</option><option>high</option><option>urgent</option></select></label>
 <label className="text-xs font-semibold text-slate-600 md:col-span-4">Details<textarea name="description" maxLength={4000} rows={3} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal"/></label>
 <div className="md:col-span-4"><button className="rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white">Create ticket</button></div></form></section>
 <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">{error?<p className="p-6 text-sm text-rose-700">Support tickets are not available. Apply the latest database migrations.</p>:!(tickets??[]).length?<p className="p-12 text-center text-sm text-slate-400"><LifeBuoy className="mx-auto mb-3" size={24}/>No support tickets yet.</p>:(tickets??[]).map(t=><div key={t.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 last:border-0"><div><h3 className="font-semibold">{t.subject}</h3><p className="mt-1 text-xs text-slate-400">{t.client_id?clientNames.get(t.client_id)||"Client":"No linked client"} · {t.category}</p></div><form action={updateSupportTicketAction.bind(null,t.id)} className="flex items-center gap-2"><span className="rounded-full bg-amber-50 px-3 py-1 text-xs capitalize text-amber-700">{t.priority}</span><select name="status" defaultValue={t.status} className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs"><option value="open">Open</option><option value="in_progress">In progress</option><option value="waiting">Waiting</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select><button className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold">Save</button></form></div>)}</section>
 </div></main>;
}
