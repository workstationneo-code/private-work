"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function createSupportTicketAction(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const subject = String(formData.get("subject") ?? "").trim().slice(0, 180);
  const description = String(formData.get("description") ?? "").trim().slice(0, 4000);
  const client_id = String(formData.get("client_id") ?? "") || null;
  const priority = String(formData.get("priority") ?? "normal");
  if (!subject || !["low", "normal", "high", "urgent"].includes(priority)) redirect("/support?error=invalid");
  const { data: ticket, error } = await supabase.from("support_tickets")
    .insert({ subject, description: description || null, client_id, priority, created_by: user.id })
    .select("id").single();
  if (error || !ticket) redirect("/support?error=save");
  await supabase.from("activity_logs").insert({
    actor_id: user.id, entity_type: "support_ticket", entity_id: ticket.id,
    action: "support_ticket.created", details: { subject, priority }
  });
  revalidatePath("/support");
  revalidatePath("/");
}

export async function updateSupportTicketAction(id: string, formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const status = String(formData.get("status") ?? "");
  if (!["open", "in_progress", "waiting", "resolved", "closed"].includes(status)) redirect("/support");
  const { error } = await supabase.from("support_tickets")
    .update({ status, resolved_at: status === "resolved" ? new Date().toISOString() : null, assigned_to: user.id, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) redirect("/support?error=update");
  await supabase.from("activity_logs").insert({
    actor_id: user.id, entity_type: "support_ticket", entity_id: id,
    action: "support_ticket.status_changed", details: { status }
  });
  revalidatePath("/support");
  revalidatePath("/");
}
