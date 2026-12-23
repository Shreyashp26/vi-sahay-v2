import { requireUnit } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { fail } from "@/lib/http";
import { bus, type LiveEvent } from "@/lib/events";

export const dynamic = "force-dynamic";

/** Server-Sent Events stream. ?unit=<id> only sends that unit's events; ?request=<id> only that request's. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const unit = url.searchParams.get("unit");
  const request = url.searchParams.get("request");
  if (!unit && !request) return new Response("unit or request is required", { status: 400 });
  if (unit) {
    try { requireUnit(getDb(), req, unit); } catch (e) { return fail(e); }
  }
  const enc = new TextEncoder();
  let cleanup = () => {};
  const stream = new ReadableStream({
    start(controller) {
      const send = (chunk: string) => {
        try { controller.enqueue(enc.encode(chunk)); } catch { cleanup(); }
      };
      const handler = (e: LiveEvent) => {
        if (unit && e.unitId !== unit) return;
        if (request && e.requestId !== request) return;
        send(`data: ${JSON.stringify(e)}\n\n`);
      };
      bus().on("event", handler);
      const ping = setInterval(() => send(": ping\n\n"), 25_000);
      cleanup = () => {
        clearInterval(ping);
        bus().off("event", handler);
        try { controller.close(); } catch {}
      };
      req.signal.addEventListener("abort", cleanup);
      send("retry: 3000\n\n: connected\n\n");
    },
    cancel() { cleanup(); },
  });
  return new Response(stream, {
    headers: { "content-type": "text/event-stream", "cache-control": "no-store, no-transform", connection: "keep-alive" },
  });
}
