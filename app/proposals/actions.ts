"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
export async function createProposalAction(formData:FormData){
 const supabase=await createClient(); const {data:{user}}=await supabase.auth.getUser(); if(!user) redirect("/login");
 const client_id=String(formData.get("client_id")??""); const title=String(formData.get("title")??"").trim().slice(0,180);
 const proposal_url=String(formData.get("proposal_url")??"").trim(); const github_url=String(formData.get("github_url")??"").trim(); const preview_url=String(formData.get("preview_url")??"").trim();
 const rawAmount=String(formData.get("quoted_amount")??"").trim(); const quoted_amount=rawAmount?Number(rawAmount):null;
 const currency=String(formData.get("currency")??"EGP"); const allowedCurrencies=["EGP","USD","EUR","GBP","SAR","AED","SYP"];
 if(!client_id||!title||!allowedCurrencies.includes(currency)||[proposal_url,github_url,preview_url].some(v=>v&&!/^https?:\/\//i.test(v))||(quoted_amount!==null&&(!Number.isFinite(quoted_amount)||quoted_amount<0))) redirect("/proposals?error=invalid");
 const {data:existing,error:checkError}=await supabase.from("proposals").select("id").eq("client_id",client_id).not("status","in",'("rejected","expired","lost")').limit(1).maybeSingle();
 if(checkError) redirect("/proposals?error=database"); if(existing) redirect("/proposals?error=exists");
 const snapshot={title,proposal_url:proposal_url||null,github_url:github_url||null,preview_url:preview_url||null,quoted_amount,currency};
 const {data:proposal,error}=await supabase.from("proposals").insert({client_id,title,proposal_url:proposal_url||null,github_url:github_url||null,preview_url:preview_url||null,quoted_amount,currency,quote_snapshot:snapshot,created_by:user.id}).select("id").single();
 if(error||!proposal) redirect("/proposals?error=save");
 const {error:versionError}=await supabase.from("proposal_versions").insert({proposal_id:proposal.id,version_number:1,content:snapshot,quoted_amount,currency,created_by:user.id});
 if(versionError){await supabase.from("proposals").delete().eq("id",proposal.id);redirect("/proposals?error=version");}
 await supabase.from("activity_logs").insert({actor_id:user.id,entity_type:"proposal",entity_id:proposal.id,action:"proposal.created"});
 revalidatePath("/proposals"); revalidatePath("/clients/"+client_id); redirect("/proposals");
}
export async function updateProposalStatusAction(id:string,formData:FormData){
 const supabase=await createClient(); const {data:{user}}=await supabase.auth.getUser(); if(!user) redirect("/login");
 const status=String(formData.get("status")??"");
 if(!["draft","sent","viewed","approved","rejected","expired","won","lost"].includes(status)) redirect("/proposals");
 const {data:proposal}=await supabase.from("proposals").select("client_id,status").eq("id",id).maybeSingle(); if(!proposal) redirect("/proposals");
 if(["approved","won"].includes(proposal.status) && status!==proposal.status && !(proposal.status==="approved"&&status==="won")) redirect("/proposals?error=locked");
 const {error}=await supabase.from("proposals").update({status,updated_at:new Date().toISOString()}).eq("id",id); if(error) redirect("/proposals?error=update");
 await supabase.from("activity_logs").insert({actor_id:user.id,entity_type:"proposal",entity_id:id,action:"proposal.status_changed",details:{status}});
 revalidatePath("/proposals"); revalidatePath("/clients/"+proposal.client_id); revalidatePath("/");
}

function isValidHttpUrl(value: string): boolean {
 try { const url = new URL(value); return url.protocol === "http:" || url.protocol === "https:"; }
 catch { return false; }
}

export async function updateProposalDetailsAction(id: string, formData: FormData) {
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user) redirect("/login");
 const title=String(formData.get("title")??"").trim().slice(0,180);
 const proposal_url=String(formData.get("proposal_url")??"").trim();
 const github_url=String(formData.get("github_url")??"").trim();
 const preview_url=String(formData.get("preview_url")??"").trim();
 const final_url=String(formData.get("final_url")??"").trim();
 const rawAmount=String(formData.get("quoted_amount")??"").trim();
 const quoted_amount=rawAmount?Number(rawAmount):null;
 const currency=String(formData.get("currency")??"EGP");
 const expires_at=String(formData.get("expires_at")??"")||null;
 const allowedCurrencies=["EGP","USD","EUR","GBP","SAR","AED","SYP"];
 if(!title||!allowedCurrencies.includes(currency)||
    [proposal_url,github_url,preview_url,final_url].some(v=>v&&!isValidHttpUrl(v))||
    (quoted_amount!==null&&(!Number.isFinite(quoted_amount)||quoted_amount<0))) redirect("/proposals?error=invalid");
 const {data:current,error:readError}=await supabase.from("proposals").select("client_id,status").eq("id",id).maybeSingle();
 if(readError||!current) redirect("/proposals?error=update");
 if(["approved","won"].includes(current.status)) redirect("/proposals?error=locked");
 const snapshot={title,proposal_url:proposal_url||null,github_url:github_url||null,preview_url:preview_url||null,final_url:final_url||null,quoted_amount,currency,expires_at};
 const {error}=await supabase.from("proposals").update({
   title,proposal_url:proposal_url||null,github_url:github_url||null,preview_url:preview_url||null,
   final_url:final_url||null,quoted_amount,currency,expires_at,quote_snapshot:snapshot,updated_at:new Date().toISOString()
 }).eq("id",id);
 if(error) redirect("/proposals?error=update");
 const {data:latest}=await supabase.from("proposal_versions").select("version_number").eq("proposal_id",id).order("version_number",{ascending:false}).limit(1).maybeSingle();
 const {error:revisionError}=await supabase.from("proposal_versions").insert({
   proposal_id:id,version_number:Number(latest?.version_number??0)+1,content:snapshot,
   quoted_amount,currency,created_by:user.id
 });
 if(revisionError) redirect("/proposals?error=version");
 await supabase.from("activity_logs").insert({
   actor_id:user.id,entity_type:"proposal",entity_id:id,action:"proposal.version_created",
   details:{title,version:Number(latest?.version_number??0)+1}
 });
 revalidatePath("/proposals");
 revalidatePath("/clients/"+current.client_id);
 redirect("/proposals?saved=1");
}
