import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import { 
  Play, 
  CheckCircle, 
  Lock, 
  Award, 
  Flame, 
  Activity, 
  Sparkles, 
  Clock,
  Calendar,
  Mic,
  X,
  Target
} from 'lucide-react';
import { db, setDoc, doc, getDoc, serverTimestamp } from '../firebase';
import { useAuthStore } from '../store/useAuthStore';

// Rigidly defined skill dimensions
type SkillDimension = 'communication' | 'confidence' | 'clarity' | 'fluency' | 'problemSolving' | 'leadership' | 'adaptability';

interface DailyTask {
  id: string;
  title: string;
  description: string;
  skillDimension: SkillDimension;
  durationMinutes: number;
}

interface Badge {
  id: string;
  name: string;
  earnedAt: string;
}

interface GamificationStats {
  currentStreak: number;
  longestStreak: number;
  totalCompleted: number;
  badges: Badge[];
}

// 7 approved micro-assessment cards with complete exact copy (no truncation, no ellipsis):
// Row 1: Mirror Check-in, Elevator Pitch, Explain Like I'm 5 (+ Active Streak)
// Row 2: Tongue Twister Sprint, Worst-Case Scenario, Constructive Feedback, Role Reversal
const DEFAULT_DRILLS: DailyTask[] = [
  {
    id: "drill_mirror",
    title: "Mirror Check-in",
    description: "Talk to yourself in front of a mirror for 5 minutes and practice speaking with confidence.",
    skillDimension: "confidence",
    durationMinutes: 5
  },
  {
    id: "drill_elevator",
    title: "Elevator Pitch",
    description: "Practice your elevator pitch and introduce yourself clearly and confidently in 30 seconds.",
    skillDimension: "communication",
    durationMinutes: 2
  },
  {
    id: "drill_eli5",
    title: "Explain Like I'm 5",
    description: "Explain a complex concept from your field using simple words that anyone can understand.",
    skillDimension: "clarity",
    durationMinutes: 3
  },
  {
    id: "drill_twister",
    title: "Tongue Twister Sprint",
    description: "Read a few tongue twisters aloud to improve pronunciation, articulation, and speaking fluency.",
    skillDimension: "fluency",
    durationMinutes: 3
  },
  {
    id: "drill_worstcase",
    title: "Worst-Case Scenario",
    description: "Brainstorm aloud for 5 minutes on how you would handle a difficult worst-case situation.",
    skillDimension: "problemSolving",
    durationMinutes: 5
  },
  {
    id: "drill_feedback",
    title: "Constructive Feedback",
    description: "Practice giving constructive feedback in a positive, specific, and respectful way.",
    skillDimension: "leadership",
    durationMinutes: 4
  },
  {
    id: "drill_perspective",
    title: "Role Reversal",
    description: "Spend 5 minutes arguing for the opposite side of an issue to practice adaptability.",
    skillDimension: "adaptability",
    durationMinutes: 5
  }
];

const BADGE_TEMPLATES = [
  { id: 'first_drill', name: 'First Drill', desc: 'Completed your first daily drill assessment' },
  { id: 'streak_3', name: '3-Day Streak', desc: 'Maintained a 3-day active practice streak' },
  { id: 'streak_7', name: '7-Day Streak', desc: 'Maintained a 7-day active practice streak' },
  { id: 'streak_14', name: '14-Day Streak', desc: 'Maintained a 14-day active practice streak' },
  { id: 'drills_10', name: '10 Drills', desc: 'Completed 10 daily drill sessions' },
  { id: 'drills_30', name: '30 Drills', desc: 'Completed 30 daily drill sessions' },
];

