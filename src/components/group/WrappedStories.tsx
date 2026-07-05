"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import confetti from "canvas-confetti";
import AnimatedNumber from "@/components/AnimatedNumber";
import { categoryEmoji, formatMoney, initials } from "@/lib/utils";

export type WrappedStats = {
  groupId: string;
  groupName: string;
  emoji: string;
  currency: string;
  monthLabel: string;
  totalSpent: number;
  expenseCount: number;
  topCategory: { name: string; amount: number } | null;
  biggestExpense: { description: string; amount: number; paidByName: string } | null;
  topPayer: { name: string; color: string; amount: number; isYou: boolean } | null;
  settlementCount: number;
  settledAmount: number;
  yourShare: number;
};

type Card = {
  key: string;
  hue: string; // glow color behind the card
  render: () => React.ReactNode;
};

const CARD_SECONDS = 5;

export default function WrappedStories({ stats }: { stats: WrappedStats }) {
  const router = useRouter();
  const [index, setIndex] = useState(0);

  const money = (n: number) => formatMoney(n, stats.currency);

  const cards = useMemo<Card[]>(() => {
    const list: Card[] = [
      {
        key: "intro",
        hue: "#8b5cf6",
        render: () => (
          <>
            <motion.div
              initial={{ scale: 0, rotate: -20 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", bounce: 0.5, delay: 0.2 }}
              className="text-7xl"
            >
              {stats.emoji}
            </motion.div>
            <p className="text-muted mt-8 uppercase tracking-[0.3em] text-sm">
              {stats.monthLabel}
            </p>
            <h1 className="text-5xl font-bold mt-3">
              {stats.groupName}
              <br />
              <span className="gradient-text">Wrapped</span>
            </h1>
            <p className="text-muted mt-6 text-sm">Tap to see how it went →</p>
          </>
        ),
      },
      {
        key: "total",
        hue: "#6366f1",
        render: () => (
          <>
            <p className="text-muted uppercase tracking-[0.3em] text-sm">
              Together you spent
            </p>
            <p className="text-6xl font-bold mt-6 gradient-text">
              <AnimatedNumber value={stats.totalSpent} format={money} duration={1.4} />
            </p>
            <p className="text-muted mt-6">
              across <span className="text-foreground font-semibold">{stats.expenseCount}</span>{" "}
              expense{stats.expenseCount === 1 ? "" : "s"}
            </p>
          </>
        ),
      },
    ];

    const topCategory = stats.topCategory;
    if (topCategory) {
      list.push({
        key: "category",
        hue: "#f472b6",
        render: () => (
          <>
            <p className="text-muted uppercase tracking-[0.3em] text-sm">
              Your money had a favorite
            </p>
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", bounce: 0.55, delay: 0.3 }}
              className="text-8xl mt-8"
            >
              {categoryEmoji(topCategory.name)}
            </motion.div>
            <h2 className="text-4xl font-bold mt-6">{topCategory.name}</h2>
            <p className="text-muted mt-4">
              <span className="text-foreground font-semibold">
                {money(topCategory.amount)}
              </span>{" "}
              this month
            </p>
          </>
        ),
      });
    }

    if (stats.biggestExpense) {
      list.push({
        key: "splurge",
        hue: "#fb7185",
        render: () => (
          <>
            <p className="text-muted uppercase tracking-[0.3em] text-sm">
              Biggest single hit
            </p>
            <p className="text-6xl font-bold mt-8 text-danger">
              <AnimatedNumber
                value={stats.biggestExpense!.amount}
                format={money}
                duration={1.2}
              />
            </p>
            <h2 className="text-2xl font-semibold mt-6">
              “{stats.biggestExpense!.description}”
            </h2>
            <p className="text-muted mt-3">
              courtesy of{" "}
              <span className="text-foreground font-semibold">
                {stats.biggestExpense!.paidByName}
              </span>
            </p>
          </>
        ),
      });
    }

    const topPayer = stats.topPayer;
    if (topPayer) {
      list.push({
        key: "mvp",
        hue: "#fbbf24",
        render: () => (
          <>
            <p className="text-muted uppercase tracking-[0.3em] text-sm">
              Wallet MVP of the month
            </p>
            <motion.div
              initial={{ scale: 0, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ type: "spring", bounce: 0.5, delay: 0.3 }}
              className="w-24 h-24 rounded-full mx-auto mt-8 flex items-center justify-center text-3xl font-bold text-white ring-4 ring-warning/50"
              style={{ backgroundColor: topPayer.color }}
            >
              {initials(topPayer.name)}
            </motion.div>
            <h2 className="text-4xl font-bold mt-6">
              {topPayer.isYou ? "You! 🏆" : `${topPayer.name} 🏆`}
            </h2>
            <p className="text-muted mt-4">
              fronted{" "}
              <span className="text-foreground font-semibold">
                {money(topPayer.amount)}
              </span>{" "}
              for the squad
            </p>
          </>
        ),
      });
    }

    if (stats.settlementCount > 0) {
      list.push({
        key: "settled",
        hue: "#34d399",
        render: () => (
          <>
            <p className="text-muted uppercase tracking-[0.3em] text-sm">
              Debts don&apos;t live here
            </p>
            <motion.div
              initial={{ rotate: -15, scale: 0 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ type: "spring", bounce: 0.5, delay: 0.3 }}
              className="text-8xl mt-8"
            >
              💸
            </motion.div>
            <h2 className="text-4xl font-bold mt-6 text-success">
              <AnimatedNumber value={stats.settledAmount} format={money} duration={1.2} />
            </h2>
            <p className="text-muted mt-4">
              settled in{" "}
              <span className="text-foreground font-semibold">
                {stats.settlementCount}
              </span>{" "}
              payment{stats.settlementCount === 1 ? "" : "s"}
            </p>
          </>
        ),
      });
    }

    list.push(
      {
        key: "you",
        hue: "#22d3ee",
        render: () => (
          <>
            <p className="text-muted uppercase tracking-[0.3em] text-sm">
              Your cost of living
            </p>
            <p className="text-6xl font-bold mt-8">
              <AnimatedNumber value={stats.yourShare} format={money} duration={1.4} />
            </p>
            <p className="text-muted mt-6 max-w-xs mx-auto">
              That&apos;s your fair share of everything the group spent in{" "}
              {stats.monthLabel.split(" ")[0]}.
            </p>
          </>
        ),
      },
      {
        key: "outro",
        hue: "#8b5cf6",
        render: () => (
          <>
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", bounce: 0.5, delay: 0.2 }}
              className="text-7xl"
            >
              🎬
            </motion.div>
            <h1 className="text-5xl font-bold mt-8">
              That&apos;s a <span className="gradient-text">wrap</span>
            </h1>
            <p className="text-muted mt-4">See you next month, {stats.groupName}.</p>
            <button
              onClick={() => router.push(`/app/groups/${stats.groupId}`)}
              className="btn-primary mt-8 pointer-events-auto"
            >
              Back to the group
            </button>
          </>
        ),
      }
    );

    return list;
  }, [stats, router]); // eslint-disable-line react-hooks/exhaustive-deps

  const last = cards.length - 1;

  // Auto-advance stories; stop on the outro.
  useEffect(() => {
    if (index >= last) return;
    const t = setTimeout(() => setIndex((i) => i + 1), CARD_SECONDS * 1000);
    return () => clearTimeout(t);
  }, [index, last]);

  // Celebrate the finale.
  useEffect(() => {
    if (index === last) {
      confetti({ particleCount: 160, spread: 90, origin: { y: 0.6 } });
    }
  }, [index, last]);

  const card = cards[index];

  return (
    <div className="fixed inset-0 z-50 bg-bg overflow-hidden select-none">
      {/* Ambient glow that changes hue per card */}
      <motion.div
        key={`glow-${index}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.35 }}
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(ellipse 70% 55% at 50% 30%, ${card.hue}55, transparent)`,
        }}
      />

      {/* Progress bars */}
      <div className="absolute top-4 left-4 right-4 flex gap-1.5 z-10">
        {cards.map((c, i) => (
          <div key={c.key} className="h-1 flex-1 rounded-full bg-white/15 overflow-hidden">
            {i < index && <div className="h-full w-full bg-white/80" />}
            {i === index && i < last && (
              <motion.div
                key={`bar-${index}`}
                initial={{ width: "0%" }}
                animate={{ width: "100%" }}
                transition={{ duration: CARD_SECONDS, ease: "linear" }}
                className="h-full bg-white/80"
              />
            )}
            {i === index && i === last && <div className="h-full w-full bg-white/80" />}
          </div>
        ))}
      </div>

      {/* Close */}
      <button
        onClick={() => router.push(`/app/groups/${stats.groupId}`)}
        className="absolute top-8 right-5 z-20 text-white/60 hover:text-white text-2xl leading-none"
        aria-label="Close"
      >
        ×
      </button>

      {/* Tap zones */}
      <button
        className="absolute inset-y-0 left-0 w-1/3 z-10 cursor-w-resize"
        aria-label="Previous"
        onClick={() => setIndex((i) => Math.max(0, i - 1))}
      />
      <button
        className="absolute inset-y-0 right-0 w-2/3 z-10 cursor-e-resize"
        aria-label="Next"
        onClick={() => setIndex((i) => Math.min(last, i + 1))}
      />

      {/* Card content sits above the tap zones but lets clicks fall through,
          except for real buttons inside cards. */}
      <div className="h-full flex items-center justify-center p-8 relative z-20 pointer-events-none">
        <AnimatePresence mode="wait">
          <motion.div
            key={card.key}
            initial={{ opacity: 0, y: 32, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -24, scale: 0.98 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="text-center max-w-md"
          >
            {card.render()}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
