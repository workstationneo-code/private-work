import type { Metadata } from "next";
import "./globals.css";
import { WorkspaceShell } from "./workspace-shell";
import { cookies } from "next/headers";

export const metadata: Metadata = {
  applicationName: "Clientflow",
  title: { default: "Clientflow — Business CRM", template: "%s | Clientflow" },
  description: "A private, shared workspace for client relationships, proposals, sales and customer support.",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } }
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const cookieStore = await cookies();
  const locale = cookieStore.get("clientflow_locale")?.value === "ar" ? "ar" : "en";
  return <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}><body><WorkspaceShell locale={locale}>{children}</WorkspaceShell></body></html>;
}
