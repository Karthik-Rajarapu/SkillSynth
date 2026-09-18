# SkillSynth load tests

Implements the H-series load-test plan. Everything here is testing tooling,
kept out of the application code under `src/`, `apiRouter.ts`, and
`netlify/functions/`.

## Stage 1 (current): baseline, local, zero Gemini cost

Target: local `server.ts` + Firebase Auth/Firestore **emulators**,
`POST /api/interview/question`, `GEMINI_API_KEY` intentionally unset, 1–5 VUs
for ~2 minutes.

This validates the full hardened request pipeline (CORS → Firebase auth →
per-uid Firestore rate limiting) end-to-end at **zero Gemini/Razorpay cost** —
see `k6/baseline-interview-question.js` for why an HTTP 500 is the *expected,
passing* result for a valid, in-budget request in this configuration.

### 1. Generate throwaway local credentials

```bash
node load-tests/scripts/generate-local-admin-env.js > load-tests/.env.load-test.local
```

This writes a syntactically-valid but entirely fake Firebase Admin keypair,
plus the emulator host env vars, plus an explicitly **empty**
`GEMINI_API_KEY` (see the script's header comment for why it's written empty
rather than just omitted). Nothing in this file is a real credential; it's
gitignored (`.env*`) and safe to regenerate any time.

### 2. Start the Firebase emulators (terminal 1)

The Firebase CLI refuses to load a rules file from outside its project
directory (`load-tests/`), so copy the real rules in first — this keeps
`load-tests/firestore.rules` as a fresh, always-current copy rather than a
committed duplicate that could drift out of sync (it's gitignored):

```bash
cp firestore.rules load-tests/firestore.rules
npx firebase-tools emulators:start --only auth,firestore \
  --project demo-skillsynth-loadtest \
  --config load-tests/firebase.json
```

Wait for `All emulators ready!`. This loads the **real** rules content, so
rule behavior under test matches production rules exactly.

### 3. Start the app server against the emulators (terminal 2)

```bash
set -a
source load-tests/.env.load-test.local
set +a
npm run dev
```

`set -a` / `source` exports every var from the generated file into the shell
*before* `npm run dev` starts, so they're present in `process.env` from
process start — this matters because some server modules (e.g.
`netlify/functions/_lib/firebaseAdmin.ts`) read `process.env` at import time,
before `server.ts`'s own `dotenv.config()` calls run (import hoisting), so a
`.env.local`-only approach would miss them. Confirm the server starts and
prints `Server running on http://localhost:3000` with no errors.

### 4. Run the k6 test (terminal 3)

```bash
k6 run load-tests/k6/baseline-interview-question.js
```

Optional: point at a different host with `-e BASE_URL=http://localhost:3000`.

### Interpreting results

- Look at the **`checks`** pass rate in k6's summary — this is the real
  signal. It should be at or near 100%.
- The built-in `http_req_failed` metric will show a **high** rate by design:
  most requests in this test intentionally hit 401/429/500. That metric is
  not meaningful here — every request that matters has its own
  `responseCallback`/`check()` pair marking its *actual* expected outcome, so
  `checks` is what to trust.
- Per-request-type breakdowns are available via the `check_type` tag
  (`no-auth`, `invalid-token`, `cors-disallowed`, `valid-auth`,
  `rate-limit-hammer`) if you re-run with `--out` to a metrics backend, or
  just read the named checks in the default text summary (they're named
  descriptively, e.g. `"garbage token -> 401"`).

### Cleanup

Ctrl+C the k6 run if still going, then the dev server, then the emulators.
`load-tests/.env.load-test.local` can be deleted or left in place — it's
gitignored either way and contains no real secret.

## Stage 2+ (not yet implemented)

Per the load-test plan: a small-scale (≤100 VU) staging run against real
Firebase + a budget-capped Gemini key, using a dedicated pool of throwaway
test accounts (never real students/TPOs) and a reserved fake `collegeName`
for any generated student records — then, only if that's clean, a monitored
100 → 500 → 800 → 1,000 VU ramp. `/api/create-order` and
`/api/verify-payment` (Razorpay) are excluded from load testing entirely at
every stage.
