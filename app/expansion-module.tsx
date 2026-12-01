"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Plus, RefreshCw, Search, ExternalLink } from "lucide-react";

type Field = { name:string; label:string; type?:"text"|"number"|"date"|"url"|"select"; required?:boolean; options?:string[]; placeholder?:string };
type Props = { title:string; eyebrow:string; description:string; table:string; fields:Field[]; columns:string[]; select?:string; order?:string; helper?:string };
export function ExpansionModule({title,eyebrow,description,table,fields,columns,select="*",order="created_at",helper}:Props) {
 const supabase=useMemo(()=>createClient(),[]);
 const [rows,setRows]=useState<Record<string,any>[]>([]);
 const [busy,setBusy]=useState(false);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const load=useCallback(async()=>{
  setLoading(true); const {data,error}=await supabase.from(table).select(select).order(order,{ascending:false}).limit(100);
  setRows((data??[]) as Record<string,any>[]); setError(error?.message??""); setLoading(false);
 },[supabase,table,select,order]);
 useEffect(()=>{void load()},[load]);
 async function submit(form:FormData){
  setBusy(true);setError("");setNotice("");
  const payload:Record<string,any>={};
  for(const f of fields){const value=String(form.get(f.name)??"").trim();if(value)payload[f.name]=f.type==="number"?Number(value):value;}
  const {error}=await supabase.from(table).insert(payload);
  if(error)setError(error.message);else{setNotice("Saved to the shared workspace.");(document.getElementById("expansion-create-form") as HTMLFormElement|null)?.reset();await load();}
  setBusy(false);
 }
 return <main className="cf-module-page"><div className="cf-module-wrap">
  <header className="cf-module-heading"><div><span className="cf-module-kicker">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div><div className="cf-module-summary"><span>Records</span><strong>{rows.length}</strong><small>Shared with Beshoy & Omar</small></div></header>
  {helper&&<p className="cf-module-notice">{helper}</p>}
  {notice&&<p className="cf-module-notice success">{notice}</p>}{error&&<p className="cf-module-notice warning">{error}</p>}
  <section className="cf-module-panel"><div className="cf-module-panel-head"><div><span className="cf-module-kicker">Create record</span><h2><Plus size={17}/> Add {title.toLowerCase().replace(/s$/,"")}</h2><p>New records are shared across the workspace.</p></div></div>
   <form id="expansion-create-form" action={submit as any} className="cf-package-form">
    {fields.map(f=><label key={f.name}>{f.label}{f.type==="select"?<select name={f.name} required={f.required} defaultValue=""><option value="">Select…</option>{(f.options??[]).map(o=><option key={o} value={o}>{o}</option>)}</select>:<input name={f.name} type={f.type??"text"} required={f.required} placeholder={f.placeholder??""}/>}</label>)}
    <button className="cf-module-primary" disabled={busy}>{busy?"Saving…":"Save record"}</button>
   </form>
  </section>
  <section className="cf-module-panel cf-data-panel"><header><h2>Workspace records</h2><button type="button" onClick={()=>void load()} className="cf-directory-apply"><RefreshCw size={14}/> Refresh</button></header>
   {loading?<p className="cf-empty">Loading records…</p>:!rows.length?<p className="cf-empty">Nothing here yet. Add the first record above.</p>:<div className="cf-expansion-table"><div className="cf-expansion-row header">{columns.map(c=><b key={c}>{c.replaceAll("_"," ")}</b>)}</div>{rows.map((row,i)=><div className="cf-expansion-row" key={row.id??i}>{columns.map(c=><span key={c}>{typeof row[c]==="string"&&/^https?:\/\//.test(row[c])?<a href={row[c]} target="_blank" rel="noreferrer"><ExternalLink size={12}/> Open</a>:String(row[c]??"—")}</span>)}</div>)}</div>}
  </section>
 </div></main>;
}
