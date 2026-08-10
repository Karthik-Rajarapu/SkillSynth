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
      pill: "1-Sec Pauses",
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
          ? 'bg-[#EBE1CD] dark:bg-[#1B2D59] text-[#2C241D] dark:text-[#F8FAFC] border-[#8B5E34] dark:border-[#38BDF8] shadow-md -translate-y-0.5'
          : 'bg-[#FFFDF9] dark:bg-[#111D3B] hover:bg-[#EBE1CD]/60 dark:hover:bg-[#16264C] text-[#2C241D]/80 dark:text-[#CBD5E1] border-[#D8CBB7] dark:border-[#23396C] hover:border-[#8B5E34]/50 dark:hover:border-[#38BDF8]/50 hover:-translate-y-0.5 hover:shadow-xs'
      }`}
    >
      <div className="flex items-center gap-3.5">
        <div
          className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-transform duration-300 ${
            isActive
              ? 'bg-[#8B5E34] dark:bg-[#2563EB] text-white scale-105 shadow-xs'
              : 'bg-[#F2EBDC] dark:bg-[#16264C] text-[#8B5E34] dark:text-[#38BDF8] border border-[#D8CBB7] dark:border-[#23396C]'
          }`}
        >
          {item.icon}
        </div>
        <div>
          <p className="text-sm font-bold text-[#2C241D] dark:text-[#F8FAFC] leading-snug">
            {item.title}
          </p>
          <p className="text-xs text-[#6F6255] dark:text-[#94A3B8] mt-0.5 font-normal">
            {item.desc}
          </p>
        </div>
      </div>
      <ChevronRight
        className={`w-4 h-4 shrink-0 transition-transform duration-300 ${
          isActive
            ? 'text-[#8B5E34] dark:text-[#38BDF8] translate-x-1.5'
            : 'text-[#6F6255]/50 dark:text-[#94A3B8]/50'
        }`}
      />
    </button>
  );
}

export function CareerDNANavigation({
  activeTab,
  onSelectTab
}: {
  activeTab: CareerDNATabKey;
  onSelectTab: (tab: CareerDNATabKey) => void;
}) {
  return (
    <div className="space-y-6 text-left">
      <span className="text-xs font-semibold tracking-wider text-[#8B5E34] dark:text-[#38BDF8] uppercase bg-[#EBE1CD] dark:bg-[#1B2D59] border border-[#D8CBB7] dark:border-[#23396C] px-4 py-1.5 rounded-full inline-block">
        EXPLORE THE INTELLIGENCE REPORT
      </span>

      <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#2C241D] dark:text-[#F8FAFC] leading-tight font-['Playfair_Display',serif]">
        The <span className="text-[#8B5E34] dark:text-[#38BDF8]">Career DNA Report</span>
      </h2>

      <p className="text-[#6F6255] dark:text-[#94A3B8] text-base leading-relaxed font-['Inter',sans-serif]">
        Click the metric tabs on the left to interact with the detailed employability intelligence provided for every candidate evaluated.
      </p>

      <div className="space-y-3 pt-2">
        {METRIC_ITEMS.map((item) => (
          <CareerDNAMetricItem
            key={item.key}
            item={item}
            isActive={activeTab === item.key}
            onClick={() => onSelectTab(item.key)}
          />
        ))}
      </div>
    </div>
  );
}

