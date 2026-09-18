import { Handler } from '@netlify/functions';
import { GoogleGenAI, Type } from '@google/genai';
import { generateContentSafe } from './_lib/gemini';
import { adminDb, FieldValue } from './_lib/firebaseAdmin';
import { verifyInternalSecret } from './_lib/internalSecret';

// States a job may be claimed FROM. 'queued' is the normal first attempt;
// 'failed' is included so a job that errored out (e.g. a transient Gemini
// failure) can be retried by invoking this function again with the same
// jobId, rather than being permanently stuck. 'processing' and 'complete'
// are deliberately excluded — those are exactly the states H.9 protects.
const CLAIMABLE_STATUSES = new Set(['queued', 'failed']);

// Atomically claims a job for processing: reads the job doc and, only if its
// status is still claimable, flips it to 'processing' in the SAME
// transaction. Firestore transactions serialize contending writes to the
// same document (retrying the losing side against the latest data), so if
// two invocations race for the same jobId, only one of them observes a
// claimable status and wins; the other sees 'processing' (or 'complete') and
// is turned away before ever calling Gemini. This is what makes concurrent
// duplicate invocations safe, not just sequential ones.
type ClaimResult =
  | { claimed: true; jobData: FirebaseFirestore.DocumentData }
  | { claimed: false; reason: 'not_found' }
  | { claimed: false; reason: 'already_in_progress'; status: string };

export async function claimJobForProcessing(jobRef: FirebaseFirestore.DocumentReference): Promise<ClaimResult> {
  return adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(jobRef);
    if (!snap.exists) {
      return { claimed: false, reason: 'not_found' };
    }
    const data = snap.data()!;
    if (!CLAIMABLE_STATUSES.has(data.status)) {
      return { claimed: false, reason: 'already_in_progress', status: data.status };
    }
    tx.update(jobRef, { status: 'processing', updatedAt: FieldValue.serverTimestamp() });
    return { claimed: true, jobData: data };
  });
}

// Persists the authoritative Student + Assessment master records for a
// completed report, using the Admin SDK (service-account privilege,
// independent of Firestore Security Rules — this is the only path a score
// can reach the `students` collection through).
//
// `uid` MUST be the Firebase Auth uid that report-enqueue verified from the
// caller's ID token — never taken from the request body — so it is
// authoritative (H.8). `studentReg.rollNumber` is still client-supplied free
// text used purely to LOOK UP a student record; it must never be used to
// WRITE ownership of a record onto someone else's identity. If the roll
// number happens to match a record already owned by a DIFFERENT uid, that is
// treated as a lookup miss (a new record is created for this uid) instead of
// silently taking over the existing one — this is what stops one
// authenticated student from hijacking another student's account by
// resubmitting their roll number.
//
// Exported (and pure aside from its Firestore/Admin SDK calls) so it can be
// exercised directly in tests without needing to mock the Gemini call that
// the handler makes before reaching this point.
export async function persistStudentAssessment(
  uid: string | null,
  studentReg: { name?: string; collegeName?: string; rollNumber?: string } | null | undefined,
  reportData: any,
  interviewContext: any,
  history: any[]
): Promise<{ studentId: string; assessmentId: string } | null> {
  if (!studentReg || !studentReg.rollNumber) return null;

  const roll = String(studentReg.rollNumber).trim();
  const studentsRef = adminDb.collection('students');
  const querySnapshot = await studentsRef.where('rollNumber', '==', roll).get();

  const ownedMatch = querySnapshot.docs.find((d) => {
    const existingUserId = d.data().userId || null;
    return !existingUserId || existingUserId === uid;
  });
  if (!querySnapshot.empty && !ownedMatch) {
    console.warn(
      `Roll number "${roll}" collides with an existing student record owned by a different account; ` +
      `creating a separate record for uid ${uid} instead of overwriting it.`
    );
  }

  let studentId: string;
  if (ownedMatch) {
    const studentDoc = ownedMatch;
    studentId = studentDoc.id;
    await studentsRef.doc(studentId).update({
      name: String(studentReg.name || '').trim(),
      collegeName: String(studentReg.collegeName || '').trim(),
      userId: uid || studentDoc.data().userId || null,
      updatedAt: FieldValue.serverTimestamp()
    });
  } else {
    const newStudentRef = await studentsRef.add({
      name: String(studentReg.name || '').trim(),
      collegeName: String(studentReg.collegeName || '').trim(),
      rollNumber: roll,
      userId: uid || null,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp()
    });
    studentId = newStudentRef.id;
  }

  const overallDNAScore = reportData.hireabilityScore || 0;
  const assessmentRef = await studentsRef.doc(studentId).collection('assessments').add({
    assessmentDate: FieldValue.serverTimestamp(),
    primaryGoal: interviewContext?.goal || '',
    context: interviewContext,
    interviewResponses: history || [],
    reportData: reportData,
    dnaMetrics: {
      confidenceScore: reportData.skillRatings?.confidence || 0,
      communicationScore: reportData.skillRatings?.communication || 0,
      technicalScore: reportData.competencyBreakdown?.technical || 0,
      leadershipScore: reportData.skillRatings?.leadershipPotential || 0,
      employabilityScore: reportData.skillRatings?.professionalPresence || 0,
      overallDNAScore
    },
    generatedReportURL: null,
    status: 'completed',
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp()
  });

  await studentsRef.doc(studentId).update({
    latestDNAScore: overallDNAScore,
    latestAssessmentDate: FieldValue.serverTimestamp(),
    latestAssessmentId: assessmentRef.id,
    status: 'completed',
    updatedAt: FieldValue.serverTimestamp()
  });

  return { studentId, assessmentId: assessmentRef.id };
}

