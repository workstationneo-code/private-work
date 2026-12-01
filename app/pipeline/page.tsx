import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ArrowLeft, Plus, TrendingUp } from "lucide-react";
import { createDealAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function PipelinePage({searchParams}:{searchParams:Promise<{error?:string}>}) {
  const params=await searchParams;
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user) redirect("/login");
  const [{data:deals,error},{data:clients}] = await Promise.all([
    supabase.from("sales_deals").select("id,client_id,title,stage,amount,currency_code,probability,expected_close_date,created_at").order("created_at",{ascending:false}).limit(200),
    supabase.from("clients").select("id,display_name").is("archived_at",null).order("display_name")
  ]);
  const clientNames=new Map((clients??[]).map(c=>[c.id,c.display_name]));
  const total=(deals??[]).filter(d=>d.currency_code==="EGP"&&!["won","lost"].includes(d.stage)).reduce((sum,d)=>sum+Number(d.amount||0),0);
  return <main className="min-h-screen bg-[#f6f7fb] px-5 py-8 text-[#202638] md:px-10"><div className="mx-auto max-w-6xl">
    <Link href="/" className="mb-7 inline-flex items-center gap-2 text-sm text-slate-500"><ArrowLeft size={16}/> Overview</Link>
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><div className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-slate-400">Sales / Opportunities</div><h1 className="text-3xl font-bold">Sales pipeline</h1><p className="mt-2 text-sm text-slate-500">Track deals and expected business value.</p></div><div className="rounded-xl border border-slate-200 bg-white px-4 py-3"><TrendingUp className="mr-2 inline text-indigo-600" size={17}/><strong>{new Intl.NumberFormat("en-EG",{style:"currency",currency:"EGP",maximumFractionDigits:0}).format(total)}</strong><span className="ml-2 text-xs text-slate-400">Open EGP value</span></div></div>
    {params.error&&<p role="alert" className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">Could not save this deal. Check the required fields and try again.</p>}
    <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5"><h2 className="mb-4 flex items-center gap-2 font-semibold"><Plus size={17}/> Add opportunity</h2><form action={createDealAction} className="grid gap-3 md:grid-cols-5">
      <label className="text-xs font-semibold text-slate-600 md:col-span-2">Deal title<input name="title" required maxLength={160} placeholder="Website redesign" className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal"/></label>
      <label className="text-xs font-semibold text-slate-600 md:col-span-2">Client<select name="client_id" required defaultValue="" className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal"><option value="" disabled>Select client</option>{(clients??[]).map(c=><option key={c.id} value={c.id}>{c.display_name}</option>)}</select></label>
      <label className="text-xs font-semibold text-slate-600">Value (EGP)<input name="amount" type="number" min="0" step="0.01" defaultValue="0" className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal"/></label>
      <label className="text-xs font-semibold text-slate-600">Stage<select name="stage" className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal"><option value="new">New</option><option value="qualified">Qualified</option><option value="proposal">Proposal</option><option value="negotiation">Negotiation</option><option value="won">Won</option><option value="lost">Lost</option></select></label>
      <label className="text-xs font-semibold text-slate-600">Probability %<input name="probability" type="number" min="0" max="100" defaultValue="10" className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal"/></label>
      <div className="flex items-end"><button className="rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white">Save opportunity</button></div>
    </form></section>
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">{error?<p className="p-6 text-sm text-rose-700">The sales pipeline table is unavailable. Apply the latest database migrations.</p>:!(deals??[]).length?<p className="p-12 text-center text-sm text-slate-400">No opportunities yet. Add the first deal above.</p>:(deals??[]).map(d=><div key={d.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 last:border-0"><div><h3 className="font-semibold">{d.title}</h3><p className="mt-1 text-xs text-slate-400">{clientNames.get(d.client_id) || "Client"} · {d.probability}% probability</p></div><div className="flex items-center gap-4"><span className="rounded-full bg-indigo-50 px-3 py-1 text-xs capitalize text-indigo-600">{d.stage}</span><strong className="text-sm">{new Intl.NumberFormat("en-EG",{style:"currency",currency:d.currency_code||"EGP",maximumFractionDigits:0}).format(Number(d.amount))}</strong></div></div>)}</section>
  </div></main>;
}
