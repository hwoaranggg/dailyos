import { config } from "./config.js";
import { connectDatabase, disconnectDatabase } from "./db.js";
import { isoDate } from "./lib/date.js";
import { Client, ClientInteraction, DailyLog, Food, FoodEntry, Habit, MealTemplate, Project, Task, Transaction, User, WorkSession } from "./models/index.js";
import { ensureUserDefaults } from "./services/defaults.js";

await connectDatabase();
try {
  const user = await User.findOneAndUpdate(
    { telegramId: config.DEV_TELEGRAM_USER_ID },
    { $set: { firstName: "Даниил", username: "dailyos_dev", timezone: "Asia/Krasnoyarsk", goals: { calories: 2200, proteins: 150, fats: 70, carbs: 240, waterMl: 2500, steps: 10000, sleepHours: 8, workMinutes: 360, contacts: 10, replies: 3, demos: 1, sales: 1, income: 10000 }, reminders: { enabled: true, morningTime: "08:00", followupTime: "11:00", eveningTime: "21:30" } }, $setOnInsert: { telegramId: config.DEV_TELEGRAM_USER_ID } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  );
  await Promise.all([Food.deleteMany({ userId: user._id }), FoodEntry.deleteMany({ userId: user._id }), MealTemplate.deleteMany({ userId: user._id }), Client.deleteMany({ userId: user._id }), ClientInteraction.deleteMany({ userId: user._id }), Task.deleteMany({ userId: user._id }), WorkSession.deleteMany({ userId: user._id }), Transaction.deleteMany({ userId: user._id }), DailyLog.deleteMany({ userId: user._id })]);
  await ensureUserDefaults(user._id);
  const projectRows = await Project.find({ userId: user._id });
  const project = (name: string) => projectRows.find((item) => item.name === name)!;
  const foods = await Food.create([
    { userId: user._id, name: "Овсянка с ягодами", calories: 420, proteins: 18, fats: 11, carbs: 62, cost: 180, favorite: true },
    { userId: user._id, name: "Курица с гречкой", calories: 610, proteins: 52, fats: 17, carbs: 65, cost: 310, favorite: true },
    { userId: user._id, name: "Творог и банан", calories: 330, proteins: 31, fats: 7, carbs: 38, cost: 210, favorite: true },
    { userId: user._id, name: "Лосось с овощами", calories: 540, proteins: 43, fats: 29, carbs: 24, cost: 620, favorite: false },
    { userId: user._id, name: "Протеиновый шейк", calories: 210, proteins: 32, fats: 3, carbs: 16, cost: 150, favorite: true }
  ]);
  const today = isoDate(new Date(), user.timezone);
  const byName = (name: string) => foods.find((item) => item.name === name)!;
  const entry = (name: string, mealType: "breakfast" | "lunch" | "dinner" | "snack") => { const food = byName(name); return { userId: user._id, foodId: food._id, date: today, servings: 1, mealType, snapshot: { name: food.name, calories: food.calories, proteins: food.proteins, fats: food.fats, carbs: food.carbs, cost: food.cost } }; };
  await FoodEntry.insertMany([entry("Овсянка с ягодами", "breakfast"), entry("Курица с гречкой", "lunch"), entry("Протеиновый шейк", "snack")]);
  await MealTemplate.create({ userId: user._id, name: "Базовый день", items: [{ foodId: byName("Овсянка с ягодами")._id, servings: 1, mealType: "breakfast" }, { foodId: byName("Курица с гречкой")._id, servings: 1, mealType: "lunch" }, { foodId: byName("Творог и банан")._id, servings: 1, mealType: "dinner" }] });

  const followup = new Date(Date.now() - 60 * 60 * 1000);
  const clients = await Client.create([
    { userId: user._id, name: "Анна · Yoga Flow", niche: "Онлайн-фитнес", contact: "@annayoga", link: "https://t.me/annayoga", source: "Telegram", offer: "Бот для подписки и прогрева", value: 65000, status: "interested", notes: "Нужна интеграция с оплатой", nextContactAt: followup },
    { userId: user._id, name: "Игорь · AutoLead", niche: "Автосервис", contact: "+7 900 000-00-00", source: "Рекомендация", offer: "CRM-бот", value: 90000, status: "demo_sent", notes: "Отправлена запись демо", nextContactAt: new Date(Date.now() + 24 * 60 * 60 * 1000) },
    { userId: user._id, name: "Михаил · XR Lab", niche: "XR", contact: "@xrlab", link: "https://t.me/xrlab", source: "Холодный контакт", offer: "XRadar аналитика", value: 120000, status: "negotiating", notes: "Обсуждаем пилот" },
    { userId: user._id, name: "Мария · Kids Club", niche: "Образование", contact: "@kidsclub", source: "Контент", offer: "Telegram Mini App", value: 75000, status: "new", notes: "" },
    { userId: user._id, name: "Studio North", niche: "Дизайн", contact: "hello@north.example", source: "Партнёр", offer: "Клиентский бот", value: 50000, status: "paid", notes: "Предоплата получена" }
  ]);
  await ClientInteraction.create([
    { userId: user._id, clientId: clients[0]!._id, type: "contact", text: "Отправлено первое сообщение" },
    { userId: user._id, clientId: clients[0]!._id, type: "reply", text: "Заинтересовалась, запросила примеры" },
    { userId: user._id, clientId: clients[1]!._id, type: "demo", text: "Отправлена демонстрация CRM-бота" },
    { userId: user._id, clientId: clients[4]!._id, type: "sale", text: "Получена предоплата" }
  ]);
  await Task.create([
    { userId: user._id, projectId: project("Продажи")._id, title: "Сделать 10 новых касаний", dueDate: today },
    { userId: user._id, projectId: project("XRadar")._id, title: "Проверить новый источник данных", dueDate: today },
    { userId: user._id, projectId: project("Контент")._id, title: "Подготовить пост-кейс", completed: true, completedAt: new Date() }
  ]);
  const sessionStart = new Date(Date.now() - 95 * 60 * 1000);
  await WorkSession.create({ userId: user._id, projectId: project("Продажи")._id, date: today, type: "sales", durationMinutes: 90, result: "8 новых контактов, 2 ответа", actionsCompleted: 10, startedAt: sessionStart, endedAt: new Date(sessionStart.getTime() + 90 * 60 * 1000) });
  await Transaction.create([
    { userId: user._id, type: "income", amount: 25000, category: "Клиенты", description: "Предоплата Studio North", date: today },
    { userId: user._id, type: "expense", amount: 840, category: "Питание", description: "Продукты", date: today },
    { userId: user._id, type: "expense", amount: 1490, category: "Сервисы", description: "Хостинг", date: today }
  ]);
  const habits = await Habit.find({ userId: user._id }).sort({ order: 1 });
  await DailyLog.create({ userId: user._id, date: today, waterMl: 1500, steps: 6840, sleepHours: 7.5, workout: true, wakeTime: "07:40", bedTime: "23:45", completedHabits: habits.slice(0, 2).map((item) => item._id) });
  console.log(`Seed complete for Telegram user ${user.telegramId} (${today})`);
} finally {
  await disconnectDatabase();
}
