"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import Modal from "./Modal";
import Avatar from "./Avatar";
import { formatMoney, CURRENCIES } from "@/lib/utils";

export type GroupCard = {
  id: string;
  name: string;
  emoji: string;
  currency: string;
  memberCount: number;
  members: { name: string; color: string }[];
  totalSpent: number;
};

export default function GroupsHome({
  firstName,
  groups,
}: {
  firstName: string;
  groups: GroupCard[];
}) {
  const router = useRouter();
  const [modal, setModal] = useState<"create" | "join" | null>(null);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("🏠");
  const [currency, setCurrency] = useState("$");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function openModal(which: "create" | "join") {
    setError(null);
    setModal(which);
  }

  async function submit(path: string, payload: object) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong");
        return;
      }
      setModal(null);
      setName("");
      setCode("");
      router.push(`/app/groups/${data.group.id}`);
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  const emojis = ["🏠", "🎓", "✈️", "🏖️", "🍕", "🎉", "💼", "⚽"];

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold">Hey, {firstName} 👋</h1>
          <p className="text-muted mt-1 text-sm">
            {groups.length === 0
              ? "Create a group to start splitting expenses."
              : `You're in ${groups.length} group${groups.length > 1 ? "s" : ""}.`}
          </p>
        </div>
        <div className="flex gap-3">
          <button className="btn-ghost" onClick={() => openModal("join")}>
            Join with code
          </button>
          <button className="btn-primary" onClick={() => openModal("create")}>
            + New group
          </button>
        </div>
      </div>

      {groups.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="card p-12 mt-8 text-center"
        >
          <div className="text-5xl">🏠</div>
          <h2 className="font-semibold mt-4">No groups yet</h2>
          <p className="text-muted text-sm mt-1">
            Create one for your flat, trip, or friend circle — then share the
            invite code with your roommates.
          </p>
        </motion.div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4 mt-8">
          {groups.map((g, i) => (
            <motion.div
              key={g.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
            >
              <Link
                href={`/app/groups/${g.id}`}
                className="card p-5 block hover:border-accent/50 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{g.emoji}</span>
                    <div>
                      <h3 className="font-semibold">{g.name}</h3>
                      <p className="text-muted text-xs mt-0.5">
                        {g.memberCount} member{g.memberCount > 1 ? "s" : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex -space-x-2">
                    {g.members.slice(0, 4).map((m, j) => (
                      <Avatar key={j} name={m.name} color={m.color} size={28} />
                    ))}
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-borderc flex items-center justify-between">
                  <span className="text-muted text-xs">Total spent</span>
                  <span className="font-semibold">
                    {formatMoney(g.totalSpent, g.currency)}
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      )}

      <Modal
        open={modal === "create"}
        onClose={() => setModal(null)}
        title="Create a group"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit("/api/groups", { name, emoji, currency });
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-sm text-muted mb-1.5">Group name</label>
            <input
              className="input"
              placeholder="Flat 302"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm text-muted mb-1.5">Icon</label>
            <div className="flex gap-2 flex-wrap">
              {emojis.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setEmoji(em)}
                  className={`text-2xl p-2 rounded-lg transition-colors ${
                    emoji === em ? "bg-accent/25 ring-1 ring-accent" : "hover:bg-surface-2"
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm text-muted mb-1.5">Currency</label>
            <div className="flex gap-2 flex-wrap">
              {CURRENCIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCurrency(c)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    currency === c
                      ? "bg-accent/25 ring-1 ring-accent"
                      : "bg-surface-2 hover:bg-surface-2/70"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
          {error && <p className="text-danger text-sm">{error}</p>}
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Creating…" : "Create group"}
          </button>
        </form>
      </Modal>

      <Modal
        open={modal === "join"}
        onClose={() => setModal(null)}
        title="Join a group"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit("/api/groups/join", { code });
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-sm text-muted mb-1.5">
              Invite code
            </label>
            <input
              className="input text-center text-xl tracking-[0.4em] font-mono uppercase"
              placeholder="ABC123"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              required
              maxLength={6}
              autoFocus
            />
            <p className="text-muted text-xs mt-1.5">
              Ask a group member for their 6-character code.
            </p>
          </div>
          {error && <p className="text-danger text-sm">{error}</p>}
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Joining…" : "Join group"}
          </button>
        </form>
      </Modal>
    </div>
  );
}
