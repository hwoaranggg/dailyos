import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BarChart3, Check, CheckCircle2, Circle, Clock3, FolderPlus, ListTodo, Pause, Play, Plus, RotateCcw, Sparkles, Trash2, Zap } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { api, localDate, minutes } from "../lib/api";
import type { Project, Task, WorkSession, WorkStat } from "../types";
import { Button, Card, Empty, ErrorBox, Field, Input, Modal, Select, Spinner, Progress, cn } from "../components/ui";

const sessionTypes = { deep_work: "Глубокая работа", sales: "Продажи", meeting: "Встреча", admin: "Админ", learning: "Обучение", other: "Другое" };
const clock = (seconds: number) => `${String(Math.floor(seconds / 3600)).padStart(2, "0")}:${String(Math.floor(seconds % 3600 / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

export function WorkPage() {
  const qc = useQueryClient();
  const [projectId, setProjectId] = useState("");
  const [sessionType, setSessionType] = useState("deep_work");
  const [startedAt, setStartedAt] = useState<Date | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [resultModal, setResultModal] = useState(false);
  const [taskModal, setTaskModal] = useState(false);
  const [projectModal, setProjectModal] = useState(false);
  const today = localDate();
  const weekStart = useMemo(() => { const date = new Date(); date.setDate(date.getDate() - 6); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; }, []);
  const projects = useQuery({ queryKey: ["projects"], queryFn: () => api<Project[]>("/work/projects") });
  const tasks = useQuery({ queryKey: ["tasks"], queryFn: () => api<Task[]>("/work/tasks") });
  const sessions = useQuery({ queryKey: ["sessions", today], queryFn: () => api<WorkSession[]>(`/work/sessions?date=${today}`) });
  const stats = useQuery({ queryKey: ["work-stats", weekStart, today], queryFn: () => api<WorkStat[]>(`/work/stats?from=${weekStart}&to=${today}`) });
  const effectiveProject = projectId || projects.data?.find((project) => !project.archived)?._id || "";
  const invalidate = () => { ["projects", "tasks", "sessions", "work-stats", "dashboard"].forEach((key) => void qc.invalidateQueries({ queryKey: [key] })); };
  const mutation = useMutation({ mutationFn: ({ path, method, body }: { path: string; method: string; body?: unknown }) => api(path, { method, body }), onSuccess: invalidate });
  useEffect(() => {
    if (!startedAt || resultModal) return;
    const update = () => setElapsed(Math.floor((Date.now() - startedAt.getTime()) / 1000));
    update(); const timer = window.setInterval(update, 1000); return () => window.clearInterval(timer);
  }, [startedAt, resultModal]);

  const saveSession = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!startedAt || !effectiveProject) return;
    const data = new FormData(event.currentTarget);
    const endedAt = new Date();
    mutation.mutate({ path: "/work/sessions", method: "POST", body: { projectId: effectiveProject, date: today, type: sessionType, durationMinutes: Math.max(1, Math.ceil((endedAt.getTime() - startedAt.getTime()) / 60000)), result: String(data.get("result")), actionsCompleted: Number(data.get("actionsCompleted")), startedAt: startedAt.toISOString(), endedAt: endedAt.toISOString() } }, { onSuccess: () => { setStartedAt(null); setElapsed(0); setResultModal(false); } });
  };
  const addTask = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const data = new FormData(event.currentTarget);
    mutation.mutate({ path: "/work/tasks", method: "POST", body: { projectId: String(data.get("projectId")), title: String(data.get("title")), dueDate: String(data.get("dueDate")) || null } }, { onSuccess: () => setTaskModal(false) });
  };
  const addProject = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const data = new FormData(event.currentTarget);
    mutation.mutate({ path: "/work/projects", method: "POST", body: { name: String(data.get("name")), color: String(data.get("color")) } }, { onSuccess: () => setProjectModal(false) });
  };
  if (projects.isLoading || tasks.isLoading || sessions.isLoading || stats.isLoading) return <Spinner />;
  const totalWeek = stats.data?.reduce((total, item) => total + item.minutes, 0) || 0;
  return <div>
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm font-medium text-slate-400">Фокус и результат</p><h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">Работа</h1></div><div className="flex gap-2"><Button variant="secondary" onClick={() => setProjectModal(true)} className="px-3"><FolderPlus size={17} /></Button><Button onClick={() => setTaskModal(true)}><Plus size={17} /> Задача</Button></div></div>
    {(projects.error || tasks.error || sessions.error || stats.error || mutation.error) && <ErrorBox error={projects.error || tasks.error || sessions.error || stats.error || mutation.error} />}
    <div className="grid gap-4 xl:grid-cols-[.9fr_1.1fr]">
      <Card className="overflow-hidden bg-ink-950 p-5 text-white dark:bg-ink-800"><div className="mb-5 flex items-center justify-between"><div><p className="text-xs font-semibold uppercase tracking-widest text-brand-400">Таймер сессии</p><p className="mt-1 text-sm text-slate-400">Зафиксируй результат, а не только время</p></div><span className={cn("h-2.5 w-2.5 rounded-full", startedAt && !resultModal ? "animate-pulse bg-brand-400" : "bg-slate-600")} /></div><div className="mb-5 rounded-2xl bg-white/[.055] p-5 text-center"><p className="font-mono text-5xl font-bold tracking-tight sm:text-6xl">{clock(elapsed)}</p><p className="mt-2 text-xs text-slate-500">{startedAt ? "Сессия идёт" : "Готов к фокус-сессии"}</p></div><div className="grid grid-cols-2 gap-2"><Select value={effectiveProject} onChange={(e) => setProjectId(e.target.value)} disabled={Boolean(startedAt)} className="border-white/10 bg-white/8 text-white"><option value="" disabled>Проект</option>{projects.data?.filter((item) => !item.archived).map((project) => <option key={project._id} value={project._id}>{project.name}</option>)}</Select><Select value={sessionType} onChange={(e) => setSessionType(e.target.value)} disabled={Boolean(startedAt)} className="border-white/10 bg-white/8 text-white">{Object.entries(sessionTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></div><div className="mt-3 flex gap-2">{!startedAt ? <Button className="w-full bg-brand-400 text-ink-950 hover:bg-brand-500" disabled={!effectiveProject} onClick={() => { setStartedAt(new Date()); setElapsed(0); }}><Play size={18} fill="currentColor" /> Начать сессию</Button> : <><Button className="flex-1 bg-white text-ink-950 hover:bg-slate-100" onClick={() => setResultModal(true)}><Pause size={18} fill="currentColor" /> Завершить</Button><Button variant="ghost" className="px-3 text-slate-400 hover:bg-white/10" onClick={() => { setStartedAt(null); setElapsed(0); }}><RotateCcw size={18} /></Button></>}</div></Card>

      <Card><div className="mb-4 flex items-center justify-between"><div><h2 className="font-bold">Задачи</h2><p className="mt-1 text-xs text-slate-400">{tasks.data?.filter((task) => !task.completed).length || 0} в работе</p></div><ListTodo size={20} className="text-slate-400" /></div>{!tasks.data?.length ? <Empty icon={<CheckCircle2 size={22} />} title="Список задач пуст" text="Добавь задачу и привяжи её к проекту" /> : <div className="max-h-[360px] divide-y divide-slate-100 overflow-y-auto dark:divide-white/6">{tasks.data.map((task) => { const project = typeof task.projectId === "object" ? task.projectId : projects.data?.find((item) => item._id === task.projectId); return <div key={task._id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"><button onClick={() => mutation.mutate({ path: `/work/tasks/${task._id}`, method: "PATCH", body: { completed: !task.completed } })} className={task.completed ? "text-brand-500" : "text-slate-300"}>{task.completed ? <CheckCircle2 size={21} fill="currentColor" className="text-brand-100 dark:text-brand-500/25" /> : <Circle size={21} />}</button><div className="min-w-0 flex-1"><p className={cn("truncate text-sm font-medium", task.completed && "text-slate-400 line-through")}>{task.title}</p><div className="mt-1 flex items-center gap-2 text-[11px] text-slate-400"><span className="h-1.5 w-1.5 rounded-full" style={{ background: project?.color }} />{project?.name}{task.dueDate && <> · до {new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short" }).format(new Date(`${task.dueDate}T12:00:00`))}</>}</div></div><button aria-label="Удалить" onClick={() => mutation.mutate({ path: `/work/tasks/${task._id}`, method: "DELETE" })} className="p-2 text-slate-300 hover:text-red-500"><Trash2 size={15} /></button></div>; })}</div>}</Card>
    </div>

    <div className="mt-4 grid gap-4 xl:grid-cols-2"><Card><div className="mb-5 flex items-center gap-2"><BarChart3 size={18} /><div><h2 className="font-bold">Время по проектам</h2><p className="text-xs text-slate-400">Последние 7 дней · {minutes(totalWeek)}</p></div></div>{!stats.data?.length ? <Empty icon={<BarChart3 size={22} />} title="Пока нет статистики" text="Заверши первую рабочую сессию" /> : <div className="space-y-4">{stats.data.map((item) => <div key={item.projectId}><div className="mb-1.5 flex items-center justify-between text-xs"><span className="flex items-center gap-2 font-medium"><span className="h-2 w-2 rounded-full" style={{ background: item.color }} />{item.name}</span><span className="text-slate-400">{minutes(item.minutes)}</span></div><Progress value={totalWeek ? item.minutes / totalWeek * 100 : 0} color="bg-brand-500" /></div>)}</div>}</Card><Card><div className="mb-4 flex items-center gap-2"><Clock3 size={18} /><div><h2 className="font-bold">Сессии сегодня</h2><p className="text-xs text-slate-400">{sessions.data?.reduce((sum, item) => sum + item.actionsCompleted, 0) || 0} выполненных действий</p></div></div>{!sessions.data?.length ? <Empty icon={<Sparkles size={22} />} title="Начни с первой сессии" text="Таймер сохранит проект, тип работы и результат" /> : <div className="divide-y divide-slate-100 dark:divide-white/6">{sessions.data.map((session) => { const project = typeof session.projectId === "object" ? session.projectId : projects.data?.find((item) => item._id === session.projectId); return <div key={session._id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"><span className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100 text-slate-500 dark:bg-white/5"><Zap size={16} /></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{session.result || sessionTypes[session.type as keyof typeof sessionTypes]}</p><p className="mt-0.5 text-xs text-slate-400">{project?.name} · {sessionTypes[session.type as keyof typeof sessionTypes]}</p></div><span className="text-xs font-bold">{minutes(session.durationMinutes)}</span></div>; })}</div>}</Card></div>

    <Modal open={resultModal} onClose={() => { setResultModal(false); setStartedAt(null); setElapsed(0); }} title="Результат сессии"><form onSubmit={saveSession} className="space-y-4"><div className="rounded-2xl bg-slate-100 p-4 text-center dark:bg-white/5"><p className="font-mono text-3xl font-bold">{clock(elapsed)}</p><p className="mt-1 text-xs text-slate-400">{sessionTypes[sessionType as keyof typeof sessionTypes]}</p></div><Field label="Что сделано?"><Input name="result" placeholder="Короткий измеримый результат" required autoFocus /></Field><Field label="Количество действий"><Input name="actionsCompleted" type="number" min="0" defaultValue="1" required /></Field><Button className="w-full" disabled={mutation.isPending}><Check size={17} /> Сохранить сессию</Button></form></Modal>
    <Modal open={taskModal} onClose={() => setTaskModal(false)} title="Новая задача"><form onSubmit={addTask} className="space-y-4"><Field label="Задача"><Input name="title" required autoFocus /></Field><Field label="Проект"><Select name="projectId" defaultValue={effectiveProject} required>{projects.data?.filter((item) => !item.archived).map((project) => <option key={project._id} value={project._id}>{project.name}</option>)}</Select></Field><Field label="Срок"><Input name="dueDate" type="date" /></Field><Button className="w-full">Добавить задачу</Button></form></Modal>
    <Modal open={projectModal} onClose={() => setProjectModal(false)} title="Новый проект"><form onSubmit={addProject} className="space-y-4"><Field label="Название"><Input name="name" required autoFocus /></Field><Field label="Цвет"><Input name="color" type="color" defaultValue="#6366f1" className="h-12 p-1.5" /></Field><Button className="w-full">Создать проект</Button></form></Modal>
  </div>;
}
