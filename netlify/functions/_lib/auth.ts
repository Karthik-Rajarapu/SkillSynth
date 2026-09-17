import type { NextFunction, Request, Response } from "express";
import type { DecodedIdToken } from "firebase-admin/auth";
import { adminAuth } from "./firebaseAdmin";

// Server-side identity check for API routes. The client sends its Firebase ID
// token as `Authorization: Bearer <token>`; we verify it against Firebase
// Auth via the Admin SDK, which is authoritative regardless of anything else
// the request claims (body-supplied uid/email, sessionStorage, client-side
// role state, etc. are never trusted — see the Production Hardening Report,
// H.6). A missing, malformed, or invalid/expired token is always a 401.
//
// This only establishes WHO is calling (a real, currently signed-in Firebase
// user). It does not check whether request-body fields like `uid` or
// `studentReg` actually belong to that user — that cross-check is H.8, not
// implemented here.

export interface AuthedRequest extends Request {
  authUser?: DecodedIdToken;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || Array.isArray(header)) return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

export async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: "Missing Authorization: Bearer <Firebase ID token> header." });
    return;
  }

  try {
    req.authUser = await adminAuth.verifyIdToken(token);
    next();
  } catch (err) {
    res.status(401).json({ error: "Invalid or expired authentication token." });
  }
}

// Same check for a bare Netlify Handler (not an Express route), e.g.
// netlify/functions/gemini.ts. Returns the decoded token on success, or null
// on failure (caller is responsible for returning the 401 response).
export async function verifyBearerToken(headers: Record<string, string | undefined>): Promise<DecodedIdToken | null> {
  const raw = headers.authorization || headers.Authorization;
  if (!raw) return null;
  const match = raw.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  try {
    return await adminAuth.verifyIdToken(match[1].trim());
  } catch {
    return null;
  }
}
