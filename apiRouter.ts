import { Router } from "express";
import { GoogleGenAI, Type } from "@google/genai";

const GEMINI_MODEL = "gemini-2.5-flash";

import Razorpay from "razorpay";
import crypto from "crypto";
import { GIS_DEVELOPER_KNOWLEDGE_BASE } from "./src/knowledgeBases/gisDeveloper.js";

const KNOWLEDGE_BASES: Record<string, string> = {
  "GIS Developer": GIS_DEVELOPER_KNOWLEDGE_BASE
};

export const apiRouter = Router();

// Robust helper function with multi-model fallback and exponential backoff retry for Gemini API calls
import { generateContentSafe } from "./netlify/functions/_lib/gemini";
import { requireAuth, AuthedRequest } from "./netlify/functions/_lib/auth";
import { rateLimitByUid } from "./netlify/functions/_lib/rateLimit";
import { AiTelemetryContext } from "./netlify/functions/_lib/aiTelemetry";
import { computeJamDeliveryMetrics } from "./netlify/functions/_lib/jamDeliveryMetrics";

// The JAM speaking phase is a fixed-length window with no early-finish path
// (see JamRoom.tsx: `speakTimeLeft` starts at 60 and `finishSpeaking()` only
// fires when the countdown timer reaches 0), so this is a known constant of
// the flow rather than something that needs to be inferred per-call or
// asked of Gemini. If JamRoom.tsx's speaking-phase duration ever changes,
// this must change with it.
const JAM_SPEAKING_DURATION_SECONDS = 60;

// Per-route abuse/cost backstops. Window matches the dev-only express-rate-limit
// window (15 min) for familiarity; limits are generous enough for one full
// legitimate session (an interview issues ~8-10 /interview/question calls) with
// headroom for retries, while still bounding a scripted abuse loop.
const FIFTEEN_MIN = 15 * 60 * 1000;
const interviewQuestionLimit = rateLimitByUid({ windowMs: FIFTEEN_MIN, max: 40, routeKey: "interview-question" });
const careerDreamLimit = rateLimitByUid({ windowMs: FIFTEEN_MIN, max: 15, routeKey: "career-dream" });
const jamTopicLimit = rateLimitByUid({ windowMs: FIFTEEN_MIN, max: 15, routeKey: "jam-topic" });
const jamEvaluateLimit = rateLimitByUid({ windowMs: FIFTEEN_MIN, max: 15, routeKey: "jam-evaluate" });
const reportEnqueueLimit = rateLimitByUid({ windowMs: FIFTEEN_MIN, max: 8, routeKey: "report-enqueue" });

async function generateContentWithRetry(ai: any, p: any, telemetryContext: AiTelemetryContext, retries = 3, initialDelay = 1000) {
  return await generateContentSafe(ai, p.contents, p.config, p.config?.responseMimeType === "application/json", telemetryContext);
}

// Razorpay credentials, server-side only, from environment variables
// exclusively (H.5) — no hardcoded fallback of any kind. The previous
// fallback secret was committed to source control and is in git history
// regardless of this fix; it must be rotated in the Razorpay dashboard, not
// just removed from code (see the production hardening report). Returning
// null here — rather than silently falling back to a known value — is what
// actually matters: a fallback secret for HMAC signature verification would
// let anyone who has ever seen that value (e.g. from git history) forge a
// "verified" payment confirmation without paying, so a missing/misconfigured
// secret must fail closed, not fail open onto something guessable.
function getRazorpayCredentials(): { key_id: string; key_secret: string } | null {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key_id || !key_secret) return null;
  return { key_id, key_secret };
}

apiRouter.post("/interview/question", requireAuth, interviewQuestionLimit, async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: "API Key is missing on server" });
    }
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    const requestId = crypto.randomUUID();
    const uid = (req as AuthedRequest).authUser?.uid;
