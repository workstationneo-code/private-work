"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const currencies = ["EGP", "USD", "EUR", "GBP", "SAR", "AED", "SYP"];
const categories = ["website", "marketing", "care", "custom"];

async function member() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}

function readPackage(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim().slice(0, 140);
  const category = String(formData.get("category") ?? "website");
  const description = String(formData.get("description") ?? "").trim().slice(0, 2000);
  const currency_code = String(formData.get("currency_code") ?? "EGP");
  const price = Number(formData.get("price") ?? 0);
  const rawCost = String(formData.get("cost_price") ?? "").trim();
  const cost_price = rawCost ? Number(rawCost) : null;
  if (!name || !categories.includes(category) || !currencies.includes(currency_code) ||
      !Number.isFinite(price) || price < 0 ||
      (cost_price !== null && (!Number.isFinite(cost_price) || cost_price < 0))) return null;
  return { name, category, description: description || null, currency_code, price, cost_price };
}

export async function createPackageAction(formData: FormData) {
  const { supabase, user } = await member();
  const values = readPackage(formData);
  if (!values) redirect("/packages?error=invalid");
  const { data, error } = await supabase.from("service_packages")
    .insert({ ...values, created_by: user.id })
    .select("id").single();
  if (error || !data) redirect("/packages?error=save");
  await supabase.from("activity_logs").insert({
    actor_id: user.id, entity_type: "service_package", entity_id: data.id,
    action: "service_package.created", details: { name: values.name, price: values.price, currency_code: values.currency_code }
  });
  revalidatePath("/packages");
  redirect("/packages?saved=1");
}

export async function updatePackageAction(id: string, formData: FormData) {
  const { supabase, user } = await member();
  const values = readPackage(formData);
  if (!values) redirect("/packages?error=invalid");
  const is_active = formData.get("is_active") === "on";
  const { error } = await supabase.from("service_packages").update({
    ...values, is_active, updated_at: new Date().toISOString()
  }).eq("id", id);
  if (error) redirect("/packages?error=update");
  await supabase.from("activity_logs").insert({
    actor_id: user.id, entity_type: "service_package", entity_id: id,
    action: "service_package.updated", details: { name: values.name, price: values.price, currency_code: values.currency_code, is_active }
  });
  revalidatePath("/packages");
  revalidatePath("/proposals");
  redirect("/packages?saved=1");
}
