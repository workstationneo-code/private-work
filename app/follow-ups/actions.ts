"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient as createSupabaseClient } from "@/lib/supabase/server";

async function requireMember() {
  const supabase = await createSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}

export async function createFollowUpAction(formData: FormData): Promise<{error?:string}|void> {
  const { supabase, user } = await requireMember();
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const dueAt = String(formData.get("due_at") ?? "");
  const clientId = String(formData.get("client_id") ?? "");
  const enquiryId = String(formData.get("enquiry_id") ?? "");
  const priority = String(formData.get("priority") ?? "normal");
  if (!title || title.length > 160) return { error:"Enter a follow-up title (up to 160 characters)." };
  if ((!clientId && !enquiryId) || (clientId && enquiryId)) return { error:"Choose exactly one client or enquiry." };
  if (!dueAt || Number.isNaN(Date.parse(dueAt))) return { error:"Choose a valid due date and time." };
  if (!["low","normal","high","urgent"].includes(priority)) return { error:"Choose a valid priority." };
  const { error } = await supabase.from("follow_ups").insert({
    title, description:description || null, due_at:new Date(dueAt).toISOString(),
    client_id:clientId || null, enquiry_id:enquiryId || null,
    priority, assigned_to:user.id, created_by:user.id
  });
  if (error) return { error:"Could not save this follow-up. Check the database setup and try again." };
  revalidatePath("/follow-ups");
}

export async function updateFollowUpStatusAction(id:string, formData:FormData):Promise<void> {
  const { supabase, user } = await requireMember();
  const status = String(formData.get("status") ?? "");
  if (!["pending","completed","snoozed","cancelled"].includes(status)) return;
  const { error } = await supabase.from("follow_ups").update({
    status, completed_at:status==="completed" ? new Date().toISOString() : null
  }).eq("id",id);
  if (error) throw new Error("Could not update this follow-up.");
  await supabase.from("activity_logs").insert({actor_id:user.id,entity_type:"follow_up",entity_id:id,action:"follow_up.status_changed",details:{status}});
  revalidatePath("/follow-ups");
}


export async function createFollowUpFormAction(formData: FormData): Promise<void> {
  await createFollowUpAction(formData);
}

export async function updateFollowUpStatusFormAction(id: string, formData: FormData): Promise<void> {
  await updateFollowUpStatusAction(id, formData);
}
