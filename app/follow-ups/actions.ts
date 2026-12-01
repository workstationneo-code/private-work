"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function cairoLocalToIso(value: string): string {
  const [datePart, timePart] = value.split("T");
  const [year, month, day] = (datePart ?? "").split("-").map(Number);
  const [hour, minute] = (timePart ?? "").split(":").map(Number);
  if (![year, month, day, hour, minute].every(Number.isFinite)) throw new Error("Invalid date");
  const localAsUtc = Date.UTC(year, month - 1, day, hour, minute);
  const offsetAt = (timestamp: number) => {
    const part = new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Cairo", timeZoneName: "longOffset" }).formatToParts(new Date(timestamp)).find(item => item.type === "timeZoneName")?.value ?? "GMT+00:00";
    const match = part.match(/GMT([+-])(\\d{2}):(\\d{2})/);
    if (!match) return 0;
    const minutes = Number(match[2]) * 60 + Number(match[3]);
    return match[1] === "-" ? -minutes : minutes;
  };
  let utc = localAsUtc - offsetAt(localAsUtc) * 60_000;
  utc = localAsUtc - offsetAt(utc) * 60_000;
  return new Date(utc).toISOString();
}

async function requireMember() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}

export async function createFollowUpFormAction(formData: FormData): Promise<void> {
  const { supabase, user } = await requireMember();
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim().slice(0, 2000);
  const dueAt = String(formData.get("due_at") ?? "");
  const clientId = String(formData.get("client_id") ?? "");
  const enquiryId = String(formData.get("enquiry_id") ?? "");
  const priority = String(formData.get("priority") ?? "normal");

  if (!title || title.length > 160 || ((!clientId && !enquiryId) || (clientId && enquiryId)) ||
      !dueAt || Number.isNaN(Date.parse(dueAt)) ||
      !["low", "normal", "high", "urgent"].includes(priority)) {
    redirect("/follow-ups?error=invalid");
  }

  const { data, error } = await supabase.from("follow_ups").insert({
    title,
    description: description || null,
    due_at: cairoLocalToIso(dueAt),
    client_id: clientId || null,
    enquiry_id: enquiryId || null,
    priority,
    assigned_to: user.id,
    created_by: user.id
  }).select("id").single();

  if (error || !data) redirect("/follow-ups?error=save");
  await supabase.from("activity_logs").insert({
    actor_id: user.id,
    entity_type: "follow_up",
    entity_id: data.id,
    action: "follow_up.created",
    details: { title, priority, due_at: dueAt }
  });
  revalidatePath("/follow-ups");
  revalidatePath("/");
  redirect("/follow-ups?saved=1");
}

export async function updateFollowUpStatusFormAction(id: string, formData: FormData): Promise<void> {
  const { supabase, user } = await requireMember();
  const status = String(formData.get("status") ?? "");
  if (!["pending", "completed", "snoozed", "cancelled"].includes(status)) redirect("/follow-ups");

  const { error } = await supabase.from("follow_ups").update({
    status,
    completed_at: status === "completed" ? new Date().toISOString() : null
  }).eq("id", id);
  if (error) redirect("/follow-ups?error=update");

  await supabase.from("activity_logs").insert({
    actor_id: user.id,
    entity_type: "follow_up",
    entity_id: id,
    action: "follow_up.status_changed",
    details: { status }
  });
  revalidatePath("/follow-ups");
  revalidatePath("/");
}
