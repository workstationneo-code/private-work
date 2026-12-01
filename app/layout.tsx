import type { Metadata } from "next";
import "./globals.css";
import { WorkspaceShell } from "./workspace-shell";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  applicationName: "Clientflow",
  title: { default: "Clientflow — Business CRM", template: "%s | Clientflow" },
  description: "A private, shared workspace for client relationships, proposals, sales and customer support.",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } }
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  let locale: "en" | "ar" = "en";
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    try {
      const supabase = await createClient();
      const { data } = await supabase.from("workspace_settings").select("settings").eq("id", true).maybeSingle();
      const settings = (data?.settings ?? {}) as { locale?: string };
      locale = settings.locale === "ar" ? "ar" : "en";
    } catch {
      // Keep the public setup/login shell available while the database is configured.
    }
  }
  return <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}><body><WorkspaceShell locale={locale}>{children}</WorkspaceShell></body></html>;
}
