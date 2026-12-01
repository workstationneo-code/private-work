"use client";

import { useState, useTransition } from "react";
import { addClientContactAction, addClientNoteAction, addCommunicationLogAction, deleteClientContactAction, updateClientAction } from "./actions";

type Client = {
  id: string; display_name: string; company_name: string | null; email: string | null;
  phone: string | null; website_url: string | null; lifecycle_stage: string;
  deal_value: number | null; currency_code: string;
};

export function ClientDetailForm({ client }: { client: Client }) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function save(formData: FormData) {
    setError("");
    startTransition(async () => {
      const result = await updateClientAction(client.id, formData);
      if (result?.error) setError(result.error);
      else setEditing(false);
    });
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div><h2 className="text-base font-bold">Client information</h2><p className="mt-1 text-xs text-slate-500">Shared details visible to both partners.</p></div>
        <button onClick={() => {setEditing(!editing);setError("");}} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">{editing ? "Cancel" : "Edit details"}</button>
      </div>
      {error && <p className="mb-4 rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}
      {editing ? (
        <form action={save} className="grid gap-4 md:grid-cols-2">
          <Field label="Client / business name" name="display_name" defaultValue={client.display_name} required />
          <Field label="Company" name="company_name" defaultValue={client.company_name ?? ""} />
          <Field label="Email" name="email" type="email" defaultValue={client.email ?? ""} />
          <Field label="Phone" name="phone" defaultValue={client.phone ?? ""} />
          <Field label="Website URL" name="website_url" defaultValue={client.website_url ?? ""} />
          <label className="flex flex-col gap-2 text-xs font-semibold text-slate-600">Stage<select name="lifecycle_stage" defaultValue={client.lifecycle_stage} className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal"><option value="lead">Lead</option><option value="prospect">Prospect</option><option value="client">Client</option><option value="inactive">Inactive</option></select></label>
          <Field label="Deal value (EGP)" name="deal_value" type="number" defaultValue={client.deal_value == null ? "" : String(client.deal_value)} />
          <div className="flex items-end gap-2 md:col-span-2"><button disabled={pending} className="rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-60">{pending ? "Saving…" : "Save changes"}</button></div>
        </form>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          <Info label="Company" value={client.company_name} />
          <Info label="Email" value={client.email} />
          <Info label="Phone" value={client.phone} />
          <Info label="Website" value={client.website_url} />
          <Info label="Stage" value={client.lifecycle_stage} />
          <Info label="Deal value" value={client.deal_value == null ? null : new Intl.NumberFormat("en", {style:"currency",currency:client.currency_code,maximumFractionDigits:0}).format(client.deal_value)} />
        </div>
      )}
    </section>
  );
}


export function ClientContacts({ clientId, contacts }: { clientId: string; contacts: {id:string;full_name:string;job_title:string|null;email:string|null;phone:string|null;whatsapp_phone:string|null}[] }) {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  function submit(formData: FormData) {
    setError("");
    startTransition(async () => {
      const result = await addClientContactAction(clientId, formData);
      if (result?.error) setError(result.error);
      else {
        const form = document.getElementById("client-contact-form") as HTMLFormElement | null;
        form?.reset();
      }
    });
  }
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div><h2 className="text-base font-bold">Contact people</h2><p className="mt-1 text-xs text-slate-500">Keep the decision-makers and day-to-day contacts for this client together.</p></div>
      <form id="client-contact-form" action={submit} className="mt-5 grid gap-3 md:grid-cols-2">
        <Field label="Full name" name="full_name" defaultValue="" required />
        <Field label="Job title" name="job_title" defaultValue="" />
        <Field label="Email" name="email" type="email" defaultValue="" />
        <Field label="Phone" name="phone" defaultValue="" />
        <Field label="WhatsApp number" name="whatsapp_phone" defaultValue="" />
        <div className="flex items-end"><button disabled={pending} className="rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-60">{pending ? "Adding…" : "Add contact"}</button></div>
      </form>
      {error && <p className="mt-3 text-xs text-rose-600">{error}</p>}
      <div className="mt-6 space-y-3">
        {contacts.length === 0 ? <p className="rounded-lg bg-slate-50 p-4 text-xs text-slate-500">No additional contacts yet.</p> : contacts.map(contact => (
          <article key={contact.id} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-100 p-4">
            <div><h3 className="text-sm font-semibold text-slate-800">{contact.full_name}</h3>{contact.job_title && <p className="mt-1 text-xs text-slate-500">{contact.job_title}</p>}<div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">{contact.email && <span>{contact.email}</span>}{contact.phone && <span>{contact.phone}</span>}{contact.whatsapp_phone && <span>WhatsApp: {contact.whatsapp_phone}</span>}</div></div>
            <form action={deleteClientContactAction.bind(null, clientId, contact.id)}><button className="text-xs font-semibold text-rose-500 hover:text-rose-700">Remove</button></form>
          </article>
        ))}
      </div>
    </section>
  );
}

