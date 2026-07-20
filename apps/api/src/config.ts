import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { z } from "zod";

const rootEnv = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../.env");
dotenv.config({ path: rootEnv, quiet: true });
dotenv.config({ quiet: true });

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  MONGODB_URI: z.string().default("mongodb://127.0.0.1:27017/dailyos"),
  BOT_TOKEN: z.string().default(""),
  WEB_APP_URL: z.string().url().default("http://localhost:5173"),
  API_PORT: z.coerce.number().int().positive().default(4000),
  CLIENT_ORIGIN: z.string().default("http://localhost:5173"),
  INIT_DATA_MAX_AGE_SECONDS: z.coerce.number().int().positive().default(86400),
  DEV_TELEGRAM_USER_ID: z.coerce.number().int().positive().default(100000001)
});

export const config = schema.parse(process.env);
