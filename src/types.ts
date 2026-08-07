export enum Phase {
  LANDING = 'LANDING',
  CONTEXT = 'CONTEXT',
  REGISTRATION = 'REGISTRATION',
  INTERVIEW = 'INTERVIEW',
  JAM_ROOM = 'JAM_ROOM',
  LOADING_REPORT = 'LOADING_REPORT',
  JAM_REPORT = 'JAM_REPORT',
  REPORT = 'REPORT',
  REPORT_ERROR = 'REPORT_ERROR',
  PRIVACY = 'PRIVACY',
  TERMS = 'TERMS',
  REFUND = 'REFUND',
  CONTACT = 'CONTACT',
  PRICING = 'PRICING',
  SHIPPING = 'SHIPPING'
}

export interface CandidateContext {
  goal: string;
  specialization?: string;
  level: string;
  education: string;
  confidence: string;
  struggle: string;
  interviewType: string;
}

export interface JamReport {
  score: number;
  verdict: string;
  substance: {
    clarity: string;
    relevance: string;
    contentDepth: string;
    structure: string;
  };
  delivery: {
    fluency: string;
    paceLabel: string;
    wpm: number;
    fillerWords: string[];
    fillerCount: number;
    longestPause: string;
  };
  presence: string;
  feedback: {
    strengths: string[];
    improvements: string[];
    topLeverageFix: string;
  };
  transcript: string;
}

export interface InterviewMessage {
  role: 'interviewer' | 'candidate';
  text: string;
  timestamp: number;
  coaching?: {
    strengths: string;
    weaknesses: string;
    perspective: string;
    betterExample: string;
    microExercise: string;
  };
}

export interface SkillSynthReport {
  hireabilityScore: number;
  skillRatings: {
    confidence: number;
    communication: number;
    leadershipPotential: number;
    problemSolving: number;
    professionalPresence: number;
  };
  behavioralTraits: string;
  strengths: string[];
  weaknesses: string[];
  improvementRoadmap: string[];
  roleFitAnalysis: string;
  competencyBreakdown: {
    technical: number;
    behavioral: number;
    situational: number;
    communication: number;
  };
  detailedAISuggestions: {
    title: string;
    description: string;
    actionItems: string[];
    resources?: {
      title: string;
      url: string;
    }[];
  }[];
  authenticityScore?: number;
  authenticityFlags?: string[];
  authenticityBreakdown?: {
    consistencyScore: number;
    specificityScore: number;
    naturalFlowScore: number;
  };
  bodyLanguage?: {
    eyeContactScore: number;
    postureStabilityScore: number;
    presenceScore: number;
    bodyLanguageGrade: string;
    insights: string[];
  };
  tabFocusEvents?: { type: string; timestamp: number; questionNumber: number }[];
  softSkillsSummary?: {
    strongestSoftSkill: string;
    mostImprovedSkill: string;
    biggestWeakness: string;
    confidenceGrowth: string;
    leadershipPotential: string;
    adaptabilityLevel: string;
    communicationQuality: string;
    problemSolvingStyle: string;
    recommendedPractice: string;
    oneDailyChallenge: string;
  };
  leadershipMetrics?: {
    decisiveness: number;
    peopleLeadershipEmpathy: number;
    conflictResolution: number;
    strategicPrioritization: number;
    integrityEthicalJudgment: number;
    ownershipAccountability: number;
    composureUnderPressure: number;
    definingMoment: string;
  };
  technicalCompetencies?: {
    skill: string;
    score: number;
    evidenceNote: string;
  }[];
}