export function ClientNotes({ clientId, notes }: { clientId: string; notes: {id:string;body:string;created_at:string}[] }) {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  function submit(formData: FormData) {
    setError("");
    startTransition(async () => {
      const result = await addClientNoteAction(clientId, formData);
      if (result?.error) setError(result.error);
      else {
        const form = document.getElementById("client-note-form") as HTMLFormElement | null;
        form?.reset();
      }
    });
  }
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-base font-bold">Internal notes</h2><p className="mt-1 text-xs text-slate-500">Private workspace notes, shared only with your partner.</p>
      <form id="client-note-form" action={submit} className="mt-5">
        <textarea name="body" required maxLength={5000} rows={3} placeholder="Add context, meeting notes, client preferences…" className="w-full resize-y rounded-lg border border-slate-200 p-3 text-sm outline-none focus:border-indigo-400" />
        {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
        <button disabled={pending} className="mt-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-60">{pending ? "Saving…" : "Add note"}</button>
      </form>
      <div className="mt-6 space-y-4">
        {notes.length === 0 ? <p className="rounded-lg bg-slate-50 p-4 text-xs text-slate-500">No notes yet. Add the first note above.</p> : notes.map(note => <article key={note.id} className="border-l-2 border-indigo-200 pl-4"><p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{note.body}</p><time className="mt-2 block text-[11px] text-slate-400">{new Date(note.created_at).toLocaleString()}</time></article>)}
      </div>
    </section>
  );
}

function Field({label,name,defaultValue,type="text",required=false}:{label:string;name:string;defaultValue:string;type?:string;required?:boolean}) {
  return <label className="flex flex-col gap-2 text-xs font-semibold text-slate-600">{label}<input name={name} type={type} defaultValue={defaultValue} required={required} className="h-10 rounded-lg border border-slate-200 px-3 text-sm font-normal outline-none focus:border-indigo-400" /></label>;
}
function Info({label,value}:{label:string;value:string|null|undefined}) {
  return <div><div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</div><div className="mt-1 break-words text-sm text-slate-700">{value || "Not provided"}</div></div>;
}


