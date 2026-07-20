import cron from "node-cron";
import { Markup, Telegraf } from "telegraf";
import type { Types } from "mongoose";
import { config } from "./config.js";
import { isoDate, localTime } from "./lib/date.js";
import { Client, Food, NotificationLog, Transaction, User, WorkSession } from "./models/index.js";
import { getDashboard } from "./services/dashboard.js";
import { ensureUserDefaults } from "./services/defaults.js";

const money = (value: number) => new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(value) + " ₽";
const webButton = (label: string, path = "/") => Markup.inlineKeyboard([Markup.button.webApp(label, `${config.WEB_APP_URL}${path}`)]);

async function botUser(from: { id: number; first_name: string; last_name?: string; username?: string }, chatId: number) {
  const user = await User.findOneAndUpdate(
    { telegramId: from.id },
    { $set: { firstName: from.first_name, lastName: from.last_name, username: from.username, chatId }, $setOnInsert: { telegramId: from.id } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  );
  await ensureUserDefaults(user._id);
  return user;
}

const formatReport = (dashboard: Awaited<ReturnType<typeof getDashboard>>) => [
  `DailyOS · ${dashboard.date}`,
  `Выполнение дня: ${dashboard.completion}%`,
  `Питание: ${Math.round(dashboard.nutrition.calories)} / ${dashboard.goals.calories} ккал`,
  `Вода: ${dashboard.routine.waterMl} / ${dashboard.goals.waterMl} мл · Шаги: ${dashboard.routine.steps.toLocaleString("ru-RU")}`,
  `Работа: ${Math.floor(dashboard.work.minutes / 60)} ч ${dashboard.work.minutes % 60} мин`,
  `CRM: ${dashboard.crm.newContacts} контактов · ${dashboard.crm.replies} ответов · ${dashboard.crm.demos} демо · ${dashboard.crm.sales} продаж`,
  `Доход: ${money(dashboard.money.income)} / ${money(dashboard.goals.income)}`
].join("\n");

export function createBot() {
  if (!config.BOT_TOKEN) return null;
  const bot = new Telegraf(config.BOT_TOKEN);

  bot.start(async (ctx) => {
    await botUser(ctx.from, ctx.chat.id);
    await ctx.reply("DailyOS готов. Управляй днём из Mini App или используй команды: /today /food /client /income /work /report", webButton("Открыть DailyOS"));
  });
  bot.command("today", async (ctx) => {
    const user = await botUser(ctx.from, ctx.chat.id);
    await ctx.reply(formatReport(await getDashboard(user._id, isoDate(new Date(), user.timezone))), webButton("Открыть сегодня", "/"));
  });
  bot.command("food", async (ctx) => {
    const user = await botUser(ctx.from, ctx.chat.id);
    const favorites = await Food.find({ userId: user._id, favorite: true }).sort({ name: 1 }).limit(8).lean();
    const text = favorites.length ? `Избранные блюда:\n${favorites.map((food) => `• ${food.name} — ${food.calories} ккал`).join("\n")}` : "Избранных блюд пока нет.";
    await ctx.reply(text, webButton("Добавить приём пищи", "/food"));
  });
  bot.command("client", async (ctx) => {
    const user = await botUser(ctx.from, ctx.chat.id);
    const clients = await Client.find({ userId: user._id, nextContactAt: { $ne: null, $lte: new Date() }, status: { $nin: ["paid", "completed", "rejected"] } }).sort({ nextContactAt: 1 }).limit(10).lean();
    const text = clients.length ? `Нужно связаться:\n${clients.map((client) => `• ${client.name} — ${client.status}`).join("\n")}` : "Просроченных follow-up нет.";
    await ctx.reply(text, webButton("Открыть CRM", "/crm"));
  });
  bot.command("income", async (ctx) => {
    const user = await botUser(ctx.from, ctx.chat.id);
    const match = ctx.message.text.match(/^\/income(?:@\w+)?(?:\s+(\d+(?:[.,]\d+)?)(?:\s+(.+))?)?$/i);
    if (match?.[1]) {
      const amount = Number(match[1].replace(",", "."));
      await Transaction.create({ userId: user._id, type: "income", amount, category: "Продажи", description: match[2] || "Добавлено из Telegram", date: isoDate(new Date(), user.timezone) });
      await ctx.reply(`Доход ${money(amount)} сохранён.`, webButton("Открыть финансы", "/money"));
      return;
    }
    const date = isoDate(new Date(), user.timezone);
    const rows = await Transaction.find({ userId: user._id, type: "income", date }).lean();
    await ctx.reply(`Доход сегодня: ${money(rows.reduce((total, row) => total + row.amount, 0))}\nЧтобы добавить: /income 5000 Название`, webButton("Открыть финансы", "/money"));
  });
  bot.command("work", async (ctx) => {
    const user = await botUser(ctx.from, ctx.chat.id);
    const rows = await WorkSession.find({ userId: user._id, date: isoDate(new Date(), user.timezone) }).lean();
    const minutes = rows.reduce((total, row) => total + row.durationMinutes, 0);
    await ctx.reply(`Сегодня: ${Math.floor(minutes / 60)} ч ${minutes % 60} мин · ${rows.reduce((total, row) => total + row.actionsCompleted, 0)} действий`, webButton("Запустить таймер", "/work"));
  });
  bot.command("report", async (ctx) => {
    const user = await botUser(ctx.from, ctx.chat.id);
    await ctx.reply(formatReport(await getDashboard(user._id, isoDate(new Date(), user.timezone))), webButton("Полный отчёт"));
  });
  bot.catch((error) => console.error("Telegram bot error", error));
  return bot;
}

async function reserveNotification(userId: Types.ObjectId, type: "morning" | "followup" | "evening", date: string) {
  try {
    await NotificationLog.create({ userId, type, date });
    return true;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === 11000) return false;
    throw error;
  }
}

export function startNotifications(bot: Telegraf) {
  return cron.schedule("* * * * *", async () => {
    const users = await User.find({ chatId: { $exists: true }, "reminders.enabled": true }).lean();
    for (const user of users) {
      const date = isoDate(new Date(), user.timezone);
      const time = localTime(new Date(), user.timezone);
      let type: "morning" | "followup" | "evening" | null = null;
      if (time === user.reminders.morningTime) type = "morning";
      else if (time === user.reminders.followupTime) type = "followup";
      else if (time === user.reminders.eveningTime) type = "evening";
      if (!type || !await reserveNotification(user._id, type, date)) continue;
      try {
        if (type === "morning") {
          await bot.telegram.sendMessage(user.chatId!, `Доброе утро, ${user.firstName}!\nПлан: ${user.goals.calories} ккал · ${user.goals.workMinutes} мин работы · ${user.goals.contacts} новых контактов · цель ${money(user.goals.income)}.`, webButton("Открыть план"));
        } else if (type === "followup") {
          const count = await Client.countDocuments({ userId: user._id, nextContactAt: { $ne: null, $lte: new Date() }, status: { $nin: ["paid", "completed", "rejected"] } });
          if (count) await bot.telegram.sendMessage(user.chatId!, `Follow-up: сегодня нужно связаться с ${count} клиентами.`, webButton("Открыть CRM", "/crm"));
        } else {
          await bot.telegram.sendMessage(user.chatId!, formatReport(await getDashboard(user._id, date)), webButton("Завершить день"));
        }
      } catch (error) {
        await NotificationLog.deleteOne({ userId: user._id, type, date });
        console.error("Notification error", error);
      }
    }
  });
}
