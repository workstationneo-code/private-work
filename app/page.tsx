"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity, ArrowDownRight, ArrowUpRight, Bell, BriefcaseBusiness, CalendarDays,
  Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Command, CreditCard,
  FileText, Filter, FolderKanban, Globe2, LayoutDashboard, LifeBuoy, Menu,
  MessageCircle, MoreHorizontal, Plus, Search, Settings2, Sparkles, Users,
  Wallet, X
} from "lucide-react";

const nav = [
  { label: "Workspace", items: [
    { name: "Overview", icon: LayoutDashboard },
    { name: "Clients", icon: Users, count: "24" },
    { name: "Enquiries", icon: MessageCircle, count: "8" },
    { name: "Proposals & websites", icon: Globe2 },
    { name: "Packages & pricing", icon: CreditCard }
  ]},
  { label: "Manage", items: [
    { name: "Communication", icon: MessageCircle },
    { name: "Follow-ups", icon: CalendarDays, count: "5" },
    { name: "Sales pipeline", icon: Activity },
    { name: "Projects & delivery", icon: FolderKanban },
    { name: "Customer support", icon: LifeBuoy }
  ]},
  { label: "Insights", items: [{ name: "Reports & analytics", icon: BriefcaseBusiness }] }
];

const clients = [
  { initials: "MA", name: "Mariam Adel", company: "Maison Studio", email: "mariam@maison.eg", service: "Website + Marketing", status: "Proposal sent", value: "EGP 42,000", color: "violet" },
  { initials: "OK", name: "Omar Khaled", company: "Khaled Properties", email: "omar@khaled.co", service: "Corporate website", status: "Negotiation", value: "EGP 35,000", color: "blue" },
  { initials: "NS", name: "Nour Samir", company: "Nour Wellness", email: "hello@nourwellness.com", service: "E-commerce", status: "Interested", value: "EGP 28,500", color: "orange" },
  { initials: "YA", name: "Youssef Amin", company: "Amin Automotive", email: "youssef@amin.auto", service: "Website + Care plan", status: "New lead", value: "EGP 19,000", color: "green" }
];

