import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { saveModuleSettings, saveRegionalSettings } from "./actions";
import { ArrowLeft, Settings2, ShieldCheck, Check, AlertCircle } from "lucide-react";

export const dynamic = "force-dynamic";

const moduleLabels: Record<string,string> = {
  tasks: "Tasks", finance: "Finance & invoices", ai: "AI assistance",
  automations: "Automations", clients: "Client directory", enquiries: "Enquiry inbox",
  proposals: "Proposals", follow_ups: "Follow-ups", communication: "Communication",
  partner_chat: "Partner chat", support: "Customer support"
};

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{saved?:string;error?:string}> }) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data, error } = await supabase.from("workspace_settings")
    .select("settings,updated_at").eq("id", true).maybeSingle();
  const settings = (data?.settings ?? {}) as {
    modules?: Record<string,boolean>; locale?:string; timezone?:string; default_currency?:string
  };
  const modules = settings.modules ?? {};
  const webhookReady = Boolean(process.env.ENQUIRY_WEBHOOK_SECRET && process.env.SUPABASE_SERVICE_ROLE_KEY);
  const optional = ["tasks","finance"];
  const core = ["clients","enquiries","proposals","follow_ups","communication","partner_chat","support"];

  return <main className="min-h-screen bg-[#f7f5f0] px-5 py-8 text-[#292820] md:px-10">
    <div className="mx-auto max-w-4xl">
      <Link href="/" className="mb-7 inline-flex items-center gap-2 text-sm text-slate-500"><ArrowLeft size={16}/> Overview</Link>
      <header className="mb-7"><div className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-slate-400">Workspace / Configuration</div><h1 className="text-3xl font-bold tracking-tight">Workspace settings</h1><p className="mt-2 text-sm text-slate-500">Manage optional tools and your workspace defaults.</p></header>
      {params.saved && <p className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"><Check size={16}/> {params.saved === "regional" ? "Your language and regional preferences were saved." : "Your module settings were saved."}</p>}
      {(params.error || error) && <p className="mb-5 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><AlertCircle size={16}/> Settings could not be saved. Please refresh and try again.</p>}
      {error ? <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Workspace settings are unavailable until the database connection is fixed.</p> : <>
        <form action={saveRegionalSettings} className="mb-5 rounded-2xl border border-[#e9e3da] bg-white p-5 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 font-semibold"><Settings2 size={17}/> Regional preferences</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="grid gap-2 text-xs font-medium text-slate-500">Interface language
              <select name="locale" defaultValue={settings.locale === "ar" ? "ar" : "en"} className="rounded-xl border border-slate-200 bg-[#fbfaf8] px-3 py-3 text-sm text-slate-800">
                <option value="en">English</option><option value="ar">العربية</option>
              </select>
            </label>
            <label className="grid gap-2 text-xs font-medium text-slate-500">Workspace timezone
              <select name="timezone" defaultValue={settings.timezone ?? "Africa/Cairo"} className="rounded-xl border border-slate-200 bg-[#fbfaf8] px-3 py-3 text-sm text-slate-800">
                <option value="Africa/Cairo">Africa / Cairo</option><option value="UTC">UTC</option><option value="Europe/London">Europe / London</option><option value="Asia/Riyadh">Asia / Riyadh</option><option value="Asia/Dubai">Asia / Dubai</option>
              </select>
            </label>
            <label className="grid gap-2 text-xs font-medium text-slate-500">Default currency
              <select name="default_currency" defaultValue={settings.default_currency ?? "EGP"} className="rounded-xl border border-slate-200 bg-[#fbfaf8] px-3 py-3 text-sm text-slate-800">
                {["EGP","USD","EUR","GBP","SAR","AED","SYP"].map(currency => <option key={currency} value={currency}>{currency}</option>)}
              </select>
            </label>
          </div>
          <div className="mt-5 flex justify-end"><button type="submit" className="rounded-xl bg-[#a96143] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#914e35]">Save regional preferences</button></div>
          <p className="mt-3 text-xs text-slate-400">Arabic enables right-to-left document direction and Arabic navigation labels. Individual module content is still being translated.</p>
        </form>
        <section className="mb-5 rounded-2xl border border-[#e9e3da] bg-white p-5 shadow-sm">
          <h2 className="mb-2 flex items-center gap-2 font-semibold"><ShieldCheck size={17}/> Proposal website intake</h2>
          <p className={webhookReady ? "text-sm font-medium text-[#587457]" : "text-sm font-medium text-[#a96143]"}>{webhookReady ? "Central enquiry receiver is configured" : "Central enquiry receiver needs configuration"}</p>
          <p className="mt-2 text-xs leading-6 text-slate-500">The server requires ENQUIRY_WEBHOOK_SECRET and SUPABASE_SERVICE_ROLE_KEY in the Clientflow Production environment. Each source site (SAT Math, Gabr Academy, Mohamed Ismail and Maximo Gold) also needs CLIENTFLOW_WEBHOOK_SECRET set to the same shared value. Secrets must stay server-side.</p>
        </section>
        <form action={saveModuleSettings} className="rounded-2xl border border-[#e9e3da] bg-white p-5 shadow-sm">
          <div className="mb-1 flex items-center gap-2 font-semibold"><ShieldCheck size={17}/> Module controls</div>
          <p className="mb-5 text-xs text-slate-500">Optional tools start disabled. Both partners share these workspace-wide settings.</p>
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Core workspace</h3>
          <div className="mb-6 grid gap-2 sm:grid-cols-2">
            {core.map((key) => <div key={key} className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#fbfaf8] px-4 py-3">
              <span className="text-sm font-medium text-slate-700">{moduleLabels[key]}</span><span className="rounded-full bg-[#eaf1e9] px-2.5 py-1 text-[11px] font-semibold text-[#587457]">Always on</span>
            </div>)}
          </div>
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Optional modules</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {optional.map((key) => <label key={key} className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 px-4 py-3 transition hover:border-[#c88a6c]">
              <span className="text-sm font-medium text-slate-700">{moduleLabels[key]}</span>
              <input type="checkbox" name={key} defaultChecked={Boolean(modules[key])} className="h-4 w-4 accent-[#a96143]"/>
            </label>)}
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl border border-dashed border-slate-200 px-4 py-3"><span className="text-sm font-medium text-slate-600">AI assistance</span><p className="mt-1 text-xs text-slate-400">Kept off until a free, approved provider is configured.</p></div>
            <div className="rounded-xl border border-dashed border-slate-200 px-4 py-3"><span className="text-sm font-medium text-slate-600">Automations</span><p className="mt-1 text-xs text-slate-400">Reserved for a later release; no background actions run today.</p></div>
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <p className="text-xs text-slate-400">Tasks and finance can be enabled here. AI and automations remain unavailable until configured.</p>
            <button type="submit" className="rounded-xl bg-[#a96143] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#914e35]">Save settings</button>
          </div>
        </form>
      </>}
    </div>
  </main>;
}
function Setting({label,value}:{label:string;value:string}) {
  return <div className="rounded-xl bg-[#f8f6f2] p-4"><p className="text-xs text-slate-400">{label}</p><p className="mt-1 font-semibold text-slate-700">{value}</p></div>;
}
