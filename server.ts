import express from "express";
import path from "path";
import cors from "cors";
import dotenv from "dotenv";
import { rateLimit } from "express-rate-limit";
import { apiRouter } from "./apiRouter";
import { corsOptions } from "./netlify/functions/_lib/cors";

// Load .env.local first (matches the README + Vite convention for local secrets),
// then fall back to .env. Values already set in the real environment (e.g. the
// AI Studio / Cloud Run runtime injection) always take precedence.
dotenv.config({ path: ".env.local" });
dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Enable trust proxy since the app runs behind a reverse proxy
  app.set("trust proxy", 1);

  app.use(cors(corsOptions));
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));

  // API Rate Limiting for Abuse Prevention.
  // NOTE: Many students take assessments from the same campus network, so they
  // share a single public (NAT) IP. Each interview issues ~8-10 API calls, so the
  // per-IP budget must be generous enough for a full lab of concurrent students
  // while still throttling genuine abuse. Override via RATE_LIMIT_MAX if needed.
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: Number(process.env.RATE_LIMIT_MAX) || 2000, // per-IP requests per window
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many requests from this network, please try again in a few minutes." }
  });

  // Apply rate limiting specifically to the API routes
  app.use("/api", apiLimiter, apiRouter);

  // Map netlify functions for local dev
  app.post("/.netlify/functions/report-generate-background", async (req, res) => {
    const { handler } = await import("./netlify/functions/report-generate-background.ts");
    const event = {
      httpMethod: req.method,
      body: JSON.stringify(req.body),
      headers: req.headers
    };
    const response = await handler(event as any, {} as any) as any;
    res.status(response.statusCode).send(response.body);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Note: express v4 still uses * for catchall, but the guidelines say "In Express v4, use app.get('*', but in Express v5...". By default, we use express 4.x as package.json says "^4.21.2", so '*' is correct.
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
