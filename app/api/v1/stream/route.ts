import { NextRequest } from "next/server";
import { requireControlAuth } from "../../../../lib/control/rbac";
import { getSearchStats } from "../../../../lib/search/cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireControlAuth(request, "monitor");
  if (!auth.ok) return auth.response;

  const encoder = new TextEncoder();
  let timer: ReturnType<typeof setInterval> | null = null;
  let closed = false;

  const stream = new ReadableStream({
    start(controller) {
      const pushTick = () => {
        if (closed) return;
        const mem = process.memoryUsage();
        const payload = {
          ts: new Date().toISOString(),
          uptimeSec: Math.round(process.uptime()),
          rssMB: Math.round(mem.rss / 1_048_576),
          heapUsedMB: Math.round(mem.heapUsed / 1_048_576),
          search: getSearchStats(),
        };
        try {
          controller.enqueue(encoder.encode(`event: telemetry\ndata: ${JSON.stringify(payload)}\n\n`));
        } catch {
          cleanup();
        }
      };

      const cleanup = () => {
        if (closed) return;
        closed = true;
        if (timer) clearInterval(timer);
        try { controller.close(); } catch {}
      };

      pushTick();
      let ticks = 0;
      // Bounded 60s stream window so serverless edge isolates never stay open indefinitely;
      // EventSource automatically reconnects cleanly.
      timer = setInterval(() => {
        ticks++;
        if (ticks >= 12) {
          cleanup();
          return;
        }
        pushTick();
      }, 5000);

      request.signal.addEventListener("abort", cleanup);
    },
    cancel() {
      closed = true;
      if (timer) clearInterval(timer);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
