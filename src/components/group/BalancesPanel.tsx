"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import Modal from "@/components/Modal";
import Avatar from "@/components/Avatar";
import { formatMoney, round2 } from "@/lib/utils";
import type { Transfer } from "@/lib/balances";
import type { Member } from "./GroupView";

export default function BalancesPanel({
  groupId,
  currency,
  members,
  net,
  transfers,
  currentUserId,
}: {
  groupId: string;
  currency: string;
  members: Member[];
  net: Record<string, number>;
  transfers: Transfer[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [settling, setSettling] = useState<Transfer | null>(null);
  const [amountStr, setAmountStr] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const byId = Object.fromEntries(members.map((m) => [m.id, m]));
  const maxAbs = Math.max(0.01, ...Object.values(net).map(Math.abs));
  const allSettled = transfers.length === 0;

  // Partial-payment preview for the settle modal.
  const suggested = settling?.amount ?? 0;
  const entered = parseFloat(amountStr) || 0;
  const remainingAfter = Math.max(0, round2(suggested - entered));
  const overpaying = entered > suggested + 0.011;

  function openSettle(t: Transfer) {
    setError(null);
    setAmountStr(String(t.amount));
    setSettling(t);
  }

  async function recordSettlement(e: React.FormEvent) {
    e.preventDefault();
    if (!settling) return;
    const amount = parseFloat(amountStr);
    if (!amount || amount <= 0) return setError("Enter a valid amount");
    if (amount > settling.amount + 0.011) {
      return setError(
        `That's more than what's owed (${formatMoney(settling.amount, currency)})`
      );
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/groups/${groupId}/settlements`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromId: settling.fromId,
          toId: settling.toId,
          amount,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong");
        return;
      }

      // Was this the final debt in the group? Celebrate. 🎉
      const clearsEverything =
        transfers.length === 1 && Math.abs(amount - settling.amount) < 0.011;
      if (clearsEverything) {
        confetti({ particleCount: 140, spread: 80, origin: { y: 0.6 } });
        confetti({ particleCount: 60, spread: 120, origin: { y: 0.4 }, scalar: 0.8 });
      }

      setSettling(null);
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="card p-5">
        <h2 className="text-sm font-semibold text-muted uppercase tracking-wider">
          Balances
        </h2>
        <ul className="mt-4 space-y-3">
          {members.map((m) => {
            const value = net[m.id] ?? 0;
            const settled = Math.abs(value) < 0.005;
            return (
              <li key={m.id} className="flex items-center gap-2.5">
                <Avatar name={m.name} color={m.color} size={28} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm truncate">
                      {m.id === currentUserId ? "You" : m.name}
                    </span>
                    <span
                      className={`text-sm font-semibold ${
                        settled ? "text-muted" : value > 0 ? "text-success" : "text-danger"
                      }`}
                    >
                      {settled ? "settled" : formatMoney(value, currency)}
                    </span>
                  </div>
                  <div className="h-1.5 bg-surface-2 rounded-full mt-1.5 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(Math.abs(value) / maxAbs) * 100}%` }}
                      transition={{ duration: 0.6, ease: "easeOut" }}
                      className={`h-full rounded-full ${
                        settled ? "bg-surface-2" : value > 0 ? "bg-success" : "bg-danger"
                      }`}
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-muted uppercase tracking-wider">
            Settle up
          </h2>
          {!allSettled && (
            <span className="text-xs bg-accent/20 text-accent px-2 py-0.5 rounded-full font-medium">
              {transfers.length} payment{transfers.length > 1 ? "s" : ""} needed
            </span>
          )}
        </div>

        {allSettled ? (
          <div className="text-center py-6">
            <div className="text-3xl">🎉</div>
            <p className="text-muted text-sm mt-2">All settled up!</p>
          </div>
        ) : (
          <ul className="mt-4 space-y-2.5">
            {transfers.map((t, i) => {
              const from = byId[t.fromId];
              const to = byId[t.toId];
              if (!from || !to) return null;
              const involvesYou = t.fromId === currentUserId || t.toId === currentUserId;
              return (
                <motion.li
                  key={`${t.fromId}-${t.toId}`}
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.06 }}
                  className={`rounded-xl border p-3 ${
                    involvesYou ? "border-accent/40 bg-accent/5" : "border-borderc"
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm">
                    <Avatar name={from.name} color={from.color} size={22} />
                    <span className="truncate">
                      {t.fromId === currentUserId ? "You" : from.name.split(" ")[0]}
                    </span>
                    <span className="text-muted">→</span>
                    <Avatar name={to.name} color={to.color} size={22} />
                    <span className="truncate">
                      {t.toId === currentUserId ? "You" : to.name.split(" ")[0]}
                    </span>
                    <span className="font-semibold ml-auto">
                      {formatMoney(t.amount, currency)}
                    </span>
                  </div>
                  <button
                    onClick={() => openSettle(t)}
                    className="btn-ghost w-full mt-2.5 !py-1.5 text-sm"
                  >
                    Mark as paid
                  </button>
                </motion.li>
              );
            })}
          </ul>
        )}
      </div>

      <Modal
        open={!!settling}
        onClose={() => setSettling(null)}
        title="Record a payment"
      >
        {settling && (
          <form onSubmit={recordSettlement} className="space-y-4">
            <p className="text-sm text-muted">
              {settling.fromId === currentUserId
                ? "You"
                : byId[settling.fromId]?.name}{" "}
              paid{" "}
              {settling.toId === currentUserId ? "you" : byId[settling.toId]?.name}{" "}
              — record it to update balances.
            </p>
            <div>
              <label className="block text-sm text-muted mb-1.5">
                Amount ({currency}) — owed {formatMoney(suggested, currency)}
              </label>
              <input
                className="input"
                type="number"
                inputMode="decimal"
                min="0.01"
                step="0.01"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                required
                autoFocus
              />
              <div className="flex gap-2 mt-2">
                {([0.25, 0.5, 1] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setAmountStr(String(round2(suggested * f)))}
                    className="px-2.5 py-1 rounded-lg text-xs font-medium bg-surface-2 hover:bg-surface-2/70 transition-colors"
                  >
                    {f === 1 ? "Full amount" : `${f * 100}%`}
                  </button>
                ))}
              </div>
              {entered > 0 && !overpaying && (
                <p
                  className={`text-xs mt-2 ${
                    remainingAfter <= 0.005 ? "text-success" : "text-warning"
                  }`}
                >
                  {remainingAfter <= 0.005
                    ? "✓ This clears the debt completely"
                    : `Partial payment — ${formatMoney(remainingAfter, currency)} will remain`}
                </p>
              )}
              {overpaying && (
                <p className="text-danger text-xs mt-2">
                  That&apos;s more than what&apos;s owed
                </p>
              )}
            </div>
            {error && <p className="text-danger text-sm">{error}</p>}
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? "Recording…" : "Record payment"}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
