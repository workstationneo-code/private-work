"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient as createSupabaseClient } from "@/lib/supabase/server";

async function requireMember() {
  const supabase = await createSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}

export async function updateEnquiryStatusAction(id: string, formData: FormData): Promise<{error?:string}|void> {
  const { supabase, user } = await requireMember();
  const status = String(formData.get("status") ?? "");
  if (!["new","reviewing","qualified","invalid","archived"].includes(status)) return { error: "Choose a valid enquiry status." };
  const { error } = await supabase.from("enquiries").update({ status, assigned_to: user.id }).eq("id", id).neq("status", "converted");
  if (error) return { error: "Could not update this enquiry. Please try again." };
  await supabase.from("activity_logs").insert({ actor_id:user.id, entity_type:"enquiry", entity_id:id, action:"enquiry.status_changed", details:{status} });
  revalidatePath("/enquiries");
}

export async function convertEnquiryAction(id: string): Promise<{error?:string}|void> {
  const { supabase, user } = await requireMember();
  const { data: enquiry, error: readError } = await supabase.from("enquiries")
    .select("id,source_name,contact_name,email,phone,company_name,message,status,converted_client_id")
    .eq("id",id).maybeSingle();
  if (readError || !enquiry) return { error:"This enquiry could not be found." };
  if (enquiry.converted_client_id) {
    revalidatePath("/enquiries");
    redirect("/clients/" + enquiry.converted_client_id);
  }
  if (!["qualified","reviewing","new"].includes(enquiry.status)) return { error:"Only active enquiries can be converted." };
  const display_name = (enquiry.contact_name || enquiry.company_name || "").trim();
  if (!display_name) return { error:"Add a contact or company name before converting this enquiry." };

  const email = String(enquiry.email ?? "").trim().toLowerCase();
  const phone = String(enquiry.phone ?? "").replace(/[^+\d]/g, "");
  if (email) {
    const { data: match, error: matchError } = await supabase.from("clients").select("id").ilike("email", email).is("archived_at", null).limit(1).maybeSingle();
    if (matchError) return { error:"Could not check for duplicate clients. Please retry." };
    if (match) return { error:"A client with this email already exists. Review the Clients directory before converting." };
  }
  if (phone) {
    const { data: match, error: matchError } = await supabase.from("clients").select("id").eq("phone", phone).is("archived_at", null).limit(1).maybeSingle();
    if (matchError) return { error:"Could not check for duplicate clients. Please retry." };
    if (match) return { error:"A client with this phone number already exists. Review the Clients directory before converting." };
  }

  const { data: client, error: insertError } = await supabase.from("clients").insert({
    display_name,
    company_name: enquiry.company_name || null,
    email: email || null,
    phone: phone || null,
    source: enquiry.source_name,
    lifecycle_stage:"lead",
    currency_code:"EGP",
    created_by:user.id
  }).select("id").single();
  if (insertError || !client) return { error:"Could not create the client. Check workspace database access." };

  const { error: updateError } = await supabase.from("enquiries").update({
    status:"converted", converted_client_id:client.id, assigned_to:user.id
  }).eq("id",id).is("converted_client_id",null);
  if (updateError) {
    await supabase.from("clients").delete().eq("id",client.id);
    return { error:"The enquiry may have been converted by the other partner. Refresh the inbox and check its status." };
  }
  await supabase.from("activity_logs").insert({ actor_id:user.id, entity_type:"enquiry", entity_id:id, action:"enquiry.converted", details:{client_id:client.id} });
  revalidatePath("/enquiries");
  revalidatePath("/clients");
  redirect("/clients/" + client.id);
}


export async function updateEnquiryStatusFormAction(id: string, formData: FormData): Promise<void> {
  await updateEnquiryStatusAction(id, formData);
}

export async function convertEnquiryFormAction(id: string): Promise<void> {
  await convertEnquiryAction(id);
}
