"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Area,
  AreaChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import AnimatedNumber from "@/components/AnimatedNumber";
import { categoryEmoji, formatDate, formatMoney } from "@/lib/utils";

export type MonthPoint = { label: string; total: number };
export type CategorySlice = { name: string; value: number };
export type RecentItem = {
  id: string;
  groupId: string;
  groupEmoji: string;
  groupName: string;
  currency: string;
  title: string;
  sub: string;
  amount: number;
  kind: "expense" | "settlement";
  category: string | null;
  date: string;
};

const PIE_COLORS = [
  "#818cf8", "#c084fc", "#f472b6", "#fb7185", "#fbbf24",
  "#34d399", "#22d3ee", "#94a3b8",
];

const fadeUp = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
};

export default function DashboardView({
  firstName,
  currency,
  owed,
  owe,
  monthSpend,
  groupCount,
  expenseCount,
  monthly,
  categories,
  recent,
}: {
  firstName: string;
  currency: string;
  owed: number;
  owe: number;
  monthSpend: number;
  groupCount: number;
  expenseCount: number;
  monthly: MonthPoint[];
  categories: CategorySlice[];
  recent: RecentItem[];
}) {
  const money = (n: number) => formatMoney(n, currency);
  const hasChartData = monthly.some((m) => m.total > 0);

  const stats = [
    { label: "You are owed", value: owed, className: "text-success", money: true },
    { label: "You owe", value: owe, className: "text-danger", money: true },
    { label: "Spent this month", value: monthSpend, className: "", money: true },
    { label: "Expenses tracked", value: expenseCount, className: "", money: false },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold">
        {firstName}&apos;s dashboard
      </h1>
      <p className="text-muted text-sm mt-1">
        Across {groupCount} group{groupCount === 1 ? "" : "s"} · amounts in {currency}
      </p>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        {stats.map((s, i) => (
          <motion.div
            key={s.label}
            {...fadeUp}
            transition={{ delay: i * 0.07 }}
            className="card p-5"
          >
            <p className="text-muted text-xs uppercase tracking-wider">{s.label}</p>
            <p className={`text-2xl font-bold mt-2 ${s.className}`}>
              <AnimatedNumber
                value={s.value}
                format={s.money ? money : (n) => Math.round(n).toString()}
              />
            </p>
          </motion.div>
        ))}
      </div>

      <div className="grid lg:grid-cols-5 gap-4 mt-4 items-stretch">
        <motion.div
          {...fadeUp}
          transition={{ delay: 0.25 }}
          className="card p-5 lg:col-span-3"
        >
          <h2 className="text-sm font-semibold text-muted uppercase tracking-wider">
            Your spending — last 6 months
          </h2>
          {hasChartData ? (
            <div className="h-56 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthly} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="spendFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#818cf8" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="#818cf8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="label"
                    stroke="#8a91a5"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#8a91a5"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v: number) => `${currency}${v}`}
                  />
                  <Tooltip
                    formatter={(value) => [money(Number(value)), "Your share"]}
                    contentStyle={{
                      background: "#1a1e29",
                      border: "1px solid rgba(255,255,255,0.08)",
                      borderRadius: "0.75rem",
                      color: "#e8eaf0",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="total"
                    stroke="#818cf8"
                    strokeWidth={2.5}
                    fill="url(#spendFill)"
                    animationDuration={900}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-56 flex items-center justify-center text-muted text-sm">
              Add some expenses to see your spending trend 📈
            </div>
          )}
        </motion.div>

        <motion.div
          {...fadeUp}
          transition={{ delay: 0.32 }}
          className="card p-5 lg:col-span-2"
        >
          <h2 className="text-sm font-semibold text-muted uppercase tracking-wider">
            By category
          </h2>
          {categories.length > 0 ? (
            <>
              <div className="h-40 mt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categories}
                      dataKey="value"
                      nameKey="name"
                      innerRadius="60%"
                      outerRadius="90%"
                      paddingAngle={3}
                      animationDuration={900}
                    >
                      {categories.map((c, i) => (
                        <Cell
                          key={c.name}
                          fill={PIE_COLORS[i % PIE_COLORS.length]}
                          stroke="none"
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value, name) => [money(Number(value)), name]}
                      contentStyle={{
                        background: "#1a1e29",
                        border: "1px solid rgba(255,255,255,0.08)",
                        borderRadius: "0.75rem",
                        color: "#e8eaf0",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-3 space-y-1.5">
                {categories.slice(0, 4).map((c, i) => (
                  <li key={c.name} className="flex items-center gap-2 text-sm">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
                    />
                    <span className="text-muted flex-1 truncate">
                      {categoryEmoji(c.name)} {c.name}
                    </span>
                    <span className="font-medium">{money(c.value)}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <div className="h-56 flex items-center justify-center text-muted text-sm">
              No spending yet 🍩
            </div>
          )}
        </motion.div>
      </div>

      <motion.div {...fadeUp} transition={{ delay: 0.4 }} className="card p-5 mt-4">
        <h2 className="text-sm font-semibold text-muted uppercase tracking-wider">
          Recent activity
        </h2>
        {recent.length === 0 ? (
          <p className="text-muted text-sm mt-4">Nothing yet — add your first expense!</p>
        ) : (
          <ul className="mt-3 divide-y divide-[rgba(255,255,255,0.05)]">
            {recent.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/app/groups/${r.groupId}`}
                  className="flex items-center gap-3 py-2.5 hover:bg-surface-2/40 rounded-lg px-2 -mx-2 transition-colors"
                >
                  <span className="text-xl w-8 text-center shrink-0">
                    {r.kind === "settlement" ? "💸" : categoryEmoji(r.category ?? "")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{r.title}</p>
                    <p className="text-muted text-xs mt-0.5">
                      {r.groupEmoji} {r.groupName} · {r.sub} · {formatDate(r.date)}
                    </p>
                  </div>
                  <span
                    className={`text-sm font-semibold shrink-0 ${
                      r.kind === "settlement" ? "text-success" : ""
                    }`}
                  >
                    {formatMoney(r.amount, r.currency)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </motion.div>
    </div>
  );
}
