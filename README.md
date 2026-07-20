# DailyOS

DailyOS — mobile-first Telegram Mini App для ежедневного контроля питания, режима, работы, CRM и денег. Проект рассчитан на личное использование, но каждая коллекция привязана к `userId`, поэтому API и модель данных поддерживают несколько пользователей.

## Что реализовано

- Dashboard с КБЖУ, водой, шагами, сном, работой, CRM-метриками, доходом и общим процентом дня.
- Питание: база блюд, избранное, быстрое добавление, порции, редактирование, история по датам и шаблоны рациона.
- CRM: все 10 статусов, drag-and-drop kanban, поиск, follow-up, карточка клиента и журнал взаимодействий.
- Работа: проекты, задачи, рабочий таймер, тип/результат/действия сессии и статистика времени по проектам.
- Деньги: доходы, расходы, категории, статистика день/неделя/месяц, чистая прибыль, доля питания и дневная цель.
- Режим: привычки, вода, шаги, сон, тренировка, подъём и отбой.
- Telegram-бот: `/today`, `/food`, `/client`, `/income`, `/work`, `/report`, утренний план, follow-up и вечерний отчёт.
- Светлая/тёмная тема, адаптивная нижняя навигация и desktop sidebar.

## Архитектура

```text
dailyos/
├── apps/
│   ├── api/                 Express + TypeScript
│   │   └── src/
│   │       ├── middleware/  проверка Telegram initData
│   │       ├── models/      Mongoose-схемы и индексы
│   │       ├── routes/      REST API по доменам
│   │       ├── services/    dashboard и начальные сущности
│   │       ├── bot.ts       Telegraf-команды и scheduler
│   │       └── seed.ts      воспроизводимые demo-данные
│   └── web/                 React + Vite + Tailwind CSS
│       └── src/
│           ├── components/  layout и UI-примитивы
│           ├── lib/         API client и форматирование
│           └── pages/       семь экранов приложения
├── docker-compose.yml       локальная MongoDB
└── package.json             npm workspaces
```

Frontend передаёт исходную строку `Telegram.WebApp.initData` в `x-telegram-init-data`. Backend независимо вычисляет HMAC-SHA256, проверяет время выдачи и только затем создаёт/обновляет пользователя. В production запрос без валидного `initData` отклоняется. В development доступен явно ограниченный `x-dev-user-id` для работы в обычном браузере.

Основные коллекции: `users`, `foods`, `foodentries`, `mealtemplates`, `clients`, `clientinteractions`, `projects`, `tasks`, `worksessions`, `transactions`, `habits`, `dailylogs`, `notificationlogs`. Составные индексы обеспечивают изоляцию пользователя и быстрые выборки по датам/статусам.

## Локальный запуск

Нужны Node.js 22.12+ и MongoDB 8 (локально или через Docker).

```bash
docker compose up -d mongo
npm install
```

Скопируйте `.env.example` в `.env`. Для запуска без Telegram достаточно значений по умолчанию. Затем:

```bash
npm run seed
npm run dev
```

- Web: `http://localhost:5173`
- API healthcheck: `http://localhost:4000/health`
- Seed-пользователь: Telegram ID из `DEV_TELEGRAM_USER_ID`.

Внимание: `npm run seed` заново создаёт demo-данные только для seed-пользователя. Данные остальных пользователей не затрагиваются.

## Подключение Telegram

1. Создайте бота через BotFather и укажите токен в `BOT_TOKEN`.
2. Разместите приложение на публичном HTTPS-домене и задайте этот адрес в `WEB_APP_URL`.
3. В BotFather настройте Menu Button на тот же URL.
4. Укажите frontend-origin в `CLIENT_ORIGIN`. Несколько origin разделяются запятыми.
5. Запустите API. Бот начнёт long polling и зарегистрирует команды автоматически.

Для локальной проверки внутри Telegram используйте HTTPS-туннель до Vite и временно задайте его URL в `WEB_APP_URL` и Menu Button. Значение `BOT_TOKEN` обязательно для проверки подписи `initData`.

## Переменные окружения

| Переменная | Назначение |
|---|---|
| `MONGODB_URI` | URI MongoDB |
| `BOT_TOKEN` | токен Telegram-бота |
| `WEB_APP_URL` | публичный URL Mini App |
| `API_PORT` | порт Express, по умолчанию `4000` |
| `CLIENT_ORIGIN` | разрешённые CORS-origin через запятую |
| `INIT_DATA_MAX_AGE_SECONDS` | максимальный возраст Telegram initData |
| `DEV_TELEGRAM_USER_ID` | backend ID для development |
| `VITE_API_URL` | URL API; пустое значение использует `/api` и Vite proxy |
| `VITE_DEV_TELEGRAM_USER_ID` | frontend ID для development |

## Команды

```bash
npm run dev        # frontend + backend
npm run seed       # demo-данные
npm run typecheck  # строгая проверка TypeScript
npm run build      # production build обоих приложений
npm run smoke -w @dailyos/api # интеграционный API-тест с in-memory MongoDB
npm start          # запуск собранного API; он также раздаёт apps/web/dist
```

`/income 5000 Название` позволяет записать доход прямо из Telegram. Остальные команды показывают актуальные данные и кнопку нужного экрана Mini App.

## API

Все маршруты ниже, кроме `/health`, требуют Telegram-auth и имеют префикс `/api`.

- `/me`, `/dashboard`
- `/food/foods`, `/food/entries`, `/food/templates`
- `/clients`, `/clients/followups`, `/clients/:id/interactions`
- `/work/projects`, `/work/tasks`, `/work/sessions`, `/work/stats`
- `/money/transactions`, `/money/stats`
- `/routine/habits`, `/routine/daily`

POST создаёт сущность, PATCH редактирует, DELETE удаляет. Mongoose validators и Zod-схемы проверяют входные данные на границе API.
