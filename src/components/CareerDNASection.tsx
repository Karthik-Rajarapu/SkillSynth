import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MessageSquare, 
  User, 
  Mic, 
  FileText, 
  ChevronRight, 
  CheckCircle2, 
  Sparkles
} from 'lucide-react';

export type CareerDNATabKey = 'communication' | 'leadership' | 'readiness' | 'recommendations';

export interface MetricItemData {
  key: CareerDNATabKey;
  title: string;
  desc: string;
  icon: React.ReactNode;
}

export interface TabDetailData {
  title: string;
  subtitle: string;
  score: number;
  scoreLabel: string;
  badgeText: string;
  badgeType: 'success' | 'amber' | 'blue';
  stat1: { label: string; value: string; pill: string; pillType: 'success' | 'amber' };
  stat2: { label: string; value: string; pill: string; pillType: 'success' | 'amber' };
  feedback: string;
}

const TAB_DATA: Record<CareerDNATabKey, TabDetailData> = {
  communication: {
    title: "Communication Scorecard",
    subtitle: "Verbal pacing, vocabulary range, and speech patterns.",
    score: 84,
    scoreLabel: "/100",
    badgeText: "+ Outstanding",
    badgeType: "success",
    stat1: {
      label: "Average Pacing",
      value: "142 WPM",
      pill: "Optimal Speed",
      pillType: "success"
    },
    stat2: {
      label: "Filler Words Frequency",
      value: "14% Ratio",
      pill: "• Moderate Filler Count",
      pillType: "amber"
    },
    feedback: "Evaluated candidate maintains standard professional tone with 84% variance scores. Pace is consistent, but repetitive filler usage like \"you know\" occurs under conceptual technical transitions."
  },
  leadership: {
    title: "Leadership Alignment Metric",
    subtitle: "STAR formulation, emotional control, and team influence.",
    score: 92,
    scoreLabel: "/100",
    badgeText: "+ Exceptional",
    badgeType: "success",
    stat1: {
      label: "STAR Structuring",
      value: "92% Match",
      pill: "Strong Framework",
      pillType: "success"
    },
    stat2: {
      label: "Emotional Control",
      value: "88% Ratio",
      pill: "• High Composure",
      pillType: "success"
    },
    feedback: "Demonstrates outstanding situational leadership and structured STAR framing. Successfully balances decisive decision-making with empathy under high-complexity behavioral scenarios."
  },
  readiness: {
    title: "Interview Readiness Score",
    subtitle: "Situational EQ under stress, technical depth, and consistency.",
    score: 89,
    scoreLabel: "/100",
    badgeText: "+ Top 10% Tier",
    badgeType: "blue",
    stat1: {
      label: "Stress Recovery",
      value: "1.2 Sec",
      pill: "Rapid Adaptability",
      pillType: "success"
    },
    stat2: {
      label: "Technical Depth",
      value: "94% Accuracy",
      pill: "• Placement Ready",
      pillType: "success"
    },
    feedback: "Candidate ranks in the top tier for enterprise placement interviews. High composure and rapid question synthesis. Minor tuning recommended on long technical transitions."
  },
  recommendations: {
    title: "Actionable Direct Guides",
    subtitle: "Tailored step-by-step custom improvement formulas.",
    score: 96,
    scoreLabel: "/100",
    badgeText: "+ Action Plan Active",
    badgeType: "success",
    stat1: {
      label: "Primary Focus",
      value: "Pacing Control",
      pill: "PRIMARY PLACEMENT GAP DETECTED",
      pillType: "amber"
    },
    stat2: {
      label: "STAR Framing",
      value: "Quantify Impact",
      pill: "• Add Metrics",
      pillType: "success"
    },
    feedback: "Recommended Action Path: 1. Apply deliberate 1-second pauses before technical shifts. 2. Explicitly attach numeric metrics (e.g. % efficiency gained) to behavioral STAR results."
  }
};

const METRIC_ITEMS: MetricItemData[] = [
  {
    key: 'communication',
    title: "Communication Score Check",
    desc: "filler density; average pacing, tone balance.",
    icon: <MessageSquare className="w-4 h-4" />
  },
  {
    key: 'leadership',
    title: "Leadership Alignment Metric",
    desc: "STAR formulation, emotional control.",
    icon: <User className="w-4 h-4" />
  },
  {
    key: 'readiness',
    title: "Interview Readiness Score",
    desc: "situational EQ under stress, consistency.",
    icon: <Mic className="w-4 h-4" />
  },
  {
    key: 'recommendations',
    title: "Actionable Direct Guides",
    desc: "tailored step-by-step custom improvement formulas.",
    icon: <FileText className="w-4 h-4" />
  }
];

