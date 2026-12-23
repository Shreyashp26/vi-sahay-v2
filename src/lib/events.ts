import { EventEmitter } from "node:events";

export type LiveEvent =
  | { type: "request.created"; unitId: string; requestId: string; urgency: number; summary: string }
  | { type: "request.updated"; unitId: string; requestId: string; status: string }
  | { type: "message.created"; unitId: string; requestId: string; sender: string };

const g = globalThis as unknown as { __visahayBus?: EventEmitter };

/** In-process pub/sub. Fine for one server; use Redis or similar to scale out. */
export function bus(): EventEmitter {
  if (!g.__visahayBus) {
    g.__visahayBus = new EventEmitter();
    g.__visahayBus.setMaxListeners(200);
  }
  return g.__visahayBus;
}

export function publish(e: LiveEvent) {
  bus().emit("event", e);
}