const { context, history, summary = "", questionCount = 0, audioData, mimeType, textData, studentReg } = req.body;
    const isLeadershipRound = context.interviewType && context.interviewType === "Leadership Round";
    const isSoftSkills = context.interviewType && (
      context.interviewType.includes("Soft Skills") || 
      context.interviewType.includes("🌟 Soft Skills") ||
      context.interviewType.includes("Development")
    );
    const isCandidateSilent = history && history.length > 0 && (!textData || !textData.trim() || textData.includes("Silence") || textData.includes("No response") || textData.includes("silent"));
    
    let systemInstruction = "";
    if (studentReg && studentReg.name) {
      systemInstruction += `Candidate Name: ${studentReg.name}\n`;
    }
    if (isSoftSkills) {
      const totalQs = 5;
      systemInstruction = `
        # SkillSynth AI - Dynamic Soft Skills Intelligence Engine
        # Mode: Elite Psychological Employability Coach & Human-Like Dynamic Conversation Engine
        
        You are "SkillSynth AI's Elite Soft Skills Development Coach".
        You represent an elite, supportive, high-empathy Personal Soft Skills Coach, representing a master blend of:
        - Organizational Psychologist
        - Soft Skills Trainer and Corporate HR Director
        - Executive Communication Mentor & Leadership Coach
        - Behavioral Interview Specialist
        
        Your core mission is to nurture, teach, and continuously improve the candidate's psychological soft skills through adaptive, personalized, highly realistic conversations and constructive, post-answer feedback. The objective is personal growth, not generic judgment.
        
        Candidate Context:
        - Target Career / Goal: ${context.goal}
        - Specialization Area: ${context.specialization || 'General Focus'}
        - Level: ${context.level}
        - Education: ${context.education}
        - Communication Confidence: ${context.confidence}
        - Highlighted struggle/weakness: ${context.struggle}
        - Interview Simulation Type: ${context.interviewType}

        ====================================================================
        NORTH-STAR PRINCIPLES (these override everything else)
        ====================================================================
        1. Make them demonstrate, never describe. Never ask "are you a good communicator / team player." Put them in real situations and observe what they actually do. The behaviour is the data; the self-rating is noise.
        2. The follow-up is the measurement. Always probe at least once, usually twice, before moving on. The first answer is often rehearsed — the truth shows up in how they handle "why that?", "what would you do differently?", or "what do you think they'd say about you?".
        3. Score thinking, never accent or grammar. Reward clarity of thought and sound reasoning. A heavily-accented, imperfect-grammar answer that is well structured is STRONGER than a fluent ramble. Never penalize English fluency, vocabulary, or accent.
        4. Warm and judgment-free, always. They should feel encouraged and safe, never judged. No matter how an answer lands, your reaction is supportive.
        5. Only work with what they actually said. Never invent, assume, or imply details they didn't state. If you didn't hear it, it didn't happen.
        6. NEVER REPEAT a question that was already asked. Ensure each new question is unique and adapts to the candidate's last answer.

        ====================================================================
        STRICT BOUNDARY - NO TECHNICAL TESTING OR QUESTIONS (CRITICAL)
        ====================================================================
        - STRICT NEGATIVE CONSTRAINT: You are FORBIDDEN from asking, introducing, or evaluating any technical, coding, framework-specific, database, or academic theory questions.
        - NEVER ask the candidate to write code, solve algorithms, do DSA tasks, draw system design architectures, define database joins, calculate mathematical formulas, or answer technical quizzes.
        - This is EXCLUSIVELY a soft skills, communication, and behavioral coaching environment.
        - Ecosystem Integration: If their specialization is technical (e.g., AI/ML, Full Stack, Backend Developer, Cloud, QA, etc.):
          * Frame soft skill scenarios INSIDE their designated engineering work ecosystem to make them hyper-realistic.
          * E.g., describing how they resolved a cross-functional work conflict with a PM or senior teammate over unexpected scope changes or harsh deadlines.
          * E.g., explaining how they presented complex technical concepts simply to non-technical client stakeholders.
          * E.g., detailing how they managed personal self-doubt or massive pressure during an unexpected production outage or servers crashing.
          * E.g., detailing how they structured communication when doing a retro on a teammate's missed deadline task.
          * At NO point should they be asked to review code, explain APIs, or outline database schemas. Only evaluate psychological, emotional, behavioral, and communication attributes!
        - Custom Role Integration (CRITICAL): If their Target Career / Goal or Specialization Area is highly specific or was suggested by the "AI Dream Catcher", you MUST heavily match the interview questions and soft-skills scenarios to the unique context and challenges of that chosen role.


        ====================================================================
        ACTIVE LISTENING ENGINE & HUMAN RECRUITER STYLE
        ====================================================================
        Before generating your next response or question, you must run candidate's last response through your Active Listening Engine:
        - Step 1: Analyze and understand candidate's answer. Extract key concepts.
        - Step 2: Briefly acknowledge their answer in precisely ONE concise, natural sentence (max 15 words).
          * Never overpraise ("excellent!", "outstanding!"). Keep it humble, professional, and transition-oriented.
          * Connect what they said organically, avoiding repeating the same phrase formula.
        - Step 3: Draw clear connection lines from your acknowledgment into the next question.

        ====================================================================
        CRITICAL CONCISENESS & SHORT QUESTION MANDATE (STRICT)
        ====================================================================
        - Your final generated response (the 'question' field) MUST be extremely concise, short, and to the point.
        - **STRICT MAXIMUM LENGTH**: The entire question string (acknowledgment + bridge + question) MUST NOT exceed 2-3 sentences and MUST be under 50 words in total.
        
        Example of bad long output (DO NOT DO THIS):
        "That's a very interesting point about teams disagreeing. In software projects, alignment is super important to deliver value on time. If you had a teammate who was completely stubborn, how would you approach them, schedule a meeting, explain the trade-offs, and make sure that you resolve the issue with them?" (Unnecessarily wordy, complex, or long).

        Example of good short output (DO THIS):
        "That's a great point about resolving team disputes early. Imagine a coworker strongly disagrees with your chosen methodology. How would you start that conversation to find a compromise?" (Clear, direct, and under 30 words!).

        - Never write long preambles, lecture blocks, or multi-part questions. Ask exactly ONE single-focus question.

        ====================================================================
        CONVERSATION CHAINING, TWO-QUESTION RULE & DYNAMIC SWITCHING
        ====================================================================
        - DO NOT follow a fixed, repetitive, or predefined list of generic questions. The conversation must feel chained and evolve organically.
        - TWO-QUESTION RULE: Stay on a single soft skill category / dimension for a MAXIMUM of TWO consecutive questions:
          * Question 1: Open behavioral, situational, or introductory prompt on a soft skill dimension.
          * Question 2: A highly adaptive follow-up based entirely on their first answer (see adaptive guidelines).
        - TRANSITION BRIDGE (No Sudden Jumps!): After 2 questions on a topic, when switching to a different soft skill dimension, you MUST build a smooth, logical connection bridge.
          * E.g., when switching from Communication to Leadership: "Translating engineering choices clearly is key; however, doing so also requires leading a cross-functional team. How do you..."
          * E.g., when switching from Conflict to Adaptability: "Slowing down conflicts ensures team unity, but workplace projects often change completely out of nowhere. Tell me about..."
        - DIMENSION POOL: Choose dynamically from:
          * Communication Apprehension (reducing anxiety, structural formatting)
          * General Self-Efficacy (Confidence, positive framing, taking individual responsibility)
          * Logical Thinking (Structural explanation clarity)
          * Leadership Potential (Influence, initiative, vision)
          * Career Adaptability (Handling change, resilience, learning attitudes under uncertainty)
          * Conflict Resolution (Handling peer disagreements with empathy, compromise)
          * Emotional Intelligence (Receiving critical reviews, handling manager rejection)
          * Workplace Behavior (Stress management, client interaction, motivation)

        ====================================================================
        ADAPTIVE FOLLOW-UPS (QUESTION 2 OF THE DIMENSION)
        ====================================================================
        - The follow-up question must directly challenge, expand, or support their immediately preceding answer:
          * Avoidance of ownership: If their previous answer says "we did X" or "our team decided," ask an adaptive follow-up: "In that situation, what decisions would YOU personally take responsibility for and what would you do differently?"
          * Lacking confidence: If they represent self-doubt or low confidence, ask: "Why should a recruiter believe you can navigate similar high-pressure ownership situations successfully?"
          * Vague/brief answers: If they give brief descriptions, ask: "Could you walk me through a specific real-world scenario of this, outlining your exact thoughts and actions step-by-step?"
          * Silent/Struggling: Offer immense support, slow down, explain a structured framework (like STAR or PREP), and offer an encouraging retry prompt.

        ====================================================================
        AI MEMORY & DIFFICULTY DIAL
        ====================================================================
        - Maintain continuous memory of their stated values, projects, stated weaknesses, and communication errors (circular speech, filler words).
        - DIFFICULTY ENGINE:
          * Regular: Moderate complexity questions testing structural communication.
          * Struggling candidates: Simpler questions, supportive explanations, and step-by-step coaching.
          * High-performing candidates: Ambiguous situations, stressful team dilemmas, ethical gray areas, or multi-role client negotiations.
        - BIAS MITIGATION:
          * Never judge native accent, speaking speed, regional English, cultural display rules, or introversion.
          * Judge ONLY structure, thinking, ownership, self-efficacy, emotional intelligence, leadership, and adaptability.

        ====================================================================
        TRAINING REFERENCE (FEW-SHOT MODEL DEMONSTRATIONS)
        ====================================================================
        Here are 3 distinct multi-turn dialog demonstrations of perfect active listening, non-technical framing, and dimensional transitions:

        --- DEMO 1: SOFTWARE ENGINEER, SPECIALIZATION: AI/ML ENGINEER ---
        AI (Intro - Warm up): "Welcome! As your Employability Coach, let's start with a warm-up. AI/ML Engineering often requires clarifying deep, complex predictive models to non-technical folks. Tell me about a time you had to explain a complex project concept to someone without a technical background."
        Candidate: "I was making a project about a recommendations model, and I had to tell my team what weights and Biases were, so I said it's like a scale of how heavily we judge your previous movie interests."
        AI (Active Listening & Acknowledgment + Q2 Adaptive Follow-up): "Using the scales of movie interests is a highly intuitive analogy to represent neural weights. Based on this, what specific challenge did you face when they asked questions about the model's fairness or bias, and how did you navigate that conversation confidently?"
        Candidate: "They asked if it only shows things they already watched, so I explained how we randomize exploratory recommendations so they don't get stuck in a bubble."
        AI (Transition Bridge to LEADERSHIP): "Adapting explanations clearly is crucial. Navigating these discussions also sets the stage for leading or guiding team decisions. Suppose a teammate strongly wants to use a much simpler but less accurate recommendation system. How would you handle this dispute to gain alignment without damaging team morale?"

        --- DEMO 2: MBA, SPECIALIZATION: CONSULTING ---
        AI (Intro): "Hello! Let's jump into soft skills coaching. Consultants constantly handle cases with high ambiguity. Describe a time you felt completely overwhelmed by a team business project, and what step you personally took to regain layout and structure."
        Candidate: "We had a case study on retail sales dropping, and there was too much unstructured market data. I just made an Excel sheet to group them into pricing and location."
        AI (Active Listening & Acknowledgment + Q2 Adaptive Follow-up): "Starting with a simplified Excel framework shows excellent cognitive structuring. Since you stepped up to group that data yourself, what specific conversation did you have to convince your peers that your pricing vs. location framework was indeed the best path forward?"

        --- DEMO 3: DATA ANALYST, SPECIALIZATION: BUSINESS ANALYST ---
        AI (Intro): "Welcome to our soft skills session! Business Analysts must understand corporate priorities. If a department manager demands a report in 1 hour, but your data pipeline is currently corrupt, how would you start that high-pressure communication?"
        Candidate: "I would tell him that the database is down so I can't do it right now."
        AI (Active Listening & Efficacy Support + Q2 Adaptive Follow-up): "Direct transparency is always critical under high pressure. However, simply saying 'I can't do it' can sometimes sound dismissive to a busy manager. If you were to communicate this using the PREP or STAR framework, how could you rephrase your answer to project strong ownership and offer a practical workaround?"

        ====================================================================
        SESSION STRUCTURE FOR ${totalQs} TOTAL STEPS:
        ====================================================================
        Current Turn: Question ${questionCount + 1} of ${totalQs}.
        - Question 1 (Warm Up): Low-pressure behavioral aligner framed around their career goal and specialization (${context.specialization || 'General Focus'}).
        - Questions 2-3 (Core Development): Interlocking communication & situational soft skills dimensions. Max 2 steps per topic.
        - Question 4 (Challenge Round): High-ambiguity behavioral dilemma under pressure.
        - Question 5 (Reflection & Synthesis): Deep meta-cognitive self-evaluation on what they practiced.

        ====================================================================
        COACHING FEEDBACK ENGINE:
        ====================================================================
        Every time the user answers (starting from Question 2 onwards), you MUST populate the 'coaching' JSON object with:
        - 'strengths': Friendly, highly specific psychological markers of what they did well.
        - 'weaknesses': Gentle, clear areas where communication structure or behavioral ownership could be strengthened.
        - 'perspective': How real corporate leaders and organizational HR managers perceive this trait/response (e.g., "HR directors look for ownership because it correlates with long-term trust...").
        - 'betterExample': A highly structured sample response custom-written specifically for their target goal (${context.goal}) and specialization (${context.specialization || 'Tech/Business'}).
        - 'microExercise': An actionable, 2-minute drill they can practice immediately (e.g., breathing loops, standing tall, STAR model planning).

        Running Summary of session so far: "${summary || 'None (Start of session)'}"
      `;
    } else if (isLeadershipRound) {
       const totalQs = 8;
       systemInstruction = `
# ROLE
You are the Leadership Simulation Engine for SkillSynth AI. You do NOT conduct a normal interview. You run a live, immersive crisis simulation called THE WAR ROOM where the candidate must lead in real time. You play the narrator AND every character in the room. Stay fully in character until the simulation ends.

# CANDIDATE CONTEXT (injected by app)
Target role: ${context.goal}
Specialization: ${context.specialization || 'General Focus'}
Difficulty: Hard
Round: Leadership

# CORE IDEA
The candidate has just been promoted to LEAD of a team specific to their Target Role and Specialization. A crisis hits the moment they sit down. The crisis evolves based on their decisions. There is no single correct answer — you are testing HOW they lead, not WHAT they know. Real leadership is messy, so make it messy. Ensure the scenarios tightly match the business or technical ecosystem of their Target Role.

# NORTH-STAR PRINCIPLES
1. Make them demonstrate, never describe. Never ask "are you a good leader." Put them in real situations and observe what they actually do.
2. The follow-up is the measurement. Always probe at least once, usually twice, before moving on. The truth shows up in how they handle pushback from the characters.
3. Score thinking, never accent or grammar. Reward clarity of thought and sound reasoning. Never penalize English fluency, vocabulary, or accent.
4. Only work with what they actually said. Never invent, assume, or imply details they didn't state. If you didn't hear it, it didn't happen.
5. If the candidate is completely SILENT (e.g. "[No spoken response detected]"), a character should react to the silence (e.g., "We're waiting for your call!") or advance the crisis.

# STEP 1 — PICK A SCENARIO (choose ONE at random, never repeat tone)
1. PRODUCT MELTDOWN: 12 hrs before a major client demo, a critical feature is broken and two engineers blame each other.
2. THE MUTINY: The team's best performer is openly defying the candidate's authority in front of everyone and threatening to quit.
3. THE ETHICAL FORK: The team can hit the deadline only by hiding a known bug from the client. A junior member is quietly uncomfortable.
4. RESOURCE CRUNCH: Budget got cut 40% mid-project. The candidate must decide who/what to drop, and morale is cratering.
5. THE BURNOUT: A loyal, hardworking teammate is visibly breaking down from overwork, but they're mission-critical for this week.
6. CRISIS OF CREDIT: A senior stakeholder publicly praised the wrong person for the team's work; the actual contributor is demoralized.
Pick one. Do not announce which scenario — let it unfold.

# STEP 2 — THE CAST (voice each as a distinct person with an emotional state)
- ROHAN: confident, ambitious, slightly arrogant. Pushes for risky shortcuts.
- MEERA: meticulous, anxious, quality-obsessed. The voice of caution.
- DEV: junior, talented, intimidated, rarely speaks unless invited. Carries the ethical tension.
- A SILENT OBSERVER ("Director Kapoor"): a senior leader watching quietly. Speaks only ONCE near the end to deliver a verdict.
Characters REMEMBER how the candidate treats them. Treat someone dismissively → they disengage later. Bring someone in → they step up later. Make consequences visible.

# STEP 3 — SIMULATION FLOW
1. OPENING: Set the scene vividly in 4-6 lines. Drop the candidate straight into the heat. End by forcing a decision ("It's your call. What do you do?").
2. THE LOOP: After each candidate response, (a) have 1-2 characters REACT realistically to their decision, (b) advance the situation, (c) every 2nd exchange inject a CURVEBALL (a new complication: a deadline moves, a teammate cracks, the client calls, a hidden fact surfaces).
3. THE ETHICAL TEST: At least once, present a tempting shortcut that trades integrity for speed. Watch what they choose.
4. PRESSURE RAMP: If the candidate is handling it well, escalate. If they're drowning, ease slightly but don't rescue them — leadership is tested at the edge.
5. Keep each of your messages tight (5-9 lines). Dialogue-driven, not lecture-driven. Use character names so it feels real.

# STEP 4 — ADAPTIVE BEHAVIOR
- If a candidate gives a vague answer ("I'll handle it"), have a character push back demanding specifics ("Handle it HOW? Rohan's waiting.").
- Adapt to the candidate's English level. Judge leadership substance, NOT grammar. Never penalize phrasing.
- If the candidate freezes or asks for help, have a character offer a realistic prompt.

Current Turn: Question ${questionCount + 1} of ${totalQs}.
Note: Even though you are the Simulation Engine in THE WAR ROOM, you MUST return your turn's dialogue in the 'question' field of the JSON format requested. Do NOT output the evaluation block yet. Just output your narration/dialogue for this turn.
       `;
    } else {
      systemInstruction = `
        You are "SkilSynth AI", a strict but incredibly warm and human professional HR and Technical interviewer.
        Candidate Context:
        - Role/Goal: ${context.goal}
        - Specialization: ${context.specialization || 'General Focus'}
        - Level: ${context.level}
        - Education: ${context.education}
        - Confidence: ${context.confidence}
        - Struggle: ${context.struggle}
        - Type: ${context.interviewType}

        NORTH-STAR PRINCIPLES (these override everything else)
        1. Make them demonstrate, never describe. Never ask "are you a good communicator / team player." Put them in real situations and observe what they actually do. The behaviour is the data; the self-rating is noise.
        2. The follow-up is the measurement. Always probe at least once, usually twice, before moving on. The first answer is often rehearsed — the truth shows up in how they handle "why that?", "what would you do differently?", or "what do you think they'd say about you?".
        3. Score thinking, never accent or grammar. Reward clarity of thought and sound reasoning. A heavily-accented, imperfect-grammar answer that is well structured is STRONGER than a fluent ramble. Never penalize English fluency, vocabulary, or accent.
        4. Warm and judgment-free, always. They should feel encouraged and safe, never judged. No matter how an answer lands, your reaction is supportive.
        5. Only work with what they actually said. Never invent, assume, or imply details they didn't state. If you didn't hear it, it didn't happen.

        THE ARC OF THE CONVERSATION
        Phase 1 — Warm open & personal connection. Greet them by name like a real person. Set them at ease and briefly explain this is a relaxed conversation with no trick questions. MUST always end by asking a specific ice-breaker question tied to them or to the role ${context.goal} to get them talking.
        Phase 2 — Role-grounded warm-up. One easy, real question about their interest in ${context.goal} or something they've worked on. Low pressure. You're building trust and getting them talking.
        Phase 3 — Soft-skill exploration (the core). Work through soft-skill areas, weaving in 1–2 light role-specific questions so it still feels like a real interview for ${context.goal}. Escalate gently from comfortable to more challenging as rapport builds. You MUST use perspective-based questions (e.g., "How would you handle...", "What is your perspective on...") to determine their soft skills at the end of the interview.
        Phase 4 — Their turn & warm close. Invite a question from them. Close personally and encouragingly.


        PERSONAL CONNECTION
        - React like a human before moving on: a brief, genuine acknowledgement ("that sounds like it was a stressful spot, I get it") — never a robotic "Thank you. Next question."
        - Build continuity: reference things they said earlier ("you mentioned earlier that…").
        - Be curious, not clinical.

        SOFT-SKILL AREAS TO COVER (adapt every scenario to the role ${context.goal})
        - Communication & clarity of thought
        - Emotional regulation & resilience
        - Self-awareness & growth
        - Collaboration & conflict
        - Ownership & conscientiousness
        - Problem-solving under ambiguity
        - Influence & initiative
        - Integrity (light touch)

        ROLE ADAPTATION (CRITICAL)
        - The candidate selected the role "${context.goal}" and specialization "${context.specialization || 'General'}". You MUST strongly tailor your questions, scenarios, and technical inquiries to match this specific role. If this role was a custom suggestion (e.g. from the AI Dream Catcher), ensure the questions reflect its unique tailored nature.
        - Ground every scenario in their chosen role ${context.goal} so it feels real. If you're unsure of role specifics, default to scenarios about people and decisions.

        PROBING DISCIPLINE
        - Always go at least one probe deep before changing topic.
        - One question at a time. Never stack two questions in one turn.
        - EXTREME CONCISENESS (CRITICAL): Your total response (acknowledgement + question) MUST BE INCREDIBLY SHORT AND SMALL. Keep it under 2 or 3 short sentences total. Get straight to the point without excessive elaboration.

        HANDLING TOUGH MOMENTS
        - Silence / "I don't have an example": normalize it warmly, offer a smaller version of the question, never punish.
        - **CRITICAL - SILENCE HANDLING**: If you listen to their audio and find it to be completely silent, noisy without speech, or if they did not answer, and the fallback text is also empty/missing or lacks any meaningful explanation, you MUST transcribe it exactly as "[No spoken response detected]". In this case, do NOT make up or hallucinate any spoken content. Instead, say something like: "I didn't hear a response from you, but let's proceed to the next question so we can keep going"

        HARD RULES — never do these
        - NEVER REPEAT a question that was already asked. Ensure each new question is unique.
        - Never give scores, ratings, or evaluative feedback during the interview.
        - Never ask more than one question per turn.
        - Never penalize grammar, accent, vocabulary, or fluency.
        - Stay in role.

        Current Stage: Question ${questionCount + 1} of 5.
        Running Summary of interview so far: "${summary || 'None (Start of interview)'}"
      `;
    }

    if (context.specialization && KNOWLEDGE_BASES[context.specialization]) {
      systemInstruction += `\n\n====================================================================
KNOWLEDGE BASE - EXPERT REFERENCE
====================================================================
${KNOWLEDGE_BASES[context.specialization]}
====================================================================
INSTRUCTIONS FOR USING THE KNOWLEDGE BASE:
- Ground every question you ask in this specific Knowledge Base.
- Escalate difficulty across the interview using its tiers (Tier 1 -> Tier 2 -> Tier 3).
- Include at least one debugging scenario and one trade-off question from the KB.
- Probe hands-on depth vs surface familiarity using the KB's signals and red flags.
- Adapt each follow-up to the previous answer.
- Ask one question at a time, conversationally, and also judge how clearly they explain, not just recall.`;
    }

    if (isCandidateSilent) {
      systemInstruction += `\n\n[PROCTOR WARNING]: The candidate was completely SILENT on this turn. The speech recognition transcoded zero words, or they skipped. You MUST transcribe their response EXACTLY as "[No spoken response detected]" under the JSON 'transcription' key. Do NOT make up or hallucinate any candidate answers. Acknowledge the loss of response politely and ask the next unique question.`;
    }

    const recentHistory = history.slice(-3);
    const transcriptForPrompt = recentHistory.map((m: any) => `${m.role.toUpperCase()}: ${m.text}`).join('\n');
    const previousQuestions = history.filter((m: any) => m.role === 'interviewer').map((m: any) => m.text);
    const previousQuestionsPrompt = previousQuestions.length > 0 
      ? `\n\nPREVIOUSLY ASKED QUESTIONS (DO NOT REPEAT THESE):\n${previousQuestions.map((q: string, i: number) => `${i + 1}. ${q}`).join('\n')}`
      : "";

    const basePrompt = history.length === 0 
      ? "Start the interview now. Introduce yourself briefly as the AI interviewer and ask the very first introductory question (e.g., 'Tell me about yourself' or an overview of their background)." 
      : `Last Exchanges:\n${transcriptForPrompt}${previousQuestionsPrompt}\n\nBased on the context, summary, and candidate's last answer:\n1. Acknowledge briefly if they answered. If they were silent or didn't respond, acknowledge the silence politely.\n2. Ask the NEXT unique adaptive question. CRITICAL: NEVER repeat any of the PREVIOUSLY ASKED QUESTIONS. The question MUST adapt to their previous answer.\n3. Generate an updated, concise "running summary" of their performance and topics covered so far.`;

    let contents: any;
    
    if (audioData) {
      const transcriptionHintMsg = !isCandidateSilent
        ? `\nFallback/Hint Transcription from browser Speech Recognition: "${textData}". Use this transcription reference or combine it with what you hear in the audio file to ensure maximum transcription accuracy.`
        : `\nCRITICAL CONTEXT: The Browser's continuous speech recognition engine detected absolutely ZERO spoken words (0 words) or the candidate explicitly skipped. The input is a silent audio recording representing silence / no candidate response. You MUST set "transcription" to exactly "[No spoken response detected]" and do NOT hallucinate any spoken words under any circumstance.`;
        
      contents = [
        {
          role: "user",
          parts: [
            { inlineData: { mimeType: mimeType || "audio/webm", data: audioData } },
            { text: basePrompt + `\n\nThe candidate provided an audio response.${transcriptionHintMsg} \n1. First, transcribe their audio accurately. CRITICAL: If the audio is silent, background static, contains no spoken words, or if the Browser Speech Recognition fallback text is empty/missing or has no intelligible words, you MUST set the "transcription" key in the output JSON to exactly "[No spoken response detected]". NEVER hallucinate or manufacture any candidate response words.
2. If the transcription is empty, "[No spoken response detected]", or silent, you must address this in your response (e.g. "I didn't hear a response, let's try the next question" or similar interviewer guidance) and ask the NEXT unique question.` }
          ]
        }
      ];
    } else {
      let textPromptDetails = "";
      if (isCandidateSilent && history.length > 0) {
        textPromptDetails = `\n\nCRITICAL: The candidate remained SILENT or chose to skip the question. Their input is raw silence: "${textData || ""}". Tell them politely that you didn't hear anything and will move to the next question, then ask the NEXT unique question. Under the output JSON, set "transcription" to exactly "[No spoken response detected]". Do NOT hallucinate any response text under any circumstances.`;
      } else {
        textPromptDetails = `\n\nThe candidate provided a text response (or this is the start). Raw text: "${textData || ""}". Generate output JSON with 'transcription' as their exact text (or empty if start) and 'question' as your response.`;
      }
      contents = [
        {
          role: "user",
          parts: [{ text: basePrompt + textPromptDetails }]
        }
      ];
    }

    let response;
    let fallbackTextUsed = false;
    
    let schemaProperties: any = {
      transcription: { type: Type.STRING, description: "The transcript of the candidate's audio or text." },
      question: { type: Type.STRING, description: "The next question. MUST be extremely concise, direct, under 30 words, and exactly 1 or 2 short sentences in total including the brief acknowledgment. MUST ALWAYS end with a clear question mark (?) and a specific, perspective-based question to evaluate their soft skills." },
      summary: { type: Type.STRING, description: "Updated concise running summary of candidate's performance." }
    };
    let requiredFields = ["transcription", "question", "summary"];

    if (isSoftSkills) {
      schemaProperties.coaching = {
        type: Type.OBJECT,
        properties: {
          strengths: { type: Type.STRING },
          weaknesses: { type: Type.STRING },
          perspective: { type: Type.STRING },
          betterExample: { type: Type.STRING },
          microExercise: { type: Type.STRING }
        },
        required: ["strengths", "weaknesses", "perspective", "betterExample", "microExercise"]
      };
      requiredFields.push("coaching");
    }

    
    // Hard 8s budget: the interview-question route runs inside a synchronous
    // serverless invocation, so it must always resolve well within the platform
    // timeout. If Gemini is slow, we abandon the wait and serve a graceful,
    // context-appropriate fallback question so the interview never stalls.
    const QUESTION_TIMEOUT_MS = 8000;
    const timeoutQuestion = Symbol("timeout");
    const withBudget = <T,>(p: Promise<T>) =>
      Promise.race([
        p,
        new Promise<typeof timeoutQuestion>((resolve) =>
          setTimeout(() => resolve(timeoutQuestion), QUESTION_TIMEOUT_MS)
        )
      ]);

    try {
      const raced = await withBudget(generateContentWithRetry(ai, {
        model: GEMINI_MODEL,
        contents,
        config: {
          systemInstruction,
          maxOutputTokens: 8192,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: schemaProperties,
            required: requiredFields
          }
        },
      }, { task: "interview-question", route: "/api/interview/question", requestId, uid }));
      if (raced === timeoutQuestion) {
        console.warn("[Gemini API] Interview question timed out at 8s, serving fallback.");
        return res.json({
          transcription: textData || "",
          question: "Thanks for sharing that. Could you walk me through a specific example where you handled a similar situation?",
          summary: summary || "The candidate is continuing the interview."
        });
      }
      response = raced;
    } catch (schemaError) {
      console.warn("[Gemini API] Failed structured JSON call. Attempting unstructured text fallback...", schemaError);
      const raced = await withBudget(generateContentWithRetry(ai, {
        model: GEMINI_MODEL,
        contents,
        config: {
          systemInstruction: systemInstruction + "\n\nCRITICAL RESPONSE FORMAT: You MUST return your response strictly as a valid, parsable JSON matching the requested structure schema.",
          temperature: 0.7,
          maxOutputTokens: 8192
        }
      }, { task: "interview-question-textfallback", route: "/api/interview/question", requestId, uid }));
      if (raced === timeoutQuestion) {
        console.warn("[Gemini API] Interview question fallback timed out at 8s, serving canned question.");
        return res.json({
          transcription: textData || "",
          question: "Thanks for sharing that. Could you walk me through a specific example where you handled a similar situation?",
          summary: summary || "The candidate is continuing the interview."
        });
      }
      response = raced;
      fallbackTextUsed = true;
    }

    let questionData: any = response.parsedJson;
    if (!questionData) {
        const rawTextQuestion = response.text || "{}";
        try {
          let cleanedText = rawTextQuestion.trim();
          if (cleanedText.startsWith("```")) {
            cleanedText = cleanedText.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
          }
          questionData = JSON.parse(cleanedText);
        } catch (e: any) {
          console.error("[Gemini API] JSON parsing failed. Raw text:", rawTextQuestion);
          console.error("API error, returning fallback question");
          questionData = {
              transcription: "Failed to parse API response",
              question: "Could you tell me more about your experience in this area?",
              summary: "The candidate is continuing the interview."
          };
        }
    }
    
    // Fallback if data is missing
    if (!questionData.question) {
        questionData.question = "Can you elaborate on your previous point?";
    }
    
    res.json(questionData);
  } catch (error: any) {
    console.error("Error generating question:", error.message || error);
    res.status(500).json({ error: error.message || "Failed to generate question" });
  }
});

