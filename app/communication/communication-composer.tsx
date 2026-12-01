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
  const [template, setTemplate] = useState("");
  const templates: Record<string,string> = {
    intro_en: "Hi {name}, this is Veltrix. Thank you for reaching out. I would be happy to learn more about what you need and help you choose the right solution.",
    proposal_en: "Hi {name}, I’m following up on the proposal we shared. Please let me know if you have any questions or would like to discuss the next steps.",
    followup_en: "Hi {name}, I wanted to check in and see if you had a chance to review our last message. I’m happy to help whenever you’re ready.",
    renewal_en: "Hi {name}, your website care and maintenance period is coming up for renewal. Let me know if you would like us to prepare the next service period.",
    intro_ar: "أهلاً {name}، معك فريق Veltrix. شكراً لتواصلك معنا. يسعدنا نفهم احتياجك ونساعدك تختار الحل الأنسب لمشروعك.",
    proposal_ar: "أهلاً {name}، حبيت أتابع مع حضرتك بخصوص العرض اللي بعتناه. لو عندك أي استفسار أو حابب نناقش الخطوات الجاية، إحنا جاهزين.",
    followup_ar: "أهلاً {name}، حبيت أطمن إذا كان عندك فرصة تراجع آخر رسالة مننا. لو محتاج أي توضيح إحنا تحت أمرك.",
    renewal_ar: "أهلاً {name}، حبيت أفكرك إن موعد تجديد خدمة الرعاية والصيانة لموقعك قرب. لو حابب نجهز فترة الخدمة الجديدة، بلغنا ونرتب كل التفاصيل."
  };
  const selected = clients.find((client) => client.id === clientId);
  function chooseTemplate(key: string) {
    setTemplate(key);
    setMessage((templates[key] ?? "").replaceAll("{name}", selected?.display_name || "there"));
  }
  const whatsappUrl = useMemo(() => {
    const rawPhone = (selected?.phone ?? "").replace(/\D/g, "");
    const phone = rawPhone.startsWith("00") ? rawPhone.slice(2) : rawPhone.startsWith("0") ? "20" + rawPhone.slice(1) : rawPhone;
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
      <label className="cf-communication-subject">Message template<select value={template} onChange={(event) => chooseTemplate(event.target.value)}><option value="">Start from a blank message</option><optgroup label="English"><option value="intro_en">Initial introduction</option><option value="proposal_en">Proposal follow-up</option><option value="followup_en">General follow-up</option><option value="renewal_en">Care renewal</option></optgroup><optgroup label="العربية"><option value="intro_ar">رسالة ترحيب</option><option value="proposal_ar">متابعة العرض</option><option value="followup_ar">متابعة عامة</option><option value="renewal_ar">تجديد الرعاية</option></optgroup></select></label>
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
