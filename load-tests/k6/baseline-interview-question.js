import http from 'k6/http';
import { check, group, sleep } from 'k6';

// ---------------------------------------------------------------------------
// Baseline load test — Stage 1 of the H-series load-test plan.
//
// Target: local server.ts + Firebase Auth/Firestore EMULATORS,
// POST /api/interview/question, GEMINI_API_KEY intentionally unset.
// See load-tests/README.md for how to start everything this expects.
//
// Every VU authenticates as its OWN distinct Firebase emulator identity,
// minted fresh in setup() — there is no shared or hardcoded token, password,
// uid, or secret anywhere in this file. All identities are throwaway,
// emulator-only accounts created and destroyed with the emulator process.
//
// Because GEMINI_API_KEY is unset, a fully authenticated, in-budget,
// correctly-CORS'd request is EXPECTED to reach and fail at apiRouter.ts's
// own "API Key is missing on server" guard (HTTP 500). That is the PASS
// condition for that check, not a test failure — it proves the request made
// it through CORS -> Firebase auth -> per-uid Firestore rate limiting
// correctly, at zero Gemini cost. This test never calls real Gemini or
// Razorpay.
// ---------------------------------------------------------------------------

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
const AUTH_EMULATOR_URL = __ENV.FIREBASE_AUTH_EMULATOR_URL || 'http://127.0.0.1:9099';

// Matches netlify/functions/_lib/cors.ts's local-dev allowance (NODE_ENV !=
// 'production') and server.ts's fixed local port.
const ALLOWED_ORIGIN = 'http://localhost:3000';
const DISALLOWED_ORIGIN = 'https://evil-attacker.example.test';

const MAX_VUS = 5;
const RATE_LIMIT_BUDGET = 40; // apiRouter.ts: interviewQuestionLimit max per uid / 15 min
const RATE_LIMIT_HAMMER_REQUESTS = 45; // deliberately over budget, to observe the 429 trip

const INTERVIEW_PAYLOAD = JSON.stringify({
  context: {
    goal: 'Load Test Role',
    specialization: 'General',
    level: 'Intermediate',
    education: 'N/A',
    confidence: 'Medium',
    struggle: 'N/A',
    interviewType: 'Standard HR',
  },
  history: [],
  summary: '',
  questionCount: 0,
});

export const options = {
  scenarios: {
    baseline_interview_question: {
      executor: 'ramping-vus',
      exec: 'default',
      startVUs: 1,
      stages: [
        { duration: '15s', target: MAX_VUS },
        { duration: '1m45s', target: MAX_VUS },
      ],
      gracefulRampDown: '5s',
    },
    // Dedicated identity, separate from the main baseline VUs, firing 45
    // sequential requests to prove the per-uid 40/15min rate limit actually
    // trips at request 41 under real HTTP + real Firestore-emulator
    // concurrency — not just in the unit-style emulator tests from H.6.
    rate_limit_hammer: {
      executor: 'shared-iterations',
      exec: 'rateLimitHammer',
      vus: 1,
      iterations: 1,
      startTime: '5s',
      maxDuration: '30s',
    },
  },
  thresholds: {
    // The meaningful signal for this test is OUR OWN checks, not the raw
    // built-in http_req_failed metric — that metric is expected to show a
    // high "failure" rate throughout by design (401s, 429s, and the
    // "missing Gemini key" 500 are all intentional, correct outcomes here).
    checks: ['rate>0.99'],
  },
};

