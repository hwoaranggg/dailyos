import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { config } from "./config.js";
import { errorHandler } from "./lib/http.js";
import { authMiddleware } from "./middleware/auth.js";
import clientsRouter from "./routes/clients.js";
import dashboardRouter from "./routes/dashboard.js";
import foodRouter from "./routes/food.js";
import meRouter from "./routes/me.js";
import moneyRouter from "./routes/money.js";
import routineRouter from "./routes/routine.js";
import workRouter from "./routes/work.js";

export const app = express();
app.disable("x-powered-by");
app.use(helmet({ contentSecurityPolicy: false, frameguard: false }));
app.use((_req, res, next) => {
  res.setHeader("Content-Security-Policy", "frame-ancestors https://telegram.org https://*.telegram.org");
  next();
});
app.use(cors({ origin: config.CLIENT_ORIGIN.split(",").map((item) => item.trim()), credentials: false }));
app.use(express.json({ limit: "1mb" }));
app.use(morgan(config.NODE_ENV === "production" ? "combined" : "dev"));
app.get("/health", (_req, res) => res.json({ status: "ok", service: "dailyos-api" }));
app.use("/api", authMiddleware);
app.use("/api/me", meRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/food", foodRouter);
app.use("/api/clients", clientsRouter);
app.use("/api/work", workRouter);
app.use("/api/money", moneyRouter);
app.use("/api/routine", routineRouter);

const dirname = path.dirname(fileURLToPath(import.meta.url));
const webDist = path.resolve(dirname, "../../web/dist");
if (config.NODE_ENV === "production" && fs.existsSync(webDist)) {
  app.use(express.static(webDist));
  app.get("/{*path}", (_req, res) => res.sendFile(path.join(webDist, "index.html")));
}
app.use((_req, res) => res.status(404).json({ error: "Route not found" }));
app.use(errorHandler);
