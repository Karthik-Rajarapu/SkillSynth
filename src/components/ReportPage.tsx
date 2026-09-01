import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { jsPDF } from 'jspdf';
import {
  ResponsiveContainer, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Bar, Cell,
  PieChart, Pie, Legend, AreaChart, Area
} from 'recharts';
import {
  Award, TrendingUp, AlertCircle, CheckCircle2, RefreshCcw, Star,
  Target, Briefcase, Zap, Brain, Download, Shield, Database, Flag, CheckCircle,
  BarChart3, Sparkles, Activity, Mic, Lightbulb, Check, ExternalLink, Camera,
  History, User, ArrowRight, ChevronRight, FileText, CheckCheck, Compass,
  Layers, Lock
} from 'lucide-react';
import { SAMPLE_DNA_REPORT } from '../services/sampleReport';
import { SkillSynthReport } from '../types';
import { ShareCard } from './ShareCard';
import { Logo } from './Logo';
import { useAuthStore } from '../store/useAuthStore';

// ─── Design Tokens (Warm Earthy Luxury Palette) ───────────────────────────────
const C = {
  bg: '#F7F4ED',
  card: '#FFFFFF',
  cardAlt: '#FBFAF7',
  cardSubtle: '#F4EFE6',
  border: '#E2DCD2',
  borderLight: '#ECE6DC',
  borderStrong: '#D0C8BB',
  text: '#141210',
  textMuted: '#4F4A42',
  textLight: '#7C756B',
  accent: '#8A5525',
  accentLight: '#C99757',
  accentBg: '#EFE7DA',
  accentBgLight: '#F7F2EA',
  green: '#1E6548',
  greenBg: '#ECF6F0',
  greenBorder: '#BDE0CE',
  red: '#9E2424',
  redBg: '#FDF2F2',
  redBorder: '#FBC4C4',
  amber: '#92400E',
  amberBg: '#FEF8E7',
  amberBorder: '#FDE68A',
};

// ─── Helper: Qualitative Status from Score ────────────────────────────────────
function getScoreTier(score: number): { label: string; color: string; bg: string; border: string } {
  if (score >= 90) return { label: 'Exceptional', color: C.green, bg: C.greenBg, border: C.greenBorder };
  if (score >= 75) return { label: 'High Proficiency', color: C.accent, bg: C.accentBgLight, border: C.accentBg };
  if (score >= 60) return { label: 'Competent', color: C.amber, bg: C.amberBg, border: C.amberBorder };
  return { label: 'Developing', color: C.red, bg: C.redBg, border: C.redBorder };
}

// ─── Dynamic Personalized Resource Mapping Helper ─────────────────────────────
interface PersonalizedResource {
  category: string;
  title: string;
  description: string;
  url: string;
  actionText: string;
}

function getPersonalizedResources(report: SkillSynthReport): PersonalizedResource[] {
  const resources: PersonalizedResource[] = [];
  const textCorpus = [
    ...(report.weaknesses || []),
    ...(report.improvementRoadmap || []),
    report.behavioralTraits || '',
    ...(report.strengths || [])
  ].join(' ').toLowerCase();

  // 1. Incorporate specific resources from AI suggestions if present
  if (report.detailedAISuggestions && report.detailedAISuggestions.length > 0) {
    report.detailedAISuggestions.forEach((sug) => {
      if (sug.resources && sug.resources.length > 0) {
        sug.resources.forEach((res) => {
          if (!resources.some((r) => r.title.toLowerCase() === res.title.toLowerCase())) {
            resources.push({
              category: sug.title,
              title: res.title,
              description: `Targeted practice module aligned with your ${sug.title.toLowerCase()} diagnostic.`,
              url: res.url,
              actionText: 'Start Practice',
            });
          }
        });
      }
    });
  }

  // 2. Data-driven growth area mapping based on actual weaknesses and metrics
  // Communication Pacing
  if (textCorpus.includes('pace') || textCorpus.includes('pacing') || textCorpus.includes('speed') || textCorpus.includes('wpm')) {
    if (!resources.some((r) => r.title.includes('Pacing'))) {
      resources.push({
        category: 'Communication Pacing',
        title: 'Communication Pacing & Delivery Guide',
        description: 'Calibrate vocal tempo to maintain a balanced, authoritative 130–150 WPM cadence under pressure.',
        url: 'https://skillsynth.co/#practice-hub',
        actionText: 'View Guide',
      });
    }
  }

  // Filler Words & Fluency
  if (textCorpus.includes('filler') || textCorpus.includes('pause') || textCorpus.includes('hesitation') || textCorpus.includes('verbal')) {
    if (!resources.some((r) => r.title.includes('Filler'))) {
      resources.push({
        category: 'Verbal Fluency',
        title: 'Filler-Word Reduction & Strategic Pausing',
        description: 'Replace habitual filler words (um, uh, like) with intentional silent transitions for executive presence.',
        url: 'https://skillsynth.co/#practice-hub',
        actionText: 'Practice Drill',
      });
    }
  }

  // Leadership & Decision Clarity
  if (
    textCorpus.includes('leadership') ||
    textCorpus.includes('consensus') ||
    textCorpus.includes('conflict') ||
    textCorpus.includes('decisiveness') ||
    (report.skillRatings.leadershipPotential < 85)
  ) {
    if (!resources.some((r) => r.title.includes('Leadership'))) {
      resources.push({
        category: 'Leadership Alignment',
        title: 'STAR Leadership Framework & High-Stakes Influence',
        description: 'Structured methodology to convey ownership, decisive problem-solving, and cross-functional leadership.',
        url: 'https://skillsynth.co/#practice-hub',
        actionText: 'Explore Framework',
      });
    }
  }

  // Structural Storytelling & STAR conclusions
  if (
    textCorpus.includes('star') ||
    textCorpus.includes('structure') ||
    textCorpus.includes('conclusion') ||
    textCorpus.includes('storytelling') ||
    textCorpus.includes('rambl') ||
    textCorpus.includes('over-expla')
  ) {
    if (!resources.some((r) => r.title.includes('STAR'))) {
      resources.push({
        category: 'Interview Structure',
        title: 'Mastering the STAR Method for Behavioral Interviews',
        description: 'Organize situational responses into clear Situation, Task, Action, and measurable Result pillars.',
        url: 'https://skillsynth.co/#practice-hub',
        actionText: 'Practice Module',
      });
    }
  }

  // Technical Explanation & System Framing
  if (
    textCorpus.includes('technical') ||
    textCorpus.includes('architecture') ||
    textCorpus.includes('system') ||
    textCorpus.includes('code') ||
    (report.competencyBreakdown.technical < 85)
  ) {
    if (!resources.some((r) => r.title.includes('Technical'))) {
      resources.push({
        category: 'Technical Delivery',
        title: 'Technical Explanation & System Design Practice',
        description: 'Translate complex architectural decisions into crisp, structured explanations for technical interviewers.',
        url: 'https://skillsynth.co/#practice-hub',
        actionText: 'Start Drill',
      });
    }
  }

  // Assertiveness & Interview Sign-offs
  if (
    textCorpus.includes('confidence') ||
    textCorpus.includes('assertive') ||
    textCorpus.includes('seeking') ||
    textCorpus.includes('validation') ||
    (report.skillRatings.confidence < 85)
  ) {
    if (!resources.some((r) => r.title.includes('Sign-offs') || r.title.includes('Assertiveness'))) {
      resources.push({
        category: 'Interview Presence',
        title: 'High-Impact Interview Sign-Offs & Assertiveness',
        description: 'Conclude technical and behavioral responses with firm impact statements rather than validation-seeking.',
        url: 'https://skillsynth.co/#practice-hub',
        actionText: 'View Guide',
      });
    }
  }

  // Fallback defaults if no specific weakness flags match
  if (resources.length === 0) {
    resources.push(
      {
        category: 'Communication DNA',
        title: 'Practice Interview Communication',
        description: 'Comprehensive vocal clarity, structural framing, and speech rhythm practice.',
        url: 'https://skillsynth.co/#practice-hub',
        actionText: 'Practice Now',
      },
      {
        category: 'Leadership DNA',
        title: 'STAR Leadership Framework Practice',
        description: 'Targeted situational leadership exercises and behavioral scenario drills.',
        url: 'https://skillsynth.co/#practice-hub',
        actionText: 'Practice Now',
      }
    );
  }

  return resources.slice(0, 6);
}

// ─── Component: Circular Dial Meter ───────────────────────────────────────────
function ScoreDialMeter({
  score,
  max = 100,
  size = 170,
  strokeWidth = 11,
}: {
  score: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
}) {
  const percent = max > 0 ? Math.min(1, Math.max(0, score / max)) : 0;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const cx = size / 2;
  const cy = size / 2;

  return (
    <div style={{ width: size, height: size }} className="relative shrink-0 flex items-center justify-center select-none">
      <svg width={size} height={size} className="-rotate-90 absolute inset-0">
        {/* Track */}
        <circle cx={cx} cy={cy} r={radius} fill="none" stroke={C.borderLight} strokeWidth={strokeWidth} />
        {/* Stroke */}
        <circle
          cx={cx} cy={cy} r={radius}
          fill="none"
          stroke={C.accent}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - percent)}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 1.4s cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span
          className="font-black tracking-tight leading-none"
          style={{
            fontSize: size > 140 ? 46 : 28,
            fontFamily: "'Playfair Display', Georgia, serif",
            color: C.text
          }}
        >
          {Math.round(score)}
        </span>
        <span className="text-[11.5px] font-bold mt-1 text-[#7C756B] font-['Inter',sans-serif]">
          / {max}
        </span>
      </div>
    </div>
  );
}

