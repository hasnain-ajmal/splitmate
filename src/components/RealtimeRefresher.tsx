"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";

type Toast = { id: number; message: string };

/**
 * Mounted once in the app layout. Listens to the SSE stream and, when
 * someone ELSE in one of your groups changes something, re-fetches the
 * current page's server data and pops a toast.
 */
export default function RealtimeRefresher({ userId }: { userId: string }) {
  const router = useRouter();
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    const source = new EventSource("/api/events");

    source.onmessage = (e) => {
      try {
        const event = JSON.parse(e.data) as { actorId: string; message: string };
        if (event.actorId === userId) return; // our own change — already refreshed
        router.refresh();
        const id = Date.now() + Math.random();
        setToasts((prev) => [...prev.slice(-2), { id, message: event.message }]);
        setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, 4500);
      } catch {
        // Ignore malformed events.
      }
    };

    return () => source.close();
  }, [router, userId]);

  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2 w-80 max-w-[calc(100vw-2rem)]">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 48 }}
            transition={{ type: "spring", duration: 0.4, bounce: 0.25 }}
            className="glass rounded-xl p-3.5 flex items-start gap-2.5 shadow-lg shadow-black/30"
          >
            <span className="text-lg leading-none mt-0.5">⚡</span>
            <p className="text-sm">{t.message}</p>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
