"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Activity, Bell, CalendarClock, ChevronRight, ClipboardList, ReceiptText,
  FileText, LayoutDashboard, LifeBuoy, Menu, MessageCircle, Settings2, Package,
  Users, Wallet, X, MessagesSquare
} from "lucide-react";

const groups = [
  { label: "Overview", items: [{ href: "/", label: "Dashboard", icon: LayoutDashboard }] },
  { label: "Relationships", items: [
    { href: "/clients", label: "Clients", icon: Users },
    { href: "/enquiries", label: "Enquiry inbox", icon: MessageCircle },
    { href: "/follow-ups", label: "Follow-ups", icon: CalendarClock },
    { href: "/communication", label: "Communication", icon: MessagesSquare },
  ]},
  { label: "Sales & delivery", items: [
    { href: "/pipeline", label: "Sales pipeline", icon: Wallet },
    { href: "/proposals", label: "Proposals & websites", icon: FileText },
    { href: "/packages", label: "Service pricing", icon: Package },
  ]},
  { label: "Operations", items: [
    { href: "/tasks", label: "Tasks", icon: ClipboardList, module: "tasks" },
    { href: "/finance", label: "Finance & invoices", icon: ReceiptText, module: "finance" },
  ]},
  { label: "Team & service", items: [
    { href: "/partner-chat", label: "Partner chat", icon: MessageCircle },
    { href: "/support", label: "Customer support", icon: LifeBuoy },
    { href: "/activity", label: "Activity log", icon: Activity },
    { href: "/notifications", label: "Notifications", icon: Bell },
  ]},
];

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [modules, setModules] = useState<Record<string, boolean>>({ tasks: false, finance: false });
  const searchParams = useSearchParams();
  useEffect(() => {
    let active = true;
    const supabase = createClient();
    supabase.from("workspace_settings").select("settings").eq("id", true).maybeSingle().then(({ data }) => {
      if (active) { const settings = (data?.settings ?? {}) as { modules?: Record<string, boolean> }; setModules(settings.modules ?? {}); }
    });
    return () => { active = false; };
  }, [pathname, searchParams.toString()]);
  const [modules, setModules] = useState<Record<string, boolean>>({ tasks: false, finance: false });
  const searchParams = useSearchParams();
  useEffect(() => {
    let active = true;
    const supabase = createClient();
    supabase.from("workspace_settings").select("settings").eq("id", true).maybeSingle().then(({ data }) => {
      if (active) { const settings = (data?.settings ?? {}) as { modules?: Record<string, boolean> }; setModules(settings.modules ?? {}); }
    });
    return () => { active = false; };
  }, [pathname, searchParams.toString()]);
  const hidden = pathname === "/login" || pathname.startsWith("/setup-required") || pathname.startsWith("/auth/");
  if (hidden) return <>{children}</>;

  const navigation = (
    <>
      <Link href="/" onClick={() => setMobileOpen(false)} className="cf-brand">
        <span className="cf-brand-mark">c</span>
        <span><strong>clientflow</strong><small>VELTRIX WORKSPACE</small></span>
      </Link>
      <div className="cf-workspace-chip"><span className="cf-workspace-avatar">V</span><span><b>Veltrix</b><small>Shared workspace</small></span><ChevronRight size={15}/></div>
      <nav className="cf-nav" aria-label="Main navigation">
        {groups.map(group => <section className="cf-nav-group" key={group.label}>
          <p className="cf-nav-label">{group.label}</p>
          {group.items.filter(item => !item.module || modules[item.module]).map(item => {
            const active = item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(item.href + "/");
            const Icon = item.icon;
            return <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className={active ? "cf-nav-link active" : "cf-nav-link"} aria-current={active ? "page" : undefined}>
              <Icon size={17}/><span>{item.label}</span>{active && <i/>}
            </Link>;
          })}
        </section>)}
      </nav>
      <div className="cf-sidebar-bottom">
        <Link href="/settings" onClick={() => setMobileOpen(false)} className={pathname === "/settings" ? "cf-nav-link active" : "cf-nav-link"}><Settings2 size={17}/><span>Workspace settings</span></Link>
        <div className="cf-profile"><span className="cf-profile-avatar">V</span><span><b>Veltrix team</b><small>Beshoy & Omar</small></span></div>
        <p className="cf-private-note">Private partner workspace</p>
      </div>
    </>
  );

  return <div className="cf-app">
    <aside className="cf-sidebar">{navigation}</aside>
    {mobileOpen && <button className="cf-mobile-scrim" aria-label="Close navigation" onClick={() => setMobileOpen(false)}/>}
    <aside className={mobileOpen ? "cf-mobile-sidebar open" : "cf-mobile-sidebar"}>
      <button className="cf-mobile-close" aria-label="Close menu" onClick={() => setMobileOpen(false)}><X size={20}/></button>
      {navigation}
    </aside>
    <div className="cf-main">
      <header className="cf-topbar">
        <button className="cf-menu-button" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={20}/></button>
        <div className="cf-topbar-context"><span>VELTRIX</span><b>{groups.flatMap(g=>g.items).find(i => i.href === pathname || (i.href !== "/" && pathname.startsWith(i.href + "/")))?.label ?? (pathname === "/" ? "Dashboard" : "Workspace")}</b></div>
        <div className="cf-topbar-right"><span className="cf-secure-label"><i/> Private workspace</span><Link href="/notifications" aria-label="Open notifications" className="cf-topbar-icon"><Bell size={18}/></Link></div>
      </header>
      <div className="cf-page">{children}</div>
    </div>
  </div>;
}
