import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createPackageAction, updatePackageAction } from "./actions";
import { ArrowLeft, BadgePercent, Package, Plus } from "lucide-react";

export const dynamic = "force-dynamic";

type ServicePackage = {
  id: string; name: string; category: string; description: string | null;
  currency_code: string; price: number; cost_price: number | null;
  is_active: boolean; created_at: string;
};

const money = (value: number, currency: string) => new Intl.NumberFormat("en-EG", {
  style: "currency", currency, maximumFractionDigits: 0
}).format(value);

export default async function PackagesPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{ data, error }, { data: workspace }] = await Promise.all([
    supabase.from("service_packages")
      .select("id,name,category,description,currency_code,price,cost_price,is_active,created_at")
      .order("sort_order", { ascending: true }).order("created_at", { ascending: false }),
    supabase.from("workspace_settings").select("settings").eq("id", true).maybeSingle()
  ]);
  const regional = (workspace?.settings ?? {}) as { default_currency?: string };
  const defaultCurrency = regional.default_currency ?? "EGP";
  const packages = (data ?? []) as ServicePackage[];
  const activeCount = packages.filter(item => item.is_active).length;

  return <main className="cf-module-page"><div className="cf-module-wrap">
    <Link href="/" className="cf-module-back"><ArrowLeft size={15}/> Overview</Link>
    <header className="cf-module-heading"><div><span className="cf-module-kicker">Sales / Pricing library</span><h1>Service packages</h1><p>Keep website, marketing, care and custom offer pricing consistent across the team.</p></div>
      <div className="cf-module-summary"><span>Active packages</span><strong>{activeCount}</strong><small>{packages.length} total records</small></div>
    </header>
    {params.saved === "1" && <p className="cf-module-notice success">Package saved. Both partners can now use the updated pricing.</p>}
    {params.error && <p className="cf-module-notice warning">{params.error === "invalid" ? "Check the package name, category and amounts." : "The package could not be saved. Please try again."}</p>}
    <section className="cf-module-panel cf-package-create">
      <div className="cf-module-panel-head"><div><span className="cf-module-kicker">Add to your price book</span><h2><Plus size={17}/> New service package</h2><p>Set a selling price and optional internal cost to estimate gross profit.</p></div><span className="cf-communication-icon"><Package size={19}/></span></div>
      <form action={createPackageAction} className="cf-package-form">
        <label>Package name<input name="name" required maxLength={140} placeholder="Professional website"/></label>
        <label>Category<select name="category" defaultValue="website"><option value="website">Website</option><option value="marketing">Marketing</option><option value="care">Care & maintenance</option><option value="custom">Custom offer</option></select></label>
        <label>Selling price<input name="price" type="number" min="0" step="0.01" required defaultValue="0"/></label>
        <label>Internal cost<input name="cost_price" type="number" min="0" step="0.01" placeholder="Optional"/></label>
        <label>Currency<select name="currency_code" defaultValue={defaultCurrency}>{["EGP","USD","EUR","GBP","SAR","AED","SYP"].map(code => <option key={code}>{code}</option>)}</select></label>
        <label className="cf-package-description">Description<input name="description" maxLength={2000} placeholder="What's included in this package?"/></label>
        <button className="cf-module-primary" type="submit">Add package</button>
      </form>
    </section>
    {error ? <div className="cf-module-empty">Pricing records are unavailable. Check the database connection.</div> : !packages.length ? <div className="cf-module-empty"><Package size={25}/><b>No service packages yet</b><span>Add your first package to build a shared pricing library.</span></div> :
      <section className="cf-package-grid">{packages.map(item => {
        const profit = item.cost_price === null ? null : Number(item.price) - Number(item.cost_price);
        const margin = profit === null || Number(item.price) <= 0 ? null : profit / Number(item.price) * 100;
        return <article key={item.id} className={"cf-package-card" + (!item.is_active ? " inactive" : "")}>
          <div className="cf-package-card-top"><span className={"cf-package-category " + item.category}>{item.category}</span><span className={item.is_active ? "cf-package-active" : "cf-package-inactive"}>{item.is_active ? "Active" : "Archived"}</span></div>
          <h2>{item.name}</h2><p className="cf-package-description-text">{item.description || "No description added yet."}</p>
          <div className="cf-package-price">{money(Number(item.price), item.currency_code)}<small> Selling price</small></div>
          <div className="cf-package-margin">{profit === null ? <span>Add an internal cost to calculate margin.</span> : <><span><BadgePercent size={13}/> {money(profit, item.currency_code)} gross profit</span><b className={profit < 0 ? "negative" : ""}>{margin?.toFixed(1)}% margin</b></>}</div>
          <details className="cf-package-edit"><summary>Edit package</summary>
            <form action={updatePackageAction.bind(null, item.id)} className="cf-package-form">
              <label>Package name<input name="name" required maxLength={140} defaultValue={item.name}/></label>
              <label>Category<select name="category" defaultValue={item.category}><option value="website">Website</option><option value="marketing">Marketing</option><option value="care">Care & maintenance</option><option value="custom">Custom offer</option></select></label>
              <label>Selling price<input name="price" type="number" min="0" step="0.01" required defaultValue={item.price}/></label>
              <label>Internal cost<input name="cost_price" type="number" min="0" step="0.01" defaultValue={item.cost_price ?? ""}/></label>
              <label>Currency<select name="currency_code" defaultValue={item.currency_code}>{["EGP","USD","EUR","GBP","SAR","AED","SYP"].map(code => <option key={code}>{code}</option>)}</select></label>
              <label className="cf-package-description">Description<input name="description" maxLength={2000} defaultValue={item.description ?? ""}/></label>
              <label className="cf-package-toggle"><input type="checkbox" name="is_active" defaultChecked={item.is_active}/> Available for new quotes</label>
              <button className="cf-module-primary" type="submit">Save changes</button>
            </form>
          </details>
        </article>;
      })}</section>}
  </div></main>;
}
