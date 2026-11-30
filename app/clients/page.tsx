import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient as createSupabaseClient } from "@/lib/supabase/server";
import { ClientCreateForm } from "./client-create-form";
import { ArrowLeft, Building2, Mail, Phone, Search, Users, ExternalLink, Filter } from "lucide-react";

export const dynamic = "force-dynamic";

type Client = {
  id: string;
  display_name: string;
  company_name: string | null;
  email: string | null;
  phone: string | null;
  lifecycle_stage: string;
  deal_value: number | null;
  currency_code: string;
  created_at: string;
};

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ q?: string; stage?: string }> }) {\n  const filters = await searchParams;\n  const query = (filters.q ?? "").trim().slice(0, 100);\n  const stage = ["lead","prospect","client","inactive"].includes(filters.stage ?? "") ? filters.stage! : "";
  const supabase = await createSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data, error } = await supabase
    .from("clients")
    .select("id,display_name,company_name,email,phone,lifecycle_stage,deal_value,currency_code,created_at")
    .is("archived_at", null)
    .order("created_at", { ascending: false });

  const clients = (data ?? []) as Client[];

  return (
    <main className="min-h-screen bg-[#f6f7fb] px-5 py-8 text-[#202638] md:px-10">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="mb-7 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800"><ArrowLeft size={16}/> Back to overview</Link>
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div><div className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-slate-400">Workspace / Manage relationships</div><h1 className="text-3xl font-bold tracking-tight">Clients</h1><p className="mt-2 text-sm text-slate-500">Your shared client directory for Omar and Beshoy.</p></div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500"><Users className="mr-2 inline" size={16}/>{clients.length} active records</div>
        </div>
        <div className="mb-5 grid gap-3 md:grid-cols-[1fr_auto]">
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-400"><Search size={17}/> Client search is available in the main workspace</div>
          <ClientCreateForm />
        </div>
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="grid grid-cols-[minmax(180px,1.5fr)_minmax(130px,1fr)_minmax(130px,1fr)_110px_120px] gap-3 border-b border-slate-100 bg-slate-50 px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 max-md:hidden"><span>Client</span><span>Contact</span><span>Stage</span><span>Deal value</span><span>Added</span></div>
          {error ? <div className="p-8 text-center text-sm text-rose-600">Could not load clients. Check that the Clientflow database migration has been applied and your account is a workspace member.</div> :
          clients.length === 0 ? <div className="px-6 py-16 text-center"><div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-500"><Building2 size={22}/></div><h2 className="font-semibold">{query || stage ? "No matching clients" : "Your client directory is ready"}</h2><p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">{query || stage ? "Try another name or change the stage filter." : "Add your first client to start building a shared business history."}</p></div> :
          clients.map((client) => <div key={client.id} className="grid grid-cols-[minmax(180px,1.5fr)_minmax(130px,1fr)_minmax(130px,1fr)_110px_120px] items-center gap-3 border-b border-slate-100 px-5 py-4 last:border-0 max-md:grid-cols-1">
            <div><div className="flex items-center gap-2 font-semibold">{client.display_name}<ExternalLink size={12} className="text-slate-300 opacity-0 transition group-hover:opacity-100"/></div><div className="mt-1 text-xs text-slate-400">{client.company_name || "Individual client"}</div></div>
            <div className="space-y-1 text-xs text-slate-500">{client.email && <div className="flex items-center gap-2"><Mail size={13}/>{client.email}</div>}{client.phone && <div className="flex items-center gap-2"><Phone size={13}/>{client.phone}</div>}{!client.email && !client.phone && "No contact details"}</div>
            <div><span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium capitalize text-indigo-600">{client.lifecycle_stage}</span></div>
            <div className="text-sm font-semibold">{client.deal_value == null ? "—" : new Intl.NumberFormat("en", {style:"currency",currency:client.currency_code,maximumFractionDigits:0}).format(client.deal_value)}</div>
            <div className="text-xs text-slate-400">{new Date(client.created_at).toLocaleDateString()}</div>
          </div>)}
        </section>
      </div>
    </main>
  );
}
