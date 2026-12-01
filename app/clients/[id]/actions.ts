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

export async function updateClientAction(id: string, formData: FormData): Promise<{ error?: string } | void> {
  const { supabase, user } = await requireMember();
  const display_name = String(formData.get("display_name") ?? "").trim();
  const company_name = String(formData.get("company_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const website_url = String(formData.get("website_url") ?? "").trim();
  const lifecycle_stage = String(formData.get("lifecycle_stage") ?? "lead");
  const rawValue = String(formData.get("deal_value") ?? "").trim();
  const deal_value = rawValue ? Number(rawValue) : null;

  if (!display_name || display_name.length > 120) return { error: "Enter a valid client or business name." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address." };
  if (website_url && !/^https?:\/\//i.test(website_url)) return { error: "Website URL must start with http:// or https://." };
  if (deal_value !== null && (!Number.isFinite(deal_value) || deal_value < 0)) return { error: "Deal value must be zero or greater." };
  if (!["lead", "prospect", "client", "inactive"].includes(lifecycle_stage)) return { error: "Choose a valid client stage." };

  const { error } = await supabase.from("clients").update({
    display_name, company_name: company_name || null, email: email || null,
    phone: phone || null, website_url: website_url || null, lifecycle_stage, deal_value
  }).eq("id", id).is("archived_at", null);
  if (error) return { error: "Could not update this client. Please check the database setup and try again." };
  await supabase.from("activity_logs").insert({ actor_id: user.id, entity_type: "client", entity_id: id, action: "client.updated", details: { display_name } });
  revalidatePath("/clients");
  revalidatePath("/clients/" + id);
}

export async function addClientNoteAction(id: string, formData: FormData): Promise<{ error?: string } | void> {
  const { supabase, user } = await requireMember();
  const body = String(formData.get("body") ?? "").trim();
  if (!body || body.length > 5000) return { error: "Write a note of up to 5,000 characters." };
  const { error } = await supabase.from("client_notes").insert({ client_id: id, body, created_by: user.id });
  if (error) return { error: "Could not save the note. Please try again." };
  await supabase.from("activity_logs").insert({ actor_id: user.id, entity_type: "client", entity_id: id, action: "client.note_added" });
  revalidatePath("/clients/" + id);
}

export async function archiveClientAction(id: string, _formData?: FormData): Promise<{ error?: string } | void> {
  const { supabase, user } = await requireMember();
  const { error } = await supabase.from("clients").update({ archived_at: new Date().toISOString(), lifecycle_stage: "archived" }).eq("id", id).is("archived_at", null);
  if (error) return { error: "Could not archive this client. Please try again." };
  await supabase.from("activity_logs").insert({ actor_id: user.id, entity_type: "client", entity_id: id, action: "client.archived" });
  revalidatePath("/clients");
  redirect("/clients");
}

export async function addClientContactAction(id: string, formData: FormData): Promise<{ error?: string } | void> {
  const { supabase, user } = await requireMember();
  const full_name = String(formData.get("full_name") ?? "").trim();
  const job_title = String(formData.get("job_title") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const whatsapp_phone = String(formData.get("whatsapp_phone") ?? "").trim();
  if (!full_name || full_name.length > 120) return { error: "Enter a contact name (up to 120 characters)." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid contact email." };
  const { error } = await supabase.from("client_contacts").insert({
    client_id: id, full_name, job_title: job_title || null,
    email: email || null, phone: phone || null, whatsapp_phone: whatsapp_phone || null
  });
  if (error) return { error: "Could not add this contact. Please try again." };
  await supabase.from("activity_logs").insert({ actor_id: user.id, entity_type: "client", entity_id: id, action: "client.contact_added", details: { full_name } });
  revalidatePath("/clients/" + id);
}

export async function deleteClientContactAction(id: string, contactId: string, _formData?: FormData): Promise<void> {
  const { supabase, user } = await requireMember();
  const { error } = await supabase.from("client_contacts").delete().eq("id", contactId).eq("client_id", id);
  if (error) throw new Error("Could not remove this contact.");
  await supabase.from("activity_logs").insert({ actor_id: user.id, entity_type: "client", entity_id: id, action: "client.contact_removed" });
  revalidatePath("/clients/" + id);
}


export async function addCommunicationLogAction(id: string, formData: FormData): Promise<{ error?: string } | void> {
  const { supabase, user } = await requireMember();
  const channel = String(formData.get("channel") ?? "whatsapp");
  const direction = String(formData.get("direction") ?? "outbound");
  const subject = String(formData.get("subject") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  if (!["whatsapp", "email", "phone", "meeting", "other"].includes(channel)) return { error: "Choose a valid communication channel." };
  if (!["outbound", "inbound", "internal"].includes(direction)) return { error: "Choose a valid communication direction." };
  if (!message || message.length > 10000) return { error: "Add a message or call summary (up to 10,000 characters)." };
  const { error } = await supabase.from("communication_logs").insert({
    client_id: id, channel, direction, subject: subject || null, message, sent_at: direction === "outbound" ? new Date().toISOString() : null, created_by: user.id
  });
  if (error) return { error: "Could not save this communication. Please try again." };
  await supabase.from("activity_logs").insert({ actor_id: user.id, entity_type: "client", entity_id: id, action: "client.communication_logged", details: { channel, direction } });
  revalidatePath("/clients/" + id);
}


export async function archiveClientFormAction(id: string, formData: FormData): Promise<void> {
  await archiveClientAction(id, formData);
}
