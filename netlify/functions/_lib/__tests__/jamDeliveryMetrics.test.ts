// Phase 1 focused tests for the deterministic JAM delivery metrics utility.
// Uses Node's built-in test runner (node:test) — no new dependency added.
// Run with: npm test  (see package.json)

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeJamDeliveryMetrics,
  countWords,
  detectFillers,
  paceLabelFor,
  LONGEST_PAUSE_UNAVAILABLE_MESSAGE
} from '../jamDeliveryMetrics';

describe('countWords', () => {
  test('counts simple whitespace-separated words', () => {
    assert.equal(countWords('this is a simple sentence'), 5);
  });

  test('counts contractions and hyphenated words as one word each', () => {
    assert.equal(countWords("it's a well-known fact"), 4);
  });

  test('ignores standalone punctuation', () => {
    assert.equal(countWords('well, um... okay - go!'), 4); // well, um, okay, go
  });

  test('returns 0 for an empty string', () => {
    assert.equal(countWords(''), 0);
  });

  test('returns 0 for whitespace-only input', () => {
    assert.equal(countWords('   \n\t  '), 0);
  });
});

describe('detectFillers — case normalization', () => {
  test('detects fillers regardless of case', () => {
    const { fillerWords, fillerCount } = detectFillers('UM, so UHM I think, Um, that is correct');
    assert.equal(fillerCount, 3);
    assert.deepEqual(fillerWords.sort(), ['uhm', 'um'].sort());
  });
});

describe('detectFillers — word boundaries (no false positives on substrings)', () => {
  test('does not count "um" inside "umbrella"', () => {
    const { fillerCount, fillerWords } = detectFillers('I forgot my umbrella today');
    assert.equal(fillerCount, 0);
    assert.deepEqual(fillerWords, []);
  });

  test('does not count "er" inside "error" or "teacher"', () => {
    const { fillerCount } = detectFillers('There was an error and the teacher noticed');
    assert.equal(fillerCount, 0);
  });

  test('does not count "uh" inside "uhm" or "uhh" (each is its own token)', () => {
    // "uhm" and "uhh" must not also register as a bare "uh" match.
    const { fillerCount, fillerWords } = detectFillers('uhm well uhh');
    assert.equal(fillerCount, 2);
    assert.deepEqual(fillerWords.sort(), ['uhh', 'uhm'].sort());
  });

  test('punctuation touching a filler still counts it (word boundary handles this natively)', () => {
    const { fillerCount } = detectFillers('Um, I think... uh, maybe.');
    assert.equal(fillerCount, 2);
  });

  test('multi-word filler phrases only match as whole phrases, not their component words alone', () => {
    const { fillerCount, fillerWords } = detectFillers(
      "You know, I mean, sort of like that. But I don't know the answer, and I never mean any harm."
    );
    // "you know" and "i mean" each match once as phrases; "sort of" matches once.
    // The lone "know" and "mean" later in the sentence must NOT add extra matches.
    assert.equal(fillerCount, 3);
    assert.deepEqual(fillerWords.sort(), ['i mean', 'sort of', 'you know'].sort());
  });
});

describe('detectFillers — repeated fillers', () => {
  test('counts every occurrence, but lists each distinct term once', () => {
    const { fillerCount, fillerWords } = detectFillers('um um um uh uh');
    assert.equal(fillerCount, 5);
    assert.deepEqual(fillerWords.sort(), ['uh', 'um'].sort());
  });
});

describe('detectFillers — zero fillers', () => {
  test('returns an empty list and zero count for clean speech', () => {
    const { fillerCount, fillerWords } = detectFillers('This is a clear and well structured answer.');
    assert.equal(fillerCount, 0);
    assert.deepEqual(fillerWords, []);
  });
});

describe('detectFillers — empty transcript', () => {
  test('handles an empty string without error', () => {
    const { fillerCount, fillerWords } = detectFillers('');
    assert.equal(fillerCount, 0);
    assert.deepEqual(fillerWords, []);
  });
});

