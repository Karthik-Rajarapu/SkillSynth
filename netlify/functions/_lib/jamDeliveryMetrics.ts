// Phase 1 of the API/LLM cost-optimization roadmap: deterministic JAM
// delivery metrics.
//
// WHY THIS EXISTS: wpm, fillerWords, fillerCount, and paceLabel used to be
// fields Gemini was asked to invent inside the /jam/evaluate response
// schema, with no ground truth passed to it (no known speaking duration, no
// controlled filler vocabulary) — so the numbers were unreproducible,
// unauditable model guesses for something ordinary code can compute exactly
// from the transcript Gemini already returns. This module is the "ordinary
// code" half of that split. Gemini keeps producing the transcript (from the
// audio) and the qualitative/semantic evaluation (substance, clarity,
// relevance, content depth, structure, presence, feedback, and the
// qualitative delivery.fluency narrative) — see apiRouter.ts's /jam/evaluate
// route for how the two halves are combined into one response with no
// second Gemini call.
//
// INPUT CONTRACT: this module only ever sees the transcript text Gemini
// already returned and the known fixed speaking-window duration from the
// JAM flow (JamRoom.tsx: a 60s speaking phase with no early-finish path, so
// the window length is a fixed constant, not something that needs to be
// inferred per-call). It never touches raw audio, frames, or any other
// candidate-authored content beyond the transcript string.

export interface JamDeliveryMetrics {
  wpm: number;
  fillerWords: string[];
  fillerCount: number;
  paceLabel: string;
  longestPause: string;
}

// ---------------------------------------------------------------------------
// Filler-word vocabulary and normalization rules (documented per Phase 1
// requirement #6).
//
// Rules:
//  - Case-insensitive: transcript casing (e.g. "Um", "UM") never affects
//    detection or counting.
//  - Word-boundary matched (`\b`): a filler term must appear as a standalone
//    token, not as a substring of a longer word. `\b` in JS regex is the
//    transition between a word character ([A-Za-z0-9_]) and a non-word
//    character, so punctuation immediately touching a filler ("um," "um.")
//    still matches correctly — no separate punctuation-stripping step is
//    needed. The vocabulary is also deliberately chosen so entries can never
//    match as substrings of each other under `\b` (e.g. "uhm" cannot match
//    the "uh" pattern, because the boundary check fails between "h" and "m").
//  - Multi-word filler phrases ("you know", "i mean", "sort of", "kind of")
//    are matched as whole phrases via `\s+` between the words, so they don't
//    fire on the individual words appearing in unrelated sentences (a lone
//    "know" or "mean" is not counted).
//
// DELIBERATELY EXCLUDED: "like", "actually", "basically", "literally", "so",
// "well", "right", etc. These are extremely common disfluency markers in
// casual usage, but they are also ordinary, grammatically load-bearing words
// in a large fraction of sentences ("I like this role", "that actually
// happened", "right, so here's the plan"). A deterministic detector cannot
// distinguish filler usage from legitimate usage of these words without real
// prosodic/contextual analysis, and guessing would reintroduce exactly the
// kind of unreliable, unaudited number this module exists to replace. This
// list favors precision (few false positives) over recall (catching every
// possible filler), which is the safer default for a metric shown directly
// to a candidate as "N fillers detected."
const FILLER_VOCABULARY: ReadonlyArray<{ term: string; pattern: RegExp }> = [
  { term: 'um', pattern: /\bum\b/gi },
  { term: 'umm', pattern: /\bumm\b/gi },
  { term: 'uhm', pattern: /\buhm\b/gi },
  { term: 'uh', pattern: /\buh\b/gi },
  { term: 'uhh', pattern: /\buhh\b/gi },
  { term: 'erm', pattern: /\berm\b/gi },
  { term: 'er', pattern: /\ber\b/gi },
  { term: 'hmm', pattern: /\bhmm\b/gi },
  { term: 'you know', pattern: /\byou\s+know\b/gi },
  { term: 'i mean', pattern: /\bi\s+mean\b/gi },
  { term: 'sort of', pattern: /\bsort\s+of\b/gi },
  { term: 'kind of', pattern: /\bkind\s+of\b/gi }
];

