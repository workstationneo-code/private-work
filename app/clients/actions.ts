"use server";

import { revalidatePath } from "next/cache";
import { createClient as createSupabaseClient } from "@/lib/supabase/server";

export async function createClientAction(formData: FormData): Promise<{error?: string} | void> {
  const supabase = await createSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Please sign in again." };

  const display_name = String(formData.get("display_name") ?? "").trim();
  const company_name = String(formData.get("company_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const source = String(formData.get("source") ?? "manual");
  const rawValue = String(formData.get("deal_value") ?? "").trim();

  if (!display_name || display_name.length > 120) return { error: "Enter a valid client or business name." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address." };
  const deal_value = rawValue ? Number(rawValue) : null;
  if (deal_value !== null && (!Number.isFinite(deal_value) || deal_value < 0)) return { error: "Deal value must be a positive number." };

  const { error } = await supabase.from("clients").insert({
    display_name, company_name: company_name || null, email: email || null,
    phone: phone || null, source, deal_value, currency_code: "EGP",
    created_by: user.id
  });
  if (error) return { error: error.code === "23505" ? "This client may already exist." : "Could not save this client. Verify workspace access and database setup." };
  revalidatePath("/clients");
  revalidatePath("/");
}