describe('paceLabelFor — exact boundaries', () => {
  test('0 wpm is N/A, not Slow', () => {
    assert.equal(paceLabelFor(0), 'N/A');
  });

  test('109 wpm is Slow (just under the Slow/Moderate boundary)', () => {
    assert.equal(paceLabelFor(109), 'Slow');
  });

  test('110 wpm is Moderate (the Slow/Moderate boundary is inclusive on Moderate)', () => {
    assert.equal(paceLabelFor(110), 'Moderate');
  });

  test('160 wpm is Moderate (the Moderate/Fast boundary is inclusive on Moderate)', () => {
    assert.equal(paceLabelFor(160), 'Moderate');
  });

  test('161 wpm is Fast (just over the Moderate/Fast boundary)', () => {
    assert.equal(paceLabelFor(161), 'Fast');
  });
});

describe('computeJamDeliveryMetrics — wpm calculation', () => {
  test('120 words over 60 seconds is 120 wpm', () => {
    const transcript = Array(120).fill('word').join(' ');
    const result = computeJamDeliveryMetrics(transcript, 60);
    assert.equal(result.wpm, 120);
    assert.equal(result.paceLabel, 'Moderate');
  });

  test('55 words over 60 seconds is 55 wpm (rounded)', () => {
    const transcript = Array(55).fill('word').join(' ');
    const result = computeJamDeliveryMetrics(transcript, 60);
    assert.equal(result.wpm, 55);
    assert.equal(result.paceLabel, 'Slow');
  });

  test('rounds to the nearest whole word-per-minute', () => {
    // 10 words over 45 seconds = 13.33... wpm -> rounds to 13
    const transcript = Array(10).fill('word').join(' ');
    const result = computeJamDeliveryMetrics(transcript, 45);
    assert.equal(result.wpm, 13);
  });

  test('zero duration never divides by zero', () => {
    const result = computeJamDeliveryMetrics('some words here', 0);
    assert.equal(result.wpm, 0);
    assert.equal(result.paceLabel, 'N/A');
  });
});

describe('computeJamDeliveryMetrics — empty transcript', () => {
  test('empty string produces zeroed-out metrics, not an error', () => {
    const result = computeJamDeliveryMetrics('', 60);
    assert.equal(result.wpm, 0);
    assert.equal(result.fillerCount, 0);
    assert.deepEqual(result.fillerWords, []);
    assert.equal(result.paceLabel, 'N/A');
  });

  test('null/undefined transcript is treated the same as empty', () => {
    assert.equal(computeJamDeliveryMetrics(null, 60).wpm, 0);
    assert.equal(computeJamDeliveryMetrics(undefined, 60).wpm, 0);
  });
});

describe('computeJamDeliveryMetrics — longestPause', () => {
  test('always returns the documented "not available" message, never a fabricated duration', () => {
    const withSpeech = computeJamDeliveryMetrics('this is a normal answer with some pauses in it', 60);
    const empty = computeJamDeliveryMetrics('', 60);
    assert.equal(withSpeech.longestPause, LONGEST_PAUSE_UNAVAILABLE_MESSAGE);
    assert.equal(empty.longestPause, LONGEST_PAUSE_UNAVAILABLE_MESSAGE);
    // Deterministic: the same input always yields the same (non-fabricated) value.
    assert.equal(
      computeJamDeliveryMetrics('this is a normal answer with some pauses in it', 60).longestPause,
      withSpeech.longestPause
    );
  });
});

describe('computeJamDeliveryMetrics — end-to-end shape', () => {
  test('returns exactly the fields the public JamReport.delivery contract expects', () => {
    const result = computeJamDeliveryMetrics('um, this is a test answer, you know', 60);
    assert.deepEqual(Object.keys(result).sort(), ['fillerCount', 'fillerWords', 'longestPause', 'paceLabel', 'wpm'].sort());
    assert.equal(typeof result.wpm, 'number');
    assert.equal(typeof result.fillerCount, 'number');
    assert.equal(typeof result.paceLabel, 'string');
    assert.equal(typeof result.longestPause, 'string');
    assert.ok(Array.isArray(result.fillerWords));
  });
});