export function DailyDrill({ dbPermissionError }: { dbPermissionError?: boolean }) {
  const user = useAuthStore((state) => state.user);
  const onLogin = useAuthStore((state) => state.login);
  // Date setup
  const getLocalDateStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')}`;
  };

  const getYesterdayDateStr = () => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')}`;
  };

  const todayDate = getLocalDateStr();
  const yesterdayDate = getYesterdayDateStr();

  // Component states
  const [loading, setLoading] = useState(true);
  const [completed, setCompleted] = useState(false);
  const [completedTaskIds, setCompletedTaskIds] = useState<string[]>([]);
  const [selectedTask, setSelectedTask] = useState<DailyTask | null>(null);
  
  const [isActive, setIsActive] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(0);
  
  // Gamification & stats
  const [stats, setStats] = useState<GamificationStats>({
    currentStreak: 0,
    longestStreak: 0,
    totalCompleted: 0,
    badges: []
  });
  
  // Toast notifications for badge awards
  const [newBadge, setNewBadge] = useState<string | null>(null);

  // Load stats and check today's status on mount/sign-in
  useEffect(() => {
    const loadState = async () => {
      setLoading(true);
      try {
        let savedStats: GamificationStats | null = null;
        let todayCompleted = false;
        let todayCompletedIds: string[] = [];

        if (user && !dbPermissionError) {
          try {
            const progressRef = doc(db, "users", user.uid, "dailyProgress", todayDate);
            const progressSnap = await getDoc(progressRef);
            if (progressSnap.exists()) {
              const data = progressSnap.data();
              todayCompleted = !!data.completed;
              todayCompletedIds = data.completedTaskIds || [];
            }
            const userRef = doc(db, "users", user.uid);
            const userSnap = await getDoc(userRef);
            if (userSnap.exists() && userSnap.data().gamificationStats) {
              savedStats = userSnap.data().gamificationStats;
            }
          } catch (e) {
            console.warn("Firestore access restricted, using localStorage.", e);
          }
        }

        if (user) {
          const localProgressKey = `skillsynth_daily_progress_${todayDate}`;
          const localProgress = localStorage.getItem(localProgressKey);
          if (localProgress) {
            const parsed = JSON.parse(localProgress);
            todayCompleted = !!parsed.completed;
            todayCompletedIds = parsed.completedTaskIds || [];
          }
        }

        setCompleted(todayCompleted);
        setCompletedTaskIds(todayCompletedIds);
        if (savedStats) {
          setStats(savedStats);
        }
      } catch (err) {
        console.error("Failed to load daily drill state:", err);
      } finally {
        setLoading(false);
      }
    };

    loadState();
  }, [user, dbPermissionError, todayDate]);

  // Timer tick
  useEffect(() => {
    let interval: any = null;
    if (isActive && timeRemaining > 0) {
      interval = setInterval(() => {
        setTimeRemaining(prev => prev - 1);
      }, 1000);
    } else if (timeRemaining === 0 && isActive && selectedTask) {
      setIsActive(false);
      triggerCompletion(selectedTask.id);
    }
    return () => clearInterval(interval);
  }, [isActive, timeRemaining, selectedTask]);

  // Complete a drill
  const triggerCompletion = async (taskId: string) => {
    if (completedTaskIds.includes(taskId)) {
      setSelectedTask(null);
      return;
    }

    try {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 }
      });
    } catch (e) {
      // Confetti fallback
    }

    const newCompletedIds = [...completedTaskIds, taskId];
    setCompletedTaskIds(newCompletedIds);
    setCompleted(true);
    setSelectedTask(null);

    let newCurrentStreak = stats.currentStreak;
    let newLongestStreak = stats.longestStreak;
    const newTotalCompleted = stats.totalCompleted + 1;

    if (completedTaskIds.length === 0) {
      let completedYesterday = false;
      if (user) {
        const yestProgressKey = `skillsynth_daily_progress_${yesterdayDate}`;
        const yestProgress = localStorage.getItem(yestProgressKey);
        if (yestProgress && JSON.parse(yestProgress).completed) {
          completedYesterday = true;
        }
      }

      if (completedYesterday || newCurrentStreak === 0) {
        newCurrentStreak += 1;
      } else {
        newCurrentStreak = 1;
      }

      if (newCurrentStreak > newLongestStreak) {
        newLongestStreak = newCurrentStreak;
      }
    }

    const currentBadges = [...stats.badges];
    const earnedBadgeIds = currentBadges.map(b => b.id);
    const nowIso = new Date().toISOString();

    if (!earnedBadgeIds.includes('first_drill')) {
      currentBadges.push({ id: 'first_drill', name: 'First Drill', earnedAt: nowIso });
      setNewBadge('First Drill');
    }
    if (newCurrentStreak >= 3 && !earnedBadgeIds.includes('streak_3')) {
      currentBadges.push({ id: 'streak_3', name: '3-Day Streak', earnedAt: nowIso });
      setNewBadge('3-Day Streak');
    }
    if (newCurrentStreak >= 7 && !earnedBadgeIds.includes('streak_7')) {
      currentBadges.push({ id: 'streak_7', name: '7-Day Streak', earnedAt: nowIso });
      setNewBadge('7-Day Streak');
    }
    if (newCurrentStreak >= 14 && !earnedBadgeIds.includes('streak_14')) {
      currentBadges.push({ id: 'streak_14', name: '14-Day Streak', earnedAt: nowIso });
      setNewBadge('14-Day Streak');
    }
    if (newTotalCompleted >= 10 && !earnedBadgeIds.includes('drills_10')) {
      currentBadges.push({ id: 'drills_10', name: '10 Drills', earnedAt: nowIso });
      setNewBadge('10 Drills');
    }
    if (newTotalCompleted >= 30 && !earnedBadgeIds.includes('drills_30')) {
      currentBadges.push({ id: 'drills_30', name: '30 Drills', earnedAt: nowIso });
      setNewBadge('30 Drills');
    }

    const updatedStats: GamificationStats = {
      currentStreak: newCurrentStreak,
      longestStreak: newLongestStreak,
      totalCompleted: newTotalCompleted,
      badges: currentBadges
    };

    setStats(updatedStats);

    if (user) {
      localStorage.setItem('skillsynth_gamification', JSON.stringify(updatedStats));
      const localProgressKey = `skillsynth_daily_progress_${todayDate}`;
      localStorage.setItem(localProgressKey, JSON.stringify({ completed: true, completedTaskIds: newCompletedIds }));

      if (!dbPermissionError) {
        try {
          const progressRef = doc(db, "users", user.uid, "dailyProgress", todayDate);
          await setDoc(progressRef, {
            completed: true,
            completedTaskIds: newCompletedIds,
            updatedAt: serverTimestamp()
          }, { merge: true });

          const userRef = doc(db, "users", user.uid);
          await setDoc(userRef, {
            gamificationStats: updatedStats
          }, { merge: true });
        } catch (e) {
          console.warn("Firestore save failed, state kept in localStorage:", e);
        }
      }
    }
  };

  const getDimensionColor = (dim: SkillDimension) => {
    switch (dim) {
      case 'confidence': return 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]';
      case 'communication': return 'bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE]';
      case 'clarity': return 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]';
      case 'fluency': return 'bg-[#FFF1F2] text-[#9F1239] border-[#FECDD3]';
      case 'problemSolving': return 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]';
      case 'leadership': return 'bg-[#FAF5FF] text-[#581C87] border-[#E9D5FF]';
      case 'adaptability': return 'bg-[#FEF3C7] text-[#78350F] border-[#FDE68A]';
      default: return 'bg-[#FBFAF7] text-[#111111] border-[#D8D3C9]';
    }
  };

  const getDimensionLabel = (dim: SkillDimension) => {
    return dim.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const handleTaskClick = (task: DailyTask) => {
    setSelectedTask(task);
    setTimeRemaining(task.durationMinutes * 60);
    setIsActive(false);
  };

  const closeModal = () => {
    setSelectedTask(null);
    setIsActive(false);
  };

  const renderTaskCard = (task: DailyTask) => {
    const isDone = completedTaskIds.includes(task.id);
    return (
      <div 
        key={task.id}
        onClick={() => handleTaskClick(task)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleTaskClick(task);
          }
        }}
        className={`p-4 sm:p-5 rounded-[22px] border transition-all duration-300 cursor-pointer group flex flex-col justify-between h-full min-h-[210px] text-left select-none ${
          isDone 
            ? 'bg-[#E8E2D5]/60 border-[#D8D3C9] scale-[0.99]' 
            : 'bg-[#FBFAF7] border-[#D8D3C9] hover:border-[#8B6B4A]/70 hover:shadow-[0_8px_25px_rgba(23,20,17,0.06)] hover:-translate-y-0.5'
        }`}
      >
        <div className="flex items-center justify-between mb-2.5">
          <span className={`px-2.5 py-0.5 rounded-md inline-block border text-[9.5px] font-extrabold uppercase tracking-wider font-['Inter',sans-serif] ${getDimensionColor(task.skillDimension)}`}>
            {getDimensionLabel(task.skillDimension)}
          </span>
          {isDone ? (
            <CheckCircle className="w-5 h-5 text-[#047857] shrink-0" />
          ) : (
            <div className="w-7 h-7 rounded-full bg-[#F2ECE1] border border-[#D8D3C9] flex items-center justify-center shrink-0 group-hover:bg-[#8B6B4A] group-hover:text-white transition-colors">
              <Play className="w-3 h-3 text-[#8B6B4A] group-hover:text-white translate-x-px" />
            </div>
          )}
        </div>
        <div className="space-y-1.5 mb-2.5 flex-1 flex flex-col justify-start">
          <h4 className={`font-extrabold text-base sm:text-[17px] leading-[1.25] font-['Playfair_Display',serif] tracking-tight transition-colors ${isDone ? 'text-[#065F46]' : 'text-[#111111] group-hover:text-[#8A5525]'}`}>
            {task.title}
          </h4>
          <p className={`text-xs sm:text-[13px] leading-[1.6] font-['Inter',sans-serif] ${isDone ? 'text-[#047857] font-extrabold' : 'text-[#111827] font-bold'}`}>
            {task.description}
          </p>
        </div>
        <div className={`flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider pt-2.5 border-t border-[#D8D3C9]/70 mt-auto font-['Inter',sans-serif] ${isDone ? 'text-[#047857]' : 'text-[#8A5525]'}`}>
          <Clock className="w-3.5 h-3.5" />
          <span>{task.durationMinutes} Min {isDone ? 'Done' : 'Session'}</span>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center space-y-4">
        <div className="w-10 h-10 border-4 border-[#8B6B4A]/30 border-t-[#8B6B4A] rounded-full animate-spin"></div>
        <p className="text-[#111111] font-mono text-xs font-extrabold uppercase tracking-widest animate-pulse">Loading Drills...</p>
      </div>
    );
  }

  return (
    <div className="relative z-10 text-left">
      {/* Badge Award Modal/Toast */}
      <AnimatePresence>
        {newBadge && (
          <motion.div 
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed bottom-8 left-8 right-8 md:left-auto md:right-12 md:max-w-md bg-[#111111] text-white p-6 rounded-3xl border border-[#38332D] shadow-2xl z-[2000] flex gap-4 items-start"
          >
            <div className="p-3 bg-[#8B6B4A] rounded-2xl shadow-lg shrink-0 text-white">
              <Award className="w-6 h-6" />
            </div>
            <div className="space-y-1 flex-1 text-left">
              <h4 className="font-extrabold text-base sm:text-lg leading-tight font-['Playfair_Display',serif] text-white">Achievement Unlocked!</h4>
              <p className="text-xs sm:text-sm text-[#E8E2D5] leading-[1.62] font-bold font-['Inter',sans-serif]">
                You earned the <span className="font-extrabold text-white">"{newBadge}"</span> badge for your dedicated soft-skills training index. Great job!
              </p>
              <button 
                type="button"
                onClick={() => setNewBadge(null)}
                className="text-[10.5px] font-extrabold text-[#E8E2D5] uppercase tracking-widest hover:text-white mt-2 cursor-pointer transition-colors font-['Inter',sans-serif]"
              >
                Accept Rewards
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Task Execution Modal */}
      <AnimatePresence>
        {selectedTask && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#111111]/50 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="w-full max-w-md bg-[#FBFAF7] rounded-[32px] p-8 shadow-2xl relative border border-[#D8D3C9] text-left"
            >
              <button 
                type="button"
                onClick={closeModal}
                className="absolute top-5 right-5 p-2 bg-[#E8E2D5] text-[#5A3D28] rounded-full hover:bg-[#DDD6CB] transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="mb-6 mt-1 pr-6">
                <span className={`inline-block px-3 py-1 rounded-md border text-[10px] font-extrabold uppercase tracking-wider mb-4 font-['Inter',sans-serif] ${getDimensionColor(selectedTask.skillDimension)}`}>
                  {getDimensionLabel(selectedTask.skillDimension)}
                </span>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-[#111111] mb-2 font-['Playfair_Display',serif] tracking-tight leading-[1.22]">{selectedTask.title}</h3>
                <p className="text-sm sm:text-[15px] text-[#111827] leading-[1.62] font-bold font-['Inter',sans-serif]">{selectedTask.description}</p>
              </div>

              {completedTaskIds.includes(selectedTask.id) ? (
                <div className="p-5 bg-[#ECFDF5] border border-[#A7F3D0] rounded-2xl flex items-center gap-3">
                  <CheckCircle className="w-8 h-8 text-[#047857] shrink-0" />
                  <div>
                    <p className="text-base font-extrabold text-[#065F46] font-['Playfair_Display',serif]">Task Completed!</p>
                    <p className="text-xs text-[#047857] leading-relaxed font-bold font-['Inter',sans-serif]">You've successfully finished this drill today.</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-col items-center justify-center py-6 bg-[#ECE8DF] rounded-2xl border border-[#D8D3C9]">
                    <div className="text-6xl font-black text-[#111111] mb-5 tracking-tighter font-['Playfair_Display',serif]">
                      {formatTime(timeRemaining)}
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsActive(!isActive)}
                      className={`px-8 py-3 rounded-full font-extrabold text-xs transition-all shadow-md w-48 cursor-pointer flex items-center justify-center gap-2 font-['Inter',sans-serif] ${
                        isActive 
                        ? 'bg-[#E8E2D5] text-[#5A3D28] hover:bg-[#DDD6CB] border border-[#D8D3C9]' 
                        : 'bg-[#111111] text-white hover:bg-[#5A3D28] shadow-sm active:translate-y-0.5'
                      }`}
                    >
                      {isActive ? 'Pause Timer' : 'Start Task'}
                    </button>
                  </div>
                  
                  <button
                    type="button"
                    onClick={() => triggerCompletion(selectedTask.id)}
                    className="w-full py-2.5 bg-transparent hover:bg-[#E8E2D5] text-[#374151] hover:text-[#111111] font-extrabold text-[11px] uppercase tracking-wider rounded-xl transition-all cursor-pointer border border-transparent font-['Inter',sans-serif]"
                  >
                    Skip timer & mark done
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Structured Dashboard Grid: Left Column + Main Content Area */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 xl:gap-8 items-start">
        
        {/* LEFT COLUMN — DAILY DRILL OVERVIEW */}
        <div className="xl:col-span-3 flex flex-col justify-between h-full gap-4 sm:gap-5">
          <div className="space-y-3 sm:space-y-3.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#E8E2D5] border border-[#D8D3C9] text-[#8A5525] text-xs font-extrabold uppercase tracking-wider font-['Inter',sans-serif]">
                Daily Drill
              </span>
              <span className="text-xs font-bold text-[#111827] tracking-wide flex items-center gap-1.5 font-['Inter',sans-serif]">
                <Calendar className="w-3.5 h-3.5 text-[#8B6B4A]" />
                Active Daily Assessment
              </span>
            </div>

            <h3 className="text-2xl sm:text-[28px] font-extrabold text-[#111111] tracking-tight font-['Playfair_Display',serif] leading-[1.22]">
              Daily Micro-Habit Tracker
            </h3>

            <p className="text-[#111827] text-xs sm:text-[13.5px] leading-[1.62] font-bold font-['Inter',sans-serif]">
              Consistency is key. Spend 2 minutes daily responding to dynamic communication, situational crisis management, and confidence questions.
            </p>
          </div>

          {/* Daily Consistency Results Image - Prominent Primary Supporting Visual */}
          <div className="w-full flex justify-center py-1 sm:py-2">
            <div className="w-[94%] sm:w-[95%] rounded-2xl overflow-hidden border border-[#D8D3C9] shadow-sm bg-[#ECE8DF]">
              <img 
                src="/daily-consistency-results.jpg" 
                alt="Daily consistency and micro-habit tracking" 
                className="w-full h-auto object-cover rounded-2xl block select-none"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-[#ECE8DF] border border-[#D8D3C9] flex items-start gap-3 shadow-xs">
            <div className="p-2 bg-[#8B6B4A] rounded-xl text-white shrink-0">
              <Target className="w-4 h-4" />
            </div>
            <div className="space-y-1 text-left">
              <h6 className="text-xs sm:text-sm font-extrabold text-[#111111] font-['Playfair_Display',serif] tracking-tight">Timer Active</h6>
              <p className="text-[11px] sm:text-xs text-[#111827] leading-relaxed font-bold font-['Inter',sans-serif]">
                Active drill tracking requires keeping current tab selected.
              </p>
            </div>
          </div>
        </div>

        {/* MAIN CONTENT AREA: 2 Rows of 4 Cards + Bottom Badges Rectangle */}
        <div className="xl:col-span-9 space-y-4">
          {!user && (
            <div className="bg-[#ECE8DF]/70 border border-[#D8D3C9] p-4 sm:p-5 rounded-[22px] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-left shadow-xs">
              <div className="space-y-1">
                <h6 className="font-extrabold text-[#111111] text-sm sm:text-base flex items-center gap-2 font-['Playfair_Display',serif] tracking-tight">
                  <Sparkles className="w-4 h-4 text-[#8B6B4A] shrink-0" />
                  Interactive Demo Mode
                </h6>
                <p className="text-xs sm:text-[13px] text-[#111827] leading-[1.62] max-w-xl font-bold font-['Inter',sans-serif]">
                  You are previewing these drill tasks. Sign in to completely log these assessments toward your scorecard, maintain streaks, and collect actual badges!
                </p>
              </div>
              {onLogin && (
                <button
                  type="button"
                  onClick={onLogin}
                  className="px-5 py-2.5 bg-[#111111] hover:bg-[#5A3D28] text-white text-xs font-extrabold uppercase tracking-wider rounded-xl transition-all shrink-0 cursor-pointer shadow-sm font-['Inter',sans-serif]"
                >
                  Sign in to Track
                </button>
              )}
            </div>
          )}

          {/* ASSESSMENT GRID: 4 cards across each row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 items-stretch">
            {/* ROW 1: Card 1 (Mirror Check-in) */}
            {renderTaskCard(DEFAULT_DRILLS[0])}

            {/* ROW 1: Card 2 (Elevator Pitch) */}
            {renderTaskCard(DEFAULT_DRILLS[1])}

            {/* ROW 1: Card 3 (Explain Like I'm 5) */}
            {renderTaskCard(DEFAULT_DRILLS[2])}

            {/* ROW 1: Card 4 (ACTIVE STREAK - Far Right of Row 1) */}
            <div className="bg-[#FBFAF7] p-4 sm:p-5 rounded-[22px] border border-[#D8D3C9] flex flex-col justify-between h-full min-h-[210px] text-center shadow-[0_4px_20px_rgba(23,20,17,0.03)] relative overflow-hidden">
              <div className="absolute top-0 left-0 w-28 h-28 bg-[#E8E2D5]/60 rounded-full blur-2xl pointer-events-none" />
              <span className="text-[11px] font-extrabold text-[#8A5525] uppercase tracking-widest font-['Inter',sans-serif]">
                Active Streak
              </span>
              <div className="flex items-center justify-center gap-1.5 my-auto py-2">
                <Flame className="w-8 h-8 text-[#8B6B4A] fill-current filter drop-shadow-[0_0_8px_rgba(139,107,74,0.25)] animate-pulse shrink-0" />
                <span className="text-4xl sm:text-5xl font-black text-[#111111] tracking-tighter font-['Playfair_Display',serif]">
                  {stats.currentStreak}
                </span>
              </div>
              <div className="w-full flex justify-between pt-2.5 border-t border-[#D8D3C9]/70 text-left mt-auto">
                <div className="space-y-0.5 w-1/2 overflow-hidden">
                  <span className="text-[9.5px] text-[#111827] uppercase font-['Inter',sans-serif] font-extrabold block truncate">Longest</span>
                  <p className="text-sm font-extrabold text-[#111111] font-['Playfair_Display',serif]">
                    {stats.longestStreak} <span className="text-[9.5px] font-extrabold text-[#111827] uppercase font-['Inter',sans-serif]">Days</span>
                  </p>
                </div>
                <div className="space-y-0.5 w-1/2 border-l border-[#D8D3C9]/70 pl-2.5 overflow-hidden">
                  <span className="text-[9.5px] text-[#111827] uppercase font-['Inter',sans-serif] font-extrabold block truncate">Total Tasks</span>
                  <p className="text-sm font-extrabold text-[#111111] font-['Playfair_Display',serif]">
                    {stats.totalCompleted}
                  </p>
                </div>
              </div>
            </div>

            {/* ROW 2: Card 1 (Tongue Twister Sprint) */}
            {renderTaskCard(DEFAULT_DRILLS[3])}

            {/* ROW 2: Card 2 (Worst-Case Scenario) */}
            {renderTaskCard(DEFAULT_DRILLS[4])}

            {/* ROW 2: Card 3 (Constructive Feedback) */}
            {renderTaskCard(DEFAULT_DRILLS[5])}

            {/* ROW 2: Card 4 (Role Reversal - Far Right of Row 2) */}
            {renderTaskCard(DEFAULT_DRILLS[6])}
          </div>

          {/* BOTTOM ROW: BADGES (Large Wide Horizontal Rectangle) */}
          <div className="bg-[#FBFAF7] p-4 sm:p-5 rounded-[22px] border border-[#D8D3C9] text-left shadow-[0_4px_20px_rgba(23,20,17,0.03)] w-full">
            <div className="flex items-center justify-between mb-3.5">
              <h5 className="font-extrabold text-sm sm:text-base text-[#111111] font-['Playfair_Display',serif] flex items-center gap-1.5">
                <Award className="w-4 h-4 text-[#8B6B4A]" />
                Badges
              </h5>
              <span className="text-[10.5px] font-extrabold bg-[#E8E2D5] text-[#5A3D28] px-2.5 py-0.5 rounded-full border border-[#D8D3C9] font-['Inter',sans-serif]">
                {stats.badges.length}/{BADGE_TEMPLATES.length}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5 sm:gap-3">
              {BADGE_TEMPLATES.map(tmpl => {
                const earned = stats.badges.find(b => b.id === tmpl.id);
                return (
                  <div 
                    key={tmpl.id}
                    className={`p-2.5 sm:p-3 rounded-xl flex flex-col items-center text-center space-y-1.5 border relative transition-all duration-300 ${
                      earned 
                        ? 'bg-[#E8E2D5]/70 border-[#D8D3C9] group shadow-xs' 
                        : 'bg-[#FBFAF7] border-[#D8D3C9]/50 opacity-60 hover:opacity-80'
                    }`}
                  >
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 shadow-xs transition-transform ${
                      earned 
                        ? 'bg-[#8B6B4A] text-white group-hover:scale-110' 
                        : 'bg-[#E8E2D5] text-[#5A534B]'
                    }`}>
                      {earned ? <Award className="w-3.5 h-3.5" /> : <Lock className="w-3 h-3" />}
                    </div>
                    <div className="space-y-0.5 w-full">
                      <p className={`text-[10px] sm:text-[10.5px] font-extrabold leading-tight truncate w-full text-[#111111] font-['Inter',sans-serif]`}>{tmpl.name}</p>
                      {earned ? (
                        <p className="text-[8.5px] text-[#8A5525] uppercase font-mono font-extrabold tracking-wide block truncate w-full">
                          {new Date(earned.earnedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric'})}
                        </p>
                      ) : (
                        <p className="text-[8.5px] text-[#4B5563] uppercase font-mono font-bold tracking-wide block truncate w-full">
                          Locked
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
