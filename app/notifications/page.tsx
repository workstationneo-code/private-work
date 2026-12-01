import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { markAllNotificationsRead, markNotificationRead } from "./actions";
import { ArrowLeft, Bell, CheckCheck, Inbox, MessageCircle, LifeBuoy, Settings2 } from "lucide-react";

export const dynamic="force-dynamic";

type Notification={id:string;category:string;title:string;body:string|null;href:string|null;read_at:string|null;created_at:string};

export default async function NotificationsPage(){
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user) redirect("/login");
 const {data,error}=await supabase.from("notifications").select("id,category,title,body,href,read_at,created_at")
  .eq("recipient_id",user.id).order("created_at",{ascending:false}).limit(100);
 const notifications=(data??[]) as Notification[];
 const unread=notifications.filter(n=>!n.read_at).length;
 return <main className="min-h-screen bg-[#f7f5f0] px-5 py-8 text-[#292820] md:px-10">
  <div className="mx-auto max-w-4xl">
   <Link href="/" className="mb-7 inline-flex items-center gap-2 text-sm text-slate-500"><ArrowLeft size={16}/> Overview</Link>
   <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
    <div><div className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-slate-400">Workspace / Updates</div><h1 className="flex items-center gap-3 text-3xl font-bold tracking-tight"><Bell size={27}/> Notifications</h1><p className="mt-2 text-sm text-slate-500">Important updates for your shared workspace.</p></div>
    <div className="flex flex-wrap gap-2">
     <Link href="/settings/notifications" className="inline-flex items-center gap-2 rounded-xl border border-[#e9e3da] bg-white px-4 py-2.5 text-sm font-semibold text-[#76503f] hover:bg-[#fbf8f3]"><Settings2 size={16}/> Notification settings</Link>
     {unread>0&&<form action={markAllNotificationsRead}><button className="inline-flex items-center gap-2 rounded-xl border border-[#e9e3da] bg-white px-4 py-2.5 text-sm font-semibold text-[#76503f] hover:bg-[#fbf8f3]"><CheckCheck size={16}/> Mark all as read</button></form>}
    </div>
   </header>
   <div className="mb-4 flex items-center gap-2 text-sm text-slate-500"><span>{notifications.length} recent notifications</span><span>·</span><span>{unread} unread</span></div>
   {error?<div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">Notifications are temporarily unavailable. Please refresh in a moment.</div>
   :notifications.length===0?<div className="rounded-2xl border border-[#e9e3da] bg-white px-6 py-14 text-center shadow-sm"><span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#f8f2eb] text-[#a96143]"><Inbox size={22}/></span><h2 className="font-semibold">You’re all caught up</h2><p className="mt-1 text-sm text-slate-500">New enquiries, messages, tasks and support tickets will appear here.</p></div>
   :<div className="space-y-2">{notifications.map(n=>{const Icon=n.category==="support"?LifeBuoy:MessageCircle;return <article key={n.id} className={n.read_at?"rounded-2xl border border-[#eee9e1] bg-white p-4":"rounded-2xl border border-[#e4cbbd] bg-[#fffdfa] p-4 shadow-sm"}>
    <div className="flex items-start gap-3"><span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f8f2eb] text-[#a96143]"><Icon size={18}/></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">{n.title}</h2>{!n.read_at&&<span className="rounded-full bg-[#f4e5dc] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#985a3d]">New</span>}</div>{n.body&&<p className="mt-1 text-sm text-slate-600">{n.body}</p>}<p className="mt-2 text-xs text-slate-400">{new Date(n.created_at).toLocaleString("en-GB",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Cairo"})}</p><div className="mt-3 flex items-center gap-4">{n.href&&<Link href={n.href} className="text-sm font-semibold text-[#a96143] hover:underline">Open</Link>}{!n.read_at&&<form action={markNotificationRead}><input type="hidden" name="id" value={n.id}/><button className="text-sm font-medium text-slate-500 hover:text-slate-800">Mark as read</button></form>}</div></div></div>
   </article>})}</div>}
  </div>
 </main>;
}
