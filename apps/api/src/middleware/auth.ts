import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import type { Types } from "mongoose";
import { config } from "../config.js";
import { User } from "../models/index.js";
import { ensureUserDefaults } from "../services/defaults.js";

type TelegramUser = { id: number; first_name: string; last_name?: string; username?: string; language_code?: string };

declare global {
  namespace Express {
    interface Request { userId: Types.ObjectId; telegramUser: TelegramUser }
  }
}

export function validateInitData(initData: string): TelegramUser {
  if (!config.BOT_TOKEN) throw new Error("BOT_TOKEN is required for Telegram authentication");
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash || !/^[a-f0-9]{64}$/i.test(hash)) throw new Error("Invalid Telegram initData hash");
  params.delete("hash");
  const dataCheckString = [...params.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => `${key}=${value}`).join("\n");
  const secretKey = crypto.createHmac("sha256", "WebAppData").update(config.BOT_TOKEN).digest();
  const calculated = crypto.createHmac("sha256", secretKey).update(dataCheckString).digest();
  const supplied = Buffer.from(hash, "hex");
  if (supplied.length !== calculated.length || !crypto.timingSafeEqual(supplied, calculated)) throw new Error("Invalid Telegram initData signature");
  const authDate = Number(params.get("auth_date"));
  if (!authDate || Math.floor(Date.now() / 1000) - authDate > config.INIT_DATA_MAX_AGE_SECONDS) throw new Error("Telegram initData has expired");
  const rawUser = params.get("user");
  if (!rawUser) throw new Error("Telegram user is missing");
  const user = JSON.parse(rawUser) as TelegramUser;
  if (!user.id || !user.first_name) throw new Error("Invalid Telegram user");
  return user;
}

export async function authMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    const initData = req.header("x-telegram-init-data") || req.header("authorization")?.replace(/^tma\s+/i, "");
    let telegramUser: TelegramUser;
    if (initData) {
      telegramUser = validateInitData(initData);
    } else if (config.NODE_ENV !== "production") {
      const devId = Number(req.header("x-dev-user-id") || config.DEV_TELEGRAM_USER_ID);
      telegramUser = { id: devId, first_name: "DailyOS Dev", username: "dailyos_dev", language_code: "ru" };
    } else {
      res.status(401).json({ error: "Telegram initData is required" });
      return;
    }

    const user = await User.findOneAndUpdate(
      { telegramId: telegramUser.id },
      { $set: { firstName: telegramUser.first_name, lastName: telegramUser.last_name, username: telegramUser.username, locale: telegramUser.language_code || "ru" }, $setOnInsert: { telegramId: telegramUser.id } },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );
    await ensureUserDefaults(user._id);
    req.userId = user._id;
    req.telegramUser = telegramUser;
    next();
  } catch (error) {
    res.status(401).json({ error: error instanceof Error ? error.message : "Authentication failed" });
  }
}
