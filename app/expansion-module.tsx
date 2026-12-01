"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Plus, RefreshCw, Search, ExternalLink, FolderKanban, CircleCheck, Clock3, AlertCircle } from "lucide-react";

type Field = { name:string; label:string; type?:"text"|"number"|"date"|"datetime-local"|"url"|"select"|"client"|"project"; required?:boolean; options?:string[]; placeholder?:string };
type Props = { title:string; eyebrow:string; description:string; table:string; fields:Field[]; columns:string[]; select?:string; order?:string; helper?:string };
export function ExpansionModule({title,eyebrow,description,table,fields,columns,select="*",order="created_at",helper}:Props) {
 const supabase=useMemo(()=>createClient(),[]);
 const [rows,setRows]=useState<Record<string,any>[]>([]);
 const [clients,setClients]=useState<{id:string;display_name:string}[]>([]);
 const [projects,setProjects]=useState<{id:string;name:string}[]>([]);
 const [busy,setBusy]=useState(false);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [query,setQuery]=useState("");
 const needsClients=fields.some(f=>f.type==="client");
 const needsProjects=fields.some(f=>f.type==="project");
 const load=useCallback(async()=>{
  setLoading(true);setError("");
  try {
   const {data,error}=await supabase.from(table).select(select).order(order,{ascending:false}).limit(150);
   if(error) throw error;
   setRows((data??[]) as Record<string,any>[]);
  } catch(err) { setError(err instanceof Error?err.message:"Could not load records."); }
  finally { setLoading(false); }
 },[supabase,table,select,order]);
 useEffect(()=>{
  void load();
  if(needsClients) void supabase.from("clients").select("id,display_name").is("archived_at",null).order("display_name").then(({data})=>setClients(data??[]));
  if(needsProjects) void supabase.from("projects").select("id,name").order("created_at",{ascending:false}).then(({data})=>setProjects(data??[]));
 },[load,supabase,needsClients,needsProjects]);
 async function submit(form:FormData){
  setBusy(true);setError("");setNotice("");
  try {
   const payload:Record<string,any>={};
   for(const f of fields){const value=String(form.get(f.name)??"").trim();if(value)payload[f.name]=f.type==="number"?Number(value):f.type==="datetime-local"?new Date(value).toISOString():value;}
   const {error}=await supabase.from(table).insert(payload);
   if(error) throw error;
   setNotice("Saved to the shared workspace.");
   (document.getElementById("expansion-create-form") as HTMLFormElement|null)?.reset();
   await load();
  } catch(err) { setError(err instanceof Error?err.message:"Could not save this record."); }
  finally { setBusy(false); }
 }
 const visible=rows.filter(row=>!query.trim()||columns.some(c=>String(row[c]??"").toLowerCase().includes(query.toLowerCase())));
 const active=rows.filter(r=>!["completed","archived","cancelled","inactive","lost"].includes(String(r.status??"").toLowerCase())).length;
 const completed=rows.filter(r=>["completed","approved","won","active","paid"].includes(String(r.status??"").toLowerCase())).length;
 const attention=rows.filter(r=>["overdue","on_hold","blocked","maintenance","urgent"].includes(String(r.status??"").toLowerCase())).length;
 const statusClass=(value:string)=>["completed","approved","won","active","paid"].includes(value.toLowerCase())?"good":["overdue","on_hold","blocked","urgent","maintenance"].includes(value.toLowerCase())?"warning":"neutral";
 const renderCell=(row:Record<string,any>,column:string)=>{const value=row[column];if(typeof value==="string"&&(value.startsWith("https://")||value.startsWith("http://")))return <a href={value} target="_blank" rel="noreferrer"><ExternalLink size={12}/> Open</a>;if(column==="status"&&value)return <i className={"cf-expansion-status "+statusClass(String(value))}>{String(value).replaceAll("_"," ")}</i>;return String(value??"—");};
 return <main className="cf-module-page"><div className="cf-module-wrap">
  <header className="cf-module-heading cf-expansion-hero"><div><span className="cf-module-kicker">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div><div className="cf-module-summary"><span>Total records</span><strong>{rows.length}</strong><small>Shared workspace</small></div></header>
  {helper&&<p className="cf-module-notice">{helper}</p>}
  {notice&&<p className="cf-module-notice success">{notice}</p>}{error&&<p className="cf-module-notice warning">{error}</p>}
  <section className="cf-expansion-stats">
   <article><span className="cf-expansion-stat-icon"><FolderKanban size={16}/></span><small>All records</small><strong>{rows.length}</strong><em>Across this workspace</em></article>
   <article><span className="cf-expansion-stat-icon sage"><CircleCheck size={16}/></span><small>Positive status</small><strong>{completed}</strong><em>Active, completed or approved</em></article>
   <article><span className="cf-expansion-stat-icon sand"><Clock3 size={16}/></span><small>In progress</small><strong>{active}</strong><em>Records not yet closed</em></article>
   <article><span className="cf-expansion-stat-icon rose"><AlertCircle size={16}/></span><small>Needs attention</small><strong>{attention}</strong><em>Flagged status records</em></article>
  </section>
  <section className="cf-module-panel cf-expansion-create"><div className="cf-module-panel-head"><div><span className="cf-module-kicker">Add to your workspace</span><h2><Plus size={17}/> Create a new record</h2><p>Keep the information here connected to your shared business workflow.</p></div></div>
   <form id="expansion-create-form" action={submit as any} className="cf-package-form">
    {fields.map(f=><label key={f.name}>{f.label}{f.type==="select"?<select name={f.name} required={f.required} defaultValue=""><option value="">Select…</option>{(f.options??[]).map(o=><option key={o} value={o}>{o}</option>)}</select>:f.type==="client"?<select name={f.name} required={f.required} defaultValue=""><option value="">Choose a client…</option>{clients.map(c=><option key={c.id} value={c.id}>{c.display_name}</option>)}</select>:f.type==="project"?<select name={f.name} required={f.required} defaultValue=""><option value="">Choose a project…</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>:<input name={f.name} type={f.type??"text"} required={f.required} placeholder={f.placeholder??""}/>}</label>)}
    <button className="cf-module-primary" disabled={busy}>{busy?"Saving…":"Save record"}</button>
   </form>
  </section>
  <section className="cf-module-panel cf-data-panel cf-expansion-records"><header><div><h2>Your records</h2><p>{visible.length} of {rows.length} records shown</p></div><button type="button" onClick={()=>void load()} className="cf-directory-apply"><RefreshCw size={14}/> Refresh</button></header>
   <label className="cf-expansion-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={"Search "+title.toLowerCase()+"…"}/></label>
   {loading ? <p className="cf-empty">Loading your records…</p> : visible.length === 0 ? <div className="cf-expansion-empty"><span><FolderKanban size={22}/></span><b>{rows.length ? "No matching records" : "Your workspace starts here"}</b><p>{rows.length ? "Try another search term." : "Create your first record above. New items will appear here for both partners."}</p></div> : <div className="cf-expansion-table"><div className="cf-expansion-row header">{columns.map(c => <b key={c}>{c.replaceAll("_"," ")}</b>)}</div>{visible.map((row,i) => <div className="cf-expansion-row" key={row.id ?? i}>{columns.map(c => <span key={c}>{renderCell(row,c)}</span>)}</div>)}</div>}
  </section>
 </div></main>;
}
