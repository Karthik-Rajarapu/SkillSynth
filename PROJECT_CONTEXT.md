SkillSynth — Project Context
1. Project Overview

SkillSynth is an AI-powered career development and assessment platform designed to help students understand their technical strengths, identify skill gaps, and receive personalized career-oriented guidance.

The platform is intended to operate as a real production application, not merely as a prototype or demo.

Primary users are students who interact with assessments, career-related flows, and AI-powered features.

2. Current Engineering Goal

The current priority is to make SkillSynth production-ready.

Key goals:

Reliable architecture
Production-grade API behavior
Efficient Gemini usage
Significant reduction in LLM/API costs
Good performance under concurrent usage
Robust error handling
Observability and logging
Maintainable codebase
CI/CD readiness
Scalable backend architecture

Do not optimize only for the homepage or UI. The assessment and AI/API flows are the most important production concerns.

3. Current Technology Stack
Frontend
React
TypeScript
Vite
Zustand
React-based UI architecture
Backend / API
Node.js
Express
TypeScript
server.ts
Serverless
Netlify Functions
Netlify deployment configuration
Database / Authentication
Firebase Authentication
Firebase database services
AI
Google Gemini
@google/genai

Current AI architecture is being optimized to reduce unnecessary LLM calls and API costs.

4. Deployment

Current deployment platform:

Netlify

Important configuration includes:

netlify.toml
Vite production build
Netlify functions
API redirects

Future deployment/infrastructure decisions may involve other platforms, but do not migrate infrastructure without explicit analysis and approval.

5. Product Engineering Philosophy

SkillSynth should be treated as a real production system.

Prioritize:

Correctness
Reliability
Security
Performance
Cost efficiency
Maintainability
Developer experience

Do not sacrifice correctness merely to reduce token usage or implementation time.

6. AI Cost Optimization Direction

The current optimization strategy includes:

Context caching where appropriate
Using cheaper Gemini models for lightweight tasks
Avoiding LLM calls for deterministic metrics
Combining related evaluations where appropriate
Reducing redundant context sent to models
Avoiding separate LLM calls for every simple metric
Measuring actual API/token usage before and after optimization

Examples of tasks that may be better handled through deterministic code include:

filler-word counts
terminology counts
simple frequency calculations
deterministic scoring
basic text statistics

LLMs should be used where semantic reasoning is actually required.

7. Important Principle

Do not assume that adding more LLM calls improves the product.

Every AI call should have a clear reason to exist.

For every proposed AI call, consider:

What information does it produce?
Can deterministic code produce it?
Can an existing call produce it?
Can multiple evaluations be combined?
Can cached context be reused?
Is the selected model appropriate for the task?
What is the expected cost?
What is the latency impact?

8. Repository

GitHub repository:

Karthik-Rajarapu/SkillSynth

The repository is the source of truth for the current implementation.

Always inspect the current repository before making assumptions about implementation details.