"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const stages = ["new", "qualified", "proposal", "negotiation", "won", "lost"];
const currencies = ["EGP", "USD", "EUR", "GBP", "SAR", "AED", "SYP"];

async function member() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}

export async function createDealAction(formData: FormData) {
  const { supabase, user } = await member();
  const client_id = String(formData.get("client_id") ?? "");
  const title = String(formData.get("title") ?? "").trim().slice(0, 160);
  const amount = Number(formData.get("amount") ?? 0);
  const stage = String(formData.get("stage") ?? "new");
  const probability = Number(formData.get("probability") ?? 10);
  const currency_code = String(formData.get("currency_code") ?? "EGP");
  const rawCloseDate = String(formData.get("expected_close_date") ?? "");
  if (!client_id || !title || !Number.isFinite(amount) || amount < 0 ||
      !Number.isInteger(probability) || probability < 0 || probability > 100 ||
      !stages.includes(stage) || !currencies.includes(currency_code)) redirect("/pipeline?error=invalid");
  const { data, error } = await supabase.from("sales_deals").insert({
    client_id, title, amount, currency_code, stage, probability,
    expected_close_date: rawCloseDate || null, created_by: user.id, owner_id: user.id
  }).select("id").single();
  if (error || !data) redirect("/pipeline?error=save");
  await supabase.from("activity_logs").insert({
    actor_id: user.id, entity_type: "sales_deal", entity_id: data.id,
    action: "sales_deal.created", details: { title, stage, amount, currency_code }
  });
  revalidatePath("/pipeline");
  revalidatePath("/");
  redirect("/pipeline?saved=1");
}

export async function updateDealStageAction(id: string, formData: FormData) {
  const { supabase, user } = await member();
  const stage = String(formData.get("stage") ?? "");
  if (!stages.includes(stage)) redirect("/pipeline?error=invalid");
  const { error } = await supabase.from("sales_deals").update({ stage, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) redirect("/pipeline?error=update");
  await supabase.from("activity_logs").insert({
    actor_id: user.id, entity_type: "sales_deal", entity_id: id,
    action: "sales_deal.stage_changed", details: { stage }
  });
  revalidatePath("/pipeline");
  revalidatePath("/");
}
