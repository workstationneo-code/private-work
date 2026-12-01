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
    <main className="min-h-screen bg-[#f6f7fb] px-5 py-8 text-[#202638] md:px-10">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="mb-7 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800"><ArrowLeft size={16}/> Back to overview</Link>
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div><div className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-slate-400">Workspace / Incoming leads</div><h1 className="text-3xl font-bold tracking-tight">Enquiry inbox</h1><p className="mt-2 text-sm text-slate-500">Review enquiries from connected websites before adding them to your client directory.</p></div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500"><Inbox className="mr-2 inline" size={16}/>{enquiries.length} enquiries shown</div>
        </div>
        {errorMessage && <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><AlertTriangle size={17} className="mt-0.5 shrink-0"/>{errorMessage}</div>}
        <div className="mb-5 flex flex-wrap gap-2">
          <FilterLink href="/enquiries" active={!status}>All</FilterLink>
          {allowed.map(s=><FilterLink key={s} href={"/enquiries?status="+s} active={status===s}>{s.replaceAll("_"," ")}</FilterLink>)}
        </div>
        <section className="space-y-3">
          {error ? <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center text-sm text-rose-600">Could not load enquiries. Apply the Clientflow database migration and confirm workspace access.</div> :
          enquiries.length===0 ? <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center"><div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-500"><MessageCircle size={22}/></div><h2 className="font-semibold">No enquiries in this view</h2><p className="mt-2 text-sm text-slate-500">Connected website enquiries will appear here for review.</p></div> :
          enquiries.map(e=>{
            const email=String(e.email ?? "").toLowerCase();
            const phone=String(e.phone ?? "").replace(/[^+\d]/g,"");
            const duplicate=(!!email && knownEmails.has(email)) || (!!phone && knownPhones.has(phone));
            return <article key={e.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">{e.contact_name || e.company_name || "Unnamed enquiry"}</h2><span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-semibold capitalize text-indigo-600">{e.status}</span>{duplicate && e.status!=="converted" && <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-700">Possible duplicate</span>}</div><p className="mt-1 text-xs text-slate-500">{e.company_name || "No company provided"} · Source: {e.source_name}</p></div>
              <time className="text-xs text-slate-400">{new Date(e.received_at).toLocaleString()}</time>
            </div>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">{e.email&&<span className="inline-flex items-center gap-1.5"><Mail size={13}/>{e.email}</span>}{e.phone&&<span className="inline-flex items-center gap-1.5"><Phone size={13}/>{e.phone}</span>}</div>
            {e.message&&<p className="mt-4 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">{e.message}</p>}
            {e.source_payload && Object.keys(e.source_payload).length>0 && <details className="mt-3 text-xs text-slate-500"><summary className="cursor-pointer font-semibold">View original submission data</summary><pre className="mt-2 max-h-48 overflow-auto rounded-lg bg-slate-50 p-3">{JSON.stringify(e.source_payload,null,2)}</pre></details>}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              {e.converted_client_id ? <Link href={"/clients/"+e.converted_client_id} className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-600">Open converted client <ExternalLink size={13}/></Link> : <form action={updateEnquiryStatusFormAction.bind(null,e.id)} className="flex flex-wrap items-center gap-2"><label className="text-xs text-slate-500">Status</label><select name="status" defaultValue={e.status} className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs"><option value="new">New</option><option value="reviewing">Reviewing</option><option value="qualified">Qualified</option><option value="invalid">Invalid</option><option value="archived">Archived</option></select><button className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Update</button></form>}
              {!e.converted_client_id && !["invalid","archived"].includes(e.status) && <form action={convertEnquiryFormAction.bind(null,e.id)}><button className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white"><Building2 size={14}/> Convert to client</button></form>}
            </div>
          </article>})}
        </section>
      </div>
    </main>
  );
}

function FilterLink({href,active,children}:{href:string;active:boolean;children:React.ReactNode}) {
  return <Link href={href} className={active?"rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold capitalize text-white":"rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold capitalize text-slate-500 hover:bg-slate-50"}>{children}</Link>;
}
