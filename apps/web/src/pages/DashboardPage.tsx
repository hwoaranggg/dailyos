import { useQuery } from "@tanstack/react-query";
import { ArrowDownRight, ArrowUpRight, BriefcaseBusiness, ChevronRight, CircleDollarSign, Droplets, Footprints, Handshake, MessageCircleReply, MoonStar, Presentation, Salad, Target, UserPlus } from "lucide-react";
import { Link } from "react-router-dom";
import { api, localDate, money, minutes } from "../lib/api";
import type { Dashboard } from "../types";
import { Card, ErrorBox, Progress, Spinner, cn } from "../components/ui";

const percent = (value: number, goal: number) => goal ? Math.round(value / goal * 100) : 100;

function Metric({ icon, label, value, hint, progress, color = "bg-brand-500" }: { icon: React.ReactNode; label: string; value: string; hint: string; progress?: number; color?: string }) {
  return <Card className="min-w-0"><div className="mb-4 flex items-center justify-between"><span className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100 text-slate-600 dark:bg-white/6 dark:text-slate-300">{icon}</span>{progress !== undefined && <span className="text-xs font-semibold text-slate-400">{Math.min(progress, 999)}%</span>}</div><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-1 truncate text-xl font-extrabold tracking-tight sm:text-2xl">{value}</p><p className="mt-1 text-xs text-slate-400">{hint}</p>{progress !== undefined && <div className="mt-3"><Progress value={progress} color={color} /></div>}</Card>;
}

export function DashboardPage() {
  const date = localDate();
  const query = useQuery({ queryKey: ["dashboard", date], queryFn: () => api<Dashboard>(`/dashboard?date=${date}`) });
  if (query.isLoading) return <Spinner />;
  if (query.error || !query.data) return <ErrorBox error={query.error} />;
  const data = query.data;
  const macros = [
    ["Белки", data.nutrition.proteins, data.goals.proteins, "bg-sky-500"], ["Жиры", data.nutrition.fats, data.goals.fats, "bg-amber-500"], ["Углеводы", data.nutrition.carbs, data.goals.carbs, "bg-violet-500"]
  ] as const;
  return <div>
    <div className="mb-6 flex items-end justify-between"><div><p className="text-sm font-medium capitalize text-slate-400">{new Intl.DateTimeFormat("ru-RU", { weekday: "long", day: "numeric", month: "long" }).format(new Date())}</p><h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">Сегодня</h1></div><span className={cn("rounded-full px-3 py-1.5 text-sm font-bold", data.completion >= 80 ? "bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-400" : "bg-slate-200 text-slate-600 dark:bg-white/8 dark:text-slate-300")}>{data.completion}% дня</span></div>

    <Card className="mb-4 overflow-hidden bg-ink-950 text-white dark:bg-ink-800"><div className="flex items-start justify-between"><div><p className="text-sm text-slate-400">Общий прогресс</p><p className="mt-2 text-4xl font-black tracking-tight">{data.completion}<span className="text-xl text-slate-500">%</span></p></div><div className="grid h-12 w-12 place-items-center rounded-2xl bg-white/8 text-brand-400"><Target /></div></div><div className="mt-5 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-brand-400" style={{ width: `${data.completion}%` }} /></div><p className="mt-3 text-xs text-slate-400">Среднее выполнение 10 ключевых целей дня</p></Card>

    <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Metric icon={<Salad size={19} />} label="Калории" value={`${Math.round(data.nutrition.calories)}`} hint={`из ${data.goals.calories} ккал`} progress={percent(data.nutrition.calories, data.goals.calories)} />
      <Metric icon={<Droplets size={19} />} label="Вода" value={`${data.routine.waterMl} мл`} hint={`из ${data.goals.waterMl} мл`} progress={percent(data.routine.waterMl, data.goals.waterMl)} color="bg-sky-500" />
      <Metric icon={<Footprints size={19} />} label="Шаги" value={data.routine.steps.toLocaleString("ru-RU")} hint={`из ${data.goals.steps.toLocaleString("ru-RU")}`} progress={percent(data.routine.steps, data.goals.steps)} color="bg-violet-500" />
      <Metric icon={<MoonStar size={19} />} label="Сон" value={`${data.routine.sleepHours} ч`} hint={`цель ${data.goals.sleepHours} ч`} progress={percent(data.routine.sleepHours, data.goals.sleepHours)} color="bg-indigo-500" />
    </div>

    <div className="mb-4 grid gap-4 xl:grid-cols-2">
      <Card><div className="mb-5 flex items-center justify-between"><div><p className="text-sm font-semibold">Макронутриенты</p><p className="mt-1 text-xs text-slate-400">Баланс рациона за день</p></div><Link to="/food" className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5"><ChevronRight size={19} /></Link></div><div className="space-y-4">{macros.map(([name, value, goal, color]) => <div key={name}><div className="mb-1.5 flex justify-between text-xs"><span className="font-medium text-slate-600 dark:text-slate-300">{name}</span><span className="text-slate-400">{Math.round(value)} / {goal} г</span></div><Progress value={percent(value, goal)} color={color} /></div>)}</div></Card>
      <Card><div className="mb-5 flex items-center justify-between"><div><p className="text-sm font-semibold">Работа</p><p className="mt-1 text-xs text-slate-400">{data.work.sessions} сессий · {data.work.actions} действий</p></div><Link to="/work" className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5"><ChevronRight size={19} /></Link></div><p className="text-3xl font-extrabold tracking-tight">{minutes(data.work.minutes)}</p><div className="mt-5"><Progress value={percent(data.work.minutes, data.goals.workMinutes)} color="bg-orange-500" /></div><p className="mt-2 text-xs text-slate-400">Цель {minutes(data.goals.workMinutes)}</p></Card>
    </div>

    <h2 className="mb-3 mt-6 text-lg font-bold">Воронка продаж</h2>
    <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
      <Metric icon={<UserPlus size={18} />} label="Контакты" value={String(data.crm.newContacts)} hint={`цель ${data.goals.contacts}`} progress={percent(data.crm.newContacts, data.goals.contacts)} />
      <Metric icon={<MessageCircleReply size={18} />} label="Ответы" value={String(data.crm.replies)} hint={`цель ${data.goals.replies}`} progress={percent(data.crm.replies, data.goals.replies)} />
      <Metric icon={<Presentation size={18} />} label="Демо" value={String(data.crm.demos)} hint={`цель ${data.goals.demos}`} progress={percent(data.crm.demos, data.goals.demos)} />
      <Metric icon={<Handshake size={18} />} label="Продажи" value={String(data.crm.sales)} hint={`цель ${data.goals.sales}`} progress={percent(data.crm.sales, data.goals.sales)} />
    </div>

    <Card className="mt-4"><div className="flex flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400"><CircleDollarSign /></span><div><p className="text-xs text-slate-400">Доход сегодня</p><p className="text-2xl font-extrabold">{money(data.money.income)}</p></div></div><div className="text-right"><p className="flex items-center justify-end gap-1 text-xs font-semibold text-brand-600"><ArrowUpRight size={14} /> {percent(data.money.income, data.goals.income)}% цели</p><p className="mt-1 text-xs text-slate-400">цель {money(data.goals.income)}</p></div></div><div className="mt-4"><Progress value={percent(data.money.income, data.goals.income)} /></div>{data.money.expenses > 0 && <p className="mt-3 flex items-center gap-1 text-xs text-slate-400"><ArrowDownRight size={14} /> Расходы: {money(data.money.expenses)}</p>}</Card>
  </div>;
}
