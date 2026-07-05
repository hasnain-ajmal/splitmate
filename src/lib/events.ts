// In-memory pub/sub for real-time group events over SSE.
// Works within a single Node process (dev and `next start`). For a
// multi-instance deployment you'd swap this for Redis pub/sub — the
// subscribe/publish API would stay the same.

export type GroupEvent = {
  type: "expense:added" | "expense:deleted" | "settlement:added" | "member:joined";
  groupId: string;
  actorId: string;
  message: string;
};

type Listener = (event: GroupEvent) => void;

// Survive Next.js dev hot-reloads, same trick as the Prisma singleton.
const globalForBus = globalThis as unknown as {
  __splitmateBus?: Map<string, Set<Listener>>;
};
const bus = (globalForBus.__splitmateBus ??= new Map());

/** Listen to events for a set of groups. Returns an unsubscribe function. */
export function subscribe(groupIds: string[], listener: Listener) {
  for (const id of groupIds) {
    if (!bus.has(id)) bus.set(id, new Set());
    bus.get(id)!.add(listener);
  }
  return () => {
    for (const id of groupIds) {
      const set = bus.get(id);
      set?.delete(listener);
      if (set?.size === 0) bus.delete(id);
    }
  };
}

export function publish(event: GroupEvent) {
  const listeners = bus.get(event.groupId);
  if (!listeners) return;
  for (const listener of listeners) {
    try {
      listener(event);
    } catch {
      // A dead listener must never break publishing for the others.
    }
  }
}
