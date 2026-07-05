import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { subscribe } from "@/lib/events";

export const dynamic = "force-dynamic";

// One long-lived SSE stream per logged-in client, subscribed to all of
// their groups. The browser's EventSource reconnects automatically, which
// also picks up newly joined groups.
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const memberships = await prisma.groupMember.findMany({
    where: { userId: user.id },
    select: { groupId: true },
  });
  const groupIds = memberships.map((m) => m.groupId);

  const encoder = new TextEncoder();
  let unsubscribe = () => {};
  let heartbeat: ReturnType<typeof setInterval> | undefined;

  const stream = new ReadableStream({
    start(controller) {
      const send = (data: string) => {
        try {
          controller.enqueue(encoder.encode(data));
        } catch {
          // Stream already closed; cleanup happens in cancel().
        }
      };

      send(`retry: 3000\n\n`);

      unsubscribe = subscribe(groupIds, (event) => {
        send(`data: ${JSON.stringify(event)}\n\n`);
      });

      // Comment lines keep proxies and browsers from timing out the stream.
      heartbeat = setInterval(() => send(`: ping\n\n`), 25_000);
    },
    cancel() {
      unsubscribe();
      if (heartbeat) clearInterval(heartbeat);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      // Without these, compression middleware buffers the stream and
      // events only arrive in delayed batches (or never).
      "Content-Encoding": "none",
      "X-Accel-Buffering": "no",
    },
  });
}
