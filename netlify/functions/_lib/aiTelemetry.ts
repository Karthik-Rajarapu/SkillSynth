// Phase 0 of the API/LLM cost-optimization roadmap: observability only.
//
// This module adds a single, structured log line per Gemini call so later
// phases (context caching, model routing, call consolidation) have a real
// before/after baseline instead of guessing. It intentionally does NOT
// change any model selection, prompt, retry, or fallback behavior — see
// generateContentSafe() in gemini.ts, which calls this at its existing exit
// points without altering its control flow.
//
// WHAT IS NEVER LOGGED HERE (by construction — no caller should ever pass
// these in): Firebase ID tokens, API keys, Authorization headers, raw audio
// data, full transcripts, or any other candidate-authored content. Only
// identifiers (uid, session/job id, a per-request correlation id), counts,
// timings, and generic API error classifications/messages are captured.
// Callers must not pass `contents`, `config`, or response text into this
// module — the type below has no field for them.

export interface AiTelemetryContext {
  /** Logical task name, e.g. "interview-question", "report-generate". Stable across deploys so it can be aggregated on. */
  task: string;
  /** Route path for correlation with access logs, e.g. "/api/interview/question". */
  route?: string;
  /** Per-HTTP-request correlation id (crypto.randomUUID()), not persisted anywhere else. */
  requestId?: string;
  /** Session/assessment/job identifier when one already exists (e.g. the Firestore job id) — never derived from content. */
  sessionId?: string;
  /** Firebase uid — already an opaque identifier the rest of the system uses for ownership, not a secret. */
  uid?: string;
}

export interface AiTelemetryRecord extends AiTelemetryContext {
  /** ISO timestamp of when the call finished. */
  ts: string;
  /** Model actually used for the last attempt (post fallback-cascade, if any). */
  model: string;
  /** Model version string reported back by the SDK on the response, if present. */
  modelVersion?: string;
  /** Gemini's own response_id, when present — useful for correlating a call with Google-side logs/support without needing any request/response content. */
  geminiResponseId?: string;
  /** True if the call fell back off the first model in the cascade (quota/404). */
  fallbackModelUsed: boolean;
  /** Real network attempts consumed against generateContentSafe's maxAttempts budget (model-fallback and JSON-retry attempts are not counted against this). */
  attempts: number;
  /** True if the "ask again for valid JSON" retry path was used. */
  jsonRetryUsed: boolean;
  /** True if JSON parsing ultimately failed twice and an empty object was returned instead of throwing. */
  jsonParseFailed: boolean;
  /** Whether the call produced a usable response (including the "gave up gracefully" fallback paths — those are failures). */
  success: boolean;
  /** Wall-clock time for the whole generateContentSafe() invocation, including semaphore queueing. */
  latencyMs: number;
  promptTokenCount?: number;
  candidatesTokenCount?: number;
  totalTokenCount?: number;
  cachedContentTokenCount?: number;
  /** Derived from cachedContentTokenCount > 0. Always false today since explicit context caching isn't wired up yet (Phase 4) — kept here so that phase needs no schema change. */
  cacheHit: boolean;
  /** Coarse, non-content error classification for aggregation (e.g. "timeout", "quota", "fatal", "unknown"). Absent on success. */
  errorType?: string;
  /** Generic API error message (status + short reason from the SDK/HTTP layer) — never prompt or response content. Truncated defensively. */
  errorMessage?: string;
}

const MAX_ERROR_MESSAGE_LENGTH = 300;

export function sanitizeErrorMessage(message: unknown): string | undefined {
  if (!message) return undefined;
  const str = String(message);
  return str.length > MAX_ERROR_MESSAGE_LENGTH ? `${str.slice(0, MAX_ERROR_MESSAGE_LENGTH)}…` : str;
}

// Single-line, structured (JSON) log so it stays greppable/parseable in
// whatever log sink Netlify/the Node host forwards console output to.
// Deliberately synchronous and dependency-free: no network call, no file
// I/O, no queue — this must never add meaningful latency or a new failure
// mode to the Gemini call it's reporting on.
export function logAiTelemetry(record: Omit<AiTelemetryRecord, 'ts'>): void {
  try {
    const line = {
      channel: 'ai-telemetry',
      ts: new Date().toISOString(),
      ...record
    };
    console.log(JSON.stringify(line));
  } catch (err) {
    // Telemetry must never break or mask the actual Gemini call outcome.
    console.warn('ai-telemetry: failed to emit log line', err);
  }
}
