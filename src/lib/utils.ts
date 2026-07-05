export function formatMoney(amount: number, currency: string) {
  const abs = Math.abs(amount);
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(abs);
  return `${amount < 0 ? "-" : ""}${currency}${formatted}`;
}

/** Round to 2 decimals, avoiding floating point drift like 0.1+0.2. */
export function round2(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

// Unambiguous characters only (no 0/O, 1/I/L).
const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function generateInviteCode(length = 6) {
  let code = "";
  for (let i = 0; i < length; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

export const AVATAR_COLORS = [
  "#6366f1", "#8b5cf6", "#ec4899", "#f43f5e", "#f97316",
  "#eab308", "#22c55e", "#14b8a6", "#06b6d4", "#3b82f6",
];

export function randomAvatarColor() {
  return AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
}

export const CATEGORIES = [
  { name: "Groceries", emoji: "🛒" },
  { name: "Rent", emoji: "🏠" },
  { name: "Utilities", emoji: "💡" },
  { name: "Food & Dining", emoji: "🍕" },
  { name: "Transport", emoji: "🚗" },
  { name: "Entertainment", emoji: "🎬" },
  { name: "Household", emoji: "🧹" },
  { name: "General", emoji: "📦" },
] as const;

export function categoryEmoji(name: string) {
  return CATEGORIES.find((c) => c.name === name)?.emoji ?? "📦";
}

export const CURRENCIES = ["$", "€", "£", "₹", "₨", "﷼", "¥"] as const;

export function formatDate(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const startOfDay = (x: Date) =>
    new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diffDays = Math.round((startOfDay(now) - startOfDay(d)) / 86_400_000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(d.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}),
  });
}

export function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}
