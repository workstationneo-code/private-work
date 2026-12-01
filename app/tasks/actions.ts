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
    const match = part.match(/GMT([+-])(\d{2}):(\d{2})/);
    if (!match) return 0;
    const minutes = Number(match[2]) * 60 + Number(match[3]);
    return match[1] === "-" ? -minutes : minutes;
  };
  let utc = localAsUtc - offsetAt(localAsUtc) * 60_000;
  utc = localAsUtc - offsetAt(utc) * 60_000;
  return new Date(utc).toISOString();
}

async function member() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}

export async function createTaskAction(formData: FormData) {
  const { supabase, user } = await member();
  const title = String(formData.get("title") ?? "").trim().slice(0, 180);
  const description = String(formData.get("description") ?? "").trim().slice(0, 3000);
  const client_id = String(formData.get("client_id") ?? "") || null;
  const priority = String(formData.get("priority") ?? "normal");
  const due_at = String(formData.get("due_at") ?? "");
  if (!title || !["low","normal","high","urgent"].includes(priority) || (due_at && Number.isNaN(Date.parse(due_at)))) redirect("/tasks?error=invalid");
  const { data, error } = await supabase.from("tasks").insert({
    title, description: description || null, client_id, priority,
    due_at: due_at ? cairoLocalToIso(due_at) : null,
    status: "todo", assigned_to: user.id, created_by: user.id
  }).select("id").single();
  if (error || !data) redirect("/tasks?error=save");
  await supabase.from("activity_logs").insert({
    actor_id: user.id, entity_type: "task", entity_id: data.id,
    action: "task.created", details: { title, priority }
  });
  revalidatePath("/tasks");
  revalidatePath("/");
  redirect("/tasks?saved=1");
}

export async function updateTaskAction(id: string, formData: FormData) {
  const { supabase, user } = await member();
  const status = String(formData.get("status") ?? "");
  if (!["todo","in_progress","blocked","done","cancelled"].includes(status)) redirect("/tasks");
  const { error } = await supabase.from("tasks").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) redirect("/tasks?error=update");
  await supabase.from("activity_logs").insert({
    actor_id: user.id, entity_type: "task", entity_id: id,
    action: "task.status_changed", details: { status }
  });
  revalidatePath("/tasks");
  revalidatePath("/");
}
