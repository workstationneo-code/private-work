import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createInvoiceAction, recordInvoicePaymentAction, updateInvoiceStatusAction } from "./actions";
import { ArrowLeft, Banknote, FileText, Plus, ReceiptText } from "lucide-react";

export const dynamic = "force-dynamic";

type Invoice = { id:string; client_id:string; invoice_number:string; currency_code:string; subtotal:number; tax_amount:number; total:number; status:string; issued_at:string|null; due_at:string|null; created_at:string };
const money=(amount:number,currency:string)=>new Intl.NumberFormat("en-EG",{style:"currency",currency,maximumFractionDigits:2}).format(amount);

export default async function FinancePage({searchParams}:{searchParams:Promise<{saved?:string;error?:string}>}) {
 const params=await searchParams;
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser(); if(!user) redirect("/login");
 const [{data:invoices,error},{data:clients},{data:payments},{data:workspace}]=await Promise.all([
  supabase.from("invoices").select("id,client_id,invoice_number,currency_code,subtotal,tax_amount,total,status,issued_at,due_at,created_at").order("created_at",{ascending:false}).limit(200),
  supabase.from("clients").select("id,display_name").order("display_name"),
  supabase.from("invoice_payments").select("id,invoice_id,amount,method,reference,paid_at").order("paid_at",{ascending:false}).limit(1000),
  supabase.from("workspace_settings").select("settings").eq("id",true).maybeSingle()
 ]);
 const workspaceSettings=(workspace?.settings??{}) as {modules?:Record<string,boolean>};
 if(!workspaceSettings.modules?.finance) redirect("/settings?module=finance-disabled");
 const clientNames=new Map((clients??[]).map(c=>[c.id,c.display_name]));
 const paidByInvoice=new Map<string,number>();
 for(const payment of payments??[]) paidByInvoice.set(payment.invoice_id,(paidByInvoice.get(payment.invoice_id)??0)+Number(payment.amount));
 const list=(invoices??[]) as Invoice[];
 const openInvoices=list.filter(i=>!["paid","void"].includes(i.status)).length;
 const paidCount=list.filter(i=>i.status==="paid").length;
 const todayCairo=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 const todayCairo=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 return <main className="cf-module-page"><div className="cf-module-wrap">
  <Link href="/" className="cf-module-back"><ArrowLeft size={15}/> Overview</Link>
  <header className="cf-module-heading"><div><span className="cf-module-kicker">Workspace / Internal records</span><h1>Finance & invoices</h1><p>Track quotes converted to invoices and manually record payments. No payment is collected here.</p></div><div className="cf-module-summary"><span>Open invoices</span><strong>{openInvoices}</strong><small>{paidCount} paid invoices</small></div></header>
  {params.saved&&<p className="cf-module-notice success">{params.saved==="payment"?"Payment recorded and invoice balance updated.":"Invoice created in draft status."}</p>}
  {params.error&&<p className="cf-module-notice warning">{params.error==="overpayment"?"That payment is higher than the remaining balance.": "The invoice or payment could not be saved. Check the details and try again."}</p>}
  <section className="cf-module-panel cf-package-create"><div className="cf-module-panel-head"><div><span className="cf-module-kicker">Create a record</span><h2><Plus size={17}/> New invoice</h2><p>Invoices start as drafts. Update them after you have issued them to the client.</p></div><span className="cf-communication-icon"><ReceiptText size={19}/></span></div>
   <form action={createInvoiceAction} className="cf-package-form">
    <label>Invoice number<input name="invoice_number" required maxLength={80} placeholder="VEL-2026-001"/></label>
    <label>Client<select name="client_id" required defaultValue=""><option value="" disabled>Select client</option>{(clients??[]).map(c=><option key={c.id} value={c.id}>{c.display_name}</option>)}</select></label>
    <label>Currency<select name="currency_code" defaultValue="EGP">{["EGP","USD","EUR","SAR","AED"].map(c=><option key={c}>{c}</option>)}</select></label>
    <label>Subtotal<input name="subtotal" type="number" min="0" step="0.01" required defaultValue="0"/></label>
    <label>Tax / extra charges<input name="tax_amount" type="number" min="0" step="0.01" defaultValue="0"/></label>
    <label>Issue date<input name="issued_at" type="date"/></label>
    <label>Due date<input name="due_at" type="date"/></label>
    <button className="cf-module-primary" type="submit">Create draft invoice</button>
   </form>
  </section>
  {error?<div className="cf-module-empty"><FileText size={24}/><b>Finance records unavailable</b><span>Check the database connection and try again.</span></div>:!list.length?<div className="cf-module-empty"><Banknote size={24}/><b>No invoices yet</b><span>Create a draft invoice when a client accepts an offer.</span></div>:
   <section className="cf-invoice-list">{list.map(invoice=>{
    const paid=paidByInvoice.get(invoice.id)??0; const balance=Math.max(0,Number(invoice.total)-paid);
    const isOverdue=Boolean(invoice.due_at && invoice.due_at < todayCairo && balance > 0 && ["sent","partially_paid"].includes(invoice.status));
    const statusLabel=isOverdue?"overdue":invoice.status;
    const history=(payments??[]).filter(p=>p.invoice_id===invoice.id);
    return <article key={invoice.id} className="cf-invoice-card">
     <div className="cf-invoice-head"><div><span className="cf-module-kicker">{invoice.invoice_number}</span><h2>{clientNames.get(invoice.client_id)||"Client"}</h2><p>Issued {invoice.issued_at||"Not issued"}{invoice.due_at?" · Due "+invoice.due_at:""}</p></div><span className={"cf-invoice-status "+statusLabel}>{statusLabel.replace("_"," ")}</span></div>
     {invoice.status==="draft"&&<form action={updateInvoiceStatusAction.bind(null,invoice.id)} className="cf-invoice-issue"><input type="hidden" name="status" value="sent"/><button className="cf-button cf-button-secondary">Mark as sent</button></form>}
     <div className="cf-invoice-totals"><div><span>Total</span><b>{money(Number(invoice.total),invoice.currency_code)}</b></div><div><span>Paid</span><b>{money(paid,invoice.currency_code)}</b></div><div><span>Balance</span><b>{money(balance,invoice.currency_code)}</b></div></div>
     {invoice.status!=="paid"&&invoice.status!=="void"&&balance>0&&<details className="cf-invoice-payment"><summary>Record a payment</summary><form action={recordInvoicePaymentAction.bind(null,invoice.id)} className="cf-invoice-payment-form">
      <label>Amount<input name="amount" type="number" min="0.01" max={balance} step="0.01" required placeholder={balance.toFixed(2)}/></label>
      <label>Method<select name="method" defaultValue="bank_transfer"><option value="bank_transfer">Bank transfer</option><option value="cash">Cash</option><option value="card">Card (record only)</option><option value="other">Other</option></select></label>
      <label>Reference<input name="reference" maxLength={180} placeholder="Receipt / transaction reference"/></label>
      <button className="cf-module-primary">Save payment</button>
     </form></details>}
     {history.length>0&&<div className="cf-invoice-history"><b>Payment history</b>{history.map(p=><span key={p.id}>{money(Number(p.amount),invoice.currency_code)} · {p.method||"Payment"} · {new Date(p.paid_at).toLocaleDateString("en-EG",{timeZone:"Africa/Cairo"})}{p.reference?" · "+p.reference:""}</span>)}</div>}
    </article>;
   })}</section>}
  </div></main>;
}
