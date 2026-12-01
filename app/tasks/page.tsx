import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createTaskAction, updateTaskAction } from "./actions";
import { ArrowLeft, CheckCircle2, ClipboardList, Clock3, Plus } from "lucide-react";

export const dynamic = "force-dynamic";

type Task = { id:string; title:string; description:string|null; status:string; priority:string; due_at:string|null; client_id:string|null; created_at:string };
export default async function TasksPage({ searchParams }: { searchParams: Promise<{ saved?:string; error?:string; status?:string }> }) {
  const params = await searchParams;
  const status = ["todo","in_progress","blocked","done","cancelled"].includes(params.status ?? "") ? params.status! : "";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{data:errorData,error},{data:clients},{data:workspace}] = await Promise.all([
    supabase.from("tasks").select("id,title,description,status,priority,due_at,client_id,created_at").order("due_at",{ascending:true,nullsFirst:false}).limit(300),
    supabase.from("clients").select("id,display_name").order("display_name"),
    supabase.from("workspace_settings").select("settings").eq("id",true).maybeSingle()
  ]);
  const items = (errorData ?? []) as Task[];
  const workspaceSettings = (workspace?.settings ?? {}) as { modules?: Record<string,boolean> };
  if (!workspaceSettings.modules?.tasks) redirect("/settings?module=tasks-disabled");
  const visible = status ? items.filter(item=>item.status===status) : items;
  const clientNames = new Map((clients ?? []).map(c=>[c.id,c.display_name]));
  const openCount = items.filter(item=>!["done","cancelled"].includes(item.status)).length;
  const overdue = items.filter(item=>!["done","cancelled"].includes(item.status)&&item.due_at&&new Date(item.due_at).getTime()<Date.now()).length;
  return <main className="cf-module-page"><div className="cf-module-wrap">
    <Link href="/" className="cf-module-back"><ArrowLeft size={15}/> Overview</Link>
    <header className="cf-module-heading"><div><span className="cf-module-kicker">Workspace / Execution</span><h1>Tasks</h1><p>Turn follow-ups and delivery work into clear, trackable actions.</p></div><div className="cf-followup-stats"><div><b>{openCount}</b><span>Open tasks</span></div><div><b>{overdue}</b><span>Overdue</span></div></div></header>
    {params.saved==="1"&&<p className="cf-module-notice success">Task created in the shared workspace.</p>}
    {params.error&&<p className="cf-module-notice warning">The task could not be saved. Check the details and try again.</p>}
    <section className="cf-module-panel cf-followup-create"><div className="cf-module-panel-head"><div><span className="cf-module-kicker">Plan work</span><h2><Plus size={17}/> New task</h2><p>Assign a clear action and optional client, priority and due date.</p></div></div>
      <form action={createTaskAction} className="cf-followup-form">
        <label>Task title<input name="title" required maxLength={180} placeholder="Prepare website homepage"/></label>
        <label>Due date & time<input name="due_at" type="datetime-local"/></label>
        <label>Client<select name="client_id" defaultValue=""><option value="">No client linked</option>{(clients??[]).map(c=><option key={c.id} value={c.id}>{c.display_name}</option>)}</select></label>
        <label>Priority<select name="priority" defaultValue="normal"><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option></select></label>
        <label className="cf-followup-description">Description<input name="description" maxLength={3000} placeholder="Additional details…"/></label>
        <div className="cf-followup-form-foot"><span>Tasks are shared by both partners.</span><button className="cf-button cf-button-primary"><Plus size={15}/> Add task</button></div>
      </form>
    </section>
    <nav className="cf-followup-tabs">{["","todo","in_progress","blocked","done","cancelled"].map(tab=><Link key={tab||"all"} href={tab?"/tasks?status="+tab:"/tasks"} className={status===tab?"active":""}>{tab?tab.replace("_"," "):"All"}</Link>)}</nav>
    {error?<div className="cf-module-empty"><ClipboardList size={24}/><b>Tasks unavailable</b><span>Check the workspace database connection.</span></div>:!visible.length?<div className="cf-module-empty"><CheckCircle2 size={24}/><b>No tasks in this view</b><span>Create a task to coordinate work with your partner.</span></div>:
      <section className="cf-followup-list">{visible.map(task=><article key={task.id} className="cf-followup-card"><div className="cf-followup-card-main"><div className="cf-followup-title-row"><h2>{task.title}</h2><span className={"cf-followup-priority "+task.priority}>{task.priority}</span><span className={"cf-followup-status "+task.status}>{task.status.replace("_"," ")}</span></div><p className="cf-followup-related">{task.client_id?clientNames.get(task.client_id)||"Client":"Internal task"}</p>{task.description&&<p className="cf-followup-notes">{task.description}</p>}{task.due_at&&<p className="cf-followup-due"><Clock3 size={13}/>{new Date(task.due_at).toLocaleString("en-EG",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Cairo"})}</p>}</div>
      {task.status!=="done"&&task.status!=="cancelled"&&<form action={updateTaskAction.bind(null,task.id)} className="cf-followup-update"><select name="status" defaultValue={task.status} aria-label={"Update "+task.title}><option value="todo">To do</option><option value="in_progress">In progress</option><option value="blocked">Blocked</option><option value="done">Done</option><option value="cancelled">Cancelled</option></select><button className="cf-button cf-button-secondary">Update</button></form>}</article>)}</section>}
  </div></main>;
}