export default function Dashboard() {
  const router = useRouter();
  const [active, setActive] = useState("Overview");
  const [collapsed, setCollapsed] = useState(false);
  const [query, setQuery] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [dark, setDark] = useState(false);
  const filtered = clients.filter(c => (c.name + c.company + c.email).toLowerCase().includes(query.toLowerCase()));

  return (
    <main className={dark ? "app-shell dark" : "app-shell"}>
      <aside className={collapsed ? "sidebar collapsed" : "sidebar"}>
        <div className="brand-row">
          <div className="brand-mark">c</div>
          {!collapsed && <div className="brand-name">clientflow<span>.</span><small>PRIVATE WORKSPACE</small></div>}
          <button className="icon-button collapse-button" onClick={() => setCollapsed(!collapsed)} aria-label="Toggle sidebar"><ChevronLeft size={17}/></button>
        </div>
        <button className="workspace-switch">
          <div className="workspace-avatar">CW</div>
          {!collapsed && <><span><b>Clientflow Workspace</b><small>Omar & Beshoy</small></span><ChevronDown size={15}/></>}
        </button>
        <div className="nav-scroll">
          {nav.map(group => <div className="nav-group" key={group.label}>
            {!collapsed && <div className="nav-label">{group.label}</div>}
            {group.items.map(item => {
              const Icon = item.icon;
              return <button key={item.name} title={collapsed ? item.name : undefined} className={active === item.name ? "nav-item active" : "nav-item"} onClick={() => item.name === "Clients" ? router.push("/clients") : item.name === "Enquiries" ? router.push("/enquiries") : item.name === "Follow-ups" ? router.push("/follow-ups") : setActive(item.name)}>
                <Icon size={18}/>{!collapsed && <><span>{item.name}</span>{item.count && <em>{item.count}</em>}</>}
              </button>;
            })}
          </div>)}
        </div>
        <div className="sidebar-bottom">
          <button className="nav-item" onClick={() => setDark(!dark)}><Settings2 size={18}/>{!collapsed && <span>{dark ? "Light appearance" : "Appearance"}</span>}</button>
          <div className="profile-card">
            <div className="profile-avatar">O</div>
            {!collapsed && <div className="profile-copy"><b>Omar</b><small>Workspace admin</small></div>}
            {!collapsed && <MoreHorizontal size={18} className="muted-icon"/>}
          </div>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><ChevronRight size={14}/><b>{active}</b></div>
          <div className="top-actions">
            <label className="search-box"><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search anything..."/><kbd>⌘ K</kbd></label>
            <button className="icon-button notification-button" aria-label="Notifications"><Bell size={18}/><i/></button>
            <button className="help-button"><CircleHelp size={17}/><span>Help</span></button>
            <div className="top-avatar">O</div>
          </div>
        </header>

        <div className="page-content">
          <div className="welcome-row">
            <div><div className="eyebrow"><span className="live-dot"/> MONDAY, NOVEMBER 30, 2026</div><h1>Good morning, Omar <span>✦</span></h1><p>Here’s what’s happening with your business today.</p></div>
            <button className="primary-button" onClick={() => router.push("/clients")}><Plus size={17}/> New client</button>
          </div>

          <div className="stats-grid">
            <Stat title="Total clients" value="248" change="+12.8%" note="vs. last month" icon={<Users size={18}/>} trend="up"/>
            <Stat title="Active enquiries" value="36" change="+8.2%" note="vs. last month" icon={<MessageCircle size={18}/>} trend="up"/>
            <Stat title="Pipeline value" value="EGP 486K" change="+16.4%" note="vs. last month" icon={<Wallet size={18}/>} trend="up"/>
            <Stat title="Revenue this month" value="EGP 128K" change="-2.4%" note="vs. last month" icon={<Activity size={18}/>} trend="down"/>
          </div>

          <div className="content-grid">
            <section className="panel pipeline-panel">
              <div className="panel-heading"><div><h2>Sales overview</h2><p>Your business performance at a glance</p></div><button className="select-button">Last 30 days <ChevronDown size={14}/></button></div>
              <div className="chart-summary"><div><strong>EGP 128,450</strong><span className="positive"><ArrowUpRight size={14}/> 12.6%</span><small>Total revenue</small></div><div className="chart-legend"><span><i className="legend-blue"/> Revenue</span><span><i className="legend-pale"/> Target</span></div></div>
              <div className="chart-area"><div className="chart-y"><span>150k</span><span>100k</span><span>50k</span><span>0</span></div><div className="chart-plot"><div className="gridline g1"/><div className="gridline g2"/><div className="gridline g3"/><div className="gridline g4"/><svg viewBox="0 0 660 190" preserveAspectRatio="none" role="img" aria-label="Revenue trend chart"><defs><linearGradient id="fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#5278e8" stopOpacity=".22"/><stop offset="100%" stopColor="#5278e8" stopOpacity="0"/></linearGradient></defs><path d="M0 148 C35 142 40 119 82 128 S132 105 165 115 S220 84 248 99 S300 71 330 87 S382 54 412 68 S470 44 495 57 S550 30 578 46 S625 22 660 18 L660 190 L0 190Z" fill="url(#fill)"/><path d="M0 148 C35 142 40 119 82 128 S132 105 165 115 S220 84 248 99 S300 71 330 87 S382 54 412 68 S470 44 495 57 S550 30 578 46 S625 22 660 18" fill="none" stroke="#5278e8" strokeWidth="3" strokeLinecap="round"/></svg><div className="chart-x"><span>Nov 01</span><span>Nov 06</span><span>Nov 11</span><span>Nov 16</span><span>Nov 21</span><span>Nov 26</span><span>Nov 30</span></div></div></div>
            </section>
            <section className="panel activity-panel">
              <div className="panel-heading"><div><h2>Today’s focus</h2><p>Keep your momentum going</p></div><button className="more-button"><MoreHorizontal size={19}/></button></div>
              <div className="focus-list">
                <Focus color="blue" title="Follow up with Maison Studio" sub="Proposal sent · 10:30 AM" tag="High"/>
                <Focus color="orange" title="Review new website enquiry" sub="From SAT Proposal · 11:00 AM" tag="New"/>
                <Focus color="purple" title="Send project update" sub="Khaled Properties · 2:00 PM" tag="Due"/>
              </div>
              <button className="text-link" onClick={() => setActive("Follow-ups")}>View all follow-ups <ArrowUpRight size={15}/></button>
            </section>
          </div>

          <section className="panel clients-panel">
            <div className="panel-heading clients-heading"><div><h2>Recent clients</h2><p>Stay up to date with your latest relationships</p></div><div className="table-actions"><button className="select-button"><Filter size={14}/> Filter</button><button className="outline-button" onClick={() => router.push("/clients")}>View all clients <ArrowUpRight size={14}/></button></div></div>
            <div className="table-wrap"><table><thead><tr><th>CLIENT</th><th>SERVICE</th><th>STATUS</th><th>DEAL VALUE</th><th/></tr></thead><tbody>
              {filtered.map(c => <tr key={c.name}><td><div className="client-cell"><div className={"client-initials "+c.color}>{c.initials}</div><div><b>{c.name}</b><small>{c.company}</small></div></div></td><td>{c.service}</td><td><span className={"status "+c.status.toLowerCase().replaceAll(" ","-")}>{c.status}</span></td><td className="deal-value">{c.value}</td><td><button className="row-more"><MoreHorizontal size={18}/></button></td></tr>)}
              {filtered.length === 0 && <tr><td colSpan={5} className="empty-row">No clients match your search.</td></tr>}
            </tbody></table></div>
          </section>
          <footer className="footer"><span>© 2026 Clientflow CRM</span><span><i className="live-dot"/> All systems operational</span><span>Built for better business.</span></footer>
        </div>
      </section>

      {showNew && <div className="modal-backdrop" onClick={() => setShowNew(false)}><div className="modal" onClick={e => e.stopPropagation()}><div className="modal-head"><div><h2>Add a new client</h2><p>Create a client record in your workspace.</p></div><button className="icon-button" onClick={() => setShowNew(false)}><X size={18}/></button></div><label>Client or business name<input placeholder="e.g. Maison Studio"/></label><label>Email address<input placeholder="name@company.com"/></label><label>Lead source<select defaultValue=""><option value="" disabled>Select a source</option><option>Website enquiry</option><option>WhatsApp</option><option>Referral</option><option>Manual entry</option></select></label><div className="modal-actions"><button className="outline-button" onClick={() => setShowNew(false)}>Cancel</button><button className="primary-button" onClick={() => setShowNew(false)}><Check size={16}/> Save client</button></div><small className="modal-note">Starter interface only — secure database saving will be connected in the next build phase.</small></div></div>}
    </main>
  );
}

function Stat({ title, value, change, note, icon, trend }: { title: string; value: string; change: string; note: string; icon: React.ReactNode; trend: "up" | "down" }) {
  return <div className="stat-card"><div className="stat-top"><span>{title}</span><div className="stat-icon">{icon}</div></div><div className="stat-value">{value}</div><div className="stat-foot"><span className={trend === "up" ? "positive" : "negative"}>{trend === "up" ? <ArrowUpRight size={14}/> : <ArrowDownRight size={14}/>} {change}</span><span>{note}</span></div></div>;
}
function Focus({ color, title, sub, tag }: { color: string; title: string; sub: string; tag: string }) {
  return <div className="focus-item"><div className={"focus-icon "+color}><CalendarDays size={17}/></div><div className="focus-copy"><b>{title}</b><small>{sub}</small></div><span className={"focus-tag "+color}>{tag}</span></div>;
}