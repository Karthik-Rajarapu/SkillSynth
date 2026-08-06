import { Handler } from '@netlify/functions';
import { db } from './_lib/firebase';
import { collection, addDoc, doc, updateDoc, serverTimestamp } from 'firebase/firestore';

/**
 * Resolve the public base URL of this deploy so we can invoke sibling functions
 * over real HTTP. On Netlify `process.env.URL` is the canonical site URL; AI
 * Studio / Cloud Run injects `APP_URL`. As a last resort we reconstruct it from
 * the incoming request headers so this keeps working on any host (incl. local
 * dev, where server.ts maps the same function path).
 */
function resolveBaseUrl(event: any): string {
  if (process.env.URL) return process.env.URL.replace(/\/$/, '');
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, '');
  const headers = event?.headers || {};
  const host = headers['x-forwarded-host'] || headers.host || 'localhost:3000';
  const proto = headers['x-forwarded-proto'] || (host.startsWith('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}

export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  let jobDocId: string | null = null;

  try {
    const { context: interviewContext, history, tabFocusEvents, uid, studentReg } = JSON.parse(event.body || '{}');

    // Write the job to Firestore first so the client has something to watch.
    const jobsRef = collection(db, 'students/background/assessments');
    const jobDoc = await addDoc(jobsRef, {
      status: 'queued',
      createdAt: serverTimestamp(),
      context: interviewContext,
      history,
      tabFocusEvents: tabFocusEvents || [],
      uid: uid || null,
      studentReg: studentReg || null
    });
    jobDocId = jobDoc.id;

    // Invoke the long-running generator over a REAL HTTP request. A `setTimeout`
    // in-process is unreliable on serverless: the platform freezes the function
    // the instant this response returns, so the timer often never fires and the
    // report silently never generates. The `-background` suffix tells Netlify to
    // allow this invocation up to 15 minutes. We fire-and-forget (no await) and
    // return the jobId immediately; the client tracks progress via Firestore.
    const baseUrl = resolveBaseUrl(event);
    const generateUrl = `${baseUrl}/.netlify/functions/report-generate-background`;

    try {
      // Kick off the request but don't await its completion.
      void fetch(generateUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId: jobDoc.id })
      }).catch(async (err) => {
        console.error('Background invocation request failed:', err);
        await updateDoc(doc(db, 'students/background/assessments', jobDoc.id), {
          status: 'failed',
          error: 'Could not start report generation. Please try again.',
          updatedAt: serverTimestamp()
        }).catch(() => {});
      });
    } catch (invokeErr: any) {
      console.error('Failed to dispatch background function:', invokeErr);
      await updateDoc(doc(db, 'students/background/assessments', jobDoc.id), {
        status: 'failed',
        error: 'Could not start report generation. Please try again.',
        updatedAt: serverTimestamp()
      }).catch(() => {});
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId: jobDoc.id })
    };
  } catch (error: any) {
    console.error('Error in report-enqueue:', error);
    // If we already created the job doc, mark it failed so the UI never hangs.
    if (jobDocId) {
      await updateDoc(doc(db, 'students/background/assessments', jobDocId), {
        status: 'failed',
        error: error?.message || 'Internal Server Error',
        updatedAt: serverTimestamp()
      }).catch(() => {});
    }
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message || 'Internal Server Error' }),
    };
  }
};
