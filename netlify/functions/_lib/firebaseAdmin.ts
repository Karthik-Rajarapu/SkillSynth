import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { FieldValue, getFirestore, type Firestore } from "firebase-admin/firestore";
import { getAuth, type Auth } from "firebase-admin/auth";

// Privileged, server-only Firestore access for Netlify Functions.
//
// Every privileged Netlify Function (report-enqueue, report-generate-background)
// must import `adminDb` from here instead of talking to Firestore through the
// `firebase` client SDK. The Admin SDK authenticates with a service account and
// is authorized independently of Firestore Security Rules, so these writes are
// no longer indistinguishable from an anonymous, signed-out browser tab the way
// the old `isServer() == request.auth == null` rule treated them.
//
// Credentials come from environment variables only — never hardcoded, never
// shipped to the client bundle (this module is only ever imported from code
// under netlify/functions, which the Vite frontend build does not include).

interface ServiceAccountEnv {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

function loadServiceAccount(): ServiceAccountEnv {
  const jsonBlob = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (jsonBlob) {
    let parsed: any;
    try {
      parsed = JSON.parse(jsonBlob);
    } catch {
      throw new Error(
        "FIREBASE_SERVICE_ACCOUNT_KEY is set but is not valid JSON. It must contain the full " +
        "service account key JSON downloaded from the Firebase console."
      );
    }
    const projectId = parsed.project_id || parsed.projectId;
    const clientEmail = parsed.client_email || parsed.clientEmail;
    const privateKey = parsed.private_key || parsed.privateKey;
    if (!projectId || !clientEmail || !privateKey) {
      throw new Error(
        "FIREBASE_SERVICE_ACCOUNT_KEY JSON is missing project_id, client_email, or private_key."
      );
    }
    return { projectId, clientEmail, privateKey };
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (!projectId || !clientEmail || !rawPrivateKey) {
    throw new Error(
      "Firebase Admin credentials are missing. Set either FIREBASE_SERVICE_ACCOUNT_KEY " +
      "(the full service account JSON as one string) or all three of " +
      "FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY."
    );
  }

  // Netlify's env var UI (and most CI systems) store the PEM key with literal
  // "\n" sequences rather than real newlines, so it round-trips through a
  // single-line env var. Undo that escaping here.
  const privateKey = rawPrivateKey.replace(/\\n/g, "\n");

  return { projectId, clientEmail, privateKey };
}

function getAdminApp(): App {
  const existing = getApps();
  if (existing.length > 0) {
    return existing[0];
  }
  const serviceAccount = loadServiceAccount();
  return initializeApp({
    credential: cert({
      projectId: serviceAccount.projectId,
      clientEmail: serviceAccount.clientEmail,
      privateKey: serviceAccount.privateKey,
    }),
  });
}

export const adminDb: Firestore = getFirestore(getAdminApp());
// Verifies Firebase ID tokens sent by the client (Authorization: Bearer <token>)
// server-side, independent of anything the client claims about itself. See
// _lib/auth.ts for the request-level middleware built on top of this.
export const adminAuth: Auth = getAuth(getAdminApp());
export { FieldValue };