// A "word" for WPM purposes is a run of letters/digits that may contain
// internal apostrophes/hyphens — this counts "it's" and "well-known" as one
// word each, while requiring every match to start and end on an
// alphanumeric character so a standalone "-" or "'" (e.g. a spaced em dash)
// is never miscounted as its own word.
const WORD_PATTERN = /[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g;

export function countWords(transcript: string): number {
  const matches = transcript.match(WORD_PATTERN);
  return matches ? matches.length : 0;
}

export function detectFillers(transcript: string): { fillerWords: string[]; fillerCount: number } {
  const fillerWords: string[] = [];
  let fillerCount = 0;

  for (const { term, pattern } of FILLER_VOCABULARY) {
    // Global regexes carry `lastIndex` state; String.prototype.match resets
    // it to 0 before scanning, but resetting explicitly here documents that
    // this loop depends on that (rather than relying on it silently).
    pattern.lastIndex = 0;
    const matches = transcript.match(pattern);
    if (matches && matches.length > 0) {
      fillerCount += matches.length;
      fillerWords.push(term);
    }
  }

  return { fillerWords, fillerCount };
}

// ---------------------------------------------------------------------------
// Pace label thresholds. Boundaries are inclusive on the lower side of each
// band: wpm < 110 => Slow, 110-160 inclusive => Moderate, > 160 => Fast.
// wpm === 0 (no countable words) => "N/A" rather than a misleading "Slow".
// These are the same conversational-pace bands commonly used for public
// speaking coaching; they are a product/UX choice, not a physical constant,
// and are centralized here so they can be tuned in one place if the product
// team wants different bands later.
const PACE_SLOW_UPPER_EXCLUSIVE = 110;
const PACE_MODERATE_UPPER_INCLUSIVE = 160;

export function paceLabelFor(wpm: number): string {
  if (wpm <= 0) return 'N/A';
  if (wpm < PACE_SLOW_UPPER_EXCLUSIVE) return 'Slow';
  if (wpm <= PACE_MODERATE_UPPER_INCLUSIVE) return 'Moderate';
  return 'Fast';
}

// ---------------------------------------------------------------------------
// longestPause: DELIBERATELY NOT COMPUTED AS A TIMED VALUE.
//
// Determining an actual pause duration requires either (a) word/segment
// level timestamps from the transcription step, or (b) independent audio
// waveform analysis (e.g. silence detection over the raw PCM/webm data).
// Neither exists in this pipeline: Gemini's structured JSON response
// contains only the final transcript text with no timing metadata, and the
// backend never decodes or analyzes the raw audio itself — the audio bytes
// are sent straight through to Gemini as inlineData and are not otherwise
// available to application code as PCM samples with a time axis. Inventing
// a plausible-looking duration (e.g. from punctuation density or transcript
// gaps) would be exactly the kind of fabricated precision this phase is
// meant to eliminate, just moved from Gemini's guess to ours. So this value
// is a fixed, honest, deterministic statement of that limitation rather than
// a number — see the audit's Phase 1 report for the underlying limitation
// and what would be required to compute a real value (timestamped ASR or a
// dedicated audio silence-detection pass, both out of scope here).
export const LONGEST_PAUSE_UNAVAILABLE_MESSAGE = 'Not available (requires timestamped audio analysis, which this pipeline does not currently perform)';

// ---------------------------------------------------------------------------
export function computeJamDeliveryMetrics(
  transcript: string | null | undefined,
  durationSeconds: number
): JamDeliveryMetrics {
  const safeTranscript = (transcript || '').trim();
  const wordCount = countWords(safeTranscript);
  const wpm = durationSeconds > 0 && wordCount > 0
    ? Math.round(wordCount / (durationSeconds / 60))
    : 0;
  const { fillerWords, fillerCount } = detectFillers(safeTranscript);

  return {
    wpm,
    fillerWords,
    fillerCount,
    paceLabel: paceLabelFor(wpm),
    longestPause: LONGEST_PAUSE_UNAVAILABLE_MESSAGE
  };
}
