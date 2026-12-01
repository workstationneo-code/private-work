"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Activity, Bell, CalendarClock, ChevronRight, ClipboardList, ReceiptText, Megaphone, FolderKanban, CalendarDays, FolderOpen, Globe2, Workflow, ChartNoAxesCombined, Search, Contact,
  FileText, LayoutDashboard, LifeBuoy, Menu, MessageCircle, Settings2, Package,
  Users, Wallet, X, MessagesSquare
} from "lucide-react";

type NavigationItem = { href: string; label: string; icon: typeof LayoutDashboard; module?: string };

const groups: { label: string; items: NavigationItem[] }[] = [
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
  { label: "Growth & insight", items: [
    { href: "/marketing", label: "Leads & marketing", icon: Megaphone },
    { href: "/analytics", label: "Business analytics", icon: ChartNoAxesCombined },
    { href: "/search", label: "Global search", icon: Search },
  ]},
  { label: "Projects & resources", items: [
    { href: "/projects", label: "Projects", icon: FolderKanban },
    { href: "/portfolio", label: "Website portfolio", icon: Globe2 },
    { href: "/documents", label: "Documents & files", icon: FolderOpen },
    { href: "/calendar", label: "Team calendar", icon: CalendarDays },
    { href: "/client-portal", label: "Client portal", icon: Contact },
    { href: "/automations", label: "Automations", icon: Workflow },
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

const arabicLabels: Record<string,string> = {
  "Overview":"نظرة عامة","Dashboard":"لوحة التحكم","Relationships":"العلاقات",
  "Clients":"العملاء","Enquiry inbox":"صندوق الاستفسارات","Follow-ups":"المتابعات",
  "Communication":"التواصل","Sales & delivery":"المبيعات والتنفيذ","Sales pipeline":"مسار المبيعات",
  "Proposals & websites":"العروض والمواقع","Service pricing":"تسعير الخدمات","Operations":"العمليات",
  "Tasks":"المهام","Finance & invoices":"المالية والفواتير","Team & service":"الفريق والخدمة",
  "Partner chat":"محادثة الشركاء","Customer support":"دعم العملاء","Activity log":"سجل النشاط",
  "Notifications":"الإشعارات","Workspace settings":"إعدادات مساحة العمل","Workspace":"مساحة العمل",
  "Growth & insight":"النمو والتحليلات","Leads & marketing":"العملاء المحتملون والتسويق","Business analytics":"تحليلات الأعمال","Global search":"بحث شامل","Projects & resources":"المشاريع والموارد","Projects":"المشاريع","Website portfolio":"معرض المواقع","Documents & files":"المستندات والملفات","Team calendar":"تقويم الفريق","Client portal":"بوابة العملاء","Automations":"الأتمتة"
};
export function WorkspaceShell({ children, locale = "en" }: { children: React.ReactNode; locale?: "en" | "ar" }) {
  const label = (value: string) => locale === "ar" ? (arabicLabels[value] ?? value) : value;
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [modules, setModules] = useState<Record<string, boolean>>({ tasks: false, finance: false });
  useEffect(() => {
    let active = true;
    const supabase = createClient();
    supabase.from("workspace_settings").select("settings").eq("id", true).maybeSingle().then(({ data }) => {
      if (active) { const settings = (data?.settings ?? {}) as { modules?: Record<string, boolean> }; setModules(settings.modules ?? {}); }
    });
    return () => { active = false; };
  }, [pathname]);
  const hidden = pathname === "/login" || pathname.startsWith("/setup-required") || pathname.startsWith("/auth/");
  if (hidden) return <>{children}</>;

  const navigation = (
    <>
      <Link href="/" onClick={() => setMobileOpen(false)} className="cf-brand">
        <span className="cf-brand-mark">c</span>
        <span><strong>clientflow</strong><small>{locale === "ar" ? "مساحة عمل VELTRIX" : "VELTRIX WORKSPACE"}</small></span>
      </Link>
      <div className="cf-workspace-chip"><span className="cf-workspace-avatar">V</span><span><b>Veltrix</b><small>{locale === "ar" ? "مساحة عمل مشتركة" : "Shared workspace"}</small></span><ChevronRight size={15}/></div>
      <nav className="cf-nav" aria-label="Main navigation">
        {groups.filter(group => group.items.some(item => !item.module || modules[item.module])).map(group => <section className="cf-nav-group" key={group.label}>
          <p className="cf-nav-label">{label(group.label)}</p>
          {group.items.filter(item => !item.module || modules[item.module]).map(item => {
            const active = item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(item.href + "/");
            const Icon = item.icon;
            return <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className={active ? "cf-nav-link active" : "cf-nav-link"} aria-current={active ? "page" : undefined}>
              <Icon size={17}/><span>{label(item.label)}</span>{active && <i/>}
            </Link>;
          })}
        </section>)}
      </nav>
      <div className="cf-sidebar-bottom">
        <Link href="/settings" onClick={() => setMobileOpen(false)} className={pathname === "/settings" ? "cf-nav-link active" : "cf-nav-link"}><Settings2 size={17}/><span>Workspace settings</span></Link>
        <div className="cf-profile"><span className="cf-profile-avatar">V</span><span><b>{locale === "ar" ? "فريق Veltrix" : "Veltrix team"}</b><small>Beshoy & Omar</small></span></div>
        <p className="cf-private-note">{locale === "ar" ? "مساحة عمل خاصة بالشركاء" : "Private partner workspace"}</p>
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
        <div className="cf-topbar-context"><span>VELTRIX</span><b>{label(groups.flatMap(g=>g.items).find(i => i.href === pathname || (i.href !== "/" && pathname.startsWith(i.href + "/")))?.label ?? (pathname === "/" ? "Dashboard" : "Workspace"))}</b></div>
        <div className="cf-topbar-right"><Link href="/search" className="cf-global-search"><Search size={15}/><span>{locale === "ar" ? "ابحث في مساحة العمل" : "Search your workspace"}</span><kbd>⌘ K</kbd></Link><Link href="/partner-chat" className="cf-topbar-icon" aria-label="Partner chat"><MessagesSquare size={18}/></Link><span className="cf-secure-label"><i/> {locale === "ar" ? "مساحة خاصة" : "Private workspace"}</span><Link href="/notifications" aria-label="Open notifications" className="cf-topbar-icon"><Bell size={18}/></Link></div>
      </header>
      <div className="cf-page">{children}</div>
    </div>
  </div>;
}
