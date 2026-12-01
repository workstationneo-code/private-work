import { NextResponse } from "next/server";
import webpush from "web-push";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) return NextResponse.json({ error: "Push service is not configured." }, { status: 503 });
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:admin@clientflow-crm.com", publicKey, privateKey);

  const { data: subscriptions, error } = await supabase.from("push_subscriptions")
    .select("endpoint,p256dh,auth").eq("user_id", user.id);
  if (error) return NextResponse.json({ error: "Could not load your devices." }, { status: 500 });
  if (!subscriptions?.length) return NextResponse.json({ error: "Enable push notifications on this device first." }, { status: 400 });

  const results = await Promise.allSettled(subscriptions.map((subscription) => webpush.sendNotification({
    endpoint: subscription.endpoint,
    keys: { p256dh: subscription.p256dh, auth: subscription.auth },
  }, JSON.stringify({ title: "Clientflow is ready", body: "Push notifications are working on this device.", url: "/notifications" }))));
  const sent = results.filter((result) => result.status === "fulfilled").length;
  if (!sent) return NextResponse.json({ error: "The browser rejected the test notification. Re-enable push and try again." }, { status: 502 });
  return NextResponse.json({ ok: true, sent });
}