export function CareerDNAMetricItem({
  item,
  isActive,
  onClick
}: {
  item: MetricItemData;
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full p-4 rounded-[18px] text-left border flex items-center justify-between transition-all duration-300 ease-out cursor-pointer select-none ${
        isActive
          ? 'bg-[#E8E2D5] text-[#171411] border-[#8B6B4A] shadow-sm -translate-y-0.5'
          : 'bg-[#FBFAF7] hover:bg-[#F2ECE1] text-[#171411] border-[#D8D3C9] hover:border-[#8B6B4A]/50 hover:-translate-y-0.5 hover:shadow-xs'
      }`}
    >
      <div className="flex items-center gap-3.5">
        <div
          className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-transform duration-300 ${
            isActive
              ? 'bg-[#8B6B4A] text-white scale-105 shadow-xs'
              : 'bg-[#F2ECE1] text-[#8B6B4A] border border-[#D8D3C9]'
          }`}
        >
          {item.icon}
        </div>
        <div className="space-y-1.5">
          <p className="text-sm font-extrabold text-[#111111] leading-[1.4] font-['Inter',sans-serif]" style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, color: '#111111', lineHeight: 1.4 }}>
            {item.title}
          </p>
          <p className="text-xs text-[#111827] font-bold font-['Inter',sans-serif] leading-[1.5]" style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, color: '#111827', lineHeight: 1.5 }}>
            {item.desc}
          </p>
        </div>
      </div>
      <ChevronRight
        className={`w-4 h-4 shrink-0 transition-transform duration-300 ${
          isActive
            ? 'text-[#8B6B4A] translate-x-1.5'
            : 'text-[#5A534B]/60'
        }`}
      />
    </button>
  );
}

export function CareerDNANavigation({
  activeTab,
  onSelectTab,
  onStart
}: {
  activeTab: CareerDNATabKey;
  onSelectTab: (tab: CareerDNATabKey) => void;
  onStart?: () => void;
}) {
  return (
    <div className="space-y-6 text-left font-['Inter',sans-serif]">
      <span 
        className="text-xs font-extrabold tracking-[0.1em] text-[#8A5525] uppercase bg-[#E8E2D5] border border-[rgba(80,55,30,0.18)] px-4 py-1.5 rounded-full inline-block font-['Inter',sans-serif]"
        style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, letterSpacing: '0.1em' }}
      >
        EXPLORE THE INTELLIGENCE REPORT
      </span>

      <div className="space-y-3.5">
        <h2 
          className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#111111] leading-[1.24] font-playfair" 
          style={{ fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 800, color: '#111111', lineHeight: 1.24 }}
        >
          <span>The </span>
          <span className="text-[#8A5525]" style={{ fontWeight: 800, color: '#8A5525' }}>Career DNA Report</span>
        </h2>

        <p 
          className="text-[#111827] text-base sm:text-[17px] leading-[1.52] tracking-normal font-bold font-inter"
          style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, color: '#111827', lineHeight: 1.52 }}
        >
          Click the metric tabs on the left to interact with the detailed employability intelligence provided for every candidate evaluated.
        </p>
      </div>

      <div className="space-y-3.5 pt-2">
        {METRIC_ITEMS.map((item) => (
          <CareerDNAMetricItem
            key={item.key}
            item={item}
            isActive={activeTab === item.key}
            onClick={() => onSelectTab(item.key)}
          />
        ))}
      </div>

      {onStart && (
        <div className="pt-2">
          <button
            type="button"
            onClick={onStart}
            className="min-h-[52px] h-[52px] sm:h-[54px] px-7 sm:px-8 bg-[#111111] text-white rounded-[14px] font-extrabold text-[16px] sm:text-[17px] hover:bg-[#262626] transition-all duration-300 shadow-[0_6px_20px_rgba(17,17,17,0.22)] flex items-center justify-center gap-2.5 cursor-pointer font-['Inter',sans-serif]"
            style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800 }}
          >
            <span>Verify My Own Employability</span>
            <ChevronRight className="w-5 h-5 text-white/90" />
          </button>
        </div>
      )}
    </div>
  );
}

