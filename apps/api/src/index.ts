import { app } from "./app.js";
import { createBot, startNotifications } from "./bot.js";
import { config } from "./config.js";
import { connectDatabase, disconnectDatabase } from "./db.js";

await connectDatabase();
const server = app.listen(config.API_PORT, () => console.log(`DailyOS API listening on http://localhost:${config.API_PORT}`));
const bot = createBot();
const notificationTask = bot ? startNotifications(bot) : null;
if (bot) {
  await bot.telegram.setMyCommands([
    { command: "today", description: "Сводка на сегодня" }, { command: "food", description: "Питание" },
    { command: "client", description: "Клиенты для follow-up" }, { command: "income", description: "Доход" },
    { command: "work", description: "Работа" }, { command: "report", description: "Отчёт дня" }
  ]);
  void bot.launch().then(() => console.log("DailyOS bot started"));
}

const shutdown = async (signal: string) => {
  console.log(`Stopping on ${signal}`);
  notificationTask?.stop();
  bot?.stop(signal);
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await disconnectDatabase();
  process.exit(0);
};
process.once("SIGINT", () => void shutdown("SIGINT"));
process.once("SIGTERM", () => void shutdown("SIGTERM"));
