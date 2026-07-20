import type { Types } from "mongoose";
import { Habit, Project } from "../models/index.js";

const projects = [
  ["Продажи", "#f97316"], ["Клиентские боты", "#0ea5e9"], ["XRadar", "#8b5cf6"],
  ["Roblox", "#22c55e"], ["Контент", "#ec4899"]
];
const habits = [["Зарядка", "activity"], ["Чтение", "book"], ["Без сахара", "apple"]];

export async function ensureUserDefaults(userId: Types.ObjectId) {
  await Promise.all([
    ...projects.map(([name, color]) => Project.updateOne({ userId, name }, { $setOnInsert: { userId, name, color } }, { upsert: true })),
    ...habits.map(([name, icon], order) => Habit.updateOne({ userId, name }, { $setOnInsert: { userId, name, icon, order } }, { upsert: true }))
  ]);
}
