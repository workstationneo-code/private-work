import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient as createSupabaseClient } from "@/lib/supabase/server";
import { MessageCircle, ArrowLeft, Building2, Mail, Phone, ExternalLink, Inbox, AlertTriangle } from "lucide-react";
import { convertEnquiryFormAction, updateEnquiryStatusFormAction } from "./actions";

export const dynamic = "force-dynamic";

type Enquiry = {
  id:string; source_name:string; contact_name:string|null; email:string|null; phone:string|null;
  company_name:string|null; message:string|null; source_payload:Record<string, unknown>; status:string; received_at:string; converted_client_id:string|null;
};

export default async function EnquiriesPage({searchParams}:{searchParams:Promise<{status?:string; error?:string}>}) {
  const filters=await searchParams;
  const allowed=["new","reviewing","qualified","converted","invalid","archived"];
  const status=allowed.includes(filters.status ?? "") ? filters.status! : "";
  const errorMessages: Record<string,string> = { duplicate:"A matching client already exists. Review the Clients directory before converting this enquiry.", "duplicate_check":"We could not check for duplicate clients. Please retry.", "name_required":"Add a contact or company name before converting this enquiry.", "convert":"Conversion did not complete. Refresh the inbox and check whether the enquiry was already converted." };
  const errorMessage = filters.error ? errorMessages[filters.error] : null;
  const supabase=await createSupabaseClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user) redirect("/login");
  let builder=supabase.from("enquiries").select("id,source_name,contact_name,email,phone,company_name,message,source_payload,status,received_at,converted_client_id").order("received_at",{ascending:false}).limit(200);
  if(status) builder=builder.eq("status",status);
  const [{data,error},{data:clientContacts}]=await Promise.all([
    builder,
    supabase.from("clients").select("email,phone").is("archived_at",null)
  ]);
  const enquiries=(data ?? []) as Enquiry[];
  const knownEmails=new Set((clientContacts ?? []).map(c=>String(c.email ?? "").toLowerCase()).filter(Boolean));
  const knownPhones=new Set((clientContacts ?? []).map(c=>String(c.phone ?? "").replace(/[^+\d]/g,"")).filter(Boolean));
  const counts=Object.fromEntries(allowed.map(s=>[s,enquiries.filter(e=>e.status===s).length]));
  return (
    <main className="cf-client-page cf-enquiries-page">
      <div className="cf-client-wrap">
        <Link href="/" className="cf-client-back"><ArrowLeft size={15}/> Back to overview</Link>
        <div className="cf-directory-heading">
          <div><p className="cf-eyebrow">WORKSPACE / INCOMING LEADS</p><h1>Enquiry inbox</h1><p>Review enquiries from connected websites before adding them to your client directory.</p></div>
          <div className="cf-directory-count"><Inbox size={16}/>{enquiries.length} enquiries shown</div>
        </div>
        {errorMessage && <div role="alert" className="cf-enquiry-alert"><AlertTriangle size={17} className="mt-0.5 shrink-0"/>{errorMessage}</div>}
        <div className="cf-enquiry-filters">
          <FilterLink href="/enquiries" active={!status}>All</FilterLink>
          {allowed.map(s=><FilterLink key={s} href={"/enquiries?status="+s} active={status===s}>{s.replaceAll("_"," ")}</FilterLink>)}
        </div>
        <section className="cf-enquiry-list">
          {error ? <div className="cf-directory-error">Could not load enquiries. Apply the Clientflow database migration and confirm workspace access.</div> :
          enquiries.length===0 ? <div className="cf-directory-empty cf-enquiry-empty"><div className="cf-directory-empty-icon"><MessageCircle size={22}/></div><h2 className="font-semibold">No enquiries in this view</h2><p className="mt-2 text-sm text-slate-500">Connected website enquiries will appear here for review.</p></div> :
          enquiries.map(e=>{
            const email=String(e.email ?? "").toLowerCase();
            const phone=String(e.phone ?? "").replace(/[^+\d]/g,"");
            const duplicate=(!!email && knownEmails.has(email)) || (!!phone && knownPhones.has(phone));
            return <article key={e.id} className="cf-enquiry-card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">{e.contact_name || e.company_name || "Unnamed enquiry"}</h2><span className="cf-enquiry-status">{e.status}</span>{duplicate && e.status!=="converted" && <span className="cf-enquiry-duplicate">Possible duplicate</span>}</div><p className="cf-enquiry-meta">{e.company_name || "No company provided"} · Source: {e.source_name}</p></div>
              <time className="cf-enquiry-time">{new Date(e.received_at).toLocaleString()}</time>
            </div>
            <div className="cf-enquiry-contact">{e.email&&<span className="inline-flex items-center gap-1.5"><Mail size={13}/>{e.email}</span>}{e.phone&&<span className="inline-flex items-center gap-1.5"><Phone size={13}/>{e.phone}</span>}</div>
            {e.message&&<p className="cf-enquiry-message">{e.message}</p>}
            {e.source_payload && Object.keys(e.source_payload).length>0 && <details className="mt-3 text-xs text-slate-500"><summary className="cursor-pointer font-semibold">View original submission data</summary><pre className="mt-2 max-h-48 overflow-auto rounded-lg bg-slate-50 p-3">{JSON.stringify(e.source_payload,null,2)}</pre></details>}
            <div className="cf-enquiry-footer">
              {e.converted_client_id ? <Link href={"/clients/"+e.converted_client_id} className="cf-enquiry-open-client">Open converted client <ExternalLink size={13}/></Link> : <form action={updateEnquiryStatusFormAction.bind(null,e.id)} className="flex flex-wrap items-center gap-2"><label className="text-xs text-slate-500">Status</label><select name="status" defaultValue={e.status} className="cf-enquiry-status-select"><option value="new">New</option><option value="reviewing">Reviewing</option><option value="qualified">Qualified</option><option value="invalid">Invalid</option><option value="archived">Archived</option></select><button className="cf-enquiry-update">Update</button></form>}
              {!e.converted_client_id && !["invalid","archived"].includes(e.status) && <form action={convertEnquiryFormAction.bind(null,e.id)}><button className="cf-enquiry-convert"><Building2 size={14}/> Convert to client</button></form>}
            </div>
          </article>})}
        </section>
      </div>
    </main>
  );
}

function FilterLink({href,active,children}:{href:string;active:boolean;children:React.ReactNode}) {
  return <Link href={href} className={active?"cf-enquiry-filter active":"cf-enquiry-filter"}>{children}</Link>;
}