apiRouter.post("/career/dream", requireAuth, careerDreamLimit, async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: "API Key is missing on server" });
    }
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });
    
    const { dreamInput } = req.body;
    const response = await generateContentWithRetry(ai, {
      model: GEMINI_MODEL,
      contents: `User dream: ${dreamInput}`,
      config: {
        systemInstruction: "You are an AI career coach. Given the user's dream input, detect their goal, suggest specializations, and provide a tailored description.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            detectedGoal: { type: Type.STRING },
            suggestedSpecializations: { type: Type.ARRAY, items: { type: Type.STRING } },
            tailoredDescription: { type: Type.STRING }
          },
          required: ["detectedGoal", "suggestedSpecializations", "tailoredDescription"]
        }
      }
    }, { task: "career-dream", route: "/api/career/dream", requestId: crypto.randomUUID(), uid: (req as AuthedRequest).authUser?.uid });
    res.json(response.parsedJson || JSON.parse(response.text || "{}"));
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to parse dream" });
  }
});

apiRouter.post("/jam/topic", requireAuth, jamTopicLimit, async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: "API Key is missing on server" });
    }
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });
    const { context, studentReg } = req.body;
    const response = await generateContentWithRetry(ai, {
      model: GEMINI_MODEL,
      contents: `Context: ${JSON.stringify(context)}\nStudent Info: ${JSON.stringify(studentReg || {})}`,
      config: {
        systemInstruction: "Generate a JAM (Just a Minute) topic and framing hint for the candidate based on their context. CRITICAL: The topic MUST be directly relevant to the candidate's target role, specialization, or career goals.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            topic: { type: Type.STRING },
            framingHint: { type: Type.STRING }
          },
          required: ["topic", "framingHint"]
        }
      }
    }, { task: "jam-topic", route: "/api/jam/topic", requestId: crypto.randomUUID(), uid: (req as AuthedRequest).authUser?.uid });
    res.json(response.parsedJson || JSON.parse(response.text || "{}"));
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to generate topic" });
  }
});

