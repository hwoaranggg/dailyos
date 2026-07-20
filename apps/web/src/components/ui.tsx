import { X } from "lucide-react";
import type { ButtonHTMLAttributes, InputHTMLAttributes, PropsWithChildren, ReactNode, SelectHTMLAttributes } from "react";

export const cn = (...classes: Array<string | false | null | undefined>) => classes.filter(Boolean).join(" ");

export function Card({ children, className = "" }: PropsWithChildren<{ className?: string }>) {
  const tokens = className.split(/\s+/);
  const hasLightBackground = tokens.some((token) => token.startsWith("bg-"));
  const hasDarkBackground = tokens.some((token) => token.startsWith("dark:bg-"));
  const hasPadding = tokens.some((token) => /^p(?:[xytrbl])?-/.test(token));
  return <section className={cn("rounded-2xl border border-slate-200/80 shadow-card dark:border-white/8", !hasLightBackground && "bg-white", !hasDarkBackground && "dark:bg-ink-900", !hasPadding && "p-4", className)}>{children}</section>;
}

export function Button({ className = "", variant = "primary", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "danger" | "ghost" }) {
  const variants = { primary: "bg-ink-950 text-white hover:bg-slate-800 dark:bg-brand-500 dark:text-ink-950", secondary: "bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-white/8 dark:text-white", danger: "bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-500/10", ghost: "bg-transparent text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5" };
  return <button className={cn("inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50", variants[variant], className)} {...props} />;
}

export function Input({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn("min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 dark:border-white/10 dark:bg-white/5 dark:text-white", className)} {...props} />;
}

export function Select({ className = "", children, ...props }: PropsWithChildren<SelectHTMLAttributes<HTMLSelectElement>>) {
  return <select className={cn("min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-brand-500 dark:border-white/10 dark:bg-ink-800 dark:text-white", className)} {...props}>{children}</select>;
}

export function Field({ label, children, className = "" }: PropsWithChildren<{ label: string; className?: string }>) {
  return <label className={cn("block text-sm font-medium text-slate-700 dark:text-slate-300", className)}><span className="mb-1.5 block">{label}</span>{children}</label>;
}

export function Progress({ value, color = "bg-brand-500" }: { value: number; color?: string }) {
  return <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/8"><div className={cn("h-full rounded-full transition-all", color)} style={{ width: `${Math.min(Math.max(value, 0), 100)}%` }} /></div>;
}

export function Modal({ open, onClose, title, children, wide = false }: PropsWithChildren<{ open: boolean; onClose(): void; title: string; wide?: boolean }>) {
  if (!open) return null;
  return <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-5" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <div className={cn("max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl dark:bg-ink-900 sm:rounded-3xl", wide ? "max-w-3xl" : "max-w-lg")}>
      <div className="mb-5 flex items-center justify-between"><h2 className="text-lg font-bold">{title}</h2><button aria-label="Закрыть" onClick={onClose} className="rounded-full p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/8"><X size={20} /></button></div>
      {children}
    </div>
  </div>;
}

export function Empty({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return <div className="flex flex-col items-center px-5 py-10 text-center text-slate-500"><div className="mb-3 rounded-2xl bg-slate-100 p-3 dark:bg-white/5">{icon}</div><p className="font-semibold text-slate-800 dark:text-white">{title}</p><p className="mt-1 max-w-xs text-sm">{text}</p></div>;
}

export function Spinner() { return <div className="mx-auto my-12 h-7 w-7 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />; }

export function ErrorBox({ error }: { error: unknown }) { return <div className="my-3 rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">{error instanceof Error ? error.message : "Что-то пошло не так"}</div>; }