export function CareerDNAInsightPanel({ tabData }: { tabData: TabDetailData }) {
  return (
    <div className="flex-1 space-y-5">
      {/* Top Score Header */}
      <div className="flex items-start justify-between gap-4 pb-2">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#F2EBDC] dark:bg-[#16264C] border border-[#D8CBB7] dark:border-[#23396C] flex items-center justify-center text-[#8B5E34] dark:text-[#38BDF8] shrink-0 shadow-xs">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-[#2C241D] dark:text-[#F8FAFC] leading-tight font-['Playfair_Display',serif]">
              {tabData.title}
            </h3>
            <p className="text-xs text-[#6F6255] dark:text-[#94A3B8] mt-0.5">
              {tabData.subtitle}
            </p>
          </div>
        </div>

        <div className="text-right shrink-0">
          <div className="flex items-baseline justify-end gap-1">
            <span className="text-3xl sm:text-4xl font-extrabold text-[#8B5E34] dark:text-[#38BDF8] font-['Playfair_Display',serif] tracking-tight">
              {tabData.score}
            </span>
            <span className="text-xs text-[#6F6255] dark:text-[#94A3B8] font-semibold">
              {tabData.scoreLabel}
            </span>
          </div>
          <span className="inline-block mt-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#DCFCE7] dark:bg-[#064E3B]/60 text-[#15803D] dark:text-[#34D399] border border-[#BBF7D0]/60 dark:border-[#059669]/40">
            {tabData.badgeText}
          </span>
        </div>
      </div>

      {/* Two Stat Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {/* Stat 1 */}
        <div className="p-4 rounded-[16px] bg-[#FAF7F2] dark:bg-[#16264C] border border-[#E6DDCF] dark:border-[#23396C] shadow-2xs space-y-1">
          <span className="text-xs text-[#6F6255] dark:text-[#94A3B8] font-medium block">
            {tabData.stat1.label}
          </span>
          <p className="text-xl font-bold text-[#2C241D] dark:text-[#F8FAFC] font-['Playfair_Display',serif]">
            {tabData.stat1.value}
          </p>
          <span
            className={`inline-block mt-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
              tabData.stat1.pillType === 'success'
                ? 'bg-[#DCFCE7] dark:bg-[#064E3B]/60 text-[#15803D] dark:text-[#34D399]'
                : 'bg-[#FEF3C7] dark:bg-[#78350F]/50 text-[#D97706] dark:text-[#FBBF24]'
            }`}
          >
            {tabData.stat1.pill}
          </span>
        </div>

        {/* Stat 2 */}
        <div className="p-4 rounded-[16px] bg-[#FAF7F2] dark:bg-[#16264C] border border-[#E6DDCF] dark:border-[#23396C] shadow-2xs space-y-1">
          <span className="text-xs text-[#6F6255] dark:text-[#94A3B8] font-medium block">
            {tabData.stat2.label}
          </span>
          <p className="text-xl font-bold text-[#2C241D] dark:text-[#F8FAFC] font-['Playfair_Display',serif]">
            {tabData.stat2.value}
          </p>
          <span
            className={`inline-block mt-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
              tabData.stat2.pillType === 'success'
                ? 'bg-[#DCFCE7] dark:bg-[#064E3B]/60 text-[#15803D] dark:text-[#34D399]'
                : 'bg-[#FEF3C7] dark:bg-[#78350F]/50 text-[#D97706] dark:text-[#FBBF24]'
            }`}
          >
            {tabData.stat2.pill}
          </span>
        </div>
      </div>

      {/* Tone Analysis / Detailed Feedback */}
      <div className="space-y-1.5 pt-1">
        <h4 className="text-sm font-bold text-[#2C241D] dark:text-[#F8FAFC]">
          Tone Analysis Feedback
        </h4>
        <p className="text-xs sm:text-sm text-[#6F6255] dark:text-[#94A3B8] leading-relaxed">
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
        className="relative z-10 w-[180px] sm:w-[190px] h-[230px] sm:h-[240px] rounded-[18px] p-4 flex flex-col justify-between transition-all duration-500 ease-out shadow-[0_15px_35px_rgba(44,36,29,0.18)] dark:shadow-[0_20px_45px_rgba(2,12,38,0.7)] bg-[#FAF6F0] dark:bg-[#16264C] border border-[#D8CBB7] dark:border-[#23396C]"
        style={{
          transform: "perspective(800px) rotateY(-10deg) rotateX(4deg) rotateZ(1deg)"
        }}
      >
        {/* Document Header */}
        <div className="space-y-1 border-b border-[#E6DDCF] dark:border-[#23396C] pb-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black tracking-widest text-[#4E3B2C] dark:text-[#F8FAFC] font-mono">
              SKILLSYNTH
            </span>
            <Sparkles className="w-3 h-3 text-[#8B5E34] dark:text-[#38BDF8]" />
          </div>
          <span className="text-[8px] font-bold tracking-wider text-[#8B5E34]/80 dark:text-[#38BDF8]/80 uppercase block">
            CAREER DNA REPORT
          </span>
        </div>

        {/* Profile Avatar & Content Placeholders */}
        <div className="my-auto space-y-3 pt-2">
          {/* Candidate Silhouette */}
          <div className="w-10 h-10 rounded-full bg-[#EBE1CD] dark:bg-[#1B2D59] border border-[#D8CBB7] dark:border-[#23396C] flex items-center justify-center mx-auto text-[#8B5E34] dark:text-[#38BDF8]">
            <User className="w-5 h-5 opacity-80" />
          </div>

          {/* Skeleton lines */}
          <div className="space-y-1.5 px-2">
            <div className="h-1.5 w-full rounded-full bg-[#E6DDCF] dark:bg-[#23396C]" />
            <div className="h-1.5 w-3/4 rounded-full bg-[#E6DDCF] dark:bg-[#23396C]" />
            <div className="h-1.5 w-5/6 rounded-full bg-[#E6DDCF] dark:bg-[#23396C]" />
          </div>
        </div>

        {/* 3D Overlapping Verified Badge */}
        {/* Light theme: Green seal (Image 2); Dark theme: Blue seal (Image 3) */}
        <div className="absolute -bottom-3 -right-3 z-20">
          <div className="w-11 h-11 rounded-full bg-[#22C55E] dark:bg-[#2563EB] text-white flex items-center justify-center shadow-[0_6px_16px_rgba(34,197,94,0.4)] dark:shadow-[0_6px_16px_rgba(37,99,235,0.5)] border-2 border-white dark:border-[#111D3B] transform hover:scale-105 transition-transform duration-300">
            <CheckCircle2 className="w-6 h-6 stroke-[2.5]" />
          </div>
        </div>
      </div>

      {/* 3D Oval Pedestal Platform */}
      <div className="relative -mt-6 w-[200px] sm:w-[210px] h-[36px] preserve-3d">
        {/* Outer Ring */}
        <div className="w-full h-full rounded-[100%] bg-gradient-to-b from-[#EADEC9] to-[#D5C6B1] dark:from-[#1B2D59] dark:to-[#0F172A] border border-[#C8BBA7] dark:border-[#23396C] shadow-[0_12px_24px_rgba(44,36,29,0.12)] dark:shadow-[0_12px_24px_rgba(2,12,38,0.6)]" />
        {/* Inner Ring */}
        <div className="absolute top-1 left-3 right-3 bottom-1 rounded-[100%] bg-[#FAF6F0]/60 dark:bg-[#16264C]/60 border border-white/40 dark:border-[#23396C]/50" />
      </div>
    </div>
  );
}

export function CareerDNAWorkspace({ activeTab }: { activeTab: CareerDNATabKey }) {
  const tabData = TAB_DATA[activeTab];

  return (
    <div className="w-full bg-[#FFFDF9] dark:bg-[#111D3B] rounded-[24px] border border-[#D8CBB7] dark:border-[#23396C] p-6 sm:p-8 shadow-[0_20px_50px_rgba(44,36,29,0.08)] dark:shadow-[0_20px_50px_rgba(2,12,38,0.5)] transition-colors duration-500">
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

export function CareerDNASection() {
  const [activeTab, setActiveTab] = useState<CareerDNATabKey>('communication');

  return (
    <section 
      id="report-showcase" 
      className="pb-[120px] pt-12 bg-[#F2EBDC] dark:bg-[#070D1E] border-t border-[#D8CBB7] dark:border-[#1E3563] relative overflow-hidden transition-colors duration-500"
    >
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          
          {/* Left Column: Metric Navigation & Editorial Heading */}
          <div className="lg:col-span-5">
            <CareerDNANavigation 
              activeTab={activeTab} 
              onSelectTab={(tab) => setActiveTab(tab)} 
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