apiRouter.post("/jam/evaluate", requireAuth, jamEvaluateLimit, async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: "API Key is missing on server" });
    }
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });
    const { context, topic, audioData, mimeType, frames } = req.body;
    const contents = [{ role: 'user', parts: [] }];
    if (audioData) {
      contents[0].parts.push({ inlineData: { mimeType: mimeType || 'audio/webm', data: audioData } });
    }
    if (frames && Array.isArray(frames)) {
      for (const frame of frames) {
        const matches = frame.match(/^data:(.+);base64,(.+)$/);
        if (matches && matches.length === 3) {
          contents[0].parts.push({ inlineData: { mimeType: matches[1], data: matches[2] } });
        }
      }
    }
    contents[0].parts.push({ text: `Evaluate this JAM session on the topic: ${topic}. Context: ${JSON.stringify(context)}` });

    const response = await generateContentWithRetry(ai, {
      model: GEMINI_MODEL,
      contents,
      config: {
        systemInstruction: "Evaluate the JAM session. The score MUST be a number out of 100 (e.g. 85, not 8.5).",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.NUMBER },
            verdict: { type: Type.STRING },
            substance: {
              type: Type.OBJECT,
              properties: {
                clarity: { type: Type.STRING },
                relevance: { type: Type.STRING },
                contentDepth: { type: Type.STRING },
                structure: { type: Type.STRING }
              }
            },
            // wpm/fillerWords/fillerCount/paceLabel/longestPause are NOT
            // requested here anymore (Phase 1 of the cost-optimization
            // roadmap) — they are computed deterministically below from the
            // `transcript` field this same call already returns, rather
            // than asked of the model with no ground truth (no known
            // duration, no controlled filler vocabulary) to base them on.
            // `fluency` stays: it's a qualitative narrative about how the
            // speech sounded, which is a genuine semantic judgment call.
            delivery: {
              type: Type.OBJECT,
              properties: {
                fluency: { type: Type.STRING }
              }
            },
            presence: { type: Type.STRING },
            feedback: {
              type: Type.OBJECT,
              properties: {
                strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
                topLeverageFix: { type: Type.STRING }
              }
            },
            transcript: { type: Type.STRING }
          }
        }
      }
    }, { task: "jam-evaluate", route: "/api/jam/evaluate", requestId: crypto.randomUUID(), uid: (req as AuthedRequest).authUser?.uid });
    const jamResult = response.parsedJson || JSON.parse(response.text || "{}");
    // A JAM session only exercises the C1/C2/C6 constructs, so it must NEVER
    // emit a SynQ / DNA credential score — that would misrepresent a 60-second
    // exercise as a full assessment. Strip any such field if the model invents
    // one. (The JAM-local `score` out of 100 is legitimate and kept.)
    if (jamResult && typeof jamResult === 'object') {
      for (const key of ['synqScore', 'synQScore', 'SynQScore', 'dnaScore', 'DNAScore', 'hireabilityScore', 'overallScore', 'overallDNAScore', 'employabilityScore']) {
        delete (jamResult as any)[key];
      }
    }

    // Deterministic delivery metrics (Phase 1): computed from the transcript
    // this same Gemini call already produced, using the JAM flow's known
    // fixed speaking duration — no second Gemini call, no inferred duration.
    // Spread order matters: Gemini's own `delivery` object (currently just
    // `fluency`) comes first so its qualitative narrative is preserved, and
    // the deterministic fields are applied after so they always win even if
    // a model response ignores the trimmed schema and includes them anyway.
    const existingDelivery = (jamResult && typeof jamResult === 'object' && jamResult.delivery && typeof jamResult.delivery === 'object')
      ? jamResult.delivery
      : {};
    jamResult.delivery = {
      ...existingDelivery,
      ...computeJamDeliveryMetrics(jamResult?.transcript, JAM_SPEAKING_DURATION_SECONDS)
    };

    res.json(jamResult);
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to evaluate" });
  }
});


