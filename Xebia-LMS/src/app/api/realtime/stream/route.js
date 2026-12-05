import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { subscribeRealtime } from "@/services/realtimeBus";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const encoder = new TextEncoder();
  let cleanup = null;

  const stream = new ReadableStream({
    start(controller) {
      const safeSend = (chunk) => {
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch (_) {
          if (cleanup) cleanup();
        }
      };

      safeSend(
        `event: connected\ndata: ${JSON.stringify({
          userId: session.user.id,
          role: session.user.role,
          timestamp: new Date().toISOString(),
        })}\n\n`
      );

      const unsubscribe = subscribeRealtime((event) => {
        safeSend(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
      });

      const heartbeat = setInterval(() => {
        safeSend(`: heartbeat ${Date.now()}\n\n`);
      }, 20000);

      cleanup = () => {
        clearInterval(heartbeat);
        unsubscribe();
      };

      request.signal?.addEventListener("abort", () => {
        if (cleanup) cleanup();
        try {
          controller.close();
        } catch (_) {}
      });
    },
    cancel() {
      if (cleanup) cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
