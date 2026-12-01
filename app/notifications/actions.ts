"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function markNotificationRead(formData: FormData) {
 const id=String(formData.get("id")??"");
 if(!id) redirect("/notifications");
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user) redirect("/login");
 await supabase.from("notifications").update({read_at:new Date().toISOString()})
  .eq("id",id).eq("recipient_id",user.id).is("read_at",null);
 revalidatePath("/notifications");
 revalidatePath("/");
 redirect("/notifications");
}
export async function markAllNotificationsRead() {
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user) redirect("/login");
 await supabase.from("notifications").update({read_at:new Date().toISOString()})
  .eq("recipient_id",user.id).is("read_at",null);
 revalidatePath("/notifications");
 revalidatePath("/");
 redirect("/notifications");
}
