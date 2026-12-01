"use client";

import { useMemo, useState } from "react";
import { createCommunicationLogAction } from "./actions";
import { MessageCircle, Send, ExternalLink } from "lucide-react";

type ClientOption = { id: string; display_name: string; phone: string | null };

export function CommunicationComposer({ clients }: { clients: ClientOption[] }) {
  const [clientId, setClientId] = useState(clients[0]?.id ?? "");
  const [channel, setChannel] = useState("whatsapp");
  const [direction, setDirection] = useState("outbound");
  const [message, setMessage] = useState("");
  const [subject, setSubject] = useState("");
  const selected = clients.find((client) => client.id === clientId);
  const whatsappUrl = useMemo(() => {
    const rawPhone = (selected?.phone ?? "").replace(/\D/g, "");\n    const phone = rawPhone.startsWith("0") ? "20" + rawPhone.slice(1) : rawPhone;
    if (!phone) return "";
    return "https://wa.me/" + phone + (message.trim() ? "?text=" + encodeURIComponent(message.trim()) : "");
  }, [selected, message]);

  return <section className="cf-module-panel">
    <div className="cf-module-panel-head">
      <div><span className="cf-module-kicker">New interaction</span><h2>Log a conversation</h2><p>Prepare a WhatsApp message, send it yourself, then save the record here.</p></div>
      <span className="cf-communication-icon"><MessageCircle size={19}/></span>
    </div>
    <form action={createCommunicationLogAction} className="cf-communication-form">
      <label>Client<select name="client_id" value={clientId} onChange={(event) => setClientId(event.target.value)} required>
        <option value="">Choose a client</option>{clients.map(client => <option key={client.id} value={client.id}>{client.display_name}</option>)}
      </select></label>
      <label>Channel<select name="channel" value={channel} onChange={(event) => setChannel(event.target.value)}>
        <option value="whatsapp">WhatsApp</option><option value="email">Email</option><option value="phone">Phone call</option><option value="meeting">Meeting</option><option value="other">Other</option>
      </select></label>
      <label>Direction<select name="direction" value={direction} onChange={(event) => setDirection(event.target.value)}>
        <option value="outbound">Outgoing</option><option value="inbound">Incoming</option><option value="internal">Internal note</option>
      </select></label>
      <label className="cf-communication-subject">Subject <span>Optional</span><input name="subject" value={subject} onChange={(event) => setSubject(event.target.value)} maxLength={180} placeholder="e.g. Website proposal follow-up"/></label>
      <label className="cf-communication-message">Message / notes<textarea name="message" value={message} onChange={(event) => setMessage(event.target.value)} required maxLength={10000} rows={5} placeholder="Write the message or summarize the conversation…"/></label>
      <div className="cf-communication-footer">
        <p>WhatsApp opens in a separate tab. Messages are never sent automatically.</p>
        <div className="cf-communication-actions">
          {channel === "whatsapp" && direction === "outbound" && <a className={whatsappUrl ? "cf-button cf-button-secondary" : "cf-button cf-button-disabled"} href={whatsappUrl || undefined} target="_blank" rel="noreferrer" aria-disabled={!whatsappUrl}><ExternalLink size={15}/> Open WhatsApp</a>}
          <button className="cf-button cf-button-primary" type="submit" disabled={!clientId || !message.trim()}><Send size={15}/> Save interaction</button>
        </div>
      </div>
      {selected && !selected.phone && channel === "whatsapp" && <p className="cf-form-hint">Add a phone number to this client profile to open WhatsApp directly.</p>}
    </form>
  </section>;
}
