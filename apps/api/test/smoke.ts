import assert from "node:assert/strict";
import { MongoMemoryServer } from "mongodb-memory-server";

const mongo = await MongoMemoryServer.create();
process.env.MONGODB_URI = mongo.getUri("dailyos-smoke");
process.env.NODE_ENV = "test";
process.env.BOT_TOKEN = "";
process.env.DEV_TELEGRAM_USER_ID = "987654321";

const [{ app }, { connectDatabase, disconnectDatabase }] = await Promise.all([import("../src/app.js"), import("../src/db.js")]);
await connectDatabase();
const server = app.listen(0);
await new Promise<void>((resolve) => server.once("listening", resolve));
const address = server.address();
assert(address && typeof address === "object");
const origin = `http://127.0.0.1:${address.port}`;

async function request<T>(path: string, method = "GET", body?: unknown) {
  const response = await fetch(`${origin}${path}`, { method, headers: { "content-type": "application/json", "x-dev-user-id": "987654321" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = response.status === 204 ? null : await response.json();
  assert(response.ok, `${method} ${path} failed: ${JSON.stringify(data)}`);
  return data as T;
}

try {
  const health = await request<{ status: string }>("/health");
  assert.equal(health.status, "ok");
  const me = await request<{ _id: string }>("/api/me");
  assert(me._id);
  const food = await request<{ _id: string }>("/api/food/foods", "POST", { name: "Smoke bowl", calories: 500, proteins: 30, fats: 15, carbs: 60, cost: 250, favorite: true });
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Krasnoyarsk", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  await request("/api/food/entries", "POST", { foodId: food._id, date, servings: 1, mealType: "lunch" });
  const client = await request<{ _id: string }>("/api/clients", "POST", { name: "Smoke client", niche: "QA", value: 10000, status: "new" });
  await request(`/api/clients/${client._id}`, "PATCH", { status: "replied" });
  await request(`/api/clients/${client._id}/interactions`, "POST", { type: "reply", text: "Smoke reply" });
  const projects = await request<Array<{ _id: string }>>("/api/work/projects");
  assert(projects.length >= 5);
  await request("/api/work/tasks", "POST", { projectId: projects[0]!._id, title: "Smoke task", dueDate: date });
  const startedAt = new Date(Date.now() - 60000).toISOString();
  await request("/api/work/sessions", "POST", { projectId: projects[0]!._id, date, type: "deep_work", durationMinutes: 1, result: "Smoke result", actionsCompleted: 1, startedAt, endedAt: new Date().toISOString() });
  await request("/api/money/transactions", "POST", { type: "income", amount: 10000, category: "Продажи", description: "Smoke income", date });
  const habits = await request<Array<{ _id: string }>>("/api/routine/habits");
  await request("/api/routine/daily", "PATCH", { date, waterMl: 1000, steps: 5000, sleepHours: 8, workout: true, completedHabits: [habits[0]!._id] });
  const dashboard = await request<{ nutrition: { calories: number }; money: { income: number }; work: { minutes: number }; routine: { waterMl: number }; crm: { newContacts: number; replies: number } }>(`/api/dashboard?date=${date}`);
  assert.equal(dashboard.nutrition.calories, 500);
  assert.equal(dashboard.money.income, 10000);
  assert.equal(dashboard.work.minutes, 1);
  assert.equal(dashboard.routine.waterMl, 1000);
  assert.equal(dashboard.crm.newContacts, 1);
  assert.equal(dashboard.crm.replies, 1);
  console.log("Smoke test passed: auth, food, CRM, work, money, routine and dashboard");
} finally {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await disconnectDatabase();
  await mongo.stop();
}