export function CareerDNAInsightPanel({ tabData }: { tabData: TabDetailData }) {
  return (
    <div className="flex-1 space-y-5 font-['Inter',sans-serif]">
      {/* Top Score Header */}
      <div className="flex items-start justify-between gap-4 pb-2 border-b border-[#D8D3C9]/40">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-full bg-[#F2ECE1] border border-[#D8D3C9] flex items-center justify-center text-[#8B6B4A] shrink-0 shadow-xs">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 
              className="text-lg font-extrabold text-[#111111] leading-[1.3] font-['Inter',sans-serif]" 
              style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, color: '#111111', lineHeight: 1.3 }}
            >
              {tabData.title}
            </h3>
            <p 
              className="text-xs sm:text-[13px] text-[#111827] font-bold font-['Inter',sans-serif] leading-[1.45]"
              style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, color: '#111827', lineHeight: 1.45 }}
            >
              {tabData.subtitle}
            </p>
          </div>
        </div>

        <div className="text-right shrink-0 space-y-1">
          <div className="flex items-baseline justify-end gap-1">
            <span 
              className="text-3xl sm:text-4xl font-black text-[#8A5525] font-playfair tracking-tight leading-none" 
              style={{ fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 900, color: '#8A5525' }}
            >
              {tabData.score}
            </span>
            <span 
              className="text-xs text-[#111827] font-extrabold font-['Inter',sans-serif]" 
              style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, color: '#111827' }}
            >
              {tabData.scoreLabel}
            </span>
          </div>
          <span 
            className="inline-block text-[11px] font-extrabold tracking-[0.06em] px-2.5 py-0.5 rounded-full bg-[#E8E2D5] text-[#5A3D28] border border-[#D8D3C9] font-['Inter',sans-serif]"
            style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, letterSpacing: '0.06em' }}
          >
            {tabData.badgeText}
          </span>
        </div>
      </div>

      {/* Two Stat Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {/* Stat 1 */}
        <div className="p-4 rounded-[16px] bg-[#ECE8DF] border border-[#D8D3C9] shadow-2xs flex flex-col justify-between space-y-2">
          <div>
            <span 
              className="text-xs text-[#111111] font-bold block font-['Inter',sans-serif] leading-[1.45]" 
              style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, color: '#111111', lineHeight: 1.45 }}
            >
              {tabData.stat1.label}
            </span>
            <p 
              className="text-xl font-black text-[#111111] font-playfair my-1 leading-tight" 
              style={{ fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 900, color: '#111111' }}
            >
              {tabData.stat1.value}
            </p>
          </div>
          <div>
            <span
              className={`inline-block text-[11px] font-extrabold tracking-[0.06em] px-2.5 py-0.5 rounded-full border font-['Inter',sans-serif] ${
                tabData.stat1.pillType === 'success'
                  ? 'bg-[#E8E2D5] text-[#5A3D28] border-[#D8D3C9]'
                  : 'bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]'
              }`}
              style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, letterSpacing: '0.06em' }}
            >
              {tabData.stat1.pill}
            </span>
          </div>
        </div>

        {/* Stat 2 */}
        <div className="p-4 rounded-[16px] bg-[#ECE8DF] border border-[#D8D3C9] shadow-2xs flex flex-col justify-between space-y-2">
          <div>
            <span 
              className="text-xs text-[#111111] font-bold block font-['Inter',sans-serif] leading-[1.45]" 
              style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, color: '#111111', lineHeight: 1.45 }}
            >
              {tabData.stat2.label}
            </span>
            <p 
              className="text-xl font-black text-[#111111] font-playfair my-1 leading-tight" 
              style={{ fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 900, color: '#111111' }}
            >
              {tabData.stat2.value}
            </p>
          </div>
          <div>
            <span
              className={`inline-block text-[11px] font-extrabold tracking-[0.06em] px-2.5 py-0.5 rounded-full border font-['Inter',sans-serif] ${
                tabData.stat2.pillType === 'success'
                  ? 'bg-[#E8E2D5] text-[#5A3D28] border-[#D8D3C9]'
                  : 'bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]'
              }`}
              style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, letterSpacing: '0.06em' }}
            >
              {tabData.stat2.pill}
            </span>
          </div>
        </div>
      </div>

      {/* Tone Analysis / Detailed Feedback */}
      <div className="space-y-2 pt-1 border-t border-[#D8D3C9]/40">
        <h4 
          className="text-sm font-extrabold text-[#111111] font-['Inter',sans-serif] tracking-tight"
          style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, color: '#111111' }}
        >
          Tone Analysis Feedback
        </h4>
        <p 
          className="text-xs sm:text-sm text-[#111827] leading-[1.55] tracking-normal font-bold font-['Inter',sans-serif]"
          style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, color: '#111827', lineHeight: 1.55 }}
        >
          {tabData.feedback}
        </p>
      </div>
    </div>
  );
}

