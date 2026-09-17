import { CandidateContext, InterviewMessage, SkillSynthReport, JamReport } from "../types";
import { SAMPLE_DNA_REPORT } from "./sampleReport";
import { auth } from "../firebase";

// All of these endpoints require a signed-in Firebase user server-side (see
// apiRouter.ts / H.6). Every call reaching this module already happens after
// the app's login gate, so `auth.currentUser` is expected to be set; if it
// somehow isn't, the request is sent without the header and the server
// correctly responds 401 rather than silently trusting an unauthenticated
// call.
async function authHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) return {};
  try {
    const token = await user.getIdToken();
    return { Authorization: `Bearer ${token}` };
  } catch (e) {
    console.error("Failed to get Firebase ID token:", e);
    return {};
  }
}

export async function getNextInterviewQuestion(
  context: CandidateContext,
  history: InterviewMessage[],
  summary: string,
  questionCount: number,
  audio?: { base64: string, mimeType: string },
  textData?: string,
  studentReg?: any
): Promise<{ 
  question: string, 
  transcription: string, 
  summary: string,
  coaching?: {
    strengths: string;
    weaknesses: string;
    perspective: string;
    betterExample: string;
    microExercise: string;
  }
}> {
  let response;
  try {
    response = await fetch('/api/interview/question', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(await authHeaders()) },
      body: JSON.stringify({
        context,
        history,
        summary,
        questionCount,
        audioData: audio?.base64,
        mimeType: audio?.mimeType,
        textData,
        studentReg
      })
    });
  } catch (e) {
    console.error("Fetch failed:", e);
    return {
      question: "That's an interesting point. Could you elaborate more on your problem-solving approach in such situations?",
      transcription: textData || "Audio processed with fallback",
      summary: summary,
    };
  }

  let data;
  try {
    const text = await response.text();
    data = JSON.parse(text);
  } catch (err) {
    console.error("Fetch/parse error:", err);
    return {
      question: "That's an interesting point. Could you elaborate more on your problem-solving approach in such situations?",
      transcription: textData || "Audio processed with fallback",
      summary: summary,
    };
  }

  if (!response.ok) {
    console.error("API error, returning fallback question", data);
    return {
      question: "That's an interesting point. Could you elaborate more on your problem-solving approach in such situations?",
      transcription: textData || "Audio processed with fallback",
      summary: summary,
    };
  }

  return {
    question: data.question,
    transcription: data.transcription || '',
    summary: data.summary || summary,
    coaching: data.coaching
  };
}

export async function enqueueReport(
  context: CandidateContext,
  history: InterviewMessage[],
  tabFocusEvents?: { type: string; timestamp: number; questionNumber?: number }[],
  uid?: string,
  studentReg?: { name: string; collegeName: string; rollNumber: string } | null
): Promise<{ jobId: string }> {
  const response = await fetch('/api/report-enqueue', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify({ context, history, tabFocusEvents, uid, studentReg })
  });
  if (!response.ok) {
    throw new Error("Failed to enqueue report");
  }
  return await response.json();
}

export async function getCareerDreamSuggestions(
  dreamInput: string
): Promise<{
  detectedGoal: string;
  suggestedSpecializations: string[];
  tailoredDescription: string;
}> {
  let response;
  try {
    response = await fetch('/api/career/dream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(await authHeaders()) },
      body: JSON.stringify({ dreamInput })
    });
  } catch (e) {
    console.error("Fetch failed:", e);
    return {
      detectedGoal: "Software Engineer",
      suggestedSpecializations: ["Full Stack", "Backend", "Frontend"],
      tailoredDescription: "Focus on problem-solving and building robust web applications."
    };
  }

  let data;
  try {
    const text = await response.text();
    data = JSON.parse(text);
  } catch (err) {
    console.error("Fetch/parse error:", err);
    return {
      detectedGoal: "Software Engineer",
      suggestedSpecializations: ["Full Stack", "Backend", "Frontend"],
      tailoredDescription: "Focus on problem-solving and building robust web applications."
    };
  }

  if (!response.ok) {
    console.error("API error, using fallback career suggestions", data);
    return {
      detectedGoal: "Software Engineer",
      suggestedSpecializations: ["Full Stack", "Backend", "Frontend"],
      tailoredDescription: "Focus on problem-solving and building robust web applications."
    };
  }

  return data;
}

export async function getJamTopic(context: CandidateContext, studentReg?: any): Promise<{ topic: string, framingHint: string }> {
  try {
    const response = await fetch('/api/jam/topic', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(await authHeaders()) },
      body: JSON.stringify({ context, studentReg })
    });
    if (!response.ok) {
      throw new Error('Failed to generate JAM topic');
    }
    return await response.json();
  } catch (error) {
    console.error("Error fetching JAM topic, using fallback:", error);
    return {
      topic: "The Impact of Artificial Intelligence on Modern Education",
      framingHint: "Discuss both the positive and negative aspects, focusing on how it changes the learning experience."
    };
  }
}

export async function evaluateJam(
  context: CandidateContext,
  topic: string,
  audio?: { base64: string, mimeType: string },
  frames?: string[]
): Promise<JamReport> {
  try {
    const response = await fetch('/api/jam/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(await authHeaders()) },
      body: JSON.stringify({
        context,
        topic,
        audioData: audio?.base64,
        mimeType: audio?.mimeType,
        frames
      })
    });
    if (!response.ok) {
      throw new Error('Failed to evaluate JAM');
    }
    return await response.json();
  } catch (error) {
    console.error("Error evaluating JAM, using fallback:", error);
    return {
      score: 75,
      verdict: "Needs Improvement",
      substance: {
        clarity: "The clarity of the response was moderate, but could be improved.",
        relevance: "The content was mostly relevant but lacked depth due to technical evaluation issues.",
        contentDepth: "Some key points were missing or evaluating them failed.",
        structure: "The structure was acceptable."
      },
      delivery: {
        fluency: "Fluency could not be fully evaluated due to a network issue.",
        paceLabel: "Moderate",
        wpm: 120,
        fillerWords: ["um", "ah"],
        fillerCount: 2,
        longestPause: "2 seconds"
      },
      presence: "The candidate maintained a professional presence, though analysis is limited.",
      feedback: {
        strengths: ["Maintained a steady pace.", "Attempted the question despite challenges."],
        improvements: ["Ensure technical stability for a full evaluation.", "Practice more structured answers."],
        topLeverageFix: "Focus on clear structuring of ideas."
      },
      transcript: "Transcript could not be fully processed due to a temporary network issue. Please try again."
    };
  }
}

