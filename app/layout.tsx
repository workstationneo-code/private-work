import type { Metadata } from "next";
import "./globals.css";
import { WorkspaceShell } from "./workspace-shell";

export const metadata: Metadata = {
  applicationName: "Clientflow",
  title: { default: "Clientflow — Business CRM", template: "%s | Clientflow" },
  description: "A private, shared workspace for client relationships, proposals, sales and customer support.",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><WorkspaceShell>{children}</WorkspaceShell></body></html>;
}