export function CareerDNAReportPreview() {
  return (
    <div className="relative flex flex-col items-center justify-center p-4 sm:p-6 shrink-0 w-full sm:w-[240px] lg:w-[250px]">
      {/* 3D Tilted Report Document Card */}
      <div 
        className="relative z-10 w-[180px] sm:w-[190px] h-[230px] sm:h-[240px] rounded-[18px] p-4 flex flex-col justify-between transition-all duration-500 ease-out shadow-[0_15px_35px_rgba(23,20,17,0.06)] bg-[#FBFAF7] border border-[#D8D3C9]"
        style={{
          transform: "perspective(800px) rotateY(-10deg) rotateX(4deg) rotateZ(1deg)"
        }}
      >
        {/* Document Header */}
        <div className="space-y-1 border-b border-[#D8D3C9] pb-2.5">
          <div className="flex items-center justify-between">
            <span 
              className="text-[10px] font-black tracking-widest text-[#5A3D28] font-['Inter',sans-serif]"
              style={{ fontFamily: "'Inter', sans-serif", fontWeight: 900 }}
            >
              SKILLSYNTH
            </span>
            <Sparkles className="w-3 h-3 text-[#8B6B4A]" />
          </div>
          <span 
            className="text-[8.5px] font-extrabold tracking-[0.1em] text-[#8A5525] uppercase block font-['Inter',sans-serif]"
            style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, letterSpacing: '0.1em' }}
          >
            CAREER DNA REPORT
          </span>
        </div>

        {/* Profile Avatar & Content Placeholders */}
        <div className="my-auto space-y-3 pt-2">
          {/* Candidate Silhouette */}
          <div className="w-10 h-10 rounded-full bg-[#E8E2D5] border border-[#D8D3C9] flex items-center justify-center mx-auto text-[#8B6B4A]">
            <User className="w-5 h-5 opacity-90" />
          </div>

          {/* Skeleton lines */}
          <div className="space-y-1.5 px-2">
            <div className="h-1.5 w-full rounded-full bg-[#D8D3C9]" />
            <div className="h-1.5 w-3/4 rounded-full bg-[#D8D3C9]" />
            <div className="h-1.5 w-5/6 rounded-full bg-[#D8D3C9]" />
          </div>
        </div>

        {/* 3D Overlapping Verified Badge */}
        <div className="absolute -bottom-3 -right-3 z-20">
          <div className="w-11 h-11 rounded-full bg-[#8B6B4A] text-white flex items-center justify-center shadow-[0_6px_16px_rgba(139,107,74,0.35)] border-2 border-white transform hover:scale-105 transition-transform duration-300">
            <CheckCircle2 className="w-6 h-6 stroke-[2.5]" />
          </div>
        </div>
      </div>

      {/* 3D Oval Pedestal Platform */}
      <div className="relative -mt-6 w-[200px] sm:w-[210px] h-[36px] preserve-3d">
        {/* Outer Ring */}
        <div className="w-full h-full rounded-[100%] bg-gradient-to-b from-[#E8E2D5] to-[#DDD6CB] border border-[#D8D3C9] shadow-[0_12px_24px_rgba(23,20,17,0.05)]" />
        {/* Inner Ring */}
        <div className="absolute top-1 left-3 right-3 bottom-1 rounded-[100%] bg-[#FBFAF7]/90 border border-white/60" />
      </div>
    </div>
  );
}

export function CareerDNAWorkspace({ activeTab }: { activeTab: CareerDNATabKey }) {
  const tabData = TAB_DATA[activeTab];

  return (
    <div className="w-full bg-[#FBFAF7] rounded-[24px] border border-[#D8D3C9] p-6 sm:p-8 shadow-[0_20px_50px_rgba(23,20,17,0.04)] transition-colors duration-500">
      <div className="flex flex-col lg:flex-row items-center lg:items-stretch gap-8 lg:gap-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 12, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.99 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="flex-1 w-full"
          >
            <CareerDNAInsightPanel tabData={tabData} />
          </motion.div>
        </AnimatePresence>

        {/* Visual Report Artifact preview */}
        <CareerDNAReportPreview />
      </div>
    </div>
  );
}

export function CareerDNASection({ onStart }: { onStart?: () => void }) {
  const [activeTab, setActiveTab] = useState<CareerDNATabKey>('communication');

  return (
    <section 
      id="report-showcase" 
      className="pb-20 pt-10 bg-[#F4F1EA] border-t border-[#D8D3C9] relative overflow-hidden transition-colors duration-500"
    >
      <div className="max-w-[1280px] xl:max-w-[1320px] mx-auto px-6 lg:px-10 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          
          {/* Left Column: Metric Navigation & Editorial Heading */}
          <div className="lg:col-span-5">
            <CareerDNANavigation 
              activeTab={activeTab} 
              onSelectTab={(tab) => setActiveTab(tab)} 
              onStart={onStart}
            />
          </div>

          {/* Right Column: AI Intelligence Workspace Panel */}
          <div className="lg:col-span-7 pt-2">
            <CareerDNAWorkspace activeTab={activeTab} />
          </div>

        </div>
      </div>
    </section>
  );
}

export default CareerDNASection;
