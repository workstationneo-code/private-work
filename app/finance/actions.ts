"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const currencies = ["EGP", "USD", "EUR", "GBP", "SAR", "AED", "SYP"];
async function member() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}

export async function createInvoiceAction(formData: FormData) {
  const { supabase, user } = await member();
  const client_id = String(formData.get("client_id") ?? "");
  const invoice_number = String(formData.get("invoice_number") ?? "").trim().slice(0, 80);
  const currency_code = String(formData.get("currency_code") ?? "EGP");
  const subtotal = Number(formData.get("subtotal") ?? 0);
  const tax_amount = Number(formData.get("tax_amount") ?? 0);
  const issued_at = String(formData.get("issued_at") ?? "") || null;
  const due_at = String(formData.get("due_at") ?? "") || null;
  if (!client_id || !invoice_number || !currencies.includes(currency_code) ||
      !Number.isFinite(subtotal) || subtotal < 0 || !Number.isFinite(tax_amount) || tax_amount < 0) redirect("/finance?error=invalid");
  const total = subtotal + tax_amount;
  const { data, error } = await supabase.from("invoices").insert({
    client_id, invoice_number, currency_code, subtotal, tax_amount, total,
    status: "draft", issued_at, due_at, created_by: user.id
  }).select("id").single();
  if (error || !data) redirect("/finance?error=save");
  await supabase.from("activity_logs").insert({
    actor_id: user.id, entity_type: "invoice", entity_id: data.id,
    action: "invoice.created", details: { invoice_number, total, currency_code }
  });
  revalidatePath("/finance");
  redirect("/finance?saved=1");
}

export async function recordInvoicePaymentAction(invoiceId: string, formData: FormData) {
  const { supabase, user } = await member();
  const amount = Number(formData.get("amount") ?? 0);
  const method = String(formData.get("method") ?? "bank_transfer").slice(0, 60);
  const reference = String(formData.get("reference") ?? "").trim().slice(0, 180);
  if (!Number.isFinite(amount) || amount <= 0) redirect("/finance?error=payment");
  const { data: invoice, error: invoiceError } = await supabase.from("invoices")
    .select("total,currency_code,status,invoice_number").eq("id", invoiceId).maybeSingle();
  if (invoiceError || !invoice || ["void","paid"].includes(invoice.status)) redirect("/finance?error=payment");
  const { data: payments, error: paymentsError } = await supabase.from("invoice_payments")
    .select("amount").eq("invoice_id", invoiceId);
  if (paymentsError) redirect("/finance?error=payment");
  const paid = (payments ?? []).reduce((sum, item) => sum + Number(item.amount), 0);
  if (paid + amount > Number(invoice.total) + 0.01) redirect("/finance?error=overpayment");
  const { error } = await supabase.from("invoice_payments").insert({
    invoice_id: invoiceId, amount, currency_code: invoice.currency_code,
    method, reference: reference || null, created_by: user.id
  });
  if (error) redirect("/finance?error=payment");
  const nextPaid = paid + amount;
  const status = nextPaid >= Number(invoice.total) ? "paid" : "partially_paid";
  await supabase.from("invoices").update({ status, updated_at: new Date().toISOString() }).eq("id", invoiceId);
  await supabase.from("activity_logs").insert({
    actor_id: user.id, entity_type: "invoice", entity_id: invoiceId,
    action: "invoice.payment_recorded", details: { amount, method, status }
  });
  revalidatePath("/finance");
  redirect("/finance?saved=payment");
}

export async function updateInvoiceStatusAction(invoiceId: string, formData: FormData) {
  const { supabase, user } = await member();
  const status = String(formData.get("status") ?? "");
  if (!["sent", "void"].includes(status)) redirect("/finance");
  const { data: invoice, error: readError } = await supabase.from("invoices")
    .select("status,invoice_number").eq("id", invoiceId).maybeSingle();
  if (readError || !invoice || ["paid", "void"].includes(invoice.status)) redirect("/finance?error=update");
  if (status === "void") {
    const { data: payments, error } = await supabase.from("invoice_payments").select("amount").eq("invoice_id", invoiceId);
    if (error || (payments ?? []).some(payment => Number(payment.amount) > 0)) redirect("/finance?error=void");
  }
  const { error } = await supabase.from("invoices").update({ status, updated_at: new Date().toISOString() }).eq("id", invoiceId);
  if (error) redirect("/finance?error=update");
  await supabase.from("activity_logs").insert({
    actor_id: user.id, entity_type: "invoice", entity_id: invoiceId,
    action: "invoice.status_changed", details: { status, invoice_number: invoice.invoice_number }
  });
  revalidatePath("/finance");
}
