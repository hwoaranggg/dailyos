import type { Types } from "mongoose";
import { Client, ClientInteraction, DailyLog, FoodEntry, Transaction, User, WorkSession } from "../models/index.js";
import { zonedDayRange } from "../lib/date.js";

const sum = (items: Array<Record<string, unknown>>, key: string) => items.reduce((total, item) => total + Number(item[key] || 0), 0);
const ratio = (value: number, goal: number) => goal > 0 ? Math.min(value / goal, 1) : 1;

export async function getDashboard(userId: Types.ObjectId, date: string) {
  const user = await User.findById(userId).lean();
  if (!user) throw new Error("User not found");
  const { start, end } = zonedDayRange(date, user.timezone);
  const [entries, dailyLog, sessions, newContacts, interactions, transactions] = await Promise.all([
    FoodEntry.find({ userId, date }).lean(),
    DailyLog.findOne({ userId, date }).lean(),
    WorkSession.find({ userId, date }).lean(),
    Client.countDocuments({ userId, createdAt: { $gte: start, $lte: end } }),
    ClientInteraction.find({ userId, happenedAt: { $gte: start, $lte: end } }).lean(),
    Transaction.find({ userId, date }).lean()
  ]);
  const food = entries.map((entry) => ({
    calories: entry.snapshot.calories * entry.servings,
    proteins: entry.snapshot.proteins * entry.servings,
    fats: entry.snapshot.fats * entry.servings,
    carbs: entry.snapshot.carbs * entry.servings,
    cost: entry.snapshot.cost * entry.servings
  }));
  const nutrition = {
    calories: sum(food, "calories"), proteins: sum(food, "proteins"), fats: sum(food, "fats"),
    carbs: sum(food, "carbs"), cost: sum(food, "cost")
  };
  const workMinutes = sessions.reduce((total, session) => total + session.durationMinutes, 0);
  const replies = interactions.filter((item) => item.type === "reply").length;
  const demos = interactions.filter((item) => item.type === "demo").length;
  const sales = interactions.filter((item) => item.type === "sale").length;
  const income = transactions.filter((item) => item.type === "income").reduce((total, item) => total + item.amount, 0);
  const metrics = [
    ratio(nutrition.calories, user.goals.calories), ratio(dailyLog?.waterMl || 0, user.goals.waterMl),
    ratio(dailyLog?.steps || 0, user.goals.steps), ratio(dailyLog?.sleepHours || 0, user.goals.sleepHours),
    ratio(workMinutes, user.goals.workMinutes), ratio(newContacts, user.goals.contacts), ratio(replies, user.goals.replies),
    ratio(demos, user.goals.demos), ratio(sales, user.goals.sales), ratio(income, user.goals.income)
  ];
  return {
    date, goals: user.goals, nutrition,
    routine: { waterMl: dailyLog?.waterMl || 0, steps: dailyLog?.steps || 0, sleepHours: dailyLog?.sleepHours || 0, workout: dailyLog?.workout || false },
    work: { minutes: workMinutes, sessions: sessions.length, actions: sessions.reduce((total, session) => total + session.actionsCompleted, 0) },
    crm: { newContacts, replies, demos, sales },
    money: { income, expenses: transactions.filter((item) => item.type === "expense").reduce((total, item) => total + item.amount, 0) },
    completion: Math.round(metrics.reduce((total, value) => total + value, 0) / metrics.length * 100)
  };
}
