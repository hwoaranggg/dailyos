import { Router } from "express";
import { z } from "zod";
import { asyncHandler, parseBody, parseQuery } from "../lib/http.js";
import { isoDate } from "../lib/date.js";
import { Food, FoodEntry, MealTemplate } from "../models/index.js";

const router = Router();
const foodSchema = z.object({
  name: z.string().trim().min(1).max(120), calories: z.number().nonnegative(), proteins: z.number().nonnegative(),
  fats: z.number().nonnegative(), carbs: z.number().nonnegative(), cost: z.number().nonnegative(), favorite: z.boolean().optional()
});
const entrySchema = z.object({ foodId: z.string().min(1), date: z.iso.date().default(() => isoDate()), servings: z.number().min(0.1).default(1), mealType: z.enum(["breakfast", "lunch", "dinner", "snack"]).default("lunch") });
const templateSchema = z.object({ name: z.string().trim().min(1), items: z.array(entrySchema.pick({ foodId: true, servings: true, mealType: true })).min(1) });

router.get("/foods", asyncHandler(async (req, res) => {
  const query = parseQuery(z.object({ favorite: z.string().optional(), search: z.string().optional() }), req);
  const filter: Record<string, unknown> = { userId: req.userId };
  if (query.favorite === "true") filter.favorite = true;
  if (query.search) filter.name = { $regex: query.search, $options: "i" };
  res.json(await Food.find(filter).sort({ favorite: -1, name: 1 }).lean());
}));
router.post("/foods", asyncHandler(async (req, res) => res.status(201).json(await Food.create({ ...parseBody(foodSchema, req), userId: req.userId }))));
router.patch("/foods/:id", asyncHandler(async (req, res) => {
  const food = await Food.findOneAndUpdate({ _id: req.params.id, userId: req.userId }, parseBody(foodSchema.partial(), req), { returnDocument: "after", runValidators: true });
  if (!food) return void res.status(404).json({ error: "Food not found" });
  res.json(food);
}));
router.delete("/foods/:id", asyncHandler(async (req, res) => {
  const food = await Food.findOneAndDelete({ _id: req.params.id, userId: req.userId });
  if (!food) return void res.status(404).json({ error: "Food not found" });
  res.status(204).end();
}));

router.get("/entries", asyncHandler(async (req, res) => {
  const query = parseQuery(z.object({ date: z.iso.date().optional(), from: z.iso.date().optional(), to: z.iso.date().optional() }), req);
  const filter: Record<string, unknown> = { userId: req.userId };
  if (query.date) filter.date = query.date;
  else if (query.from || query.to) filter.date = { ...(query.from ? { $gte: query.from } : {}), ...(query.to ? { $lte: query.to } : {}) };
  res.json(await FoodEntry.find(filter).sort({ date: -1, createdAt: -1 }).lean());
}));
router.post("/entries", asyncHandler(async (req, res) => {
  const data = parseBody(entrySchema, req);
  const food = await Food.findOne({ _id: data.foodId, userId: req.userId }).lean();
  if (!food) return void res.status(404).json({ error: "Food not found" });
  const entry = await FoodEntry.create({ userId: req.userId, foodId: food._id, date: data.date, servings: data.servings, mealType: data.mealType, snapshot: { name: food.name, calories: food.calories, proteins: food.proteins, fats: food.fats, carbs: food.carbs, cost: food.cost } });
  res.status(201).json(entry);
}));
router.patch("/entries/:id", asyncHandler(async (req, res) => {
  const data = parseBody(entrySchema.pick({ date: true, servings: true, mealType: true }).partial(), req);
  const entry = await FoodEntry.findOneAndUpdate({ _id: req.params.id, userId: req.userId }, data, { returnDocument: "after", runValidators: true });
  if (!entry) return void res.status(404).json({ error: "Food entry not found" });
  res.json(entry);
}));
router.delete("/entries/:id", asyncHandler(async (req, res) => {
  const entry = await FoodEntry.findOneAndDelete({ _id: req.params.id, userId: req.userId });
  if (!entry) return void res.status(404).json({ error: "Food entry not found" });
  res.status(204).end();
}));

router.get("/templates", asyncHandler(async (req, res) => res.json(await MealTemplate.find({ userId: req.userId }).populate("items.foodId").sort({ name: 1 }).lean())));
router.post("/templates", asyncHandler(async (req, res) => res.status(201).json(await MealTemplate.create({ ...parseBody(templateSchema, req), userId: req.userId }))));
router.patch("/templates/:id", asyncHandler(async (req, res) => {
  const template = await MealTemplate.findOneAndUpdate({ _id: req.params.id, userId: req.userId }, parseBody(templateSchema.partial(), req), { returnDocument: "after", runValidators: true });
  if (!template) return void res.status(404).json({ error: "Template not found" });
  res.json(template);
}));
router.delete("/templates/:id", asyncHandler(async (req, res) => {
  const template = await MealTemplate.findOneAndDelete({ _id: req.params.id, userId: req.userId });
  if (!template) return void res.status(404).json({ error: "Template not found" });
  res.status(204).end();
}));
router.post("/templates/:id/apply", asyncHandler(async (req, res) => {
  const { date } = parseBody(z.object({ date: z.iso.date().default(() => isoDate()) }), req);
  const template = await MealTemplate.findOne({ _id: req.params.id, userId: req.userId }).lean();
  if (!template) return void res.status(404).json({ error: "Template not found" });
  const foods = await Food.find({ userId: req.userId, _id: { $in: template.items.map((item) => item.foodId) } }).lean();
  const foodMap = new Map(foods.map((food) => [food._id.toString(), food]));
  const entries = template.items.flatMap((item) => {
    const food = foodMap.get(item.foodId.toString());
    return food ? [{ userId: req.userId, foodId: food._id, date, servings: item.servings, mealType: item.mealType, snapshot: { name: food.name, calories: food.calories, proteins: food.proteins, fats: food.fats, carbs: food.carbs, cost: food.cost } }] : [];
  });
  res.status(201).json(await FoodEntry.insertMany(entries));
}));

export default router;
