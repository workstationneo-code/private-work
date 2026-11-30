"use client";

import { useState, useTransition } from "react";
import { createClientAction } from "./actions";
import { Plus, X } from "lucide-react";

export function ClientCreateForm() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function submit(formData: FormData) {
    setMessage("");
    startTransition(async () => {
      const result = await createClientAction(formData);
      if (result?.error) setMessage(result.error);
      else { setOpen(false); setMessage("Client added successfully."); }
    });
  }

  return <div>
    <button onClick={() => setOpen(true)} className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#5278e8] px-4 text-sm font-semibold text-white shadow-sm hover:bg-[#4268d7]"><Plus size={16}/> New client</button>
    {message && <p className="mt-2 text-xs text-slate-500">{message}</p>}
    {open && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4" onMouseDown={(e) => {if(e.target===e.currentTarget)setOpen(false);}}>
      <form action={submit} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-5 flex items-start justify-between"><div><h2 className="text-lg font-bold text-slate-800">Add a client</h2><p className="mt-1 text-sm text-slate-500">This record will be shared with both partners.</p></div><button type="button" onClick={() => setOpen(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={18}/></button></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-semibold text-slate-600 sm:col-span-2">Client or business name *<input required name="display_name" maxLength={120} className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal outline-none focus:border-indigo-400" placeholder="e.g. Maison Studio"/></label>
          <label className="text-xs font-semibold text-slate-600">Company name<input name="company_name" maxLength={120} className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal outline-none focus:border-indigo-400" placeholder="Company (optional)"/></label>
          <label className="text-xs font-semibold text-slate-600">Email<input name="email" type="email" maxLength={254} className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal outline-none focus:border-indigo-400" placeholder="name@company.com"/></label>
          <label className="text-xs font-semibold text-slate-600">Phone / WhatsApp<input name="phone" maxLength={40} className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal outline-none focus:border-indigo-400" placeholder="+20..."/></label>
          <label className="text-xs font-semibold text-slate-600">Lead source<select name="source" defaultValue="manual" className="mt-2 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal"><option value="manual">Manual entry</option><option value="website">Website enquiry</option><option value="whatsapp">WhatsApp</option><option value="referral">Referral</option><option value="social">Social media</option></select></label>
          <label className="text-xs font-semibold text-slate-600">Deal value (EGP)<input name="deal_value" type="number" min="0" step="0.01" className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal outline-none focus:border-indigo-400" placeholder="Optional"/></label>
        </div>
        <p className="mt-4 min-h-4 text-xs text-rose-600">{message}</p>
        <div className="mt-4 flex justify-end gap-2"><button type="button" onClick={() => setOpen(false)} className="h-10 rounded-lg border border-slate-200 px-4 text-sm text-slate-600">Cancel</button><button disabled={pending} className="h-10 rounded-lg bg-[#5278e8] px-5 text-sm font-semibold text-white disabled:opacity-50">{pending ? "Saving…" : "Save client"}</button></div>
      </form>
    </div>}
  </div>;
}
