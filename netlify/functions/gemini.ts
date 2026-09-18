import { Handler } from '@netlify/functions';
import { GoogleGenAI } from '@google/genai';
import { randomUUID } from 'crypto';
import { generateContentSafe } from './_lib/gemini';
import { verifyBearerToken } from './_lib/auth';
import { checkRateLimit } from './_lib/rateLimit';

export const handler: Handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const authUser = await verifyBearerToken(event.headers as Record<string, string | undefined>);
  if (!authUser) {
    return {
      statusCode: 401,
      body: JSON.stringify({ error: 'Missing or invalid Authorization: Bearer <Firebase ID token> header.' })
    };
  }

  const { allowed, retryAfterSeconds } = await checkRateLimit(authUser.uid, {
    windowMs: 15 * 60 * 1000,
    max: 15,
    routeKey: 'gemini-passthrough'
  });
  if (!allowed) {
    return {
      statusCode: 429,
      headers: { 'Retry-After': String(retryAfterSeconds) },
      body: JSON.stringify({ error: 'Rate limit exceeded. Please slow down and try again shortly.' })
    };
  }

  try {
    if (!process.env.GEMINI_API_KEY) {
      return {
        statusCode: 500,
        body: JSON.stringify({ error: "API Key is missing on server" })
      };
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const { prompt } = JSON.parse(event.body || '{}');

    if (!prompt) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Prompt is required' }) };
    }

    const response = await generateContentSafe(ai, prompt, {}, false, {
      task: "gemini-passthrough",
      route: "/api/gemini",
      requestId: randomUUID(),
      uid: authUser.uid
    });

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: response.text }),
    };
  } catch (error: any) {
    console.error('Error calling Gemini:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message || 'Internal Server Error' }),
    };
  }
};