// --- setup(): mint one real emulator identity per VU, plus two extras -----
export function setup() {
  const runId = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

  function mintUser(label) {
    const email = `k6-loadtest-${label}-${runId}@example.test`;
    const password = `pw-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
    const res = http.post(
      `${AUTH_EMULATOR_URL}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-api-key`,
      JSON.stringify({ email, password, returnSecureToken: true }),
      { headers: { 'Content-Type': 'application/json' }, tags: { check_type: 'setup-mint-user' } }
    );
    if (res.status !== 200) {
      throw new Error(
        `Failed to mint emulator user "${label}" — is the Firebase Auth emulator running on ${AUTH_EMULATOR_URL}? ` +
        `status=${res.status} body=${res.body}`
      );
    }
    return JSON.parse(res.body).idToken;
  }

  const vuTokens = [];
  for (let i = 1; i <= MAX_VUS; i++) {
    vuTokens.push(mintUser(`vu${i}`));
  }
  const rateLimitToken = mintUser('ratelimit-hammer');

  return {
    vuTokens,
    rateLimitToken,
    invalidToken: `not-a-real-token-${runId}`,
  };
}

// --- main baseline scenario: one iteration = one VU's full check sequence -
export default function (data) {
  const token = data.vuTokens[(__VU - 1) % data.vuTokens.length];

  group('unauthenticated -> 401', function () {
    const res = http.post(`${BASE_URL}/api/interview/question`, INTERVIEW_PAYLOAD, {
      headers: { 'Content-Type': 'application/json', Origin: ALLOWED_ORIGIN },
      tags: { check_type: 'no-auth' },
      responseCallback: http.expectedStatuses(401),
    });
    check(res, { 'no Authorization header -> 401': (r) => r.status === 401 });
  });

  group('invalid token -> 401', function () {
    const res = http.post(`${BASE_URL}/api/interview/question`, INTERVIEW_PAYLOAD, {
      headers: {
        'Content-Type': 'application/json',
        Origin: ALLOWED_ORIGIN,
        Authorization: `Bearer ${data.invalidToken}`,
      },
      tags: { check_type: 'invalid-token' },
      responseCallback: http.expectedStatuses(401),
    });
    check(res, { 'garbage token -> 401': (r) => r.status === 401 });
  });

  group('disallowed CORS origin -> rejected', function () {
    const res = http.post(`${BASE_URL}/api/interview/question`, INTERVIEW_PAYLOAD, {
      headers: {
        'Content-Type': 'application/json',
        Origin: DISALLOWED_ORIGIN,
        Authorization: `Bearer ${token}`,
      },
      tags: { check_type: 'cors-disallowed' },
      // Rejected by cors() at the Express app level, before auth/rate-limit
      // middleware is ever reached — so this never consumes this uid's
      // rate-limit budget, regardless of the (valid) token sent here.
      responseCallback: http.expectedStatuses(500),
    });
    check(res, {
      'disallowed origin -> no Access-Control-Allow-Origin header': (r) =>
        !r.headers['Access-Control-Allow-Origin'],
    });
  });

  group('valid token + allowed origin -> reaches business logic', function () {
    const res = http.post(`${BASE_URL}/api/interview/question`, INTERVIEW_PAYLOAD, {
      headers: {
        'Content-Type': 'application/json',
        Origin: ALLOWED_ORIGIN,
        Authorization: `Bearer ${token}`,
      },
      tags: { check_type: 'valid-auth' },
      // Either outcome is a correct pass here: 500 = under this uid's
      // rate-limit budget and correctly reached the "no Gemini key" guard;
      // 429 = this uid has exceeded its own 40/15min budget through normal
      // baseline traffic over the run — also correct, expected behavior.
      responseCallback: http.expectedStatuses(500, 429),
    });
    check(res, {
      'valid token -> CORS header echoes the allowed origin': (r) =>
        r.headers['Access-Control-Allow-Origin'] === ALLOWED_ORIGIN,
      'valid token -> 500 (Gemini key missing, expected) or 429 (own budget reached)': (r) =>
        r.status === 500 || r.status === 429,
      'if 500, body correctly reports the missing Gemini key': (r) => {
        if (r.status !== 500) return true; // not applicable to this response
        try {
          return JSON.parse(r.body).error === 'API Key is missing on server';
        } catch (e) {
          return false;
        }
      },
    });
  });

  sleep(1);
}

// --- dedicated scenario: one uid, 45 sequential requests, proving the -----
// --- per-uid rate limiter (40/15min) actually trips at request 41 --------
export function rateLimitHammer(data) {
  const token = data.rateLimitToken;

  for (let i = 1; i <= RATE_LIMIT_HAMMER_REQUESTS; i++) {
    const res = http.post(`${BASE_URL}/api/interview/question`, INTERVIEW_PAYLOAD, {
      headers: {
        'Content-Type': 'application/json',
        Origin: ALLOWED_ORIGIN,
        Authorization: `Bearer ${token}`,
      },
      tags: { check_type: 'rate-limit-hammer' },
      responseCallback: http.expectedStatuses(500, 429),
    });

    if (i <= RATE_LIMIT_BUDGET) {
      check(res, {
        [`request ${i}/${RATE_LIMIT_HAMMER_REQUESTS} (within ${RATE_LIMIT_BUDGET}-request budget) -> 500, not 429`]: (r) =>
          r.status === 500,
      });
    } else {
      check(res, {
        [`request ${i}/${RATE_LIMIT_HAMMER_REQUESTS} (over ${RATE_LIMIT_BUDGET}-request budget) -> 429`]: (r) =>
          r.status === 429,
      });
    }
  }
}
