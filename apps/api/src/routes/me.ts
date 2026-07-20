import { Router } from "express";
import { z } from "zod";
import { asyncHandler, parseBody } from "../lib/http.js";
import { User } from "../models/index.js";

const router = Router();
const goals = z.object({
  calories: z.number().nonnegative(), proteins: z.number().nonnegative(), fats: z.number().nonnegative(), carbs: z.number().nonnegative(),
  waterMl: z.number().nonnegative(), steps: z.number().nonnegative(), sleepHours: z.number().nonnegative(), workMinutes: z.number().nonnegative(),
  contacts: z.number().nonnegative(), replies: z.number().nonnegative(), demos: z.number().nonnegative(), sales: z.number().nonnegative(), income: z.number().nonnegative()
}).partial();
const update = z.object({
  timezone: z.string().min(1).optional(), locale: z.string().min(2).optional(), goals: goals.optional(),
  reminders: z.object({ enabled: z.boolean(), morningTime: z.string(), followupTime: z.string(), eveningTime: z.string() }).partial().optional()
});

router.get("/", asyncHandler(async (req, res) => res.json(await User.findById(req.userId).lean())));
router.patch("/", asyncHandler(async (req, res) => {
  const data = parseBody(update, req);
  const set: Record<string, unknown> = {};
  if (data.timezone !== undefined) set.timezone = data.timezone;
  if (data.locale !== undefined) set.locale = data.locale;
  Object.entries(data.goals || {}).forEach(([key, value]) => set[`goals.${key}`] = value);
  Object.entries(data.reminders || {}).forEach(([key, value]) => set[`reminders.${key}`] = value);
  res.json(await User.findByIdAndUpdate(req.userId, { $set: set }, { returnDocument: "after" }).lean());
}));

export default router;