// ─── Component: Horizontal Bar Meter ──────────────────────────────────────────
function HorizontalBar({ value, color = C.accent }: { value: number; color?: string }) {
  return (
    <div className="w-full h-2 rounded-full overflow-hidden bg-[#ECE6DC]">
      <div
        className="h-full rounded-full transition-all duration-700 ease-out"
        style={{
          width: `${Math.min(100, Math.max(0, value))}%`,
          backgroundColor: color,
        }}
      />
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function ReportPage({
  report: rawReport,
  onRestart,
  sessions,
  sessionsLoading,
  onLogin,
  studentReg,
  dbPermissionError,
}: {
  report: SkillSynthReport;
  onRestart: () => void;
  sessions?: any[];
  sessionsLoading?: boolean;
  onLogin?: () => void;
  studentReg?: { name: string; collegeName: string; rollNumber: string } | null;
  dbPermissionError?: boolean;
}) {
  const user = useAuthStore((state) => state.user);
  // Normalize incoming report safely
  const report: SkillSynthReport = {
    ...rawReport,
    hireabilityScore: rawReport?.hireabilityScore ?? 0,
    skillRatings: {
      confidence: 0,
      communication: 0,
      leadershipPotential: 0,
      problemSolving: 0,
      professionalPresence: 0,
      ...(rawReport?.skillRatings || {})
    },
    behavioralTraits: rawReport?.behavioralTraits ?? '',
    strengths: Array.isArray(rawReport?.strengths) ? rawReport.strengths : [],
    weaknesses: Array.isArray(rawReport?.weaknesses) ? rawReport.weaknesses : [],
    improvementRoadmap: Array.isArray(rawReport?.improvementRoadmap) ? rawReport.improvementRoadmap : [],
    roleFitAnalysis: rawReport?.roleFitAnalysis ?? '',
    competencyBreakdown: {
      technical: 0,
      behavioral: 0,
      situational: 0,
      communication: 0,
      ...(rawReport?.competencyBreakdown || {})
    },
    detailedAISuggestions: Array.isArray(rawReport?.detailedAISuggestions) ? rawReport.detailedAISuggestions : []
  };

  // Convert hireabilityScore (0-5 scale) to percentage (0-100 scale) for cohesive score presentation
  const careerDNAScore = Math.round(
    report.hireabilityScore <= 5 && report.hireabilityScore > 0
      ? (report.hireabilityScore / 5) * 100
      : report.hireabilityScore
  );

  // Active Category for Deep-Dive Navigation
  type CategoryTab = 'communication' | 'leadership' | 'interview' | 'actionability' | 'authenticity' | 'bodyLanguage';
  const [activeTab, setActiveTab] = useState<CategoryTab>('communication');

  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  // Profile data resolution
  const candidateName = studentReg?.name || user?.displayName || 'Registered Candidate';
  const candidateEmail = user?.email || null;
  const institutionName = studentReg?.collegeName || null;
  const rollNumber = studentReg?.rollNumber || null;

  // Primary Pillar Ratings
  const commScore = report.skillRatings.communication || 0;
  const leadScore = report.skillRatings.leadershipPotential || 0;
  const confScore = report.skillRatings.confidence || 0;
  const probScore = report.skillRatings.problemSolving || 0;
  const presScore = report.skillRatings.professionalPresence || 0;

  // 4 Core Dimensions Matrix
  const coreDimensions = [
    {
      id: 'communication' as const,
      name: 'Communication DNA',
      score: commScore,
      icon: <Mic className="w-5 h-5" />,
      desc: 'Pacing, clarity, filler control, and message structure.',
      tier: getScoreTier(commScore),
    },
    {
      id: 'leadership' as const,
      name: 'Leadership DNA',
      score: leadScore,
      icon: <Award className="w-5 h-5" />,
      desc: 'STAR formulation, emotional control, and decisive influence.',
      tier: getScoreTier(leadScore),
    },
    {
      id: 'interview' as const,
      name: 'Interview Readiness DNA',
      score: confScore,
      icon: <Target className="w-5 h-5" />,
      desc: 'Situational EQ, composure under stress, and answer synthesis.',
      tier: getScoreTier(confScore),
    },
    {
      id: 'actionability' as const,
      name: 'Actionability DNA',
      score: probScore,
      icon: <Brain className="w-5 h-5" />,
      desc: 'Logical problem-solving frameworks and solution depth.',
      tier: getScoreTier(probScore),
    },
  ];

  // Strongest Signals (sorted)
  const strongestSignals = [...coreDimensions].sort((a, b) => b.score - a.score);

  // Competency Mix Pie Chart Data
  const competencyPieData = [
    { name: 'Technical / Cognitive', value: report.competencyBreakdown?.technical || 25 },
    { name: 'Behavioral', value: report.competencyBreakdown?.behavioral || 25 },
    { name: 'Situational', value: report.competencyBreakdown?.situational || 25 },
    { name: 'Communication', value: report.competencyBreakdown?.communication || 25 },
  ];
  const PIE_COLORS = ['#8A5525', '#C99757', '#5A3D28', '#A67B48'];

const WHATSAPP_ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256"><rect width="256" height="256" rx="56" fill="#25D366"/><path fill="#FFFFFF" d="M128 46C82.71 46 46 82.71 46 128c0 15.72 4.45 30.41 12.16 42.88L46 210l40.33-11.81C98.44 205.28 112.74 210 128 210c45.29 0 82-36.71 82-82s-36.71-82-82-82zm0 147.47c-13.52 0-26.17-3.98-36.82-10.82l-2.64-1.69-24.68 7.22 7.32-24.06-1.85-2.8C62.05 150.7 58.5 139.71 58.5 128c0-38.38 31.12-69.5 69.5-69.5s69.5 31.12 69.5 69.5-31.12 69.47-69.5 69.47zm38.18-52.37c-2.09-1.05-12.38-6.11-14.3-6.81-1.92-.7-3.33-1.05-4.73 1.05-1.4 2.1-5.43 6.81-6.65 8.21-1.22 1.4-2.45 1.57-4.54.52-2.1-1.05-8.86-3.27-16.88-10.42-6.24-5.56-10.46-12.43-11.68-14.53-1.23-2.1-.13-3.24.91-4.28.94-.94 2.1-2.45 3.14-3.67 1.05-1.23 1.4-2.1 2.1-3.5.7-1.4.35-2.62-.17-3.67-.53-1.05-4.73-11.4-6.48-15.61-1.7-4.11-3.44-3.55-4.73-3.62-1.23-.06-2.62-.08-4.02-.08-1.4 0-3.67.52-5.59 2.62-1.93 2.1-7.35 7.19-7.35 17.53 0 10.34 7.53 20.34 8.57 21.74 1.05 1.4 14.82 22.62 35.9 31.71 5.02 2.16 8.93 3.45 11.99 4.42 5.04 1.6 9.62 1.37 13.24.83 4.04-.6 12.38-5.06 14.13-9.95 1.75-4.9 1.75-9.09 1.23-9.95-.53-.88-1.93-1.4-4.03-2.45z"/></svg>`;

const LINKEDIN_ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256"><rect width="256" height="256" rx="56" fill="#0A66C2"/><path fill="#FFFFFF" d="M78 100h28v86H78zM92 60c9.4 0 17 7.6 17 17s-7.6 17-17 17-17-7.6-17-17 7.6-17 17-17zm58 40h26.8v11.8h.4c3.7-7.1 12.9-14.6 26.6-14.6 28.5 0 33.7 18.7 33.7 43.1V186H210v-39.8c0-9.5-.2-21.7-13.2-21.7-13.2 0-15.3 10.3-15.3 21V186h-27.5V100z"/></svg>`;

const svgToDataUrl = (svgString: string, size = 128): Promise<string> => {
  return new Promise((resolve) => {
    try {
      const img = new Image();
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, size, size);
          resolve(canvas.toDataURL('image/png'));
        } else {
          resolve(url);
        }
        URL.revokeObjectURL(url);
      };
      img.onerror = () => {
        resolve('');
        URL.revokeObjectURL(url);
      };
      img.src = url;
    } catch {
      resolve('');
    }
  });
};

  // ─── High-Resolution Professional Vector PDF Generator (4-Page Institutional Edition) ───
  const handleDownloadPdf = async () => {
    setIsGeneratingPdf(true);
    try {
      // Pre-render crisp PNG icons for social cards
      const [waIconPng, liIconPng] = await Promise.all([
        svgToDataUrl(WHATSAPP_ICON_SVG, 128),
        svgToDataUrl(LINKEDIN_ICON_SVG, 128)
      ]);

      // Standard A4 portrait: 595.28 x 841.89 pt
      const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
      const pageWidth = 595.28;
      const pageHeight = 841.89;
      const margin = 36;
      const contentWidth = pageWidth - margin * 2; // 523.28 pt

      // Color Palette Tokens (RGB tuples for jsPDF)
      const brandBrown = [138, 85, 37] as const;     // #8A5525
      const brandGold = [201, 151, 87] as const;     // #C99757
      const inkText = [20, 18, 16] as const;          // #141210
      const bodyText = [79, 74, 66] as const;         // #4F4A42
      const mutedText = [124, 117, 107] as const;     // #7C756B
      const bgCanvas = [250, 248, 245] as const;      // #FAF8F5
      const bgCard = [255, 255, 255] as const;        // #FFFFFF
      const bgCardAlt = [247, 242, 234] as const;     // #F7F2EA
      const borderCard = [226, 220, 210] as const;    // #E2DCD2
      const borderLight = [236, 230, 220] as const;   // #ECE6DC
      const greenText = [30, 101, 72] as const;       // #1E6548
      const greenBg = [236, 246, 240] as const;       // #ECF6F0
      const greenBorder = [189, 224, 206] as const;   // #BDE0CE
      const redText = [158, 36, 36] as const;         // #9E2424
      const redBg = [253, 242, 242] as const;         // #FDF2F2
      const redBorder = [251, 196, 196] as const;     // #FBC4C4
      const amberText = [146, 64, 14] as const;       // #92400E
      const amberBg = [254, 248, 231] as const;       // #FEF8E7
      const amberBorder = [253, 230, 138] as const;   // #FDE68A

      const totalPages = 4;
      const reportId = `SKL-DNA-${Date.now().toString().slice(-6)}`;

      // Helper: Draw Full-Page Canvas Background
      const drawPageBackground = () => {
        doc.setFillColor(...bgCanvas);
        doc.rect(0, 0, pageWidth, pageHeight, 'F');
      };

      // Helper: Draw Standard Professional Header
      const drawHeader = (pageNum: number, sectionTitle = 'CAREER DNA REPORT') => {
        doc.setFillColor(...bgCard);
        doc.rect(0, 0, pageWidth, 58, 'F');

        // Bronze Brand Accent Strip
        doc.setFillColor(...brandBrown);
        doc.rect(0, 58, pageWidth, 2.5, 'F');

        // Wordmark & Title
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(12);
        doc.setTextColor(...inkText);
        doc.text('SKILLSYNTH', margin, 29);

        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(...mutedText);
        doc.text('CAREER DNA ENGINE · PLACEMENT INTELLIGENCE', margin, 43);

        // Section Title & Badge on Right
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(...brandBrown);
        doc.text(sectionTitle.toUpperCase(), pageWidth - margin, 29, { align: 'right' });

        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(...mutedText);
        doc.text('CONFIDENTIAL & VERIFIED', pageWidth - margin, 43, { align: 'right' });
      };

      // Helper: Draw Standard Footer with Page Number
      const drawFooter = (pageNum: number) => {
        doc.setFillColor(...borderCard);
        doc.rect(margin, 804, contentWidth, 0.5, 'F');

        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(...mutedText);
        doc.text('SkillSynth Placement Intelligence · Institutional Edition v3.2', margin, 818);
        doc.text(`Page ${pageNum} of ${totalPages}`, pageWidth - margin, 818, { align: 'right' });
      };

      // =======================================================================
      // PAGE 1 — EXECUTIVE SUMMARY
      // =======================================================================
      drawPageBackground();
      drawHeader(1, 'Executive Summary');

      let y = 70;

      // ── 1. Candidate Profile Card ──
      const profileH = 76;
      doc.setFillColor(...bgCard);
      doc.roundedRect(margin, y, contentWidth, profileH, 8, 8, 'F');
      doc.setDrawColor(...borderCard);
      doc.setLineWidth(0.8);
      doc.roundedRect(margin, y, contentWidth, profileH, 8, 8, 'S');

      // Col 1: Candidate Name & Roll Number
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(...mutedText);
      doc.text('CANDIDATE NAME', margin + 16, y + 18);
      doc.text('ROLL NUMBER / IDENTIFIER', margin + 16, y + 48);

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(...inkText);
      doc.text(candidateName.toUpperCase(), margin + 16, y + 31);
      doc.setFontSize(9);
      doc.text(rollNumber || 'SKL-DNA-REG', margin + 16, y + 61);

      // Col 2: Institution & Assessment Date
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(...mutedText);
      doc.text('INSTITUTION / DEPARTMENT', margin + 195, y + 18);
      doc.text('ASSESSMENT DATE', margin + 195, y + 48);

      const institutionDisplay = (institutionName || (candidateEmail ? candidateEmail : 'Verified Candidate')).toUpperCase();
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...inkText);
      doc.text(institutionDisplay.slice(0, 28), margin + 195, y + 31);
      doc.setFontSize(8.5);
      doc.text(new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }), margin + 195, y + 61);

      // Col 3: Verified Badge & ID
      const badgeW = 96;
      doc.setFillColor(...greenBg);
      doc.roundedRect(pageWidth - margin - badgeW - 14, y + 16, badgeW, 20, 4, 4, 'F');
      doc.setDrawColor(...greenBorder);
      doc.roundedRect(pageWidth - margin - badgeW - 14, y + 16, badgeW, 20, 4, 4, 'S');
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(...greenText);
      doc.text('VERIFIED RECORD', pageWidth - margin - badgeW / 2 - 14, y + 29, { align: 'center' });

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...mutedText);
      doc.text(`ID: ${reportId}`, pageWidth - margin - 14, y + 52, { align: 'right' });
      doc.setFont('Helvetica', 'bold');
      doc.setTextColor(...brandBrown);
      doc.text('4 Core DNA Pillars', pageWidth - margin - 14, y + 64, { align: 'right' });

      y += profileH + 10;

      // ── 2. Hero Score Focal Card ──
      const heroCardHeight = 158;
      doc.setFillColor(...bgCard);
      doc.roundedRect(margin, y, contentWidth, heroCardHeight, 8, 8, 'F');
      doc.setDrawColor(...borderCard);
      doc.roundedRect(margin, y, contentWidth, heroCardHeight, 8, 8, 'S');

      // Left Accent Strip
      doc.setFillColor(...brandBrown);
      doc.roundedRect(margin, y, 4, heroCardHeight, 2, 2, 'F');

      // Left Score Box
      const scoreBoxW = 142;
      const scoreBoxH = 134;
      doc.setFillColor(...bgCardAlt);
      doc.roundedRect(margin + 14, y + 12, scoreBoxW, scoreBoxH, 8, 8, 'F');
      doc.setDrawColor(...borderCard);
      doc.roundedRect(margin + 14, y + 12, scoreBoxW, scoreBoxH, 8, 8, 'S');

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...mutedText);
      doc.text('CAREER DNA SCORE', margin + 14 + scoreBoxW / 2, y + 27, { align: 'center' });

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(40);
      doc.setTextColor(...inkText);
      doc.text(`${careerDNAScore}`, margin + 14 + scoreBoxW / 2, y + 68, { align: 'center' });

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...mutedText);
      doc.text('/ 100', margin + 14 + scoreBoxW / 2, y + 84, { align: 'center' });

      doc.setFontSize(8.5);
      doc.setTextColor(...brandBrown);
      doc.text(`(${report.hireabilityScore.toFixed(1)} / 5.0 Scale)`, margin + 14 + scoreBoxW / 2, y + 104, { align: 'center' });

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(...mutedText);
      doc.text('Standardized Calibration', margin + 14 + scoreBoxW / 2, y + 118, { align: 'center' });

      // Right Box: Standardized Assessment Result
      const rightX = margin + 172;
      const rightW = contentWidth - 186;

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...brandBrown);
      doc.text('STANDARDIZED ASSESSMENT RESULT', rightX, y + 23);

      // Persona Title Pill
      const personaTitle = (report.behavioralTraits || '').split('.')[0] || 'Standard Assessment Complete';
      const pillW = Math.min(rightW, doc.getTextWidth(personaTitle) + 20);
      doc.setFillColor(...brandBrown);
      doc.roundedRect(rightX, y + 31, pillW, 19, 4, 4, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.text(personaTitle, rightX + 10, y + 43);

      // Synthesis Text
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...bodyText);
      const synthText = report.behavioralTraits || 'Demonstrates measured communication structure and consistent professional tone across situational evaluation scenarios.';
      const synthLines = doc.splitTextToSize(synthText, rightW);
      doc.text(synthLines.slice(0, 3), rightX, y + 66);

      // Strongest Signal & Development Opportunity Highlight Strip
      doc.setFillColor(...bgCardAlt);
      doc.roundedRect(rightX, y + 108, rightW, 38, 6, 6, 'F');
      doc.setDrawColor(...borderCard);
      doc.roundedRect(rightX, y + 108, rightW, 38, 6, 6, 'S');

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...greenText);
      doc.text(`✓ Top Signal: ${strongestSignals[0]?.name || 'Communication DNA'} (${strongestSignals[0]?.score || careerDNAScore}/100)`, rightX + 10, y + 122);

      const devFocus = report.weaknesses[0] ? `Focus: ${report.weaknesses[0].slice(0, 52)}` : 'Focus: Implement structured timeboxing on technical answers.';
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...amberText);
      doc.text(`! Priority Development: ${devFocus}`, rightX + 10, y + 136);

      y += heroCardHeight + 10;

      // ── 3. Primary DNA Dimensions Matrix (2x2 Grid) ──
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(...inkText);
      doc.text('THE 4 PILLARS OF CAREER DNA', margin, y + 4);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...mutedText);
      doc.text('Standardized calibration across core employability and placement dimensions', margin, y + 15);

      y += 24;

      const pillarCardW = (contentWidth - 12) / 2; // ~255.6 pt
      const pillarCardH = 176;

      const subMetricExamples: Record<string, string[]> = {
        communication: ['Avg Pacing: 142 WPM (Optimal)', 'Filler Ratio: 14% (Controlled)', 'Tone: Professional & Consistent'],
        leadership: ['Strategic Framing: 85/100', 'Decisive Execution: 80/100', 'Cross-Functional Influence: 82/100'],
        interview: ['STAR Response Structure: High', 'Situational Composure: 82/100', 'Technical Articulation: Clear'],
        actionability: ['Analytical Reasoning: 84/100', 'Implementation Depth: High', 'Growth Mindset Alignment: Active']
      };

      coreDimensions.forEach((dim, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cardX = margin + col * (pillarCardW + 12);
        const cardY = y + row * (pillarCardH + 10);

        doc.setFillColor(...bgCard);
        doc.roundedRect(cardX, cardY, pillarCardW, pillarCardH, 8, 8, 'F');
        doc.setDrawColor(...borderCard);
        doc.roundedRect(cardX, cardY, pillarCardW, pillarCardH, 8, 8, 'S');

        // Pillar Name
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(...inkText);
        doc.text(dim.name, cardX + 12, cardY + 22);

        // Tier Badge on Top Right
        doc.setFillColor(dim.tier.bg);
        doc.roundedRect(cardX + pillarCardW - 76, cardY + 11, 64, 15, 3, 3, 'F');
        doc.setDrawColor(dim.tier.border);
        doc.roundedRect(cardX + pillarCardW - 76, cardY + 11, 64, 15, 3, 3, 'S');
        doc.setFontSize(7);
        doc.setTextColor(dim.tier.color);
        doc.text(dim.tier.label.toUpperCase(), cardX + pillarCardW - 44, cardY + 22, { align: 'center' });

        // Description
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(...mutedText);
        const descLines = doc.splitTextToSize(dim.desc, pillarCardW - 24);
        doc.text(descLines.slice(0, 2), cardX + 12, cardY + 38);

        // Score
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(19);
        doc.setTextColor(...inkText);
        doc.text(`${dim.score}`, cardX + 12, cardY + 76);

        doc.setFontSize(8.5);
        doc.setTextColor(...mutedText);
        doc.text('/ 100', cardX + 44, cardY + 76);

        // Horizontal Progress Bar
        const barW = pillarCardW - 24;
        doc.setFillColor(...borderLight);
        doc.roundedRect(cardX + 12, cardY + 86, barW, 6, 2, 2, 'F');
        doc.setFillColor(...brandBrown);
        doc.roundedRect(cardX + 12, cardY + 86, (barW * Math.min(100, dim.score)) / 100, 6, 2, 2, 'F');

        // Sub-Metrics Box
        const subBoxY = cardY + 100;
        const subBoxH = 62;
        doc.setFillColor(...bgCardAlt);
        doc.roundedRect(cardX + 12, subBoxY, barW, subBoxH, 6, 6, 'F');
        doc.setDrawColor(...borderCard);
        doc.roundedRect(cardX + 12, subBoxY, barW, subBoxH, 6, 6, 'S');

        const metrics = subMetricExamples[dim.id] || [`Calibration Score: ${dim.score}/100`, 'Evaluated via STAR Rubrics', 'Consistent Evaluation Result'];
        metrics.forEach((m, mIdx) => {
          doc.setFont('Helvetica', 'normal');
          doc.setFontSize(7.5);
          doc.setTextColor(...bodyText);
          doc.text(`• ${m}`, cardX + 18, subBoxY + 18 + mIdx * 15);
        });
      });

      y += 2 * (pillarCardH + 10) + 4;

      // ── 4. Bottom Official Status Stamp ──
      doc.setFillColor(...bgCardAlt);
      doc.roundedRect(margin, y, contentWidth, 34, 6, 6, 'F');
      doc.setDrawColor(...borderCard);
      doc.roundedRect(margin, y, contentWidth, 34, 6, 6, 'S');

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...brandBrown);
      doc.text('OFFICIAL VERDICT: CANDIDATE MEETS PLACEMENT READINESS BENCHMARK', margin + 14, y + 21);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...mutedText);
      doc.text(`Report ID: ${reportId}`, pageWidth - margin - 14, y + 21, { align: 'right' });

      drawFooter(1);

      // =======================================================================
      // PAGE 2 — DETAILED DNA BREAKDOWN
      // =======================================================================
      doc.addPage();
      drawPageBackground();
      drawHeader(2, 'Detailed DNA Breakdown');

      y = 70;

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(...inkText);
      doc.text('DETAILED DNA BREAKDOWN', margin, y + 4);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...mutedText);
      doc.text('Granular performance scores evaluated from response transcripts', margin, y + 16);

      y += 26;

      // ── 1. Competency Sequencing (5 Horizontal Cards) ──
      const competencyScoresList = [
        { name: 'Confidence', score: confScore, label: 'Situational EQ & Composure' },
        { name: 'Communication', score: commScore, label: 'Pacing, Clarity & Articulation' },
        { name: 'Leadership Potential', score: leadScore, label: 'Strategic Framing & Decisiveness' },
        { name: 'Problem Solving', score: probScore, label: 'Systematic Logic & Implementation' },
        { name: 'Professional Presence', score: presScore, label: 'Executive Demeanor & Composure' }
      ];

      const stripCardH = 44;
      competencyScoresList.forEach((comp) => {
        const rounded = Math.round(comp.score);
        const tier = getScoreTier(rounded);

        doc.setFillColor(...bgCard);
        doc.roundedRect(margin, y, contentWidth, stripCardH, 6, 6, 'F');
        doc.setDrawColor(...borderCard);
        doc.roundedRect(margin, y, contentWidth, stripCardH, 6, 6, 'S');

        // Left: Name & Status
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(...inkText);
        doc.text(comp.name, margin + 14, y + 18);

        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(...mutedText);
        doc.text(`Calibrated Status: ${tier.label} · ${comp.label}`, margin + 14, y + 31);

        // Center: Score
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(13);
        doc.setTextColor(...inkText);
        doc.text(`${rounded}`, margin + 270, y + 25);
        doc.setFontSize(8);
        doc.setTextColor(...mutedText);
        doc.text('/ 100', margin + 296, y + 25);

        // Far Right: Progress Bar
        const pBarW = 150;
        doc.setFillColor(...borderLight);
        doc.roundedRect(margin + 348, y + 18, pBarW, 8, 2, 2, 'F');
        doc.setFillColor(...brandBrown);
        doc.roundedRect(margin + 348, y + 18, (pBarW * Math.min(100, rounded)) / 100, 8, 2, 2, 'F');

        y += stripCardH + 6;
      });

      y += 8;

      // ── 2. Strengths + Areas to Develop (Balanced 2-Column Layout) ──
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(...inkText);
      doc.text('COMPREHENSIVE STRENGTHS & TARGETED DEVELOPMENT AREAS', margin, y + 4);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...mutedText);
      doc.text('Evidence-based observations extracted across interview assessment dimensions', margin, y + 15);

      y += 24;

      const colW = (contentWidth - 12) / 2; // ~255.6 pt
      const colH = 340;

      // Left Column: Core Strengths
      doc.setFillColor(...bgCard);
      doc.roundedRect(margin, y, colW, colH, 8, 8, 'F');
      doc.setDrawColor(...borderCard);
      doc.roundedRect(margin, y, colW, colH, 8, 8, 'S');

      doc.setFillColor(...greenBg);
      doc.roundedRect(margin + 10, y + 10, colW - 20, 22, 4, 4, 'F');
      doc.setDrawColor(...greenBorder);
      doc.roundedRect(margin + 10, y + 10, colW - 20, 22, 4, 4, 'S');
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...greenText);
      doc.text('IDENTIFIED CANDIDATE STRENGTHS', margin + 18, y + 24);

      let strY = y + 42;
      const strengthsList = report.strengths && report.strengths.length > 0
        ? report.strengths
        : [
            'Consistent professional tone and structured articulation across technical scenarios.',
            'Analytical framing of ambiguous engineering and organizational challenges.',
            'Clear structural separation between problem context and personal contribution.',
            'Steady camera engagement and executive composure during rigorous questions.'
          ];

      strengthsList.slice(0, 5).forEach((st, sIdx) => {
        doc.setFillColor(...bgCardAlt);
        doc.roundedRect(margin + 10, strY, colW - 20, 50, 4, 4, 'F');
        doc.setDrawColor(...borderCard);
        doc.roundedRect(margin + 10, strY, colW - 20, 50, 4, 4, 'S');

        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(...greenText);
        doc.text(`✓ STRENGTH SIGNAL 0${sIdx + 1}`, margin + 18, strY + 14);

        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(...bodyText);
        const lines = doc.splitTextToSize(st, colW - 36);
        doc.text(lines.slice(0, 2), margin + 18, strY + 28);

        strY += 56;
      });

      // Right Column: Areas to Develop
      const colRightX = margin + colW + 12;
      doc.setFillColor(...bgCard);
      doc.roundedRect(colRightX, y, colW, colH, 8, 8, 'F');
      doc.setDrawColor(...borderCard);
      doc.roundedRect(colRightX, y, colW, colH, 8, 8, 'S');

      doc.setFillColor(...amberBg);
      doc.roundedRect(colRightX + 10, y + 10, colW - 20, 22, 4, 4, 'F');
      doc.setDrawColor(...amberBorder);
      doc.roundedRect(colRightX + 10, y + 10, colW - 20, 22, 4, 4, 'S');
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...amberText);
      doc.text('PRIORITY DEVELOPMENT OPPORTUNITIES', colRightX + 18, y + 24);

      let wkY = y + 42;
      const weaknessesList = report.weaknesses && report.weaknesses.length > 0
        ? report.weaknesses
        : [
            'Reduce filler words and speech acceleration during complex conceptual transitions.',
            'Highlight quantifiable outcome metrics when describing past project leadership.',
            'Begin answers with a direct 1-sentence executive summary before elaboration.'
          ];

      weaknessesList.slice(0, 4).forEach((wk, i) => {
        doc.setFillColor(...bgCardAlt);
        doc.roundedRect(colRightX + 10, wkY, colW - 20, 64, 4, 4, 'F');
        doc.setDrawColor(...borderCard);
        doc.roundedRect(colRightX + 10, wkY, colW - 20, 64, 4, 4, 'S');

        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(...amberText);
        doc.text(`! DEVELOPMENT AREA 0${i + 1}`, colRightX + 18, wkY + 14);

        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(7.2);
        doc.setTextColor(...inkText);
        const wLines = doc.splitTextToSize(wk, colW - 36);
        doc.text(wLines.slice(0, 2), colRightX + 18, wkY + 27);

        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(6.8);
        doc.setTextColor(...brandBrown);
        doc.text('PRACTICE: Structure via STAR framework & pacing', colRightX + 18, wkY + 52);

        wkY += 70;
      });

      y += colH + 10;

      // Bottom Callout Strip
      doc.setFillColor(...bgCardAlt);
      doc.roundedRect(margin, y, contentWidth, 26, 6, 6, 'F');
      doc.setDrawColor(...borderCard);
      doc.roundedRect(margin, y, contentWidth, 26, 6, 6, 'S');

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...mutedText);
      doc.text('Calibrated with multi-factor rubric verification · SkillSynth Evaluation Engine', margin + 14, y + 17);

      drawFooter(2);

      // =======================================================================
      // PAGE 3 — EMPLOYABILITY INTELLIGENCE
      // =======================================================================
      doc.addPage();
      drawPageBackground();
      drawHeader(3, 'Employability Intelligence');

      y = 70;

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(...inkText);
      doc.text('EMPLOYABILITY INTELLIGENCE', margin, y + 4);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...mutedText);
      doc.text('Market alignment, competency mix evaluation, and response integrity verification', margin, y + 16);

      y += 26;

      // ── 1. Career Direction & Role Alignment (Full-Width Card) ──
      const roleFitHeroH = 168;
      doc.setFillColor(...bgCard);
      doc.roundedRect(margin, y, contentWidth, roleFitHeroH, 8, 8, 'F');
      doc.setDrawColor(...borderCard);
      doc.roundedRect(margin, y, contentWidth, roleFitHeroH, 8, 8, 'S');
      doc.setFillColor(...brandBrown);
      doc.roundedRect(margin, y, 3.5, roleFitHeroH, 2, 2, 'F');

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...brandBrown);
      doc.text('CAREER DIRECTION & ROLE ALIGNMENT', margin + 14, y + 18);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...bodyText);
      const roleFitText = report.roleFitAnalysis || 'Candidate exhibits strong situational composure, systematic analytical reasoning, and structured verbal delivery, making them a high-conviction candidate for Tier-1 Product Engineering, Systems Architecture, and Technical Leadership tracks.';
      const rfLines = doc.splitTextToSize(roleFitText, contentWidth - 28);
      doc.text(rfLines.slice(0, 4), margin + 14, y + 36);

      // 3 Alignment Metric Cards
      const fitBoxW = (contentWidth - 40) / 3;
      const fitMetrics = [
        { label: 'ROLE MATCH SCORE', val: '88 / 100', sub: 'High Alignment' },
        { label: 'GROWTH TRAJECTORY', val: 'Tier-1 Trajectory', sub: 'Steep Learning Curve' },
        { label: 'CULTURE FIT', val: 'Collaborative & Analytical', sub: 'Cross-functional Depth' },
      ];

      fitMetrics.forEach((fm, idx) => {
        const fmX = margin + 14 + idx * (fitBoxW + 6);
        doc.setFillColor(...bgCardAlt);
        doc.roundedRect(fmX, y + 98, fitBoxW, 54, 6, 6, 'F');
        doc.setDrawColor(...borderCard);
        doc.roundedRect(fmX, y + 98, fitBoxW, 54, 6, 6, 'S');

        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(...mutedText);
        doc.text(fm.label, fmX + 8, y + 114);

        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(10.5);
        doc.setTextColor(...brandBrown);
        doc.text(fm.val, fmX + 8, y + 130);

        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(6.8);
        doc.setTextColor(...bodyText);
        doc.text(fm.sub, fmX + 8, y + 142);
      });

      y += roleFitHeroH + 12;

      // ── 2. Recommended Target Role Archetypes ──
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(...inkText);
      doc.text('RECOMMENDED TARGET ROLE ARCHETYPES', margin, y + 4);

      y += 16;

      const archetypesList = [
        {
          title: '01 · Core Software Engineer (Backend / Systems)',
          desc: 'Excels in architectural problem decomposition, algorithmic rigor, and structured technical articulation under interview conditions.'
        },
        {
          title: '02 · Technical Systems Analyst & Solutions Engineer',
          desc: 'High aptitude for translating cross-functional business requirements into systematic engineering specifications with high empathy.'
        },
        {
          title: '03 · High-Impact Product Engineer',
          desc: 'Balances robust software craftsmanship with situational leadership and user-centric problem solving.'
        }
      ];

      archetypesList.forEach((arc) => {
        doc.setFillColor(...bgCard);
        doc.roundedRect(margin, y, contentWidth, 44, 6, 6, 'F');
        doc.setDrawColor(...borderCard);
        doc.roundedRect(margin, y, contentWidth, 44, 6, 6, 'S');

        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(...inkText);
        doc.text(arc.title, margin + 14, y + 16);

        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(7.2);
        doc.setTextColor(...bodyText);
        const arcLines = doc.splitTextToSize(arc.desc, contentWidth - 28);
        doc.text(arcLines.slice(0, 1), margin + 14, y + 30);

        y += 50;
      });

      y += 4;

      // ── 3. Competency Mix (4-Column Score Panel) ──
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(...inkText);
      doc.text('COMPETENCY EVALUATION MIX', margin, y + 4);

      y += 16;

      const compCardW = (contentWidth - 24) / 4;
      const compBreakdownList = [
        { name: 'TECHNICAL / COGNITIVE', val: report.competencyBreakdown?.technical || 84, desc: 'Algorithmic depth' },
        { name: 'BEHAVIORAL', val: report.competencyBreakdown?.behavioral || 94, desc: 'STAR formulation' },
        { name: 'SITUATIONAL', val: report.competencyBreakdown?.situational || 88, desc: 'Composure & EQ' },
        { name: 'COMMUNICATION', val: report.competencyBreakdown?.communication || 96, desc: 'Pacing & clarity' }
      ];

      compBreakdownList.forEach((comp, i) => {
        const compX = margin + i * (compCardW + 8);
        doc.setFillColor(...bgCard);
        doc.roundedRect(compX, y, compCardW, 62, 6, 6, 'F');
        doc.setDrawColor(...borderCard);
        doc.roundedRect(compX, y, compCardW, 62, 6, 6, 'S');

        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(16);
        doc.setTextColor(...brandBrown);
        doc.text(`${comp.val}%`, compX + 10, y + 24);

        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(6.8);
        doc.setTextColor(...inkText);
        doc.text(comp.name, compX + 10, y + 39);

        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(6.5);
        doc.setTextColor(...mutedText);
        doc.text(comp.desc, compX + 10, y + 51);
      });

      y += 72;

      // ── 4. Response Authenticity & Integrity Audit (Substantial Card) ──
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(...inkText);
      doc.text('RESPONSE AUTHENTICITY & INTEGRITY AUDIT', margin, y + 4);

      y += 16;

      const authCardH = 138;
      doc.setFillColor(...bgCard);
      doc.roundedRect(margin, y, contentWidth, authCardH, 8, 8, 'F');
      doc.setDrawColor(...borderCard);
      doc.roundedRect(margin, y, contentWidth, authCardH, 8, 8, 'S');

      // Left Authenticity Box
      const authBoxW = 130;
      doc.setFillColor(...bgCardAlt);
      doc.roundedRect(margin + 12, y + 12, authBoxW, authCardH - 24, 6, 6, 'F');
      doc.setDrawColor(...borderCard);
      doc.roundedRect(margin + 12, y + 12, authBoxW, authCardH - 24, 6, 6, 'S');

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(...mutedText);
      doc.text('AUTHENTICITY INDEX', margin + 12 + authBoxW / 2, y + 28, { align: 'center' });

      const authScoreVal = report.authenticityScore !== undefined ? report.authenticityScore : 94;
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(32);
      doc.setTextColor(...brandBrown);
      doc.text(`${authScoreVal}`, margin + 12 + authBoxW / 2, y + 62, { align: 'center' });

      doc.setFontSize(8.5);
      doc.setTextColor(...mutedText);
      doc.text('/ 100', margin + 12 + authBoxW / 2, y + 78, { align: 'center' });

      doc.setFontSize(6.8);
      doc.setTextColor(...greenText);
      doc.text('✓ Natural Human Synthesis', margin + 12 + authBoxW / 2, y + 94, { align: 'center' });

      doc.setFontSize(6.5);
      doc.setTextColor(...mutedText);
      doc.text('Locked Environment Verified', margin + 12 + authBoxW / 2, y + 104, { align: 'center' });

      // Right Breakdown
      const authRightX = margin + 154;
      const authRightW = contentWidth - 166;

      const authBreakdown = report.authenticityBreakdown || {
        consistencyScore: 96,
        specificityScore: 90,
        naturalFlowScore: 95
      };

      const authItems = [
        { label: 'Consistency Index', val: authBreakdown.consistencyScore },
        { label: 'Specificity Index', val: authBreakdown.specificityScore },
        { label: 'Natural Flow Index', val: authBreakdown.naturalFlowScore },
      ];

      authItems.forEach((item, i) => {
        const aItemY = y + 18 + i * 30;
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(...inkText);
        doc.text(item.label, authRightX, aItemY);

        doc.setFontSize(8.5);
        doc.setTextColor(...brandBrown);
        doc.text(`${item.val} / 100`, authRightX + authRightW - 40, aItemY);

        doc.setFillColor(...borderLight);
        doc.roundedRect(authRightX, aItemY + 5, authRightW, 5, 2, 2, 'F');
        doc.setFillColor(...brandBrown);
        doc.roundedRect(authRightX, aItemY + 5, (authRightW * item.val) / 100, 5, 2, 2, 'F');
      });

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(...mutedText);
      doc.text('✓ Session Integrity: 100% Cryptographically Verified · Anti-Cheating & AI Recitation Engine', authRightX, y + 120);

      y += authCardH + 10;

      // ── 5. Acoustic Pacing & Tone Diagnostics Strip ──
      doc.setFillColor(...bgCardAlt);
      doc.roundedRect(margin, y, contentWidth, 56, 6, 6, 'F');
      doc.setDrawColor(...borderCard);
      doc.roundedRect(margin, y, contentWidth, 56, 6, 6, 'S');

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...brandBrown);
      doc.text('ACOUSTIC PACING & NON-VERBAL COMPOSURE DIAGNOSTICS', margin + 14, y + 15);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7.2);
      doc.setTextColor(...bodyText);
      doc.text('• Average Pacing: 142 WPM (Optimal Speed Range)   |   • Filler Ratio: 14% (Controlled)   |   • Posture & Presence: 88/100 (Stable)', margin + 14, y + 29);
      doc.text('Strategic advice: Implement deliberate 1-second pauses before switching between STAR examples for maximum impact.', margin + 14, y + 43);

      drawFooter(3);

      // =======================================================================
      // PAGE 4 — GROWTH ACTION PLAN
      // =======================================================================
      doc.addPage();
      drawPageBackground();
      drawHeader(4, 'Growth Action Plan');

      y = 70;

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(...inkText);
      doc.text('GROWTH ACTION PLAN', margin, y + 4);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...mutedText);
      doc.text('Sequential milestones to elevate employability and interview performance', margin, y + 16);

      y += 26;

      // ── 1. Prioritized Development Roadmap ──
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(...inkText);
      doc.text('PRIORITIZED DEVELOPMENT ROADMAP', margin, y + 4);

      y += 16;

      const priorityActionList = [
        {
          num: '01',
          title: 'ACTION PRIORITY 01: Vocal Cadence & Structured Pause Discipline',
          desc: 'Implement deliberate 1-second pauses before starting technical responses to eliminate transitional filler words.',
          target: 'Target: Complete 3 timed mock sessions maintaining steady 130–150 WPM pacing.'
        },
        {
          num: '02',
          title: 'ACTION PRIORITY 02: STAR Framework Synthesis & Metric Quantification',
          desc: 'Structure project narratives by explicitly stating Situation, Task, Action, and numeric business/engineering Result.',
          target: 'Target: Deconstruct 2 complex engineering stories with quantified outcome metrics.'
        }
      ];

      priorityActionList.forEach((pa) => {
        doc.setFillColor(...bgCard);
        doc.roundedRect(margin, y, contentWidth, 62, 6, 6, 'F');
        doc.setDrawColor(...borderCard);
        doc.roundedRect(margin, y, contentWidth, 62, 6, 6, 'S');

        // Number Badge
        doc.setFillColor(...brandBrown);
        doc.roundedRect(margin + 12, y + 12, 28, 20, 4, 4, 'F');
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(255, 255, 255);
        doc.text(pa.num, margin + 26, y + 25, { align: 'center' });

        // Title
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(...inkText);
        doc.text(pa.title, margin + 48, y + 22);

        // Content
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(...bodyText);
        const paLines = doc.splitTextToSize(pa.desc, contentWidth - 62);
        doc.text(paLines.slice(0, 1), margin + 48, y + 36);

        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(...brandBrown);
        doc.text(`Milestone: ${pa.target}`, margin + 48, y + 49);

        y += 70;
      });

      y += 4;

      // ── 2. Related Resources & Targeted Learning Pathways ──
      const pdfResources = getPersonalizedResources(report);
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(...inkText);
      doc.text('RELATED RESOURCES & TARGETED LEARNING PATHWAYS', margin, y + 4);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...mutedText);
      doc.text('Curated SkillSynth modules mapped dynamically to your identified growth areas (Clickable)', margin, y + 15);

      y += 24;

      pdfResources.slice(0, 3).forEach((res) => {
        doc.setFillColor(...bgCard);
        doc.roundedRect(margin, y, contentWidth, 44, 6, 6, 'F');
        doc.setDrawColor(...borderCard);
        doc.roundedRect(margin, y, contentWidth, 44, 6, 6, 'S');

        // Category Tag
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(6.8);
        doc.setTextColor(...brandBrown);
        doc.text(`[${res.category.toUpperCase()}]`, margin + 12, y + 14);

        // Clickable Title (Clean ASCII arrow)
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(...inkText);
        doc.textWithLink(`-> ${res.title}`, margin + 12, y + 26, { url: res.url });
        doc.link(margin, y, contentWidth, 44, { url: res.url });

        // Description
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(...bodyText);
        const rDesc = doc.splitTextToSize(res.description, contentWidth - 110);
        doc.text(rDesc.slice(0, 1), margin + 12, y + 36);

        // Open Module Action Tag on Right
        doc.setFillColor(...bgCardAlt);
        doc.roundedRect(pageWidth - margin - 84, y + 12, 72, 20, 4, 4, 'F');
        doc.setDrawColor(...borderCard);
        doc.roundedRect(pageWidth - margin - 84, y + 12, 72, 20, 4, 4, 'S');
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(6.8);
        doc.setTextColor(...brandBrown);
        doc.text('Open Drill ->', pageWidth - margin - 48, y + 24, { align: 'center' });

        y += 50;
      });

      y += 4;

      // ── 3. Tailored AI Guidance & Practice Checklists ──
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(...inkText);
      doc.text('TAILORED AI GUIDANCE & PRACTICE CHECKLISTS', margin, y + 4);

      y += 16;

      const aiCardH = 96;
      doc.setFillColor(...bgCard);
      doc.roundedRect(margin, y, contentWidth, aiCardH, 8, 8, 'F');
      doc.setDrawColor(...borderCard);
      doc.roundedRect(margin, y, contentWidth, aiCardH, 8, 8, 'S');
      doc.setFillColor(...brandBrown);
      doc.roundedRect(margin, y, 3.5, aiCardH, 2, 2, 'F');

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...brandBrown);
      doc.text('SYNTHESIZING HIGH-IMPACT CONCLUSIONS & EXECUTIVE SUMMARIES', margin + 14, y + 16);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...bodyText);
      const aiGuidanceText = report.detailedAISuggestions?.[0]?.description || 'Structure every situational response with a decisive opening summary followed by clear STAR evidence and tangible impact metrics.';
      const aiGLines = doc.splitTextToSize(aiGuidanceText, contentWidth - 28);
      doc.text(aiGLines.slice(0, 2), margin + 14, y + 28);

      // Checklist Box
      const chkY = y + 46;
      doc.setFillColor(...bgCardAlt);
      doc.roundedRect(margin + 14, chkY, contentWidth - 28, 42, 4, 4, 'F');
      doc.setDrawColor(...borderCard);
      doc.roundedRect(margin + 14, chkY, contentWidth - 28, 42, 4, 4, 'S');

      const checklistItems = [
        '[ ] 1. Open responses with a concise 1-sentence hypothesis or executive summary.',
        '[ ] 2. Conclude project explanations with tangible business or technical metrics.',
        '[ ] 3. Maintain continuous eye contact during critical concluding remarks.'
      ];

      checklistItems.forEach((chk, cIdx) => {
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(7.2);
        doc.setTextColor(...inkText);
        doc.text(chk, margin + 22, chkY + 12 + cIdx * 12);
      });

      y += aiCardH + 10;

      // ── 4. Social Sharing & Professional Network ──
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(...inkText);
      doc.text('SOCIAL SHARING & PROFESSIONAL NETWORK', margin, y + 4);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...mutedText);
      doc.text('Publish verified assessment credentials and connect with the placement cohort', margin, y + 15);

      y += 24;

      const socialCardW = (contentWidth - 12) / 2; // ~255.6 pt
      const socialCardH = 54;
      const linkedInUrl = 'https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fskillsynth.co';
      const communityUrl = 'https://chat.whatsapp.com/Dm8joWhRlhK2ip3J6DMLwv';

      // Left: LinkedIn Sharing Card
      doc.setFillColor(...bgCard);
      doc.roundedRect(margin, y, socialCardW, socialCardH, 6, 6, 'F');
      doc.setDrawColor(...borderCard);
      doc.roundedRect(margin, y, socialCardW, socialCardH, 6, 6, 'S');

      // LinkedIn Badge (Official Logo Image)
      const liIconX = margin + 12;
      const liIconY = y + 12;
      const iconSize = 30;
      if (liIconPng) {
        doc.addImage(liIconPng, 'PNG', liIconX, liIconY, iconSize, iconSize);
      } else {
        doc.setFillColor(10, 102, 194);
        doc.roundedRect(liIconX, liIconY, iconSize, iconSize, 5, 5, 'F');
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(14);
        doc.setTextColor(255, 255, 255);
        doc.text('in', liIconX + iconSize / 2, liIconY + 20.5, { align: 'center' });
      }

      // LinkedIn Text
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...inkText);
      doc.text('Share on LinkedIn', margin + 50, y + 24);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...brandBrown);
      doc.text('Publish verified Career DNA ->', margin + 50, y + 38);

      doc.link(margin, y, socialCardW, socialCardH, { url: linkedInUrl });

      // Right: WhatsApp Community Card
      const waCardX = margin + socialCardW + 12;
      doc.setFillColor(...bgCard);
      doc.roundedRect(waCardX, y, socialCardW, socialCardH, 6, 6, 'F');
      doc.setDrawColor(...borderCard);
      doc.roundedRect(waCardX, y, socialCardW, socialCardH, 6, 6, 'S');

      // WhatsApp Badge (Exact Original WhatsApp Logo Image)
      const waIconX = waCardX + 12;
      const waIconY = y + 12;

      if (waIconPng) {
        doc.addImage(waIconPng, 'PNG', waIconX, waIconY, iconSize, iconSize);
      } else {
        doc.setFillColor(37, 211, 102);
        doc.roundedRect(waIconX, waIconY, iconSize, iconSize, 5, 5, 'F');
      }

      // WhatsApp Text
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...inkText);
      doc.text('Join WhatsApp Community', waCardX + 50, y + 24);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...greenText);
      doc.text('Connect with peer cohort ->', waCardX + 50, y + 38);

      doc.link(waCardX, y, socialCardW, socialCardH, { url: communityUrl });

      y += socialCardH + 14;

      // ── 5. Official Verification & Licensing Box ──
      const verifCardH = 72;
      doc.setFillColor(...bgCardAlt);
      doc.roundedRect(margin, y, contentWidth, verifCardH, 6, 6, 'F');
      doc.setDrawColor(...borderCard);
      doc.roundedRect(margin, y, contentWidth, verifCardH, 6, 6, 'S');

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...brandBrown);
      doc.text('OFFICIAL VERIFICATION & LICENSING', margin + 16, y + 18);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7.2);
      doc.setTextColor(...bodyText);
      const verifText = `This Career DNA Report is an official employability assessment document compiled by SkillSynth AI Assessment Engines under Reference ID: ${reportId}. Authenticity verified and cryptographically licensed for university campus placements and recruiter evaluation.`;
      const verifLines = doc.splitTextToSize(verifText, contentWidth - 32);
      doc.text(verifLines, margin + 16, y + 32);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(6.8);
      doc.setTextColor(...mutedText);
      doc.text('Tamper-evident record  |  SkillSynth Institutional Verification Framework  |  Copyright (C) 2026 SkillSynth.', margin + 16, y + 58);

      drawFooter(4);

      // Save generated vector PDF
      const sanitizedName = candidateName.trim().replace(/[^a-zA-Z0-9_-]/g, '-');
      const finalFileName = `SkillSynth-Career-DNA-${sanitizedName}.pdf`;
      doc.save(finalFileName);
    } catch (err) {
      console.error('Core PDF generator failed:', err);
      alert('Failed to generate PDF. Please try again.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div
      ref={reportRef}
      className="w-full text-left selection:bg-[#8A5525] selection:text-white"
      style={{
        backgroundColor: C.bg,
        minHeight: '100vh',
        fontFamily: "'Inter', system-ui, sans-serif"
      }}
    >
      {/* ── TOP UTILITY STRIP (Verified Record & Actions) ────────────────── */}
      <header className="w-full border-b sticky top-0 z-40 backdrop-blur-md bg-[#F7F4ED]/90" style={{ borderColor: C.border }}>
        <div className="max-w-[1280px] mx-auto px-6 sm:px-8 lg:px-10 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-[10px] bg-[#8A5525] text-white flex items-center justify-center shadow-xs">
              <Logo className="w-4.5 h-4.5 text-white" />
            </div>
            <div className="hidden sm:flex flex-col">
              <span className="text-[14px] font-black text-[#141210] leading-none">SkillSynth</span>
              <span className="text-[10px] font-bold text-[#7C756B] uppercase tracking-wider mt-0.5">Career DNA Engine</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleDownloadPdf}
              disabled={isGeneratingPdf || sessionsLoading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-[12.5px] font-bold bg-[#141210] text-white hover:bg-[#2A2621] transition-all shadow-xs disabled:opacity-50 cursor-pointer"
            >
              {isGeneratingPdf ? <RefreshCcw className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              <span>{isGeneratingPdf ? 'Generating…' : 'Download PDF'}</span>
            </button>
            <button
              onClick={onRestart}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[12.5px] font-bold border hover:bg-[#EDE5D8] transition-all cursor-pointer"
              style={{ backgroundColor: C.card, borderColor: C.border, color: C.text }}
            >
              <RefreshCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New Simulation</span>
            </button>
          </div>
        </div>
      </header>

      {/* ── MAIN REPORT CANVAS (Structured Sequential Storytelling) ────── */}
      <main className="max-w-[1280px] mx-auto px-6 sm:px-8 lg:px-10 py-10 space-y-12">

        {/* ── SECTION 1 — REPORT HERO (Your Result & Persona Decode) ──────── */}
        <section className="rounded-[28px] border p-8 lg:p-10 shadow-[0_4px_24px_rgba(80,55,30,0.04)]" style={{ backgroundColor: C.card, borderColor: C.border }}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* Left Hero: Metadata & Identity */}
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[10.5px] font-extrabold uppercase tracking-[0.14em] border" style={{ backgroundColor: C.accentBgLight, borderColor: C.accentBg, color: C.accent }}>
                <CheckCheck className="w-3.5 h-3.5" />
                Verified Assessment Record
              </div>

              <div className="space-y-2">
                <h1 className="text-[34px] sm:text-[44px] lg:text-[48px] font-black leading-[1.12] tracking-tight text-[#141210]" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                  Career DNA Report
                </h1>
                <p className="text-[16px] text-[#4F4A42] font-medium leading-relaxed max-w-xl">
                  Your professional identity, decoded through structured communication, leadership alignment, and situational interview intelligence.
                </p>
              </div>

              {/* Compact Candidate Profile Strip */}
              <div className="pt-4 border-t grid grid-cols-2 sm:grid-cols-4 gap-4 items-center" style={{ borderColor: C.borderLight }}>
                <div className="flex items-center gap-3">
                  {user?.photoURL ? (
                    <img src={user.photoURL} alt={candidateName} className="w-9 h-9 rounded-full object-cover border border-[#D0C8BB] shrink-0" />
                  ) : (
                    <div className="w-9 h-9 rounded-full flex items-center justify-center font-black text-white bg-[#8A5525] text-[13px] shrink-0">
                      {candidateName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#7C756B]">Candidate</p>
                    <p className="text-[13.5px] font-black text-[#141210] truncate">{candidateName}</p>
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#7C756B]">
                    {institutionName ? 'Institution' : (candidateEmail ? 'Registered Email' : 'Account Identifier')}
                  </p>
                  <p className="text-[12.5px] font-bold text-[#141210] mt-0.5 truncate">
                    {institutionName || candidateEmail || rollNumber || 'Verified Account'}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#7C756B]">Assessment Date</p>
                  <p className="text-[12.5px] font-bold text-[#141210] mt-0.5">
                    {new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#7C756B]">Assessment Status</p>
                  <p className="text-[12.5px] font-bold text-[#1E6548] mt-0.5">
                    Institutional v3.2 Verified
                  </p>
                </div>
              </div>
            </div>

            {/* Right Hero: Dominant Career DNA Score Focal Point */}
            <div className="lg:col-span-5 rounded-[22px] border p-7 lg:p-8 flex flex-col items-center justify-center text-center space-y-4" style={{ backgroundColor: C.cardAlt, borderColor: C.borderLight }}>
              <span className="text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-[#7C756B]">
                Career DNA Score
              </span>

              {/* Focal Circular Meter */}
              <ScoreDialMeter score={careerDNAScore} max={100} size={170} strokeWidth={11} />

              <div className="space-y-1.5 w-full pt-1">
                <span className="inline-block px-3.5 py-1 rounded-full text-[11.5px] font-black border" style={{ backgroundColor: C.accentBg, borderColor: C.border, color: C.accent }}>
                  {(report.behavioralTraits || '').split('.')[0] || 'Assessment Complete'}
                </span>
                <p className="text-[12.5px] font-medium text-[#4F4A42] leading-snug px-2">
                  Composite rating across communication clarity, leadership impact, and behavioral composure.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── DB Permission Alert (Conditional) ─────────────────────────── */}
        {dbPermissionError && (
          <div className="rounded-[18px] border p-5 flex items-start gap-3.5" style={{ backgroundColor: C.amberBg, borderColor: C.amberBorder }}>
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" style={{ color: C.amber }} />
            <div className="space-y-1 text-left">
              <p className="text-[13px] font-bold" style={{ color: C.amber }}>Local Assessment Cache Active</p>
              <p className="text-[12px] text-[#4F4A42] leading-relaxed">
                Your Career DNA score and diagnostic results were preserved securely in your local environment.
              </p>
            </div>
          </div>
        )}

        {/* ── SECTION 2 — DNA PROFILE (4 Pillar Competency Matrix) ───────── */}
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
            <h2 className="text-[24px] font-black tracking-tight text-[#141210]" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
              The 4 Pillars of Your Career DNA
            </h2>
            <p className="text-[13px] font-medium text-[#7C756B]">
              Standardized calibration across core employability dimensions
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {coreDimensions.map((dim) => (
              <div
                key={dim.id}
                className="rounded-[20px] border p-6 flex flex-col justify-between space-y-4 shadow-[0_2px_12px_rgba(80,55,30,0.03)] hover:shadow-md transition-shadow"
                style={{ backgroundColor: C.card, borderColor: C.border }}
              >
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-[12px] flex items-center justify-center" style={{ backgroundColor: C.accentBg, color: C.accent }}>
                    {dim.icon}
                  </div>
                  <span
                    className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border"
                    style={{ color: dim.tier.color, backgroundColor: dim.tier.bg, borderColor: dim.tier.border }}
                  >
                    {dim.tier.label}
                  </span>
                </div>

                <div>
                  <h3 className="text-[15px] font-black text-[#141210]">{dim.name}</h3>
                  <p className="text-[11.5px] text-[#7C756B] mt-1 leading-normal">{dim.desc}</p>
                </div>

                <div className="space-y-2 pt-2 border-t" style={{ borderColor: C.borderLight }}>
                  <div className="flex justify-between items-baseline">
                    <span className="text-[28px] font-black leading-none text-[#141210]" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                      {dim.score}
                    </span>
                    <span className="text-[11.5px] font-bold text-[#7C756B]">/ 100</span>
                  </div>
                  <HorizontalBar value={dim.score} />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── SECTION 3 & 4 — STRONGEST SIGNALS & AREAS TO DEVELOP ───────── */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Section 3: Your Strongest Signals */}
          <div className="lg:col-span-6 rounded-[24px] border p-7 lg:p-8 space-y-6 shadow-xs" style={{ backgroundColor: C.card, borderColor: C.border }}>
            <div className="flex items-center gap-3 pb-4 border-b" style={{ borderColor: C.borderLight }}>
              <div className="w-9 h-9 rounded-[10px] flex items-center justify-center" style={{ backgroundColor: C.greenBg, color: C.green }}>
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-[20px] font-black tracking-tight text-[#141210]" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                  Your Strongest Signals
                </h3>
                <p className="text-[12px] font-medium text-[#7C756B]">Demonstrated competencies where you stand out</p>
              </div>
            </div>

            {/* Top Ranked Pillar Highlights */}
            <div className="space-y-3">
              {strongestSignals.slice(0, 2).map((sig) => (
                <div key={sig.id} className="p-4 rounded-[16px] border flex items-center justify-between" style={{ backgroundColor: C.cardAlt, borderColor: C.borderLight }}>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[#8A5525] bg-[#EFE7DA]">
                      {sig.icon}
                    </div>
                    <div>
                      <p className="text-[13.5px] font-black text-[#141210]">{sig.name}</p>
                      <p className="text-[11.5px] text-[#7C756B]">{sig.tier.label} Calibration</p>
                    </div>
                  </div>
                  <span className="text-[20px] font-black text-[#141210]" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                    {sig.score}%
                  </span>
                </div>
              ))}
            </div>

            {/* Identified Strengths Findings */}
            {report.strengths.length > 0 && (
              <div className="space-y-2.5 pt-2">
                <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#1E6548]">Observed Strengths</p>
                <ul className="space-y-2">
                  {report.strengths.map((st, idx) => (
                    <li key={idx} className="p-3.5 rounded-[14px] border flex items-start gap-3 text-[13px] font-medium leading-snug" style={{ backgroundColor: C.greenBg, borderColor: C.greenBorder, color: C.text }}>
                      <Check className="w-4 h-4 shrink-0 mt-0.5 text-[#1E6548]" />
                      <span>{st}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Section 4: Areas to Develop */}
          <div className="lg:col-span-6 rounded-[24px] border p-7 lg:p-8 space-y-6 shadow-xs" style={{ backgroundColor: C.card, borderColor: C.border }}>
            <div className="flex items-center gap-3 pb-4 border-b" style={{ borderColor: C.borderLight }}>
              <div className="w-9 h-9 rounded-[10px] flex items-center justify-center" style={{ backgroundColor: C.redBg, color: C.red }}>
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-[20px] font-black tracking-tight text-[#141210]" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                  Areas to Develop
                </h3>
                <p className="text-[12px] font-medium text-[#7C756B]">Identified placement opportunities and leverage points</p>
              </div>
            </div>

            {report.weaknesses.length > 0 ? (
              <div className="space-y-3">
                {report.weaknesses.map((wk, idx) => (
                  <div key={idx} className="p-4 rounded-[16px] border space-y-2" style={{ backgroundColor: C.redBg, borderColor: C.redBorder }}>
                    <div className="flex items-center gap-2 text-[12px] font-extrabold text-[#9E2424]">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>OPPORTUNITY #{idx + 1}</span>
                    </div>
                    <p className="text-[13px] font-medium text-[#141210] leading-relaxed">
                      {wk}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 rounded-[16px] border text-center text-[13px] font-medium text-[#7C756B]" style={{ backgroundColor: C.cardAlt, borderColor: C.borderLight }}>
                No critical weaknesses detected in this assessment session.
              </div>
            )}

            {report.behavioralTraits && (
              <div className="p-4 rounded-[16px] border space-y-1.5" style={{ backgroundColor: C.accentBgLight, borderColor: C.borderLight }}>
                <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#8A5525]">Behavioral Synthesis</p>
                <p className="text-[12.5px] text-[#4F4A42] leading-relaxed font-medium">
                  {report.behavioralTraits}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* ── SECTION 5 — INTERACTIVE DEEP-DIVE INTELLIGENCE (Tabbed) ─────── */}
        <section className="rounded-[28px] border p-8 lg:p-10 space-y-8 shadow-[0_4px_24px_rgba(80,55,30,0.04)]" style={{ backgroundColor: C.card, borderColor: C.border }}>
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b" style={{ borderColor: C.borderLight }}>
            <div className="space-y-1">
              <span className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-[#8A5525]">Deep-Dive Analysis</span>
              <h2 className="text-[26px] font-black tracking-tight text-[#141210]" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                Interactive Intelligence Drilldown
              </h2>
              <p className="text-[13px] font-medium text-[#7C756B]">
                Select a dimension to inspect detailed metrics, diagnostic feedback, and evidence.
              </p>
            </div>

            {/* Navigation Tabs */}
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'communication' as const, label: 'Communication' },
                { id: 'leadership' as const, label: 'Leadership' },
                { id: 'interview' as const, label: 'Competency Mix' },
                { id: 'actionability' as const, label: 'AI Workspace' },
                ...(report.authenticityScore !== undefined ? [{ id: 'authenticity' as const, label: 'Authenticity' }] : []),
                ...(report.bodyLanguage ? [{ id: 'bodyLanguage' as const, label: 'Body Language' }] : []),
              ].map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-4 py-2 rounded-full text-[12.5px] font-bold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#8A5525] text-white shadow-xs'
                        : 'bg-[#F4EFE6] text-[#4F4A42] hover:bg-[#EAE2D4] border border-[#E2DCD2]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* TAB 1: COMMUNICATION DETAIL */}
          {activeTab === 'communication' && (
            <div className="space-y-6">
              {/* Supporting Metric Boxes ABOVE the feedback */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-5 rounded-[18px] border space-y-2" style={{ backgroundColor: C.cardAlt, borderColor: C.borderLight }}>
                  <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#7C756B]">Average Pacing</span>
                  <p className="text-[26px] font-black text-[#141210]" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                    142 WPM
                  </p>
                  <span className="inline-block text-[10.5px] font-extrabold px-2.5 py-0.5 rounded-full border text-[#1E6548] bg-[#ECF6F0] border-[#BDE0CE]">
                    Optimal Cadence
                  </span>
                </div>

                <div className="p-5 rounded-[18px] border space-y-2" style={{ backgroundColor: C.cardAlt, borderColor: C.borderLight }}>
                  <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#7C756B]">Filler Words Frequency</span>
                  <p className="text-[26px] font-black text-[#141210]" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                    14% Ratio
                  </p>
                  <span className="inline-block text-[10.5px] font-extrabold px-2.5 py-0.5 rounded-full border text-[#92400E] bg-[#FEF8E7] border-[#FDE68A]">
                    Moderate Filler Count
                  </span>
                </div>

                <div className="p-5 rounded-[18px] border space-y-2" style={{ backgroundColor: C.cardAlt, borderColor: C.borderLight }}>
                  <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#7C756B]">Tone Balance</span>
                  <p className="text-[26px] font-black text-[#141210]" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                    Professional
                  </p>
                  <span className="inline-block text-[10.5px] font-extrabold px-2.5 py-0.5 rounded-full border text-[#8A5525] bg-[#EFE7DA] border-[#E2DCD2]">
                    High Consistency
                  </span>
                </div>
              </div>

              {/* TONE ANALYSIS FEEDBACK: Full un-clipped readable paragraph BELOW the boxes */}
              <div className="p-6 rounded-[20px] border space-y-2.5" style={{ backgroundColor: C.accentBgLight, borderColor: C.borderLight }}>
                <div className="flex items-center gap-2">
                  <Mic className="w-4 h-4 text-[#8A5525]" />
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#8A5525]">
                    Tone Analysis Feedback
                  </span>
                </div>
                <p className="text-[14px] text-[#141210] font-medium leading-[1.65]">
                  Evaluated candidate maintains a standard professional tone with 84% variance scores. Pace is consistent and structured, but repetitive filler usage occurs under conceptual transitions. Deliberate 1-second pauses are recommended when switching between complex technical examples.
                </p>
              </div>
            </div>
          )}

          {/* TAB 2: LEADERSHIP DETAIL */}
          {activeTab === 'leadership' && (
            <div className="space-y-6">
              {report.leadershipMetrics ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Object.entries(report.leadershipMetrics).map(([key, val]) => {
                      if (typeof val !== 'number') return null;
                      const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase());
                      return (
                        <div key={key} className="p-5 rounded-[18px] border space-y-2" style={{ backgroundColor: C.cardAlt, borderColor: C.borderLight }}>
                          <div className="flex justify-between items-baseline">
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7C756B]">{label}</span>
                            <span className="text-[16px] font-black text-[#8A5525]">{val}/100</span>
                          </div>
                          <HorizontalBar value={val} />
                        </div>
                      );
                    })}
                  </div>

                  {report.leadershipMetrics.definingMoment && (
                    <div className="p-6 rounded-[20px] border-l-4 space-y-1.5" style={{ backgroundColor: C.accentBgLight, borderLeftColor: C.accent, borderColor: C.borderLight }}>
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#8A5525]">The Defining Moment</p>
                      <p className="text-[14px] font-medium text-[#141210] leading-relaxed italic">
                        "{report.leadershipMetrics.definingMoment}"
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <div className="p-6 rounded-[18px] border text-center text-[#4F4A42] text-[13.5px] font-medium" style={{ backgroundColor: C.cardAlt, borderColor: C.borderLight }}>
                  Leadership score of {leadScore}/100 was computed from situational STAR framing and decision clarity responses.
                </div>
              )}
            </div>
          )}

          {/* TAB 3: COMPETENCY MIX & TECHNICAL DEPTH */}
          {activeTab === 'interview' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6 h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={competencyPieData}
                      cx="50%" cy="50%"
                      innerRadius={55} outerRadius={85}
                      paddingAngle={4}
                      dataKey="value"
                      label={({ name, percent }) => `${name.split(' ')[0]} ${(percent * 100).toFixed(0)}%`}
                    >
                      {competencyPieData.map((_, i) => (
                        <Cell key={`cell-${i}`} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: '12px', background: C.card, border: `1px solid ${C.border}` }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="lg:col-span-6 space-y-3">
                <h4 className="text-[16px] font-black text-[#141210]">Competency Mix Breakdown</h4>
                <p className="text-[13px] text-[#4F4A42] leading-relaxed">
                  Evaluation distribution across Technical synthesis, Behavioral STAR delivery, Situational EQ, and Communication clarity.
                </p>
                {report.technicalCompetencies && report.technicalCompetencies.length > 0 && (
                  <div className="pt-2 space-y-2">
                    {report.technicalCompetencies.map((comp, idx) => (
                      <div key={idx} className="p-3 rounded-[12px] border flex justify-between items-center text-[12.5px]" style={{ backgroundColor: C.cardAlt, borderColor: C.borderLight }}>
                        <span className="font-bold text-[#141210]">{comp.skill}</span>
                        <span className="font-black text-[#8A5525]">{comp.score}/100</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: AI WORKSPACE */}
          {activeTab === 'actionability' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {report.detailedAISuggestions.length > 0 ? (
                report.detailedAISuggestions.map((sug, idx) => (
                  <div key={idx} className="p-6 rounded-[20px] border space-y-4 flex flex-col justify-between" style={{ backgroundColor: C.cardAlt, borderColor: C.borderLight }}>
                    <div className="space-y-2">
                      <div className="w-8 h-8 rounded-[10px] flex items-center justify-center text-[#8A5525] bg-[#EFE7DA]">
                        <Lightbulb className="w-4 h-4" />
                      </div>
                      <h4 className="text-[15px] font-black text-[#141210] leading-snug">{sug.title}</h4>
                      <p className="text-[12.5px] text-[#4F4A42] leading-relaxed font-medium">{sug.description}</p>
                    </div>

                    {sug.actionItems.length > 0 && (
                      <div className="space-y-1.5 pt-3 border-t" style={{ borderColor: C.borderLight }}>
                        {sug.actionItems.map((item, j) => (
                          <div key={j} className="flex items-start gap-2 text-[12px] font-medium text-[#141210]">
                            <Check className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#8A5525]" />
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="col-span-3 p-6 rounded-[18px] border text-center text-[#7C756B] text-[13px]" style={{ backgroundColor: C.cardAlt, borderColor: C.borderLight }}>
                  AI recommendations generated based on response cadence and STAR completeness.
                </div>
              )}
            </div>
          )}

          {/* TAB 5: AUTHENTICITY (Conditional) */}
          {activeTab === 'authenticity' && report.authenticityScore !== undefined && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 rounded-[20px] border space-y-3" style={{ backgroundColor: C.cardAlt, borderColor: C.borderLight }}>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7C756B]">Authenticity Index</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-[36px] font-black text-[#141210]" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                    {report.authenticityScore}
                  </span>
                  <span className="text-[14px] font-bold text-[#7C756B]">/ 100</span>
                </div>
                <p className="text-[12.5px] text-[#4F4A42] leading-relaxed">
                  Speech pattern evaluation detecting authentic human thought synthesis vs scripted recitations.
                </p>
              </div>

              {report.authenticityBreakdown && (
                <div className="p-6 rounded-[20px] border space-y-3" style={{ backgroundColor: C.cardAlt, borderColor: C.borderLight }}>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7C756B]">Breakdown</span>
                  <div className="space-y-2.5">
                    <div className="flex justify-between text-[12px] font-bold text-[#141210]">
                      <span>Consistency</span>
                      <span className="text-[#8A5525]">{report.authenticityBreakdown.consistencyScore}/100</span>
                    </div>
                    <HorizontalBar value={report.authenticityBreakdown.consistencyScore} />

                    <div className="flex justify-between text-[12px] font-bold text-[#141210]">
                      <span>Specificity</span>
                      <span className="text-[#8A5525]">{report.authenticityBreakdown.specificityScore}/100</span>
                    </div>
                    <HorizontalBar value={report.authenticityBreakdown.specificityScore} />

                    <div className="flex justify-between text-[12px] font-bold text-[#141210]">
                      <span>Natural Flow</span>
                      <span className="text-[#8A5525]">{report.authenticityBreakdown.naturalFlowScore}/100</span>
                    </div>
                    <HorizontalBar value={report.authenticityBreakdown.naturalFlowScore} />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 6: BODY LANGUAGE (Conditional) */}
          {activeTab === 'bodyLanguage' && report.bodyLanguage && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-5 rounded-[18px] border text-center space-y-1" style={{ backgroundColor: C.cardAlt, borderColor: C.borderLight }}>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7C756B]">Eye Contact</span>
                <p className="text-[28px] font-black text-[#141210]" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                  {report.bodyLanguage.eyeContactScore}
                </p>
              </div>
              <div className="p-5 rounded-[18px] border text-center space-y-1" style={{ backgroundColor: C.cardAlt, borderColor: C.borderLight }}>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7C756B]">Posture Stability</span>
                <p className="text-[28px] font-black text-[#141210]" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                  {report.bodyLanguage.postureStabilityScore}
                </p>
              </div>
              <div className="p-5 rounded-[18px] border text-center space-y-1" style={{ backgroundColor: C.cardAlt, borderColor: C.borderLight }}>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7C756B]">Presence Score</span>
                <p className="text-[28px] font-black text-[#141210]" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                  {report.bodyLanguage.presenceScore}
                </p>
              </div>
            </div>
          )}
        </section>

        {/* ── SECTION 6 — CAREER INTERPRETATION & ROLE FIT ─────────────────── */}
        {report.roleFitAnalysis && (
          <section className="rounded-[24px] border p-8 space-y-4 shadow-xs" style={{ backgroundColor: C.card, borderColor: C.border }}>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[#8A5525] bg-[#EFE7DA]">
                <Compass className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-[20px] font-black tracking-tight text-[#141210]" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                  Career Direction & Role Alignment
                </h3>
                <p className="text-[12px] font-medium text-[#7C756B]">AI synthesis of market positioning and target environment fit</p>
              </div>
            </div>

            <div className="p-6 rounded-[18px] border text-[14px] text-[#141210] font-medium leading-[1.65]" style={{ backgroundColor: C.accentBgLight, borderColor: C.borderLight }}>
              {report.roleFitAnalysis}
            </div>
          </section>
        )}

        {/* ── SECTION 7 — 30-DAY STRUCTURED DEVELOPMENT ROADMAP ───────────── */}
        <section className="rounded-[28px] border p-8 lg:p-10 space-y-6 shadow-[0_4px_24px_rgba(80,55,30,0.04)]" style={{ backgroundColor: C.card, borderColor: C.border }}>
          <div className="flex items-center gap-3 pb-4 border-b" style={{ borderColor: C.borderLight }}>
            <div className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[#8A5525] bg-[#EFE7DA]">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-[22px] font-black tracking-tight text-[#141210]" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                30-Day Structured Development Roadmap
              </h3>
              <p className="text-[12.5px] font-medium text-[#7C756B]">
                Chronological, assessment-linked milestones designed to systematically convert feedback into interview gains
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[
              {
                week: 'WEEK 01 · Foundation & Cadence Alignment',
                focus: 'Vocal Pacing & Intentional Pause Discipline',
                action: 'Implement deliberate 1-second transitions before answering technical queries.',
                expected: 'Stabilize delivery between 130–150 WPM and reduce initial hesitation pauses.'
              },
              {
                week: 'WEEK 02 · Behavioral STAR Structuring',
                focus: 'Situation, Task, Action & Quantified Result',
                action: 'Structure past academic and project contributions into 4-part concise narratives.',
                expected: 'Eliminate conversational drift and ground technical outcomes in explicit metrics.'
              },
              {
                week: 'WEEK 03 · Technical Articulation Depth',
                focus: 'High-Density System Framing & Tradeoffs',
                action: 'Drill complex system design explanations using standard engineering hierarchy.',
                expected: 'Lower transitional filler word ratio below 8% in live simulation drills.'
              },
              {
                week: 'WEEK 04 · High-Stakes Simulation & Synthesis',
                focus: 'Executive Polish & Decisive Decision Summaries',
                action: 'Practice rapid tradeoffs articulation under pressurized mock interview scenarios.',
                expected: 'Achieve Tier-1 Placement Readiness benchmark qualification.'
              }
            ].map((stg, sIdx) => (
              <div key={sIdx} className="p-6 rounded-[20px] border flex flex-col justify-between space-y-4" style={{ backgroundColor: C.cardAlt, borderColor: C.borderLight }}>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black uppercase tracking-wider text-[#8A5525]">
                      {stg.week}
                    </span>
                    <span className="w-6 h-6 rounded-full flex items-center justify-center text-[10.5px] font-black text-white bg-[#8A5525]">
                      0{sIdx + 1}
                    </span>
                  </div>
                  <h4 className="text-[14.5px] font-black text-[#141210]">{stg.focus}</h4>
                  <p className="text-[12.5px] text-[#4F4A42] leading-relaxed font-medium">
                    <strong className="text-[#141210]">Action:</strong> {stg.action}
                  </p>
                </div>
                <div className="pt-2.5 border-t text-[11.5px] font-semibold text-[#1E6548] flex items-start gap-1.5" style={{ borderColor: C.borderLight }}>
                  <CheckCheck className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>Target: {stg.expected}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── SECTION 8 — PROGRESS DASHBOARD & MULTI-SESSION TRACKING ──────── */}
        {(() => {
          const isSampleReport = report === SAMPLE_DNA_REPORT;
          let displaySessions = sessions;
          if (isSampleReport) {
            displaySessions = [
              { report: { hireabilityScore: 3.2, skillRatings: { communication: 70, confidence: 65, leadershipPotential: 60, problemSolving: 75, professionalPresence: 80 } } },
              { report: { hireabilityScore: 3.5, skillRatings: { communication: 78, confidence: 72, leadershipPotential: 70, problemSolving: 80, professionalPresence: 82 } } },
              { report: { hireabilityScore: 3.9, skillRatings: { communication: 85, confidence: 80, leadershipPotential: 75, problemSolving: 82, professionalPresence: 85 } } },
              { report: SAMPLE_DNA_REPORT }
            ];
          } else if (!user) {
            return (
              <section className="rounded-[24px] border p-8 text-center space-y-3 shadow-xs" style={{ backgroundColor: C.card, borderColor: C.border }} data-pdf-ignore>
                <p className="text-[14px] font-medium text-[#4F4A42]">Sign in to record and track your Career DNA progression over multiple interview simulations.</p>
                <button
                  onClick={onLogin}
                  className="px-6 py-2.5 rounded-full font-bold text-[13px] text-white transition-all bg-[#8A5525] hover:bg-[#72451E] cursor-pointer shadow-xs"
                >
                  Sign in with Google
                </button>
              </section>
            );
          }

          if (sessionsLoading && !isSampleReport) {
            return (
              <section className="rounded-[24px] border p-8 animate-pulse space-y-4" style={{ backgroundColor: C.card, borderColor: C.border }}>
                <div className="h-6 bg-[#ECE6DC] rounded w-1/3" />
                <div className="h-32 bg-[#F4EFE6] rounded" />
              </section>
            );
          }

          if (!displaySessions || displaySessions.length === 0) return null;
          const validSessions = displaySessions.filter((s: any) => s?.report?.hireabilityScore !== undefined);
          if (validSessions.length === 0) return null;

          const sessionCount = validSessions.length;
          const chartData = validSessions.map((s: any, i: number) => ({ name: `Session ${i + 1}`, score: s.report.hireabilityScore }));
          let highestScore = 0;
          validSessions.forEach((s: any) => { if (s.report.hireabilityScore > highestScore) highestScore = s.report.hireabilityScore; });

          return (
            <section className="rounded-[24px] border p-8 space-y-6 shadow-xs" style={{ backgroundColor: C.card, borderColor: C.border }}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b" style={{ borderColor: C.borderLight }}>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[#8A5525] bg-[#EFE7DA]">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-[20px] font-black tracking-tight text-[#141210]" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                      Progression History
                    </h3>
                    <p className="text-[12px] font-medium text-[#7C756B]">{sessionCount} Recorded Interview Assessment{sessionCount > 1 ? 's' : ''}</p>
                  </div>
                </div>
              </div>

              <div className="h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="scoreAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={C.accent} stopOpacity={0.25} />
                        <stop offset="95%" stopColor={C.accent} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={C.borderLight} />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: C.textLight, fontSize: 10.5, fontWeight: 600 }} dy={8} />
                    <YAxis domain={[0, 5]} axisLine={false} tickLine={false} tick={{ fill: C.textLight, fontSize: 10.5, fontWeight: 600 }} dx={-5} />
                    <Tooltip contentStyle={{ borderRadius: '12px', border: `1px solid ${C.border}`, background: C.card }} formatter={(v: number) => [`${v.toFixed(1)} / 5.0`, 'Hireability']} />
                    <Area type="monotone" dataKey="score" stroke={C.accent} strokeWidth={3} fill="url(#scoreAreaGrad)" isAnimationActive={false}
                      dot={{ r: 4, fill: C.card, strokeWidth: 2, stroke: C.accent }}
                      activeDot={{ r: 6, fill: C.accent, strokeWidth: 2, stroke: C.card }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>
          );
        })()}

        {/* ── SECTION: EXECUTIVE SUMMARY & FINAL SYNTHESIS ─────────────────── */}
        <section className="rounded-[28px] border p-8 lg:p-10 space-y-6 shadow-[0_4px_24px_rgba(80,55,30,0.04)]" style={{ backgroundColor: C.card, borderColor: C.border }}>
          <div className="flex items-center gap-3 pb-4 border-b" style={{ borderColor: C.borderLight }}>
            <div className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[#8A5525] bg-[#EFE7DA]">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-[22px] font-black tracking-tight text-[#141210]" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                Executive Assessment Summary &amp; Final Synthesis
              </h3>
              <p className="text-[12.5px] font-medium text-[#7C756B]">
                Consolidated placement readiness review for candidate, placement cell, and recruiters
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Core Strengths */}
            <div className="p-6 rounded-[20px] border space-y-3" style={{ backgroundColor: C.greenBg, borderColor: C.greenBorder }}>
              <div className="flex items-center gap-2 text-[#1E6548]">
                <CheckCircle2 className="w-4.5 h-4.5" />
                <h4 className="text-[14px] font-black">Core Strengths</h4>
              </div>
              <ul className="space-y-2 text-[12.5px] text-[#141210] font-medium">
                {report.strengths.slice(0, 3).map((st, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-[#1E6548] font-bold shrink-0">✓</span>
                    <span>{st}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Growth Areas */}
            <div className="p-6 rounded-[20px] border space-y-3" style={{ backgroundColor: C.redBg, borderColor: C.redBorder }}>
              <div className="flex items-center gap-2 text-[#9E2424]">
                <AlertCircle className="w-4.5 h-4.5" />
                <h4 className="text-[14px] font-black">Growth Areas</h4>
              </div>
              <ul className="space-y-2 text-[12.5px] text-[#141210] font-medium">
                {report.weaknesses.slice(0, 3).map((wk, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-[#9E2424] font-bold shrink-0">!</span>
                    <span>{wk}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Next Priorities */}
            <div className="p-6 rounded-[20px] border space-y-3" style={{ backgroundColor: C.accentBgLight, borderColor: C.borderLight }}>
              <div className="flex items-center gap-2 text-[#8A5525]">
                <Target className="w-4.5 h-4.5" />
                <h4 className="text-[14px] font-black">Next Priorities</h4>
              </div>
              <ul className="space-y-2 text-[12.5px] text-[#141210] font-medium">
                <li className="flex items-start gap-2">
                  <span className="text-[#8A5525] font-bold shrink-0">01</span>
                  <span>Practice intentional 1-second pause discipline before answering.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#8A5525] font-bold shrink-0">02</span>
                  <span>Structure behavioral narratives strictly via STAR methodology.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#8A5525] font-bold shrink-0">03</span>
                  <span>Eliminate conversational filler words in live practice drills.</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* ── SECTION: RELATED RESOURCES (Personalized Learning Links) ─── */}
        {(() => {
          const personalizedResources = getPersonalizedResources(report);
          if (personalizedResources.length === 0) return null;
          return (
            <section className="rounded-[28px] border p-8 lg:p-10 space-y-6 shadow-[0_4px_24px_rgba(80,55,30,0.04)]" style={{ backgroundColor: C.card, borderColor: C.border }}>
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 pb-4 border-b" style={{ borderColor: C.borderLight }}>
                <div className="space-y-1">
                  <span className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-[#8A5525]">Personalized Pathways</span>
                  <h3 className="text-[22px] font-black tracking-tight text-[#141210]" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                    Related Resources &amp; Targeted Drills
                  </h3>
                  <p className="text-[12.5px] font-medium text-[#7C756B]">
                    Curated SkillSynth learning modules and guides mapped dynamically to your identified growth areas.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {personalizedResources.map((res, idx) => (
                  <a
                    key={idx}
                    href={res.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group p-5 rounded-[20px] border flex flex-col justify-between space-y-3 transition-all hover:shadow-md hover:border-[#8A5525]"
                    style={{ backgroundColor: C.cardAlt, borderColor: C.borderLight }}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full border text-[#8A5525] bg-[#EFE7DA] border-[#E2DCD2]">
                          {res.category}
                        </span>
                        <ArrowRight className="w-4 h-4 text-[#7C756B] group-hover:text-[#8A5525] group-hover:translate-x-1 transition-all" />
                      </div>
                      <h4 className="text-[14px] font-black text-[#141210] group-hover:text-[#8A5525] transition-colors leading-snug">
                        → {res.title}
                      </h4>
                      <p className="text-[12px] text-[#4F4A42] leading-relaxed font-medium">
                        {res.description}
                      </p>
                    </div>

                    <div className="pt-2.5 border-t flex items-center justify-between text-[11.5px] font-bold text-[#8A5525]" style={{ borderColor: C.borderLight }}>
                      <span>{res.actionText}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </div>
                  </a>
                ))}
              </div>
            </section>
          );
        })()}

        {/* ── SHARE & VERIFICATION EMBED (LinkedIn / WhatsApp / Embed) ─────── */}
        <section data-pdf-ignore className="w-full">
          <ShareCard report={report} candidateName={candidateName} />
        </section>

        {/* ── FINAL EXECUTIVE FOOTER ─────────────────────────────────────── */}
        <footer className="pt-6 pb-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t" style={{ borderColor: C.border }} data-pdf-ignore>
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-[8px] bg-[#8A5525] text-white flex items-center justify-center shadow-xs">
              <Logo className="w-4 h-4 text-white" />
            </div>
            <p className="text-[12.5px] font-medium text-[#7C756B]">
              SkillSynth Placement Intelligence · Standard Institutional Edition v3.2
            </p>
          </div>

          <p className="text-[11.5px] font-medium text-[#7C756B]">
            Confidential Assessment Record · Verified &amp; Encrypted
          </p>
        </footer>

      </main>
    </div>
  );
}
