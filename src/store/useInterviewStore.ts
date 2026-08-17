import { create } from 'zustand';
import { CandidateContext, InterviewMessage, Phase } from '../types';

export interface StudentRegistrationData {
  name: string;
  collegeName: string;
  rollNumber: string;
}

type TabFocusEvent = {
  type: string;
  timestamp: number;
  questionNumber: number;
};

type Updater<T> = T | ((current: T) => T);

interface InterviewCheckpoint {
  savedAt: number;
  context: CandidateContext;
  history: InterviewMessage[];
  summary: string;
  questionCount: number;
  currentQuestion: string;
  studentReg: StudentRegistrationData | null;
  tabFocusEvents: TabFocusEvent[];
}

interface InterviewState {
  phase: Phase;
  context: CandidateContext;
  history: InterviewMessage[];
  summary: string;
  questionCount: number;
  currentQuestion: string;
  isJamMode: boolean;
  tabFocusEvents: TabFocusEvent[];
  setPhase: (phase: Phase) => void;
  setContext: (context: Updater<CandidateContext>) => void;
  setHistory: (history: Updater<InterviewMessage[]>) => void;
  setSummary: (summary: Updater<string>) => void;
  setQuestionCount: (questionCount: Updater<number>) => void;
  setCurrentQuestion: (currentQuestion: Updater<string>) => void;
  setIsJamMode: (isJamMode: boolean) => void;
  setTabFocusEvents: (tabFocusEvents: Updater<TabFocusEvent[]>) => void;
  saveCheckpoint: (studentReg: StudentRegistrationData | null) => void;
  restoreFromCheckpoint: () => StudentRegistrationData | null;
  clearCheckpoint: () => void;
}

const INTERVIEW_CHECKPOINT_KEY = 'skillsynth_interview_checkpoint';
const CHECKPOINT_MAX_AGE_MS = 2 * 60 * 60 * 1000;

const initialContext: CandidateContext = {
  goal: '',
  specialization: '',
  level: '',
  education: '',
  confidence: '',
  struggle: '',
  interviewType: '',
};

const resolveUpdate = <T,>(value: Updater<T>, current: T): T =>
  typeof value === 'function' ? (value as (current: T) => T)(current) : value;

export const useInterviewStore = create<InterviewState>()((set, get) => ({
  phase: Phase.LANDING,
  context: initialContext,
  history: [],
  summary: '',
  questionCount: 0,
  currentQuestion: '',
  isJamMode: false,
  tabFocusEvents: [],
  setPhase: (phase) => set({ phase }),
  setContext: (context) => set((state) => ({ context: resolveUpdate(context, state.context) })),
  setHistory: (history) => set((state) => ({ history: resolveUpdate(history, state.history) })),
  setSummary: (summary) => set((state) => ({ summary: resolveUpdate(summary, state.summary) })),
  setQuestionCount: (questionCount) => set((state) => ({ questionCount: resolveUpdate(questionCount, state.questionCount) })),
  setCurrentQuestion: (currentQuestion) => set((state) => ({ currentQuestion: resolveUpdate(currentQuestion, state.currentQuestion) })),
  setIsJamMode: (isJamMode) => set({ isJamMode }),
  setTabFocusEvents: (tabFocusEvents) => set((state) => ({ tabFocusEvents: resolveUpdate(tabFocusEvents, state.tabFocusEvents) })),
  saveCheckpoint: (studentReg) => {
    const { phase, isJamMode, context, history, summary, questionCount, currentQuestion, tabFocusEvents } = get();
    if (phase !== Phase.INTERVIEW || isJamMode || history.length === 0) return;

    try {
      const checkpoint: InterviewCheckpoint = {
        savedAt: Date.now(),
        context,
        history,
        summary,
        questionCount,
        currentQuestion,
        studentReg,
        tabFocusEvents,
      };
      localStorage.setItem(INTERVIEW_CHECKPOINT_KEY, JSON.stringify(checkpoint));
    } catch (error) {
      console.warn('Failed to checkpoint interview:', error);
    }
  },
  restoreFromCheckpoint: () => {
    try {
      const raw = localStorage.getItem(INTERVIEW_CHECKPOINT_KEY);
      if (!raw) return null;

      const checkpoint = JSON.parse(raw) as Partial<InterviewCheckpoint>;
      if (!Array.isArray(checkpoint.history) || checkpoint.history.length === 0) return null;
      if (Date.now() - (checkpoint.savedAt || 0) > CHECKPOINT_MAX_AGE_MS) {
        localStorage.removeItem(INTERVIEW_CHECKPOINT_KEY);
        return null;
      }

      set({
        context: checkpoint.context || initialContext,
        history: checkpoint.history,
        summary: checkpoint.summary || '',
        questionCount: checkpoint.questionCount || 0,
        currentQuestion: checkpoint.currentQuestion || '',
        tabFocusEvents: Array.isArray(checkpoint.tabFocusEvents) ? checkpoint.tabFocusEvents : [],
        phase: Phase.INTERVIEW,
      });
      return checkpoint.studentReg || null;
    } catch (error) {
      console.warn('Failed to restore interview checkpoint:', error);
      return null;
    }
  },
  clearCheckpoint: () => {
    try {
      localStorage.removeItem(INTERVIEW_CHECKPOINT_KEY);
    } catch {
      // Storage may be unavailable in private browsing contexts.
    }
  },
}));
