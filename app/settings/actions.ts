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

export async function saveRegionalSettings(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const locale = formData.get("locale") === "ar" ? "ar" : "en";
  const allowedTimezones = ["Africa/Cairo","UTC","Europe/London","Asia/Riyadh","Asia/Dubai"];
  const requestedTimezone = String(formData.get("timezone") ?? "Africa/Cairo");
  const timezone = allowedTimezones.includes(requestedTimezone) ? requestedTimezone : "Africa/Cairo";
  const allowedCurrencies = ["EGP","USD","EUR","GBP","SAR","AED","SYP"];
  const requestedCurrency = String(formData.get("default_currency") ?? "EGP");
  const default_currency = allowedCurrencies.includes(requestedCurrency) ? requestedCurrency : "EGP";

  const { data: current, error: readError } = await supabase
    .from("workspace_settings").select("settings").eq("id", true).maybeSingle();
  if (readError || !current) redirect("/settings?error=unavailable");

  const previous = (current.settings ?? {}) as Record<string, unknown>;
  const { error } = await supabase.from("workspace_settings").update({
    settings: { ...previous, locale, timezone, default_currency },
    updated_by: user.id,
    updated_at: new Date().toISOString()
  }).eq("id", true);
  if (error) redirect("/settings?error=regional");

  const { cookies } = await import("next/headers");
  const cookieStore = await cookies();
  cookieStore.set("clientflow_locale", locale, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
    path: "/", maxAge: 60 * 60 * 24 * 365
  });
  revalidatePath("/", "layout");
  redirect("/settings?saved=regional");
}
