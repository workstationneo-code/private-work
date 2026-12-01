"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const moduleKeys = [
  "clients", "enquiries", "proposals", "follow_ups", "communication",
  "partner_chat", "support", "tasks", "finance", "ai", "automations"
] as const;

export async function saveModuleSettings(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: current, error: readError } = await supabase
    .from("workspace_settings")
    .select("settings")
    .eq("id", true)
    .maybeSingle();
  if (readError || !current) {
    redirect("/settings?error=unavailable");
  }

  const previous = (current.settings ?? {}) as Record<string, unknown>;
  const previousModules = (previous.modules ?? {}) as Record<string, boolean>;
  const modules = Object.fromEntries(
    moduleKeys.map((key) => [key, formData.get(key) === "on"])
  );

  // Core CRM modules cannot be disabled from this screen.
  for (const key of ["clients", "enquiries", "proposals", "follow_ups", "communication", "partner_chat", "support"]) {
    modules[key] = true;
  }

  const { error } = await supabase
    .from("workspace_settings")
    .update({
      settings: { ...previous, modules: { ...previousModules, ...modules } },
      updated_by: user.id,
      updated_at: new Date().toISOString()
    })
    .eq("id", true);

  if (error) redirect("/settings?error=save");
  revalidatePath("/settings");
  revalidatePath("/");
  redirect("/settings?saved=1");
}
