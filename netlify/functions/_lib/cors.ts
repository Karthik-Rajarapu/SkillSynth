import type { CorsOptions } from "cors";

// CORS policy shared by server.ts (local dev / Cloud Run) and
// netlify/functions/api.ts (Netlify production) — both mount a single
// Express app for the whole /api surface, so one policy covers every route.
//
// In every deployment target this repo supports, the frontend and the API
// are actually served from the SAME origin: Netlify redirects /api/* to its
// own functions (netlify.toml), and server.ts serves both the static build
// and /api from one Express app. So this allowlist isn't here to enable any
// cross-origin use the app itself needs — it exists purely to stop a
// THIRD-PARTY site's JavaScript from driving a visitor's browser into these
// (costed, now-authenticated) endpoints, which unrestricted `cors()`
// previously allowed.
//
// Origins, and why each one is here (none are guesses):
//  - ALLOWED_ORIGINS: operator-configured, comma-separated. The primary
//    mechanism for anything not covered below — a custom domain, a Netlify
//    preview/staging URL, etc.
//  - process.env.URL: Netlify's own canonical site URL, auto-injected at
//    build/runtime. Already used the same way (as "where am I hosted") in
//    report-enqueue.ts's resolveBaseUrl.
//  - process.env.APP_URL: Cloud Run / AI Studio's own canonical service URL
//    — same existing env var, used the same way, in the same function.
//  - https://skillsynth.co: this app's own declared production domain —
//    not speculated, it's already hardcoded as the canonical URL in
//    index.html's <link rel="canonical">, Open Graph, and JSON-LD tags.
//  - http://localhost:3000: the fixed port server.ts always binds to for
//    local dev. Only included outside production.

function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, "");
}

function buildAllowedOrigins(): Set<string> {
  const origins = new Set<string>();

  origins.add("https://skillsynth.co");

  const configured = process.env.ALLOWED_ORIGINS;
  if (configured) {
    for (const entry of configured.split(",")) {
      const trimmed = entry.trim();
      if (trimmed) origins.add(normalizeOrigin(trimmed));
    }
  }

  if (process.env.URL) origins.add(normalizeOrigin(process.env.URL));
  if (process.env.APP_URL) origins.add(normalizeOrigin(process.env.APP_URL));

  if (process.env.NODE_ENV !== "production") {
    origins.add("http://localhost:3000");
  }

  return origins;
}

// Lazily computed and cached on first use, NOT at module load time. Static
// imports (e.g. `import { apiRouter } from "./apiRouter"` in server.ts) are
// hoisted and evaluated before that file's own `dotenv.config()` calls run,
// so reading process.env at module-load time here would miss anything set
// via .env.local for local dev. Deferring until the first actual request
// (well after dotenv has run) avoids that — same reasoning as
// firebaseAdmin.ts's lazy getAdminApp().
let allowedOrigins: Set<string> | null = null;
function getAllowedOrigins(): Set<string> {
  if (!allowedOrigins) {
    allowedOrigins = buildAllowedOrigins();
  }
  return allowedOrigins;
}

export const corsOptions: CorsOptions = {
  origin(origin, callback) {
    // No Origin header: same-origin page navigation, curl, server-to-server
    // calls, the fire-and-forget report-enqueue -> report-generate-background
    // trigger, etc. — not a cross-origin browser request, so there is
    // nothing for CORS to police here.
    if (!origin || getAllowedOrigins().has(normalizeOrigin(origin))) {
      callback(null, true);
      return;
    }
    callback(new Error(`Origin "${origin}" is not allowed by CORS policy.`));
  },
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};
