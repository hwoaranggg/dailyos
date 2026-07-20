export const isoDate = (date = new Date(), timezone = "UTC") => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date);
  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${map.year}-${map.month}-${map.day}`;
};

export const localTime = (date = new Date(), timezone = "UTC") =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).format(date);

export const dateDaysAgo = (days: number, from: Date | string = new Date()) => {
  const date = typeof from === "string" ? new Date(`${from}T12:00:00.000Z`) : new Date(from);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
};

const localPartsAsUtc = (instant: Date, timezone: string) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
  }).formatToParts(instant);
  const map = Object.fromEntries(parts.map((part) => [part.type, Number(part.value)]));
  return Date.UTC(map.year!, map.month! - 1, map.day!, map.hour!, map.minute!, map.second!);
};

const localDateTimeToUtc = (date: string, timezone: string) => {
  const [year, month, day] = date.split("-").map(Number);
  const desired = Date.UTC(year!, month! - 1, day!, 0, 0, 0);
  let guess = desired;
  for (let iteration = 0; iteration < 3; iteration += 1) guess += desired - localPartsAsUtc(new Date(guess), timezone);
  return new Date(guess);
};

export const zonedDayRange = (date: string, timezone: string) => {
  const following = new Date(`${date}T12:00:00.000Z`);
  following.setUTCDate(following.getUTCDate() + 1);
  const nextDate = following.toISOString().slice(0, 10);
  const start = localDateTimeToUtc(date, timezone);
  const end = new Date(localDateTimeToUtc(nextDate, timezone).getTime() - 1);
  return { start, end };
};
