import { Handler } from '@netlify/functions';
import { GoogleGenAI, Type } from '@google/genai';
import { generateContentSafe } from './_lib/gemini';
import { db } from './_lib/firebase';
import { doc, getDoc, updateDoc, addDoc, collection, query, where, getDocs, serverTimestamp } from 'firebase/firestore';

export const handler: Handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const { jobId } = JSON.parse(event.body || '{}');
  if (!jobId) {
    return { statusCode: 400, body: 'jobId is required' };
  }

  const jobRef = doc(db, 'students/background/assessments', jobId);
  
  try {
    const jobSnap = await getDoc(jobRef);
    if (!jobSnap.exists()) {
      return { statusCode: 404, body: 'Job not found' };
    }
    const jobData = jobSnap.data();

    // Mark as processing
    await updateDoc(jobRef, { status: 'processing', updatedAt: serverTimestamp() });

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
    }, true);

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
    await updateDoc(jobRef, {
      status: 'complete',
      report: reportData,
      updatedAt: serverTimestamp()
    });

    // Persist the authoritative Student + Assessment master records HERE, on the
    // server, rather than from the browser. This is what makes the SynQ/DNA score
    // trustworthy: a signed-in student is blocked by Firestore rules from writing
    // score data directly, so the only way a score reaches the students collection
    // is through this generated report. TPO dashboards read these records unchanged.
    const studentReg = jobData.studentReg;
    const { uid } = jobData;
    if (studentReg && studentReg.rollNumber) {
      try {
        const roll = String(studentReg.rollNumber).trim();
        const studentQuery = query(collection(db, 'students'), where('rollNumber', '==', roll));
        const querySnapshot = await getDocs(studentQuery);

        let studentId: string;
        if (!querySnapshot.empty) {
          const studentDoc = querySnapshot.docs[0];
          studentId = studentDoc.id;
          await updateDoc(doc(db, 'students', studentId), {
            name: String(studentReg.name || '').trim(),
            collegeName: String(studentReg.collegeName || '').trim(),
            userId: uid || studentDoc.data().userId || null,
            updatedAt: serverTimestamp()
          });
        } else {
          const newStudentRef = await addDoc(collection(db, 'students'), {
            name: String(studentReg.name || '').trim(),
            collegeName: String(studentReg.collegeName || '').trim(),
            rollNumber: roll,
            userId: uid || null,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
          studentId = newStudentRef.id;
        }

        const overallDNAScore = reportData.hireabilityScore || 0;
        const assessmentRef = await addDoc(collection(db, 'students', studentId, 'assessments'), {
          assessmentDate: serverTimestamp(),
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
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });

        await updateDoc(doc(db, 'students', studentId), {
          latestDNAScore: overallDNAScore,
          latestAssessmentDate: serverTimestamp(),
          latestAssessmentId: assessmentRef.id,
          status: 'completed',
          updatedAt: serverTimestamp()
        });
      } catch (persistErr) {
        // A failure to persist the master record must not fail the whole job —
        // the student already has their report on the watched job doc.
        console.error('Failed to persist student/assessment master record:', persistErr);
      }
    }

    return { statusCode: 200, body: 'Job complete' };
  } catch (error: any) {
    console.error(`Background job ${jobId} failed:`, error);
    await updateDoc(jobRef, { status: 'failed', error: error.message, updatedAt: serverTimestamp() });
    return { statusCode: 500, body: 'Job failed' };
  }
};