export const handler: Handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  // This is a server-to-server call from report-enqueue.ts, not a
  // browser request — there's no Firebase ID token to check, so it's gated
  // by a shared secret instead (H.9). Checked before touching Firestore at
  // all, and before parsing the body any further than method + secret.
  const secretCheck = verifyInternalSecret(event.headers as Record<string, string | undefined>);
  // Explicit `=== false` rather than `!secretCheck.ok`: this repo's
  // tsconfig doesn't enable strictNullChecks, and TypeScript's discriminated-
  // union narrowing via truthiness checks doesn't apply without it — only
  // narrowing via explicit equality does. Enabling strictNullChecks
  // project-wide is out of scope here (H.9), so the check is written to not
  // depend on it.
  if (secretCheck.ok === false) {
    console.error(`report-generate-background rejected: ${secretCheck.error}`);
    return { statusCode: secretCheck.statusCode, body: JSON.stringify({ error: secretCheck.error }) };
  }

  const { jobId } = JSON.parse(event.body || '{}');
  if (!jobId) {
    return { statusCode: 400, body: 'jobId is required' };
  }

  const jobRef = adminDb.collection('students/background/assessments').doc(jobId);

  // Atomically claim the job: only a caller that flips 'queued'/'failed' ->
  // 'processing' inside this transaction proceeds to call Gemini. Any other
  // invocation for the same jobId — whether a genuine retry of an
  // already-complete job, a replay, or a second concurrent request racing
  // this one — is turned away here, before any Gemini cost is incurred and
  // before any duplicate student/assessment record could be written.
  const claim = await claimJobForProcessing(jobRef);
  if (claim.claimed === false) {
    if (claim.reason === 'not_found') {
      return { statusCode: 404, body: 'Job not found' };
    }
    // 409 Conflict: the resource (job) exists but is not in a state this
    // operation can act on — it's already being processed or is done.
    return {
      statusCode: 409,
      body: JSON.stringify({ error: `Job is already ${claim.status}; not reprocessing.` })
    };
  }
  const jobData = claim.jobData;

  try {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("API Key is missing on server");
    }

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });

    const { context: interviewContext, history, tabFocusEvents } = jobData;

    const isLeadershipRound = interviewContext?.interviewType && interviewContext.interviewType === "Leadership Round";
    const isSoftSkills = interviewContext?.interviewType && (
      interviewContext.interviewType.includes("Soft Skills") || 
      interviewContext.interviewType.includes("🌟 Soft Skills") ||
      interviewContext.interviewType.includes("Development")
    );

    const transcript = (history || []).map((m: any) => `${m.role.toUpperCase()}: ${m.text}`).join('\n');
    let systemInstruction = "Generate an interview report.";
    let prompt = `Context: ${JSON.stringify(interviewContext)}\nTranscript:\n${transcript}`;

    let reportSchemaProperties: any = {
      hireabilityScore: { type: Type.NUMBER },
      skillRatings: {
        type: Type.OBJECT,
        properties: {
          confidence: { type: Type.NUMBER },
          communication: { type: Type.NUMBER },
          leadershipPotential: { type: Type.NUMBER },
          problemSolving: { type: Type.NUMBER },
          professionalPresence: { type: Type.NUMBER }
        }
      },
      behavioralTraits: { type: Type.STRING },
      strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
      weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
      improvementRoadmap: { type: Type.ARRAY, items: { type: Type.STRING } },
      roleFitAnalysis: { type: Type.STRING },
      competencyBreakdown: {
        type: Type.OBJECT,
        properties: {
          technical: { type: Type.NUMBER },
          behavioral: { type: Type.NUMBER },
          situational: { type: Type.NUMBER },
          communication: { type: Type.NUMBER }
        }
      },
      detailedAISuggestions: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            actionItems: { type: Type.ARRAY, items: { type: Type.STRING } }
          }
        }
      },
      authenticityScore: { type: Type.NUMBER },
      authenticityFlags: { type: Type.ARRAY, items: { type: Type.STRING } },
      authenticityBreakdown: {
        type: Type.OBJECT,
        properties: {
          consistencyScore: { type: Type.NUMBER },
          specificityScore: { type: Type.NUMBER },
          naturalFlowScore: { type: Type.NUMBER }
        }
      }
    };

    if (isSoftSkills) {
      reportSchemaProperties.softSkillsSummary = {
        type: Type.OBJECT,
        properties: {
          strongestSoftSkill: { type: Type.STRING },
          mostImprovedSkill: { type: Type.STRING },
          biggestWeakness: { type: Type.STRING },
          confidenceGrowth: { type: Type.STRING },
          leadershipPotential: { type: Type.STRING },
          adaptabilityLevel: { type: Type.STRING },
          communicationQuality: { type: Type.STRING },
          problemSolvingStyle: { type: Type.STRING },
          recommendedPractice: { type: Type.STRING },
          oneDailyChallenge: { type: Type.STRING }
        }
      };
    }

    if (isLeadershipRound) {
      reportSchemaProperties.leadershipMetrics = {
        type: Type.OBJECT,
        properties: {
          decisiveness: { type: Type.NUMBER },
          peopleLeadershipEmpathy: { type: Type.NUMBER },
          conflictResolution: { type: Type.NUMBER },
          strategicPrioritization: { type: Type.NUMBER },
          integrityEthicalJudgment: { type: Type.NUMBER },
          ownershipAccountability: { type: Type.NUMBER },
          composureUnderPressure: { type: Type.NUMBER },
          definingMoment: { type: Type.STRING }
        }
      };
    }

    const response = await generateContentSafe(ai, prompt, {
      systemInstruction: systemInstruction + "\n\nCRITICAL RESPONSE FORMAT: You MUST return your response strictly as a valid, parsable JSON matching the requested structure schema.",
      maxOutputTokens: 16384,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: reportSchemaProperties
      }
    }, true, {
      task: "report-generate",
      route: "/.netlify/functions/report-generate-background",
      sessionId: jobId,
      uid: jobData.uid || undefined
    });

    let reportData = response.parsedJson || JSON.parse(response.text || "{}");

    // Apply tab focus penalties
    if (tabFocusEvents && tabFocusEvents.length > 0) {
      if (!reportData.authenticityFlags) {
        reportData.authenticityFlags = [];
      }
      
      const penalty = Math.min(85, tabFocusEvents.length * 20); // max penalty of 85 points
      
      if (typeof reportData.authenticityScore === 'number') {
        reportData.authenticityScore = Math.max(5, Math.round(reportData.authenticityScore - penalty));
      } else {
        reportData.authenticityScore = Math.max(5, 100 - penalty);
      }
      
      if (reportData.authenticityBreakdown) {
        const baseScore = reportData.authenticityBreakdown.consistencyScore || 100;
        reportData.authenticityBreakdown.consistencyScore = Math.max(5, Math.round(baseScore - penalty));
        
        const flowScore = reportData.authenticityBreakdown.naturalFlowScore || 100;
        reportData.authenticityBreakdown.naturalFlowScore = Math.max(5, Math.round(flowScore - penalty));
      }
      
      tabFocusEvents.forEach((evt: any) => {
        const timeStr = new Date(evt.timestamp).toLocaleTimeString();
        let desc = "";
        if (evt.type === 'window_blur') {
          desc = `Left the browser window / moved focus to another application during Question #${evt.questionNumber} at ${timeStr}.`;
        } else if (evt.type === 'tab_hidden') {
          desc = `Switched browser tab / minimized window during Question #${evt.questionNumber} at ${timeStr}.`;
        } else if (evt.type === 'fullscreen_exit') {
          desc = `Exited mandated Fullscreen mode (candidate attempted to unlock interface) during Question #${evt.questionNumber} at ${timeStr}.`;
        } else {
          desc = `Triggered ${evt.type} event during Question #${evt.questionNumber} at ${timeStr}.`;
        }
        reportData.authenticityFlags.push(desc);
      });
    }

    // Save final report to the job doc the client is watching.
    await jobRef.update({
      status: 'complete',
      report: reportData,
      updatedAt: FieldValue.serverTimestamp()
    });

    // See persistStudentAssessment above for the ownership/identity rules
    // this enforces (H.8). A failure here must not fail the whole job — the
    // student already has their report on the watched job doc.
    try {
      await persistStudentAssessment(jobData.uid || null, jobData.studentReg, reportData, interviewContext, history);
    } catch (persistErr) {
      console.error('Failed to persist student/assessment master record:', persistErr);
    }

    return { statusCode: 200, body: 'Job complete' };
  } catch (error: any) {
    console.error(`Background job ${jobId} failed:`, error);
    await jobRef.update({ status: 'failed', error: error.message, updatedAt: FieldValue.serverTimestamp() });
    return { statusCode: 500, body: 'Job failed' };
  }
};
