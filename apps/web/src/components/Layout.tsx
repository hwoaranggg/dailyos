import { BarChart3, BriefcaseBusiness, CircleDollarSign, HeartPulse, LayoutDashboard, Moon, Salad, Settings, Sun, Users } from "lucide-react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { cn } from "./ui";

const nav = [
  { to: "/", label: "Сегодня", icon: LayoutDashboard }, { to: "/food", label: "Питание", icon: Salad },
  { to: "/crm", label: "Клиенты", icon: Users }, { to: "/work", label: "Работа", icon: BriefcaseBusiness },
  { to: "/money", label: "Деньги", icon: CircleDollarSign }, { to: "/routine", label: "Режим", icon: HeartPulse }
];

export function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [dark, setDark] = useState(() => localStorage.getItem("dailyos-theme") === "dark" || (!localStorage.getItem("dailyos-theme") && matchMedia("(prefers-color-scheme: dark)").matches));
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("dailyos-theme", dark ? "dark" : "light");
    window.Telegram?.WebApp?.setHeaderColor?.(dark ? "#0b0d10" : "#f6f7f8");
    window.Telegram?.WebApp?.setBackgroundColor?.(dark ? "#0b0d10" : "#f6f7f8");
  }, [dark]);
  return <div className="min-h-dvh bg-[#f6f7f8] text-slate-950 transition-colors dark:bg-ink-950 dark:text-slate-50">
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200 bg-white px-4 py-6 dark:border-white/8 dark:bg-ink-900 lg:block">
      <button onClick={() => navigate("/")} className="mb-9 flex items-center gap-3 px-2"><span className="grid h-9 w-9 place-items-center rounded-xl bg-ink-950 text-sm font-black text-white dark:bg-brand-500 dark:text-ink-950">D</span><span className="text-xl font-extrabold tracking-tight">DailyOS</span></button>
      <nav className="space-y-1">{nav.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => cn("flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition", isActive ? "bg-slate-100 text-slate-950 dark:bg-white/8 dark:text-white" : "text-slate-500 hover:bg-slate-50 dark:hover:bg-white/5")}><Icon size={19} />{label}</NavLink>)}</nav>
      <div className="absolute bottom-5 left-4 right-4 flex gap-2"><button onClick={() => navigate("/settings")} className="flex flex-1 items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5"><Settings size={18} /> Настройки</button><button aria-label="Тема" onClick={() => setDark(!dark)} className="rounded-xl p-2.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5">{dark ? <Sun size={18} /> : <Moon size={18} />}</button></div>
    </aside>
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/70 bg-[#f6f7f8]/90 px-4 backdrop-blur-xl dark:border-white/5 dark:bg-ink-950/90 lg:hidden">
      <button onClick={() => navigate("/")} className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-xl bg-ink-950 text-xs font-black text-white dark:bg-brand-500 dark:text-ink-950">D</span><span className="font-extrabold tracking-tight">DailyOS</span></button>
      <div className="flex gap-1"><button aria-label="Тема" onClick={() => setDark(!dark)} className="rounded-xl p-2.5 text-slate-500">{dark ? <Sun size={19} /> : <Moon size={19} />}</button><button aria-label="Настройки" onClick={() => navigate("/settings")} className="rounded-xl p-2.5 text-slate-500"><Settings size={19} /></button></div>
    </header>
    <main className="mx-auto max-w-7xl px-4 pb-28 pt-5 sm:px-6 lg:ml-64 lg:px-8 lg:pb-10 lg:pt-8"><Outlet /></main>
    <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-slate-200 bg-white/95 px-1 pb-[max(.35rem,env(safe-area-inset-bottom))] pt-1 backdrop-blur-xl dark:border-white/8 dark:bg-ink-900/95 lg:hidden">{nav.map(({ to, label, icon: Icon }) => { const active = to === "/" ? location.pathname === "/" : location.pathname.startsWith(to); return <NavLink key={to} to={to} className={cn("flex min-w-0 flex-col items-center gap-1 rounded-lg py-2 text-[10px] font-medium", active ? "text-brand-600 dark:text-brand-400" : "text-slate-400")}><Icon size={20} strokeWidth={active ? 2.4 : 1.8} /><span className="w-full truncate text-center">{label}</span></NavLink>; })}</nav>
  </div>;
}
