import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ArrowLeft, Settings2, ShieldCheck } from "lucide-react";
export const dynamic="force-dynamic";
export default async function SettingsPage(){
 const supabase=await createClient(); const {data:{user}}=await supabase.auth.getUser(); if(!user) redirect("/login");
 const {data,error}=await supabase.from("workspace_settings").select("settings,updated_at").eq("id",true).maybeSingle();
 const settings=(data?.settings??{}) as {modules?:Record<string,boolean>;locale?:string;timezone?:string;default_currency?:string};
 const modules=settings.modules??{};
 return <main className="min-h-screen bg-[#f6f7fb] px-5 py-8 text-[#202638] md:px-10"><div className="mx-auto max-w-4xl"><Link href="/" className="mb-7 inline-flex items-center gap-2 text-sm text-slate-500"><ArrowLeft size={16}/> Overview</Link><div className="mb-7"><div className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-slate-400">Workspace / Configuration</div><h1 className="text-3xl font-bold">Workspace settings</h1><p className="mt-2 text-sm text-slate-500">Core preferences and module availability.</p></div>
 {error?<p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Settings are unavailable until the latest database migrations are applied.</p>:<><section className="mb-5 rounded-2xl border border-slate-200 bg-white p-5"><h2 className="mb-4 flex items-center gap-2 font-semibold"><Settings2 size={17}/> Regional preferences</h2><div className="grid gap-4 sm:grid-cols-3"><Setting label="Language" value={settings.locale==="ar"?"Arabic":"English"}/><Setting label="Timezone" value={settings.timezone??"Africa/Cairo"}/><Setting label="Default currency" value={settings.default_currency??"EGP"}/></div></section><section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="mb-1 flex items-center gap-2 font-semibold"><ShieldCheck size={17}/> Module controls</h2><p className="mb-4 text-xs text-slate-400">Optional modules remain disabled until intentionally enabled.</p><div className="grid gap-3 sm:grid-cols-2">{Object.entries(modules).map(([name,enabled])=><div key={name} className="flex items-center justify-between rounded-xl border border-slate-100 px-4 py-3"><span className="text-sm capitalize text-slate-700">{name.replaceAll("_"," ")}</span><span className={enabled?"text-xs font-semibold text-emerald-700":"text-xs font-semibold text-slate-400"}>{enabled?"Enabled":"Disabled"}</span></div>)}</div></section></>}
 </div></main>;
}
function Setting({label,value}:{label:string;value:string}){return <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-400">{label}</p><p className="mt-1 font-semibold text-slate-700">{value}</p></div>}
