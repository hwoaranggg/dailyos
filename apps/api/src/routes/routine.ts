import { Router } from "express";
import { z } from "zod";
import { asyncHandler, parseBody, parseQuery } from "../lib/http.js";
import { isoDate } from "../lib/date.js";
import { DailyLog, Habit } from "../models/index.js";

const router = Router();
const habitSchema = z.object({ name: z.string().trim().min(1).max(100), icon: z.string().max(30).default("check"), active: z.boolean().optional(), order: z.number().int().nonnegative().optional() });
const logSchema = z.object({ waterMl: z.number().nonnegative().optional(), steps: z.number().int().nonnegative().optional(), sleepHours: z.number().min(0).max(24).optional(), workout: z.boolean().optional(), wakeTime: z.string().max(5).optional(), bedTime: z.string().max(5).optional(), completedHabits: z.array(z.string()).optional() });

router.get("/habits", asyncHandler(async (req, res) => res.json(await Habit.find({ userId: req.userId }).sort({ order: 1, createdAt: 1 }).lean())));
router.post("/habits", asyncHandler(async (req, res) => res.status(201).json(await Habit.create({ ...parseBody(habitSchema, req), userId: req.userId }))));
router.patch("/habits/:id", asyncHandler(async (req, res) => {
  const habit = await Habit.findOneAndUpdate({ _id: req.params.id, userId: req.userId }, parseBody(habitSchema.partial(), req), { returnDocument: "after", runValidators: true });
  if (!habit) return void res.status(404).json({ error: "Habit not found" });
  res.json(habit);
}));
router.delete("/habits/:id", asyncHandler(async (req, res) => {
  const habit = await Habit.findOneAndDelete({ _id: req.params.id, userId: req.userId });
  if (!habit) return void res.status(404).json({ error: "Habit not found" });
  await DailyLog.updateMany({ userId: req.userId }, { $pull: { completedHabits: habit._id } });
  res.status(204).end();
}));
router.get("/daily", asyncHandler(async (req, res) => {
  const { date } = parseQuery(z.object({ date: z.iso.date().default(() => isoDate()) }), req);
  const log = await DailyLog.findOneAndUpdate({ userId: req.userId, date }, { $setOnInsert: { userId: req.userId, date } }, { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }).lean();
  res.json(log);
}));
router.patch("/daily", asyncHandler(async (req, res) => {
  const { date, ...data } = parseBody(logSchema.extend({ date: z.iso.date().default(() => isoDate()) }), req);
  if (data.completedHabits) {
    const count = await Habit.countDocuments({ userId: req.userId, _id: { $in: data.completedHabits } });
    if (count !== data.completedHabits.length) return void res.status(400).json({ error: "Unknown habit id" });
  }
  res.json(await DailyLog.findOneAndUpdate({ userId: req.userId, date }, { $set: data, $setOnInsert: { userId: req.userId, date } }, { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true }));
}));

export default router;