export function ClientActivity({ activity }: { activity: {id:string;actor_id:string|null;action:string;details:Record<string,unknown>|null;created_at:string}[] }) {
  const labels: Record<string,string> = {
    "client.updated": "Client information updated",
    "client.note_added": "Internal note added",
    "client.archived": "Client archived",
    "client.contact_added": "Contact person added",
    "client.contact_removed": "Contact person removed"
  };
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-base font-bold">Activity timeline</h2>
      <p className="mt-1 text-xs text-slate-500">Recent changes and actions recorded for this client.</p>
      <div className="mt-5 space-y-4">
        {activity.length === 0 ? <p className="rounded-lg bg-slate-50 p-4 text-xs text-slate-500">No activity recorded yet.</p> : activity.map(item => (
          <article key={item.id} className="flex gap-3">
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo-500"/>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-700">{labels[item.action] ?? item.action.replaceAll(".", " ")}</p>
              {typeof item.details?.display_name === "string" && <p className="mt-1 text-xs text-slate-500">Name: {item.details.display_name}</p>}
              {typeof item.details?.full_name === "string" && <p className="mt-1 text-xs text-slate-500">Contact: {item.details.full_name}</p>}
              <time className="mt-1 block text-[11px] text-slate-400">{new Date(item.created_at).toLocaleString()}</time>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}


export function ClientCommunications({ clientId, clientPhone, entries }: { clientId:string; clientPhone:string|null; entries:{id:string;channel:string;direction:string;subject:string|null;message:string|null;sent_at:string|null;created_at:string}[] }) {
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");
  const [pending,startTransition]=useTransition();
  const digits=(clientPhone??"").replace(/[^0-9]/g,"");
  const whatsappUrl=digits && message.trim() ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}` : "";
  function submit(formData:FormData) {
    setError("");
    startTransition(async()=>{
      const result=await addCommunicationLogAction(clientId,formData);
      if(result?.error) setError(result.error);
      else {
        const form=document.getElementById("client-communication-form") as HTMLFormElement|null;
        form?.reset();
        setMessage("");
      }
    });
  }
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-base font-bold">Communication history</h2>
      <p className="mt-1 text-xs text-slate-500">Prepare a WhatsApp message, send it manually, then record it here. No automatic messages are sent.</p>
      <form id="client-communication-form" action={submit} className="mt-5 grid gap-3 md:grid-cols-2">
        <label className="flex flex-col gap-2 text-xs font-semibold text-slate-600">Channel<select name="channel" className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal"><option value="whatsapp">WhatsApp</option><option value="email">Email</option><option value="phone">Phone call</option><option value="meeting">Meeting</option><option value="other">Other</option></select></label>
        <label className="flex flex-col gap-2 text-xs font-semibold text-slate-600">Direction<select name="direction" className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal"><option value="outbound">Outgoing</option><option value="inbound">Incoming</option><option value="internal">Internal</option></select></label>
        <div className="md:col-span-2"><Field label="Subject (optional)" name="subject" defaultValue=""/></div>
        <label className="flex flex-col gap-2 text-xs font-semibold text-slate-600 md:col-span-2">Message / call summary<textarea name="message" required maxLength={10000} rows={4} value={message} onChange={e=>setMessage(e.target.value)} placeholder="Write a WhatsApp message or record what was discussed…" className="w-full rounded-lg border border-slate-200 p-3 text-sm font-normal"/></label>
        <div className="flex flex-wrap items-center gap-2 md:col-span-2">
          {whatsappUrl ? <a href={whatsappUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg bg-[#16865b] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#11764f]">Open WhatsApp <span aria-hidden="true">↗</span></a> : <span className="text-xs text-slate-400">{digits ? "Write a message to prepare its WhatsApp link." : "Add a client phone number to enable WhatsApp."}</span>}
          <button disabled={pending} className="rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-60">{pending?"Saving…":"Save communication record"}</button>
        </div>
        {error && <p role="alert" className="text-xs text-rose-600 md:col-span-2">{error}</p>}
      </form>
      <div className="mt-6 space-y-3">
        {entries.length===0 ? <p className="rounded-lg bg-slate-50 p-4 text-xs text-slate-500">No communications recorded yet.</p> : entries.map(entry=>(
          <article key={entry.id} className="rounded-xl border border-slate-100 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-bold capitalize text-slate-700">{entry.channel} · {entry.direction}</p><time className="text-[11px] text-slate-400">{new Date(entry.sent_at ?? entry.created_at).toLocaleString()}</time></div>
            {entry.subject && <p className="mt-2 text-sm font-semibold text-slate-700">{entry.subject}</p>}
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{entry.message}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
