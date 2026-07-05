// Verifies SSE delivery end-to-end against localhost directly:
// connects as Test, posts an expense as Sara, asserts the event arrives.
const { PrismaClient } = require("@prisma/client");

const BASE = "http://localhost:3000";

async function login(email) {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "test123456" }),
  });
  if (!res.ok) throw new Error(`Login failed for ${email}`);
  return res.headers.get("set-cookie").split(";")[0];
}

(async () => {
  const p = new PrismaClient();
  const g = await p.group.findUnique({
    where: { inviteCode: process.argv[2] },
    include: { members: true },
  });
  await p.$disconnect();

  const testCookie = await login("test@splitmate.dev");
  const saraCookie = await login("sara@splitmate.dev");

  // 1. Open the SSE stream as Test.
  const controller = new AbortController();
  const stream = await fetch(`${BASE}/api/events`, {
    headers: { Cookie: testCookie, Accept: "text/event-stream" },
    signal: controller.signal,
  });
  console.log("SSE connected:", stream.status, stream.headers.get("content-type"));

  const reader = stream.body.getReader();
  const decoder = new TextDecoder();
  let received = "";
  const done = new Promise((resolve) => {
    (async () => {
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value);
          received += chunk;
          console.log(`[${new Date().toISOString()}] chunk:`, JSON.stringify(chunk));
          if (chunk.includes("expense:added")) return resolve("EVENT RECEIVED ✓");
        }
      } catch {}
      resolve("stream ended without event");
    })();
  });

  // 2. Post an expense as Sara after a beat.
  await new Promise((r) => setTimeout(r, 1500));
  const [a, b] = g.members.map((m) => m.userId);
  const post = await fetch(`${BASE}/api/groups/${g.id}/expenses`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: saraCookie },
    body: JSON.stringify({
      description: "SSE test expense",
      amount: 10,
      category: "General",
      paidById: b,
      splits: [
        { userId: a, amount: 5 },
        { userId: b, amount: 5 },
      ],
    }),
  });
  console.log("POST status:", post.status);

  // 3. Wait up to 10s for the event.
  const result = await Promise.race([
    done,
    new Promise((r) => setTimeout(() => r("TIMEOUT — no event in 10s"), 10000)),
  ]);
  console.log("RESULT:", result);
  controller.abort();
  process.exit(0);
})();
