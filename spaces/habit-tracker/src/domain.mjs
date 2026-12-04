import { parseDay, shiftDay, dateKey } from "./storage.mjs";
export const templates = [
  {
    id: "water",
    description: {
      en: "A glass of water. A little refresh for your day.",
      zh: "补一点水，让身体舒展一下。",
    },
    icon: "Droplets",
    color: "#709fb1",
    en: "Drink water",
    zh: "好好喝水",
    time: "08:00",
  },
  {
    id: "read",
    description: {
      en: "A few pages. A little time just for you.",
      zh: "翻开几页，留一会儿给自己。",
    },
    icon: "BookOpen",
    color: "#b89b75",
    en: "Read a little",
    zh: "读几页书",
    time: "21:00",
  },
  {
    id: "move",
    description: {
      en: "Stretch, move, and find a little energy.",
      zh: "活动身体，找回轻盈的状态。",
    },
    icon: "Dumbbell",
    color: "#9eab83",
    en: "Move your body",
    zh: "动一动身体",
    time: "07:30",
  },
  {
    id: "mind",
    description: {
      en: "Breathe slowly. Make a little room for calm.",
      zh: "慢慢呼吸，安静地待一会儿。",
    },
    icon: "Sun",
    color: "#c58c76",
    en: "A quiet moment",
    zh: "静心一刻",
    time: "07:00",
  },
  {
    id: "sleep",
    description: {
      en: "Wind down gently. Rest for tomorrow.",
      zh: "把今天放下，给明天留点精神。",
    },
    icon: "Moon",
    color: "#9596b0",
    en: "Wind down early",
    zh: "早点休息",
    time: "22:30",
  },
  {
    id: "walk",
    description: {
      en: "Step outside and enjoy a breath of fresh air.",
      zh: "走到外面，感受一点新鲜空气。",
    },
    icon: "Footprints",
    color: "#87a297",
    en: "Go for a walk",
    zh: "出门走走",
    time: "18:00",
  },
];
export const colors = [
  "#709fb1",
  "#b89b75",
  "#9eab83",
  "#c58c76",
  "#9596b0",
  "#87a297",
];
export function isDue(habit, date) {
  return date >= habit.start && habit.days.includes(parseDay(date).getDay());
}
export function completion(habits, date) {
  const due = habits.filter((h) => isDue(h, date));
  return {
    due,
    done: due.filter((h) => h.checks[date]).length,
    total: due.length,
  };
}
export function streak(habit, today = dateKey()) {
  let date = today,
    count = 0,
    started = false;
  for (
    let i = 0;
    i < 36600 && date >= habit.start;
    i++, date = shiftDay(date, -1)
  ) {
    if (!isDue(habit, date)) continue;
    if (habit.checks[date]) {
      count++;
      started = true;
    } else if (started || date !== today) break;
  }
  return count;
}
export function weekRate(habits, today = dateKey()) {
  let done = 0,
    total = 0;
  for (let i = 0; i < 7; i++) {
    const c = completion(habits, shiftDay(today, -i));
    done += c.done;
    total += c.total;
  }
  return { done, total, rate: total ? Math.round((done / total) * 100) : 0 };
}
export function toggle(habit, date) {
  if (!isDue(habit, date) || date > dateKey()) return habit;
  const checks = { ...habit.checks };
  if (checks[date]) delete checks[date];
  else checks[date] = true;
  return { ...habit, checks };
}
export function validate(value) {
  return (
    value?.schema === 1 &&
    ["en", "zh-CN"].includes(value.lang) &&
    Array.isArray(value.habits) &&
    value.habits.every(
      (h) =>
        typeof h.id === "string" &&
        typeof h.name === "string" &&
        Array.isArray(h.days) &&
        h.days.length > 0 &&
        h.days.every((n) => Number.isInteger(n) && n >= 0 && n <= 6) &&
        /^\d{4}-\d{2}-\d{2}$/.test(h.start) &&
        h.checks &&
        typeof h.checks === "object" &&
        colors.includes(h.color),
    )
  );
}
