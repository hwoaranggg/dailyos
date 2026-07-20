export type Id = string;
export type Goals = { calories: number; proteins: number; fats: number; carbs: number; waterMl: number; steps: number; sleepHours: number; workMinutes: number; contacts: number; replies: number; demos: number; sales: number; income: number };
export type User = { _id: Id; telegramId: number; firstName: string; username?: string; timezone: string; goals: Goals; reminders: { enabled: boolean; morningTime: string; followupTime: string; eveningTime: string } };
export type Dashboard = { date: string; goals: Goals; nutrition: { calories: number; proteins: number; fats: number; carbs: number; cost: number }; routine: { waterMl: number; steps: number; sleepHours: number; workout: boolean }; work: { minutes: number; sessions: number; actions: number }; crm: { newContacts: number; replies: number; demos: number; sales: number }; money: { income: number; expenses: number }; completion: number };
export type Food = { _id: Id; name: string; calories: number; proteins: number; fats: number; carbs: number; cost: number; favorite: boolean };
export type FoodEntry = { _id: Id; foodId: Id; date: string; mealType: "breakfast" | "lunch" | "dinner" | "snack"; servings: number; snapshot: Omit<Food, "_id" | "favorite"> };
export type MealTemplate = { _id: Id; name: string; items: Array<{ _id: Id; foodId: Food; servings: number; mealType: FoodEntry["mealType"] }> };
export const CLIENT_STATUSES = ["new", "contacted", "replied", "interested", "demo_sent", "negotiating", "waiting_payment", "paid", "completed", "rejected"] as const;
export type ClientStatus = typeof CLIENT_STATUSES[number];
export type Client = { _id: Id; name: string; niche: string; contact: string; link: string; source: string; offer: string; value: number; status: ClientStatus; notes: string; nextContactAt: string | null; createdAt: string; updatedAt: string };
export type Interaction = { _id: Id; type: "note" | "contact" | "reply" | "demo" | "sale" | "status_change"; text: string; happenedAt: string };
export type Project = { _id: Id; name: string; color: string; archived: boolean };
export type Task = { _id: Id; projectId: Project | Id; title: string; dueDate: string | null; completed: boolean };
export type WorkSession = { _id: Id; projectId: Project | Id; date: string; type: string; durationMinutes: number; result: string; actionsCompleted: number; startedAt: string; endedAt: string };
export type WorkStat = { projectId: Id; name: string; color: string; minutes: number; sessions: number; actions: number };
export type Transaction = { _id: Id; type: "income" | "expense"; amount: number; category: string; description: string; date: string };
export type FinanceStats = { day: Period; week: Period; month: Period };
type Period = { income: number; expenses: number; profit: number; foodExpensePercent: number };
export type Habit = { _id: Id; name: string; icon: string; active: boolean; order: number };
export type DailyLog = { _id: Id; date: string; waterMl: number; steps: number; sleepHours: number; workout: boolean; wakeTime: string; bedTime: string; completedHabits: Id[] };

declare global {
  interface Window {
    Telegram?: { WebApp?: { initData: string; ready(): void; expand(): void; setHeaderColor?(color: string): void; setBackgroundColor?(color: string): void; HapticFeedback?: { impactOccurred(style: "light" | "medium" | "heavy"): void } } };
  }
}
