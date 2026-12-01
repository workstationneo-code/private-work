"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function createDealAction(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const client_id = String(formData.get("client_id") ?? "");
  const title = String(formData.get("title") ?? "").trim().slice(0,160);
  const amount = Number(formData.get("amount") ?? 0);
  const stage = String(formData.get("stage") ?? "new");
  const probability = Number(formData.get("probability") ?? 10);
  if (!client_id || !title || !Number.isFinite(amount) || amount < 0 || !Number.isInteger(probability) || probability < 0 || probability > 100) redirect("/pipeline?error=invalid");
  const { error } = await supabase.from("sales_deals").insert({ client_id,title,amount,currency_code:"EGP",stage,probability,created_by:user.id,owner_id:user.id });
  if (error) redirect("/pipeline?error=save");
  revalidatePath("/pipeline"); revalidatePath("/");
  redirect("/pipeline");
}
