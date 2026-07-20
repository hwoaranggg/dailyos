import { Router } from "express";
import { z } from "zod";
import { asyncHandler, parseBody, parseQuery } from "../lib/http.js";
import { isoDate } from "../lib/date.js";
import { Project, Task, WorkSession } from "../models/index.js";

const router = Router();
const projectSchema = z.object({ name: z.string().trim().min(1).max(100), color: z.string().regex(/^#[0-9a-f]{6}$/i).default("#6366f1"), archived: z.boolean().optional() });
const taskSchema = z.object({ projectId: z.string().min(1), title: z.string().trim().min(1).max(300), dueDate: z.union([z.iso.date(), z.literal(""), z.null()]).optional(), completed: z.boolean().optional() });
const sessionSchema = z.object({
  projectId: z.string().min(1), date: z.iso.date().default(() => isoDate()), type: z.enum(["deep_work", "sales", "meeting", "admin", "learning", "other"]),
  durationMinutes: z.number().int().min(1), result: z.string().max(2000).default(""), actionsCompleted: z.number().int().nonnegative().default(0),
  startedAt: z.iso.datetime(), endedAt: z.iso.datetime()
});

router.get("/projects", asyncHandler(async (req, res) => res.json(await Project.find({ userId: req.userId }).sort({ archived: 1, name: 1 }).lean())));
router.post("/projects", asyncHandler(async (req, res) => res.status(201).json(await Project.create({ ...parseBody(projectSchema, req), userId: req.userId }))));
router.patch("/projects/:id", asyncHandler(async (req, res) => {
  const project = await Project.findOneAndUpdate({ _id: req.params.id, userId: req.userId }, parseBody(projectSchema.partial(), req), { returnDocument: "after", runValidators: true });
  if (!project) return void res.status(404).json({ error: "Project not found" });
  res.json(project);
}));
router.delete("/projects/:id", asyncHandler(async (req, res) => {
  const used = await Promise.all([Task.exists({ userId: req.userId, projectId: req.params.id }), WorkSession.exists({ userId: req.userId, projectId: req.params.id })]);
  if (used.some(Boolean)) return void res.status(409).json({ error: "Archive a project that already has tasks or sessions" });
  const project = await Project.findOneAndDelete({ _id: req.params.id, userId: req.userId });
  if (!project) return void res.status(404).json({ error: "Project not found" });
  res.status(204).end();
}));

router.get("/tasks", asyncHandler(async (req, res) => {
  const query = parseQuery(z.object({ projectId: z.string().optional(), completed: z.string().optional() }), req);
  const filter: Record<string, unknown> = { userId: req.userId };
  if (query.projectId) filter.projectId = query.projectId;
  if (query.completed) filter.completed = query.completed === "true";
  res.json(await Task.find(filter).populate("projectId").sort({ completed: 1, dueDate: 1, createdAt: -1 }).lean());
}));
router.post("/tasks", asyncHandler(async (req, res) => {
  const data = parseBody(taskSchema, req);
  if (!await Project.exists({ _id: data.projectId, userId: req.userId })) return void res.status(404).json({ error: "Project not found" });
  res.status(201).json(await Task.create({ ...data, dueDate: data.dueDate || null, userId: req.userId }));
}));
router.patch("/tasks/:id", asyncHandler(async (req, res) => {
  const data = parseBody(taskSchema.partial(), req);
  const update: Record<string, unknown> = { ...data };
  if (data.dueDate === "" || data.dueDate === null) update.dueDate = null;
  if (data.completed !== undefined) update.completedAt = data.completed ? new Date() : null;
  const task = await Task.findOneAndUpdate({ _id: req.params.id, userId: req.userId }, update, { returnDocument: "after", runValidators: true });
  if (!task) return void res.status(404).json({ error: "Task not found" });
  res.json(task);
}));
router.delete("/tasks/:id", asyncHandler(async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, userId: req.userId });
  if (!task) return void res.status(404).json({ error: "Task not found" });
  res.status(204).end();
}));

router.get("/sessions", asyncHandler(async (req, res) => {
  const query = parseQuery(z.object({ date: z.iso.date().optional(), from: z.iso.date().optional(), to: z.iso.date().optional(), projectId: z.string().optional() }), req);
  const filter: Record<string, unknown> = { userId: req.userId };
  if (query.date) filter.date = query.date;
  else if (query.from || query.to) filter.date = { ...(query.from ? { $gte: query.from } : {}), ...(query.to ? { $lte: query.to } : {}) };
  if (query.projectId) filter.projectId = query.projectId;
  res.json(await WorkSession.find(filter).populate("projectId").sort({ startedAt: -1 }).lean());
}));
router.post("/sessions", asyncHandler(async (req, res) => {
  const data = parseBody(sessionSchema, req);
  if (!await Project.exists({ _id: data.projectId, userId: req.userId })) return void res.status(404).json({ error: "Project not found" });
  res.status(201).json(await WorkSession.create({ ...data, startedAt: new Date(data.startedAt), endedAt: new Date(data.endedAt), userId: req.userId }));
}));
router.patch("/sessions/:id", asyncHandler(async (req, res) => {
  const data = parseBody(sessionSchema.partial(), req);
  const session = await WorkSession.findOneAndUpdate({ _id: req.params.id, userId: req.userId }, data, { returnDocument: "after", runValidators: true });
  if (!session) return void res.status(404).json({ error: "Session not found" });
  res.json(session);
}));
router.delete("/sessions/:id", asyncHandler(async (req, res) => {
  const session = await WorkSession.findOneAndDelete({ _id: req.params.id, userId: req.userId });
  if (!session) return void res.status(404).json({ error: "Session not found" });
  res.status(204).end();
}));
router.get("/stats", asyncHandler(async (req, res) => {
  const { from, to } = parseQuery(z.object({ from: z.iso.date(), to: z.iso.date() }), req);
  const rows = await WorkSession.aggregate([
    { $match: { userId: req.userId, date: { $gte: from, $lte: to } } },
    { $group: { _id: "$projectId", minutes: { $sum: "$durationMinutes" }, sessions: { $sum: 1 }, actions: { $sum: "$actionsCompleted" } } },
    { $lookup: { from: "projects", localField: "_id", foreignField: "_id", as: "project" } },
    { $unwind: "$project" }, { $project: { _id: 0, projectId: "$_id", name: "$project.name", color: "$project.color", minutes: 1, sessions: 1, actions: 1 } },
    { $sort: { minutes: -1 } }
  ]);
  res.json(rows);
}));

export default router;
