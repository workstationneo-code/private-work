import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import webpush from "web-push";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Subscription = { endpoint: string; keys: { p256dh: string; auth: string } };
type Recipient = {
  id: string;
  email?: string | null;
  whatsapp_phone?: string | null;
  email_enabled: boolean;
  push_enabled: boolean;
  whatsapp_enabled: boolean;
  subscriptions: Subscription[];
};
type Payload = {
  notification: { id: string; title: string; body?: string | null; href?: string | null; category?: string };
  recipient: Recipient;
};

function authorized(request: Request) {
  const expected = process.env.CLIENTFLOW_NOTIFICATION_WEBHOOK_SECRET ?? "";
  const supplied = request.headers.get("x-clientflow-secret") ?? "";
  if (!expected || !supplied) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(supplied);
  return a.length === b.length && timingSafeEqual(a, b);
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char] ?? char));
}

async function sendEmail(recipient: Recipient, title: string, body: string, href: string) {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  if (!apiKey || !senderEmail || !recipient.email) return "skipped";
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": apiKey, "Content-Type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { name: process.env.BREVO_SENDER_NAME || "Clientflow", email: senderEmail },
      to: [{ email: recipient.email }],
      subject: title,
      textContent: body + (href ? "\n\nOpen Clientflow: " + (process.env.NEXT_PUBLIC_APP_URL || "https://clientflow-crm-indol.vercel.app") + href : ""),
      htmlContent: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:28px;color:#292820"><p style="color:#a96143;font-weight:bold;letter-spacing:2px">CLIENTFLOW</p><h2>${escapeHtml(title)}</h2><p>${escapeHtml(body)}</p><a href="${escapeHtml((process.env.NEXT_PUBLIC_APP_URL || "https://clientflow-crm-indol.vercel.app") + href)}" style="display:inline-block;margin-top:16px;padding:12px 18px;background:#a96143;color:white;text-decoration:none;border-radius:9px">Open Clientflow</a></div>`,
    }),
  });
  if (!response.ok) throw new Error("Brevo email delivery failed: " + response.status);
  return "sent";
}

async function sendWhatsApp(recipient: Recipient, title: string, body: string) {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const template = process.env.WHATSAPP_TEMPLATE_NAME;
  if (!token || !phoneId || !template || !recipient.whatsapp_phone) return "skipped";
  const version = process.env.WHATSAPP_API_VERSION || "v23.0";
  const response = await fetch(`https://graph.facebook.com/${version}/${phoneId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: recipient.whatsapp_phone.replace(/\D/g, ""),
      type: "template",
      template: {
        name: template,
        language: { code: process.env.WHATSAPP_TEMPLATE_LANGUAGE || "en_US" },
        components: [{ type: "body", parameters: [{ type: "text", text: title.slice(0, 120) }, { type: "text", text: body.slice(0, 800) }] }],
      },
    }),
  });
  if (!response.ok) throw new Error("WhatsApp delivery failed: " + response.status);
  return "sent";
}

export async function POST(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const payload = await request.json().catch(() => null) as Payload | null;
  if (!payload?.notification?.id || !payload?.recipient?.id) {
    return NextResponse.json({ error: "Invalid notification payload." }, { status: 400 });
  }

  const { notification, recipient } = payload;
  const title = String(notification.title || "Clientflow update").slice(0, 180);
  const body = String(notification.body || "There is a new update in your workspace.").slice(0, 1000);
  const href = typeof notification.href === "string" && notification.href.startsWith("/") ? notification.href : "/notifications";
  const outcomes: string[] = [];

  if (recipient.push_enabled && process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:admin@clientflow-crm.com", process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
    const subscriptions = Array.isArray(recipient.subscriptions) ? recipient.subscriptions : [];
    const results = await Promise.allSettled(subscriptions.map((subscription) => webpush.sendNotification(subscription, JSON.stringify({ id: notification.id, title, body, url: href }))));
    outcomes.push(`push:${results.filter((result) => result.status === "fulfilled").length}/${subscriptions.length}`);
  }
  if (recipient.email_enabled) {
    try { outcomes.push("email:" + await sendEmail(recipient, title, body, href)); }
    catch (error) { console.error("Clientflow email delivery:", error); outcomes.push("email:failed"); }
  }
  if (recipient.whatsapp_enabled) {
    try { outcomes.push("whatsapp:" + await sendWhatsApp(recipient, title, body)); }
    catch (error) { console.error("Clientflow WhatsApp delivery:", error); outcomes.push("whatsapp:failed"); }
  }

  return NextResponse.json({ ok: true, outcomes });
}
