SkillSynth Current State

Last updated: 2026-09-16

Current Phase

Production readiness, scaling investigation, and AI cost optimization.

Repository

GitHub:

Karthik-Rajarapu/SkillSynth

Current Priority
Understand production bottlenecks.
Optimize Gemini API usage.
Reduce unnecessary LLM calls.
Introduce appropriate model selection.
Investigate context caching.
Improve backend reliability.
Test realistic concurrent usage.
Improve observability.
Prepare for production deployment.
Recently Completed
Assessment exit functionality
Assessment reduced to five questions
Zustand migration work
UI redesign work
Career DNA related UI work
JAM-related UI work

Verify the repository before assuming the exact current implementation.

Current AI Optimization Direction

Planned/under investigation:

Gemini context caching
cheaper models for lightweight tasks
deterministic replacement of unnecessary LLM calls
combining evaluation calls where appropriate
reducing repeated prompt/context tokens
measuring token usage and latency
Current Load Testing

k6 is installed locally.

Previously performed frontend/local-host concurrency testing with approximately 500 virtual users.

Important:

This does NOT prove that the production backend supports 500 concurrent users.

Backend/API-specific testing is still required.

Current Infrastructure

Deployment:

Netlify

Frontend:

React + Vite + TypeScript

Backend:

Node + Express

Database/Auth:

Firebase

AI:

Gemini through @google/genai

Important Constraints
Do not make blind architectural changes.
Preserve working functionality.
Do not migrate frameworks without analysis.
Do not introduce unnecessary dependencies.
Do not use LLMs for deterministic work.
Production readiness matters more than demo performance.
Cost optimization must preserve acceptable accuracy.
Current Unknowns

These need repository inspection and measurement rather than assumptions:

Exact Gemini call count per user flow
Token usage per flow
Current Gemini latency
Current API bottlenecks
Firebase bottlenecks
Netlify function limits relevant to the deployment
Actual concurrent-user capacity
Effectiveness of context caching
Which evaluations can safely be consolidated
Which model should handle each AI task
Next Major Work

Audit the complete AI request pipeline.

Map:

Frontend request → API endpoint → server logic → Gemini call(s) → Firebase operations → response

Then measure:

number of LLM calls
input tokens
output tokens
latency
failure rate
model used
duplicated context

Only after this audit should major optimization changes be implemented.