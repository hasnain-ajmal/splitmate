"use client";

import Link from "next/link";
import { motion } from "framer-motion";

const features = [
  {
    emoji: "🧾",
    title: "Track every expense",
    desc: "Rent, groceries, late-night pizza — log it once, split it fairly.",
  },
  {
    emoji: "⚡",
    title: "Settle with fewer payments",
    desc: "Our algorithm collapses debts into the minimum number of transactions.",
  },
  {
    emoji: "📊",
    title: "See where money goes",
    desc: "Monthly dashboards show spending by category and by roommate.",
  },
];

export default function Landing({ loggedIn }: { loggedIn: boolean }) {
  return (
    <div className="page-glow min-h-screen">
      <nav className="max-w-5xl mx-auto flex items-center justify-between p-6">
        <span className="text-xl font-bold gradient-text">SplitMate</span>
        <div className="flex gap-3">
          {loggedIn ? (
            <Link href="/app" className="btn-primary">
              Open app
            </Link>
          ) : (
            <>
              <Link href="/login" className="btn-ghost">
                Log in
              </Link>
              <Link href="/register" className="btn-primary">
                Get started
              </Link>
            </>
          )}
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-6 pt-20 pb-24 text-center">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-5xl sm:text-6xl font-bold tracking-tight"
        >
          Split expenses.
          <br />
          <span className="gradient-text">Stay friends.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="text-muted text-lg mt-6 max-w-xl mx-auto"
        >
          The easiest way for roommates to track shared expenses, see who owes
          whom, and settle up with the fewest possible payments.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-10"
        >
          <Link href={loggedIn ? "/app" : "/register"} className="btn-primary text-lg px-8 py-3">
            Start splitting — it&apos;s free
          </Link>
        </motion.div>

        <div className="grid sm:grid-cols-3 gap-4 mt-24 text-left">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="card p-6"
            >
              <div className="text-3xl">{f.emoji}</div>
              <h3 className="font-semibold mt-3">{f.title}</h3>
              <p className="text-muted text-sm mt-1.5">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </main>
    </div>
  );
}
