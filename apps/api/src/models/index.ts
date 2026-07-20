import mongoose, { type InferSchemaType, type Model } from "mongoose";

const { Schema, model, models } = mongoose;

const goalsSchema = new Schema({
  calories: { type: Number, default: 2200, min: 0 },
  proteins: { type: Number, default: 150, min: 0 },
  fats: { type: Number, default: 70, min: 0 },
  carbs: { type: Number, default: 240, min: 0 },
  waterMl: { type: Number, default: 2500, min: 0 },
  steps: { type: Number, default: 10000, min: 0 },
  sleepHours: { type: Number, default: 8, min: 0 },
  workMinutes: { type: Number, default: 360, min: 0 },
  contacts: { type: Number, default: 10, min: 0 },
  replies: { type: Number, default: 3, min: 0 },
  demos: { type: Number, default: 1, min: 0 },
  sales: { type: Number, default: 1, min: 0 },
  income: { type: Number, default: 10000, min: 0 }
}, { _id: false });

const remindersSchema = new Schema({
  enabled: { type: Boolean, default: true },
  morningTime: { type: String, default: "08:00" },
  followupTime: { type: String, default: "11:00" },
  eveningTime: { type: String, default: "21:30" }
}, { _id: false });

const userSchema = new Schema({
  telegramId: { type: Number, required: true, unique: true, index: true },
  chatId: Number,
  firstName: { type: String, required: true },
  lastName: String,
  username: String,
  locale: { type: String, default: "ru" },
  timezone: { type: String, default: "Asia/Krasnoyarsk" },
  goals: { type: goalsSchema, default: () => ({}) },
  reminders: { type: remindersSchema, default: () => ({}) }
}, { timestamps: true });
export type UserDocument = InferSchemaType<typeof userSchema>;
export const User = (models.User as Model<UserDocument> | undefined) ?? model<UserDocument>("User", userSchema);

const foodSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  name: { type: String, required: true, trim: true },
  calories: { type: Number, required: true, min: 0 },
  proteins: { type: Number, required: true, min: 0 },
  fats: { type: Number, required: true, min: 0 },
  carbs: { type: Number, required: true, min: 0 },
  cost: { type: Number, required: true, min: 0 },
  favorite: { type: Boolean, default: false }
}, { timestamps: true });
foodSchema.index({ userId: 1, name: 1 }, { unique: true });
export type FoodDocument = InferSchemaType<typeof foodSchema>;
export const Food = (models.Food as Model<FoodDocument> | undefined) ?? model<FoodDocument>("Food", foodSchema);

const nutritionSnapshot = {
  name: { type: String, required: true }, calories: { type: Number, required: true },
  proteins: { type: Number, required: true }, fats: { type: Number, required: true },
  carbs: { type: Number, required: true }, cost: { type: Number, required: true }
};
const foodEntrySchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  foodId: { type: Schema.Types.ObjectId, ref: "Food", required: true },
  date: { type: String, required: true, index: true },
  mealType: { type: String, enum: ["breakfast", "lunch", "dinner", "snack"], default: "lunch" },
  servings: { type: Number, required: true, min: 0.1, default: 1 },
  snapshot: { type: nutritionSnapshot, required: true }
}, { timestamps: true });
foodEntrySchema.index({ userId: 1, date: 1 });
export type FoodEntryDocument = InferSchemaType<typeof foodEntrySchema>;
export const FoodEntry = (models.FoodEntry as Model<FoodEntryDocument> | undefined) ?? model<FoodEntryDocument>("FoodEntry", foodEntrySchema);

const mealTemplateSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  name: { type: String, required: true },
  items: [{
    foodId: { type: Schema.Types.ObjectId, ref: "Food", required: true },
    servings: { type: Number, default: 1, min: 0.1 },
    mealType: { type: String, enum: ["breakfast", "lunch", "dinner", "snack"], default: "lunch" }
  }]
}, { timestamps: true });
mealTemplateSchema.index({ userId: 1, name: 1 }, { unique: true });
export type MealTemplateDocument = InferSchemaType<typeof mealTemplateSchema>;
export const MealTemplate = (models.MealTemplate as Model<MealTemplateDocument> | undefined) ?? model<MealTemplateDocument>("MealTemplate", mealTemplateSchema);

const interactionSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  clientId: { type: Schema.Types.ObjectId, ref: "Client", required: true, index: true },
  type: { type: String, enum: ["note", "contact", "reply", "demo", "sale", "status_change"], required: true },
  text: { type: String, required: true },
  happenedAt: { type: Date, default: Date.now }
}, { timestamps: true });
export type ClientInteractionDocument = InferSchemaType<typeof interactionSchema>;
export const ClientInteraction = (models.ClientInteraction as Model<ClientInteractionDocument> | undefined) ?? model<ClientInteractionDocument>("ClientInteraction", interactionSchema);

