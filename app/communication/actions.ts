"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const channels = ["whatsapp", "email", "phone", "meeting", "other"];
const directions = ["outbound", "inbound", "internal"];

export async function createCommunicationLogAction(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const clientId = String(formData.get("client_id") ?? "");
  const channel = String(formData.get("channel") ?? "whatsapp");
  const direction = String(formData.get("direction") ?? "outbound");
  const subject = String(formData.get("subject") ?? "").trim().slice(0, 180);
  const message = String(formData.get("message") ?? "").trim().slice(0, 10000);

  if (!clientId || !channels.includes(channel) || !directions.includes(direction) || message.length < 1) {
    redirect("/communication?error=invalid");
  }

  const { error } = await supabase.from("communication_logs").insert({
    client_id: clientId,
    channel,
    direction,
    subject: subject || null,
    message,
    sent_at: direction === "outbound" ? new Date().toISOString() : null,
    created_by: user.id
  });

  if (error) redirect("/communication?error=save");
  await supabase.from("activity_logs").insert({
    actor_id: user.id,
    entity_type: "communication",
    action: "communication.logged",
    details: { client_id: clientId, channel, direction }
  });
  revalidatePath("/communication");
  revalidatePath("/clients/" + clientId);
  redirect("/communication?saved=1");
}
