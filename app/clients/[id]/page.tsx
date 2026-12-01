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
  if (error || !client) notFound();

  return (
    <main className="min-h-screen bg-[#f6f7fb] px-5 py-8 text-[#202638] md:px-10">
      <div className="mx-auto max-w-5xl">
        <Link href="/clients" className="mb-7 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800"><ArrowLeft size={16}/> Back to clients</Link>
        <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4"><div className="grid h-12 w-12 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><Building2 size={22}/></div><div><div className="mb-1 text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">Client profile</div><h1 className="text-2xl font-bold tracking-tight">{client.display_name}</h1><p className="mt-1 text-sm text-slate-500">{client.company_name || "Individual client"}</p><div className="mt-2 flex items-center gap-2 text-[11px] text-slate-400"><CalendarDays size={13}/> Added {new Date(client.created_at).toLocaleDateString()}</div></div></div>
          <form action={archiveClientFormAction.bind(null, id)}><button className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-white px-3 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"><Archive size={14}/> Archive client</button></form>
        </div>
        <div className="grid gap-5">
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
