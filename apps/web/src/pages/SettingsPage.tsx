import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellRing, Bot, Save, SlidersHorizontal, UserRound } from "lucide-react";
import type { FormEvent } from "react";
import { api } from "../lib/api";
import type { User } from "../types";
import { Button, Card, ErrorBox, Field, Input, Spinner } from "../components/ui";

const goalFields = [
  ["calories", "Калории", "ккал"], ["proteins", "Белки", "г"], ["fats", "Жиры", "г"], ["carbs", "Углеводы", "г"],
  ["waterMl", "Вода", "мл"], ["steps", "Шаги", ""], ["sleepHours", "Сон", "ч"], ["workMinutes", "Работа", "мин"],
  ["contacts", "Новые контакты", ""], ["replies", "Ответы", ""], ["demos", "Демо", ""], ["sales", "Продажи", ""], ["income", "Доход", "₽"]
] as const;

export function SettingsPage() {
  const qc = useQueryClient();
  const user = useQuery({ queryKey: ["me"], queryFn: () => api<User>("/me") });
  const mutation = useMutation({ mutationFn: (body: unknown) => api<User>("/me", { method: "PATCH", body }), onSuccess: () => { void qc.invalidateQueries({ queryKey: ["me"] }); void qc.invalidateQueries({ queryKey: ["dashboard"] }); } });
  if (user.isLoading) return <Spinner />;
  if (!user.data) return <ErrorBox error={user.error} />;
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const data = new FormData(event.currentTarget); const goals: Record<string, number> = {};
    goalFields.forEach(([key]) => goals[key] = Number(data.get(key)));
    mutation.mutate({ timezone: String(data.get("timezone")), goals, reminders: { enabled: data.get("enabled") === "on", morningTime: String(data.get("morningTime")), followupTime: String(data.get("followupTime")), eveningTime: String(data.get("eveningTime")) } });
  };
  return <div><div className="mb-6"><p className="text-sm font-medium text-slate-400">Персонализация системы</p><h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">Настройки</h1></div>{mutation.error && <ErrorBox error={mutation.error} />}<form onSubmit={save} className="space-y-4"><Card><div className="mb-5 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-slate-500 dark:bg-white/5"><UserRound size={19} /></span><div><h2 className="font-bold">Профиль</h2><p className="text-xs text-slate-400">Telegram ID {user.data.telegramId}</p></div></div><div className="grid gap-3 sm:grid-cols-2"><Field label="Имя"><Input value={user.data.firstName} disabled /></Field><Field label="Часовой пояс"><Input name="timezone" defaultValue={user.data.timezone} required /></Field></div></Card><Card><div className="mb-5 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10"><SlidersHorizontal size={19} /></span><div><h2 className="font-bold">Дневные цели</h2><p className="text-xs text-slate-400">Используются в dashboard и отчётах бота</p></div></div><div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{goalFields.map(([key, label, unit]) => <Field key={key} label={`${label}${unit ? `, ${unit}` : ""}`}><Input name={key} type="number" min="0" step={key === "sleepHours" ? ".25" : "1"} defaultValue={user.data.goals[key]} required /></Field>)}</div></Card><Card><div className="mb-5 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-50 text-violet-500 dark:bg-violet-500/10"><Bot size={19} /></span><div><h2 className="font-bold">Telegram-бот</h2><p className="text-xs text-slate-400">План, follow-up и вечерний отчёт</p></div></div><label className="mb-4 flex items-center gap-3 rounded-xl border border-slate-100 p-3 dark:border-white/6"><input name="enabled" type="checkbox" defaultChecked={user.data.reminders.enabled} className="h-4 w-4 accent-emerald-500" /><span className="flex-1 text-sm font-medium">Включить уведомления</span><BellRing size={17} className="text-slate-400" /></label><div className="grid grid-cols-3 gap-3"><Field label="Утро"><Input name="morningTime" type="time" defaultValue={user.data.reminders.morningTime} /></Field><Field label="Follow-up"><Input name="followupTime" type="time" defaultValue={user.data.reminders.followupTime} /></Field><Field label="Вечер"><Input name="eveningTime" type="time" defaultValue={user.data.reminders.eveningTime} /></Field></div></Card><Button className="w-full sm:w-auto" disabled={mutation.isPending}><Save size={17} /> {mutation.isSuccess ? "Сохранено" : "Сохранить настройки"}</Button></form></div>;
}
