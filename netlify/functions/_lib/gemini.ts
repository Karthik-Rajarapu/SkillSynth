import { GoogleGenAI } from '@google/genai';
import { tryAcquireGlobalSlot, releaseGlobalSlot } from './geminiConcurrency';
import { AiTelemetryContext, logAiTelemetry, sanitizeErrorMessage } from './aiTelemetry';

const MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-flash-latest'];

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cleanJsonResponse(text: string): string {
  if (!text) return '{}';
  let cleanText = text.replace(/^\`\`\`json/im, '').replace(/\`\`\`$/im, '').trim();
  cleanText = cleanText.replace(/^\`\`\`/im, '').replace(/\`\`\`$/im, '').trim();
  
  const firstBrace = cleanText.indexOf('{');
  const lastBrace = cleanText.lastIndexOf('}');
  const firstBracket = cleanText.indexOf('[');
  const lastBracket = cleanText.lastIndexOf(']');
  
  if (firstBrace !== -1 && lastBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) {
      cleanText = cleanText.substring(firstBrace, lastBrace + 1);
  } else if (firstBracket !== -1 && lastBracket !== -1) {
      cleanText = cleanText.substring(firstBracket, lastBracket + 1);
  }

  return cleanText;
}

// Concurrency control — per-process only. This bounds how many Gemini calls
// ONE running Node process will have in flight at once; it does NOT bound
// concurrency across the many independent process instances that real
// traffic actually scales across (Netlify Functions, or additional
// Cloud Run container instances under server.ts). See geminiConcurrency.ts
// for the global, cross-instance ceiling layered on top of this.
class Semaphore {
  private count = 0;
  private queue: (() => void)[] = [];

  constructor(private max: number) {}

  async acquire(): Promise<void> {
    if (this.count < this.max) {
      this.count++;
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      this.queue.push(resolve);
    });
  }

  release(): void {
    if (this.queue.length > 0) {
      const resolve = this.queue.shift();
      if (resolve) resolve();
    } else {
      this.count--;
    }
  }
}

const geminiSemaphore = new Semaphore(20);

let apiKeys: string[] | null = null;
let currentKeyIndex = 0;

function getApiKeys(): string[] {
  if (apiKeys) return apiKeys;
  const keys: string[] = [];
  if (process.env.GEMINI_API_KEY) keys.push(process.env.GEMINI_API_KEY);
  
  let i = 1;
  while (process.env[`GEMINI_API_KEY_${i}`]) {
    keys.push(process.env[`GEMINI_API_KEY_${i}`] as string);
    i++;
  }
  
  apiKeys = keys.length > 0 ? keys : [''];
  return apiKeys;
}

function getNextKey(): string {
  const keys = getApiKeys();
  if (keys.length === 0) return '';
  const key = keys[currentKeyIndex];
  currentKeyIndex = (currentKeyIndex + 1) % keys.length;
  return key;
}

export async function generateContentSafe(
  aiArg: any,
  contents: any,
  config: any = {},
  expectJson: boolean = false,
  telemetryContext: AiTelemetryContext = { task: 'unknown' }
): Promise<any> {
  const maxAttempts = 5;
  let attempt = 0;
  let currentModelIndex = 0;
  let jsonRetryUsed = false;

  // Telemetry-only state (Phase 0). Set at each existing exit point below and
  // emitted once from the `finally` block, so instrumentation never changes
  // which branch runs or what it returns — see aiTelemetry.ts for what is
  // and isn't captured.
  const callStartedAt = Date.now();
  let outcomeModel: string = MODELS[0];
  let outcomeModelVersion: string | undefined;
  let outcomeResponseId: string | undefined;
  let outcomeSuccess = false;
  let outcomeJsonParseFailed = false;
  let outcomeUsage: { promptTokenCount?: number; candidatesTokenCount?: number; totalTokenCount?: number; cachedContentTokenCount?: number } | undefined;
  let outcomeErrorType: string | undefined;
  let outcomeErrorMessage: string | undefined;

  await geminiSemaphore.acquire();

  // Brief, bounded attempt at the GLOBAL (cross-instance) slot before
  // proceeding. If the system-wide ceiling is currently full, wait a couple
  // short beats to let an in-flight call elsewhere finish and free a slot —
  // this is what actually staggers a simultaneous spike across many
  // instances, rather than letting all of them hit Gemini in the same
  // instant. Deliberately short (a few hundred ms total, worst case) so this
  // never meaningfully eats into callers' own request budgets (e.g. the
  // interview-question route's 8s total timeout); after a couple of tries we
  // proceed regardless — this is a smoothing measure, not a hard queue, and
  // must never make a working system stop generating reports under real
  // peak load.
  let globalSlotAcquired = false;
  for (let i = 0; i < 2; i++) {
    const result = await tryAcquireGlobalSlot();
    if (result === 'acquired') {
      globalSlotAcquired = true;
      break;
    }
    if (result === 'unavailable') {
      break; // infra hiccup — fail open immediately, don't waste time retrying
    }
    // 'over_capacity': give an in-flight call a brief chance to finish.
    await delay(150 + Math.random() * 200);
  }

  try {
    while (attempt < maxAttempts) {
      attempt++;
      const model = MODELS[currentModelIndex];
      const key = getNextKey();
      
      // Instantiate a new GoogleGenAI with the round-robin key, but keep original httpOptions if any
      const ai = new GoogleGenAI({ 
        apiKey: key || 'missing_key', 
        httpOptions: aiArg?.httpOptions || { headers: { 'User-Agent': 'aistudio-build' } } 
      });
      
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 60000);

      try {
        const responsePromise = ai.models.generateContent({
          model: model,
          contents: contents,
          config: config
        });

        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error('TIMEOUT')), 60000);
        });

        const response: any = await Promise.race([responsePromise, timeoutPromise]);
        clearTimeout(timeout);
        
        const text = response.text || '';

        // Telemetry: this is the model/response that will actually be
        // returned to the caller on every success path below, so capture it
        // once here rather than repeating it at each return.
        outcomeModel = model;
        outcomeModelVersion = response.modelVersion;
        outcomeResponseId = response.responseId;
        outcomeUsage = response.usageMetadata;

        if (expectJson || config?.responseMimeType === 'application/json') {
          try {
            outcomeSuccess = true;
            return { text, parsedJson: JSON.parse(cleanJsonResponse(text)) };
          } catch (parseError) {
            if (!jsonRetryUsed) {
              jsonRetryUsed = true;
              console.warn("JSON parse failed, retrying and asking for valid JSON", parseError);
              let newContents = Array.isArray(contents) ? [...contents] : typeof contents === 'string' ? [{ role: 'user', parts: [{text: contents}]}] : [contents];
              newContents.push({ role: 'user', parts: [{ text: "Your previous response was not valid JSON. Please return ONLY valid JSON and no other text." }] });
              contents = newContents;
              attempt--; // Don't count JSON retry against network maxAttempts
              continue;
            } else {
               console.error("JSON parse failed twice. Returning empty object.", parseError);
               outcomeSuccess = true; // the Gemini call itself succeeded
               outcomeJsonParseFailed = true;
               return { text: "{}", parsedJson: {} }; // Never crash
            }
          }
        }

        outcomeSuccess = true;
        return { text };
      } catch (error: any) {
        clearTimeout(timeout);
        const status = error?.status || error?.response?.status;
        const message = error?.message || '';

        if (error.name === 'AbortError' || message.includes('TIMEOUT')) {
          console.warn(`Request timed out on attempt ${attempt}`);
          outcomeErrorType = 'timeout';
        } else if (status === 404 || message.includes('not found')) {
          console.warn(`Model ${model} not found, falling back to next model.`);
          if (currentModelIndex < MODELS.length - 1) {
            currentModelIndex++;
            attempt--; // Model fallback doesn't count against maxAttempts
            continue;
          }
          outcomeErrorType = 'model_not_found';
        } else if (status === 400 || status === 403) {
          console.error(`Fatal error ${status}: ${message}`);
          outcomeModel = model;
          outcomeSuccess = false;
          outcomeErrorType = 'fatal';
          outcomeErrorMessage = sanitizeErrorMessage(`${status}: ${message}`);
          throw error; // Never retry 400 or 403
        } else if (status === 429 || status === 500 || status === 503) {
          console.warn(`Retryable error ${status}: ${message} on attempt ${attempt}`);
          outcomeErrorType = status === 429 ? 'quota' : 'retryable_server_error';
          if (status === 429 && message.includes('Quota') && currentModelIndex < MODELS.length - 1) {
             console.warn(`Quota exceeded for ${model}, switching to next model.`);
             currentModelIndex++;
             attempt--; // Don't count against maxAttempts
             continue;
          }
        } else {
           console.warn(`Unknown error ${status || error.name}: ${message} on attempt ${attempt}`);
           outcomeErrorType = outcomeErrorType || 'unknown';
        }

        if (attempt >= maxAttempts) {
          console.error(`Max attempts reached. Failing gracefully.`);
          outcomeModel = model;
          outcomeSuccess = false;
          outcomeErrorType = outcomeErrorType || 'unknown';
          outcomeErrorMessage = sanitizeErrorMessage(`${status || error.name}: ${message}`);
          if (expectJson || config?.responseMimeType === 'application/json') {
             return {};
          }
          return { text: "I'm sorry, I encountered an error processing your request." };
        }

        // Exponential backoff with jitter
        const delayMs = Math.min(1000 * Math.pow(2, attempt - 1) + Math.random() * 500, 10000);
        await delay(delayMs);
      }
    }
  } finally {
    if (globalSlotAcquired) {
      await releaseGlobalSlot();
    }
    geminiSemaphore.release();

    // Emitted exactly once per generateContentSafe() invocation, regardless
    // of which return/throw path above was taken — see the outcome* locals
    // set at each exit point. `finally` runs on every path including an
    // uncaught throw (e.g. the 400/403 fatal-error rethrow), so this never
    // depends on modifying those control-flow branches.
    logAiTelemetry({
      task: telemetryContext.task || 'unknown',
      route: telemetryContext.route,
      requestId: telemetryContext.requestId,
      sessionId: telemetryContext.sessionId,
      uid: telemetryContext.uid,
      model: outcomeModel,
      modelVersion: outcomeModelVersion,
      geminiResponseId: outcomeResponseId,
      fallbackModelUsed: currentModelIndex > 0,
      attempts: attempt,
      jsonRetryUsed,
      jsonParseFailed: outcomeJsonParseFailed,
      success: outcomeSuccess,
      latencyMs: Date.now() - callStartedAt,
      promptTokenCount: outcomeUsage?.promptTokenCount,
      candidatesTokenCount: outcomeUsage?.candidatesTokenCount,
      totalTokenCount: outcomeUsage?.totalTokenCount,
      cachedContentTokenCount: outcomeUsage?.cachedContentTokenCount,
      cacheHit: (outcomeUsage?.cachedContentTokenCount || 0) > 0,
      errorType: outcomeSuccess ? undefined : outcomeErrorType,
      errorMessage: outcomeSuccess ? undefined : outcomeErrorMessage
    });
  }
}
