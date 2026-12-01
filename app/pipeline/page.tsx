import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ArrowLeft, Plus, TrendingUp, BriefcaseBusiness } from "lucide-react";
import { createDealAction, updateDealStageAction } from "./actions";

export const dynamic = "force-dynamic";

const stages = ["new", "qualified", "proposal", "negotiation", "won", "lost"];
const money = (value: number, currency = "EGP") => new Intl.NumberFormat("en-EG", { style: "currency", currency, maximumFractionDigits: 0 }).format(value);

export default async function PipelinePage({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string }> }) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{ data: deals, error }, { data: clients }, { data: workspace }] = await Promise.all([
    supabase.from("sales_deals").select("id,client_id,title,stage,amount,currency_code,probability,expected_close_date,created_at").order("created_at", { ascending: false }).limit(200),
    supabase.from("clients").select("id,display_name").is("archived_at", null).order("display_name"),
    supabase.from("workspace_settings").select("settings").eq("id", true).maybeSingle()
  ]);
  const regional = (workspace?.settings ?? {}) as { default_currency?: string };
  const defaultCurrency = regional.default_currency ?? "EGP";
  const clientNames = new Map((clients ?? []).map(c => [c.id, c.display_name]));
  const active = (deals ?? []).filter(d => !["won", "lost"].includes(d.stage));
  const total = active.filter(d => d.currency_code === "EGP").reduce((sum, d) => sum + Number(d.amount || 0), 0);
  const weighted = active.filter(d => d.currency_code === "EGP").reduce((sum, d) => sum + Number(d.amount || 0) * Number(d.probability || 0) / 100, 0);
  const counts = stages.map(stage => ({ stage, items: (deals ?? []).filter(d => d.stage === stage) }));
  return <main className="cf-module-page"><div className="cf-module-wrap">
    <Link href="/" className="cf-module-back"><ArrowLeft size={15}/> Overview</Link>
    <header className="cf-module-heading"><div><p className="cf-eyebrow">Sales <span>/</span> Opportunities</p><h1>Sales pipeline</h1><p>See what is moving, what needs attention, and what may close next.</p></div><div className="cf-module-summary"><span>Open EGP value</span><strong>{money(total)}</strong><small>Weighted forecast · {money(weighted)}</small></div></header>
    {params.saved === "1" && <p className="cf-module-notice success">Opportunity added to the shared sales pipeline.</p>}
    {params.error && <p role="alert" className="cf-module-alert">Could not save or update this opportunity. Check the details and try again.</p>}
    <section className="cf-pipeline-stats"><div><span>Open opportunities</span><strong>{active.length}</strong></div><div><span>Won deals</span><strong>{(deals ?? []).filter(d => d.stage === "won").length}</strong></div><div><span>Lost deals</span><strong>{(deals ?? []).filter(d => d.stage === "lost").length}</strong></div><div><span>Weighted forecast</span><strong>{money(weighted)}</strong></div></section>
    <section className="cf-module-panel cf-create-panel"><div className="cf-module-panel-title"><div className="cf-module-icon"><Plus size={17}/></div><div><h2>Add an opportunity</h2><p>Connect a potential sale to an existing client.</p></div></div>
      <form action={createDealAction} className="cf-pipeline-form">
        <label>Deal title<input name="title" required maxLength={160} placeholder="Website redesign"/></label>
        <label>Client<select name="client_id" required defaultValue=""><option value="" disabled>Select client</option>{(clients ?? []).map(c => <option key={c.id} value={c.id}>{c.display_name}</option>)}</select></label>
        <label>Deal value<input name="amount" type="number" min="0" step="0.01" defaultValue="0"/></label>
        <label>Currency<select name="currency_code" defaultValue={defaultCurrency}>{["EGP","USD","EUR","GBP","SAR","AED","SYP"].map(c => <option key={c}>{c}</option>)}</select></label>
        <label>Expected close<input name="expected_close_date" type="date"/></label>
        <label>Stage<select name="stage" defaultValue="new">{stages.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}</select></label>
        <label>Probability %<input name="probability" type="number" min="0" max="100" defaultValue="10"/></label>
        <button type="submit" className="cf-module-primary">Save opportunity</button>
      </form>
    </section>
    <section className="cf-pipeline-board">{error ? <div className="cf-module-empty">The sales pipeline could not be loaded. Check the workspace database connection.</div> : counts.map(({stage,items}) => <div className="cf-pipeline-column" key={stage}><header><span>{stage}</span><b>{items.length}</b></header>{items.length ? items.map(d => <article className="cf-deal-card" key={d.id}><h3>{d.title}</h3><p>{clientNames.get(d.client_id) || "Client"}</p><div><strong>{money(Number(d.amount || 0), d.currency_code || "EGP")}</strong><span>{d.probability}% likely</span></div>{d.expected_close_date && <small>Expected {new Date(d.expected_close_date).toLocaleDateString()}</small>}<form action={updateDealStageAction.bind(null,d.id)} className="cf-deal-stage-form"><label htmlFor={"deal-stage-"+d.id}>Move to</label><select id={"deal-stage-"+d.id} name="stage" defaultValue={d.stage}>{stages.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}</select><button type="submit">Save</button></form></article>) : <div className="cf-pipeline-empty">No deals here yet</div>}</div>)}</section>
    <p className="cf-module-footnote"><BriefcaseBusiness size={13}/> Opportunities are shared with both workspace partners.</p>
  </div></main>;
}
