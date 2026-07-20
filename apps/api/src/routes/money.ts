import { Router } from "express";
import { z } from "zod";
import { asyncHandler, parseBody, parseQuery } from "../lib/http.js";
import { dateDaysAgo, isoDate } from "../lib/date.js";
import { Transaction } from "../models/index.js";

const router = Router();
const schema = z.object({ type: z.enum(["income", "expense"]), amount: z.number().positive(), category: z.string().trim().min(1).max(100), description: z.string().max(500).default(""), date: z.iso.date().default(() => isoDate()) });

router.get("/transactions", asyncHandler(async (req, res) => {
  const query = parseQuery(z.object({ from: z.iso.date().optional(), to: z.iso.date().optional(), type: z.enum(["income", "expense"]).optional() }), req);
  const filter: Record<string, unknown> = { userId: req.userId };
  if (query.from || query.to) filter.date = { ...(query.from ? { $gte: query.from } : {}), ...(query.to ? { $lte: query.to } : {}) };
  if (query.type) filter.type = query.type;
  res.json(await Transaction.find(filter).sort({ date: -1, createdAt: -1 }).lean());
}));
router.post("/transactions", asyncHandler(async (req, res) => res.status(201).json(await Transaction.create({ ...parseBody(schema, req), userId: req.userId }))));
router.patch("/transactions/:id", asyncHandler(async (req, res) => {
  const transaction = await Transaction.findOneAndUpdate({ _id: req.params.id, userId: req.userId }, parseBody(schema.partial(), req), { returnDocument: "after", runValidators: true });
  if (!transaction) return void res.status(404).json({ error: "Transaction not found" });
  res.json(transaction);
}));
router.delete("/transactions/:id", asyncHandler(async (req, res) => {
  const transaction = await Transaction.findOneAndDelete({ _id: req.params.id, userId: req.userId });
  if (!transaction) return void res.status(404).json({ error: "Transaction not found" });
  res.status(204).end();
}));
router.get("/stats", asyncHandler(async (req, res) => {
  const { date } = parseQuery(z.object({ date: z.iso.date().default(() => isoDate()) }), req);
  const monthStart = `${date.slice(0, 7)}-01`;
  const periods = { day: date, week: dateDaysAgo(6, date), month: monthStart };
  const transactions = await Transaction.find({ userId: req.userId, date: { $gte: [periods.day, periods.week, periods.month].sort()[0], $lte: date } }).lean();
  const summarize = (from: string) => {
    const items = transactions.filter((item) => item.date >= from);
    const income = items.filter((item) => item.type === "income").reduce((total, item) => total + item.amount, 0);
    const expenses = items.filter((item) => item.type === "expense").reduce((total, item) => total + item.amount, 0);
    const foodExpenses = items.filter((item) => item.type === "expense" && item.category.toLowerCase().includes("питан")).reduce((total, item) => total + item.amount, 0);
    return { income, expenses, profit: income - expenses, foodExpensePercent: expenses ? Math.round(foodExpenses / expenses * 100) : 0 };
  };
  res.json({ day: summarize(periods.day), week: summarize(periods.week), month: summarize(periods.month) });
}));

export default router;
