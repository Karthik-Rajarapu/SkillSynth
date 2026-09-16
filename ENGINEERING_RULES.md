SkillSynth Engineering Rules

These rules apply to all development work performed on SkillSynth.

1. Inspect Before Modifying

Never make a significant code change based solely on assumptions.

Before modifying code:

Locate the relevant files.
Understand the current implementation.
Trace the relevant data flow.
Identify dependencies.
Identify existing behavior that must be preserved.

If the architecture is unclear, investigate first.

2. No Blind Changes

Do not:

Rewrite working systems without justification
Introduce unnecessary abstractions
Replace libraries without a reason
Change infrastructure casually
Modify unrelated files
Delete existing logic simply because a different approach looks cleaner

Every significant change should have a technical reason.

3. Preserve Existing Behavior

Unless explicitly requested, existing product behavior should remain intact.

Before changing an API, component, store, or AI flow:

understand its consumers
understand its inputs
understand its outputs
identify side effects
identify error behavior
4. Production-First Thinking

Code should be evaluated for:

correctness
reliability
security
scalability
latency
cost
observability
maintainability

Do not stop at "it works locally."

5. File Size

Prefer small, focused files.

Target:

~100 lines per file where practical.

This is a guideline, not an absolute rule.

Do not split code artificially just to satisfy the number.

6. TypeScript

Prefer strong typing.

Avoid:

unnecessary any
unsafe casts
duplicated types
silent error suppression

If an unsafe type is genuinely required, explain why.

7. Dependencies

Do not introduce a dependency unless it provides meaningful value.

Before adding one:

check whether existing dependencies already solve the problem
consider bundle size
consider maintenance
consider security
consider production compatibility
8. AI Usage

Do not use an LLM for deterministic computation.

Before creating an LLM call, ask:

"Does this task actually require semantic reasoning?"

If not, use normal application code.

Avoid multiple LLM calls when one structured call can safely provide the required outputs.

9. Model Selection

Use the cheapest model that can reliably perform the task.

Model selection should consider:

reasoning complexity
accuracy requirements
latency
token usage
output size
failure rate

Do not use a more expensive model simply because it is available.

10. API Design

API endpoints should have:

input validation
clear response contracts
appropriate error handling
useful logging
controlled retries
timeout considerations
authentication/authorization where required

Never expose secrets to the client.

11. Error Handling

Do not silently swallow errors.

Errors should:

be handled at the appropriate boundary
provide useful debugging information
avoid exposing sensitive information to users
be logged when appropriate
12. Testing

Before claiming a change is complete:

Run the relevant type checks.
Run relevant tests.
Build the application when appropriate.
Verify the changed flow.
Check for regressions.

Never claim a test passed unless it was actually executed.

13. Git Safety

Use feature branches for significant changes.

Before making risky changes:

inspect git status
inspect current branch
understand uncommitted changes

Do not overwrite or discard user changes.

Do not force-push unless explicitly requested.

14. Explain Important Decisions

For significant architectural changes, explain:

current problem
proposed solution
alternatives considered
why the solution is appropriate
risks
testing strategy
15. Do Not Overengineer

Prefer the simplest architecture that satisfies the actual requirement.

Do not introduce:

unnecessary microservices
unnecessary queues
unnecessary abstractions
unnecessary frameworks
unnecessary databases

Complexity must earn its place.

16. When Uncertain

If an architectural decision depends on information that has not been inspected, investigate the repository first.

Do not guess.