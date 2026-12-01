import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Mail, MessageCircle, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { saveNotificationPreferences } from "./actions";
import { PushSetup } from "@/app/notifications/push-setup";

export const dynamic = "force-dynamic";

export default async function NotificationSettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data } = await supabase.from("notification_preferences")
    .select("push_enabled,email_enabled,whatsapp_enabled,whatsapp_phone")
    .eq("user_id", user.id).maybeSingle();

  const preferences = {
    push_enabled: data?.push_enabled ?? true,
    email_enabled: data?.email_enabled ?? true,
    whatsapp_enabled: data?.whatsapp_enabled ?? true,
    whatsapp_phone: data?.whatsapp_phone ?? "",
  };
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
  const emailReady = Boolean(process.env.BREVO_API_KEY && process.env.BREVO_SENDER_EMAIL);
  const whatsappReady = Boolean(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_TEMPLATE_NAME);

  return <main className="min-h-screen bg-[#f7f5f0] px-5 py-8 text-[#292820] md:px-10">
    <div className="mx-auto max-w-4xl">
      <Link href="/notifications" className="mb-7 inline-flex items-center gap-2 text-sm text-slate-500"><ArrowLeft size={16}/> Notifications</Link>
      <header className="mb-7"><div className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-slate-400">Workspace / Preferences</div><h1 className="text-3xl font-bold tracking-tight">Notification settings</h1><p className="mt-2 text-sm text-slate-500">Choose how you and your devices receive important Clientflow updates.</p></header>
      {params.saved && <p className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">Your notification preferences were saved.</p>}
      {params.error === "phone" && <p className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Enter your WhatsApp number in international format, for example +201012345678.</p>}
      {params.error === "save" && <p className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Could not save your settings. Please try again.</p>}

      <div className="mb-5"><PushSetup publicKey={publicKey}/></div>

      <form action={saveNotificationPreferences} className="rounded-2xl border border-[#e9e3da] bg-white p-5 shadow-sm">
        <h2 className="mb-1 font-semibold">Your notification channels</h2>
        <p className="mb-5 text-sm text-slate-500">These preferences apply to your account, not your partner’s account.</p>
        <div className="space-y-3">
          <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-slate-100 bg-[#fbfaf8] p-4">
            <span className="flex gap-3"><Mail size={19} className="mt-0.5 text-[#a96143]"/><span><b className="block text-sm">Email alerts</b><span className="mt-1 block text-xs text-slate-500">Sent to {user.email ?? "your account email"} when the email provider is connected.</span><span className={emailReady ? "mt-2 inline-block text-xs font-semibold text-emerald-700" : "mt-2 inline-block text-xs font-semibold text-amber-700"}>{emailReady ? "Email provider connected" : "Brevo connection required"}</span></span></span>
            <input type="checkbox" name="email_enabled" defaultChecked={preferences.email_enabled} className="mt-1 h-4 w-4 accent-[#a96143]"/>
          </label>
          <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-slate-100 bg-[#fbfaf8] p-4">
            <span className="flex gap-3"><MessageCircle size={19} className="mt-0.5 text-[#a96143]"/><span><b className="block text-sm">WhatsApp alerts</b><span className="mt-1 block text-xs text-slate-500">Requires a WhatsApp Business Cloud API connection and an approved message template.</span><span className={whatsappReady ? "mt-2 inline-block text-xs font-semibold text-emerald-700" : "mt-2 inline-block text-xs font-semibold text-amber-700"}>{whatsappReady ? "WhatsApp provider connected" : "WhatsApp Business setup required"}</span></span></span>
            <input type="checkbox" name="whatsapp_enabled" defaultChecked={preferences.whatsapp_enabled} className="mt-1 h-4 w-4 accent-[#a96143]"/>
          </label>
          <label className="block rounded-xl border border-slate-100 bg-[#fbfaf8] p-4">
            <span className="mb-2 block text-sm font-semibold">WhatsApp number</span>
            <input name="whatsapp_phone" type="tel" defaultValue={preferences.whatsapp_phone} placeholder="+201012345678" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#c88a6c]"/>
            <span className="mt-2 block text-xs text-slate-500">Use international format with + and country code. Your number is visible only to your signed-in account and the notification dispatcher.</span>
          </label>
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
          <p className="flex items-center gap-2 text-xs text-slate-400"><ShieldCheck size={14}/> Both partners manage their own delivery preferences.</p>
          <button type="submit" className="rounded-xl bg-[#a96143] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#914e35]">Save preferences</button>
        </div>
      </form>
      <p className="mt-4 text-xs leading-6 text-slate-400">On iPhone, install Clientflow to your Home Screen before enabling web push. Desktop browsers can receive push alerts without keeping the Clientflow tab open, provided the browser is allowed to run in the background.</p>
    </div>
  </main>;
}
