import { Router } from "express";
import { z } from "zod";
import type mongoose from "mongoose";
import { asyncHandler, parseBody, parseQuery } from "../lib/http.js";
import { Client, ClientInteraction, CLIENT_STATUSES, type ClientDocument } from "../models/index.js";

const router = Router();
const nullableDate = z.union([z.iso.datetime(), z.literal(""), z.null()]).optional().transform((value) => value === "" ? null : value);
const clientSchema = z.object({
  name: z.string().trim().min(1).max(160), niche: z.string().max(160).default(""), contact: z.string().max(200).default(""),
  link: z.union([z.url(), z.literal("")]).default(""), source: z.string().max(160).default(""), offer: z.string().max(500).default(""),
  value: z.number().nonnegative().default(0), status: z.enum(CLIENT_STATUSES).default("new"), notes: z.string().max(5000).default(""), nextContactAt: nullableDate
});
const interactionSchema = z.object({ type: z.enum(["note", "contact", "reply", "demo", "sale", "status_change"]), text: z.string().trim().min(1), happenedAt: z.iso.datetime().optional() });

router.get("/followups", asyncHandler(async (req, res) => {
  const { until } = parseQuery(z.object({ until: z.iso.datetime().optional() }), req);
  const terminal = ["paid", "completed", "rejected"];
  const filter = { userId: req.userId, nextContactAt: { $ne: null, $lte: until ? new Date(until) : new Date() }, status: { $nin: terminal } } as mongoose.QueryFilter<ClientDocument>;
  res.json(await Client.find(filter).sort({ nextContactAt: 1 }).lean());
}));
router.get("/", asyncHandler(async (req, res) => {
  const query = parseQuery(z.object({ status: z.enum(CLIENT_STATUSES).optional(), search: z.string().optional() }), req);
  const filter: Record<string, unknown> = { userId: req.userId };
  if (query.status) filter.status = query.status;
  if (query.search) filter.$or = ["name", "niche", "contact", "offer"].map((key) => ({ [key]: { $regex: query.search, $options: "i" } }));
  res.json(await Client.find(filter).sort({ updatedAt: -1 }).lean());
}));
router.post("/", asyncHandler(async (req, res) => {
  const client = await Client.create({ ...parseBody(clientSchema, req), userId: req.userId });
  await ClientInteraction.create({ userId: req.userId, clientId: client._id, type: "note", text: "Клиент добавлен" });
  res.status(201).json(client);
}));
router.patch("/:id", asyncHandler(async (req, res) => {
  const data = parseBody(clientSchema.partial(), req);
  const previous = await Client.findOne({ _id: req.params.id, userId: req.userId });
  if (!previous) return void res.status(404).json({ error: "Client not found" });
  const oldStatus = previous.status;
  Object.assign(previous, data);
  await previous.save();
  if (data.status && data.status !== oldStatus) await ClientInteraction.create({ userId: req.userId, clientId: previous._id, type: "status_change", text: `${oldStatus} → ${data.status}` });
  res.json(previous);
}));
router.delete("/:id", asyncHandler(async (req, res) => {
  const client = await Client.findOneAndDelete({ _id: req.params.id, userId: req.userId });
  if (!client) return void res.status(404).json({ error: "Client not found" });
  await ClientInteraction.deleteMany({ userId: req.userId, clientId: client._id });
  res.status(204).end();
}));
router.get("/:id/interactions", asyncHandler(async (req, res) => {
  const client = await Client.exists({ _id: req.params.id, userId: req.userId });
  if (!client) return void res.status(404).json({ error: "Client not found" });
  res.json(await ClientInteraction.find({ userId: req.userId, clientId: req.params.id }).sort({ happenedAt: -1 }).lean());
}));
router.post("/:id/interactions", asyncHandler(async (req, res) => {
  const client = await Client.findOne({ _id: req.params.id, userId: req.userId });
  if (!client) return void res.status(404).json({ error: "Client not found" });
  const data = parseBody(interactionSchema, req);
  const interaction = await ClientInteraction.create({ ...data, happenedAt: data.happenedAt ? new Date(data.happenedAt) : new Date(), userId: req.userId, clientId: client._id });
  res.status(201).json(interaction);
}));

export default router;
