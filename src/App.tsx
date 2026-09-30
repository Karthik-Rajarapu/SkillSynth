import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence, useScroll, useTransform, useSpring, useMotionValue, useReducedMotion } from 'motion/react';
import { 
  User, 
  Briefcase, 
  Target, 
  Brain, 
  Video, 
  Mic, 
  MicOff, 
  Send, 
  ChevronRight, 
  Award, 
  TrendingUp, 
  AlertCircle,
  CheckCircle2,
  RefreshCcw,
  Play,
  Square,
  Shield,
  Activity,
  Maximize2,
  Scan,
  Calendar,
  ArrowLeft,
  Lightbulb,
  Sparkles,
  Zap,
  Check,
  BookOpen,
  ExternalLink,
  LogOut,
  Download,
  Sun,
  History,
  Camera,
  Flag,
  CheckCircle,
  BarChart3,
  Cpu,
  Menu,
  X,
  Loader2,
  Instagram,
  Users,
  Star,
  Quote,
  MessageCircle,
  Database
} from 'lucide-react';

import { Phase, CandidateContext, InterviewMessage, SkillSynthReport, JamReport } from './types';
import { getNextInterviewQuestion, enqueueReport, getCareerDreamSuggestions, getJamTopic, evaluateJam } from './services/gemini';
import { onSnapshot } from 'firebase/firestore';
import { SAMPLE_DNA_REPORT } from './services/sampleReport';
import { useAudioRecorder } from './hooks/useAudioRecorder';
import { useBodyLanguageAnalyzer } from './hooks/useBodyLanguageAnalyzer';
import { Logo } from './components/Logo';
import { useThemeStore } from './store/useThemeStore';
import { useAuthStore } from './store/useAuthStore';
import { useInitAuth } from './hooks/useInitAuth';
import { ErrorBoundary } from "./components/ErrorBoundary";
import { Boxes } from '@/components/ui/background-boxes';
import { auth, googleProvider, signInWithPopup, db, collection, addDoc, serverTimestamp, query, orderBy, getDocs, where, updateDoc, doc, setDoc, getDoc } from './firebase';
import type { User as FirebaseUser } from 'firebase/auth';
import { StudentRegistration } from './components/StudentRegistration';
// Lazy-loaded: DailyDrill is one of the heaviest components and isn't needed on
// first paint, so keep it out of the initial bundle.
const DailyDrill = React.lazy(() => import('./components/DailyDrill').then(m => ({ default: m.DailyDrill })));
import { PrivacyPolicy, TermsOfService, RefundPolicy, ContactUs, ShippingPolicy } from './components/LegalPages';
import { Pricing } from './components/Pricing';
import { ShareCard } from './components/ShareCard';
import { CareerDNASection } from './components/CareerDNASection';
import { UpcomingFeatures } from './components/UpcomingFeatures';
import { jsPDF } from 'jspdf';
import { toPng } from 'html-to-image';
import careerTailoringImage from './assets/images/career_tailoring_1781930938604.jpg';
import heroStudentImage from './assets/images/hero-student.jpg';
import collegePlacementDashboard from './assets/images/college_placement_dashboard_1782154485459.jpg';

import { Routes, Route, Link } from 'react-router-dom';
const TpoDashboard = React.lazy(() => import('./components/TpoDashboard').then(m => ({ default: m.TpoDashboard })));
const ReportPage = React.lazy(() => import('./components/ReportPage'));

