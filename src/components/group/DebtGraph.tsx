"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Transfer } from "@/lib/balances";
import { formatMoney, initials } from "@/lib/utils";
import type { Member } from "./GroupView";

const W = 520;
const H = 420;
const CX = W / 2;
const CY = 195;
const RX = 190;
const RY = 140;
const NODE_R = 24;

type Pt = { x: number; y: number };

export default function DebtGraph({
  members,
  raw,
  simplified,
  currency,
  currentUserId,
}: {
  members: Member[];
  raw: Transfer[];
  simplified: Transfer[];
  currency: string;
  currentUserId: string;
}) {
  const [simplify, setSimplify] = useState(false);
  const edges = simplify ? simplified : raw;

  const pos = useMemo(() => {
    const map: Record<string, Pt> = {};
    members.forEach((m, i) => {
      const angle = (i / members.length) * Math.PI * 2 - Math.PI / 2;
      map[m.id] = {
        x: CX + RX * Math.cos(angle),
        y: CY + RY * Math.sin(angle),
      };
    });
    return map;
  }, [members]);

  function edgeGeometry(fromId: string, toId: string) {
    const a = pos[fromId];
    const b = pos[toId];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;

    const start = { x: a.x + ux * (NODE_R + 6), y: a.y + uy * (NODE_R + 6) };
    const end = { x: b.x - ux * (NODE_R + 12), y: b.y - uy * (NODE_R + 12) };

    // Curve the line sideways so opposite-direction edges don't overlap.
    const mx = (start.x + end.x) / 2;
    const my = (start.y + end.y) / 2;
    const ctrl = { x: mx - uy * 26, y: my + ux * 26 };

    // Arrowhead triangle aligned with the curve's end tangent.
    const tx = end.x - ctrl.x;
    const ty = end.y - ctrl.y;
    const tlen = Math.hypot(tx, ty) || 1;
    const ex = tx / tlen;
    const ey = ty / tlen;
    const tip = { x: end.x + ex * 10, y: end.y + ey * 10 };
    const left = { x: end.x - ey * 5, y: end.y + ex * 5 };
    const right = { x: end.x + ey * 5, y: end.y - ex * 5 };

    // Point on the quadratic curve at t=0.5 for the amount label.
    const label = {
      x: (start.x + 2 * ctrl.x + end.x) / 4,
      y: (start.y + 2 * ctrl.y + end.y) / 4,
    };

    return {
      d: `M ${start.x} ${start.y} Q ${ctrl.x} ${ctrl.y} ${end.x} ${end.y}`,
      arrow: `M ${tip.x} ${tip.y} L ${left.x} ${left.y} L ${right.x} ${right.y} Z`,
      label,
    };
  }

  const reduction =
    raw.length > 0 && simplified.length < raw.length
      ? Math.round((1 - simplified.length / raw.length) * 100)
      : 0;

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex rounded-lg bg-surface-2 p-0.5 text-xs font-medium">
          {(
            [
              { key: false, label: `Actual debts (${raw.length})` },
              { key: true, label: `Simplified (${simplified.length})` },
            ] as const
          ).map((opt) => (
            <button
              key={String(opt.key)}
              onClick={() => setSimplify(opt.key)}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                simplify === opt.key ? "bg-accent text-white" : "text-muted"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <AnimatePresence>
          {simplify && reduction > 0 && (
            <motion.span
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="text-xs bg-success/15 text-success px-2.5 py-1 rounded-full font-medium"
            >
              ⚡ {raw.length} → {simplified.length} payments ({reduction}% fewer)
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {edges.length === 0 && raw.length === 0 ? (
        <div className="h-72 flex flex-col items-center justify-center text-muted text-sm">
          <span className="text-3xl mb-2">🎉</span>
          Everyone is settled up — no debts to draw!
        </div>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full mt-2 select-none">
          {/* Edges */}
          <AnimatePresence mode="wait">
            <motion.g key={simplify ? "simplified" : "raw"}>
              {edges.map((e, i) => {
                const geo = edgeGeometry(e.fromId, e.toId);
                const mine = e.fromId === currentUserId || e.toId === currentUserId;
                const stroke = mine ? "#818cf8" : "#565d73";
                const amountText = formatMoney(e.amount, currency);
                const pillW = amountText.length * 7.2 + 14;
                return (
                  <motion.g
                    key={`${e.fromId}-${e.toId}`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, transition: { duration: 0.15 } }}
                    transition={{ delay: i * 0.1 }}
                  >
                    <motion.path
                      d={geo.d}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={mine ? 2.5 : 2}
                      strokeLinecap="round"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ delay: i * 0.1, duration: 0.55, ease: "easeOut" }}
                    />
                    <motion.path
                      d={geo.arrow}
                      fill={stroke}
                      initial={{ opacity: 0, scale: 0.5 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: i * 0.1 + 0.45, duration: 0.25 }}
                    />
                    <motion.g
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.1 + 0.3, duration: 0.3 }}
                    >
                      <rect
                        x={geo.label.x - pillW / 2}
                        y={geo.label.y - 11}
                        width={pillW}
                        height={22}
                        rx={11}
                        fill="#1a1e29"
                        stroke={stroke}
                        strokeWidth={1}
                      />
                      <text
                        x={geo.label.x}
                        y={geo.label.y + 4}
                        textAnchor="middle"
                        fontSize={12}
                        fontWeight={600}
                        fill={mine ? "#a5b4fc" : "#aab1c5"}
                      >
                        {amountText}
                      </text>
                    </motion.g>
                  </motion.g>
                );
              })}
            </motion.g>
          </AnimatePresence>

          {/* Nodes */}
          {members.map((m, i) => {
            const p = pos[m.id];
            const you = m.id === currentUserId;
            return (
              <motion.g
                key={m.id}
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.07, type: "spring", bounce: 0.4 }}
                style={{ transformOrigin: `${p.x}px ${p.y}px` }}
              >
                {you && (
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={NODE_R + 4}
                    fill="none"
                    stroke="#818cf8"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                  />
                )}
                <circle cx={p.x} cy={p.y} r={NODE_R} fill={m.color} />
                <text
                  x={p.x}
                  y={p.y + 5}
                  textAnchor="middle"
                  fontSize={14}
                  fontWeight={700}
                  fill="white"
                >
                  {initials(m.name)}
                </text>
                <text
                  x={p.x}
                  y={p.y + NODE_R + 18}
                  textAnchor="middle"
                  fontSize={12}
                  fill="#8a91a5"
                >
                  {you ? "You" : m.name.split(" ")[0]}
                </text>
              </motion.g>
            );
          })}
        </svg>
      )}

      <p className="text-muted text-xs mt-3">
        {simplify
          ? "The minimum set of payments that clears every debt — computed with a greedy min-cash-flow algorithm."
          : "Every individual debt, expense by expense. Hit “Simplified” to watch them collapse."}
      </p>
    </div>
  );
}
