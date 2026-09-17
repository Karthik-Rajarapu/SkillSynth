import { adminDb, FieldValue } from "./firebaseAdmin";

// Soft, best-effort GLOBAL concurrency ceiling for Gemini calls — on top of,
// not instead of, the in-process Semaphore in gemini.ts.
//
// WHY THIS EXISTS: the in-process Semaphore only bounds concurrent Gemini
// calls within ONE running Node process. This codebase runs as Netlify
// Functions (each concurrent request can land on its own independent,
// short-lived process/container) and also supports an always-on Express/
// Cloud Run deployment (server.ts) where a single process legitimately
// handles many concurrent requests. Either way, real traffic scales by
// running MORE instances, each with its OWN copy of that semaphore — so a
// genuine spike (many instances, each individually "under its own limit")
// can still produce far more simultaneous Gemini calls system-wide than
// intended. This module adds a signal every instance shares.
//
// WHY NOT A TRANSACTIONAL FIRESTORE SEMAPHORE: a strict acquire/release held
// for the full duration of a (multi-second, sometimes 60s) Gemini call via
// `runTransaction` would concentrate a read-modify-write transaction on a
// SINGLE document from every in-flight call across the whole system — this
// is exactly the Firestore contention/latency this fix must avoid, and it
// would get WORSE precisely when it matters most (a real spike). Instead
// this uses plain atomic `FieldValue.increment` — Firestore's own
// recommended pattern for high-frequency counters — which needs no
// read-modify-write locking and tolerates concurrent writers well. The
// tradeoff: the ceiling is approximate (a few callers can transiently
// overshoot right at the boundary between two `increment` calls) rather
// than exactly precise. That's an acceptable tradeoff for a spike-smoothing
// backstop, not a hard security boundary.
//
// FAILURE MODE: if Firestore/Admin credentials aren't reachable (e.g. some
// local/test setups), this fails OPEN — callers proceed without the global
// check rather than breaking Gemini calls entirely. The in-process semaphore
// and Gemini's own rate-limit/retry handling remain in place regardless, so
// nothing depends on this module to function at all.

const COUNTER_PATH = { collection: "_internal", doc: "geminiConcurrency" } as const;

function counterRef() {
  return adminDb.collection(COUNTER_PATH.collection).doc(COUNTER_PATH.doc);
}

function getMaxGlobalConcurrency(): number {
  const configured = Number(process.env.GEMINI_MAX_GLOBAL_CONCURRENCY);
  return Number.isFinite(configured) && configured > 0 ? configured : 60;
}

export type GlobalSlotResult = "acquired" | "over_capacity" | "unavailable";

export async function tryAcquireGlobalSlot(): Promise<GlobalSlotResult> {
  try {
    const ref = counterRef();
    await ref.set({ count: FieldValue.increment(1), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    const snap = await ref.get();
    const count = (snap.data()?.count as number) ?? 0;
    if (count > getMaxGlobalConcurrency()) {
      await releaseGlobalSlot();
      return "over_capacity";
    }
    return "acquired";
  } catch (err) {
    console.warn("Global Gemini concurrency check unavailable, proceeding without it:", err);
    return "unavailable";
  }
}

// Only call this for a slot that tryAcquireGlobalSlot() returned "acquired"
// for — calling it otherwise would drift the counter negative.
export async function releaseGlobalSlot(): Promise<void> {
  try {
    await counterRef().set({ count: FieldValue.increment(-1), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  } catch (err) {
    console.warn("Failed to release global Gemini concurrency slot (counter may drift until it self-corrects):", err);
  }
}