function MainApp() {
  const shouldReduceMotion = useReducedMotion();

  const [phase, setPhase] = useState<Phase>(Phase.LANDING);
  useInitAuth();
  const user = useAuthStore((state) => state.user);
  const authLoading = useAuthStore((state) => state.authLoading);
  const authError = useAuthStore((state) => state.authError);
  const setAuthError = useAuthStore((state) => state.setAuthError);
  const login = useAuthStore((state) => state.login);
  const logout = useAuthStore((state) => state.logout);
  const [pendingAction, setPendingAction] = useState<'start' | 'sample' | 'jam' | null>(null);
  const [checkingEligibility, setCheckingEligibility] = useState<boolean>(false);
  const [userPlan, setUserPlan] = useState<string | null>(null);
  const [userSessionsCount, setUserSessionsCount] = useState<number>(0);
  const [studentReg, setStudentReg] = useState<{ name: string; collegeName: string; rollNumber: string } | null>(() => {
    try {
      const saved = localStorage.getItem('student_reg');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [context, setContext] = useState<CandidateContext>({
    goal: '',
    specialization: '',
    level: '',
    education: '',
    confidence: '',
    struggle: '',
    interviewType: ''
  });
  const [history, setHistory] = useState<InterviewMessage[]>([]);
  const [summary, setSummary] = useState<string>('');
  const [report, setReport] = useState<SkillSynthReport | null>(null);
  const [reportJobId, setReportJobId] = useState<string | null>(null);
  const [reportJobStatus, setReportJobStatus] = useState<string>('');
  
  useEffect(() => {
    if (!reportJobId) return;

    let finished = false;
    const jobRef = doc(db, 'students/background/assessments', reportJobId);

    const finish = () => {
      finished = true;
      setReportJobId(null);
      setIsProcessing(false);
      clearTimeout(safetyTimeout);
      unsubscribe();
    };

    // Real-time listener scales far better than polling getDoc on an interval:
    // one live subscription per client instead of an aggressive read loop, and
    // the report appears the instant the background job writes it.
    const unsubscribe = onSnapshot(
      jobRef,
      (snapshot) => {
        if (finished || !snapshot.exists()) return;
        const data = snapshot.data();
        setReportJobStatus(data.status);
        if (data.status === 'complete' && data.report) {
          const finalReport = data.report;
          const bodyLangResults = (window as any).__bodyLangResults;
          if (bodyLangResults && typeof bodyLangResults.eyeContactScore === 'number') {
            finalReport.bodyLanguage = {
              eyeContactScore: bodyLangResults.eyeContactScore,
              postureStabilityScore: bodyLangResults.postureStabilityScore,
              presenceScore: bodyLangResults.presenceScore,
              bodyLanguageGrade: bodyLangResults.bodyLanguageGrade,
              insights: bodyLangResults.insights
            };
          }
          setReport(finalReport);
          setTimeout(() => setPhase(Phase.REPORT), 1000);
          finish();
        } else if (data.status === 'failed') {
          setPhase(Phase.REPORT_ERROR);
          finish();
        }
      },
      (err) => {
        console.error("Error listening to report status:", err);
      }
    );

    // Safety net: never let the loading screen hang forever if the job stalls.
    const safetyTimeout = setTimeout(() => {
      if (finished) return;
      console.error("Report generation timed out after 3 minutes.");
      setPhase(Phase.REPORT_ERROR);
      finish();
    }, 180000);

    return () => {
      finished = true;
      clearTimeout(safetyTimeout);
      unsubscribe();
    };
  }, [reportJobId]);
  const [jamTopic, setJamTopic] = useState<{ topic: string, framingHint: string } | null>(null);
  const [jamReport, setJamReport] = useState<JamReport | null>(null);
  const [sessions, setSessions] = useState<any[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const hasSavedReport = useRef(false);
  const hasSavedStudentReport = useRef(false);
  const hasSavedReportLocal = useRef(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [dbPermissionError, setDbPermissionError] = useState<boolean>(false);
  const [questionCount, setQuestionCount] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState('');
  const [setupStep, setSetupStep] = useState(1);
  const [isJamMode, setIsJamMode] = useState(false);
  const [tabFocusEvents, setTabFocusEvents] = useState<{ type: string; timestamp: number; questionNumber: number }[]>([]);
  const hasRestoredCheckpoint = useRef(false);

  // --- Interview resilience: checkpoint every turn, resume after a dropped
  // connection / reload. Campus wifi is flaky; losing a half-finished interview
  // is the worst failure mode, so we persist the full in-progress state locally.
  const INTERVIEW_CHECKPOINT_KEY = 'skillsynth_interview_checkpoint';
  const CHECKPOINT_MAX_AGE_MS = 2 * 60 * 60 * 1000; // 2 hours

  const clearInterviewCheckpoint = () => {
    try { localStorage.removeItem(INTERVIEW_CHECKPOINT_KEY); } catch {}
  };

  useEffect(() => {
    // Only checkpoint a live, non-JAM interview that has actually started.
    if (phase === Phase.INTERVIEW && !isJamMode && history.length > 0) {
      try {
        localStorage.setItem(INTERVIEW_CHECKPOINT_KEY, JSON.stringify({
          savedAt: Date.now(),
          context,
          history,
          summary,
          questionCount,
          currentQuestion,
          studentReg,
          tabFocusEvents
        }));
      } catch (e) {
        console.warn('Failed to checkpoint interview:', e);
      }
    }
  }, [phase, isJamMode, history, summary, questionCount, currentQuestion, context, studentReg, tabFocusEvents]);

  useEffect(() => {
    // Restore exactly once, after auth resolves. Interviews require sign-in, so
    // if the session is gone we don't resume. We only auto-resume when the app
    // lands on the default (LANDING) screen — never over an active flow.
    if (hasRestoredCheckpoint.current || authLoading) return;
    hasRestoredCheckpoint.current = true;
    if (!user || phase !== Phase.LANDING) return;
    try {
      const raw = localStorage.getItem(INTERVIEW_CHECKPOINT_KEY);
      if (!raw) return;
      const cp = JSON.parse(raw);
      if (!cp || !Array.isArray(cp.history) || cp.history.length === 0) return;
      if (Date.now() - (cp.savedAt || 0) > CHECKPOINT_MAX_AGE_MS) {
        clearInterviewCheckpoint();
        return;
      }
      setContext(cp.context || context);
      setHistory(cp.history);
      setSummary(cp.summary || '');
      setQuestionCount(cp.questionCount || 0);
      setCurrentQuestion(cp.currentQuestion || '');
      if (cp.studentReg) setStudentReg(cp.studentReg);
      if (Array.isArray(cp.tabFocusEvents)) setTabFocusEvents(cp.tabFocusEvents);
      setPhase(Phase.INTERVIEW);
    } catch (e) {
      console.warn('Failed to restore interview checkpoint:', e);
    }
  }, [authLoading, user, phase]);
  const [showPlagiarismWarning, setShowPlagiarismWarning] = useState<boolean>(false);
  const [isTabLocked, setIsTabLocked] = useState<boolean>(false);
  const [showProUpgradeModal, setShowProUpgradeModal] = useState<boolean>(false);
  const [lastCoaching, setLastCoaching] = useState<{
    strengths: string;
    weaknesses: string;
    perspective: string;
    betterExample: string;
    microExercise: string;
  } | null>(null);

  useEffect(() => {
    if (phase !== Phase.INTERVIEW) {
      setShowPlagiarismWarning(false);
      setIsTabLocked(false);
      return;
    }

    let warningTimeout: NodeJS.Timeout;

    const handleFocusLoss = () => {
      const now = Date.now();
      setTabFocusEvents(prev => [
        ...prev,
        {
          type: 'window_blur',
          timestamp: now,
          questionNumber: questionCount + 1
        }
      ]);
      setShowPlagiarismWarning(true);
      setIsTabLocked(true);
      clearTimeout(warningTimeout);
      warningTimeout = setTimeout(() => {
        setShowPlagiarismWarning(false);
      }, 5000);
    };

    const handleVisibilityHidden = () => {
      if (document.visibilityState === 'hidden') {
        const now = Date.now();
        setTabFocusEvents(prev => [
          ...prev,
          {
            type: 'tab_hidden',
            timestamp: now,
            questionNumber: questionCount + 1
          }
        ]);
        setShowPlagiarismWarning(true);
        setIsTabLocked(true);
        clearTimeout(warningTimeout);
        warningTimeout = setTimeout(() => {
          setShowPlagiarismWarning(false);
        }, 5000);
      }
    };

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && phase === Phase.INTERVIEW) {
        const now = Date.now();
        setTabFocusEvents(prev => {
          // Prevent multiple duplicate events in a split second
          const lastEvent = prev[prev.length - 1];
          if (lastEvent && lastEvent.type === 'fullscreen_exit' && now - lastEvent.timestamp < 2000) {
            return prev;
          }
          return [
            ...prev,
            {
              type: 'fullscreen_exit',
              timestamp: now,
              questionNumber: questionCount + 1
            }
          ];
        });
        setShowPlagiarismWarning(true);
        setIsTabLocked(true);
      }
    };

    window.addEventListener('blur', handleFocusLoss);
    document.addEventListener('visibilitychange', handleVisibilityHidden);
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => {
      window.removeEventListener('blur', handleFocusLoss);
      document.removeEventListener('visibilitychange', handleVisibilityHidden);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      clearTimeout(warningTimeout);
    };
  }, [phase, questionCount]);
  
  const { isRecording, startRecording, stopRecording } = useAudioRecorder();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraRetryTrigger, setCameraRetryTrigger] = useState(0);

  const { startAnalysis, stopAnalysis, liveMetrics, isSupported } = useBodyLanguageAnalyzer(videoRef as React.RefObject<HTMLVideoElement>);

  // Global Auth Guard: Force redirect to landing page if an unauthenticated visitor tries to reach a protected phase
  useEffect(() => {
    if (!authLoading && !user) {
      const publicPhases = [Phase.LANDING, Phase.PRIVACY, Phase.TERMS, Phase.REFUND, Phase.CONTACT, Phase.SHIPPING];
      // Allow the static, read-only sample DNA report to be viewed without signing in.
      const isViewingSampleReport = phase === Phase.REPORT && report === SAMPLE_DNA_REPORT;
      if (!publicPhases.includes(phase) && !isViewingSampleReport) {
        setPhase(Phase.LANDING);
      }
    }
  }, [user, authLoading, phase, report]);

  // Handle auto-executing actions when user completes log in
  useEffect(() => {
    if (user && pendingAction) {
      const act = pendingAction;
      setPendingAction(null); // Clear immediately to prevent double fires
      if (act === 'start') {
        checkInterviewEligibilityAndStart(user);
      } else if (act === 'sample') {
        setReport(SAMPLE_DNA_REPORT);
        setPhase(Phase.REPORT);
      } else if (act === 'jam') {
        startJamFlow(user);
      }
    }
  }, [user, pendingAction]);

  const startJamFlow = (currentUser: FirebaseUser) => {
    setIsJamMode(true);
    checkInterviewEligibilityAndStart(currentUser);
  };

  const reStartJam = async () => {
    setIsProcessing(true);
    try {
      setJamReport(null);
      const topicData = await getJamTopic(context, studentReg);
      setJamTopic(topicData);
      setPhase(Phase.JAM_ROOM);
    } catch (error) {
      console.error(error);
      alert("Failed to start JAM simulation.");
    } finally {
      setIsProcessing(false);
    }
  };

  useEffect(() => {
    if (phase === Phase.REPORT) {
      const saveAndFetch = async () => {
        try {
          // Add a timeout for the entire sequence to prevent hanging UI
          const runWithTimeout = <T,>(promise: Promise<T>, ms: number) => {
             return Promise.race([
                promise,
                new Promise<never>((_, reject) => setTimeout(() => reject(new Error("Firestore timeout")), ms))
             ]);
          };

          // 1. Save valid new report locally to localStorage in all cases (anonymous or logged-in fallback)
          if (report && report !== SAMPLE_DNA_REPORT && !hasSavedReportLocal.current) {
            hasSavedReportLocal.current = true;
            try {
              const localSessionsRaw = localStorage.getItem('skillsynth_local_sessions');
              const localSessions = localSessionsRaw ? JSON.parse(localSessionsRaw) : [];
              localSessions.push({
                id: 'local_' + Date.now(),
                timestamp: Date.now(),
                report: { ...report },
                context: { ...context },
                studentReg: studentReg ? { ...studentReg } : null
              });
              localStorage.setItem('skillsynth_local_sessions', JSON.stringify(localSessions));
            } catch (localErr) {
              console.warn("Failed to save session locally:", localErr);
            }
          }

          // 2. Save valid legacy new report to Cloud Firestore if user is signed in
          if (user && report && report !== SAMPLE_DNA_REPORT && !hasSavedReport.current) {
            hasSavedReport.current = true;
            const sessionsRef = collection(db, "users", user.uid, "sessions");
            await runWithTimeout(addDoc(sessionsRef, {
              timestamp: serverTimestamp(),
              report: report,
              context: context
            }), 10000); // 10s timeout
          }

          // 3. The authoritative Student + Assessment master records (which carry
          // the DNA/SynQ score) are now written server-side by the report
          // generation function. Writing them from the signed-in browser is
          // intentionally NOT done here — Firestore rules block score writes from
          // clients so a student cannot forge their own score.

          // 4. Retrieve local data first
          let localSessionData: any[] = [];
          try {
            const localSessionsRaw = localStorage.getItem('skillsynth_local_sessions');
            if (localSessionsRaw) {
              localSessionData = JSON.parse(localSessionsRaw);
            }
          } catch (err) {
            console.warn("Failed to load local sessions:", err);
          }

          if (user) {
            setSessionsLoading(true);
            try {
              const sessionsRef = collection(db, "users", user.uid, "sessions");
              const q = query(sessionsRef, orderBy("timestamp", "asc"));
              const snapshot = await runWithTimeout(getDocs(q), 10000); // 10s timeout
              const sessionData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
              
              // Merge Firestore sessions into local sessions, avoiding duplicates
              const mergedSessions = [...localSessionData];
              sessionData.forEach((fsSession: any) => {
                const fsTimestamp = fsSession.timestamp?.seconds ? fsSession.timestamp.seconds * 1000 : (typeof fsSession.timestamp === 'number' ? fsSession.timestamp : null);
                const exists = mergedSessions.some(ls => {
                  const lsTimestamp = typeof ls.timestamp === 'number' ? ls.timestamp : null;
                  return (lsTimestamp && fsTimestamp && Math.abs(lsTimestamp - fsTimestamp) < 30000) || 
                         (ls.report && fsSession.report && Math.abs((ls.report.hireabilityScore || 0) - (fsSession.report.hireabilityScore || 0)) < 0.01);
                });
                if (!exists) {
                  mergedSessions.push(fsSession);
                }
              });

              // Sort by timestamp
              mergedSessions.sort((a, b) => {
                const timeA = a.timestamp?.seconds ? a.timestamp.seconds * 1000 : (typeof a.timestamp === 'number' ? a.timestamp : 0);
                const timeB = b.timestamp?.seconds ? b.timestamp.seconds * 1000 : (typeof b.timestamp === 'number' ? b.timestamp : 0);
                return timeA - timeB;
              });

              setSessions(mergedSessions);
            } catch (fsErr) {
              console.warn("Firestore sessions fetch skipped, utilizing offline local cache:", fsErr);
              setSessions(localSessionData);
            }
            setSessionsLoading(false);
          } else {
            setSessions(localSessionData);
            setSessionsLoading(false);
          }
        } catch (error: any) {
          console.warn("Firestore syncing skipped (saved locally as fallback).", error);
          if (error && error.message && (error.message.includes("permission") || error.message.includes("Permission") || error.message.includes("insufficient"))) {
            setDbPermissionError(true);
          } else {
            setDbPermissionError(true); // Fallback for write safety
          }
          
          // Re-load from local storage
          try {
            const localSessionsRaw = localStorage.getItem('skillsynth_local_sessions');
            if (localSessionsRaw) {
              setSessions(JSON.parse(localSessionsRaw));
            } else {
              setSessions([]);
            }
          } catch (e) {
            setSessions([]);
          }
          setSessionsLoading(false);
        }
      };
      saveAndFetch();
    }
  }, [phase, user, report, context, studentReg, history]);

  const setVideoRef = useCallback((node: HTMLVideoElement | null) => {
    videoRef.current = node;
    if (node && streamRef.current) {
      node.srcObject = streamRef.current;
      node.onloadedmetadata = () => {
        node.play().catch(e => console.warn("Video play failed:", e));
      };
    }
  }, []);

  const needsCamera = phase === Phase.CONTEXT || phase === Phase.INTERVIEW;

  // Start camera when entering context or interview phase
  useEffect(() => {
    let isMounted = true;

    const startCamera = async (retryCount = 0) => {
      if (!needsCamera) return;
      if (streamRef.current && streamRef.current.active && !cameraError) return;

      try {
        setCameraError(null);
        // Stop any existing tracks first
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
        }

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setCameraError("Your browser does not support camera access or it is blocked.");
          return;
        }

        // Increase delay for the first attempt to let the UI and hardware settle
        if (retryCount === 0) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }

        // Start with more modest constraints to avoid hardware timeouts
        const constraints = { 
          video: { 
            width: { ideal: 640 }, 
            height: { ideal: 480 },
            facingMode: "user"
          }, 
          audio: true 
        };

        console.log(`Attempting camera access (attempt ${retryCount + 1})...`);
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        
        if (!isMounted) return;

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play().catch(e => console.warn("Video play failed:", e));
          };
        }
        console.log("Camera started successfully.");
      } catch (err: any) {
        if (err.name === 'NotAllowedError' || err.message?.includes('Permission denied')) {
          console.warn(`Camera permission denied (attempt ${retryCount + 1}):`, err);
          if (isMounted) {
            setCameraError("Camera/Microphone access denied. Please allow permissions in your browser settings.");
          }
          return;
        }

        console.warn(`Camera error (attempt ${retryCount + 1}):`, err);
        
        if (!isMounted) return;

        // If it's a timeout or hardware error, try again with a longer delay
        if (retryCount < 3) {
          const delay = 1500 * (retryCount + 1);
          console.log(`Retrying camera in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          return startCamera(retryCount + 1);
        }

        // Final fallback: try video only
        console.log("Attempting final fallback (video only)...");
        try {
          const videoOnlyStream = await navigator.mediaDevices.getUserMedia({ video: true });
          if (isMounted) {
            streamRef.current = videoOnlyStream;
            if (videoRef.current) {
              videoRef.current.srcObject = videoOnlyStream;
              videoRef.current.play().catch(e => console.warn("Video-only play failed:", e));
            }
          }
        } catch (fallbackErr: any) {
          console.warn("Critical camera failure:", fallbackErr);
          if (fallbackErr.name === 'NotAllowedError' || fallbackErr.message?.includes('Permission denied')) {
            setCameraError("Camera access denied. Please allow permissions in your browser settings.");
          } else {
            setCameraError("Unable to access camera. Please check your hardware connections.");
          }
        }
      }
    };

    if (needsCamera) {
      startCamera();
    } else {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
    }

    return () => {
      isMounted = false;
    };
  }, [needsCamera, cameraRetryTrigger]);

  const handleStartInterview = async () => {
    setIsProcessing(true);
    setTabFocusEvents([]);
    setIsTabLocked(false);
    setLastCoaching(null);
    setJamReport(null);
    setJamTopic(null);

    // Request fullscreen for strict proctoring lock
    try {
      const docEl = document.documentElement;
      if (docEl.requestFullscreen) {
        await docEl.requestFullscreen();
      }
    } catch (fsErr) {
      console.warn("Could not enter fullscreen on click start:", fsErr);
    }

    if (context.interviewType === "JAM (Just A Minute)") {
      try {
        const topicData = await getJamTopic(context, studentReg);
        setJamTopic(topicData);
        setPhase(Phase.JAM_ROOM);
      } catch (error) {
        console.error(error);
        alert("Failed to start JAM simulation.");
      } finally {
        setIsProcessing(false);
      }
      return;
    }

    try {
      const response = await getNextInterviewQuestion(context, [], '', 0, undefined, undefined, studentReg);
      setCurrentQuestion(response.question);
      setSummary(response.summary || '');
      setHistory([{ role: 'interviewer', text: response.question, timestamp: Date.now() }]);
      setPhase(Phase.INTERVIEW);
      startAnalysis();
    } catch (error: any) {
      console.error(error);
      const msg = error instanceof Error ? error.message : "Please try again later.";
      if (msg.toLowerCase().includes("quota") || msg.toLowerCase().includes("429")) {
        alert("You have hit the Gemini API rate limit. Please wait a minute and submit again.");
      } else {
        alert(`Failed to continue interview: ${msg}`);
      }
      
      if (phase === Phase.LOADING_REPORT) {
        // ERROR LOGGING & GRACEFUL FALLBACK
        try {
          const timestamp = new Date().toISOString();
          const studentId = user?.uid || null;
          console.error("[REPORT ERROR] Logging to Firestore:", {
            timestamp,
            studentId,
            status: error.status || null,
            rawText: error.rawText || null,
            errorMessage: msg
          });
          
          await addDoc(collection(db, "errorLogs"), {
            timestamp: serverTimestamp(),
            studentId,
            status: error.status || null,
            rawText: error.rawText || null,
            errorMessage: msg,
            context: 'generateReport'
          });
          
          // Save raw responses as fallback
          if (studentId) {
            await addDoc(collection(db, "rawInterviews"), {
              timestamp: serverTimestamp(),
              studentId,
              context: context,
              history: history,
              tabFocusEvents: tabFocusEvents
            });
          }
        } catch(logErr) {
          console.error("Failed to log error to Firestore", logErr);
        }
        
        setPhase(Phase.REPORT_ERROR);
      } else {
        setHistory(prev => prev.slice(0, -1)); // revert candidate message
        setPhase(Phase.INTERVIEW);
      }    } finally {
      setIsProcessing(false);
    }
  };

  const checkInterviewEligibilityAndStart = async (currentUser: FirebaseUser) => {
    setCheckingEligibility(true);
    try {
      if (!db) {
        setPhase(Phase.CONTEXT);
        return;
      }
      
      // 1. Fetch latest user doc for plan
      const userRef = doc(db, 'users', currentUser.uid);
      const userSnap = await getDoc(userRef);
      let plan = null;
      if (userSnap.exists()) {
        plan = userSnap.data().plan || null;
        setUserPlan(plan);
      } else {
        setUserPlan(null);
      }

      // 2. Fetch latest sessions count from firestore
      const sessionsRef = collection(db, "users", currentUser.uid, "sessions");
      const snapshot = await getDocs(query(sessionsRef));
      const firestoreCount = snapshot.size;

      // 3. Count local sessions in localStorage if any
      let localCount = 0;
      try {
        const localSessionsRaw = localStorage.getItem('skillsynth_local_sessions');
        if (localSessionsRaw) {
          const localSessions = JSON.parse(localSessionsRaw);
          localCount = Array.isArray(localSessions) ? localSessions.length : 0;
        }
      } catch (e) {
        console.warn("Failed to check local sessions count", e);
      }

      const totalSessions = firestoreCount + localCount;
      setUserSessionsCount(totalSessions);

      // Check eligibility: one interview is free, then Pro plan is required
      const hasProPlan = plan === 'monthly' || plan === 'six_month' || plan === 'annual';
      const isPrivilegedUser = currentUser.email === 'hemaramu99@gmail.com';

      if (totalSessions >= 1 && !hasProPlan && !isPrivilegedUser) {
        setShowProUpgradeModal(true);
      } else {
        setPhase(Phase.CONTEXT);
      }
    } catch (err) {
      console.error("Error checking eligibility:", err);
      alert("Unable to verify subscription status. Please try again.");
    } finally {
      setCheckingEligibility(false);
    }
  };

  const handleAnswerSubmit = async (audioData?: { base64: string, mimeType: string }, textData?: string) => {
    if (!audioData && !textData?.trim()) return;
    
    const candidateMessage: InterviewMessage = { 
      role: 'candidate', 
      text: textData || '(Processing audio...)', 
      timestamp: Date.now() 
    };
    
    const newHistory = [...history, candidateMessage];
    setHistory(newHistory);
    setIsProcessing(true);

    try {
      let finalHistory = newHistory;
      const isLeadershipRound = context.interviewType && context.interviewType === "Leadership Round";
      const totalQuestionsCount = isLeadershipRound ? 8 : 5;
      const isLastQuestion = questionCount >= (totalQuestionsCount - 1);

      if (audioData) {
        const response = await getNextInterviewQuestion(context, newHistory, summary, questionCount, audioData, textData, studentReg);
        candidateMessage.text = response.transcription || textData || '(Audio transcription empty)';
        finalHistory = [...history, candidateMessage];
        
        if (response.coaching) {
          setLastCoaching(response.coaching);
        }

        if (isLastQuestion) {
          setHistory(finalHistory);
          setSummary(response.summary || summary);
        } else {
          setCurrentQuestion(response.question);
          setSummary(response.summary || summary);
          const interviewerMessageList: InterviewMessage = { 
            role: 'interviewer', 
            text: response.question, 
            timestamp: Date.now() 
          };
          if (response.coaching) {
            interviewerMessageList.coaching = response.coaching;
          }
          finalHistory.push(interviewerMessageList);
          setHistory(finalHistory);
          setQuestionCount(prev => prev + 1);
        }
      } else {
        if (!isLastQuestion) {
          const response = await getNextInterviewQuestion(context, newHistory, summary, questionCount, undefined, textData, studentReg);
          setCurrentQuestion(response.question);
          setSummary(response.summary || summary);
          
          if (response.coaching) {
            setLastCoaching(response.coaching);
          }

          const interviewerMessageList: InterviewMessage = { 
            role: 'interviewer', 
            text: response.question, 
            timestamp: Date.now() 
          };
          if (response.coaching) {
            interviewerMessageList.coaching = response.coaching;
          }
          finalHistory.push(interviewerMessageList);
          setHistory(finalHistory);
          setQuestionCount(prev => prev + 1);
        }
      }

      if (isLastQuestion) {
        setPhase(Phase.LOADING_REPORT);
        const bodyLangResults = stopAnalysis();
        const { jobId } = await enqueueReport(context, finalHistory, tabFocusEvents, user?.uid, studentReg);
        setReportJobId(jobId);
        setReportJobStatus('queued');
        // Interview is finished — drop the resume checkpoint so a later reload
        // starts fresh instead of replaying a completed interview.
        clearInterviewCheckpoint();
        // We defer body language appending until the report is fetched.
        // Actually, we can store bodyLangResults in a state or ref so we can append it later,
        // or just pass it into enqueueReport if we change its signature. 
        // For simplicity, let's just append it to the job report when it comes back.
        // Let's store it temporarily on the window object or state.
        (window as any).__bodyLangResults = bodyLangResults;
      }
    } catch (error) {
      console.error(error);
      const msg = error instanceof Error ? error.message : "Please try again later.";
      if (msg.toLowerCase().includes("quota") || msg.toLowerCase().includes("429")) {
        alert("You have hit the Gemini API rate limit. Please wait a minute and submit again.");
      } else {
        alert(`Failed to continue interview: ${msg}`);
      }
      setHistory(prev => prev.slice(0, -1)); // revert candidate message
      setPhase(Phase.INTERVIEW);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExitAssessment = () => {
    stopRecording().catch(() => {});
    stopAnalysis();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    clearInterviewCheckpoint();
    try {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    } catch {}
    setPhase(Phase.LANDING);
    setIsJamMode(false);
    setQuestionCount(0);
    setHistory([]);
    setSummary('');
    setCurrentQuestion('');
    setSetupStep(1);
    setIsProcessing(false);
    setShowPlagiarismWarning(false);
    setIsTabLocked(false);
  };

  const handleBack = () => {
    if (phase === Phase.CONTEXT) {
      if (setupStep > 1) {
        setSetupStep(prev => prev - 1);
      } else {
        handleExitAssessment();
      }
    } else if (phase === Phase.REGISTRATION) {
      setPhase(Phase.CONTEXT);
    } else if (phase === Phase.INTERVIEW) {
      handleExitAssessment();
    } else if (phase === Phase.REPORT) {
      setPhase(Phase.LANDING);
      setReport(null);
      setQuestionCount(0);
      setHistory([]);
      setSummary('');
      setSetupStep(1);
      hasSavedReport.current = false;
      hasSavedStudentReport.current = false;
      hasSavedReportLocal.current = false;
    } else if (phase === Phase.PRIVACY || phase === Phase.TERMS || phase === Phase.REFUND || phase === Phase.CONTACT || phase === Phase.PRICING || phase === Phase.SHIPPING) {
      setPhase(Phase.LANDING);
    }
  };

  const handleExitJam = () => {
    setPhase(Phase.LANDING);
    setIsJamMode(false);
    setSetupStep(1);
    setJamTopic(null);
    setJamReport(null);
  };

  return (
    <div className={`min-h-[100dvh] w-full flex flex-col items-center justify-center p-4 md:p-8 overflow-x-hidden transition-colors duration-700 bg-[#F7F4ED] text-[#17191D] ${
      phase === Phase.INTERVIEW 
        ? 'lg:h-screen lg:overflow-hidden' 
        : ''
    }`}>
      <AnimatePresence>
        {phase !== Phase.LANDING && phase !== Phase.LOADING_REPORT && phase !== Phase.INTERVIEW && !(phase === Phase.CONTEXT && isJamMode) && (
          <motion.button
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            onClick={handleBack}
            className="fixed top-8 left-8 z-[60] p-3 bg-white rounded-full border border-slate-100 shadow-sm hover:bg-slate-50 transition-all text-slate-600 hover:text-indigo-600 group cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5 transition-transform group-hover:-translate-x-1" />
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {phase === Phase.LANDING && (
          <LandingPage
            onStart={() => {
              setIsJamMode(false);
              if (!user) {
                setPendingAction('start');
                login();
              } else {
                checkInterviewEligibilityAndStart(user);
              }
            }}
            onStartJam={() => {
              if (!user) {
                setPendingAction('jam');
                login();
              } else {
                startJamFlow(user);
              }
            }}
            setPhase={setPhase}
            dbPermissionError={dbPermissionError}
            onViewSampleReport={() => {
              // The sample DNA report is a static, read-only demo — no sign-in required.
              setReport(SAMPLE_DNA_REPORT);
              setPhase(Phase.REPORT);
            }}
          />
        )}
        
        {phase === Phase.CONTEXT && (
          <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-12 items-start mt-6">
            <div className="space-y-6 w-full max-w-md mx-auto lg:max-w-none">
              <div className="relative rounded-3xl overflow-hidden bg-slate-100 border border-slate-200 video-glow aspect-video flex items-center justify-center shadow-md">
                {cameraError ? (
                  <div className="text-center p-6 space-y-4 z-20">
                    <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center mx-auto">
                      <AlertCircle className="w-6 h-6 text-red-500" />
                    </div>
                    <p className="text-sm font-medium text-slate-700 ">{cameraError}</p>
                    <button 
                      onClick={() => setCameraRetryTrigger(prev => prev + 1)}
                      className="px-4 py-2 bg-slate-200 hover:bg-slate-300   text-slate-900  rounded-lg text-sm font-medium transition-colors"
                    >
                      Retry Camera
                    </button>
                  </div>
                ) : (
                  <video 
                    ref={setVideoRef} 
                    autoPlay 
                    muted 
                    playsInline 
                    className="w-full h-full object-cover mirror absolute inset-0"
                  />
                )}
                <div className="absolute top-4 left-4 glass px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-widest flex items-center gap-2 z-20">
                  <div className={`w-2 h-2 rounded-full animate-pulse ${cameraError ? 'bg-red-500' : 'bg-blue-500'}`} />
                  {cameraError ? 'Camera Error' : 'Camera Preview'}
                </div>
              </div>

              {/* Standard Roles Selector on Left Side if setupStep === 1 */}
              {setupStep === 1 && (
                <motion.div 
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-5 p-6 rounded-[2rem] border border-slate-200/40  bg-white/30  shadow-xs"
                >
                  <div className="relative flex py-2 items-center">
                    <div className="flex-grow border-t border-slate-200/60  font-medium"></div>
                    <span className="flex-shrink mx-4 text-[10px] font-bold uppercase tracking-widest text-slate-400 ">Or Select a Standard Role</span>
                    <div className="flex-grow border-t border-slate-200/60  font-medium"></div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-1">
                    {["Software Engineer", "Data Analyst", "Product Manager", "MBA / Business", "Sales / Marketing", "General Placement"].map((option) => {
                      const isSelected = context.goal === option;
                      return (
                        <button
                          key={option}
                          onClick={() => {
                            setContext({ ...context, goal: option });
                            setSetupStep(2);
                          }}
                          className={`flex items-center justify-between px-5 py-3.5 rounded-2xl border transition-all text-left group relative overflow-hidden ${
                            isSelected 
                              ? "border-indigo-650 bg-indigo-600   text-white  shadow-md scale-[1.01]" 
                              : "border-slate-200/60  bg-white/40  hover:bg-white  hover:border-slate-300  hover:shadow-xs"
                          }`}
                        >
                          {isSelected && (
                            <span className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-400" />
                          )}

                          <div className="flex items-center gap-2.5">
                            <span className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center transition-all ${
                              isSelected
                                ? 'border-white  bg-white '
                                : 'border-slate-300  bg-transparent'
                            }`}>
                              {isSelected && (
                                <span className="w-1 h-1 rounded-full bg-indigo-605 " />
                              )}
                            </span>
                            <span className={`font-semibold text-xs transition-colors ${
                              isSelected ? "text-white " : "text-slate-700  group-hover:text-slate-900 "
                            }`}>{option}</span>
                          </div>

                          <ChevronRight className={`w-3.5 h-3.5 transition-transform group-hover:translate-x-1 ${
                            isSelected ? "text-white/85 " : "text-slate-400 group-hover:text-slate-650 "
                          }`} />
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </div>
            <ContextCollection 
              context={context} 
              setContext={setContext} 
              onComplete={() => setPhase(Phase.REGISTRATION)}
              isProcessing={isProcessing}
              step={setupStep}
              setStep={setSetupStep}
              isJamMode={isJamMode}
              onExit={isJamMode ? handleExitJam : handleExitAssessment}
            />
          </div>
        )}

        {phase === Phase.REGISTRATION && (
          <StudentRegistration
            onBack={() => setPhase(Phase.CONTEXT)}
            onSubmit={async (regData) => {
              try {
                localStorage.setItem('student_reg', JSON.stringify(regData));
                setStudentReg(regData);
                await handleStartInterview();
              } catch (err) {
                console.error("Failed to transition into the interview: ", err);
              }
            }}
            isProcessing={isProcessing}
          />
        )}
        
        {phase === Phase.INTERVIEW && (
          <>
            <InterviewRoom 
              studentReg={studentReg}
              videoRef={setVideoRef}
              currentQuestion={currentQuestion}
              isRecording={isRecording}
              isProcessing={isProcessing}
              startRecording={() => startRecording(streamRef.current)}
              stopRecording={stopRecording}
              onSubmit={handleAnswerSubmit}
              onExit={handleExitAssessment}
              history={history}
              questionCount={questionCount + 1}
              totalQuestions={
                context.interviewType && context.interviewType === "Leadership Round"
                  ? 8
                  : 5
              }
              cameraError={cameraError}
              liveMetrics={liveMetrics}
              isSupported={isSupported}
              lastCoaching={lastCoaching}
              isSoftSkills={
                !!(context.interviewType && (
                  context.interviewType.includes("Soft Skills") || 
                  context.interviewType.includes("🌟 Soft Skills") ||
                  context.interviewType.includes("Development")
                ))
              }
            />
            
            {/* Real-time Plagiarism & Tab-Switching Warning Notification Overlay */}
            <AnimatePresence>
              {showPlagiarismWarning && (
                <motion.div
                  initial={{ opacity: 0, y: -50, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -50, scale: 0.95 }}
                  className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] w-full max-w-lg px-4"
                >
                  <div className="bg-red-500 text-white rounded-2xl shadow-[0_10px_35px_rgba(239,68,68,0.45)] border border-red-400 p-5 flex items-start gap-4">
                    <div className="p-3 bg-white/10 rounded-xl mt-0.5">
                      <AlertCircle className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <h4 className="font-bold text-base tracking-tight">Security Focus Loss Warning</h4>
                      <p className="text-sm text-red-100 leading-relaxed">
                        Tab switch or window focus loss was detected. Focus loss attempts are permanently saved in your credential integrity audit report as a compliance trigger. 
                        <strong> Return to the window to prevent scoring degradation.</strong>
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Strict Full Screen Proctoring Lock Blocker Overlay */}
            <AnimatePresence>
              {isTabLocked && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 bg-slate-950/95 backdrop-blur-md z-[200] flex items-center justify-center p-6 select-none"
                >
                  <motion.div
                    initial={{ scale: 0.9, y: 20 }}
                    animate={{ scale: 1, y: 0 }}
                    exit={{ scale: 0.9, y: 20 }}
                    className="max-w-xl w-full bg-slate-900 border border-red-500/30 rounded-[2.5rem] p-8 md:p-10 shadow-[0_30px_100px_rgba(239,68,68,0.25)] text-center space-y-8 relative overflow-hidden"
                  >
                    {/* Glowing background details */}
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-72 h-72 bg-gradient-to-b from-red-500/10 to-transparent blur-3xl pointer-events-none rounded-full" />
                    
                    <div className="flex justify-center">
                      <div className="relative">
                        <div className="absolute inset-0 bg-red-500/30 rounded-3xl blur-xl animate-pulse" />
                        <div className="relative p-6 bg-red-500/10 border border-red-500/30 rounded-3xl text-red-500">
                          <Shield className="w-12 h-12 stroke-[1.5]" />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-xs font-mono font-bold tracking-widest text-red-400 uppercase">
                        Protocol Out of Bounds
                      </div>
                      <h3 className="text-3xl font-black text-white tracking-tight">
                        INTEGRITY SCREEN BLOCK
                      </h3>
                      <p className="text-slate-400 text-sm leading-relaxed max-w-md mx-auto">
                        This session is now locked. You exited the secure interview browser environment, resized your viewport, or toggled to another application.
                      </p>
                    </div>

                    <div className="bg-slate-950/50 rounded-2xl border border-slate-800 p-4 text-xs font-mono text-slate-500 space-y-2 text-left">
                      <div className="flex justify-between border-b border-slate-800 pb-2 text-red-400">
                        <span>INCIDENT RECORDED:</span>
                        <span className="font-bold">TRUE</span>
                      </div>
                      <div className="flex justify-between">
                        <span>VIOLATION INDEX:</span>
                        <span className="text-slate-300 font-bold">-{tabFocusEvents.length * 20}% AUTHENTICITY</span>
                      </div>
                      <div className="flex justify-between">
                        <span>FAILSTAGE LEVEL:</span>
                        <span className="text-slate-300">STAGE_{questionCount + 1}</span>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <button
                        onClick={async () => {
                          try {
                            const docEl = document.documentElement;
                            if (docEl.requestFullscreen) {
                              await docEl.requestFullscreen();
                            }
                          } catch (err) {
                            console.warn("Fullscreen toggle failed during unlock UI trigger:", err);
                          }
                          setIsTabLocked(false);
                        }}
                        className="w-full py-4 px-6 rounded-2xl bg-red-500 hover:bg-red-600 active:bg-red-700 text-white font-bold transition duration-200 shadow-lg shadow-red-500/25 flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Maximize2 className="w-4 h-4" />
                        Re-validate Focus and Secure Fullscreen
                      </button>
                      
                      <div className="text-[10px] text-slate-500 font-mono">
                        Attempts to bypass secure elements are logged and penalize metrics instantly.
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}

        {phase === Phase.JAM_ROOM && jamTopic && (
          <JamRoom
            context={context}
            jamTopic={jamTopic}
            videoRef={videoRef}
            onComplete={(report) => {
              setJamReport(report);
              setPhase(Phase.JAM_REPORT);
            }}
          />
        )}

        {phase === Phase.JAM_REPORT && jamReport && (
          <ErrorBoundary>
            <JamReportView
              report={jamReport}
              onRestart={() => reStartJam()}
              onHome={() => setPhase(Phase.LANDING)}
            />
          </ErrorBoundary>
        )}

        {phase === Phase.REPORT_ERROR && (
          <div className="flex flex-col items-center justify-center min-h-[50vh] text-center p-8 bg-slate-900 rounded-xl border border-slate-800">
            <AlertCircle className="w-16 h-16 text-red-400 mb-6" />
            <h2 className="text-2xl font-semibold text-white mb-4">We couldn't finish your report</h2>
            <p className="text-slate-400 mb-8 max-w-md">
              The AI evaluator didn't respond in time — usually a brief network or capacity hiccup. Your interview answers are safely saved, so you won't have to redo it. Tap below to regenerate the report.
            </p>
            <button 
              onClick={async () => {
                try {
                  setPhase(Phase.LOADING_REPORT);
                  setIsProcessing(true);
                  const { jobId } = await enqueueReport(context, history, tabFocusEvents, user?.uid, studentReg);
                  setReportJobId(jobId);
                  setReportJobStatus('queued');
                } catch(err: any) {
                  console.error(err);
                  setPhase(Phase.REPORT_ERROR);
                  setIsProcessing(false);
                }
              }}
              className="px-8 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg flex items-center justify-center transition-all shadow-lg hover:shadow-indigo-500/20"
            >
              <RefreshCcw className="w-5 h-5 mr-2" />
              Regenerate my report
            </button>
          </div>
        )}

        {phase === Phase.LOADING_REPORT && (
          <LoadingReportPhase status={reportJobStatus} />
        )}
        
        {phase === Phase.REPORT && report && (
          <React.Suspense fallback={<div className="min-h-screen flex items-center justify-center text-white"><RefreshCcw className="w-8 h-8 animate-spin" /></div>}>
            <ErrorBoundary>
              <ReportPage
                report={report}
                onRestart={() => window.location.reload()}
                sessions={sessions}
                sessionsLoading={sessionsLoading}
                onLogin={() => signInWithPopup(auth, googleProvider).catch((error: any) => {
                  if (error.code === 'auth/unauthorized-domain') {
                    setAuthError('auth/unauthorized-domain');
                  } else {
                    console.warn("Auth popup error in Report: ", error);
                    setAuthError(error.code || error.message || 'unknown');
                  }
                })}
                studentReg={studentReg}
                dbPermissionError={dbPermissionError}
              />
            </ErrorBoundary>
          </React.Suspense>
        )}

        {phase === Phase.PRIVACY && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="w-full">
            <PrivacyPolicy setPhase={setPhase} />
          </motion.div>
        )}
        
        {phase === Phase.TERMS && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="w-full">
            <TermsOfService setPhase={setPhase} />
          </motion.div>
        )}
        
        {phase === Phase.REFUND && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="w-full">
            <RefundPolicy setPhase={setPhase} />
          </motion.div>
        )}
        
        {phase === Phase.CONTACT && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="w-full">
            <ContactUs setPhase={setPhase} />
          </motion.div>
        )}

        {phase === Phase.SHIPPING && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="w-full">
            <ShippingPolicy setPhase={setPhase} />
          </motion.div>
        )}

        {phase === Phase.PRICING && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="w-full">
            <Pricing setPhase={setPhase} Phase={Phase} db={db} />
          </motion.div>
        )}

      </AnimatePresence>

      {checkingEligibility && (
        <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-white/80  backdrop-blur-md">
          <div className="text-center space-y-4 p-8 bg-white  rounded-3xl shadow-2xl border border-slate-100  max-w-sm mx-auto">
            <Loader2 className="w-12 h-12 animate-spin text-indigo-600  mx-auto" />
            <h3 className="text-lg font-extrabold text-slate-900 ">Verifying Account Status</h3>
            <p className="text-xs text-slate-500  leading-relaxed font-medium">Checking your subscription plans and previous interview assessment limits...</p>
          </div>
        </div>
      )}

      {/* Floating Theme Toggle in a corner (Bottom-Right) */}

      {authError && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[1000] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white  border border-slate-200  rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl relative overflow-hidden text-left"
          >
            <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/10  rounded-full blur-2xl pointer-events-none" />
            <div className="space-y-6 relative z-10">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-indigo-50  text-indigo-600  rounded-xl flex items-center justify-center shrink-0 shadow-sm">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m0-10.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.75c0 5.592 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.57-.598-3.75h-.152c-3.196 0-6.1-1.249-8.25-3.286Zm0 13.036h.008v.008H12v-.008Z" />
                  </svg>
                </div>
                <div className="space-y-1">
                  <h3 className="text-xl font-bold text-slate-900 ">Authorized Domain Required</h3>
                  <p className="text-xs text-orange-500 font-semibold uppercase tracking-wider font-mono">Firebase ID: {authError}</p>
                </div>
              </div>

              <div className="space-y-4 text-sm text-slate-600  leading-relaxed">
                <p>
                  Your current deployment is running on a secure domain that isn't authorized in your Firebase project <strong>skilsynth</strong> yet.
                </p>
                
                <div className="bg-slate-50  rounded-2xl p-4 border border-slate-100  space-y-3">
                  <span className="text-[10px] uppercase font-bold text-slate-400  tracking-wider">How to enable login:</span>
                  <ol className="list-decimal pl-4 text-xs space-y-1.5 text-slate-500 ">
                    <li>Open your <strong>Firebase Console</strong> for project <code>skilsynth</code>.</li>
                    <li>Go to <strong>Authentication</strong> &rarr; <strong>Settings</strong> tab.</li>
                    <li>Find the <strong>Authorized domains</strong> section.</li>
                    <li>Click <strong>Add domain</strong> and paste our app URL:</li>
                  </ol>
                  <div className="flex items-center gap-2 bg-white  px-3 py-2 rounded-lg border border-slate-200 ">
                    <span className="text-xs font-mono select-all text-indigo-600  break-all">{window.location.hostname}</span>
                    <button 
                      onClick={() => {
                        navigator.clipboard.writeText(window.location.hostname);
                      }} 
                      className="text-[10px] font-semibold text-slate-500 hover:text-indigo-600  ml-auto flex items-center justify-center gap-1 cursor-pointer hover:bg-slate-50  px-2 py-1 rounded"
                    >
                      Copy
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-400">
                  💡 <strong>Proctor Fallback:</strong> You can fully evaluate and complete the proctored interview arena <strong>without</strong> authenticating! Close this instruction block and click <strong>Get Started</strong>.
                </p>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => setAuthError(null)}
                  className="w-full py-3 bg-slate-900 hover:bg-slate-800   text-white rounded-xl text-sm font-semibold transition-colors shadow-md cursor-pointer text-center"
                >
                  Close and Continue
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Pro Upgrade Modal */}
      <AnimatePresence>
        {showProUpgradeModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm cursor-pointer"
              onClick={() => setShowProUpgradeModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white  rounded-3xl p-8 shadow-2xl border border-slate-200  text-center space-y-6"
            >
              <div className="w-16 h-16 bg-indigo-50  rounded-2xl flex items-center justify-center mx-auto text-indigo-600 shadow-sm border border-indigo-100 ">
                <Star className="w-8 h-8 fill-indigo-600 text-indigo-600" />
              </div>
              
              <div className="space-y-2">
                <h3 className="text-2xl font-black text-slate-900  tracking-tight">
                  Free Limit Reached
                </h3>
                <p className="text-slate-500  text-sm leading-relaxed max-w-sm mx-auto">
                  You have completed your free mock interview assessment! To take another interview and unlock continuous AI coaching and premium reports, upgrade to Pro.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-4">
                <button
                  onClick={() => setShowProUpgradeModal(false)}
                  className="px-4 py-3 bg-slate-100 hover:bg-slate-200   text-slate-700  rounded-xl font-bold transition-colors cursor-pointer"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    setShowProUpgradeModal(false);
                    setPhase(Phase.PRICING);
                  }}
                  className="px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold transition-all shadow-md shadow-indigo-200  hover:-translate-y-0.5 cursor-pointer"
                >
                  Upgrade to Pro
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Scorecard Metric Progress Bars - React State Mount-Triggered Left-to-Right Fill Animation
const ScorecardMetricBars: React.FC = () => {
  const [scorecardAnimated, setScorecardAnimated] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setScorecardAnimated(true);
    }, 200);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="space-y-2 sm:space-y-2.5 lg:space-y-3.5 font-['Inter',sans-serif]">
      <div>
        <div className="flex justify-between items-center text-[13px] sm:text-[13.5px] mb-1 font-['Inter',sans-serif]">
          <span className="font-extrabold text-[#111111]" style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, color: '#111111' }}>Communication Quality</span>
          <span className="font-extrabold text-[#111111]" style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, color: '#111111' }}>84%</span>
        </div>
        <div className="h-1.5 sm:h-2 w-full bg-[#E8E0D3] rounded-full overflow-hidden p-0.5">
          <div 
            style={{ 
              width: scorecardAnimated ? '84%' : '0%',
              transition: 'width 2200ms cubic-bezier(0.22, 1, 0.36, 1)',
              transitionDelay: '0ms',
              willChange: 'width'
            }}
            className="h-full bg-[#8A5525] rounded-full shadow-xs" 
          />
        </div>
      </div>
      <div>
        <div className="flex justify-between items-center text-[13px] sm:text-[13.5px] mb-1 font-['Inter',sans-serif]">
          <span className="font-extrabold text-[#111111]" style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, color: '#111111' }}>Leadership Capability</span>
          <span className="font-extrabold text-[#111111]" style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, color: '#111111' }}>89%</span>
        </div>
        <div className="h-1.5 sm:h-2 w-full bg-[#E8E0D3] rounded-full overflow-hidden p-0.5">
          <div 
            style={{ 
              width: scorecardAnimated ? '89%' : '0%',
              transition: 'width 2200ms cubic-bezier(0.22, 1, 0.36, 1)',
              transitionDelay: '350ms',
              willChange: 'width'
            }}
            className="h-full bg-[#8A5525] rounded-full shadow-xs" 
          />
        </div>
      </div>
      <div>
        <div className="flex justify-between items-center text-[13px] sm:text-[13.5px] mb-1 font-['Inter',sans-serif]">
          <span className="font-extrabold text-[#111111]" style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, color: '#111111' }}>Interview Readiness</span>
          <span className="font-extrabold text-[#111111]" style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, color: '#111111' }}>78%</span>
        </div>
        <div className="h-1.5 sm:h-2 w-full bg-[#E8E0D3] rounded-full overflow-hidden p-0.5">
          <div 
            style={{ 
              width: scorecardAnimated ? '78%' : '0%',
              transition: 'width 2200ms cubic-bezier(0.22, 1, 0.36, 1)',
              transitionDelay: '700ms',
              willChange: 'width'
            }}
            className="h-full bg-[#8A5525] rounded-full shadow-xs" 
          />
        </div>
      </div>
      <div>
        <div className="flex justify-between items-center text-[13px] sm:text-[13.5px] mb-1 font-['Inter',sans-serif]">
          <span className="font-extrabold text-[#111111]" style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, color: '#111111' }}>Technical Proficiency</span>
          <span className="font-extrabold text-[#111111]" style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, color: '#111111' }}>82%</span>
        </div>
        <div className="h-1.5 sm:h-2 w-full bg-[#E8E0D3] rounded-full overflow-hidden p-0.5">
          <div 
            style={{ 
              width: scorecardAnimated ? '82%' : '0%',
              transition: 'width 2200ms cubic-bezier(0.22, 1, 0.36, 1)',
              transitionDelay: '1050ms',
              willChange: 'width'
            }}
            className="h-full bg-[#8A5525] rounded-full shadow-xs" 
          />
        </div>
      </div>
    </div>
  );
};

