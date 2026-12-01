import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient as createSupabaseClient } from "@/lib/supabase/server";
import { ArrowLeft, Archive, Building2, CalendarDays } from "lucide-react";
import { ClientActivity, ClientCommunications, ClientContacts, ClientDetailForm, ClientNotes } from "./client-detail-form";
import { archiveClientFormAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function ClientProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: client, error }, { data: notes }, { data: contacts }, { data: activity }, { data: communications }] = await Promise.all([
    supabase.from("clients").select("id,display_name,company_name,email,phone,website_url,lifecycle_stage,deal_value,currency_code,created_at,updated_at").eq("id", id).is("archived_at", null).maybeSingle(),
    supabase.from("client_notes").select("id,body,created_at").eq("client_id", id).order("created_at", { ascending: false }),
    supabase.from("client_contacts").select("id,full_name,job_title,email,phone,whatsapp_phone").eq("client_id", id).order("created_at", { ascending: true }),
    supabase.from("activity_logs").select("id,actor_id,action,details,created_at").eq("entity_type", "client").eq("entity_id", id).order("created_at", { ascending: false }).limit(30),
    supabase.from("communication_logs").select("id,channel,direction,subject,message,sent_at,created_at").eq("client_id", id).order("created_at", { ascending: false }).limit(50)
  ]);
  if (error) {
    return (
      <main className="cf-client-page">
        <div className="cf-client-wrap">
          <Link href="/clients" className="cf-client-back"><ArrowLeft size={15}/> Back to clients</Link>
          <section className="cf-client-error">
            <div className="cf-client-error-icon"><Building2 size={22}/></div>
            <p className="cf-eyebrow">CLIENT PROFILE</p>
            <h1>We couldn’t load this client.</h1>
            <p>Your account may not have access to this record, or the workspace connection may need attention. Your client data has not been changed.</p>
            <Link href="/clients" className="cf-client-primary">Return to client directory</Link>
          </section>
        </div>
      </main>
    );
  }
  if (!client) notFound();

  return (
    <main className="cf-client-page">
      <div className="cf-client-wrap">
        <Link href="/clients" className="cf-client-back"><ArrowLeft size={15}/> Back to clients</Link>
        <div className="cf-client-header">
          <div className="cf-client-identity"><div className="cf-client-mark"><Building2 size={21}/></div><div><p className="cf-eyebrow">CLIENT PROFILE</p><h1>{client.display_name}</h1><p className="cf-client-company">{client.company_name || "Individual client"}</p><div className="cf-client-date"><CalendarDays size={13}/> Added {new Date(client.created_at).toLocaleDateString()}</div></div></div>
          <form action={archiveClientFormAction.bind(null, id)}><button className="cf-client-archive"><Archive size={14}/> Archive client</button></form>
        </div>
        <div className="cf-client-sections">
          <ClientDetailForm client={client}/>
          <ClientContacts clientId={id} contacts={contacts ?? []}/>
          <ClientNotes clientId={id} notes={notes ?? []}/>
          <ClientCommunications clientId={id} clientPhone={client.phone} entries={communications ?? []}/>
          <ClientActivity activity={activity ?? []}/>
        </div>
      </div>
    </main>
  );
}
