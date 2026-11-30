import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Clientflow — Business CRM",
  description: "Private client and business management workspace."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}