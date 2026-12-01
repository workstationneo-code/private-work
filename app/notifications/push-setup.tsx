"use client";

import { useState } from "react";
import { BellRing, BellOff, LoaderCircle, Send } from "lucide-react";

function decodeBase64Url(value: string) {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
}

export function PushSetup({ publicKey }: { publicKey: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [enabled, setEnabled] = useState(false);

  async function enable() {
    setBusy(true);
    setMessage("");
    try {
      if (!publicKey) throw new Error("Push notifications are not configured yet.");
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        throw new Error("This browser does not support push notifications.");
      }
      const permission = await Notification.requestPermission();
      if (permission !== "granted") throw new Error("Please allow notifications in your browser settings.");
      const registration = await navigator.serviceWorker.register("/sw.js");
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: decodeBase64Url(publicKey),
      });
      const response = await fetch("/api/notifications/push-subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription.toJSON()),
      });
      if (!response.ok) throw new Error((await response.json()).error || "Could not save this device.");
      setEnabled(true);
      setMessage("This device is ready to receive Clientflow alerts.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not enable notifications.");
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setMessage("");
    try {
      const registration = await navigator.serviceWorker.getRegistration("/sw.js");
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription) {
        await fetch("/api/notifications/push-subscription", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        });
        await subscription.unsubscribe();
      }
      setEnabled(false);
      setMessage("Push notifications are disabled on this device.");
    } catch {
      setMessage("Could not disable notifications on this device.");
    } finally {
      setBusy(false);
    }
  }

  async function test() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/notifications/test-push", { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Test notification failed.");
      setMessage("A test notification was sent to this device.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Test notification failed.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="rounded-2xl border border-[#e9e3da] bg-white p-5 shadow-sm">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f8f2eb] text-[#a96143]"><BellRing size={20}/></span>
        <div><h2 className="font-semibold text-[#292820]">Push notifications</h2><p className="mt-1 max-w-xl text-sm text-slate-500">Get alerts on this phone or computer, even when Clientflow is closed. Allow notifications when your browser asks.</p></div>
      </div>
      {enabled && <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">Enabled on this device</span>}
    </div>
    {!publicKey && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Push service keys still need to be configured.</p>}
    <div className="mt-5 flex flex-wrap gap-2">
      <button type="button" disabled={busy || !publicKey} onClick={enable} className="inline-flex items-center gap-2 rounded-xl bg-[#a96143] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
        {busy ? <LoaderCircle size={16} className="animate-spin"/> : <BellRing size={16}/>} Enable on this device
      </button>
      <button type="button" disabled={busy} onClick={test} className="inline-flex items-center gap-2 rounded-xl border border-[#e9e3da] px-4 py-2.5 text-sm font-semibold text-[#76503f] disabled:opacity-50">
        <Send size={15}/> Send test
      </button>
      <button type="button" disabled={busy} onClick={disable} className="inline-flex items-center gap-2 rounded-xl border border-[#e9e3da] px-4 py-2.5 text-sm font-semibold text-slate-500 disabled:opacity-50">
        <BellOff size={15}/> Disable on this device
      </button>
    </div>
    {message && <p aria-live="polite" className="mt-3 text-sm text-slate-600">{message}</p>}
  </div>;
}
