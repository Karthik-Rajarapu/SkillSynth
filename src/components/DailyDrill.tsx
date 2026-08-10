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
  X
} from 'lucide-react';
import { db, setDoc, doc, getDoc, serverTimestamp } from '../firebase';

// Rigidly defined skill dimensions
type SkillDimension = 'communication' | 'confidence' | 'clarity' | 'fluency' | 'problemSolving' | 'leadership' | 'adaptability';

interface DailyTask {
  id: string;
  title: string;
  description: string;
  skillDimension: SkillDimension;
  durationMinutes: number; // estimated time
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

const DEFAULT_DRILLS: DailyTask[] = [
  {
    id: "drill_mirror",
    title: "Mirror Check-in",
    description: "Talk to yourself in front of a mirror for 5 minutes. Maintain eye contact with yourself, observe your facial expressions, and practice positive self-affirmation.",
    skillDimension: "confidence",
    durationMinutes: 5
  },
  {
    id: "drill_elevator",
    title: "Elevator Pitch",
    description: "Practice your elevator pitch. Stand up, project your voice, and introduce yourself as if you just met a potential employer.",
    skillDimension: "communication",
    durationMinutes: 2
  },
  {
    id: "drill_eli5",
    title: "Explain Like I'm 5",
    description: "Explain a complex concept from your field to an imaginary 5-year-old. Keep the language simple and avoid jargon.",
    skillDimension: "clarity",
    durationMinutes: 3
  },
  {
    id: "drill_twister",
    title: "Tongue Twister Sprint",
    description: "Read a few tongue twisters out loud for 3 minutes to warm up your articulators and improve enunciation.",
    skillDimension: "fluency",
    durationMinutes: 3
  },
  {
    id: "drill_worstcase",
    title: "Worst-Case Scenario",
    description: "Brainstorm out loud for 5 minutes on how you would handle losing all your project files the day before a deadline.",
    skillDimension: "problemSolving",
    durationMinutes: 5
  },
  {
    id: "drill_feedback",
    title: "Constructive Feedback",
    description: "Practice giving constructive feedback out loud to a team member who missed a deadline. Focus on cooperative, non-combative language.",
    skillDimension: "leadership",
    durationMinutes: 4
  },
  {
    id: "drill_perspective",
    title: "Role Reversal",
    description: "Spend 5 minutes arguing for the opposite side of a belief you strongly hold, to practice perspective-taking.",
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

export function DailyDrill({ user, dbPermissionError, onLogin }: { user: any; dbPermissionError?: boolean; onLogin?: () => void }) {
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

        const runWithTimeout = <T,>(promise: Promise<T>, ms: number): Promise<T> => {
          return Promise.race([
            promise,
            new Promise<never>((_, reject) => setTimeout(() => reject(new Error("Timeout")), ms))
          ]);
        };

        // Try Firestore first if user is active and there's no major permission block
        if (user && !dbPermissionError) {
          try {
            // Fetch today's progress
            const progressRef = doc(db, "users", user.uid, "dailyProgress", todayDate);
            const progressSnap = await runWithTimeout(getDoc(progressRef), 1500);
            if (progressSnap.exists()) {
              const data = progressSnap.data();
              todayCompleted = !!data.completed;
              todayCompletedIds = data.completedTaskIds || [];
            }

            // Fetch User gamificationstats
            const userRef = doc(db, "users", user.uid);
            const userSnap = await runWithTimeout(getDoc(userRef), 1500);
            if (userSnap.exists() && userSnap.data().gamificationStats) {
              const data = userSnap.data().gamificationStats;
              savedStats = {
                currentStreak: data.currentStreak || 0,
                longestStreak: data.longestStreak || 0,
                totalCompleted: data.totalCompleted || 0,
                badges: data.badges || []
              };
            }
          } catch (e) {
            console.warn("Firestore access restricted, using localStorage.", e);
          }
        }

        // Fallback to localStorage only if user is logged in
        if (user) {
          if (!savedStats) {
            const rawLocalStats = localStorage.getItem('skillsynth_gamification');
            if (rawLocalStats) {
              savedStats = JSON.parse(rawLocalStats);
            } else {
              savedStats = { currentStreak: 0, longestStreak: 0, totalCompleted: 0, badges: [] };
            }
          }

          const localProgressKey = `skillsynth_daily_progress_${todayDate}`;
          const localProgress = localStorage.getItem(localProgressKey);
          if (localProgress) {
            const parsed = JSON.parse(localProgress);
            todayCompleted = !!parsed.completed;
            todayCompletedIds = parsed.completedTaskIds || (parsed.taskId ? [parsed.taskId] : []);
          }
        } else {
          // GUEST: No tracking, stats start at 0 as preview
          savedStats = { currentStreak: 0, longestStreak: 0, totalCompleted: 0, badges: [] };
          todayCompleted = false;
          todayCompletedIds = [];
        }

        setStats(savedStats);
        setCompleted(todayCompleted);
        setCompletedTaskIds(todayCompletedIds);
      } catch (err) {
        console.error("Error loading Daily Drill state:", err);
      } finally {
        setLoading(false);
      }
    };

    loadState();
  }, [user, todayDate, dbPermissionError]);

  // Timer logic
  useEffect(() => {
    let interval: any = null;
    if (isActive && timeRemaining > 0 && selectedTask && !completedTaskIds.includes(selectedTask.id)) {
      interval = setInterval(() => {
        setTimeRemaining(prev => prev - 1);
      }, 1000);
    } else if (timeRemaining === 0 && isActive && selectedTask && !completedTaskIds.includes(selectedTask.id)) {
      triggerCompletion(selectedTask.id);
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isActive, timeRemaining, selectedTask, completedTaskIds]);

  // Handle visibility change (pause timer if user switches tabs)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && isActive) {
        setIsActive(false);
      }
    };

    const handleBlur = () => {
      if (isActive) {
        setIsActive(false);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
    };
  }, [isActive]);

  const triggerCompletion = async (taskId: string) => {
    if (completedTaskIds.includes(taskId)) return;

    confetti({
      particleCount: 120,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#4f46e5', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899']
    });

    const newCompletedIds = [...completedTaskIds, taskId];
    setCompletedTaskIds(newCompletedIds);
    setIsActive(false);

    if (!user) return; // Only visual for guests

    const isFirstOfToday = !completed;
    setCompleted(true);

    const nextTotalCompleted = stats.totalCompleted + 1;
    // We do not increment streak here anymore as it is incremented upon login in App.tsx.
    const nextStreak = stats.currentStreak;
    const nextLongestStreak = stats.longestStreak;

    const updatedBadges = [...stats.badges];
    const currentOwnedBadgeIds = stats.badges.map(b => b.id);
    let newlyEarnedName: string | null = null;

    const tryAddBadge = (id: string, name: string) => {
      if (!currentOwnedBadgeIds.includes(id)) {
        updatedBadges.push({ id, name, earnedAt: new Date().toISOString() });
        newlyEarnedName = name;
      }
    };

    if (nextTotalCompleted >= 1) tryAddBadge('first_drill', 'First Drill');
    if (nextStreak >= 3) tryAddBadge('streak_3', '3-Day Streak');
    if (nextStreak >= 7) tryAddBadge('streak_7', '7-Day Streak');
    if (nextStreak >= 14) tryAddBadge('streak_14', '14-Day Streak');
    if (nextTotalCompleted >= 10) tryAddBadge('drills_10', '10 Drills');
    if (nextTotalCompleted >= 30) tryAddBadge('drills_30', '30 Drills');

    const updatedStats: GamificationStats = {
      currentStreak: nextStreak,
      longestStreak: nextLongestStreak,
      totalCompleted: nextTotalCompleted,
      badges: updatedBadges
    };

    try {
      const progressData = { completed: true, completedTaskIds: newCompletedIds, completedAt: new Date().toISOString() };
      localStorage.setItem(`skillsynth_daily_progress_${todayDate}`, JSON.stringify(progressData));
      localStorage.setItem('skillsynth_gamification', JSON.stringify(updatedStats));
    } catch {
      // Ignored
    }

    setStats(updatedStats);
    if (newlyEarnedName) setNewBadge(newlyEarnedName);

    if (user && !dbPermissionError) {
      try {
        const progressRef = doc(db, "users", user.uid, "dailyProgress", todayDate);
        await setDoc(progressRef, {
          completed: true,
          completedTaskIds: newCompletedIds,
          lastCompletedAt: serverTimestamp()
        }, { merge: true });

        const userRef = doc(db, "users", user.uid);
        await setDoc(userRef, {
          gamificationStats: {
            currentStreak: nextStreak,
            longestStreak: nextLongestStreak,
            totalCompleted: nextTotalCompleted,
            badges: updatedBadges,
            lastUpdated: serverTimestamp()
          }
        }, { merge: true });
      } catch (err) {
        console.warn("Firestore syncing skipped.", err);
      }
    }
  };

  const getDimensionColor = (dim: SkillDimension) => {
    switch (dim) {
      case 'confidence': return 'bg-[#FDF6ED]  text-[#B45309]  border-[#FCD34D]/50 ';
      case 'communication': return 'bg-[#F3ECE0]  text-[#8B5E34]  border-[#DED2C2] ';
      case 'clarity': return 'bg-[#ECFDF5]  text-[#047857]  border-[#A7F3D0]/60 ';
      case 'fluency': return 'bg-[#FFF1F2]  text-[#BE123C]  border-[#FECDD3]/60 ';
      case 'problemSolving': return 'bg-[#F0FDF4]  text-[#15803D]  border-[#BBF7D0]/60 ';
      case 'leadership': return 'bg-[#FAF5FF]  text-[#6B21A8]  border-[#E9D5FF]/60 ';
      case 'adaptability': return 'bg-[#FEF3C7]/50  text-[#92400E]  border-[#FDE68A]/60 ';
      default: return 'bg-[#F7F4EE]  text-[#6F6255]  border-[#DED2C2] ';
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

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center space-y-4">
        <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
        <p className="text-slate-500 font-mono text-xs uppercase tracking-widest animate-pulse">Loading Drills...</p>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <AnimatePresence>
        {newBadge && (
          <motion.div 
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed bottom-8 left-8 right-8 md:left-auto md:right-12 md:max-w-md bg-[#2C241D] text-white p-6 rounded-3xl border border-[#43372d] shadow-2xl z-[2000] flex gap-4 items-start"
          >
            <div className="p-3 bg-[#8B5E34] rounded-2xl shadow-lg shrink-0 text-white">
              <Award className="w-6 h-6" />
            </div>
            <div className="space-y-1 flex-1 text-left">
              <h4 className="font-bold text-base leading-tight font-['Playfair_Display',serif]">Achievement Unlocked!</h4>
              <p className="text-xs text-[#F3ECE0] leading-relaxed font-['Inter',sans-serif]">
                You earned the <span className="font-bold text-[#E9DFC9]">"{newBadge}"</span> badge for your dedicated soft-skills training index. Great job!
              </p>
              <button 
                onClick={() => setNewBadge(null)}
                className="text-[10px] font-bold text-[#E9DFC9] uppercase tracking-widest hover:text-white mt-2 cursor-pointer transition-colors"
              >
                Accept Rewards
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedTask && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#2C241D]/40  backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="w-full max-w-md bg-[#FFFDF9]  rounded-[32px] p-8 shadow-2xl relative border border-[#DED2C2]  text-left"
            >
              <button 
                onClick={closeModal}
                className="absolute top-5 right-5 p-2 bg-[#F3ECE0]  text-[#8B5E34]  rounded-full hover:bg-[#E9DFC9]  transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="mb-6 mt-1 pr-6">
                <span className={`inline-block px-3 py-1 rounded-md border text-[10px] font-bold uppercase tracking-wider mb-4 ${getDimensionColor(selectedTask.skillDimension)}`}>
                  {getDimensionLabel(selectedTask.skillDimension)}
                </span>
                <h3 className="text-2xl font-bold text-[#2C241D]  mb-2 font-['Playfair_Display',serif]">{selectedTask.title}</h3>
                <p className="text-sm text-[#6F6255]  leading-relaxed font-normal font-['Inter',sans-serif]">{selectedTask.description}</p>
              </div>

              {completedTaskIds.includes(selectedTask.id) ? (
                <div className="p-5 bg-[#ECFDF5]  border border-[#A7F3D0]  rounded-2xl flex items-center gap-3">
                  <CheckCircle className="w-8 h-8 text-[#047857]  shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-[#065F46]  font-['Playfair_Display',serif]">Task Completed!</p>
                    <p className="text-[11px] text-[#047857]  leading-relaxed font-['Inter',sans-serif]">You've successfully finished this drill today.</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-col items-center justify-center py-6 bg-[#F7F4EE]  rounded-2xl border border-[#DED2C2] ">
                    <div className="text-6xl font-black text-[#2C241D]  mb-5 tracking-tighter font-['Playfair_Display',serif]">
                      {formatTime(timeRemaining)}
                    </div>
                    <button
                      onClick={() => setIsActive(!isActive)}
                      className={`px-8 py-3 rounded-full font-bold text-xs transition-all shadow-md w-48 cursor-pointer flex items-center justify-center gap-2 ${
                        isActive 
                        ? 'bg-[#F3ECE0]  text-[#8B5E34]  hover:bg-[#E9DFC9]  border border-[#DED2C2] ' 
                        : 'bg-[#8B5E34]  text-white hover:bg-[#765a3e]  shadow-[#8B5E34]/20  active:translate-y-0.5'
                      }`}
                    >
                      {isActive ? 'Pause Timer' : 'Start Task'}
                    </button>
                  </div>
                  
                  <button
                    onClick={() => triggerCompletion(selectedTask.id)}
                    className="w-full py-2.5 bg-transparent hover:bg-[#F3ECE0]  text-[#6F6255]  hover:text-[#2C241D]  font-bold text-[11px] uppercase tracking-wider rounded-xl transition-all cursor-pointer border border-transparent"
                  >
                    Skip timer & mark done
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
        
        {/* Main Grid for Tasks */}
        <div className="lg:col-span-3">
          {!user && (
            <div className="bg-[#F7F4EE]  border border-[#DED2C2]  p-6 rounded-[24px] flex flex-col sm:flex-row items-center justify-between gap-4 text-left mb-6 shadow-sm">
              <div className="space-y-1">
                <h6 className="font-bold text-[#2C241D]  text-sm flex items-center gap-2 font-['Playfair_Display',serif]">
                  <Sparkles className="w-4 h-4 text-[#8B5E34]  shrink-0" />
                  Interactive Demo Mode
                </h6>
                <p className="text-xs text-[#6F6255]  leading-relaxed max-w-lg font-['Inter',sans-serif]">
                  You are previewing these drill tasks. Sign in to completely log these assessments toward your scorecard, maintain streaks, and collect actual badges!
                </p>
              </div>
              {onLogin && (
                <button
                  onClick={onLogin}
                  className="px-5 py-2.5 bg-[#8B5E34]  hover:bg-[#765a3e]  text-white text-[11px] font-bold uppercase tracking-wider rounded-xl transition-all shrink-0 cursor-pointer shadow-md"
                >
                  Sign in to Track
                </button>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {DEFAULT_DRILLS.map((task) => {
              const isDone = completedTaskIds.includes(task.id);
              return (
                <div 
                  key={task.id}
                  onClick={() => handleTaskClick(task)}
                  className={`p-7 rounded-[28px] border transition-all duration-300 cursor-pointer group flex flex-col h-full min-h-[170px] text-left
                    ${isDone 
                      ? 'bg-[#F3ECE0]/60  border-[#DED2C2]  scale-[0.99] opacity-90' 
                      : 'bg-[#FFFDF9]  border-[#DED2C2]  hover:border-[#8B5E34]/50  hover:shadow-[0_12px_35px_rgba(78,59,44,0.08)]  hover:-translate-y-0.5'
                    }`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <span className={`px-2.5 py-1 rounded-md inline-block border text-[9px] font-bold uppercase tracking-wider ${getDimensionColor(task.skillDimension)}`}>
                      {getDimensionLabel(task.skillDimension)}
                    </span>
                    {isDone ? (
                      <CheckCircle className="w-5 h-5 text-[#047857]  shrink-0" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-[#F7F4EE]  border border-[#DED2C2]  flex items-center justify-center shrink-0 group-hover:bg-[#8B5E34]  group-hover:text-white transition-colors">
                        <Play className="w-3.5 h-3.5 text-[#8B5E34]  group-hover:text-white translate-x-px" />
                      </div>
                    )}
                  </div>
                  <h4 className={`font-bold text-lg leading-tight mb-2 font-['Playfair_Display',serif] transition-colors ${isDone ? 'text-[#065F46] ' : 'text-[#2C241D]  group-hover:text-[#8B5E34] '}`}>
                    {task.title}
                  </h4>
                  <p className={`text-xs font-normal leading-relaxed line-clamp-2 mt-auto mb-4 font-['Inter',sans-serif] ${isDone ? 'text-[#047857]/80 ' : 'text-[#6F6255] '}`}>
                    {task.description}
                  </p>
                  <div className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest mt-auto ${isDone ? 'text-[#047857] ' : 'text-[#8B5E34] '}`}>
                    <Clock className="w-3 h-3" />
                    {task.durationMinutes} Min {isDone ? 'Done' : 'Session'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sidebar Gamification Stats */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-[#FFFDF9]  p-7 rounded-[28px] border border-[#DED2C2]  flex flex-col items-center text-center shadow-[0_8px_30px_rgba(78,59,44,0.04)]  relative overflow-hidden">
            <div className="absolute top-0 left-0 w-32 h-32 bg-[#F3ECE0]  rounded-full blur-2xl pointer-events-none" />
            <span className="text-[10px] font-bold text-[#8B5E34]  uppercase tracking-widest font-['Inter',sans-serif]">Active Streak</span>
            <div className="flex items-center justify-center gap-1.5 mt-3 mb-5">
              <Flame className="w-10 h-10 text-[#8B5E34]  fill-current filter drop-shadow-[0_0_8px_rgba(139,94,52,0.25)]  animate-pulse" />
              <span className="text-5xl font-extrabold text-[#2C241D]  tracking-tighter font-['Playfair_Display',serif]">{stats.currentStreak}</span>
            </div>
            
            <div className="w-full flex justify-between pt-4 border-t border-[#DED2C2]  text-left">
              <div className="space-y-1 w-1/2 overflow-hidden">
                <span className="text-[9px] text-[#6F6255]  uppercase font-['Inter',sans-serif] font-semibold block truncate">Longest</span>
                <p className="text-lg font-bold text-[#2C241D]  font-['Playfair_Display',serif]">{stats.longestStreak} <span className="text-[10px] font-medium text-[#6F6255]  uppercase">Days</span></p>
              </div>
              <div className="space-y-1 w-1/2 border-l border-[#DED2C2]  pl-4 overflow-hidden">
                <span className="text-[9px] text-[#6F6255]  uppercase font-['Inter',sans-serif] font-semibold block truncate">Total Tasks</span>
                <p className="text-lg font-bold text-[#2C241D]  font-['Playfair_Display',serif]">{stats.totalCompleted}</p>
              </div>
            </div>
          </div>

          <div className="bg-[#FFFDF9]  p-7 rounded-[28px] border border-[#DED2C2]  text-left shadow-[0_8px_30px_rgba(78,59,44,0.04)] ">
            <div className="flex items-center justify-between mb-5">
              <h5 className="font-bold text-sm text-[#2C241D]  font-['Playfair_Display',serif] flex items-center gap-1.5">
                <Award className="w-4 h-4 text-[#8B5E34] " />
                Badges
              </h5>
              <span className="text-[10px] font-bold bg-[#F3ECE0]  text-[#8B5E34]  px-2.5 py-0.5 rounded-full border border-[#DED2C2] ">
                {stats.badges.length}/{BADGE_TEMPLATES.length}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {BADGE_TEMPLATES.map(tmpl => {
                const earned = stats.badges.find(b => b.id === tmpl.id);
                return (
                  <div 
                    key={tmpl.id}
                    className={`p-3 rounded-2xl flex flex-col items-center text-center space-y-2 border relative transition-all duration-300 ${
                      earned 
                        ? 'bg-[#F3ECE0]/80  border-[#DED2C2]  group' 
                        : 'bg-[#F7F4EE]/50  border-[#DED2C2]/50  opacity-60 hover:opacity-80'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-xs transition-transform ${
                      earned 
                        ? 'bg-[#8B5E34]  text-white group-hover:scale-110' 
                        : 'bg-[#E9DFC9]  text-[#6F6255] '
                    }`}>
                      {earned ? <Award className="w-4 h-4" /> : <Lock className="w-3 h-3" />}
                    </div>
                    <div className="space-y-1 w-full">
                      <p className={`text-[9px] font-bold leading-tight ${earned ? 'text-[#2C241D] ' : 'text-[#6F6255] '}`}>{tmpl.name}</p>
                      {earned && (
                        <p className="text-[8px] text-[#8B5E34]  uppercase font-mono tracking-wide block truncate w-full">
                          {new Date(earned.earnedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric'})}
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

