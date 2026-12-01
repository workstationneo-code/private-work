"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function saveNotificationPreferences(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const phone = String(formData.get("whatsapp_phone") ?? "").trim();
  if (phone && !/^\+[1-9]\d{7,14}$/.test(phone)) {
    redirect("/settings/notifications?error=phone");
  }

  const { error } = await supabase.from("notification_preferences").upsert({
    user_id: user.id,
    push_enabled: formData.get("push_enabled") === "on",
    email_enabled: formData.get("email_enabled") === "on",
    whatsapp_enabled: formData.get("whatsapp_enabled") === "on",
    whatsapp_phone: phone || null,
    updated_at: new Date().toISOString(),
  }, { onConflict: "user_id" });

  if (error) redirect("/settings/notifications?error=save");
  revalidatePath("/settings/notifications");
  redirect("/settings/notifications?saved=1");
}
