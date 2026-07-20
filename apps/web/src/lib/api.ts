const base = import.meta.env.VITE_API_URL || "/api";

type ApiOptions = Omit<RequestInit, "body"> & { body?: unknown };

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const headers = new Headers(options.headers);
  const initData = window.Telegram?.WebApp?.initData;
  if (initData) headers.set("x-telegram-init-data", initData);
  else headers.set("x-dev-user-id", import.meta.env.VITE_DEV_TELEGRAM_USER_ID || "100000001");
  if (options.body !== undefined) headers.set("content-type", "application/json");
  const response = await fetch(`${base}${path}`, { ...options, headers, body: options.body === undefined ? undefined : JSON.stringify(options.body) });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(payload.error || "Ошибка запроса");
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const localDate = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
export const money = (value: number) => new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(value) + " ₽";
export const minutes = (value: number) => `${Math.floor(value / 60)} ч ${value % 60} мин`;