function LandingPage({ onStart, onStartJam, onViewSampleReport, dbPermissionError, setPhase }: {
  onStart: () => void;
  onStartJam: () => void;
  onViewSampleReport: () => void;
  dbPermissionError?: boolean;
  setPhase: (phase: Phase) => void;
}) {
  const shouldReduceMotion = useReducedMotion();
  const user = useAuthStore((state) => state.user);
  const authLoading = useAuthStore((state) => state.authLoading);
  const onLogin = useAuthStore((state) => state.login);
  const onLogout = useAuthStore((state) => state.logout);
  const [activeHubTab, setActiveHubTab] = useState<'drill' | 'sample'>('drill');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [demoSubmitting, setDemoSubmitting] = useState(false);
  const [demoSubmitted, setDemoSubmitted] = useState(false);
  const [demoForm, setDemoForm] = useState({
    name: '',
    college: '',
    email: '',
    phone: '',
    studentsCount: '100-500',
    role: 'Placement Director'
  });

  // Mobile Ticker pause states (isolated to mobile touch/pointer interactions)
  const [isHIWTickerPaused, setIsHIWTickerPaused] = useState(false);
  const [isTestimonialsTickerPaused, setIsTestimonialsTickerPaused] = useState(false);


  // College Portal demo states
  const [activeCollegeTab, setActiveCollegeTab] = useState<'analytics' | 'skills' | 'dashboard' | 'insights' | 'analytics_preview'>('analytics_preview');
  const [selectedDepartment, setSelectedDepartment] = useState<'cse' | 'ece' | 'mech'>('cse');
  const [searchStudentQuery, setSearchStudentQuery] = useState('');

  // Sample Report Interactive states
  const [activeReportTab, setActiveReportTab] = useState<'communication' | 'leadership' | 'readiness' | 'recommendations'>('communication');
  const [expandedTip, setExpandedTip] = useState<number | null>(0);

  const getWhatsAppLink = () => {
    const text = `*New SkillSynth Demo Booking Request*\n\n` +
      `👤 *Name:* ${demoForm.name}\n` +
      `💼 *Designation:* ${demoForm.role}\n` +
      `🏫 *College:* ${demoForm.college}\n` +
      `📧 *Email:* ${demoForm.email}\n` +
      `📱 *Phone:* ${demoForm.phone}\n` +
      `🎓 *Cohort Size:* ${demoForm.studentsCount}`;
    return `https://wa.me/919182891289?text=${encodeURIComponent(text)}`;
  };

  const handleBookDemo = (e: React.FormEvent) => {
    e.preventDefault();
    setDemoSubmitting(true);
    // Simulate API submission
    setTimeout(() => {
      setDemoSubmitting(false);
      setDemoSubmitted(true);
      
      // Attempt to auto-redirect or open WhatsApp
      try {
        window.open(getWhatsAppLink(), '_blank', 'noopener,noreferrer');
      } catch (err) {
        console.warn("Popup blocked, fallback to interactive success screen button");
      }
    }, 1200);
  };

  const studentsMockData = [
    { name: "Ananya Sharma", dept: "CSE", score: 86, gap: "Vocal filler words ('uh', 'um')", status: 'Placement Ready' },
    { name: "Kabir Patel", dept: "ECE", score: 71, gap: "Dynamic Situational EQ", status: 'Needs Support' },
    { name: "Divya Naidu", dept: "CSE", score: 92, gap: "Volume Modulation", status: 'Super Ready (Placed)' },
    { name: "Harsh Vardhan", dept: "MECH", score: 63, gap: "STAR method structure", status: 'Needs Practice' },
    { name: "Sneha Reddy", dept: "CSE", score: 78, gap: "Speech pacing (too fast)", status: 'Placement Ready' }
  ];

  const filteredStudents = studentsMockData.filter(s => 
    s.name.toLowerCase().includes(searchStudentQuery.toLowerCase()) || 
    s.dept.toLowerCase().includes(searchStudentQuery.toLowerCase())
  );

  const skillGapsByDept = {
    cse: [
      { name: "Technical Structuring & STAR formatting", val: 92, status: "Advanced" },
      { name: "Speech Clarity & Filler Elimination", val: 78, status: "Moderate" },
      { name: "Pacing & Modulation control", val: 84, status: "Good" },
      { name: "Situational EQ under pressure", val: 79, status: "Moderate" },
      { name: "Career Alignment & Self Pitching", val: 81, status: "Good" }
    ],
    ece: [
      { name: "Technical Structuring & STAR formatting", val: 74, status: "Moderate" },
      { name: "Speech Clarity & Filler Elimination", val: 86, status: "Good" },
      { name: "Pacing & Modulation control", val: 89, status: "Advanced" },
      { name: "Situational EQ under pressure", val: 80, status: "Good" },
      { name: "Career Alignment & Self Pitching", val: 71, status: "Moderate" }
    ],
    mech: [
      { name: "Technical Structuring & STAR formatting", val: 62, status: "Moderate" },
      { name: "Speech Clarity & Filler Elimination", val: 89, status: "Advanced" },
      { name: "Pacing & Modulation control", val: 91, status: "Advanced" },
      { name: "Situational EQ under pressure", val: 85, status: "Good" },
    ]
  };

  // Phase 3: Upward Count-Up Metric Number Component
  const CountUpNumber = ({ target, duration = 1.2 }: { target: number; duration?: number }) => {
    const [num, setNum] = useState(0);
    const [hasAnimated, setHasAnimated] = useState(false);

    return (
      <motion.span
        onViewportEnter={() => {
          if (hasAnimated) return;
          setHasAnimated(true);
          let start = 0;
          const end = target;
          const totalFrames = Math.round(duration * 60);
          let frame = 0;
          const timer = setInterval(() => {
            frame++;
            const progress = frame / totalFrames;
            const easeOut = 1 - Math.pow(1 - progress, 3);
            setNum(Math.round(end * easeOut));
            if (frame >= totalFrames) {
              clearInterval(timer);
              setNum(end);
            }
          }, 1000 / 60);
        }}
        viewport={{ once: true }}
      >
        {hasAnimated ? num : 0}
      </motion.span>
    );
  };

  // Global Light / Dark Theme State with persistence
  // Phase 1: Navigation & Hero 3D Parallax Motion Hooks
  const [isScrolled, setIsScrolled] = useState(false);
  const [isNavbarVisible, setIsNavbarVisible] = useState(true);
  // Phase 2: How It Works — Hover pause via native mouseenter/mouseleave on the actual card element
  const [hoveredStepIndex, setHoveredStepIndex] = useState<number | null>(null);
  const stepCardRef0 = useRef<HTMLDivElement>(null);
  const stepCardRef1 = useRef<HTMLDivElement>(null);
  const stepCardRef2 = useRef<HTMLDivElement>(null);
  const stepCardRef3 = useRef<HTMLDivElement>(null);
  const stepCardRefs = [stepCardRef0, stepCardRef1, stepCardRef2, stepCardRef3];

  // Testimonials — Hover pause via native mouseenter/mouseleave on the actual card element
  const [hoveredTestimonialIndex, setHoveredTestimonialIndex] = useState<number | null>(null);
  const testCardRef0 = useRef<HTMLDivElement>(null);
  const testCardRef1 = useRef<HTMLDivElement>(null);
  const testCardRef2 = useRef<HTMLDivElement>(null);
  const testCardRef3 = useRef<HTMLDivElement>(null);
  const testCardRef4 = useRef<HTMLDivElement>(null);
  const testCardRef5 = useRef<HTMLDivElement>(null);
  const testimonialCardRefs = [testCardRef0, testCardRef1, testCardRef2, testCardRef3, testCardRef4, testCardRef5];

  // Boolean refs read by the rAF loop — no React re-render overhead on every frame
  const isCardHoveredRef = useRef(false);
  const isTestimonialHoveredRef = useRef(false);

  // Attach native mouseenter/mouseleave DIRECTLY to each card's DOM node.
  // The hitbox is exactly the card element — parent containers are NOT involved.
  useEffect(() => {
    const cleanups: (() => void)[] = [];

    stepCardRefs.forEach((ref, idx) => {
      const el = ref.current;
      if (!el) return;
      const onEnter = () => { isCardHoveredRef.current = true;  setHoveredStepIndex(idx); };
      const onLeave = () => { isCardHoveredRef.current = false; setHoveredStepIndex(null); };
      el.addEventListener('mouseenter', onEnter);
      el.addEventListener('mouseleave', onLeave);
      cleanups.push(() => {
        el.removeEventListener('mouseenter', onEnter);
        el.removeEventListener('mouseleave', onLeave);
      });
    });

    return () => cleanups.forEach((fn) => fn());
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const cleanups: (() => void)[] = [];

    testimonialCardRefs.forEach((ref, idx) => {
      const el = ref.current;
      if (!el) return;
      const onEnter = () => { isTestimonialHoveredRef.current = true;  setHoveredTestimonialIndex(idx); };
      const onLeave = () => { isTestimonialHoveredRef.current = false; setHoveredTestimonialIndex(null); };
      el.addEventListener('mouseenter', onEnter);
      el.addEventListener('mouseleave', onLeave);
      cleanups.push(() => {
        el.removeEventListener('mouseenter', onEnter);
        el.removeEventListener('mouseleave', onLeave);
      });
    });

    return () => cleanups.forEach((fn) => fn());
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Phase 2: 3D Elliptical Orbit Cover Flow Engine (ONE Shared Progress MotionValue) - Desktop & Tablet
  const sharedProgress = useMotionValue(0);
  const progressRef = useRef(0);

  useEffect(() => {
    let animFrameId: number;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      // Pauses when cursor is hovered on desktop
      if (!isCardHoveredRef.current) {
        progressRef.current = (progressRef.current + dt * (1 / 26)) % 1;
        sharedProgress.set(progressRef.current);
      }

      animFrameId = requestAnimationFrame(loop);
    };

    animFrameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animFrameId);
  }, [sharedProgress]);

  // Card 01-04 3D Orbital Trajectory Transforms (90-degree phase separation) - Desktop
  const cardTransforms = [0, 1, 2, 3].map((idx) => {
    const phaseOffset = idx * (Math.PI / 2);
    
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const x = useTransform(sharedProgress, (t) => {
      const theta = 2 * Math.PI * t + phaseOffset;
      return Math.sin(theta) * 310;
    });

    // eslint-disable-next-line react-hooks/rules-of-hooks
    const z = useTransform(sharedProgress, (t) => {
      const theta = 2 * Math.PI * t + phaseOffset;
      return Math.cos(theta) * 125;
    });

    // eslint-disable-next-line react-hooks/rules-of-hooks
    const rotateY = useTransform(sharedProgress, (t) => {
      const theta = 2 * Math.PI * t + phaseOffset;
      return -Math.sin(theta) * 12;
    });

    // eslint-disable-next-line react-hooks/rules-of-hooks
    const scale = useTransform(sharedProgress, (t) => {
      const theta = 2 * Math.PI * t + phaseOffset;
      const zVal = Math.cos(theta) * 125;
      return 0.88 + 0.12 * ((zVal + 125) / 250);
    });

    // eslint-disable-next-line react-hooks/rules-of-hooks
    const opacity = useTransform(sharedProgress, (t) => {
      const theta = 2 * Math.PI * t + phaseOffset;
      const zVal = Math.cos(theta) * 125;
      return 0.65 + 0.35 * ((zVal + 125) / 250);
    });

    // eslint-disable-next-line react-hooks/rules-of-hooks
    const zIndex = useTransform(sharedProgress, (t) => {
      const theta = 2 * Math.PI * t + phaseOffset;
      const zVal = Math.cos(theta) * 125;
      return Math.round(zVal + 200);
    });

    return { x, z, rotateY, scale, opacity, zIndex };
  });

  // Success Stories / Testimonials: Phase-2 Style 3D Elliptical Orbit Cover Flow Engine (6 Cards) - Desktop & Tablet
  const testimonialProgress = useMotionValue(0);
  const testimonialProgressRef = useRef(0);

  useEffect(() => {
    let animFrameId: number;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      // Pauses when cursor is hovered on desktop
      if (!isTestimonialHoveredRef.current) {
        testimonialProgressRef.current = (testimonialProgressRef.current + dt * (1 / 22)) % 1;
        testimonialProgress.set(testimonialProgressRef.current);
      }

      animFrameId = requestAnimationFrame(loop);
    };

    animFrameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animFrameId);
  }, [testimonialProgress]);

  // 6 Testimonial Cards 3D Orbital Trajectory Transforms (60-degree phase separation) - Desktop
  const testimonialCardTransforms = [0, 1, 2, 3, 4, 5].map((idx) => {
    const phaseOffset = idx * (Math.PI / 3);

    // eslint-disable-next-line react-hooks/rules-of-hooks
    const x = useTransform(testimonialProgress, (t) => {
      const theta = 2 * Math.PI * t + phaseOffset;
      return Math.sin(theta) * 370;
    });

    // eslint-disable-next-line react-hooks/rules-of-hooks
    const z = useTransform(testimonialProgress, (t) => {
      const theta = 2 * Math.PI * t + phaseOffset;
      return Math.cos(theta) * 160;
    });

    // eslint-disable-next-line react-hooks/rules-of-hooks
    const rotateY = useTransform(testimonialProgress, (t) => {
      const theta = 2 * Math.PI * t + phaseOffset;
      return -Math.sin(theta) * 26;
    });

    // eslint-disable-next-line react-hooks/rules-of-hooks
    const scale = useTransform(testimonialProgress, (t) => {
      const theta = 2 * Math.PI * t + phaseOffset;
      const zVal = Math.cos(theta) * 160;
      return 0.84 + 0.16 * ((zVal + 160) / 320);
    });

    // eslint-disable-next-line react-hooks/rules-of-hooks
    const opacity = useTransform(testimonialProgress, (t) => {
      const theta = 2 * Math.PI * t + phaseOffset;
      const zVal = Math.cos(theta) * 160;
      return 0.45 + 0.55 * ((zVal + 160) / 320);
    });

    // eslint-disable-next-line react-hooks/rules-of-hooks
    const zIndex = useTransform(testimonialProgress, (t) => {
      const theta = 2 * Math.PI * t + phaseOffset;
      const zVal = Math.cos(theta) * 160;
      return Math.round(zVal + 200);
    });

    return { x, z, rotateY, scale, opacity, zIndex };
  });


  // Phase 3: Career DNA Report 3D Perspective Mouse Tracking (Restrained Apple-Style 0 Blur)
  const rawReportMouseX = useMotionValue(0);
  const rawReportMouseY = useMotionValue(0);
  const reportSpringConfig = { damping: 50, stiffness: 50, mass: 1 };
  const reportMouseX = useSpring(rawReportMouseX, reportSpringConfig);
  const reportMouseY = useSpring(rawReportMouseY, reportSpringConfig);

  // Baseline viewing angle: Y = -8deg, X = 2deg. Mouse tilt max ±3deg Y, ±2deg X.
  const monitorTiltX = useTransform(reportMouseY, [-0.5, 0.5], [4, 0]);      // 2deg baseline ± 2deg
  const monitorTiltY = useTransform(reportMouseX, [-0.5, 0.5], [-11, -5]);   // -8deg baseline ± 3deg
  const monitorShiftX = useTransform(reportMouseX, [-0.5, 0.5], [4, -4]);
  const monitorShiftY = useTransform(reportMouseY, [-0.5, 0.5], [3, -3]);

  // Differential Z-Space Holographic Scorecard Parallax
  const floatingShiftX = useTransform(reportMouseX, [-0.5, 0.5], [10, -10]);
  const floatingShiftY = useTransform(reportMouseY, [-0.5, 0.5], [8, -8]);

  const handleReportMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    rawReportMouseX.set(x);
    rawReportMouseY.set(y);
  };

  const handleReportMouseLeave = () => {
    rawReportMouseX.set(0);
    rawReportMouseY.set(0);
  };

  useEffect(() => {
    let lastScrollY = window.scrollY;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      setIsScrolled(currentScrollY > 10);

      // Always show navbar at the very top of the page
      if (currentScrollY <= 0) {
        setIsNavbarVisible(true);
        lastScrollY = 0;
        return;
      }

      const diff = currentScrollY - lastScrollY;

      // Scrolling DOWN: detect small 10px delta -> hide immediately
      if (diff > 10) {
        setIsNavbarVisible(false);
        lastScrollY = currentScrollY;
      } 
      // Scrolling UP: detect small 10px delta -> show immediately
      else if (diff < -10) {
        setIsNavbarVisible(true);
        lastScrollY = currentScrollY;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"]
  });
  const heroOpacity = useTransform(heroScrollProgress, [0, 0.8, 1], [1, 0.9, 0]);
  const heroScale = useTransform(heroScrollProgress, [0, 1], [1, 0.96]);
  const heroY = useTransform(heroScrollProgress, [0, 1], [0, 50]);

  // Controlled, ultra-subtle physics mouse tracking for premium Apple/Stripe depth
  const rawMouseX = useMotionValue(0);
  const rawMouseY = useMotionValue(0);

  const springConfig = { damping: 50, stiffness: 50, mass: 1 };
  const mouseX = useSpring(rawMouseX, springConfig);
  const mouseY = useSpring(rawMouseY, springConfig);

  // Background light glows move ultra-slowly (ambient depth)
  const bgX1 = useTransform(mouseX, [-0.5, 0.5], [-8, 8]);
  const bgY1 = useTransform(mouseY, [-0.5, 0.5], [-8, 8]);
  const bgX2 = useTransform(mouseX, [-0.5, 0.5], [6, -6]);
  const bgY2 = useTransform(mouseY, [-0.5, 0.5], [6, -6]);

  // Left Editorial Column moves only ~3px (extremely restrained)
  const heroContentX = useTransform(mouseX, [-0.5, 0.5], [-3.5, 3.5]);
  const heroContentY = useTransform(mouseY, [-0.5, 0.5], [-2.5, 2.5]);

  // Right Laptop Dashboard tilts only 2 degrees and moves ~4px
  const laptopTiltX = useTransform(mouseY, [-0.5, 0.5], [2, -2]);
  const laptopTiltY = useTransform(mouseX, [-0.5, 0.5], [-2.5, 2.5]);
  const laptopX = useTransform(mouseX, [-0.5, 0.5], [4, -4]);
  const laptopY = useTransform(mouseY, [-0.5, 0.5], [3, -3]);

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    rawMouseX.set(x);
    rawMouseY.set(y);
  };

  const handleHeroMouseLeave = () => {
    rawMouseX.set(0);
    rawMouseY.set(0);
  };

  return (
    <div className="w-full min-h-screen bg-[#F7F4ED] text-[#111111] font-['Inter',sans-serif] selection:bg-[#8A5525] selection:text-white relative transition-colors duration-500">
      
      {/* Navigation Header */}
      <div 
        style={{
          transform: isNavbarVisible ? 'translateY(0)' : 'translateY(-110%)',
          transition: 'transform 250ms ease',
          willChange: 'transform'
        }}
        className="fixed top-3 sm:top-3.5 left-0 right-0 z-50 pointer-events-none px-4 sm:px-6 lg:px-8 flex justify-center font-['Inter',sans-serif]"
      >
        <div className="w-full max-w-[1280px] xl:max-w-[1320px] flex flex-col gap-2">
          <nav 
            className={`w-full grid grid-cols-2 md:grid-cols-[1fr_auto_1fr] items-center rounded-[24px] border border-[rgba(80,55,30,0.14)] pointer-events-auto bg-[#F1EBDD]/95 backdrop-blur-md transition-all duration-500 ease-out ${
              isScrolled 
                ? 'h-[58px] sm:h-[60px] px-4 sm:px-5 shadow-[0_10px_30px_rgba(60,40,20,0.08)] border-[rgba(80,55,30,0.2)]' 
                : 'h-[62px] sm:h-[65px] lg:h-[66px] px-4 sm:px-5 lg:px-6 shadow-[0_6px_24px_rgba(60,40,20,0.05)]'
            }`}
          >
            {/* LEFT GROUP: Logo & Wordmark */}
            <div className="justify-self-start flex items-center">
              <a href="#" className="flex items-center gap-3 sm:gap-3.5 group">
                <motion.div 
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className="w-10 h-10 lg:w-10.5 lg:h-10.5 flex items-center justify-center bg-[#8A5525] text-white rounded-[12px] shadow-xs shrink-0"
                >
                  <Logo className="w-5.5 h-5.5 text-white" />
                </motion.div>
                <span className="text-[22px] sm:text-[24px] lg:text-[25px] font-bold tracking-tight text-[#111111] leading-none whitespace-nowrap font-['Inter',sans-serif]">
                  SkillSynth
                </span>
              </a>
            </div>
            
            {/* CENTER GROUP: Navigation Links — exact 48px gap, 64px from brand, 72px from profile */}
            <div className="justify-self-center hidden md:flex items-center" style={{ gap: '48px', marginLeft: '64px', marginRight: '72px' }}>
              <a 
                href="#how-it-works" 
                className="nav-link-earthy text-[14.5px] lg:text-[15px] font-bold text-[#111111] hover:text-[#8A5525] py-1 tracking-normal leading-none transition-colors whitespace-nowrap"
                style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, color: '#111111' }}
              >
                How It Works
              </a>
              <a 
                href="#career-dna" 
                className="nav-link-earthy text-[14.5px] lg:text-[15px] font-bold text-[#111111] hover:text-[#8A5525] py-1 tracking-normal leading-none transition-colors whitespace-nowrap"
                style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, color: '#111111' }}
              >
                Career DNA
              </a>
              <a 
                href="#practice-hub" 
                className="nav-link-earthy text-[14.5px] lg:text-[15px] font-bold text-[#111111] hover:text-[#8A5525] py-1 tracking-normal leading-none transition-colors whitespace-nowrap"
                style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, color: '#111111' }}
              >
                Practice Hub
              </a>
              <a 
                href="#for-colleges" 
                className="nav-link-earthy text-[14.5px] lg:text-[15px] font-bold text-[#111111] hover:text-[#8A5525] py-1 tracking-normal leading-none transition-colors whitespace-nowrap"
                style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, color: '#111111' }}
              >
                For Institutions
              </a>
              <button 
                onClick={() => user ? setPhase(Phase.PRICING) : onLogin()} 
                className="nav-link-earthy text-[14.5px] lg:text-[15px] font-bold text-[#111111] hover:text-[#8A5525] py-1 tracking-normal leading-none transition-colors cursor-pointer whitespace-nowrap"
                style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, color: '#111111' }}
              >
                Pricing
              </button>
            </div>

            {/* RIGHT GROUP: Login Action (105-115px x 42-45px) */}
            <div className="justify-self-end flex items-center gap-3">
              <div className="hidden md:flex items-center">
                {!authLoading && !user && (
                  <button 
                    onClick={onLogin} 
                    className="w-[102px] sm:w-[110px] lg:w-[115px] h-[42px] sm:h-[44px] rounded-[12px] lg:rounded-[13px] bg-[#8A5525] text-white hover:bg-[#72451E] text-[14px] sm:text-[14.5px] font-bold transition-all cursor-pointer whitespace-nowrap shadow-xs hover:shadow-sm leading-none flex items-center justify-center font-['Inter',sans-serif]"
                    style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700 }}
                  >
                    Log in
                  </button>
                )}
                {!authLoading && user && (
                  <div className="h-[42px] sm:h-[44px] px-3.5 rounded-[12px] lg:rounded-[13px] bg-[#E8E0D3] border border-[rgba(80,55,30,0.14)] flex items-center gap-2.5 text-[#111111] shadow-xs">
                    <span className="text-[13px] font-semibold max-w-[120px] truncate">{user.displayName || user.email}</span>
                    {user.photoURL && <img src={user.photoURL} alt="Profile" className="w-5.5 h-5.5 rounded-full border border-[rgba(80,55,30,0.14)]" />}
                    <button 
                       onClick={onLogout} 
                      className="p-1 rounded-lg text-[#8A5525] hover:text-rose-600 transition-colors cursor-pointer" 
                      title="Log out"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Mobile Hamburger menu button */}
              <motion.button 
                whileTap={{ scale: 0.92 }}
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="w-9 h-9 rounded-full border border-[rgba(80,55,30,0.14)] bg-[#E8E0D3] text-[#111111] hover:bg-[#8A5525] hover:text-white transition-all md:hidden flex items-center justify-center cursor-pointer pointer-events-auto shadow-xs"
                aria-label="Toggle menu"
              >
                {isMobileMenuOpen ? <X className="w-4.5 h-4.5" /> : <Menu className="w-4.5 h-4.5" />}
              </motion.button>
            </div>
          </nav>

          {/* Animated Mobile Nav Overlay */}
          <AnimatePresence>
            {isMobileMenuOpen && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.96, y: -10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: -10 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="w-full bg-[#F1EBDD] backdrop-blur-md rounded-[24px] p-6 border border-[rgba(80,55,30,0.14)] shadow-xl pointer-events-auto md:hidden flex flex-col gap-4 z-40"
              >
                <div className="flex justify-between items-center pb-2 border-b border-[rgba(80,55,30,0.14)]">
                  <div className="flex items-center gap-3">
                    <Logo className="w-6 h-6 text-[#8A5525]" />
                    <span className="text-xl font-semibold text-[#111111] font-['Inter',sans-serif]">SkillSynth</span>
                  </div>
                  <button 
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="p-1 rounded-full text-[#8A5525] hover:bg-[#E8E0D3]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="flex flex-col gap-3 py-2 font-['Inter',sans-serif]">
                  <a 
                    href="#how-it-works" 
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="text-base font-medium text-[#111111] hover:text-[#8A5525] py-1.5 border-b border-[rgba(80,55,30,0.14)]"
                  >
                    How It Works
                  </a>
                  <a 
                    href="#career-dna" 
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="text-base font-medium text-[#111111] hover:text-[#8A5525] py-1.5 border-b border-[rgba(80,55,30,0.14)]"
                  >
                    Career DNA
                  </a>
                  <a 
                    href="#practice-hub" 
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="text-base font-medium text-[#111111] hover:text-[#8A5525] py-1.5 border-b border-[rgba(80,55,30,0.14)]"
                  >
                    Practice Hub
                  </a>
                  <a 
                    href="#for-colleges" 
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="text-base font-medium text-[#111111] hover:text-[#8A5525] py-1.5 border-b border-[rgba(80,55,30,0.14)]"
                  >
                    For Institutions
                  </a>
                  <button 
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      user ? setPhase(Phase.PRICING) : onLogin();
                    }}
                    className="text-base font-medium text-left text-[#111111] hover:text-[#8A5525] py-1.5 border-b border-[rgba(80,55,30,0.14)]"
                  >
                    Pricing
                  </button>

                  {/* Mobile Navigation Auth Section */}
                  <div className="pt-2 flex flex-col gap-2">
                    {!authLoading && !user && (
                      <button 
                        onClick={() => {
                          setIsMobileMenuOpen(false);
                          onLogin();
                        }}
                        className="w-full h-[44px] rounded-[12px] bg-[#8A5525] text-white hover:bg-[#72451E] text-[14.5px] font-bold transition-all cursor-pointer whitespace-nowrap shadow-xs hover:shadow-sm leading-none flex items-center justify-center font-['Inter',sans-serif]"
                        style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700 }}
                      >
                        Log in
                      </button>
                    )}
                    {!authLoading && user && (
                      <div className="w-full h-[46px] px-3.5 rounded-[12px] bg-[#E8E0D3] border border-[rgba(80,55,30,0.14)] flex items-center justify-between text-[#111111] shadow-xs">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {user.photoURL && <img src={user.photoURL} alt="Profile" className="w-6 h-6 rounded-full border border-[rgba(80,55,30,0.14)] shrink-0" />}
                          <span className="text-[13px] font-semibold truncate max-w-[170px]">{user.displayName || user.email}</span>
                        </div>
                        <button 
                          onClick={() => {
                            setIsMobileMenuOpen(false);
                            onLogout();
                          }} 
                          className="p-1.5 rounded-lg text-[#8A5525] hover:text-rose-600 transition-colors cursor-pointer flex items-center gap-1 text-xs font-bold shrink-0" 
                          title="Log out"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Logout</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Hero Section - Production-Grade SaaS Layout & Editorial Proportions */}
      <section 
        className="relative pt-[58px] sm:pt-[64px] lg:pt-[70px] pb-3 sm:pb-4 lg:pb-5 overflow-hidden bg-[#F7F4ED] transition-colors duration-500 antialiased"
      >
        {/* Soft Organic Background Shapes */}
        <div 
          className="absolute top-4 left-1/2 -translate-x-1/2 w-[92%] max-w-[1200px] h-[500px] bg-gradient-to-b from-[#E8E0D3]/50 via-[#F1EBDD]/20 to-transparent rounded-full blur-3xl pointer-events-none -z-0" 
        />
        <div 
          className="absolute -top-20 right-10 w-[320px] h-[320px] bg-[#E8E0D3]/30 rounded-full blur-3xl pointer-events-none -z-0" 
        />

        <div className="relative z-10 max-w-[1280px] xl:max-w-[1320px] mx-auto px-6 sm:px-8 lg:px-10 xl:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-[1.02fr_0.98fr] gap-6 lg:gap-8 xl:gap-10 items-stretch">
            
            {/* Left Column: ~51% Text Engine & Editorial Content */}
            <div className="flex flex-col items-start text-left">
              
              {/* Editorial 5-Line Heading - Playfair Display Extrabold matching Reference */}
              <h1 
                className="text-[42px] sm:text-[50px] md:text-[56px] lg:text-[62px] xl:text-[68px] 2xl:text-[72px] font-extrabold tracking-tight text-[#111111] leading-[0.96] font-playfair text-left select-none"
                style={{ fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 800, color: '#111111' }}
              >
                <span>Know Your</span><br />
                <span>Employability</span><br />
                <span className="text-[#8A5525]" style={{ fontWeight: 800 }}>Before</span><br />
                <span className="text-[#8A5525]" style={{ fontWeight: 800 }}>Placements</span><br />
                <span>Do.</span>
              </h1>

              {/* Description Paragraph: Noticeably thicker Inter font-weight 700 */}
              <p 
                className="text-[17px] sm:text-[19px] lg:text-[20px] xl:text-[21px] font-bold text-[#111827] max-w-[750px] leading-[1.3] tracking-[-0.2px] font-inter text-left mt-3.5 sm:mt-4"
                style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, color: '#111827', lineHeight: 1.3 }}
              >
                SkillSynth helps students discover strengths, identify skill gaps, and improve interview readiness through AI-powered assessments.
              </p>

              {/* CTA Button Group - Structured 3-Row Grid with High Prominence font-weight: 800 */}
              <div className="w-full flex flex-col items-start gap-2.5 sm:gap-3 mt-4 sm:mt-5 font-['Inter',sans-serif]">
                {/* ROW 1: [ Take Assessment ] [ Practice JAM ] */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
                  {/* Primary CTA: Take Assessment */}
                  <motion.button 
                    whileHover={{ y: -2, scale: 1.015 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    onClick={onStart}
                    className="min-h-[48px] h-[48px] sm:h-[50px] px-7 sm:px-8 bg-[#111111] text-white rounded-[13px] font-extrabold text-[16.5px] sm:text-[17px] hover:bg-[#262626] transition-all duration-300 shadow-[0_6px_20px_rgba(17,17,17,0.22)] hover:shadow-[0_10px_28px_rgba(17,17,17,0.3)] flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap w-full sm:w-auto group font-['Inter',sans-serif]"
                    style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800 }}
                  >
                    <span>Take Assessment</span>
                    <ChevronRight className="w-4.5 h-4.5 text-white/90 transition-transform duration-300 group-hover:translate-x-1" />
                  </motion.button>

                  {/* Secondary CTA 1: Practice JAM */}
                  <motion.button 
                    whileHover={{ y: -1.5, scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    onClick={onStartJam}
                    className="min-h-[46px] h-[46px] sm:h-[48px] px-5 sm:px-6 bg-[#F1EBDD] border border-[rgba(80,55,30,0.18)] text-[#111111] hover:text-[#8A5525] hover:bg-[#E8E0D3] rounded-[13px] font-extrabold text-[15px] sm:text-[15.5px] transition-all duration-300 shadow-2xs hover:shadow-xs flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap w-full sm:w-auto font-['Inter',sans-serif]"
                    style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, color: '#111111' }}
                  >
                    <span>Practice JAM</span>
                  </motion.button>
                </div>

                {/* ROW 2: [ View Sample DNA Report ] [ Join Community ] */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
                  {/* Secondary CTA 2: View Sample DNA Report */}
                  <motion.button 
                    whileHover={{ y: -1.5, scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    onClick={onViewSampleReport}
                    className="min-h-[46px] h-[46px] sm:h-[48px] px-5 sm:px-6 bg-[#F1EBDD] border border-[rgba(80,55,30,0.18)] text-[#111111] hover:text-[#8A5525] hover:bg-[#E8E0D3] rounded-[13px] font-extrabold text-[15px] sm:text-[15.5px] transition-all duration-300 shadow-2xs hover:shadow-xs flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap w-full sm:w-auto font-['Inter',sans-serif]"
                    style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, color: '#111111' }}
                  >
                    <span>View Sample DNA Report</span>
                  </motion.button>

                  {/* Secondary CTA 3: Join Community */}
                  <motion.a 
                    whileHover={{ y: -1.5, scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    href="https://chat.whatsapp.com/Dm8joWhRlhK2ip3J6DMLwv" 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="min-h-[46px] h-[46px] sm:h-[48px] px-5 sm:px-6 bg-[#F1EBDD] border border-[rgba(80,55,30,0.18)] text-[#111111] hover:text-[#8A5525] hover:bg-[#E8E0D3] rounded-[13px] font-extrabold text-[15px] sm:text-[15.5px] transition-all duration-300 shadow-2xs hover:shadow-xs flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap w-full sm:w-auto font-['Inter',sans-serif]"
                    style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, color: '#111111' }}
                  >
                    <span>Join Community</span>
                  </motion.a>
                </div>

                {/* ROW 3: [ Book College Demo ] */}
                <div className="flex items-center w-full sm:w-auto">
                  <motion.button 
                    whileHover={{ y: -1.5, scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    onClick={() => setShowDemoModal(true)}
                    className="min-h-[46px] h-[46px] sm:h-[48px] px-5 sm:px-6 bg-[#F1EBDD] border border-[rgba(80,55,30,0.18)] text-[#111111] hover:text-[#8A5525] hover:bg-[#E8E0D3] rounded-[13px] font-extrabold text-[15px] sm:text-[15.5px] transition-all duration-300 shadow-2xs hover:shadow-xs flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap w-full sm:w-auto font-['Inter',sans-serif]"
                    style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, color: '#111111' }}
                  >
                    <span>Book College Demo</span>
                  </motion.button>
                </div>
              </div>

              {/* Statistics Section: Credibility Strip (2x2 Grid with Balanced Spacing) */}
              <div className="pt-3 sm:pt-3.5 mt-3 sm:mt-3.5 border-t border-[rgba(80,55,30,0.14)] font-['Inter',sans-serif] w-full">
                
                {/* Secondary Section Label: font-weight 800, tracking-0.1em */}
                <p 
                  className="text-[11.5px] sm:text-[12px] font-extrabold text-[#8A5525] uppercase tracking-[0.1em] leading-[1.2] mb-2 text-left font-['Inter',sans-serif]"
                  style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, letterSpacing: '0.1em' }}
                >
                  EMPOWERING CAMPUS READINESS
                </p>

                {/* 2-Column x 2-Row Grid: Balanced natural height */}
                <div className="grid grid-cols-2 gap-x-8 sm:gap-x-12 lg:gap-x-14 xl:gap-x-16 gap-y-2.5 sm:gap-y-3 w-full max-w-[520px] lg:max-w-[560px] text-left items-start font-['Inter',sans-serif]">
                  
                  {/* Row 1, Col 1: 500+ Students Assessed (font-weight 900 / 800) */}
                  <div className="flex flex-col items-start space-y-0.5 group cursor-default">
                    <p 
                      className="text-[22px] sm:text-[25px] lg:text-[27px] font-black text-[#111111] font-playfair tracking-tight group-hover:text-[#8A5525] transition-colors leading-none whitespace-nowrap"
                      style={{ fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 900, color: '#111111' }}
                    >
                      500+
                    </p>
                    <p 
                      className="text-[11.5px] sm:text-[12.5px] font-extrabold text-[#111111] leading-snug font-['Inter',sans-serif]"
                      style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, color: '#111111' }}
                    >
                      Students Assessed
                    </p>
                  </div>

                  {/* Row 1, Col 2: Multiple College Collaborations (font-weight 900 / 800) */}
                  <div className="flex flex-col items-start space-y-0.5 group cursor-default">
                    <p 
                      className="text-[22px] sm:text-[25px] lg:text-[27px] font-black text-[#111111] font-playfair tracking-tight group-hover:text-[#8A5525] transition-colors leading-none whitespace-nowrap"
                      style={{ fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 900, color: '#111111' }}
                    >
                      Multiple
                    </p>
                    <p 
                      className="text-[11.5px] sm:text-[12.5px] font-extrabold text-[#111111] leading-snug font-['Inter',sans-serif]"
                      style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, color: '#111111' }}
                    >
                      College Collaborations
                    </p>
                  </div>

                  {/* Row 2, Col 1: 100% Real Student Testimonials (font-weight 900 / 800) */}
                  <div className="flex flex-col items-start space-y-0.5 group cursor-default">
                    <p 
                      className="text-[22px] sm:text-[25px] lg:text-[27px] font-black text-[#111111] font-playfair tracking-tight group-hover:text-[#8A5525] transition-colors leading-none whitespace-nowrap"
                      style={{ fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 900, color: '#111111' }}
                    >
                      100% Real
                    </p>
                    <p 
                      className="text-[11.5px] sm:text-[12.5px] font-extrabold text-[#111111] leading-snug font-['Inter',sans-serif]"
                      style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, color: '#111111' }}
                    >
                      Student Testimonials
                    </p>
                  </div>

                  {/* Row 2, Col 2: DNA Engine Employability Reports (font-weight 900 / 800) */}
                  <div className="flex flex-col items-start space-y-0.5 group cursor-default">
                    <p 
                      className="text-[22px] sm:text-[25px] lg:text-[27px] font-black text-[#111111] font-playfair tracking-tight group-hover:text-[#8A5525] transition-colors leading-none whitespace-nowrap"
                      style={{ fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 900, color: '#111111' }}
                    >
                      DNA Engine
                    </p>
                    <p 
                      className="text-[11.5px] sm:text-[12.5px] font-extrabold text-[#111111] leading-snug font-['Inter',sans-serif]"
                      style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, color: '#111111' }}
                    >
                      Employability Reports
                    </p>
                  </div>

                </div>
              </div>

            </div>

            {/* Right Column: ~50% Spacious Visual Composition with Student Photo & Scorecard */}
            <div className="relative w-full max-w-[480px] lg:max-w-none mx-auto lg:mx-0 font-['Inter',sans-serif] space-y-3.5 sm:space-y-4 lg:space-y-0 lg:flex lg:flex-col lg:justify-between lg:h-full lg:gap-4">
              
              {/* Hero Student Photo with Rounded Frame */}
              <div className="relative overflow-hidden rounded-[20px] border border-[rgba(80,55,30,0.14)] bg-[#F1EBDD] shadow-[0_8px_30px_rgba(60,40,20,0.06)]">
                <img 
                  src={heroStudentImage} 
                  alt="SkillSynth student mock interview practice" 
                  className="w-full aspect-[16/9] object-cover object-center rounded-[20px]"
                />
              </div>

              {/* Bottom Section: Employability Scorecard Card */}
              <div className="relative bg-[#F1EBDD] rounded-[20px] border border-[rgba(80,55,30,0.14)] p-4 sm:p-4.5 lg:p-5 space-y-2.5 sm:space-y-3 lg:space-y-0 lg:flex-1 lg:flex lg:flex-col lg:justify-between shadow-[0_8px_30px_rgba(60,40,20,0.06)] font-['Inter',sans-serif]">
                
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#8A5525]"></div>
                  <span 
                    className="text-[11px] sm:text-[11.5px] font-extrabold text-[#8A5525] uppercase tracking-[0.1em] font-['Inter',sans-serif]"
                    style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, letterSpacing: '0.1em' }}
                  >
                    EMPLOYABILITY SCORECARD
                  </span>
                </div>

                <div className="flex items-center gap-3 sm:gap-3.5 bg-[#E8E0D3] p-2.5 sm:p-3 rounded-[14px] border border-[rgba(80,55,30,0.12)] shadow-2xs">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-[12px] bg-[#8A5525] text-white flex items-center justify-center text-[20px] sm:text-[22px] font-black font-playfair shadow-sm shadow-[#8A5525]/20 shrink-0" style={{ fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 900 }}>
                    84
                  </div>
                  <div className="min-w-0 text-left">
                    <h4 
                      className="text-[14px] sm:text-[15px] font-extrabold text-[#111111] truncate font-['Inter',sans-serif]"
                      style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, color: '#111111' }}
                    >
                      Interactive Sample Profile
                    </h4>
                    <p 
                      className="text-[12px] sm:text-[12.5px] font-extrabold text-[#8A5525] truncate mt-0.5 font-['Inter',sans-serif]"
                      style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800 }}
                    >
                      CS Department • Tier-2 Institute
                    </p>
                  </div>
                </div>

                <ScorecardMetricBars />

                <div className="flex flex-col gap-2 pt-0.5">
                  <motion.button 
                    whileHover={{ y: -1, scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={onViewSampleReport}
                    className="w-full h-[38px] sm:h-[40px] bg-[#E8E0D3] hover:bg-[#DFD6C7] text-[#111111] rounded-[12px] border border-[rgba(80,55,30,0.14)] text-center text-[12.5px] sm:text-[13px] font-extrabold transition-all flex items-center justify-center gap-2 cursor-pointer font-['Inter',sans-serif] shadow-2xs"
                    style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, color: '#111111' }}
                  >
                    <span>View Full DNA Report</span>
                    <ChevronRight className="w-4 h-4 text-[#111111]" />
                  </motion.button>

                  <motion.button 
                    whileHover={{ y: -1, scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={onStart}
                    className="w-full h-[36px] sm:h-[38px] bg-transparent hover:bg-[#E8E0D3]/60 text-[#111111] rounded-[12px] border border-[rgba(80,55,30,0.22)] text-center text-[11.5px] sm:text-[12px] font-extrabold tracking-wider uppercase transition-all flex items-center justify-center gap-1.5 cursor-pointer font-['Inter',sans-serif]"
                    style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, color: '#111111' }}
                  >
                    <span>VERIFY MY OWN EMPLOYABILITY</span>
                  </motion.button>
                </div>

              </div>

            </div>

          </div>
        </div>
      </section>

      {/* How it Works Section - Phase 2 Refined Editorial & Kinetic Layout */}
      <section 
        id="how-it-works" 
        className="pt-6 sm:pt-8 lg:pt-10 pb-12 sm:pb-16 lg:pb-20 bg-[#F4F1EA] border-t border-[#D8D3C9] relative overflow-hidden perspective-1000 transition-colors duration-500 antialiased"
      >
        <div className="max-w-[1280px] xl:max-w-[1320px] mx-auto px-6 sm:px-8 lg:px-10 xl:px-12 relative z-10">
          
          {/* Section Header */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="text-center max-w-3xl mx-auto mb-10 sm:mb-14 space-y-2.5"
          >
            {/* Eyebrow matching Hero small section labels */}
            <div 
              className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-[#E8E2D5] border border-[rgba(80,55,30,0.18)] text-[#8A5525] text-[11.5px] sm:text-[12px] font-extrabold uppercase tracking-[0.1em] shadow-2xs cursor-default font-['Inter',sans-serif] mb-2"
              style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, letterSpacing: '0.1em' }}
            >
              <span>HOW IT WORKS</span>
            </div>

            {/* Heading matching Hero font with comfortable line-height */}
            <h2 
              className="text-[32px] sm:text-[38px] md:text-[44px] lg:text-[48px] font-extrabold tracking-tight text-[#111111] leading-[1.15] font-playfair text-center"
              style={{ fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 800, color: '#111111', lineHeight: 1.15 }}
            >
              <span>Four steps to </span><br className="hidden sm:inline" />
              <span className="text-[#8A5525]" style={{ fontWeight: 800, color: '#8A5525' }}>professional certainty</span>
            </h2>

            {/* Description matching Hero body typography with clean breathable rhythm */}
            <p 
              className="text-[15.5px] sm:text-[16.5px] lg:text-[17px] font-bold text-[#111827] max-w-[620px] mx-auto leading-[1.45] tracking-[-0.1px] font-inter text-center mt-3"
              style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, color: '#111827', lineHeight: 1.45 }}
            >
              Our non-intrusive evaluation pipeline helps you benchmark and improve soft skills instantly.
            </p>
          </motion.div>

          {(() => {
            const howItWorksSteps = [
              { 
                num: "01", 
                title: "Take Assessment", 
                desc: "Spend 3 minutes on natural-language voice and cognitive scenario questions tailored dynamically."
              },
              { 
                num: "02", 
                title: "Get Report", 
                desc: "Gain instant visual metrics mapping back to core corporate employer parameters."
              },
              { 
                num: "03", 
                title: "Discover Gaps", 
                desc: "Uncover speech filler ratios, star-structuring alignment, situational EQ, and confidence levels."
              },
              { 
                num: "04", 
                title: "Follow Plan", 
                desc: "Utilize precise daily micro-drills with real-time timers to systematically fix weaknesses."
              }
            ];

            return (
              <>
                {/* Desktop & Tablet: 4 Cards Stage - 3D Elliptical Orbit Cover Flow */}
                <div className="hidden md:flex relative w-full h-[370px] max-w-[1120px] mx-auto items-center justify-center perspective-1200 preserve-3d">
                  {howItWorksSteps.map((step, idx) => {
                    const isHovered = hoveredStepIndex === idx;
                    const transform = cardTransforms[idx];
                    
                    return (
                      <motion.div 
                        key={idx}
                        style={{
                          x: transform.x,
                          z: transform.z,
                          rotateY: transform.rotateY,
                          scale: transform.scale,
                          opacity: transform.opacity,
                          zIndex: transform.zIndex,
                        }}
                        className="absolute w-[280px] lg:w-[300px] h-[335px] sm:h-[345px] preserve-3d gpu-accelerated pointer-events-none"
                      >
                        <div
                          ref={stepCardRefs[idx]}
                          className={`pointer-events-auto bg-[#FBFAF7] p-6 lg:p-7 rounded-[20px] border h-full flex flex-col justify-between transition-all duration-300 ease-out preserve-3d cursor-pointer ${
                            isHovered 
                              ? 'border-[#8B6B4A] shadow-[0_18px_42px_rgba(23,20,17,0.08)] -translate-y-1.5' 
                              : 'border-[#D8D3C9] shadow-[0_8px_26px_rgba(23,20,17,0.03)]'
                          }`}
                        >
                          <div className="space-y-3.5 preserve-3d text-left">
                            <div className="flex items-center justify-between">
                              <div 
                                style={{ transform: "translateZ(12px)", fontFamily: "'Inter', sans-serif", fontWeight: 800 }}
                                className="inline-flex items-center px-3 py-0.5 bg-[#E8E2D5] border border-[rgba(80,55,30,0.18)] text-[#8A5525] rounded-full text-[11.5px] font-extrabold tracking-wider font-['Inter',sans-serif] shadow-2xs"
                              >
                                <span>{step.num}</span>
                              </div>
                              <span 
                                className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-[#8A5525] font-['Inter',sans-serif] opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                                style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, letterSpacing: '0.1em' }}
                              >
                                Step {step.num}
                              </span>
                            </div>
                            
                            <h3 
                              style={{ transform: "translateZ(10px)", fontFamily: "'Inter', sans-serif", fontWeight: 800, color: '#111111', lineHeight: 1.3 }}
                              className="text-[18px] lg:text-[20px] font-extrabold text-[#111111] font-['Inter',sans-serif] leading-[1.3] tracking-tight pt-1"
                            >
                              {step.title}
                            </h3>
                            
                            <p 
                              style={{ transform: "translateZ(6px)", fontFamily: "'Inter', sans-serif", fontWeight: 700, color: '#111827', lineHeight: 1.55 }}
                              className="text-[13px] lg:text-[13.5px] font-bold text-[#111827] leading-[1.55] font-['Inter',sans-serif]"
                            >
                              {step.desc}
                            </p>
                          </div>
                          
                          <div className="pt-3 border-t border-[#D8D3C9]/60 flex items-center justify-between">
                            <div 
                              className={`h-[3px] bg-[#8B6B4A] rounded-full transition-all duration-300 ease-out ${
                                isHovered ? 'w-12' : 'w-7'
                              }`}
                            />
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>

                {/* Mobile: Continuous Horizontal Infinite Card Ticker (Right to Left) */}
                <div 
                  className="md:hidden mobile-ticker-viewport relative w-full overflow-hidden select-none py-2"
                  style={{ touchAction: 'pan-y' }}
                  onTouchStart={() => setIsHIWTickerPaused(true)}
                  onTouchEnd={() => setIsHIWTickerPaused(false)}
                  onTouchCancel={() => setIsHIWTickerPaused(false)}
                  onPointerDown={(e) => {
                    if (e.pointerType === 'touch' || e.buttons > 0) {
                      setIsHIWTickerPaused(true);
                    }
                  }}
                  onPointerUp={() => setIsHIWTickerPaused(false)}
                  onPointerCancel={() => setIsHIWTickerPaused(false)}
                  onPointerLeave={() => setIsHIWTickerPaused(false)}
                >
                  <div 
                    className={`mobile-ticker-track hiw-ticker flex items-start w-max ${isHIWTickerPaused ? 'is-paused' : ''}`}
                    style={{
                      animationName: 'mobileTickerLoop',
                      animationDuration: '20s',
                      animationTimingFunction: 'linear',
                      animationIterationCount: 'infinite',
                      animationPlayState: isHIWTickerPaused ? 'paused' : 'running',
                      willChange: 'transform',
                      width: 'max-content',
                    }}
                  >
                    {/* Set 1: Original Steps 01 to 04 */}
                    <div className="flex shrink-0 items-start gap-3 pr-3">
                      {howItWorksSteps.map((step, idx) => (
                        <div 
                          key={`hiw-orig-${idx}`}
                          className="w-[275px] sm:w-[295px] shrink-0 bg-[#FBFAF7] p-4 sm:p-4.5 rounded-[18px] border border-[#D8D3C9] shadow-[0_4px_16px_rgba(23,20,17,0.04)] text-left flex flex-col h-auto"
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <div 
                                className="inline-flex items-center px-2 py-0.5 bg-[#E8E2D5] border border-[rgba(80,55,30,0.18)] text-[#8A5525] rounded-full text-[10.5px] font-extrabold tracking-wider font-['Inter',sans-serif] shadow-2xs"
                                style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800 }}
                              >
                                <span>{step.num}</span>
                              </div>
                              <span 
                                className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#8A5525] font-['Inter',sans-serif]"
                                style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, letterSpacing: '0.1em' }}
                              >
                                Step {step.num}
                              </span>
                            </div>
                            
                            <h3 
                              className="text-[16.5px] font-extrabold text-[#111111] font-['Inter',sans-serif] leading-[1.3] tracking-tight pt-0.5"
                              style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, color: '#111111', lineHeight: 1.3 }}
                            >
                              {step.title}
                            </h3>
                            
                            <p 
                              className="text-[12px] sm:text-[12.5px] font-bold text-[#111827] leading-[1.48] font-['Inter',sans-serif]"
                              style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, color: '#111827', lineHeight: 1.48 }}
                            >
                              {step.desc}
                            </p>
                          </div>
                          
                          <div className="mt-3 pt-2.5 border-t border-[#D8D3C9]/60 flex items-center justify-between">
                            <div className="h-[2px] w-8 bg-[#8B6B4A] rounded-full" />
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Set 2: Exact Duplicate for Seamless Infinite Loop */}
                    <div className="flex shrink-0 items-start gap-3 pr-3" aria-hidden="true">
                      {howItWorksSteps.map((step, idx) => (
                        <div 
                          key={`hiw-dup-${idx}`}
                          className="w-[275px] sm:w-[295px] shrink-0 bg-[#FBFAF7] p-4 sm:p-4.5 rounded-[18px] border border-[#D8D3C9] shadow-[0_4px_16px_rgba(23,20,17,0.04)] text-left flex flex-col h-auto"
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <div 
                                className="inline-flex items-center px-2 py-0.5 bg-[#E8E2D5] border border-[rgba(80,55,30,0.18)] text-[#8A5525] rounded-full text-[10.5px] font-extrabold tracking-wider font-['Inter',sans-serif] shadow-2xs"
                                style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800 }}
                              >
                                <span>{step.num}</span>
                              </div>
                              <span 
                                className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#8A5525] font-['Inter',sans-serif]"
                                style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, letterSpacing: '0.1em' }}
                              >
                                Step {step.num}
                              </span>
                            </div>
                            
                            <h3 
                              className="text-[16.5px] font-extrabold text-[#111111] font-['Inter',sans-serif] leading-[1.3] tracking-tight pt-0.5"
                              style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, color: '#111111', lineHeight: 1.3 }}
                            >
                              {step.title}
                            </h3>
                            
                            <p 
                              className="text-[12px] sm:text-[12.5px] font-bold text-[#111827] leading-[1.48] font-['Inter',sans-serif]"
                              style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, color: '#111827', lineHeight: 1.48 }}
                            >
                              {step.desc}
                            </p>
                          </div>
                          
                          <div className="mt-3 pt-2.5 border-t border-[#D8D3C9]/60 flex items-center justify-between">
                            <div className="h-[2px] w-8 bg-[#8B6B4A] rounded-full" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            );
          })()}


        </div>
      </section>

      {/* Career DNA Report Section */}
      <div id="career-dna" style={{ scrollMarginTop: '80px' }}>
        <CareerDNASection onStart={onStart} />
      </div>

      {/* Phase 3: Upcoming Features Section (Public Speaking Lab) */}
      <UpcomingFeatures />

      {/* For Colleges Section */}
      <section id="for-colleges" className="py-16 sm:py-20 lg:py-24 bg-[#ECE8DF] border-t border-[#D8D3C9] relative overflow-hidden transition-colors duration-500">
        <div className="max-w-[1280px] xl:max-w-[1320px] mx-auto px-6 lg:px-10">

          {/* ── Section Header ── */}
          <div className="max-w-2xl mx-auto text-center mb-12 sm:mb-14 space-y-3.5">
            <span className="text-xs font-extrabold tracking-wider text-[#8A5525] uppercase bg-[#E8E2D5] border border-[#D8D3C9] px-4 py-1.5 rounded-full inline-block font-['Inter',sans-serif]">
              For Universities &amp; Institutions
            </span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-[#111111] leading-tight font-['Playfair_Display',serif]">
              Bring Campus Employability <br className="hidden sm:inline" />
              <span className="text-[#8A5525]">Intelligence Online</span>
            </h2>
            <p className="text-[#111827] text-base sm:text-[17px] font-bold leading-[1.62] font-['Inter',sans-serif] pt-1">
              Empower deployment officers, deans, and depts. Benchmark mock evaluations, track skill gap indices, and solidify placement offerings.
            </p>
          </div>

          {/* ── Main Grid: Left Nav + Right Panel ── */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">

            {/* ── Left Navigation ── */}
            <div className="lg:col-span-4 flex flex-row lg:flex-col overflow-x-auto lg:overflow-visible gap-2.5 pb-3 lg:pb-0 scrollbar-none h-full">
              {[
                { id: 'analytics_preview', title: 'HD Portal View', emoji: '', desc: 'Interactive Admin Platform' },
                { id: 'analytics',         title: 'Placement Readiness',    emoji: '',    desc: 'Interactive department overview' },
                { id: 'skills',            title: 'Department Skill Gaps',  emoji: '',    desc: 'Dynamic skill gap analysis' },
                { id: 'dashboard',         title: 'Student Dashboard',      emoji: '',    desc: 'Active candidate log & query' },
                { id: 'insights',          title: 'Improvement Insights',   emoji: '',    desc: 'Focal placement intelligence' },
              ].map((tab) => {
                const isActive = activeCollegeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveCollegeTab(tab.id as any)}
                    className={`w-full lg:flex-1 p-3.5 sm:p-4 rounded-[18px] text-left border shrink-0 lg:shrink-0 transition-all duration-300 cursor-pointer flex flex-col justify-center ${
                      isActive 
                        ? 'bg-[#E8E2D5] text-[#111111] border-[#8A5525] shadow-xs' 
                        : 'bg-[#FBFAF7] hover:bg-[#F2ECE1] hover:border-[#8A5525]/40 text-[#111111] border-[#D8D3C9]'
                    }`}
                  >
                    <p className="text-sm sm:text-[15px] font-extrabold tracking-tight block text-[#111111] font-['Playfair_Display',serif]">
                      {tab.title} {tab.emoji}
                    </p>
                    <p className="text-xs text-[#111827] font-bold mt-1 hidden sm:block font-['Inter',sans-serif] leading-relaxed">
                      {tab.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* ── Right Content Panel ── */}
            <div className="lg:col-span-8 bg-[#FBFAF7] rounded-[22px] border border-[#D8D3C9] p-5 sm:p-8 shadow-[0_20px_50px_rgba(23,20,17,0.04)] relative min-h-[380px]">

              {/* Live Demo Badge */}
              <div className="flex items-center gap-2 sm:absolute sm:top-5 sm:right-5 mb-4 sm:mb-0 text-[10.5px] font-extrabold uppercase tracking-wider text-[#8A5525] bg-[#E8E2D5] px-3 py-1 rounded-full border border-[#D8D3C9] font-['Inter',sans-serif] z-10 w-fit">
                <span className="w-2 h-2 rounded-full bg-[#8A5525] animate-pulse"></span>
                Interactive Demo Instance
              </div>

              <AnimatePresence mode="wait">

                {/* ─── 1. HD Portal View ─── */}
                {activeCollegeTab === 'analytics_preview' && (
                  <motion.div
                    key="analytics_preview"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-6 text-left"
                  >
                    {/* Panel Header */}
                    <div className="space-y-2 pr-0 sm:pr-40">
                      <h4 className="text-2xl sm:text-3xl font-extrabold text-[#111111] font-['Playfair_Display',serif] tracking-tight leading-[1.22]">
                        Administrative Portal HD View
                      </h4>
                      <p className="text-xs sm:text-sm text-[#111827] font-bold font-['Inter',sans-serif] leading-[1.62]">
                        High-Fidelity representation of our institutional placement dashboard
                      </p>
                    </div>

                    {/* Photo — no overlays */}
                    <div className="rounded-2xl overflow-hidden border border-[#D8D3C9] shadow-xs">
                      <img
                        src="/university-placement-office.jpg"
                        alt="University placement office with analytics dashboard"
                        className="w-full h-auto object-cover rounded-2xl block select-none"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  </motion.div>
                )}

                {/* ─── 2. Placement Readiness ─── */}
                {activeCollegeTab === 'analytics' && (
                  <motion.div
                    key="analytics"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-6 text-left"
                  >
                    {/* Panel Header */}
                    <div className="space-y-2 pr-0 sm:pr-40">
                      <h4 className="text-2xl sm:text-3xl font-extrabold text-[#111111] font-['Playfair_Display',serif] tracking-tight leading-[1.22]">
                        Placement Readiness Analytics
                      </h4>
                      <p className="text-xs sm:text-sm text-[#111827] font-bold font-['Inter',sans-serif] leading-[1.62]">
                        Live evaluation score distribution in current cohort
                      </p>
                    </div>

                    {/* KPI Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      
                      <div className="bg-[#ECE8DF] border border-[#D8D3C9] p-5 rounded-2xl flex flex-col justify-between">
                        <div>
                          <span className="text-xs text-[#8A5525] font-extrabold uppercase tracking-wider block font-['Inter',sans-serif]">
                            Overall Campus readiness
                          </span>
                          <p className="text-3xl sm:text-4xl font-extrabold text-[#8A5525] mt-1.5 font-['Playfair_Display',serif] tracking-tight">
                            74.2%
                          </p>
                        </div>
                        <div>
                          <div className="h-2 w-full bg-[#E8E2D5] rounded-full mt-3 overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: '74%' }}
                              transition={{ duration: 0.7, ease: 'easeOut' }}
                              className="h-full bg-[#8A5525] rounded-full"
                            />
                          </div>
                          <span className="text-xs text-[#111827] mt-2 block font-bold font-['Inter',sans-serif]">
                            ↑ 4.8% from last month
                          </span>
                        </div>
                      </div>

                      <div className="bg-[#ECE8DF] border border-[#D8D3C9] p-5 rounded-2xl flex flex-col justify-between">
                        <div>
                          <span className="text-xs text-[#8A5525] font-extrabold uppercase tracking-wider block font-['Inter',sans-serif]">
                            CSE placement score
                          </span>
                          <p className="text-3xl sm:text-4xl font-extrabold text-[#111111] mt-1.5 font-['Playfair_Display',serif] tracking-tight">
                            82.1%
                          </p>
                        </div>
                        <div>
                          <div className="h-2 w-full bg-[#E8E2D5] rounded-full mt-3 overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: '82%' }}
                              transition={{ duration: 0.7, ease: 'easeOut' }}
                              className="h-full bg-[#8A5525] rounded-full"
                            />
                          </div>
                          <span className="text-xs text-[#8A5525] mt-2 block font-bold font-['Inter',sans-serif]">
                            Tier-1 Ready Threshold
                          </span>
                        </div>
                      </div>

                      <div className="bg-[#ECE8DF] border border-[#D8D3C9] p-5 rounded-2xl flex flex-col justify-between">
                        <div>
                          <span className="text-xs text-[#8A5525] font-extrabold uppercase tracking-wider block font-['Inter',sans-serif]">
                            Total cohort evaluated
                          </span>
                          <p className="text-3xl sm:text-4xl font-extrabold text-[#111111] mt-1.5 font-['Playfair_Display',serif] tracking-tight">
                            514 <span className="text-sm font-bold text-[#111827] font-['Inter',sans-serif]">Students</span>
                          </p>
                        </div>
                        <div>
                          <div className="h-2 w-full bg-[#E8E2D5] rounded-full mt-3 overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: '100%' }}
                              transition={{ duration: 0.7, ease: 'easeOut' }}
                              className="h-full bg-[#8A5525] rounded-full"
                            />
                          </div>
                          <span className="text-xs text-[#111827] mt-2 block font-bold font-['Inter',sans-serif]">
                            Across all departments
                          </span>
                        </div>
                      </div>

                    </div>

                    {/* Forecast Card */}
                    <div className="bg-[#ECE8DF] p-5 rounded-2xl border border-[#D8D3C9]">
                      <p className="text-xs font-extrabold text-[#111111] uppercase tracking-wider mb-2 font-['Inter',sans-serif]">
                        Placement Pipeline Forecast
                      </p>
                      <p className="text-xs sm:text-sm text-[#111827] font-bold leading-[1.62] font-['Inter',sans-serif]">
                        Evaluations suggest that with targeted Speech Pacing practice over the next two weeks, estimated eligible student volume for premium tier employers (CTC &gt; 12 LPA) will increase by{' '}
                        <strong className="text-[#8A5525] font-extrabold">18%</strong>.
                      </p>
                    </div>
                  </motion.div>
                )}

                {/* ─── 3. Department Skill Gaps ─── */}
                {activeCollegeTab === 'skills' && (
                  <motion.div
                    key="skills"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-6 text-left"
                  >
                    {/* Panel Header Row */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-2">
                        <h4 className="text-2xl sm:text-3xl font-extrabold text-[#111111] font-['Playfair_Display',serif] tracking-tight leading-[1.22]">
                          Department-wise Skill Gap Analysis
                        </h4>
                        <p className="text-xs sm:text-sm text-[#111827] font-bold font-['Inter',sans-serif] leading-[1.62]">
                          Live capability mapping across diverse branches
                        </p>
                      </div>
                      {/* Segmented Department Selector */}
                      <div className="flex gap-1.5 p-1.5 bg-[#ECE8DF] border border-[#D8D3C9] rounded-xl max-w-fit shrink-0">
                        {['cse', 'ece', 'mech'].map((dept) => {
                          const isActive = selectedDepartment === dept;
                          return (
                            <button
                              key={dept}
                              onClick={() => setSelectedDepartment(dept as any)}
                              className={`px-4 py-1.5 text-xs font-extrabold rounded-lg uppercase tracking-wider transition-all cursor-pointer font-['Inter',sans-serif] ${
                                isActive 
                                  ? 'bg-[#8A5525] text-white shadow-xs' 
                                  : 'text-[#111827] hover:text-[#111111]'
                              }`}
                            >
                              {dept}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Skill Bars */}
                    <div className="space-y-3">
                      {skillGapsByDept[selectedDepartment].map((gap, gIdx) => (
                        <div key={selectedDepartment + gIdx} className="space-y-2 bg-[#ECE8DF] p-4 sm:p-5 rounded-2xl border border-[#D8D3C9]">
                          <div className="flex justify-between items-center text-xs sm:text-sm font-extrabold font-['Inter',sans-serif]">
                            <span className="text-[#111111]">{gap.name}</span>
                            <span className="text-[#8A5525] bg-[#E8E2D5] px-3 py-0.5 rounded-full border border-[#D8D3C9]/60">
                              {gap.val}% ({gap.status})
                            </span>
                          </div>
                          <div className="w-full h-2.5 bg-[#E8E2D5] rounded-full overflow-hidden">
                            <motion.div
                              key={selectedDepartment + gIdx}
                              initial={{ width: 0 }}
                              animate={{ width: `${gap.val}%` }}
                              transition={{ duration: 0.55, ease: 'easeOut', delay: gIdx * 0.06 }}
                              className="h-full bg-[#8A5525] rounded-full"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}

                {/* ─── 4. Active Candidate Log ─── */}
                {activeCollegeTab === 'dashboard' && (
                  <motion.div
                    key="dashboard"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-5 text-left"
                  >
                    {/* Panel Header Row */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-2">
                        <h4 className="text-2xl sm:text-3xl font-extrabold text-[#111111] font-['Playfair_Display',serif] tracking-tight leading-[1.22]">
                          Active Candidate Log
                        </h4>
                        <p className="text-xs sm:text-sm text-[#111827] font-bold font-['Inter',sans-serif] leading-[1.62]">
                          Real-time candidate ratings and diagnosed placement blocks
                        </p>
                      </div>
                      {/* Search */}
                      <input
                        type="text"
                        placeholder="Search student or department…"
                        value={searchStudentQuery}
                        onChange={(e) => setSearchStudentQuery(e.target.value)}
                        className="px-4 py-2.5 bg-[#FBFAF7] border border-[#D8D3C9] hover:border-[#8A5525]/60 transition-colors focus:border-[#8A5525] outline-hidden rounded-xl text-xs sm:text-sm font-bold placeholder-[#111827]/60 text-[#111111] font-['Inter',sans-serif] w-full sm:w-[220px] shrink-0"
                      />
                    </div>

                    {/* Data Table */}
                    <div className="overflow-x-auto rounded-2xl border border-[#D8D3C9] shadow-2xs">
                      <table className="w-full text-left text-xs sm:text-sm border-collapse font-['Inter',sans-serif]">
                        <thead>
                          <tr className="border-b border-[#D8D3C9] bg-[#E8E2D5] text-[#111111] font-extrabold uppercase tracking-wider text-xs">
                            <th className="py-3.5 px-4">Student Name</th>
                            <th className="py-3.5 px-4">Dept</th>
                            <th className="py-3.5 px-4">Score</th>
                            <th className="py-3.5 px-4">Skill Gap</th>
                            <th className="py-3.5 px-4">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredStudents.length > 0 ? (
                            filteredStudents.map((st, sIndex) => (
                              <tr
                                key={sIndex}
                                className="border-b border-[#D8D3C9]/60 hover:bg-[#F2ECE1]/60 transition-colors text-[#111827] font-bold"
                              >
                                <td className="py-3.5 px-4 font-extrabold text-[#111111] whitespace-nowrap">
                                  {st.name}
                                </td>
                                <td className="py-3.5 px-4 font-bold text-[#111827]">
                                  {st.dept}
                                </td>
                                <td className="py-3.5 px-4 whitespace-nowrap">
                                  <span className="font-extrabold text-base text-[#8A5525] font-['Playfair_Display',serif]">
                                    {st.score}
                                  </span>
                                  <span className="text-xs font-bold text-[#111827] ml-0.5">
                                    /100
                                  </span>
                                </td>
                                <td className="py-3.5 px-4 font-bold text-[#111827] leading-snug">
                                  {st.gap}
                                </td>
                                <td className="py-3.5 px-4">
                                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-extrabold font-['Inter',sans-serif] whitespace-nowrap ${
                                    st.status.includes('Super Ready')
                                      ? 'bg-[#DCFCE7] text-[#166534] border border-[#BBF7D0]'
                                      : st.status.includes('Ready')
                                      ? 'bg-[#E8E2D5] text-[#5A3D28] border border-[#D8D3C9]'
                                      : 'bg-[#FFEDD5] text-[#9A3412] border border-[#FED7AA]'
                                  }`}>
                                    {st.status}
                                  </span>
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={5} className="py-6 text-center text-[#111827] font-bold font-['Inter',sans-serif]">
                                No candidate results matching search criteria
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </motion.div>
                )}

                {/* ─── 5. Improvement Insights ─── */}
                {activeCollegeTab === 'insights' && (
                  <motion.div
                    key="insights"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-6 text-left"
                  >
                    {/* Panel Header */}
                    <div className="space-y-2 pr-0 sm:pr-40">
                      <h4 className="text-2xl sm:text-3xl font-extrabold text-[#111111] font-['Playfair_Display',serif] tracking-tight leading-[1.22]">
                        Placement Improvement Insights
                      </h4>
                      <p className="text-xs sm:text-sm text-[#111827] font-bold font-['Inter',sans-serif] leading-[1.62]">
                        Actionable, data-backed directives for university admins
                      </p>
                    </div>

                    {/* Insight Cards */}
                    <div className="space-y-4">
                      {[
                        {
                          icon: '🗣️',
                          title: 'Pacing Issue in Computer Science Engineering (CSE)',
                          body: 'Vocal pacing evaluation shows that 62% of assessed CSE students speak at over 170 WPM under interview stress. Fast pacing leads to structure collapse. Instruct professors to dedicate 10 mins in lab hours for STAR format structural speech.',
                        },
                        {
                          icon: '📈',
                          title: 'Filler Elimination Priority for ECE',
                          body: 'Filler words ratio is high in verbal transitions in ECE. Over 45% of students repetitively use "actually" and "like". Enable the Filler word elimination drill in student portals immediately.',
                        },
                      ].map((insight, idx) => (
                        <div key={idx} className="bg-[#ECE8DF] p-5 sm:p-6 border border-[#D8D3C9] rounded-2xl flex gap-4 items-start shadow-2xs">
                          <span className="text-2xl mt-0.5 shrink-0">{insight.icon}</span>
                          <div className="space-y-1.5">
                            <h5 className="text-base font-extrabold text-[#8A5525] font-['Playfair_Display',serif] tracking-tight leading-snug">
                              {insight.title}
                            </h5>
                            <p className="text-xs sm:text-sm text-[#111827] font-bold leading-[1.62] font-['Inter',sans-serif] pt-1">
                              {insight.body}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}

              </AnimatePresence>
            </div>
          </div>

          {/* ── Action CTA ── */}
          <div className="mt-10 sm:mt-12 text-center border-t border-[#D8D3C9]/80 pt-8 sm:pt-10 space-y-3">
            <h4 className="text-2xl sm:text-3xl font-extrabold text-[#111111] font-['Playfair_Display',serif] tracking-tight leading-tight">
              Get Custom Analytics for Your Campus Placement Cells
            </h4>
            <p className="text-[#111827] text-sm sm:text-base max-w-xl mx-auto font-bold leading-relaxed font-['Inter',sans-serif]">
              Empower your placement coordinators with high-fidelity reports today. Fully dynamic dashboards configured directly around your campus framework.
            </p>
            <div className="flex justify-center pt-2">
              <button
                onClick={() => setShowDemoModal(true)}
                className="h-[48px] px-7 bg-[#8A5525] hover:bg-[#5A3D28] text-white rounded-[14px] font-extrabold text-[14.5px] sm:text-[15px] transition-all duration-300 shadow-md shadow-[#8A5525]/20 hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-2 cursor-pointer font-['Inter',sans-serif]"
              >
                Schedule Institution Demo Call
              </button>
            </div>
          </div>

        </div>
      </section>


      {/* Mission Section */}
      <section className="relative py-16 sm:py-20 bg-[#F4F1EA] overflow-hidden border-t border-b border-[#D8D3C9] transition-colors duration-500">
        {/* Soft abstract background shape for depth */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] max-w-[1100px] h-[450px] bg-gradient-to-r from-[#E8E2D5]/40 via-[#F2ECE1]/30 to-[#E8E2D5]/40 opacity-60 pointer-events-none"></div>

        <div className="relative z-10 max-w-[1000px] mx-auto px-6">
          <div className="bg-[#FBFAF7] rounded-[28px] border border-[#D8D3C9] p-8 sm:p-14 shadow-[0_20px_50px_rgba(23,20,17,0.04)] text-center space-y-5">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#E8E2D5] border border-[#D8D3C9] text-[#8A5525] text-xs font-extrabold uppercase tracking-wider mb-2 font-['Inter',sans-serif]">
              <span>OUR CORE MISSION</span>
            </div>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-[#111111] leading-tight font-['Playfair_Display',serif]">
              Why SkillSynth Exists
            </h2>
            <p className="text-base sm:text-lg md:text-xl text-[#111827] leading-[1.62] italic font-bold max-w-2xl mx-auto font-['Inter',sans-serif]">
              "Students spend years studying but often don’t know where they stand in communication, confidence, leadership, and interview readiness. SkillSynth helps students measure, benchmark, and improve these critical skills."
            </p>
            <div className="h-[2px] w-20 bg-[#8A5525] mx-auto mt-6 rounded-full"></div>
          </div>
        </div>
      </section>

      {/* Daily Practice & Assessment Centre Portal */}
      <section id="practice-hub" className="py-16 sm:py-20 bg-[#F4F1EA] relative overflow-hidden transition-colors duration-500" style={{ scrollMarginTop: '80px' }}>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] max-w-[1100px] h-[550px] bg-gradient-to-r from-[#E8E2D5]/40 via-[#F2ECE1]/20 to-[#E8E2D5]/40 rounded-full blur-3xl opacity-60 pointer-events-none" />
        <div className="max-w-[1280px] xl:max-w-[1320px] mx-auto px-6 lg:px-10 relative z-10">
          <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12 space-y-2.5">
            <span className="text-xs font-extrabold tracking-wider text-[#8A5525] uppercase bg-[#E8E2D5] border border-[#D8D3C9] px-4 py-1.5 rounded-full inline-block font-['Inter',sans-serif]">Practice Hub</span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-[#111111] tracking-tight font-['Playfair_Display',serif]">Active Micro Assessment Hub</h2>
            <p className="text-base text-[#111827] font-bold font-['Inter',sans-serif]">Commit to daily continuous improvement tasks to stay placement ready.</p>
          </div>

          {/* Render Active Daily Assessment Module */}
          <div className="w-full p-5 sm:p-7 lg:p-8 bg-[#FBFAF7] rounded-[28px] border border-[#D8D3C9] shadow-[0_20px_50px_rgba(23,20,17,0.04)] overflow-hidden relative">
            <div className="absolute top-0 right-0 w-80 h-80 bg-[#E8E2D5]/30 rounded-full blur-3xl pointer-events-none" />
            <React.Suspense fallback={<div className="min-h-[40vh] flex items-center justify-center"><RefreshCcw className="w-6 h-6 animate-spin text-[#8B6B4A]" /></div>}>
              <DailyDrill dbPermissionError={dbPermissionError} />
            </React.Suspense>
          </div>
        </div>
      </section>

      {/* Student Reviews & Testimonials Section */}
      <section id="testimonials" className="py-16 sm:py-20 bg-[#ECE8DF] border-t border-[#D8D3C9] relative overflow-hidden transition-colors duration-500">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-14 space-y-2.5">
            <span className="text-xs font-extrabold tracking-wider text-[#8A5525] uppercase bg-[#E8E2D5] border border-[#D8D3C9] px-4 py-1.5 rounded-full inline-block font-['Inter',sans-serif]">
              Success Stories
            </span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-[#111111] tracking-tight font-['Playfair_Display',serif] leading-tight">
              Loved by Students. Validated by AI.
            </h2>
            <p className="text-base sm:text-[17px] text-[#111827] font-bold leading-[1.62] font-['Inter',sans-serif]">
              Join more than 1,200+ students who unlocked their true communication potential, corrected speech traits, and built professional confidence on SkillSynth.
            </p>
          </div>

          {/* 6 Testimonial Cards Stage - Phase 2 Style 3D Elliptical Orbit Cover Flow */}
          {(() => {
            const testimonialReviews = [
              {
                name: "Aditya Vardhan",
                initials: "AV",
                gradient: "from-[#8B6B4A] to-[#5A3D28]",
                status: "BTech Computer Science Student",
                text: "SkillSynth's detailed report flagged that my speech pacing was too fast under situational pressure. Working on the dynamic drills helped me learn to pause and speak with professional composure!",
                metric: "Speech Pacing",
                tag: "+29% Pacing Stability"
              },
              {
                name: "Riya Sen",
                initials: "RS",
                gradient: "from-[#8B6B4A] to-[#171411]",
                status: "MBA Candidate",
                text: "The behavioral trait profiling was incredibly precise. Understanding exactly how my leadership sub-metrics map onto real-world business cases gave me the ultimate confidence shift.",
                metric: "Confidence Score",
                tag: "95/100 Reached"
              },
              {
                name: "Pranav Karthik",
                initials: "PK",
                gradient: "from-[#5A3D28] to-[#171411]",
                status: "ECE Undergrad",
                text: "I always struggled with technical logic questions on the spot. SkillSynth trained me to structure my arguments sequentially. Simply the most responsive simulation out there.",
                metric: "Logic Structure",
                tag: "Advanced Level"
              },
              {
                name: "Anjali Nair",
                initials: "AN",
                gradient: "from-[#8B6B4A] to-[#5A3D28]",
                text: "Super clean analytics! The automated analyzer caught me using 'like' or 'basically' over 14 times a minute. Practicing on this portal completely cured my filler word dependency.",
                metric: "Filler Words",
                tag: "-85% Frequency"
              },
              {
                name: "Siddharth Mehta",
                initials: "SM",
                gradient: "from-[#8B6B4A] to-[#171411]",
                status: "Double-Major ECE Scholar",
                text: "The proctor attention analysis and focus metrics taught me to maintain genuine visual confidence. It perfectly simulates real virtual evaluations in an interactive format.",
                metric: "Focus Retention",
                tag: "96% Attention"
              },
              {
                name: "Meera Deshmukh",
                initials: "MD",
                gradient: "from-[#5A3D28] to-[#171411]",
                status: "MCA Candidate",
                text: "Our department integrated SkillSynth last month. My delivery metrics completely transformed! The immediate scoring feedback makes standard practice feel extremely rewarding.",
                metric: "Overall Skill Index",
                tag: "88th Percentile"
              }
            ];

            return (
              <>
                {/* Desktop: 3D Elliptical Orbit Cover Flow */}
                <div className="hidden md:flex relative w-full h-[380px] max-w-[1120px] mx-auto items-center justify-center perspective-1200 preserve-3d">
                  {testimonialReviews.map((review, i) => {
                    const isHovered = hoveredTestimonialIndex === i;
                    const transform = testimonialCardTransforms[i];

                    return (
                      <motion.div 
                        key={i}
                        style={{
                          x: transform.x,
                          z: transform.z,
                          rotateY: transform.rotateY,
                          scale: transform.scale,
                          opacity: transform.opacity,
                          zIndex: transform.zIndex,
                        }}
                        className="absolute w-[280px] sm:w-[310px] h-[335px] preserve-3d gpu-accelerated pointer-events-none"
                      >
                        <div 
                          ref={testimonialCardRefs[i]}
                          className={`pointer-events-auto relative flex flex-col justify-between p-6 sm:p-7 rounded-[24px] border bg-[#FBFAF7] transition-all duration-300 transform h-full text-left preserve-3d cursor-pointer ${
                            isHovered 
                              ? 'border-[#8B6B4A] shadow-[0_20px_45px_rgba(23,20,17,0.06)] -translate-y-1.5' 
                              : 'border-[#D8D3C9] shadow-[0_10px_32px_rgba(23,20,17,0.03)]'
                          }`}
                        >
                          <div className="absolute top-5 right-5 text-[#D8D3C9] group-hover:text-[#8B6B4A]/30 transition-colors">
                            <Quote className="w-8 h-8 fill-current opacity-50" />
                          </div>

                          <div className="space-y-3">
                            {/* Rating Stars */}
                            <div className="flex gap-1">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Star key={s} className="w-3.5 h-3.5 fill-[#8B6B4A] text-[#8B6B4A]" />
                              ))}
                            </div>

                            {/* Testimony */}
                            <p className="text-[#111827] text-xs sm:text-[12.5px] leading-[1.58] font-bold font-['Inter',sans-serif] min-h-[85px]">
                              "{review.text}"
                            </p>
                          </div>

                          {/* Profile and Meta */}
                          <div className="mt-4 pt-4 border-t border-[#D8D3C9]/80 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                              <div className={`w-9 h-9 rounded-full bg-gradient-to-tr ${review.gradient} text-white flex items-center justify-center font-extrabold text-xs select-none uppercase shadow-xs`}>
                                {review.initials}
                              </div>
                              <div>
                                <h4 className="text-xs sm:text-[13.5px] font-extrabold text-[#111111] leading-tight font-['Playfair_Display',serif] tracking-tight">
                                  {review.name}
                                </h4>
                                <p className="text-[10px] sm:text-[11px] text-[#111827] font-bold font-['Inter',sans-serif]">
                                  {review.status}
                                </p>
                              </div>
                            </div>

                            {/* Metric Pill badge */}
                            <div className="shrink-0 flex flex-col items-end">
                              <span className="text-[9.5px] font-extrabold text-[#8A5525] bg-[#E8E2D5] px-2 py-0.5 rounded-full border border-[#D8D3C9] text-right font-['Inter',sans-serif]">
                                {review.tag}
                              </span>
                              <span className="text-[9px] text-[#111827] font-extrabold uppercase tracking-wider mt-0.5 text-right font-['Inter',sans-serif]">
                                {review.metric}
                              </span>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>

                {/* Mobile: Continuous Horizontal Infinite Testimonials Ticker (Right to Left) */}
                <div 
                  className="md:hidden mobile-ticker-viewport relative w-full overflow-hidden select-none py-2"
                  style={{ touchAction: 'pan-y' }}
                  onTouchStart={() => setIsTestimonialsTickerPaused(true)}
                  onTouchEnd={() => setIsTestimonialsTickerPaused(false)}
                  onTouchCancel={() => setIsTestimonialsTickerPaused(false)}
                  onPointerDown={(e) => {
                    if (e.pointerType === 'touch' || e.buttons > 0) {
                      setIsTestimonialsTickerPaused(true);
                    }
                  }}
                  onPointerUp={() => setIsTestimonialsTickerPaused(false)}
                  onPointerCancel={() => setIsTestimonialsTickerPaused(false)}
                  onPointerLeave={() => setIsTestimonialsTickerPaused(false)}
                >
                  <div 
                    className={`mobile-ticker-track testimonials-ticker flex items-start w-max ${isTestimonialsTickerPaused ? 'is-paused' : ''}`}
                    style={{
                      animationName: 'mobileTickerLoop',
                      animationDuration: '25s',
                      animationTimingFunction: 'linear',
                      animationIterationCount: 'infinite',
                      animationPlayState: isTestimonialsTickerPaused ? 'paused' : 'running',
                      willChange: 'transform',
                      width: 'max-content',
                    }}
                  >
                    {/* Set 1: Original Stories 1 to 6 */}
                    <div className="flex shrink-0 items-start gap-3 pr-3">
                      {testimonialReviews.map((review, i) => (
                        <div 
                          key={`test-orig-${i}`}
                          className="w-[290px] sm:w-[315px] shrink-0 bg-[#FBFAF7] p-4 sm:p-4.5 rounded-[20px] border border-[#D8D3C9] shadow-[0_4px_16px_rgba(23,20,17,0.04)] text-left relative flex flex-col h-auto"
                        >
                          <div className="absolute top-3.5 right-3.5 text-[#D8D3C9]">
                            <Quote className="w-5 h-5 fill-current opacity-35" />
                          </div>

                          <div className="space-y-2 pr-5">
                            {/* Rating Stars */}
                            <div className="flex gap-1">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Star key={s} className="w-3 h-3 fill-[#8B6B4A] text-[#8B6B4A]" />
                              ))}
                            </div>

                            {/* Testimony */}
                            <p className="text-[#111827] text-[11.5px] sm:text-[12px] leading-[1.5] font-bold font-['Inter',sans-serif]">
                              "{review.text}"
                            </p>
                          </div>

                          {/* Profile and Meta */}
                          <div className="mt-3 pt-2.5 border-t border-[#D8D3C9]/80 flex flex-col gap-1.5">
                            {/* Priority 1 & 2: Avatar + Full Name + College/Course/Role */}
                            <div className="flex items-center gap-2.5 w-full">
                              <div className={`w-8 h-8 rounded-full bg-gradient-to-tr ${review.gradient} text-white flex items-center justify-center font-extrabold text-[11px] select-none uppercase shadow-xs shrink-0`}>
                                {review.initials}
                              </div>
                              <div className="min-w-0 flex-1">
                                <h4 className="text-[13px] sm:text-[13.5px] font-extrabold text-[#111111] leading-tight font-['Playfair_Display',serif] tracking-tight break-words">
                                  {review.name}
                                </h4>
                                {review.status && (
                                  <p className="text-[10px] sm:text-[10.5px] text-[#111827] font-semibold font-['Inter',sans-serif] leading-tight mt-0.5 break-words">
                                    {review.status}
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Priority 3: Badge & Metric on dedicated row below identity */}
                            <div className="flex items-center justify-between gap-2 w-full pt-0.5">
                              <span className="text-[9px] font-extrabold text-[#8A5525] bg-[#E8E2D5] px-2 py-0.5 rounded-full border border-[rgba(80,55,30,0.18)] font-['Inter',sans-serif] shadow-2xs shrink-0">
                                {review.tag}
                              </span>
                              <span className="text-[8.5px] text-[#111827] font-extrabold uppercase tracking-wider font-['Inter',sans-serif] shrink-0">
                                {review.metric}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Set 2: Exact Duplicate Stories 1 to 6 for Seamless Infinite Loop */}
                    <div className="flex shrink-0 items-start gap-3 pr-3" aria-hidden="true">
                      {testimonialReviews.map((review, i) => (
                        <div 
                          key={`test-dup-${i}`}
                          className="w-[290px] sm:w-[315px] shrink-0 bg-[#FBFAF7] p-4 sm:p-4.5 rounded-[20px] border border-[#D8D3C9] shadow-[0_4px_16px_rgba(23,20,17,0.04)] text-left relative flex flex-col h-auto"
                        >
                          <div className="absolute top-3.5 right-3.5 text-[#D8D3C9]">
                            <Quote className="w-5 h-5 fill-current opacity-35" />
                          </div>

                          <div className="space-y-2 pr-5">
                            {/* Rating Stars */}
                            <div className="flex gap-1">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Star key={s} className="w-3 h-3 fill-[#8B6B4A] text-[#8B6B4A]" />
                              ))}
                            </div>

                            {/* Testimony */}
                            <p className="text-[#111827] text-[11.5px] sm:text-[12px] leading-[1.5] font-bold font-['Inter',sans-serif]">
                              "{review.text}"
                            </p>
                          </div>

                          {/* Profile and Meta */}
                          <div className="mt-3 pt-2.5 border-t border-[#D8D3C9]/80 flex flex-col gap-1.5">
                            {/* Priority 1 & 2: Avatar + Full Name + College/Course/Role */}
                            <div className="flex items-center gap-2.5 w-full">
                              <div className={`w-8 h-8 rounded-full bg-gradient-to-tr ${review.gradient} text-white flex items-center justify-center font-extrabold text-[11px] select-none uppercase shadow-xs shrink-0`}>
                                {review.initials}
                              </div>
                              <div className="min-w-0 flex-1">
                                <h4 className="text-[13px] sm:text-[13.5px] font-extrabold text-[#111111] leading-tight font-['Playfair_Display',serif] tracking-tight break-words">
                                  {review.name}
                                </h4>
                                {review.status && (
                                  <p className="text-[10px] sm:text-[10.5px] text-[#111827] font-semibold font-['Inter',sans-serif] leading-tight mt-0.5 break-words">
                                    {review.status}
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Priority 3: Badge & Metric on dedicated row below identity */}
                            <div className="flex items-center justify-between gap-2 w-full pt-0.5">
                              <span className="text-[9px] font-extrabold text-[#8A5525] bg-[#E8E2D5] px-2 py-0.5 rounded-full border border-[rgba(80,55,30,0.18)] font-['Inter',sans-serif] shadow-2xs shrink-0">
                                {review.tag}
                              </span>
                              <span className="text-[8.5px] text-[#111827] font-extrabold uppercase tracking-wider font-['Inter',sans-serif] shrink-0">
                                {review.metric}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>


              </>
            );
          })()}

          {/* Social Proof Stats Banner */}
          <div className="mt-16 p-8 md:p-10 rounded-[28px] bg-[#171411] text-white flex flex-col md:flex-row items-center justify-around gap-6 text-center shadow-xl border border-[#262626]">
            <div>
              <p className="text-3xl md:text-4xl font-extrabold text-[#FFFFFF] font-['Playfair_Display',serif] tracking-tight">
                12,500+
              </p>
              <p className="text-[10.5px] md:text-xs text-[#E8E2D5] font-extrabold uppercase tracking-wider mt-1.5 font-['Inter',sans-serif]">
                Mock Drill Submissions
              </p>
            </div>
            <div className="hidden md:block w-[1px] h-12 bg-[#8B6B4A]/40" />
            <div>
              <p className="text-3xl md:text-4xl font-extrabold text-[#FFFFFF] font-['Playfair_Display',serif] tracking-tight">
                94.2%
              </p>
              <p className="text-[10.5px] md:text-xs text-[#E8E2D5] font-extrabold uppercase tracking-wider mt-1.5 font-['Inter',sans-serif]">
                Skill Diagnostic Precision
              </p>
            </div>
            <div className="hidden md:block w-[1px] h-12 bg-[#8B6B4A]/40" />
            <div>
              <p className="text-3xl md:text-4xl font-extrabold text-[#FFFFFF] font-['Playfair_Display',serif] tracking-tight">
                25+
              </p>
              <p className="text-[10.5px] md:text-xs text-[#E8E2D5] font-extrabold uppercase tracking-wider mt-1.5 font-['Inter',sans-serif]">
                partner Universities & Colleges
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Community Banner */}
      <section className="py-24 bg-[#F4F1EA] border-t border-[#D8D3C9] relative overflow-hidden transition-colors duration-500">
        <div className="max-w-6xl mx-auto px-6">
          <div className="relative overflow-hidden rounded-[28px] bg-[#ECE8DF] border border-[#D8D3C9] shadow-[0_20px_50px_rgba(23,20,17,0.04)] p-10 md:p-14 text-left">
            {/* Ambient Background elements */}
            <div className="absolute -top-24 -right-24 w-96 h-96 bg-[#E8E2D5]/50 rounded-full blur-3xl opacity-70 pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-[#F2ECE1]/50 rounded-full blur-3xl opacity-70 pointer-events-none" />
            
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
              <div className="space-y-4 max-w-2xl">
                <div 
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E8E2D5] border border-[rgba(80,55,30,0.18)] text-[#8A5525] text-[11px] sm:text-[11.5px] font-extrabold uppercase tracking-[0.1em] font-['Inter',sans-serif]"
                  style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, letterSpacing: '0.1em' }}
                >
                  <Users className="w-3.5 h-3.5 text-[#8A5525]" />
                  <span>JOIN OUR COMMUNITIES</span>
                </div>
                <h3 
                  className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#111111] tracking-tight leading-[1.2] font-['Playfair_Display',serif]"
                  style={{ fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 800, color: '#111111' }}
                >
                  Follow <span className="text-[#8A5525]" style={{ fontWeight: 800 }}>@skillsynth.co</span> on Instagram & Join our <span className="text-[#8A5525]" style={{ fontWeight: 800 }}>WhatsApp</span>
                </h3>
                <p 
                  className="text-[#111827] text-xs sm:text-sm leading-[1.6] font-bold font-['Inter',sans-serif]"
                  style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, color: '#111827' }}
                >
                  Join a thriving community of ambition-driven placement candidates! Access daily soft-skills interview tips, career development templates, AI-powered micro-drills, and prompt frameworks direct to your feed.
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] uppercase tracking-wider font-extrabold text-[#111111] font-['Inter',sans-serif]">
                  <span className="flex items-center gap-1.5 text-[#111111] font-extrabold" style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800 }}>
                    DAILY PRACTICE CHECKLISTS
                  </span>
                  <span className="hidden sm:inline text-[rgba(80,55,30,0.25)]">|</span>
                  <span className="flex items-center gap-1.5 text-[#111111] font-extrabold" style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800 }}>
                    PLACEMENT INSIGHT GUIDES
                  </span>
                  <span className="hidden sm:inline text-[rgba(80,55,30,0.25)]">|</span>
                  <span className="flex items-center gap-1.5 text-[#111111] font-extrabold" style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800 }}>
                    INTERACTIVE Q&A HACKING
                  </span>
                </div>
              </div>
              
              <div className="shrink-0 flex flex-col sm:flex-row gap-4">
                <a 
                  href="https://www.instagram.com/skillsynth.co?igsh=MTlncTM2Mm94c3ozMA==" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="inline-flex items-center gap-2.5 px-8 py-4 rounded-full bg-[#8A5525] hover:bg-[#72451E] text-white font-extrabold text-xs uppercase tracking-widest shadow-md hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 active:scale-95 cursor-pointer font-['Inter',sans-serif]"
                  style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800 }}
                >
                  <Instagram className="w-4 h-4" />
                  <span>Instagram</span>
                </a>
                <a 
                  href="https://chat.whatsapp.com/Dm8joWhRlhK2ip3J6DMLwv" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="inline-flex items-center gap-2.5 px-8 py-4 rounded-full bg-[#5A3D28] hover:bg-[#432C1C] text-white font-extrabold text-xs uppercase tracking-widest shadow-md hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 active:scale-95 cursor-pointer font-['Inter',sans-serif]"
                  style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800 }}
                >
                  <MessageCircle className="w-4 h-4 text-[#E8E2D5] animate-pulse" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="pt-24 pb-16 border-t border-[#D8D3C9] bg-[#F4F1EA] text-[#111827] transition-colors duration-500 font-['Inter',sans-serif]">
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-12 mb-12 pb-12 border-b border-[#D8D3C9]">
            
            {/* Branding */}
            <div className="md:col-span-4 space-y-4 text-left">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 flex items-center justify-center bg-[#8A5525] rounded-xl shadow-xs">
                  <Logo className="w-5 h-5 text-white" />
                </div>
                <span 
                  className="text-xl sm:text-[22px] font-extrabold tracking-tight text-[#111111] font-['Playfair_Display',serif]"
                  style={{ fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 800, color: '#111111' }}
                >
                  SkillSynth
                </span>
              </div>
              <p 
                className="text-xs sm:text-[13px] text-[#111827] leading-relaxed font-bold font-['Inter',sans-serif] max-w-sm"
                style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, color: '#111827' }}
              >
                Next-generation placement intelligence mapping student communication, situations, and leadership metrics before placements begin.
              </p>
              <div className="pt-2 flex items-center gap-4">
                <a 
                  href="https://www.instagram.com/skillsynth.co?igsh=MTlncTM2Mm94c3ozMA==" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#111827] hover:text-[#8A5525] transition-colors font-['Inter',sans-serif]"
                  style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700 }}
                >
                  <Instagram className="w-3.5 h-3.5 text-[#8A5525]" />
                  <span>@skillsynth.co</span>
                </a>
                <a 
                  href="https://chat.whatsapp.com/Dm8joWhRlhK2ip3J6DMLwv" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#111827] hover:text-[#8A5525] transition-colors font-['Inter',sans-serif]"
                  style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700 }}
                >
                  <MessageCircle className="w-4 h-4 text-[#8A5525]" />
                  <span>Community</span>
                </a>
              </div>
            </div>

            {/* Quick Links */}
            <div className="md:col-span-4 space-y-4 text-left">
              <h5 
                className="text-xs font-extrabold text-[#111111] uppercase tracking-[0.1em] font-['Inter',sans-serif]"
                style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, letterSpacing: '0.1em' }}
              >
                Candidate Platform
              </h5>
              <div className="flex flex-col gap-3 text-xs font-bold font-['Inter',sans-serif] text-[#111827]">
                <button onClick={onStart} className="hover:text-[#8A5525] text-left transition-colors cursor-pointer font-bold" style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700 }}>Take Assessment Port</button>
                <a href="#how-it-works" className="hover:text-[#8A5525] transition-colors font-bold" style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700 }}>Four-step Guide</a>
                <button onClick={() => user ? setPhase(Phase.PRICING) : onLogin()} className="hover:text-[#8A5525] text-left transition-colors cursor-pointer font-bold" style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700 }}>Pricing Options</button>
              </div>
            </div>

            {/* College Portals */}
            <div className="md:col-span-4 space-y-4 text-left">
              <h5 
                className="text-xs font-extrabold text-[#111111] uppercase tracking-[0.1em] font-['Inter',sans-serif]"
                style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, letterSpacing: '0.1em' }}
              >
                College Portals
              </h5>
              <div className="flex flex-col gap-3 text-xs font-bold font-['Inter',sans-serif] text-[#111827]">
                <Link to="/tpo-dashboard" className="hover:text-[#8A5525] text-left transition-colors font-bold" style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700 }}>TPO Dashboard Login</Link>
                <button onClick={() => setShowDemoModal(true)} className="hover:text-[#8A5525] text-left transition-colors cursor-pointer font-bold" style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700 }}>Book College Platform Onboarding</button>
                <div className="flex flex-wrap gap-x-4 gap-y-2 pt-2 border-t border-[#D8D3C9]/80 font-bold">
                  <button onClick={() => setPhase(Phase.PRIVACY)} className="hover:text-[#8A5525] text-[#111827] transition-colors cursor-pointer font-bold" style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700 }}>Privacy Policy</button>
                  <button onClick={() => setPhase(Phase.TERMS)} className="hover:text-[#8A5525] text-[#111827] transition-colors cursor-pointer font-bold" style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700 }}>Terms & Conditions</button>
                  <button onClick={() => setPhase(Phase.REFUND)} className="hover:text-[#8A5525] text-[#111827] transition-colors cursor-pointer font-bold" style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700 }}>Cancellation & Refund Policy</button>
                  <button onClick={() => setPhase(Phase.CONTACT)} className="hover:text-[#8A5525] text-[#111827] transition-colors cursor-pointer font-bold" style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700 }}>Contact Us</button>
                  <button onClick={() => setPhase(Phase.SHIPPING)} className="hover:text-[#8A5525] text-[#111827] transition-colors cursor-pointer font-bold" style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700 }}>Shipping & Delivery Policy</button>
                </div>
              </div>
            </div>

          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-['Inter',sans-serif]">
            <p className="font-bold text-[#111827]" style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700 }}>© 2026 SkillSynth. Empowering standard placements with certainty. All rights reserved.</p>
            <div className="flex gap-4 text-[#8A5525] font-extrabold" style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800 }}>
              <span>Made for Universities</span>
            </div>
          </div>
        </div>
      </footer>

      {/* High-Fidelity Demo Booking Popup Model */}
      <AnimatePresence>
        {showDemoModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
            {/* Backdrop */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => { setShowDemoModal(false); setDemoSubmitted(false); }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs cursor-pointer"
            />

            {/* Main popup box */}
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              className="bg-[#FBFAF7] border border-[#D8D3C9] shadow-2xl rounded-3xl w-full max-w-lg p-5 sm:p-8 relative z-10 text-left overflow-y-auto max-h-[92vh] sm:max-h-[90vh] my-auto"
            >
              <button 
                onClick={() => { setShowDemoModal(false); setDemoSubmitted(false); }}
                className="absolute top-3 right-3 sm:top-4 sm:right-4 z-20 p-2 text-[#38332D] hover:text-[#171411] rounded-full hover:bg-[#E8E2D5] transition-all font-bold cursor-pointer"
                aria-label="Close form"
              >
                ✕
              </button>

              <AnimatePresence mode="wait">
                {!demoSubmitted ? (
                  <motion.div key="form" className="space-y-4">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#5A3D28] bg-[#E8E2D5] px-2.5 py-1 rounded-md">Institution Boarding</span>
                      <h4 className="text-xl sm:text-2xl font-bold text-[#171411] mt-2 font-['Playfair_Display',serif]">Book Your College Demo</h4>
                      <p className="text-[#38332D] text-xs sm:text-sm">Get immediate setup guide details configured for your academic branch.</p>
                    </div>

                    <form onSubmit={handleBookDemo} className="space-y-4 pt-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-[#38332D] uppercase">Contact Name</label>
                          <input 
                            required
                            type="text" 
                            placeholder="e.g. Dr. Verma"
                            value={demoForm.name}
                            onChange={(e) => setDemoForm({...demoForm, name: e.target.value})}
                            className="w-full px-3.5 py-2.5 border border-[#D8D3C9] focus:border-[#8B6B4A] focus:ring-1 focus:ring-[#8B6B4A] outline-hidden rounded-xl text-xs placeholder-[#38332D]/60 bg-[#FBFAF7] text-[#171411]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-[#38332D] uppercase">Designation</label>
                          <select 
                            value={demoForm.role}
                            onChange={(e) => setDemoForm({...demoForm, role: e.target.value})}
                            className="w-full px-3.5 py-2.5 border border-[#D8D3C9] focus:border-[#8B6B4A] outline-hidden rounded-xl text-xs bg-[#FBFAF7] text-[#171411] font-medium"
                          >
                            <option>Placement Director</option>
                            <option>Dean / Academic Head</option>
                            <option>Department Head (HOD)</option>
                            <option>Placement Coordinator</option>
                            <option>Other Representative</option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#38332D] uppercase">College / University</label>
                        <input 
                          required
                          type="text" 
                          placeholder="e.g. KPRIT Institute of Technology"
                          value={demoForm.college}
                          onChange={(e) => setDemoForm({...demoForm, college: e.target.value})}
                          className="w-full px-3.5 py-2.5 border border-[#D8D3C9] focus:border-[#8B6B4A] focus:ring-1 focus:ring-[#8B6B4A] outline-hidden rounded-xl text-xs placeholder-[#38332D]/60 bg-[#FBFAF7] text-[#171411]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#38332D] uppercase">Institutional Email Address</label>
                        <input 
                          required
                          type="email" 
                          placeholder="director.placement@university.edu"
                          value={demoForm.email}
                          onChange={(e) => setDemoForm({...demoForm, email: e.target.value})}
                          className="w-full px-3.5 py-2.5 border border-[#D8D3C9] focus:border-[#8B6B4A] focus:ring-1 focus:ring-[#8B6B4A] outline-hidden rounded-xl text-xs placeholder-[#38332D]/60 bg-[#FBFAF7] text-[#171411]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#38332D] uppercase">Phone / Whatsapp Number</label>
                        <input 
                          required
                          type="tel" 
                          placeholder="e.g. +91 91828 91289"
                          value={demoForm.phone}
                          onChange={(e) => setDemoForm({...demoForm, phone: e.target.value})}
                          className="w-full px-3.5 py-2.5 border border-[#D8D3C9] focus:border-[#8B6B4A] focus:ring-1 focus:ring-[#8B6B4A] outline-hidden rounded-xl text-xs placeholder-[#38332D]/60 bg-[#FBFAF7] text-[#171411]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#38332D] uppercase">Approximate Year Cohort Count</label>
                        <select 
                          value={demoForm.studentsCount}
                          onChange={(e) => setDemoForm({...demoForm, studentsCount: e.target.value})}
                          className="w-full px-3.5 py-2.5 border border-[#D8D3C9] focus:border-[#8B6B4A] outline-hidden rounded-xl text-xs bg-[#FBFAF7] text-[#171411] font-medium"
                        >
                          <option>Under 100 Students</option>
                          <option>100 - 500 Students</option>
                          <option>500 - 1500 Students</option>
                          <option>Above 1500 Students</option>
                        </select>
                      </div>

                      <button 
                        type="submit"
                        disabled={demoSubmitting}
                        className="w-full py-3.5 bg-[#8B6B4A] hover:bg-[#5A3D28] text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-colors shadow-md mt-4 flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {demoSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Request Demo Credentials"}
                      </button>
                    </form>
                  </motion.div>
                ) : (
                  <motion.div 
                    key="success"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="text-center py-8 space-y-4"
                  >
                    <div className="w-16 h-16 bg-[#E8E2D5] text-[#5A3D28] rounded-full flex items-center justify-center text-3xl mx-auto shadow-sm">
                      ✓
                    </div>
                    <div className="space-y-2">
                      <h4 className="text-xl font-bold text-[#171411] font-['Playfair_Display',serif]">Request Successfully Received</h4>
                      <p className="text-[#38332D] text-xs sm:text-sm">
                        Thank you for reaching out, Dr. {demoForm.name || "Representative"}. Our University Onboarding coordinators will schedule your custom portal walkthrough over email (<strong>{demoForm.email}</strong>) and phone (<strong>{demoForm.phone}</strong>) within 24 hours.
                      </p>
                      <p className="text-xs text-[#38332D] bg-[#E8E2D5]/40 p-2.5 rounded-lg border border-[#D8D3C9] italic">
                        Would you like to instantly forward these details via WhatsApp for immediate configuration?
                      </p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                      <a 
                        href={getWhatsAppLink()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-5 py-2.5 bg-[#8B6B4A] text-white rounded-lg text-xs font-bold hover:bg-[#5A3D28] shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        💬 Confirm on WhatsApp (+91 9182891289)
                      </a>
                      <button 
                        onClick={() => { setShowDemoModal(false); setDemoSubmitted(false); }}
                        className="px-5 py-2.5 bg-[#171411] text-white rounded-lg text-xs font-semibold hover:bg-[#5A3D28] cursor-pointer"
                      >
                        Dismiss Window
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Floating Quick Theme Toggle Switcher */}
      

    </div>
  );
}

function ContextCollection({
  context,
  setContext,
  onComplete,
  isProcessing,
  step,
  setStep,
  isJamMode,
  onExit
}: {
  context: CandidateContext,
  setContext: (c: CandidateContext) => void,
  onComplete: () => void,
  isProcessing: boolean,
  step: number,
  setStep: (s: number | ((prev: number) => number)) => void,
  isJamMode: boolean,
  onExit: () => void
}) {
  const [customSpecializations, setCustomSpecializations] = useState<string[]>([]);
  const [dreamInput, setDreamInput] = useState('');
  const [isDreamLoading, setIsDreamLoading] = useState(false);
  const [dreamError, setDreamError] = useState<string | null>(null);
  const [goalMode, setGoalMode] = useState<'standard' | 'dream'>('standard');
  const [dreamFeedback, setDreamFeedback] = useState<{ goal: string; desc: string } | null>(null);

  const steps: any[] = [
    {
      id: 'goal',
      question: "What is your primary career goal?",
      options: ["Software Engineer", "Data Analyst", "Product Manager", "Sales / Marketing", "MBA / Business", "General Placement"],
      icon: <Briefcase className="w-5 h-5" />
    }
  ];

  if (context.goal) {
    if (context.goal === "Software Engineer") {
      steps.push({
        id: 'specialization',
        question: "What type of Software Engineer do you want to become?",
        options: [
          "AI/ML Engineer", "Full Stack Developer", "Backend Engineer", "Frontend Engineer",
          "Data Engineer", "DevOps Engineer", "Cloud Engineer", "Cybersecurity Engineer",
          "Mobile App Developer", "Blockchain Engineer", "Game Developer", "Embedded Systems Engineer",
          "QA/Test Engineer", "AR/VR Engineer", "Robotics Engineer", "GIS Developer", "General Software Engineer"
        ],
        icon: <Brain className="w-5 h-5" />
      });
    } else if (context.goal === "Data Analyst") {
      steps.push({
        id: 'specialization',
        question: "What is your desired Data Analyst specialization?",
        options: ["Business Analyst", "Data Analyst", "BI Analyst", "Data Scientist", "AI Analyst", "Financial Analyst"],
        icon: <TrendingUp className="w-5 h-5" />
      });
    } else if (context.goal === "Product Manager") {
      steps.push({
        id: 'specialization',
        question: "What is your target Product Manager role?",
        options: ["Technical PM", "AI Product Manager", "Growth PM", "Platform PM", "Startup Founder"],
        icon: <Target className="w-5 h-5" />
      });
    } else if (context.goal?.includes("MBA") || context.goal === "MBA / Business") {
      steps.push({
        id: 'specialization',
        question: "What is your MBA specialization?",
        options: ["Finance", "Marketing", "HR", "Consulting", "Operations", "Entrepreneurship"],
        icon: <Award className="w-5 h-5" />
      });
    } else if (context.goal === "Sales / Marketing") {
      steps.push({
        id: 'specialization',
        question: "What is your desired Sales & Marketing specialization?",
        options: ["B2B Sales", "Brand Management", "Digital Marketing", "Content Strategy", "Product Marketing", "General Sales/Marketing"],
        icon: <Sparkles className="w-5 h-5" />
      });
    } else if (context.goal === "General Placement") {
      steps.push({
        id: 'specialization',
        question: "What is your primary Focus Sector for placements?",
        options: ["Mass Recruiter Tech (TCS/Infosys/Wipro)", "Consulting", "Finance & Banking", "HR & Operations", "Core Engineering Products"],
        icon: <BookOpen className="w-5 h-5" />
      });
    } else if (customSpecializations && customSpecializations.length > 0) {
      steps.push({
        id: 'specialization',
        question: `What is your tailored focus area for ${context.goal}?`,
        options: customSpecializations,
        icon: <Sparkles className="w-5 h-5 text-amber-500" />
      });
    }
  }

  steps.push(
    {
      id: 'level',
      question: "What is your current professional level?",
      options: ["Student (1st/2nd Year)", "Final Year Student", "Fresh Graduate", "Junior Professional", "Senior Professional"],
      icon: <User className="w-5 h-5" />
    },
    {
      id: 'education',
      question: "What is your educational background?",
      options: ["Computer Science / IT", "Engineering (Non-IT)", "Business / Management", "Arts / Humanities", "Science / Mathematics", "Other"],
      icon: <BookOpen className="w-5 h-5" />
    },
    {
      id: 'confidence',
      question: "How would you rate your communication confidence?",
      options: ["Beginner", "Intermediate", "Advanced", "Expert"],
      icon: <Award className="w-5 h-5" />
    },
    {
      id: 'struggle',
      question: "What is your biggest interview struggle?",
      options: ["Nervousness", "Structuring Answers", "Technical Depth", "Soft Skills", "English Fluency"],
      icon: <AlertCircle className="w-5 h-5" />
    }
  );

  if (!isJamMode) {
    steps.push({
      id: 'interviewType',
      question: "Select the interview simulation type:",
      options: ["Standard HR", "Stress Interview", "Behavioral Focus", "Leadership Round", "🌟 Soft Skills Development", "JAM (Just A Minute)"],
      icon: <Target className="w-5 h-5" />
    });
  }

  const currentStepData = steps[step - 1];

  const handleOptionSelect = (option: string) => {
    setContext({ ...context, [currentStepData.id]: option });
    if (step < steps.length) {
      setStep(step + 1);
    }
  };

  const handleDreamMatch = async () => {
    if (!dreamInput.trim()) return;
    setIsDreamLoading(true);
    setDreamError(null);
    try {
      const result = await getCareerDreamSuggestions(dreamInput);
      setCustomSpecializations(result.suggestedSpecializations);
      setDreamFeedback({
        goal: result.detectedGoal,
        desc: result.tailoredDescription
      });
      setContext({ 
        ...context, 
        goal: result.detectedGoal,
        specialization: result.suggestedSpecializations[0]
      });
      // Automatically advance step on brief timeout to appreciate calibration
      setTimeout(() => {
        setStep(2);
      }, 1600);
    } catch (err: any) {
      console.error(err);
      setDreamError(err.message || "Failed to analyze career dream with AI.");
    } finally {
      setIsDreamLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="w-full max-w-xl lg:max-w-2xl mx-auto space-y-5"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between text-[11px] font-sans font-semibold text-slate-400 uppercase tracking-widest px-2">
          <span>Simulation Configuration Track</span>
          <span className="text-indigo-650 ">Step {step} of {steps.length}</span>
        </div>
        
        {/* Dynamic Interactive Breadcrumbs */}
        <div className="relative flex items-center justify-between px-1">
          {steps.map((s, idx) => {
            const stepNum = idx + 1;
            const isCompleted = step > stepNum;
            const isActive = step === stepNum;
            return (
              <button
                key={s.id}
                disabled={stepNum > steps.length || (!isCompleted && !isActive)}
                onClick={() => setStep(stepNum)}
                className={`relative z-10 flex flex-col items-center focus:outline-none transition-all ${
                  isActive ? 'scale-105' : ''
                } ${(!isCompleted && !isActive) ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:scale-105'}`}
              >
                <div className={`w-7 h-7 rounded-full border text-[10px] font-bold flex items-center justify-center transition-all ${
                  isCompleted 
                    ? 'bg-emerald-500 border-emerald-500 text-white shadow-xs' 
                    : isActive
                      ? 'bg-slate-900  border-slate-900  text-white  shadow-md ring-2 ring-indigo-500/20'
                      : 'bg-white  border-slate-200  text-slate-400 '
                }`}>
                  {isCompleted ? '✓' : stepNum}
                </div>
                <span className={`text-[8px] font-bold uppercase tracking-wider mt-1.5 transition-colors hidden sm:inline ${
                  isActive 
                    ? 'text-slate-800 ' 
                    : isCompleted 
                      ? 'text-emerald-500' 
                      : 'text-slate-400 '
                }`}>
                  {s.id === 'interviewType' ? 'Sim' : s.id === 'specialization' ? 'Track' : s.id}
                </span>
              </button>
            );
          })}
          
          {/* Horizontal Connection bar */}
          <div className="absolute top-3.5 left-4 right-4 h-[2px] bg-slate-100  -z-0">
            <div 
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${((step - 1) / (steps.length - 1)) * 100}%` }}
            />
          </div>
        </div>
      </div>

      <div className="glass3d p-6 sm:p-7 rounded-[2rem] space-y-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-2">
            <div className="w-10 h-10 flex items-center justify-center bg-slate-100 text-slate-600 rounded-2xl shadow-sm border border-slate-200/50">
              {currentStepData.icon}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 leading-snug">
              {currentStepData.question}
            </h2>
          </div>
        </div>

        {step === 1 && (
          <div className="space-y-6 text-left p-6 sm:p-8 rounded-[1.5rem] bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/20 shadow-xs">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-5 h-5 text-amber-500 animate-pulse" />
              <h3 className="text-sm font-bold text-amber-700 uppercase tracking-wider">AI Dream Matcher</h3>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Describe your custom target career dream</label>
              <textarea
                value={dreamInput}
                onChange={(e) => setDreamInput(e.target.value)}
                placeholder="e.g., I want to build carbon capture automation, or design conversational AI models for child speech therapy..."
                className="w-full h-24 px-4 py-3 rounded-2xl border border-slate-200 bg-white/80 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400 font-sans text-sm leading-relaxed"
              />
              <p className="text-[11px] text-slate-400 leading-normal">
                Our dynamic <strong className="text-amber-500 font-semibold">Career Dream API</strong> uses advanced generative analysis to detect your exact target goal and synthesize tailored specialization metrics dynamically.
              </p>
            </div>

            {dreamError && (
              <p className="text-xs text-rose-500 font-semibold">{dreamError}</p>
            )}

            {dreamFeedback && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.98 }} 
                animate={{ opacity: 1, scale: 1 }} 
                className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/20 space-y-2"
              >
                <div className="flex items-center gap-2 text-amber-600">
                  <Sparkles className="w-3.5 h-3.5 animate-spin" />
                  <span className="text-[10px] font-bold uppercase tracking-wider">Dream Path Synthesized!</span>
                </div>
                <h4 className="text-lg font-bold text-slate-800">{dreamFeedback.goal}</h4>
                <p className="text-xs text-slate-500 leading-relaxed">{dreamFeedback.desc}</p>
              </motion.div>
            )}

            <button
              onClick={handleDreamMatch}
              disabled={isDreamLoading || !dreamInput.trim()}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-white font-bold text-sm tracking-wide hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
            >
              {isDreamLoading ? (
                <>
                  <RefreshCcw className="w-4 h-4 animate-spin" />
                  Synthesizing Customized Tracks...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  {dreamFeedback ? "Recalibrate & Proceed" : "Generate Custom Goal"}
                </>
              )}
            </button>
          </div>
        )}

        {step > 1 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
            {currentStepData.options.map((option) => {
              const isSelected = context[currentStepData.id as keyof CandidateContext] === option;
              return (
                <button
                  key={option}
                  onClick={() => handleOptionSelect(option)}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl border transition-all text-left group relative ${
                    isSelected
                      ? "border-indigo-650 bg-indigo-600 text-white shadow-md scale-[1.01]"
                      : "border-slate-200/60 bg-white/50 hover:bg-white hover:border-slate-300 hover:shadow-sm"
                  }`}
                >
                  {isSelected && (
                    <span className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-400 rounded-l-xl" />
                  )}

                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`shrink-0 w-3.5 h-3.5 rounded-full border flex items-center justify-center transition-all ${
                      isSelected
                        ? 'border-white bg-white'
                        : 'border-slate-300 bg-transparent'
                    }`}>
                      {isSelected && (
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-605" />
                      )}
                    </span>
                    <span className={`font-semibold text-xs sm:text-sm leading-snug transition-colors ${
                      isSelected ? "text-white" : "text-slate-700 group-hover:text-slate-900"
                    }`}>{option}</span>
                  </div>

                  <ChevronRight className={`w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-1 ${
                    isSelected ? "text-white/85" : "text-slate-400 group-hover:text-slate-650"
                  }`} />
                </button>
              );
            })}
          </div>
        )}

        {step === steps.length && (context.interviewType || isJamMode) && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex justify-center pt-8 border-t border-slate-100 mt-8"
          >
            <button
               onClick={() => { if (isJamMode && !context.interviewType) { setContext({ ...context, interviewType: "JAM (Just A Minute)" }); } onComplete(); }}
               disabled={isProcessing}
               className="w-full py-4 bg-blue-600 text-white rounded-full font-bold text-lg hover:bg-blue-700 transition-all shadow-[0_4px_14px_0_rgba(37,99,235,0.39)] hover:shadow-[0_6px_20px_rgba(37,99,235,0.23)] hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-3 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isProcessing ? "Starting Engine..." : "Start Interview Simulation"}
              {!isProcessing && <ChevronRight className="w-5 h-5 mx-1" />}
            </button>
          </motion.div>
        )}
      </div>

      <div className="flex items-center justify-center gap-3 mt-6">
        {step > 1 ? (
          <button
            onClick={() => setStep(step - 1)}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors uppercase tracking-widest flex items-center justify-center gap-2 px-4 py-2 rounded-full hover:bg-slate-100 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>
        ) : (
          <button
            onClick={onExit}
            className="text-xs font-semibold text-slate-400 hover:text-rose-500 transition-colors uppercase tracking-widest flex items-center justify-center gap-2 px-4 py-2 rounded-full hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            {isJamMode ? "Exit JAM" : "Exit Assessment"}
          </button>
        )}
        {step > 1 && (
          <button
            onClick={onExit}
            className="text-xs font-semibold text-slate-400 hover:text-rose-500 transition-colors uppercase tracking-widest flex items-center justify-center gap-2 px-4 py-2 rounded-full hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            {isJamMode ? "Exit JAM" : "Exit Assessment"}
          </button>
        )}
      </div>
    </motion.div>
  );
}

function InterviewRoom({ 
  studentReg,
  videoRef, 
  currentQuestion, 
  isRecording, 
  isProcessing,
  startRecording, 
  stopRecording, 
  onSubmit, 
  onExit,
  history,
  questionCount,
  totalQuestions,
  cameraError,
  liveMetrics,
  isSupported,
  lastCoaching,
  isSoftSkills = false,
}: {
  studentReg?: { name: string; collegeName: string; rollNumber: string } | null,
  videoRef: (node: HTMLVideoElement | null) => void,
  currentQuestion: string,
  isRecording: boolean,
  isProcessing: boolean,
  startRecording: () => void,
  stopRecording: () => Promise<{ base64: string, mimeType: string } | null>,
  onSubmit: (audioData?: { base64: string, mimeType: string }, textData?: string) => void,
  onExit?: () => void,
  history: InterviewMessage[],
  questionCount: number,
  totalQuestions: number,
  cameraError: string | null,
  liveMetrics?: { eyeContactPercent: number, isLookingAway: boolean, postureAlert: boolean },
  isSupported?: boolean,
  lastCoaching?: {
    strengths: string;
    weaknesses: string;
    perspective: string;
    betterExample: string;
    microExercise: string;
  } | null,
  isSoftSkills?: boolean,
}) {
  const [textData, setTextData] = useState('');
  const [activeCoachTab, setActiveCoachTab] = useState<'strengths' | 'weaknesses' | 'betterExample' | 'microExercise' | 'perspective'>('strengths');
  
  const submitAudio = async () => {
    const audioData = await stopRecording();
    const transcriptText = liveTranscript.trim();
    if (audioData || transcriptText) {
      onSubmit(audioData || undefined, transcriptText || undefined);
    } else {
      console.warn("AudioRecorder: No audio or transcription captured.");
    }
  };

  const submitText = () => {
    if (textData.trim()) {
      onSubmit(undefined, textData);
      setTextData('');
    }
  };

  const [isPreparing, setIsPreparing] = useState(false);
  const [prepCountdown, setPrepCountdown] = useState(30);
  const prepTimeLimit = 30;
  
  const [recordingTime, setRecordingTime] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');

  useEffect(() => {
    let recognition: any = null;
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (isRecording && !isPreparing && SpeechRecognition) {
      console.log('SpeechRecognition: Initializing continuous live speech recognition...');
      try {
        recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onresult = (event: any) => {
          let finalTranscript = '';
          let interimTranscript = '';

          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              finalTranscript += event.results[i][0].transcript;
            } else {
              interimTranscript += event.results[i][0].transcript;
            }
          }
          
          const combined = finalTranscript || interimTranscript;
          if (combined.trim()) {
            setLiveTranscript(combined);
          }
        };

        recognition.onerror = (event: any) => {
          console.warn('SpeechRecognition error:', event.error);
        };

        recognition.onend = () => {
          console.log('SpeechRecognition connection ended.');
          if (isRecording && !isPreparing && recognition) {
            try {
              recognition.start();
            } catch (err) {
              console.warn('SpeechRecognition restart failed:', err);
            }
          }
        };

        recognition.start();
      } catch (err) {
        console.error('SpeechRecognition startup error:', err);
      }
    } else {
      setLiveTranscript('');
    }

    return () => {
      if (recognition) {
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.onend = null;
        try {
          recognition.stop();
        } catch (e) {
          // Ignore
        }
      }
    };
  }, [isRecording, isPreparing]);

  useEffect(() => {
    if (currentQuestion) {
      if (isRecording) {
        stopRecording(); // ignoring the Promise as we are cancelling
      }
      setIsPreparing(true);
      setPrepCountdown(prepTimeLimit);
    }
  }, [currentQuestion]);

  useEffect(() => {
    let timer: any;
    if (isPreparing && !isProcessing) {
      timer = setInterval(() => {
        setPrepCountdown(c => {
          if (c <= 1) {
            clearInterval(timer);
            return 0;
          }
          return c - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isPreparing, isProcessing]);

  useEffect(() => {
    if (isPreparing && prepCountdown === 0 && !isProcessing) {
      setIsPreparing(false);
      startRecording();
    }
  }, [isPreparing, prepCountdown, isProcessing, startRecording]);

  useEffect(() => {
    let timer: any;
    if (isRecording && !isPreparing) {
      timer = setInterval(() => {
        setRecordingTime(t => t + 1);
      }, 1000);
    } else {
      setRecordingTime(0);
    }
    return () => clearInterval(timer);
  }, [isRecording, isPreparing]);

  const handleStartNow = () => {
    setIsPreparing(false);
    startRecording();
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-3 gap-8 lg:h-full lg:max-h-[85vh] mt-16 md:mt-0"
    >
      {/* Main Interview Area */}
      <div className="lg:col-span-2 flex flex-col gap-6">
        <div className="flex-1 relative rounded-[2rem] overflow-y-auto overflow-x-hidden glass3d flex flex-col items-center justify-start sm:justify-center p-4 sm:p-6 md:p-12 text-center shadow-lg border border-slate-200/50 pt-4 sm:pt-24 md:pt-20">
          {/* Decorative Background Elements */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-100/40 rounded-full blur-[120px] animate-pulse" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-purple-100/40 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '2s' }} />
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-[0.05]" />
          </div>

          {/* Top Bar: Left Question Indicator, Right Student Reg Badge & Exit Button */}
          <div className="w-full sm:absolute sm:top-6 sm:left-6 sm:right-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3 z-10 pointer-events-none mb-6 sm:mb-0">
            <div className="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto">
              <div className="flex items-center gap-2.5 sm:gap-3 bg-white/85 backdrop-blur-md px-3 sm:px-4 py-1.5 sm:py-2 rounded-full border border-slate-100 shadow-xs pointer-events-auto">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-xs font-bold shadow-md shadow-indigo-200 shrink-0">
                  {questionCount}
                </div>
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest whitespace-nowrap">Question {questionCount} of {totalQuestions}</span>
              </div>

              {onExit && (
                <button
                  onClick={onExit}
                  className="sm:hidden flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 hover:bg-rose-50 text-slate-600 hover:text-rose-600 border border-slate-200 hover:border-rose-200 text-xs font-semibold transition-all cursor-pointer shadow-xs active:scale-95 pointer-events-auto shrink-0"
                  title="Exit Assessment"
                  type="button"
                >
                  <X className="w-3.5 h-3.5 text-rose-500" />
                  <span>Exit</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 pointer-events-auto flex-wrap sm:flex-nowrap justify-between sm:justify-end w-full sm:w-auto">
              {studentReg && (
                <div className="flex items-center gap-2 md:gap-3 bg-white/85 backdrop-blur-md px-3 sm:px-4 py-1.5 sm:py-2 rounded-full border border-slate-100 shadow-xs flex-wrap sm:flex-nowrap text-left">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                  <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold flex items-center truncate">
                    Student:
                    <span className="text-slate-800 font-bold ml-1 normal-case font-sans truncate">
                      {studentReg.name}
                    </span>
                  </div>
                  <div className="hidden sm:block h-3 w-px bg-slate-200" />
                  <div className="text-[10px] font-mono text-slate-500 uppercase tracking-wider flex items-center shrink-0">
                    Roll:
                    <span className="text-slate-800 font-bold ml-1 font-mono">
                      {studentReg.rollNumber}
                    </span>
                  </div>
                </div>
              )}

              {onExit && (
                <button
                  onClick={onExit}
                  className="hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/90 hover:bg-rose-50 text-slate-600 hover:text-rose-600 border border-slate-200 hover:border-rose-200 text-xs font-semibold transition-all cursor-pointer shadow-xs active:scale-95 shrink-0"
                  title="Exit Assessment"
                  type="button"
                >
                  <X className="w-3.5 h-3.5 text-rose-500" />
                  <span>Exit Assessment</span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-6 max-w-2xl relative z-10 w-full mx-auto">
            <div className="flex justify-center">
              <div className="relative">
                <motion.div 
                  animate={{ 
                    scale: [1, 1.2, 1], 
                    rotate: [0, 90, 180, 270, 360],
                    opacity: [0.2, 0.4, 0.2] 
                  }}
                  transition={{ repeat: Infinity, duration: 10, ease: "linear" }}
                  className="absolute inset-0 bg-gradient-to-tr from-indigo-500 to-purple-500 blur-3xl rounded-full" 
                />
                <div className="relative p-8 bg-white  rounded-3xl border border-slate-100  shadow-[0_8px_30px_rgb(0,0,0,0.12)]">
                  <Logo className="w-12 h-12" />
                </div>
              </div>
            </div>
            
            <AnimatePresence mode="wait">
              <motion.div
                key={currentQuestion}
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 1.05, y: -20 }}
                transition={{ type: "spring", damping: 20, stiffness: 100 }}
                className="space-y-4"
              >
                <h2 className="text-xl md:text-2xl font-bold leading-tight text-slate-900 tracking-tight">
                  {currentQuestion}
                </h2>
                <div className="flex justify-center gap-1">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="w-12 h-1 bg-slate-100 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ x: "-100%" }}
                        animate={{ x: "100%" }}
                        transition={{ repeat: Infinity, duration: 2, delay: i * 0.4 }}
                        className="w-full h-full bg-indigo-400/30"
                      />
                    </div>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>


            {/* Real-time Psychological Coach feedback for Soft Skills */}
            {isSoftSkills && lastCoaching && (
              <motion.div 
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-6 w-full text-left bg-gradient-to-br from-teal-50/75 to-indigo-50/50   p-6 rounded-2xl border border-teal-100/50  shadow-sm space-y-4"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-teal-500 text-white rounded-lg shadow-md shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold font-sans text-slate-800  uppercase tracking-wider">
                      Coach's Adaptive Developmental feedback
                    </h4>
                    <p className="text-[10px] font-mono text-slate-500">
                      Based on your previous response. Actions & micro-drills:
                    </p>
                  </div>
                </div>

                {/* Tabs Switcher */}
                <div className="flex flex-wrap gap-1.5 p-1 bg-white/75  rounded-xl border border-slate-100 ">
                  {[
                    { key: 'strengths', label: 'Strengths', icon: <CheckCircle2 className="w-3.5 h-3.5" /> },
                    { key: 'weaknesses', label: 'Improvement', icon: <Target className="w-3.5 h-3.5" /> },
                    { key: 'betterExample', label: 'Reframed Example', icon: <Lightbulb className="w-3.5 h-3.5" /> },
                    { key: 'microExercise', label: 'Daily Drill', icon: <Zap className="w-3.5 h-3.5" /> },
                    { key: 'perspective', label: 'Psych Note', icon: <Brain className="w-3.5 h-3.5" /> }
                  ].map(tab => (
                    <button
                      key={tab.key}
                      onClick={() => setActiveCoachTab(tab.key as any)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                        activeCoachTab === tab.key
                          ? 'bg-gradient-to-r from-teal-500 to-indigo-600 text-white shadow-md'
                          : 'text-slate-600  hover:bg-slate-100 '
                      }`}
                    >
                      {tab.icon}
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Tab Output Box */}
                <div className="text-xs text-slate-700  leading-relaxed min-h-[3rem] p-4 bg-white/40  rounded-xl border border-slate-100 ">
                  {activeCoachTab === 'strengths' && (
                    <div className="space-y-1.5">
                      <p className="font-bold text-teal-600  text-[11px] uppercase tracking-wider font-sans">Strong Psychological Markers Detected:</p>
                      <p>{lastCoaching.strengths}</p>
                    </div>
                  )}
                  {activeCoachTab === 'weaknesses' && (
                    <div className="space-y-1.5">
                      <p className="font-bold text-amber-600  text-[11px] uppercase tracking-wider font-sans">Growth & Refinement Area:</p>
                      <p>{lastCoaching.weaknesses}</p>
                    </div>
                  )}
                  {activeCoachTab === 'betterExample' && (
                    <div className="space-y-1.5">
                      <p className="font-bold text-indigo-600  text-[11px] uppercase tracking-wider font-sans">Try Reframing Formulations Like This:</p>
                      <p className="italic font-sans border-l-2 border-indigo-400 pl-3">{lastCoaching.betterExample}</p>
                    </div>
                  )}
                  {activeCoachTab === 'microExercise' && (
                    <div className="space-y-1.5">
                      <p className="font-bold text-purple-600  text-[11px] uppercase tracking-wider font-sans">Micro Developmental Drill Exercise:</p>
                      <p>{lastCoaching.microExercise}</p>
                    </div>
                  )}
                  {activeCoachTab === 'perspective' && (
                    <div className="space-y-1.5">
                      <p className="font-bold text-blue-600  text-[11px] uppercase tracking-wider font-sans">Psychological & HR Perspective:</p>
                      <p>{lastCoaching.perspective}</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
            
            {isRecording && !isPreparing && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mt-8 inline-flex items-center gap-3 bg-red-50  border border-red-100  rounded-full px-6 py-3 shadow-sm"
              >
                <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.6)]" />
                <span className="font-mono font-bold text-red-600  text-lg">
                  {formatTime(recordingTime)}
                </span>
                <span className="text-sm font-medium text-red-800  ml-2">Recording Response</span>
              </motion.div>
            )}
          </div>
        </div>
      </div>

      {/* Sidebar: Video & History */}
      <div className="flex flex-col gap-6">
        <div className="aspect-video rounded-3xl overflow-hidden border border-slate-100 shadow-xl relative group video-glow bg-slate-100 flex items-center justify-center">
          {cameraError ? (
            <div className="text-center p-6 space-y-4 z-20">
              <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center mx-auto">
                <AlertCircle className="w-6 h-6 text-red-400" />
              </div>
              <p className="text-sm font-medium text-red-200">{cameraError}</p>
              <p className="text-xs text-slate-500">The interview will continue without video.</p>
              <button 
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-white/10 hover:bg-white/20 text-slate-900 rounded-lg text-sm font-medium transition-colors"
              >
                Reload to Retry
              </button>
            </div>
          ) : (
            <video 
              ref={videoRef} 
              autoPlay 
              muted 
              playsInline 
              className="w-full h-full object-cover mirror opacity-90 group-hover:opacity-100 transition-opacity absolute inset-0"
            />
          )}
          <div className="absolute inset-0 border-[12px] border-white/5 pointer-events-none z-10" />
          <div className="absolute top-4 left-4 bg-black/40 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-widest flex items-center gap-2 border border-white/10 z-20">
            <div className={`w-2 h-2 rounded-full animate-pulse ${cameraError ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]' : 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]'}`} />
            <span className="text-slate-900">{cameraError ? 'Feed Error' : 'Secure Feed'}</span>
          </div>
          
          {isSupported && liveMetrics && !cameraError && (
            <div className="absolute bottom-4 left-4 glass px-3 py-1.5 rounded-full text-[10px] font-mono uppercase tracking-widest flex items-center gap-2 border border-white/10 z-20 shadow-lg">
              <div
                className={`w-2 h-2 rounded-full transition-colors ${
                  liveMetrics.isLookingAway
                    ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]'
                    : liveMetrics.eyeContactPercent > 0 && liveMetrics.eyeContactPercent < 50
                    ? 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]'
                    : 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]'
                }`}
              />
              <span className="text-slate-900 font-bold whitespace-nowrap">
                {liveMetrics.isLookingAway ? 'Look at camera ↑' : 'Eye contact ✓'}
              </span>
              {liveMetrics.postureAlert && (
                <>
                  <span className="w-px h-3 bg-slate-900/30 mx-1" />
                  <span className="text-amber-800 font-bold">Sit still</span>
                </>
              )}
            </div>
          )}
          
          {/* Corner accents */}
          <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-white/20 m-4 rounded-tr-lg" />
          <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-white/20 m-4 rounded-bl-lg" />
        </div>
        <div className="space-y-2">
          <p className="text-[10px] font-mono text-slate-500 uppercase tracking-[0.2em] text-center">
            Biometric Verification Active
          </p>
          <div className="flex justify-center gap-1">
            {[1, 2, 3, 4, 5].map(i => (
              <motion.div 
                key={i}
                animate={{ opacity: [0.2, 1, 0.2] }}
                transition={{ repeat: Infinity, duration: 2, delay: i * 0.2 }}
                className="w-1 h-1 bg-indigo-500 rounded-full"
              />
            ))}
          </div>
        </div>

        {isProcessing && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-indigo-600 rounded-2xl p-6 text-slate-900 shadow-xl shadow-indigo-200 relative overflow-hidden"
          >
            <motion.div 
              animate={{ x: ["-100%", "200%"] }}
              transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
              className="absolute top-0 left-0 w-1/2 h-full bg-white/20 skew-x-12"
            />
            <div className="flex items-center gap-4 relative z-10">
              <RefreshCcw className="w-6 h-6 animate-spin" />
              <div className="space-y-1">
                <p className="text-xs font-mono uppercase tracking-widest opacity-80">Neural Engine</p>
                <p className="text-sm font-bold">Synthesizing Response...</p>
              </div>
            </div>
          </motion.div>
        )}

        <div className="glass3d  rounded-[2rem] p-6 shadow-md relative overflow-hidden">
          {isRecording && !isPreparing && (
            <div className="absolute inset-0 pointer-events-none">
              <motion.div 
                animate={{ opacity: [0.1, 0.2, 0.1] }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="absolute inset-0 bg-red-100/30"
              />
            </div>
          )}
          
          <div className="flex flex-col gap-4 relative z-10 w-full">
            <div className="flex justify-between items-center w-full">
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${isRecording && !isPreparing ? 'bg-red-500 animate-pulse' : 'bg-slate-300'}`} />
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Voice Link</span>
              </div>
              <div className="flex items-center h-4">
                {isRecording && !isPreparing ? (
                  <div className="flex gap-[2px] items-end h-4">
                    {[...Array(6)].map((_, i) => (
                      <motion.div
                        key={i}
                        animate={{ height: [4, Math.random() * 12 + 4, 4] }}
                        transition={{ repeat: Infinity, duration: 0.5, delay: i * 0.05 }}
                        className="w-[3px] bg-red-400 rounded-full"
                      />
                    ))}
                  </div>
                ) : (
                  <p className="text-[10px] text-slate-600 font-medium italic">
                    {isPreparing ? "Initializing..." : "Waiting"}
                  </p>
                )}
              </div>
            </div>

            {isRecording && !isPreparing && (
              <div className="py-6 flex flex-col items-center justify-center space-y-5 w-full">
                <div className="text-sm font-medium text-red-600 animate-pulse">Recording... Speak your answer.</div>
                <div className="flex gap-1 h-8 items-center">
                  {[...Array(12)].map((_, i) => (
                    <motion.div
                      key={i}
                      animate={{ height: [8, Math.random() * 24 + 8, 8] }}
                      transition={{ repeat: Infinity, duration: 0.5, delay: i * 0.05 }}
                      className="w-1 bg-red-500 rounded-full"
                    />
                  ))}
                </div>

                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="w-full mt-4 p-4 rounded-xl bg-slate-50 border border-slate-100 flex flex-col gap-1.5 shadow-inner"
                >
                  <p className="text-[10px] font-mono text-slate-400 uppercase tracking-widest flex items-center gap-1.5 justify-center">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
                    Proctoring Enabled
                  </p>
                  <p className="text-xs text-slate-500 min-h-[2.5rem] flex items-center justify-center text-center leading-relaxed px-4">
                    Secure voice assessor is actively streaming. Please answer the question fully.
                  </p>
                </motion.div>
              </div>
            )}

            {!isRecording && !isPreparing && (
              <div className="space-y-2">
                <textarea
                  value={textData}
                  onChange={(e) => setTextData(e.target.value)}
                  placeholder="Type your answer here as a fallback..."
                  className="w-full h-32 p-3 text-sm bg-white/50 border border-slate-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-indigo-400/50"
                  disabled={isProcessing}
                />
              </div>
            )}

            {!isRecording && !isPreparing ? (
              <div className="flex flex-col gap-3 w-full">
                <div className="flex gap-3 w-full">
                   <motion.button
                    whileHover={!(isPreparing || isProcessing) ? { scale: 1.02 } : {}}
                    whileTap={!(isPreparing || isProcessing) ? { scale: 0.98 } : {}}
                    onClick={startRecording}
                    disabled={isProcessing || isPreparing}
                    className="w-full py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 shadow-sm bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                  >
                    <Mic className="w-4 h-4" />
                    Start Recording
                  </motion.button>
                  <motion.button
                    whileHover={!(isPreparing || isProcessing) ? { scale: 1.02 } : {}}
                    whileTap={!(isPreparing || isProcessing) ? { scale: 0.98 } : {}}
                    onClick={submitText}
                    disabled={isProcessing || isPreparing || !textData.trim()}
                    className={`w-full py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 ${textData.trim() ? 'bg-slate-900 text-white cursor-pointer' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}
                  >
                    <Send className="w-4 h-4" />
                    Submit Text
                  </motion.button>
                </div>
                
                <motion.button
                  whileHover={!(isPreparing || isProcessing) ? { scale: 1.01 } : {}}
                  whileTap={!(isPreparing || isProcessing) ? { scale: 0.99 } : {}}
                  onClick={() => onSubmit(undefined, "[Silence / No response provided]")}
                  disabled={isProcessing || isPreparing}
                  className="w-full py-2.5 rounded-xl text-slate-500 hover:text-slate-800   font-semibold text-xs border border-dashed border-slate-300  hover:border-slate-400 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 bg-slate-50/50 "
                >
                  <AlertCircle className="w-3.5 h-3.5" />
                  Skip Question (Submit No Answer)
                </motion.button>
              </div>
            ) : (
                <motion.button
                  whileHover={!(isPreparing || isProcessing) ? { scale: 1.02, boxShadow: "0 10px 25px -5px rgba(220, 38, 38, 0.2)" } : {}}
                  whileTap={!(isPreparing || isProcessing) ? { scale: 0.98 } : {}}
                  onClick={isRecording && !isPreparing ? submitAudio : undefined}
                  disabled={isProcessing || isPreparing}
                  className="w-full py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 shadow-sm bg-red-600 text-white shadow-red-200 cursor-pointer disabled:opacity-50"
                >
                  <Square className="w-4 h-4 fill-current" />
                  Stop & Submit Answer
                </motion.button>
            )}
            
          </div>
        </div>

        <AnimatePresence>
          {isPreparing && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-indigo-50 border border-indigo-100 rounded-3xl p-6 flex flex-col items-center text-center overflow-hidden"
            >
              <p className="text-xs text-indigo-500 font-bold font-mono uppercase tracking-[0.1em] mb-2">
                Prep Time
              </p>
              <div className="text-5xl font-black text-indigo-600 mb-4 tabular-nums">
                0:{prepCountdown.toString().padStart(2, '0')}
              </div>
              <button
                onClick={handleStartNow}
                className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold text-sm shadow-md hover:bg-indigo-700 transition"
              >
                Start Answering Now
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

function LoadingReportPhase({ status }: { status: string }) {
  const steps = [
    "Sequencing communication patterns",
    "Analyzing emotional intelligence",
    "Evaluating stress response",
    "Synthesizing soft-skill DNA",
    "Compiling your SynQ credential"
  ];
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentStep(prev => (prev + 1) % steps.length);
    }, 900);
    return () => clearInterval(interval);
  }, []);

  const headline =
    status === 'queued' ? "You're in the queue"
    : status === 'processing' ? "Generating your report"
    : "Synthesizing your credential";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center p-6 text-center"
      style={{ background: 'var(--ss-ink)' }}
    >
      <div className="w-full max-w-md">
        {/* Status header */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <span className="w-2 h-2 rounded-full bg-signal animate-pulse" />
          <span className="data-label" style={{ color: 'var(--ss-signal)' }}>
            {status === 'queued' ? 'QUEUED' : 'PROCESSING'} · SYNQ ENGINE
          </span>
        </div>

        <h2 className="font-display text-3xl font-bold mb-2" style={{ color: 'var(--ss-text)' }}>
          {headline}
        </h2>
        <p className="text-sm mb-10" style={{ color: 'var(--ss-muted)' }}>
          This usually takes under a minute. You can keep this tab open.
        </p>

        {/* Skeleton of the credential card — communicates the shape that's coming. */}
        <div className="synq-credential p-6 text-left space-y-5">
          <div className="flex items-center justify-between">
            <div className="ss-skeleton h-3 w-24" />
            <div className="ss-skeleton h-6 w-16" />
          </div>
          <div className="ss-skeleton h-20 w-full" />
          <div className="grid grid-cols-3 gap-3">
            <div className="ss-skeleton h-12" />
            <div className="ss-skeleton h-12" />
            <div className="ss-skeleton h-12" />
          </div>
          <div className="ss-skeleton h-3 w-3/4" />
          <div className="ss-skeleton h-3 w-2/3" />
        </div>

        {/* Live step ticker in mono, so it reads like an instrument log. */}
        <div className="mt-8 h-5">
          <AnimatePresence mode="wait">
            <motion.p
              key={currentStep}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="font-mono text-xs tracking-widest uppercase"
              style={{ color: 'var(--ss-muted)' }}
            >
              {steps[currentStep]}<span style={{ color: 'var(--ss-signal)' }}>_</span>
            </motion.p>
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}

import { JamRoom } from './components/JamRoom';
import { JamReportView } from './components/JamReportView';

export default function App() {
  return (
    <Routes>
      <Route path="/*" element={<MainApp />} />
      <Route path="/tpo-dashboard" element={<React.Suspense fallback={<div className="min-h-screen flex items-center justify-center text-white"><RefreshCcw className="w-8 h-8 animate-spin" /></div>}><TpoDashboard /></React.Suspense>} />
    </Routes>
  );
}