export const CLIENT_STATUSES = ["new", "contacted", "replied", "interested", "demo_sent", "negotiating", "waiting_payment", "paid", "completed", "rejected"] as const;
const clientSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  name: { type: String, required: true, trim: true },
  niche: { type: String, default: "" },
  contact: { type: String, default: "" },
  link: { type: String, default: "" },
  source: { type: String, default: "" },
  offer: { type: String, default: "" },
  value: { type: Number, default: 0, min: 0 },
  status: { type: String, enum: CLIENT_STATUSES, default: "new", index: true },
  notes: { type: String, default: "" },
  nextContactAt: { type: Date, default: null, index: true }
}, { timestamps: true });
clientSchema.index({ userId: 1, status: 1 });
export type ClientDocument = InferSchemaType<typeof clientSchema>;
export const Client = (models.Client as Model<ClientDocument> | undefined) ?? model<ClientDocument>("Client", clientSchema);

const projectSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  name: { type: String, required: true },
  color: { type: String, default: "#6366f1" },
  archived: { type: Boolean, default: false }
}, { timestamps: true });
projectSchema.index({ userId: 1, name: 1 }, { unique: true });
export type ProjectDocument = InferSchemaType<typeof projectSchema>;
export const Project = (models.Project as Model<ProjectDocument> | undefined) ?? model<ProjectDocument>("Project", projectSchema);

const taskSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
  title: { type: String, required: true },
  dueDate: { type: String, default: null },
  completed: { type: Boolean, default: false },
  completedAt: { type: Date, default: null }
}, { timestamps: true });
export type TaskDocument = InferSchemaType<typeof taskSchema>;
export const Task = (models.Task as Model<TaskDocument> | undefined) ?? model<TaskDocument>("Task", taskSchema);

const workSessionSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
  date: { type: String, required: true, index: true },
  type: { type: String, enum: ["deep_work", "sales", "meeting", "admin", "learning", "other"], required: true },
  durationMinutes: { type: Number, required: true, min: 1 },
  result: { type: String, default: "" },
  actionsCompleted: { type: Number, default: 0, min: 0 },
  startedAt: { type: Date, required: true },
  endedAt: { type: Date, required: true }
}, { timestamps: true });
workSessionSchema.index({ userId: 1, date: 1 });
export type WorkSessionDocument = InferSchemaType<typeof workSessionSchema>;
export const WorkSession = (models.WorkSession as Model<WorkSessionDocument> | undefined) ?? model<WorkSessionDocument>("WorkSession", workSessionSchema);

const transactionSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  type: { type: String, enum: ["income", "expense"], required: true },
  amount: { type: Number, required: true, min: 0.01 },
  category: { type: String, required: true },
  description: { type: String, default: "" },
  date: { type: String, required: true, index: true }
}, { timestamps: true });
transactionSchema.index({ userId: 1, date: 1 });
export type TransactionDocument = InferSchemaType<typeof transactionSchema>;
export const Transaction = (models.Transaction as Model<TransactionDocument> | undefined) ?? model<TransactionDocument>("Transaction", transactionSchema);

const habitSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  name: { type: String, required: true },
  icon: { type: String, default: "check" },
  active: { type: Boolean, default: true },
  order: { type: Number, default: 0 }
}, { timestamps: true });
habitSchema.index({ userId: 1, name: 1 }, { unique: true });
export type HabitDocument = InferSchemaType<typeof habitSchema>;
export const Habit = (models.Habit as Model<HabitDocument> | undefined) ?? model<HabitDocument>("Habit", habitSchema);

const dailyLogSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  date: { type: String, required: true, index: true },
  waterMl: { type: Number, default: 0, min: 0 },
  steps: { type: Number, default: 0, min: 0 },
  sleepHours: { type: Number, default: 0, min: 0, max: 24 },
  workout: { type: Boolean, default: false },
  wakeTime: { type: String, default: "" },
  bedTime: { type: String, default: "" },
  completedHabits: [{ type: Schema.Types.ObjectId, ref: "Habit" }]
}, { timestamps: true });
dailyLogSchema.index({ userId: 1, date: 1 }, { unique: true });
export type DailyLogDocument = InferSchemaType<typeof dailyLogSchema>;
export const DailyLog = (models.DailyLog as Model<DailyLogDocument> | undefined) ?? model<DailyLogDocument>("DailyLog", dailyLogSchema);

const notificationLogSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  type: { type: String, enum: ["morning", "followup", "evening"], required: true },
  date: { type: String, required: true }
}, { timestamps: true });
notificationLogSchema.index({ userId: 1, type: 1, date: 1 }, { unique: true });
export type NotificationLogDocument = InferSchemaType<typeof notificationLogSchema>;
export const NotificationLog = (models.NotificationLog as Model<NotificationLogDocument> | undefined) ?? model<NotificationLogDocument>("NotificationLog", notificationLogSchema);
