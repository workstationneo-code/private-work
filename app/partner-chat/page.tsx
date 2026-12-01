import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {ArrowLeft,MessageCircle} from "lucide-react";
import {PartnerChat} from "./partner-chat";
export const dynamic="force-dynamic";
export default async function PartnerChatPage(){
 const supabase=await createClient(); const {data:{user}}=await supabase.auth.getUser(); if(!user) redirect("/login");
 const [{data:messages,error},{data:profiles}]=await Promise.all([
  supabase.from("partner_messages").select("id,sender_id,body,attachment_url,read_at,created_at").order("created_at",{ascending:true}).limit(300),
  supabase.from("profiles").select("id,display_name")
 ]);
 const names=new Map((profiles??[]).map(p=>[p.id,p.display_name||"Partner"]));
 const initial=(messages??[]).map(m=>({...m,sender_name:names.get(m.sender_id)||"Partner"}));
 await supabase.from("partner_messages").update({read_at:new Date().toISOString()}).neq("sender_id",user.id).is("read_at",null);
 return <main className="min-h-screen bg-[#f6f7fb] px-5 py-8 text-[#202638] md:px-10"><div className="mx-auto max-w-4xl">
 <Link href="/" className="mb-7 inline-flex items-center gap-2 text-sm text-slate-500"><ArrowLeft size={16}/> Overview</Link>
 <header className="mb-6 flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><MessageCircle size={20}/></span><div><div className="text-xs font-bold uppercase tracking-[.16em] text-slate-400">Team / Private space</div><h1 className="text-2xl font-bold">Partner chat</h1><p className="mt-1 text-sm text-slate-500">A private conversation shared only by the two workspace partners.</p></div></header>
 {error?<div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">Partner chat is unavailable until the database migrations are applied.</div>:<PartnerChat currentUserId={user.id} initialMessages={initial}/>}
 </div></main>;
}
