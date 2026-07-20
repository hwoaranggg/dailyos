import { Router } from "express";
import { z } from "zod";
import { asyncHandler, parseQuery } from "../lib/http.js";
import { isoDate } from "../lib/date.js";
import { getDashboard } from "../services/dashboard.js";

const router = Router();
router.get("/", asyncHandler(async (req, res) => {
  const { date } = parseQuery(z.object({ date: z.iso.date().optional() }), req);
  res.json(await getDashboard(req.userId, date || isoDate()));
}));
export default router;
