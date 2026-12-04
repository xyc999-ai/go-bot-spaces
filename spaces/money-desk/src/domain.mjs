export const categories = [
  {
    id: "food",
    kind: "expense",
    icon: "Utensils",
    color: "#9d6af2",
    en: "Food & drinks",
    zh: "餐饮美食",
  },
  {
    id: "shopping",
    kind: "expense",
    icon: "ShoppingBag",
    color: "#f6a366",
    en: "Shopping",
    zh: "购物消费",
  },
  {
    id: "transport",
    kind: "expense",
    icon: "TrainFront",
    color: "#59b88f",
    en: "Transport",
    zh: "交通出行",
  },
  {
    id: "home",
    kind: "expense",
    icon: "House",
    color: "#54a5ed",
    en: "Home & bills",
    zh: "居家账单",
  },
  {
    id: "health",
    kind: "expense",
    icon: "HeartPulse",
    color: "#ec7d98",
    en: "Health",
    zh: "健康医疗",
  },
  {
    id: "fun",
    kind: "expense",
    icon: "Clapperboard",
    color: "#b4a367",
    en: "Leisure",
    zh: "休闲娱乐",
  },
  {
    id: "other",
    kind: "expense",
    icon: "Ellipsis",
    color: "#a6a4b3",
    en: "Other",
    zh: "其他支出",
  },
  {
    id: "salary",
    kind: "income",
    icon: "BriefcaseBusiness",
    color: "#79a68f",
    en: "Salary",
    zh: "工资收入",
  },
  {
    id: "extra",
    kind: "income",
    icon: "Banknote",
    color: "#88a9c6",
    en: "Extra income",
    zh: "额外收入",
  },
  {
    id: "gift",
    kind: "income",
    icon: "Gift",
    color: "#c0a2cd",
    en: "Gifts",
    zh: "礼物红包",
  },
];
export function amountToCents(value) {
  if (!/^\d{1,9}(?:\.\d{1,2})?$/.test(String(value))) return null;
  const [a, b = ""] = String(value).split(".");
  const cents = Number(a) * 100 + Number(b.padEnd(2, "0"));
  return cents > 0 ? cents : null;
}
export function monthly(records, month) {
  const rows = records.filter((r) => r.date.startsWith(month));
  return {
    rows,
    income: rows
      .filter((r) => r.kind === "income")
      .reduce((s, r) => s + r.cents, 0),
    expense: rows
      .filter((r) => r.kind === "expense")
      .reduce((s, r) => s + r.cents, 0),
  };
}
export function breakdown(rows, kind = "expense") {
  return categories
    .filter((c) => c.kind === kind)
    .map((c) => ({
      ...c,
      cents: rows
        .filter((r) => r.category === c.id && r.kind === kind)
        .reduce((s, r) => s + r.cents, 0),
    }))
    .filter((c) => c.cents > 0)
    .sort((a, b) => b.cents - a.cents);
}
export function validate(value) {
  return (
    value?.schema === 1 &&
    ["en", "zh-CN"].includes(value.lang) &&
    Array.isArray(value.records) &&
    value.records.every(
      (r) =>
        typeof r.id === "string" &&
        ["income", "expense"].includes(r.kind) &&
        Number.isSafeInteger(r.cents) &&
        r.cents > 0 &&
        /^\d{4}-\d{2}-\d{2}$/.test(r.date) &&
        categories.some((c) => c.id === r.category && c.kind === r.kind) &&
        typeof r.note === "string",
    )
  );
}
