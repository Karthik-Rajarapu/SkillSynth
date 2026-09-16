SkillSynth Architecture
High-Level Architecture

SkillSynth currently follows a React + Node/Express + Firebase + Gemini architecture with Netlify deployment and serverless functions.

High-level flow:

User ↓ React Frontend ↓ API / Server Layer ↓ Business Logic ↓ Firebase / Gemini / External Services ↓ Response ↓ Frontend State / UI

Frontend

The frontend is built using:

React
TypeScript
Vite
Zustand

Application state is progressively being migrated toward Zustand stores.

Important state categories include:

authentication
theme
application/session state
feature-specific state

Avoid introducing additional global state mechanisms unless necessary.

Backend

The application contains a Node/Express backend centered around:

server.ts

The backend is responsible for server-side operations and API behavior.

Server-side secrets must never be exposed to the frontend.

Netlify Functions

Netlify Functions are used for serverless API functionality.

Important areas include AI-related functions and report-related processing.

Relevant files may include:

netlify/functions/api.ts
netlify/functions/gemini.ts
report generation/enqueue functions

Always inspect the current repository because implementation details may change.

Firebase

Firebase is used for application authentication and database-related functionality.

Authentication flow:

Frontend ↓ Firebase Authentication ↓ Authenticated application state

Database access should respect appropriate security rules and authorization boundaries.

Gemini

Gemini is used for AI-powered functionality.

The current optimization direction is:

User request ↓ Validate input ↓ Determine whether AI is actually required ↓ If deterministic → normal code ↓ If AI required → select appropriate Gemini model ↓ Reuse/cache context where possible ↓ Make minimal necessary LLM calls ↓ Validate structured output ↓ Return application-level result

AI Evaluation Architecture

Some product flows evaluate student responses.

Not every metric should require an LLM.

Potential evaluation categories:

Deterministic

Examples:

word count
filler-word count
terminology frequency
basic statistical measurements
simple scoring rules

These should generally be calculated through normal code.

Semantic

Examples:

quality of explanation
relevance
conceptual understanding
nuanced reasoning
qualitative feedback

These may require an LLM.

Cost Optimization

The objective is not merely reducing token usage.

Optimize:

Cost + Latency + Reliability + Accuracy

A cheaper implementation that produces materially worse results is not automatically an improvement.

Production Scaling

The target is production usage with potentially hundreds of concurrent students.

Performance investigations should distinguish between:

frontend performance
API throughput
database throughput
Gemini latency
Gemini rate limits
serverless execution constraints
cold starts
network latency

Do not assume the frontend load test represents backend capacity.

Future Architecture

Potential future changes may include:

Next.js migration
alternative backend technologies
improved CI/CD
caching
queues/background jobs
additional observability

These are possibilities, not current requirements.

Do not implement them without analysis.