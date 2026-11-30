import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

function clean(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const result = value.trim();
  return result ? result.slice(0, max) : null;
}

export async function POST(request: Request) {
  const secret = process.env.ENQUIRY_WEBHOOK_SECRET;
  const supplied = request.headers.get("x-clientflow-webhook-secret");
  if (!secret || !supplied || supplied !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let payload: Record<string, unknown>;
  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > 65536) {
      return NextResponse.json({ error: "Payload too large" }, { status: 413 });
    }
    payload = JSON.parse(rawBody);
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new Error("Invalid body");
  } catch {
    return NextResponse.json({ error: "Send a valid JSON object" }, { status: 400 });
  }

  const source_name = clean(payload.source_name, 100);
  if (!source_name) return NextResponse.json({ error: "source_name is required" }, { status: 400 });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json({ error: "Webhook storage is not configured" }, { status: 503 });
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
  const source_external_id = clean(payload.source_external_id, 200);
  const record = {
    source_name,
    source_external_id,
    contact_name: clean(payload.contact_name, 160),
    email: clean(payload.email, 254)?.toLowerCase() ?? null,
    phone: clean(payload.phone, 60),
    company_name: clean(payload.company_name, 180),
    message: clean(payload.message, 10000),
    source_payload: payload,
    status: "new"
  };

  if (record.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.email)) {
    return NextResponse.json({ error: "email is invalid" }, { status: 400 });
  }

  const { data, error } = await supabase.from("enquiries").insert(record).select("id").single();
  if (error?.code === "23505" && source_external_id) {
    const { data: existing } = await supabase.from("enquiries").select("id,status").eq("source_name", source_name).eq("source_external_id", source_external_id).maybeSingle();
    if (existing) return NextResponse.json({ received: true, duplicate: true, enquiry_id: existing.id, status: existing.status });
  }
  if (error || !data) return NextResponse.json({ error: "Could not save enquiry" }, { status: 500 });
  return NextResponse.json({ received: true, duplicate: false, enquiry_id: data.id }, { status: 201 });
}