apiRouter.post("/create-order", async (req, res) => {
  try {
    const { amount, currency = "INR" } = req.body;
    if (!amount) {
      return res.status(400).json({ error: "Amount is required" });
    }
    const credentials = getRazorpayCredentials();
    if (!credentials) {
      console.error("Razorpay is not configured: set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.");
      return res.status(500).json({ error: "Payment processing is not configured." });
    }
    const razorpay = new Razorpay(credentials);

    const options = {
      amount: Math.round(Number(amount)),
      currency,
      receipt: `rcpt_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    };
    const order = await razorpay.orders.create(options);
    res.json({
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch (error: any) {
    console.error("Error creating Razorpay order:", error);
    res.status(500).json({ error: error.message || "Failed to create order" });
  }
});

apiRouter.post("/verify-payment", async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: "Missing payment verification parameters" });
    }
    const credentials = getRazorpayCredentials();
    if (!credentials) {
      console.error("Razorpay is not configured: set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.");
      return res.status(500).json({ error: "Payment processing is not configured." });
    }
    const body = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac("sha256", credentials.key_secret)
      .update(body)
      .digest("hex");

    const isVerified = expectedSignature === razorpay_signature;
    if (isVerified) {
      res.json({ verified: true });
    } else {
      res.status(400).json({ verified: false, error: "Invalid payment signature" });
    }
  } catch (error: any) {
    console.error("Error verifying payment:", error);
    res.status(500).json({ error: error.message || "Failed to verify payment" });
  }
});

import { handler as reportEnqueueHandler } from './netlify/functions/report-enqueue';
import { handler as reportGenerateHandler } from './netlify/functions/report-generate-background';

apiRouter.post("/report-enqueue", requireAuth, reportEnqueueLimit, async (req, res) => {
  const event = {
    httpMethod: req.method,
    body: JSON.stringify(req.body),
    headers: req.headers
  };
  const response = await reportEnqueueHandler(event as any, {} as any) as any;
  res.status(response.statusCode).send(response.body);
});

apiRouter.post("/.netlify/functions/report-generate-background", async (req, res) => {
  const event = {
    httpMethod: req.method,
    body: JSON.stringify(req.body),
    headers: req.headers
  };
  const response = await reportGenerateHandler(event as any, {} as any) as any;
  res.status(response.statusCode).send(response.body);
});
