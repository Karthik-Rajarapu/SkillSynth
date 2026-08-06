import { SkillSynthReport } from '../types';

export const SAMPLE_DNA_REPORT: SkillSynthReport = {
  hireabilityScore: 4.2,
  skillRatings: {
    communication: 92,
    confidence: 88,
    leadershipPotential: 84,
    problemSolving: 86,
    professionalPresence: 90
  },
  behavioralTraits: "Eloquent Catalyst Solver. Demonstrated high empathy and active listening. Successfully navigated ambiguous scenarios with a user-centric mindset while maintaining complete conversational composure. Calm and calculated under targeted follow-ups.",
  strengths: [
    "Compelling Structured Communication: Highly organized storytelling using a modified STAR methodology.",
    "Dynamic Speech Coherence: Extremely elegant flow of thoughts, with pauses utilized intentionally for secondary emphasis.",
    "Empathetic Technical Framing: Able to describe complex system choices simply without sacrificing depth or detail."
  ],
  weaknesses: [
    "Occasional Over-Explanation: Tended to elaborate beyond the core bounds of situational answers before pivoting back.",
    "Premature Consensus Seeking: Frequently checked in with the interviewer for validation rather than confidently concluding their solution."
  ],
  roleFitAnalysis: "The candidate exhibits an outstanding alignment with Senior Frontend and Full-Stack Engineering roles. Their ability to bridge the gap between high-level client business objectives and system architecture design represents a powerful asset for collaborative leadership pathways.",
  improvementRoadmap: [
    "Refine the conclusion of behavioral answers with a concise single-sentence impact statement rather than asking 'Does that cover it?'.",
    "Timebox high-level structural design descriptions to exactly 2 minutes to prevent situational run-on answers."
  ],
  competencyBreakdown: {
    technical: 84,
    behavioral: 94,
    situational: 88,
    communication: 96
  },
  authenticityScore: 94,
  authenticityFlags: [
    "Used personal, unstructured anecdotes effectively in response #4.",
    "Occasional 'um' or mid-sentence pivots strongly suggest genuine recall rather than reading from a script."
  ],
  authenticityBreakdown: {
    consistencyScore: 96,
    specificityScore: 90,
    naturalFlowScore: 95
  },
  detailedAISuggestions: [
    {
      title: "Synthesizing High-Impact Conclusions",
      description: "Ensure your stories end with concrete metrics or a summary of key lessons learned, leaving no ambiguity about your direct contribution.",
      actionItems: [
        "Craft and practice 30-second summary templates for your primary core projects.",
        "Refrain from ending answers with a question; transition with a firm, affirmative statement of impact."
      ],
      resources: [
        { title: "Mastering the STAR Method", url: "https://www.google.com/search?q=Mastering+the+STAR+Method+interview" },
        { title: "Effective Interview Sign-offs", url: "https://www.google.com/search?q=Effective+Interview+Sign-offs" }
      ]
    },
    {
      title: "Advanced Behavioral Timeboxing",
      description: "Manage conversational pacing by outlining your narrative structure first before diving deep into technical implementations.",
      actionItems: [
        "Use structural signposting in speech (e.g. 'I will address this through three main pillars: design, coordination, and scaling').",
        "Set a mental benchmark of 90 seconds for action descriptions."
      ],
      resources: [
        { title: "Pacing Complex Stories under Stress", url: "https://www.google.com/search?q=Pacing+Complex+Stories+under+Stress+interview" }
      ]
    }
  ],
  bodyLanguage: {
    eyeContactScore: 92,
    postureStabilityScore: 88,
    presenceScore: 100,
    bodyLanguageGrade: 'Excellent',
    insights: [
      "Excellent eye contact maintained throughout the interview.",
      "Strong, confident body language overall."
    ]
  }
};
