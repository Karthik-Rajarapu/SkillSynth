import type { NextFunction, Response } from "express";
import { adminDb, FieldValue } from "./firebaseAdmin";
import type { AuthedRequest } from "./auth";

// Per-user rate limiting for Netlify Functions.
//
// Production runs as Netlify serverless functions: every invocation can land
// on a different, short-lived instance, so an in-memory counter (the
// `express-rate-limit` approach `server.ts` uses for local dev) does not
// share state across instances and enforces nothing meaningful in
// production. We do not want to add a new external service (Redis/Upstash/
// etc.) just for this, so this uses the datastore the project already has
// Admin SDK access to — Firestore — as the shared counter store. That's the
// smallest change that actually works across concurrent serverless
// instances.
//
// Design: a fixed window, keyed by the verified Firebase uid (not IP — many
// students sit behind the same campus NAT, so IP is the wrong key here, and
// uid is only trustworthy once requireAuth has already verified it). One
// Firestore document per (uid, route, window), incremented inside a
// transaction so concurrent requests in the same window can't race past the
// limit. This is intentionally coarse (fixed, not sliding, window) — it's an
// abuse/cost backstop, not a precise quota system.
//
// Known limitation: rate-limit documents are not automatically deleted.
// Configure a Firestore TTL policy on the `rateLimits` collection's
// `expiresAt` field (Firebase Console > Firestore > TTL) to garbage-collect
// old windows; this is a one-time infra setting, not something this code can
// do on its own.

interface RateLimitOptions {
  windowMs: number;
  max: number;
  routeKey: string;
}

interface CheckResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

export async function checkRateLimit(uid: string, { windowMs, max, routeKey }: RateLimitOptions): Promise<CheckResult> {
  const windowBucket = Math.floor(Date.now() / windowMs);
  const windowEnd = (windowBucket + 1) * windowMs;
  const docId = `${uid}__${routeKey}__${windowBucket}`;
  const ref = adminDb.collection("rateLimits").doc(docId);

  const allowed = await adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const current = snap.exists ? (snap.data()?.count as number) || 0 : 0;
    if (current >= max) {
      return false;
    }
    tx.set(ref, {
      count: current + 1,
      uid,
      routeKey,
      windowBucket,
      expiresAt: new Date(windowEnd),
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    return true;
  });

  return {
    allowed,
    retryAfterSeconds: Math.max(1, Math.ceil((windowEnd - Date.now()) / 1000)),
  };
}

// Express middleware form. Must run after requireAuth (needs req.authUser.uid).
export function rateLimitByUid(options: RateLimitOptions) {
  return async (req: AuthedRequest, res: Response, next: NextFunction) => {
    const uid = req.authUser?.uid;
    if (!uid) {
      // Should be unreachable if requireAuth ran first — fail closed rather
      // than rate-limit an unidentified caller.
      res.status(401).json({ error: "Authentication required." });
      return;
    }

    try {
      const { allowed, retryAfterSeconds } = await checkRateLimit(uid, options);
      if (!allowed) {
        res.set("Retry-After", String(retryAfterSeconds));
        res.status(429).json({ error: "Rate limit exceeded. Please slow down and try again shortly." });
        return;
      }
      next();
    } catch (err) {
      // A rate-limit infra hiccup (e.g. a transient Firestore error) should
      // not take the whole route down. Fail open and let the request through
      // — this is a cost/abuse backstop, not the security boundary (auth is).
      console.error(`Rate limit check failed for route "${options.routeKey}", failing open:`, err);
      next();
    }
  };
}
