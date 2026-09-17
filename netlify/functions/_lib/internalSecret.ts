import { timingSafeEqual } from "crypto";

// Server-to-server shared secret for report-enqueue -> report-generate-background.
//
// report-generate-background.ts does real, costly Gemini work and is
// reachable at its own native Netlify Functions URL regardless of anything
// apiRouter.ts does, so it needs its own protection independent of end-user
// Firebase auth (H.6/H.8) — this call is function-to-function, not
// browser-to-server, so there is no Firebase ID token to check here. This is
// intentionally a *shared secret*, not a Firebase user credential: it proves
// "this request came from our own report-enqueue function," nothing more.
//
// The secret lives only in server-side environment variables (Netlify site
// config / .env.local for local dev) and is never sent to, or readable by,
// the frontend bundle — this module is only ever imported from code under
// netlify/functions.

const HEADER_NAME = "x-report-generation-secret";

export function getConfiguredSecret(): string | null {
  const secret = process.env.REPORT_GENERATION_SECRET;
  return secret && secret.length > 0 ? secret : null;
}

// Header object for report-enqueue.ts to attach to its trigger request.
// Returns {} (no header at all) if the secret isn't configured — the
// background function will then correctly reject the call as unauthorized
// rather than silently accepting an unprotected request.
export function internalSecretHeader(): Record<string, string> {
  const secret = getConfiguredSecret();
  return secret ? { [HEADER_NAME]: secret } : {};
}

export type SecretCheckResult = { ok: true } | { ok: false; statusCode: 401 | 403 | 500; error: string };

// Verifies the shared secret on an incoming request to
// report-generate-background.ts. Constant-time comparison so response timing
// can't be used to guess the secret byte-by-byte.
export function verifyInternalSecret(headers: Record<string, string | undefined>): SecretCheckResult {
  const configured = getConfiguredSecret();
  if (!configured) {
    // Fail closed: an unconfigured secret must never be treated as "no
    // protection needed." This is a deployment misconfiguration, not a
    // caller error, hence 500 rather than 401/403.
    return { ok: false, statusCode: 500, error: "REPORT_GENERATION_SECRET is not configured on the server." };
  }

  const provided = headers[HEADER_NAME] || headers[HEADER_NAME.toLowerCase()];
  if (!provided) {
    return { ok: false, statusCode: 401, error: "Missing internal authorization." };
  }

  const a = Buffer.from(provided);
  const b = Buffer.from(configured);
  const valid = a.length === b.length && timingSafeEqual(a, b);
  if (!valid) {
    return { ok: false, statusCode: 403, error: "Invalid internal authorization." };
  }

  return { ok: true };
}
