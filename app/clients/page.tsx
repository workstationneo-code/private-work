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

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ q?: string; stage?: string }> }) {
  const filters = await searchParams;
  const query = (filters.q ?? "").trim().slice(0, 100);
  const stage = ["lead", "prospect", "client", "inactive"].includes(filters.stage ?? "") ? filters.stage! : "";
  const supabase = await createSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  let queryBuilder = supabase
    .from("clients")
    .select("id,display_name,company_name,email,phone,lifecycle_stage,deal_value,currency_code,created_at")
    .is("archived_at", null)
    .order("created_at", { ascending: false });
  if (query) queryBuilder = queryBuilder.ilike("display_name", `%${query}%`);
  if (stage) queryBuilder = queryBuilder.eq("lifecycle_stage", stage);
  const { data, error } = await queryBuilder;
  const clients = (data ?? []) as Client[];

  return (
    <main className="cf-client-page">
      <div className="cf-client-wrap">
        <Link href="/" className="cf-client-back"><ArrowLeft size={15}/> Back to overview</Link>
        <div className="cf-directory-heading">
          <div><p className="cf-eyebrow">WORKSPACE / RELATIONSHIPS</p><h1>Clients</h1><p>Your shared client directory for Omar and Beshoy.</p></div>
          <div className="cf-directory-count"><Users size={16}/>{clients.length} matching records</div>
        </div>
        <div className="cf-directory-tools">
          <form action="/clients" className="cf-directory-filters">
            <label className="cf-directory-search"><Search size={16}/><input name="q" defaultValue={query} placeholder="Search client names…" className="cf-directory-input"/></label>
            <label className="cf-directory-select"><Filter size={15}/><select name="stage" defaultValue={stage} className="cf-directory-select-input"><option value="">All stages</option><option value="lead">Lead</option><option value="prospect">Prospect</option><option value="client">Client</option><option value="inactive">Inactive</option></select></label>
            <button className="cf-directory-apply">Apply</button>
            {(query || stage) && <Link href="/clients" className="cf-directory-clear">Clear</Link>}
          </form>
          <ClientCreateForm />
        </div>
        <section className="cf-directory-table">
          <div className="cf-directory-columns"><span>Client</span><span>Contact</span><span>Stage</span><span>Deal value</span><span>Added</span></div>
          {error ? <div className="cf-directory-error">Could not load clients. Check that the Clientflow database migration has been applied and your account is a workspace member.</div> :
          clients.length === 0 ? <div className="cf-directory-empty"><div className="cf-directory-empty-icon"><Building2 size={22}/></div><h2>{query || stage ? "No matching clients" : "Your client directory is ready"}</h2><p>{query || stage ? "Try another name or change the stage filter." : "Add your first client to start building a shared business history."}</p></div> :
          clients.map((client) => <Link href={`/clients/${client.id}`} key={client.id} className="cf-directory-row">
            <div className="cf-directory-name"><b>{client.display_name}<ExternalLink size={12}/></b><small>{client.company_name || "Individual client"}</small></div>
            <div className="cf-directory-contact">{client.email && <div className="flex items-center gap-2"><Mail size={13}/>{client.email}</div>}{client.phone && <div className="flex items-center gap-2"><Phone size={13}/>{client.phone}</div>}{!client.email && !client.phone && "No contact details"}</div>
            <div><span className="cf-directory-stage">{client.lifecycle_stage}</span></div>
            <div className="cf-directory-value">{client.deal_value == null ? "—" : new Intl.NumberFormat("en", {style:"currency",currency:client.currency_code,maximumFractionDigits:0}).format(client.deal_value)}</div>
            <div className="cf-directory-date">{new Date(client.created_at).toLocaleDateString()}</div>
          </Link>)}
        </section>
      </div>
    </main>
  );
}
