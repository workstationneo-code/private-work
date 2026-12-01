import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ArrowLeft, ExternalLink, FileText, Plus, Globe2, Code2 } from "lucide-react";
import { createProposalAction, updateProposalStatusAction, updateProposalDetailsAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function ProposalsPage({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string }> }) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{ data: proposals, error }, { data: clients }, { data: versions }, { data: workspace }] = await Promise.all([
    supabase.from("proposals").select("id,client_id,title,proposal_url,github_url,preview_url,final_url,status,currency,quoted_amount,expires_at,created_at").order("created_at", { ascending: false }).limit(200),
    supabase.from("clients").select("id,display_name").order("display_name"),
    supabase.from("proposal_versions").select("id,proposal_id,version_number,quoted_amount,currency,created_at").order("version_number", { ascending: false }).limit(500),
    supabase.from("workspace_settings").select("settings").eq("id", true).maybeSingle()
  ]);
  const regional = (workspace?.settings ?? {}) as { default_currency?: string };
  const defaultCurrency = regional.default_currency ?? "EGP";
  const clientNames = new Map((clients ?? []).map(c => [c.id, c.display_name]));
  const versionsByProposal = new Map<string, typeof versions>();
  for (const version of versions ?? []) { const list = versionsByProposal.get(version.proposal_id) ?? []; list.push(version); versionsByProposal.set(version.proposal_id, list); }
  const messages: Record<string,string> = { invalid:"Check the proposal title, URLs, currency and quote.", exists:"This client already has an active proposal. Update its status or use its version history instead of creating another.", database:"Could not check existing proposals. Please retry.", save:"Could not save the proposal. Verify database setup.", update:"Could not update proposal status.", locked:"This quote is locked because the proposal has been approved or won.", version:"The proposal details were saved but version history could not be updated. Contact support before editing it again." };
  const activeCount = (proposals ?? []).filter(p => !["rejected","expired","lost"].includes(p.status)).length;
  const approvedCount = (proposals ?? []).filter(p => ["approved","won"].includes(p.status)).length;
  return <main className="cf-module-page"><div className="cf-module-wrap">
    <Link href="/" className="cf-module-back"><ArrowLeft size={15}/> Overview</Link>
    <header className="cf-module-heading"><div><p className="cf-eyebrow">Sales <span>/</span> Client deliverables</p><h1>Proposals & websites</h1><p>Keep every proposal, repository, preview, quote and delivery status in one place.</p></div><div className="cf-module-summary"><span>Active records</span><strong>{activeCount}</strong><small>{approvedCount} approved or won</small></div></header>
    {params.saved === "1" && <p className="cf-module-notice success">Proposal details saved and a new version was recorded.</p>}
    {params.error && <p role="alert" className="cf-module-alert">{messages[params.error] || "Something went wrong. Please try again."}</p>}
    <section className="cf-module-panel cf-create-panel"><div className="cf-module-panel-title"><div className="cf-module-icon"><Plus size={17}/></div><div><h2>Add a proposal record</h2><p>Save the important links and agreed quote for a client.</p></div></div>
      <form action={createProposalAction} className="cf-proposal-form">
        <label className="wide">Proposal title<input name="title" required maxLength={180} placeholder="Website proposal — Spring 2027"/></label>
        <label>Client<select name="client_id" required defaultValue=""><option value="" disabled>Select client</option>{(clients ?? []).map(c => <option key={c.id} value={c.id}>{c.display_name}</option>)}</select></label>
        <label>Proposal URL<input name="proposal_url" type="url" placeholder="https://"/></label>
        <label>GitHub repository<input name="github_url" type="url" placeholder="https://github.com/…"/></label>
        <label>Live preview<input name="preview_url" type="url" placeholder="https://…"/></label>
        <label>Quoted amount<input name="quoted_amount" type="number" min="0" step="0.01" placeholder="Optional"/></label>
        <label>Currency<select name="currency" defaultValue={defaultCurrency}>{["EGP","USD","EUR","GBP","SAR","AED","SYP"].map(c => <option key={c}>{c}</option>)}</select></label>
        <button type="submit" className="cf-module-primary">Save proposal</button>
      </form>
      <p className="cf-module-footnote">One active proposal per client. Keep revisions in that proposal’s version history.</p>
    </section>
    <section className="cf-proposal-list">{error ? <div className="cf-module-empty">Proposal records could not be loaded. Check the workspace database connection.</div> : !(proposals ?? []).length ? <div className="cf-module-empty"><FileText size={27}/><h2>No proposals yet</h2><p>Create a record to start tracking a client website or proposal.</p></div> : (proposals ?? []).map(p => <article className="cf-proposal-card" key={p.id}>
      <div className="cf-proposal-main"><Link href={"/clients/"+p.client_id} className="cf-proposal-client">{clientNames.get(p.client_id) || "Client"}</Link><h2>{p.title}</h2><p className="cf-proposal-meta">{p.quoted_amount == null ? "No quote added" : new Intl.NumberFormat("en",{style:"currency",currency:p.currency || "EGP",maximumFractionDigits:0}).format(Number(p.quoted_amount))} <span>·</span> Added {new Date(p.created_at).toLocaleDateString()}</p><div className="cf-proposal-links">{p.proposal_url && <a href={p.proposal_url} target="_blank" rel="noreferrer"><FileText size={13}/> Proposal <ExternalLink size={11}/></a>}{p.github_url && <a href={p.github_url} target="_blank" rel="noreferrer"><Code2 size={13}/> Repository <ExternalLink size={11}/></a>}{p.preview_url && <a href={p.preview_url} target="_blank" rel="noreferrer"><Globe2 size={13}/> Preview <ExternalLink size={11}/></a>}{p.final_url && <a href={p.final_url} target="_blank" rel="noreferrer" className="final"><Globe2 size={13}/> Live website <ExternalLink size={11}/></a>}</div></div>
      <div className="cf-proposal-controls"><form action={updateProposalStatusAction.bind(null,p.id)} className="cf-proposal-status"><label htmlFor={"status-"+p.id}>Status</label><div><select id={"status-"+p.id} name="status" defaultValue={p.status}>{["draft","sent","viewed","approved","rejected","expired","won","lost"].map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}</select><button type="submit">Update</button></div></form>
      {["approved","won"].includes(p.status) ? <p className="cf-proposal-locked">Approved quote · locked</p> : <details className="cf-proposal-edit"><summary>Edit details & versions ({(versionsByProposal.get(p.id) ?? []).length})</summary>
        <form action={updateProposalDetailsAction.bind(null,p.id)} className="cf-proposal-edit-form">
          <label>Title<input name="title" required maxLength={180} defaultValue={p.title}/></label>
          <label>Proposal URL<input name="proposal_url" type="url" defaultValue={p.proposal_url ?? ""} placeholder="https://"/></label>
          <label>GitHub repository<input name="github_url" type="url" defaultValue={p.github_url ?? ""} placeholder="https://github.com/…"/></label>
          <label>Preview URL<input name="preview_url" type="url" defaultValue={p.preview_url ?? ""} placeholder="https://"/></label>
          <label>Final website URL<input name="final_url" type="url" defaultValue={p.final_url ?? ""} placeholder="https://"/></label>
          <label>Quoted amount<input name="quoted_amount" type="number" min="0" step="0.01" defaultValue={p.quoted_amount ?? ""}/></label>
          <label>Currency<select name="currency" defaultValue={p.currency}>{["EGP","USD","EUR","GBP","SAR","AED","SYP"].map(c => <option key={c}>{c}</option>)}</select></label>
          <label>Expiry date<input name="expires_at" type="date" defaultValue={p.expires_at ? String(p.expires_at).slice(0,10) : ""}/></label>
          <button className="cf-module-primary" type="submit">Save new version</button>
        </form>
        <div className="cf-proposal-version-list">{(versionsByProposal.get(p.id) ?? []).slice(0,5).map(v => <span key={v.id}>Version {v.version_number} · {new Date(v.created_at).toLocaleDateString()} · {v.quoted_amount == null ? "No quote" : new Intl.NumberFormat("en",{style:"currency",currency:v.currency || "EGP",maximumFractionDigits:0}).format(Number(v.quoted_amount))}</span>)}</div>
      </details>}</div>
    </article>)}</section>
  </div></main>;
}
