import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ArrowUpRight, MessageSquareText, Phone, Mail, CalendarDays, FileText, ArrowLeft } from "lucide-react";
import { CommunicationComposer } from "./communication-composer";

export const dynamic = "force-dynamic";

const channelMeta: Record<string, { label: string; icon: typeof MessageSquareText }> = {
  whatsapp: { label: "WhatsApp", icon: MessageSquareText },
  email: { label: "Email", icon: Mail },
  phone: { label: "Phone", icon: Phone },
  meeting: { label: "Meeting", icon: CalendarDays },
  other: { label: "Other", icon: FileText }
};

export default async function CommunicationPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: clients, error: clientsError }, { data: logs, error: logsError }, { data: allClients }] = await Promise.all([
    supabase.from("clients").select("id,display_name,phone").is("archived_at", null).order("display_name"),
    supabase.from("communication_logs").select("id,client_id,channel,direction,subject,message,sent_at,created_at").order("created_at", { ascending: false }).limit(100),
    supabase.from("clients").select("id,display_name")
  ]);
  const clientNames = new Map((allClients ?? []).map(client => [client.id, client.display_name]));
  const error = clientsError || logsError;

  return <main className="cf-module-page">
    <div className="cf-module-wrap">
      <Link href="/" className="cf-module-back"><ArrowLeft size={15}/> Overview</Link>
      <header className="cf-module-heading">
        <div><span className="cf-module-kicker">Relationships / Client touchpoints</span><h1>Communication</h1><p>Keep every conversation connected to the client record, with a clear shared history.</p></div>
        <div className="cf-module-heading-stat"><b>{(logs ?? []).length}</b><span>Recent interactions</span></div>
      </header>
      {params.saved === "1" && <p className="cf-module-notice success">Interaction saved to the shared client history.</p>}
      {params.error && <p className="cf-module-notice warning">The interaction could not be saved. Check the details and try again.</p>}
      {clientsError ? <section className="cf-module-panel"><h2>Client directory unavailable</h2><p>We could not load the clients needed for the communication composer.</p></section> : <CommunicationComposer clients={(clients ?? []) as {id:string;display_name:string;phone:string|null}[]}/>}
      <section className="cf-module-panel cf-communication-history">
        <div className="cf-module-panel-head"><div><span className="cf-module-kicker">Shared timeline</span><h2>Recent conversations</h2><p>Latest 100 interactions across your client relationships.</p></div><span className="cf-communication-icon"><FileText size={19}/></span></div>
        {error ? <p className="cf-module-empty">Communication history is unavailable right now.</p> : !(logs ?? []).length ? <div className="cf-module-empty"><MessageSquareText size={25}/><b>No conversations recorded yet</b><span>Your saved calls, emails, WhatsApp messages and meetings will appear here.</span></div> :
          <div className="cf-communication-list">{(logs ?? []).map(log => {
            const meta = channelMeta[log.channel] ?? channelMeta.other;
            const Icon = meta.icon;
            return <article key={log.id} className="cf-communication-item">
              <span className="cf-communication-item-icon"><Icon size={17}/></span>
              <div className="cf-communication-item-main">
                <div className="cf-communication-item-title"><b>{log.subject || meta.label + " conversation"}</b><span className={"cf-communication-direction " + log.direction}>{log.direction}</span></div>
                <p><Link href={"/clients/" + log.client_id}>{clientNames.get(log.client_id) || "Client record"} <ArrowUpRight size={12}/></Link><span>·</span>{meta.label}</p>
                <div className="cf-communication-message-preview">{log.message}</div>
              </div>
              <time>{new Date(log.sent_at || log.created_at).toLocaleString("en-EG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" })}</time>
            </article>;
          })}</div>}
      </section>
    </div>
  </main>;
}
