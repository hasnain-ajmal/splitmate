"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Modal from "@/components/Modal";
import Avatar from "@/components/Avatar";
import { splitEqually } from "@/lib/balances";
import { CATEGORIES, formatMoney, round2 } from "@/lib/utils";
import type { Member } from "./GroupView";

export default function AddExpenseModal({
  open,
  onClose,
  groupId,
  currency,
  members,
  currentUserId,
}: {
  open: boolean;
  onClose: () => void;
  groupId: string;
  currency: string;
  members: Member[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [description, setDescription] = useState("");
  const [amountStr, setAmountStr] = useState("");
  const [category, setCategory] = useState<string>("General");
  const [paidById, setPaidById] = useState(currentUserId);
  const [mode, setMode] = useState<"equal" | "custom">("equal");
  const [participants, setParticipants] = useState<Set<string>>(
    () => new Set(members.map((m) => m.id))
  );
  const [customStr, setCustomStr] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const amount = round2(parseFloat(amountStr) || 0);

  const splits = useMemo(() => {
    if (mode === "equal") {
      const ids = members.filter((m) => participants.has(m.id)).map((m) => m.id);
      if (ids.length === 0 || amount <= 0) return [];
      return splitEqually(amount, ids);
    }
    return members
      .map((m) => ({ userId: m.id, amount: round2(parseFloat(customStr[m.id] || "0") || 0) }))
      .filter((s) => s.amount > 0);
  }, [mode, members, participants, amount, customStr]);

  const splitSum = round2(splits.reduce((sum, s) => sum + s.amount, 0));
  const remaining = round2(amount - splitSum);

  function toggleParticipant(id: string) {
    setParticipants((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function reset() {
    setDescription("");
    setAmountStr("");
    setCategory("General");
    setPaidById(currentUserId);
    setMode("equal");
    setParticipants(new Set(members.map((m) => m.id)));
    setCustomStr({});
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (amount <= 0) return setError("Enter a valid amount");
    if (splits.length === 0) return setError("Pick at least one person to split with");
    if (Math.abs(remaining) > 0.011)
      return setError(
        `Shares must add up to the total (${formatMoney(Math.abs(remaining), currency)} ${
          remaining > 0 ? "left to assign" : "too much"
        })`
      );

    setLoading(true);
    try {
      const res = await fetch(`/api/groups/${groupId}/expenses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description, amount, category, paidById, splits }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong");
        return;
      }
      reset();
      onClose();
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Add an expense">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label className="block text-sm text-muted mb-1.5">Description</label>
            <input
              className="input"
              placeholder="Weekly groceries"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              maxLength={100}
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm text-muted mb-1.5">Amount</label>
            <input
              className="input"
              type="number"
              inputMode="decimal"
              placeholder="0.00"
              min="0.01"
              step="0.01"
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-sm text-muted mb-1.5">Category</label>
          <div className="flex gap-1.5 flex-wrap">
            {CATEGORIES.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => setCategory(c.name)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                  category === c.name
                    ? "bg-accent/25 ring-1 ring-accent"
                    : "bg-surface-2 hover:bg-surface-2/70"
                }`}
              >
                {c.emoji} {c.name}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm text-muted mb-1.5">Paid by</label>
          <select
            className="input"
            value={paidById}
            onChange={(e) => setPaidById(e.target.value)}
          >
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.id === currentUserId ? `You (${m.name})` : m.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-sm text-muted">Split</label>
            <div className="flex rounded-lg bg-surface-2 p-0.5 text-xs font-medium">
              {(["equal", "custom"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`px-3 py-1 rounded-md transition-colors ${
                    mode === m ? "bg-accent text-white" : "text-muted"
                  }`}
                >
                  {m === "equal" ? "Equally" : "Custom"}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
            {members.map((m) => {
              const included = mode === "equal" ? participants.has(m.id) : undefined;
              const share =
                mode === "equal"
                  ? splits.find((s) => s.userId === m.id)?.amount ?? 0
                  : undefined;
              return (
                <div
                  key={m.id}
                  className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-surface-2/50"
                >
                  {mode === "equal" && (
                    <input
                      type="checkbox"
                      checked={included}
                      onChange={() => toggleParticipant(m.id)}
                      className="accent-[#6366f1] w-4 h-4"
                    />
                  )}
                  <Avatar name={m.name} color={m.color} size={26} />
                  <span className="text-sm flex-1 truncate">
                    {m.id === currentUserId ? "You" : m.name}
                  </span>
                  {mode === "equal" ? (
                    <span className="text-sm text-muted">
                      {included && amount > 0 ? formatMoney(share!, currency) : "—"}
                    </span>
                  ) : (
                    <input
                      className="input !w-24 !py-1 text-right text-sm"
                      type="number"
                      inputMode="decimal"
                      placeholder="0.00"
                      min="0"
                      step="0.01"
                      value={customStr[m.id] ?? ""}
                      onChange={(e) =>
                        setCustomStr((prev) => ({ ...prev, [m.id]: e.target.value }))
                      }
                    />
                  )}
                </div>
              );
            })}
          </div>

          {mode === "custom" && amount > 0 && (
            <p
              className={`text-xs mt-1.5 ${
                Math.abs(remaining) <= 0.011 ? "text-success" : "text-warning"
              }`}
            >
              {Math.abs(remaining) <= 0.011
                ? "✓ Shares add up"
                : remaining > 0
                  ? `${formatMoney(remaining, currency)} left to assign`
                  : `${formatMoney(-remaining, currency)} over the total`}
            </p>
          )}
        </div>

        {error && <p className="text-danger text-sm">{error}</p>}

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? "Adding…" : "Add expense"}
        </button>
      </form>
    </Modal>
  );
}
