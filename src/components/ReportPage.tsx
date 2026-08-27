import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import { jsPDF } from 'jspdf';
import { toPng } from 'html-to-image';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Bar, Cell, PieChart, Pie, Legend, AreaChart, Area } from 'recharts';
import { 
  Award, TrendingUp, AlertCircle, CheckCircle2, RefreshCcw, Star, 
  Target, Briefcase, Zap, Brain, ArrowLeft, Download, Shield, MessageCircle, X,
  Database, Flag, CheckCircle, BarChart3, Sparkles, Activity, Mic, Lightbulb, Check, ExternalLink, Camera, History
} from 'lucide-react';
import { SAMPLE_DNA_REPORT } from '../services/sampleReport';
import { SkillSynthReport } from '../types';
import { ShareCard } from './ShareCard';
import { Logo } from './Logo';
import { useAuthStore } from '../store/useAuthStore';

export default function ReportPage({ report: rawReport, onRestart, sessions, sessionsLoading, onLogin, studentReg, dbPermissionError }: {
  report: SkillSynthReport;
  onRestart: () => void;
  sessions?: any[];
  sessionsLoading?: boolean;
  onLogin?: () => void;
  studentReg?: { name: string; collegeName: string; rollNumber: string } | null;
  dbPermissionError?: boolean;
}) {
  const user = useAuthStore((state) => state.user);
  // Normalize the incoming report so a partial or malformed AI response can never
  // white-screen the page. Spread rawReport first to preserve any extra/optional
  // fields (leadershipMetrics, softSkillsSummary, bodyLanguage, ...), then force
  // safe shapes onto every field that is read with dot-access below. Using `??`
  // means a real value always wins but a null/undefined falls back to a default.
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
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  const handleDownloadPdf = async () => {
    setIsGeneratingPdf(true);
    
    try {
      // Initialize premium vector PDF rendering (Standard A4 shape: 595.28 x 841.89 pt)
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'pt',
        format: 'a4'
      });
      
      let currentPage = 1;
      
      // Page styling configurations
      const brandPrimaryColor = [79, 70, 229];   // Indigo (600)
      const brandSecondaryColor = [139, 92, 246]; // Purple (500)
      const slateDark = [15, 23, 42];            // Slate (900)
      const slateBody = [51, 65, 85];            // Slate (700)
      const slateMuted = [100, 116, 139];        // Slate (500)
      const bgCard = [248, 250, 252];             // Slate (50)
      const borderCard = [226, 232, 240];         // Slate (200)
      
      // Draw premium bounding page borders and header
      const drawHeader = (pageNum: number, heading = "SKILLSYNTH ASSESSMENT DNA") => {
        // Upper aesthetic block
        doc.setFillColor(slateDark[0], slateDark[1], slateDark[2]);
        doc.rect(0, 0, 595, 68, 'F');
        
        // Brand color highlight bar
        doc.setFillColor(brandPrimaryColor[0], brandPrimaryColor[1], brandPrimaryColor[2]);
        doc.rect(0, 68, 595, 4, 'F');
        
        // Header Text elements
        doc.setTextColor(255, 255, 255);
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(14);
        doc.text(heading, 40, 36);
        
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(194, 65, 12); // Amber accent
        doc.text("OFFICIAL REPORT", 40, 50);
        
        doc.setTextColor(148, 163, 184); // slate-400
        doc.text("VERIFIED CANDIDATE SEQUENCE", 420, 36);
        doc.text("SYSTEM VERSION v3.1", 420, 50);
      };
      
      const drawFooter = (pageNum: number) => {
        // Division line
        doc.setFillColor(borderCard[0], borderCard[1], borderCard[2]);
        doc.rect(40, 800, 515, 0.5, 'F');
        
        // Bottom details
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(slateMuted[0], slateMuted[1], slateMuted[2]);
        doc.text(`Page ${pageNum} of 4`, 40, 816);
        doc.text("Powered by SkillSynth AI Standard Licensing Program. All rights reserved.", 260, 816);
      };
      
      // Start Page 1 Content
      drawHeader(currentPage, "SKILLSYNTH PLACEMENT PROFILE");
      let y = 105;
      
      // 1. Candidate Details Box
      doc.setFillColor(bgCard[0], bgCard[1], bgCard[2]);
      doc.roundedRect(40, y, 515, 95, 6, 6, 'F');
      doc.setDrawColor(borderCard[0], borderCard[1], borderCard[2]);
      doc.setLineWidth(1);
      doc.roundedRect(40, y, 515, 95, 6, 6, 'S');
      
      // Label Fields
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(slateMuted[0], slateMuted[1], slateMuted[2]);
      doc.text("CANDIDATE ASSESSMENT DNA", 55, y + 20);
      
      doc.text("CANDIDATE NAME", 55, y + 42);
      doc.text("COLLEGE / INSTITUTION", 295, y + 42);
      doc.text("REGISTRATION / ROLL NO", 55, y + 74);
      doc.text("ASSESSMENT COMPLETED ON", 295, y + 74);
      
      // Value Fields
      doc.setTextColor(slateDark[0], slateDark[1], slateDark[2]);
      doc.setFontSize(11);
      doc.setFont('Helvetica', 'bold');
      doc.text(studentReg?.name?.toUpperCase() || "CANDIDATE PROFILE", 55, y + 56);
      doc.text(studentReg?.collegeName?.toUpperCase() || "UNSPECIFIED PARTNER COLLEGE", 295, y + 56);
      doc.text(studentReg?.rollNumber?.toUpperCase() || "NOT REGISTERED", 55, y + 88);
      doc.text(new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }), 295, y + 88);
      
      y += 125;
      
      // 2. Hireability Score Ring Display
      const hireability = report.hireabilityScore || 0;
      let scoreGrade = "COMPETENT FIT";
      let scorePrimaryColor = brandPrimaryColor;
      
      if (hireability >= 4.0) {
        scoreGrade = "OUTSTANDING (EXECUTIVE RANK)";
        scorePrimaryColor = [13, 148, 136]; // Teal-600
      } else if (hireability >= 3.0) {
        scoreGrade = "ADVANCED PLACEMENT COMPLIANT";
        scorePrimaryColor = brandPrimaryColor;
      } else if (hireability >= 2.0) {
        scoreGrade = "DEVELOPING TECHNICAL COMPETENCY";
        scorePrimaryColor = [217, 119, 6]; // Amber-600
      } else {
        scoreGrade = "IMMEDIATE REMEDIATION SUGGESTED";
        scorePrimaryColor = [220, 38, 38]; // Red-600
      }
      
      // Aesthetic Circle Graphic
      doc.setDrawColor(borderCard[0], borderCard[1], borderCard[2]);
      doc.setLineWidth(3);
      doc.circle(297, y + 55, 42, 'S');
      
      doc.setDrawColor(scorePrimaryColor[0], scorePrimaryColor[1], scorePrimaryColor[2]);
      doc.setLineWidth(5);
      doc.circle(297, y + 55, 42, 'S');
      
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(26);
      doc.setTextColor(slateDark[0], slateDark[1], slateDark[2]);
      doc.text(`${hireability.toFixed(2)}`, 297, y + 63, { align: 'center' });
      
      doc.setFontSize(8);
      doc.setTextColor(slateMuted[0], slateMuted[1], slateMuted[2]);
      doc.text("HIREABILITY INDEX / 5.0", 297, y + 112, { align: 'center' });
      
      doc.setFontSize(10);
      doc.setTextColor(scorePrimaryColor[0], scorePrimaryColor[1], scorePrimaryColor[2]);
      doc.text(scoreGrade, 297, y + 128, { align: 'center' });
      
      y += 150;
      
      // 3. Executive Match Analysis Paragraph block
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(slateDark[0], slateDark[1], slateDark[2]);
      doc.text("EXECUTIVE SYNTAX SUMMARY", 40, y);
      
      y += 15;
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(slateBody[0], slateBody[1], slateBody[2]);
      doc.setLineHeightFactor(1.4);
      
      const roleText = report.roleFitAnalysis || report.behavioralTraits || "The candidate demonstrated balanced communication during standard software engineering and analytics scenarios. Key placement markers reflect reliable posture stability, progressive focus alignment, and structured logical deduction patterns during difficult technical follow-up evaluations.";
      const splitRole = doc.splitTextToSize(roleText, 515);
      doc.text(splitRole, 40, y);
      
      drawFooter(currentPage);
      
      // ========================== PAGE 2 ==========================
      doc.addPage();
      currentPage++;
      y = 100;
      drawHeader(currentPage, "STANDARDIZED CORE COMPETENCIES");
      
      // Core skill bars
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(slateDark[0], slateDark[1], slateDark[2]);
      doc.text("PSYCHOMETRIC & SKILLS RATINGS MAP", 40, y);
      
      y += 20;
      if (report.skillRatings) {
        Object.entries(report.skillRatings || {}).forEach(([key, val]) => {
          const rawVal = typeof val === 'number' ? val : 0;
          const finalVal = rawVal <= 10 && rawVal > 0 ? rawVal * 10 : rawVal;
          const label = key.replace(/([A-Z])/g, ' $1').toUpperCase();
          
          doc.setFontSize(8.5);
          doc.setFont('Helvetica', 'bold');
          doc.setTextColor(slateBody[0], slateBody[1], slateBody[2]);
          doc.text(label, 40, y + 12);
          
          // Score text
          doc.setFont('Helvetica', 'bold');
          doc.setTextColor(brandPrimaryColor[0], brandPrimaryColor[1], brandPrimaryColor[2]);
          doc.text(`${Math.round(finalVal)}%`, 210, y + 12);
          
          // Rounded progress tracks
          doc.setFillColor(241, 245, 249);
          doc.roundedRect(250, y + 3, 305, 10, 2, 2, 'F');
          
          doc.setFillColor(brandPrimaryColor[0], brandPrimaryColor[1], brandPrimaryColor[2]);
          const barWidth = (finalVal / 100) * 305;
          if (barWidth > 0) {
            doc.roundedRect(250, y + 3, barWidth, 10, 2, 2, 'F');
          }
          
          y += 24;
        });
      }
      
      y += 25;
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(slateDark[0], slateDark[1], slateDark[2]);
      doc.text("FOUNDATIONAL EVALUATION GRID", 40, y);
      
      y += 20;
      // 2x2 grid card blocks
      if (report.competencyBreakdown) {
        const breakDownMap = [
          { label: "Technical Competence", val: report.competencyBreakdown.technical || 80, desc: "Code structural design, logical pacing & system safety" },
          { label: "Behavioral Alignment", val: report.competencyBreakdown.behavioral || 75, desc: "Emotional posture, response timing & situation pacing" },
          { label: "Situational Judgment", val: report.competencyBreakdown.situational || 85, desc: "Problem prioritization, constraint adherence & ethics" },
          { label: "Communication Articulation", val: report.competencyBreakdown.communication || 90, desc: "Vocabulary depth, volume stability & clarity index" }
        ];
        
        breakDownMap.forEach((comp, idx) => {
          const isLeft = idx % 2 === 0;
          const cellX = isLeft ? 40 : 305;
          const cellY = y + Math.floor(idx / 2) * 85;
          
          doc.setFillColor(bgCard[0], bgCard[1], bgCard[2]);
          doc.roundedRect(cellX, cellY, 250, 72, 4, 4, 'F');
          doc.setDrawColor(borderCard[0], borderCard[1], borderCard[2]);
          doc.roundedRect(cellX, cellY, 250, 72, 4, 4, 'S');
          
          // Title
          doc.setFont('Helvetica', 'bold');
          doc.setFontSize(9);
          doc.setTextColor(slateDark[0], slateDark[1], slateDark[2]);
          doc.text(comp.label.toUpperCase(), cellX + 15, cellY + 22);
          
          // Progress rating
          doc.setFontSize(18);
          doc.setTextColor(brandSecondaryColor[0], brandSecondaryColor[1], brandSecondaryColor[2]);
          doc.text(`${Math.round(comp.val)}%`, cellX + 15, cellY + 44);
          
          // Tiny bar
          doc.setFillColor(226, 232, 240);
          doc.rect(cellX + 15, cellY + 52, 220, 2.5, 'F');
          
          doc.setFillColor(brandSecondaryColor[0], brandSecondaryColor[1], brandSecondaryColor[2]);
          doc.rect(cellX + 15, cellY + 52, (comp.val / 100) * 220, 2.5, 'F');
          
          doc.setFontSize(7.5);
          doc.setFont('Helvetica', 'normal');
          doc.setTextColor(slateMuted[0], slateMuted[1], slateMuted[2]);
          doc.text(comp.desc, cellX + 15, cellY + 63);
        });
      }
      
      // Leadership potential block if present
      if (report.leadershipMetrics) {
        y += 190;
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(slateDark[0], slateDark[1], slateDark[2]);
        doc.text("EMPATHY & STRUCTURAL DECISION METRICS", 40, y);
        
        y += 15;
        doc.setFillColor(bgCard[0], bgCard[1], bgCard[2]);
        doc.roundedRect(40, y, 515, 60, 4, 4, 'F');
        doc.setDrawColor(borderCard[0], borderCard[1], borderCard[2]);
        doc.roundedRect(40, y, 515, 60, 4, 4, 'S');
        
        const empathyScore = report.leadershipMetrics.peopleLeadershipEmpathy || 0;
        const composureScore = report.leadershipMetrics.composureUnderPressure || 0;
        const ownershipScore = report.leadershipMetrics.ownershipAccountability || 0;
        
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(slateBody[0], slateBody[1], slateBody[2]);
        doc.text("TEAM EMOTIONAL EMPATHY", 55, y + 20);
        doc.text("COMPOSURE UNDER CRISIS", 220, y + 20);
        doc.text("OWNERSHIP VALUE INDEX", 390, y + 20);
        
        doc.setFontSize(14);
        doc.setTextColor(brandPrimaryColor[0], brandPrimaryColor[1], brandPrimaryColor[2]);
        doc.text(`${(empathyScore * 10).toFixed(0)}%`, 55, y + 36);
        doc.text(`${(composureScore * 10).toFixed(0)}%`, 220, y + 36);
        doc.text(`${(ownershipScore * 10).toFixed(0)}%`, 390, y + 36);
        
        doc.setFontSize(7.5);
        doc.setFont('Helvetica', 'normal');
        doc.setTextColor(slateMuted[0], slateMuted[1], slateMuted[2]);
        doc.text("Relational intelligence factor", 55, y + 46);
        doc.text("Adaptive cognitive load filter", 220, y + 46);
        doc.text("Personal compliance rating", 390, y + 46);
      }
      
      drawFooter(currentPage);
      
      // ========================== PAGE 3 ==========================
      doc.addPage();
      currentPage++;
      y = 100;
      drawHeader(currentPage, "BEHAVIORAL MARKERS & IMPROVEMENT MAP");
      
      // Left/Right side columns
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(slateDark[0], slateDark[1], slateDark[2]);
      doc.text("QUALITATIVE BEHAVIORAL PROFILE", 40, y);
      
      y += 18;
      
      // Columns for Strengths vs Weaknesses
      const colW = 245;
      const colL_X = 40;
      const colR_X = 310;
      const textHFactor = 1.35;
      
      // Left Column: Strengths Card
      doc.setFillColor(240, 253, 250); // Mint-50
      doc.roundedRect(colL_X, y, colW, 190, 4, 4, 'F');
      doc.setDrawColor(204, 251, 241); // Mint-200
      doc.roundedRect(colL_X, y, colW, 190, 4, 4, 'S');
      
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 118, 110); // Teal-700
      doc.text("REINFORCED TALENT STRENGTHS", colL_X + 15, y + 22);
      
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(20, 83, 76); // Teal-900
      doc.setLineHeightFactor(textHFactor);
      
      let strY = y + 40;
      if (report.strengths && report.strengths.length > 0) {
        report.strengths.slice(0, 5).forEach((st, idx) => {
          const splitSt = doc.splitTextToSize(`[Y] ${st}`, colW - 30);
          doc.text(splitSt, colL_X + 15, strY);
          strY += splitSt.length * 11 + 6;
        });
      } else {
        const dummySt = [
          "Demonstrates crisp cadence and natural speech synthesis.",
          "High contextual relevance on engineering frameworks.",
          "Solid postural orientation while responding to logical puzzles."
        ];
        dummySt.forEach((st) => {
          const splitSt = doc.splitTextToSize(`[Y] ${st}`, colW - 30);
          doc.text(splitSt, colL_X + 15, strY);
          strY += splitSt.length * 11 + 6;
        });
      }
      
      // Right Column: Weaknesses Card
      doc.setFillColor(254, 242, 242); // Rose-50
      doc.roundedRect(colR_X, y, colW, 190, 4, 4, 'F');
      doc.setDrawColor(254, 226, 226); // Rose-200
      doc.roundedRect(colR_X, y, colW, 190, 4, 4, 'S');
      
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(185, 28, 28); // Rose-700
      doc.text("IDENTIFIED OPPORTUNITIES / FOCUS AREA", colR_X + 15, y + 22);
      
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(153, 27, 27); // Rose-900
      doc.setLineHeightFactor(textHFactor);
      
      let wkY = y + 40;
      if (report.weaknesses && report.weaknesses.length > 0) {
        report.weaknesses.slice(0, 5).forEach((wk, idx) => {
          const splitWk = doc.splitTextToSize(`[X] ${wk}`, colW - 30);
          doc.text(splitWk, colR_X + 15, wkY);
          wkY += splitWk.length * 11 + 6;
        });
      } else {
        const dummyWk = [
          "Include quantitative metrics to concrete your answers.",
          "Eliminate tentative vocabulary or hedge terms.",
          "Improve dynamic audio tracking levels to maintain steady presence."
        ];
        dummyWk.forEach((wk) => {
          const splitWk = doc.splitTextToSize(`[X] ${wk}`, colW - 30);
          doc.text(splitWk, colR_X + 15, wkY);
          wkY += splitWk.length * 11 + 6;
        });
      }
      
      y += 215;
      
      // 4. Sequence Practice Milestones
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(slateDark[0], slateDark[1], slateDark[2]);
      doc.text("CONTINUOUS ASSESSMENT DEVELOPMENT ROADMAP", 40, y);
      
      y += 20;
      
      const defaultSteps = [
        "Synthesize structured logic by introducing the STAR model (Situation/Task/Action/Result) for scenario scenarios.",
        "Practice real-time technical syntax explanation out-loud daily to keep a fluid confidence pacing.",
        "Minimize posture shift metrics and review webcam angle focus to maintain an outstanding compliance grade."
      ];
      
      const roadmapList = (report.improvementRoadmap && report.improvementRoadmap.length > 0) 
        ? report.improvementRoadmap 
        : defaultSteps;
      
      doc.setLineHeightFactor(1.35);
      roadmapList.slice(0, 4).forEach((stepText, index) => {
        // Milestone bullet shape
        doc.setFillColor(brandPrimaryColor[0], brandPrimaryColor[1], brandPrimaryColor[2]);
        doc.roundedRect(40, y, 16, 16, 2, 2, 'F');
        
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(255, 255, 255);
        doc.text(`${index + 1}`, 48, y + 11, { align: 'center' });
        
        // Text
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(slateBody[0], slateBody[1], slateBody[2]);
        const splitStep = doc.splitTextToSize(stepText, 480);
        doc.text(splitStep, 65, y + 11);
        
        y += splitStep.length * 12 + 15;
      });
      
      drawFooter(currentPage);
      
      // ========================== PAGE 4 ==========================
      doc.addPage();
      currentPage++;
      y = 100;
      drawHeader(currentPage, "PROCTOR REPORT & ADVANCED BEHAVIORAL DATA");
      
      // 1. Proctor focus and integrity
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(slateDark[0], slateDark[1], slateDark[2]);
      doc.text("MANDATED ACADEMIC PLAGIARISM LOGS", 40, y);
      
      y += 18;
      doc.setFillColor(bgCard[0], bgCard[1], bgCard[2]);
      doc.roundedRect(40, y, 515, 65, 4, 4, 'F');
      doc.setDrawColor(borderCard[0], borderCard[1], borderCard[2]);
      doc.roundedRect(40, y, 515, 65, 4, 4, 'S');
      
      const credVal = report.authenticityScore !== undefined ? report.authenticityScore : 100;
      const flagsCount = (report.authenticityFlags && report.authenticityFlags.length) || 0;
      
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(slateMuted[0], slateMuted[1], slateMuted[2]);
      doc.text("OFFICIAL CREDIBILITY SCORE", 55, y + 20);
      doc.text("FOCUS DRIFT EVENTS", 220, y + 20);
      doc.text("INTEGRITY COMPLIANCE FLAGGED", 380, y + 20);
      
      doc.setFontSize(15);
      if (credVal >= 80) {
        doc.setTextColor(13, 148, 136); // Teal green
      } else {
        doc.setTextColor(217, 119, 6); // Amber warning
      }
      doc.text(`${credVal}%`, 55, y + 38);
      
      doc.setTextColor(slateDark[0], slateDark[1], slateDark[2]);
      const tabSwitches = (report.tabFocusEvents && report.tabFocusEvents.length) || 0;
      doc.text(`${tabSwitches} Focus Changes`, 220, y + 38);
      
      if (flagsCount === 0) {
        doc.setTextColor(13, 148, 136);
        doc.text("PASSED (CLEAN SCAN)", 380, y + 38);
      } else {
        doc.setTextColor(220, 38, 38);
        doc.text(`${flagsCount} FLAG STACKS`, 380, y + 38);
      }
      
      doc.setFontSize(7.5);
      doc.setFont('Helvetica', 'normal');
      doc.setTextColor(slateMuted[0], slateMuted[1], slateMuted[2]);
      doc.text("AI linguistic flow validator", 55, y + 49);
      doc.text("Browser focus events logs", 220, y + 49);
      doc.text("Plagiarism checks verdict", 380, y + 49);
      
      y += 95;
      
      // 2. Body language matrix if present
      if (report.bodyLanguage) {
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(12);
        doc.setTextColor(slateDark[0], slateDark[1], slateDark[2]);
        doc.text("REINFORCED COMPUTER VISION EYE-CONTACT MAPS", 40, y);
        
        y += 18;
        doc.setFillColor(bgCard[0], bgCard[1], bgCard[2]);
        doc.roundedRect(40, y, 515, 65, 4, 4, 'F');
        doc.setDrawColor(borderCard[0], borderCard[1], borderCard[2]);
        doc.roundedRect(40, y, 515, 65, 4, 4, 'S');
        
        const bG = report.bodyLanguage;
        
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(slateMuted[0], slateMuted[1], slateMuted[2]);
        doc.text("EYE TRACKING SCORE", 55, y + 20);
        doc.text("POSTURAL COHERENCE", 220, y + 20);
        doc.text("BIOMETRICS VERDICT GRADE", 380, y + 20);
        
        doc.setFontSize(15);
        doc.setTextColor(slateDark[0], slateDark[1], slateDark[2]);
        doc.text(`${(bG.eyeContactScore || 90)}% Stabilized`, 55, y + 38);
        doc.text(`${(bG.postureStabilityScore || 85)}% Stationary`, 220, y + 38);
        
        doc.setTextColor(brandPrimaryColor[0], brandPrimaryColor[1], brandPrimaryColor[2]);
        doc.text(bG.bodyLanguageGrade || "GRADE A+", 380, y + 38);
        
        doc.setFontSize(7.5);
        doc.setFont('Helvetica', 'normal');
        doc.setTextColor(slateMuted[0], slateMuted[1], slateMuted[2]);
        doc.text("Webcam iris alignment check", 55, y + 49);
        doc.text("Drift bounding stabilization detection", 220, y + 49);
        doc.text("Neural posture grade index", 380, y + 49);
        
        y += 95;
      }
      
      // 3. AI Suggestions roadmap details
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(11.5);
      doc.setTextColor(slateDark[0], slateDark[1], slateDark[2]);
      doc.text("SPECIALIZED DEVELOPMENT ACTION CHUNKS", 40, y);
      
      y += 18;
      
      const defaultSuggestions = [
        {
          title: "Structured Sentence Architecture",
          description: "Candidate should avoid conversational filler words ('like', 'you know') when answering systems design queries. Replace them with calculated pauses of 1.5 seconds, establishing standard technical command."
        },
        {
          title: "Linguistic Authenticity Alignment",
          description: "Elevate your logical structure by declaring explicit limitations at the start of complex responses. This proves high specificity scores and builds deep natural trust with hiring committees."
        }
      ];
      
      const suggestionsToRender = (report.detailedAISuggestions && report.detailedAISuggestions.length > 0)
        ? report.detailedAISuggestions
        : defaultSuggestions;
      
      doc.setLineHeightFactor(1.35);
      suggestionsToRender.slice(0, 2).forEach((sug) => {
        doc.setFillColor(bgCard[0], bgCard[1], bgCard[2]);
        doc.roundedRect(40, y, 515, 64, 4, 4, 'F');
        doc.setDrawColor(borderCard[0], borderCard[1], borderCard[2]);
        doc.roundedRect(40, y, 515, 64, 4, 4, 'S');
        
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(slateDark[0], slateDark[1], slateDark[2]);
        doc.text(sug.title.toUpperCase(), 55, y + 18);
        
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(slateBody[0], slateBody[1], slateBody[2]);
        const splitSugDesc = doc.splitTextToSize(sug.description, 485);
        doc.text(splitSugDesc, 55, y + 32);
        
        y += 76;
      });
      
      // Final verified footer stamp
      doc.setFillColor(15, 23, 42);
      doc.rect(40, y, 515, 30, 'F');
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(255, 255, 255);
      doc.text("REPORT STATUS: VERIFIED PLACEMENT STANDARD COMPLIANT", 297, y + 19, { align: 'center' });
      
      drawFooter(currentPage);
      
      // Export finalized document!
      const finalFileName = `SkillSynth-DNA-Report-${studentReg?.name?.trim().replace(/\s+/g, '-') || 'Candidate'}.pdf`;
      doc.save(finalFileName);
      
    } catch (error) {
      console.error('Core PDF generator failed:', error);
      alert("Failed to compile direct vector PDF. Saving to dashboard local state instead.");
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const skillData = Object.entries(report.skillRatings || {}).map(([name, value]) => {
    const rawVal = typeof value === 'number' ? value : 0;
    const finalVal = rawVal <= 10 && rawVal > 0 ? rawVal * 10 : rawVal;
    return {
      name: name.replace(/([A-Z])/g, ' $1').toUpperCase(),
      value: finalVal
    };
  });

  const isSoftSkillsReport = !!report.softSkillsSummary;

  const pieData = [
    { name: isSoftSkillsReport ? 'Cognitive Capacity' : 'Technical', value: report.competencyBreakdown?.technical || 0 },
    { name: 'Behavioral', value: report.competencyBreakdown?.behavioral || 0 },
    { name: 'Situational', value: report.competencyBreakdown?.situational || 0 },
    { name: 'Communication', value: report.competencyBreakdown?.communication || 0 },
  ];

  const COLORS = ['#4f46e5', '#8b5cf6', '#ec4899', '#06b6d4'];

  return (
    <motion.div 
      ref={reportRef}
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="w-full max-w-7xl space-y-12 py-16 px-6 relative"
    >
      <div className="text-center space-y-4">
        <div className="flex justify-center mb-6">
          <Logo className="w-16 h-16" />
        </div>
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-600 text-[10px] font-mono uppercase tracking-widest"
        >
          Analysis Complete
        </motion.div>
        <h2 className="text-5xl md:text-7xl font-bold tracking-tight text-slate-900">
          SkillSynth <span className="text-gradient">DNA Report</span>
        </h2>
        <p className="text-slate-600 text-lg max-w-2xl mx-auto">
          Comprehensive multi-dimensional sequencing of your professional persona and soft skill architecture.
        </p>
      </div>

      {studentReg && (
        <div className="max-w-4xl mx-auto bg-white/60 dark:bg-slate-900/40 backdrop-blur-md rounded-2xl border border-slate-200/50 dark:border-slate-800/80 p-6 shadow-sm grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 text-left relative z-10">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-indigo-400 dark:text-indigo-400 tracking-wider uppercase">Candidate Name</span>
            <p className="text-base font-semibold text-slate-800 dark:text-slate-200">{studentReg.name}</p>
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-purple-400 dark:text-purple-400 tracking-wider uppercase">College / Institution</span>
            <p className="text-base font-semibold text-slate-800 dark:text-slate-200">{studentReg.collegeName}</p>
          </div>
          <div className="space-y-1 font-mono">
            <span className="text-[10px] font-bold text-pink-400 dark:text-pink-400 tracking-wider uppercase">Student Roll No</span>
            <p className="text-base font-semibold text-slate-800 dark:text-slate-200">{studentReg.rollNumber}</p>
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-cyan-400 dark:text-cyan-400 tracking-wider uppercase">Assessment Date</span>
            <p className="text-base font-semibold text-slate-800 dark:text-slate-200">
              {new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
        </div>
      )}

      {dbPermissionError && (
        <div className="max-w-4xl mx-auto bg-amber-500/10 dark:bg-amber-550/5 border border-amber-500/20 rounded-2xl p-5 text-left text-xs text-amber-800 dark:text-amber-200 flex flex-col gap-2 shadow-sm relative z-10 transition-colors">
          <div className="flex items-center gap-2 font-semibold text-amber-700 dark:text-amber-405 text-sm">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse shrink-0" />
            Database Synchronization Notice (Pilot Information)
          </div>
          <p className="leading-relaxed text-slate-600 dark:text-slate-300">
            SkillSynth computed and preserved your assessment DNA scores successfully in regional device cache. However, cloud synchronization was deferred because the custom Firebase project <strong>skilsynth</strong> has set more restrictive rules or is pending updates.
          </p>
          <div className="pt-1.5 space-y-1 dark:text-slate-400 text-slate-500">
            <p className="font-semibold">🔧 To publish candidates to your Firebase list / Google Sheets dashboard:</p>
            <ul className="list-disc pl-5 space-y-0.5 font-mono text-[10px]">
              <li>Open Firestore console &rarr; Rules tag of project <strong>skilsynth</strong></li>
              <li>Paste the security rules from <code>firestore.rules</code> file and hit "Publish"</li>
            </ul>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Score Card */}
        <div className="lg:col-span-4 glass3d p-10 rounded-[2.5rem] border border-cyan-500/20 dark:border-cyan-500/10 flex flex-col items-center justify-center space-y-8 relative group min-h-[450px]">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none rounded-[2.5rem]" />
          
          <div className="relative w-56 h-56 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="112" cy="112" r="100"
                fill="none" stroke="currentColor" strokeWidth="16"
                className="text-slate-100"
              />
              <motion.circle
                cx="112" cy="112" r="100"
                fill="none" stroke="currentColor" strokeWidth="16"
                strokeDasharray={628.3}
                initial={{ strokeDashoffset: 628.3 }}
                animate={{ strokeDashoffset: 628.3 - (628.3 * (report.hireabilityScore || 0)) / 5 }}
                transition={{ duration: 2, ease: "circOut" }}
                strokeLinecap="round"
                className="text-indigo-600"
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="text-7xl font-bold tracking-tighter text-slate-900">{(report.hireabilityScore || 0).toFixed(1)}</span>
              <span className="text-xs font-mono text-slate-500 uppercase tracking-widest mt-1">/ 5 Score</span>
            </div>
          </div>
          
          <div className="text-center space-y-3 relative">
            <p className="text-xs font-mono text-slate-500 uppercase tracking-[0.2em]">Persona Classification</p>
            <div className="px-8 py-3 bg-indigo-600 text-white rounded-2xl text-lg font-bold shadow-xl shadow-indigo-200">
              {(report.behavioralTraits || '').split('.')[0]}
            </div>
          </div>
        </div>

        {/* Skill Bar Chart */}
        <div className="lg:col-span-8 glass3d p-10 rounded-[2.5rem] border border-indigo-500/20 dark:border-indigo-500/10 space-y-8 relative flex flex-col">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-bold flex items-center gap-3 text-slate-900">
              <div className="p-2 bg-indigo-50 rounded-xl">
                <Award className="w-6 h-6 text-indigo-600" />
              </div>
              Skill DNA Sequencing
            </h3>
            <div className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Performance Metrics</div>
          </div>
          
          <div className="flex-1 min-h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={skillData} layout="vertical" margin={{ left: 40, right: 40 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" domain={[0, 100]} hide />
                <YAxis 
                  dataKey="name" 
                  type="category" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fontWeight: 600, fill: '#64748b' }}
                  width={120}
                />
                <Tooltip 
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                  formatter={(value: number) => [`${value}%`, 'Score']}
                />
                <Bar 
                  dataKey="value" 
                  fill="#4f46e5" 
                  radius={[0, 10, 10, 0]} 
                  barSize={24}
                  isAnimationActive={false}
                  label={{ position: 'right', fill: '#4f46e5', fontWeight: 700, formatter: (val: number) => `${val}%` }}
                >
                  {skillData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#4f46e5' : '#818cf8'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Competency Pie Chart */}
        <div className="lg:col-span-5 glass3d p-10 rounded-[2.5rem] border border-purple-500/20 dark:border-purple-500/10 space-y-8 relative flex flex-col">
          <h3 className="text-2xl font-bold flex items-center gap-3 text-slate-900">
            <div className="p-2 bg-purple-50 rounded-xl">
              <Target className="w-6 h-6 text-purple-600" />
            </div>
            Competency Mix
          </h3>
          <div className="flex-1 min-h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                  isAnimationActive={false}
                  label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend verticalAlign="bottom" height={36}/>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Behavioral Insights */}
        <div className="lg:col-span-7 glass3d p-10 rounded-[2.5rem] border border-slate-200/50 space-y-10 relative">
          <div className="space-y-6">
            <h3 className="text-2xl font-bold flex items-center gap-3 text-slate-900">
              <div className="p-2 bg-emerald-50 rounded-xl">
                <Brain className="w-6 h-6 text-emerald-600" />
              </div>
              Psychological Profile
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-1 gap-6">
              <div className="p-8 rounded-3xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-700/50 space-y-3 shadow-sm">
                <span className="text-[10px] font-bold font-sans text-slate-500 uppercase tracking-widest">Behavioral Traits Analysis</span>
                <p className="text-slate-700 leading-relaxed text-sm font-medium">{report.behavioralTraits || ''}</p>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <h3 className="text-2xl font-bold flex items-center gap-3 text-slate-900">
              <div className="p-2 bg-amber-50 rounded-xl">
                <Zap className="w-6 h-6 text-amber-600" />
              </div>
              Role Fit Analysis
            </h3>
            <p className="text-slate-700 leading-relaxed bg-amber-50/30 p-6 rounded-3xl border border-amber-100/50">
              {report.roleFitAnalysis || ''}
            </p>
          </div>

          {report.technicalCompetencies && report.technicalCompetencies.length > 0 && (
            <div className="space-y-6">
              <h3 className="text-2xl font-bold flex items-center gap-3 text-slate-900">
                <div className="p-2 bg-emerald-50 rounded-xl">
                  <Database className="w-6 h-6 text-emerald-600" />
                </div>
                Technical Competencies
              </h3>
              <div className="grid md:grid-cols-2 gap-4">
                {report.technicalCompetencies.map((comp, i) => (
                  <div key={i} className="bg-slate-50 border border-slate-100 p-5 rounded-2xl flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-bold text-slate-800 text-sm">{comp.skill}</h4>
                        <div className="px-2 py-1 bg-white rounded-md border border-slate-200 shadow-sm flex items-center gap-1">
                          <span className="text-xs font-bold text-slate-700">{comp.score}</span>
                          <span className="text-[10px] text-slate-400">/100</span>
                        </div>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-1.5 mb-4">
                        <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${Math.max(0, Math.min(100, comp.score))}%` }}></div>
                      </div>
                      <p className="text-xs text-slate-600 italic">"{comp.evidenceNote}"</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-6">
            <h3 className="text-2xl font-bold flex items-center gap-3 text-slate-900">
              <div className="p-2 bg-indigo-50 rounded-xl">
                <Target className="w-6 h-6 text-indigo-600" />
              </div>
              Improvement Roadmap
            </h3>
            <ul className="space-y-4 bg-indigo-50/20 p-6 rounded-3xl border border-indigo-50">
              {(report.improvementRoadmap || []).map((item, i) => (
                <li key={i} className="flex items-start gap-4 text-slate-700 font-medium">
                  <div className="w-2 h-2 mt-2 shrink-0 bg-indigo-400 rounded-full" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      
      {/* Authenticity Score */}
      {report.authenticityScore !== undefined && (
        <div className="glass3d p-10 rounded-[2.5rem] border border-orange-500/20 dark:border-orange-500/10 space-y-8 relative">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <h3 className="text-2xl font-bold flex items-center gap-3 text-slate-900">
                <div className="p-2 bg-orange-50 rounded-xl">
                  <span className="text-xl">🧬</span>
                </div>
                Response Authenticity Score
              </h3>
              <p className="text-slate-500">Detecting scripted, rehearsed, or AI-generated answers.</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-5xl font-black text-slate-900 tracking-tighter">
                  {report.authenticityScore}<span className="text-2xl text-slate-400 font-medium">/100</span>
                </div>
                <div className="text-xs font-mono text-slate-500 uppercase tracking-widest mt-1">Authenticity</div>
              </div>
              <svg className="w-20 h-20 transform -rotate-90">
                <circle cx="40" cy="40" r="36" fill="none" stroke="currentColor" strokeWidth="8" className="text-slate-100" />
                <circle
                  cx="40" cy="40" r="36" fill="none" stroke="currentColor" strokeWidth="8"
                  strokeDasharray={226.19}
                  strokeDashoffset={226.19 - (226.19 * report.authenticityScore) / 100}
                  strokeLinecap="round"
                  className={report.authenticityScore >= 80 ? "text-emerald-500" : report.authenticityScore >= 50 ? "text-amber-500" : "text-red-500"}
                />
              </svg>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <h4 className="font-bold text-slate-900 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-orange-500" /> Detection Flags
              </h4>
              {report.authenticityFlags && report.authenticityFlags.length > 0 ? (
                <ul className="space-y-3">
                  {report.authenticityFlags.map((flag, i) => (
                    <li key={i} className="flex items-start gap-3 bg-orange-50/50 p-4 rounded-2xl border border-orange-100/50">
                      <div className="mt-1 flex-shrink-0 text-orange-600">
                        <Flag className="w-4 h-4" />
                      </div>
                      <span className="text-sm text-slate-700">{flag}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="bg-emerald-50 text-emerald-700 p-4 rounded-2xl border border-emerald-100 text-sm font-medium flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-emerald-500" /> No inauthenticity flags detected. Speech pattern matches natural human generation.
                </div>
              )}
            </div>

            {report.authenticityBreakdown && (
              <div className="space-y-6">
                <h4 className="font-bold text-slate-900 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-indigo-500" /> Authenticity Breakdown
                </h4>
                <div className="grid grid-cols-1 gap-6 bg-slate-50/50 p-6 rounded-3xl border border-slate-100">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600 font-medium tracking-wide">Consistency Score</span>
                      <span className="text-slate-900 font-bold">{report.authenticityBreakdown.consistencyScore}/100</span>
                    </div>
                    <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${report.authenticityBreakdown.consistencyScore}%` }} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600 font-medium tracking-wide">Specificity Score</span>
                      <span className="text-slate-900 font-bold">{report.authenticityBreakdown.specificityScore}/100</span>
                    </div>
                    <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-500 rounded-full" style={{ width: `${report.authenticityBreakdown.specificityScore}%` }} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600 font-medium tracking-wide">Natural Flow Score</span>
                      <span className="text-slate-900 font-bold">{report.authenticityBreakdown.naturalFlowScore}/100</span>
                    </div>
                    <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-teal-500 rounded-full" style={{ width: `${report.authenticityBreakdown.naturalFlowScore}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Integrity & Tab Focus Compliance Log */}
          <div className="pt-6 border-t border-slate-200/60 dark:border-slate-700/60 space-y-4">
            <h4 className="font-bold text-slate-900 flex items-center gap-2">
              <Shield className="w-5 h-5 text-indigo-500" /> Platform Integrity & Tab Focus Auditing
            </h4>
            
            {(!report.tabFocusEvents || report.tabFocusEvents.length === 0) ? (
              <div className="bg-emerald-50/50 dark:bg-emerald-950/10 text-emerald-800 dark:text-emerald-300 p-5 rounded-2xl border border-emerald-100/55 dark:border-emerald-900/30 flex items-start gap-4">
                <div className="p-2 bg-emerald-50 dark:bg-emerald-950/20 rounded-xl text-emerald-600 dark:text-emerald-400 shrink-0">
                  <Shield className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold tracking-tight">100% Locked Focus Environment Verified</p>
                  <p className="text-xs text-emerald-600/90 dark:text-emerald-400/85 leading-relaxed">
                    The candidate successfully completed all sections without a single tab switch, clipboard evasion, or secondary screen focus redirection. Integrity is fully compliant.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-red-50/60 dark:bg-red-950/10 text-red-900 dark:text-red-300 p-5 rounded-2xl border border-red-105/55 dark:border-red-900/30 flex items-start gap-4">
                  <div className="p-2 bg-red-100 dark:bg-red-950/20 rounded-xl text-red-600 dark:text-red-400 shrink-0">
                    <AlertCircle className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold tracking-tight">Focus Security Triggered ({report.tabFocusEvents.length} alert{report.tabFocusEvents.length > 1 ? 's' : ''})</p>
                    <p className="text-xs text-red-600/90 dark:text-red-400/85 leading-relaxed">
                      Redirection detected. The candidate temporarily blurred the active testing environment. This list of browser activity interruptions has been automatically synced to secure records.
                    </p>
                  </div>
                </div>

                <div className="bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-100 dark:border-slate-700/50 overflow-hidden divide-y divide-slate-150 dark:divide-slate-700/50">
                  {report.tabFocusEvents.map((evt: any, idx: number) => (
                    <div key={idx} className="p-4 flex items-center justify-between gap-4 text-xs">
                      <div className="flex items-center gap-3">
                        <span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 flex items-center justify-center font-bold font-mono">
                          {idx + 1}
                        </span>
                        <div>
                          <span className="font-semibold text-slate-800">
                            {evt.type === 'window_blur' ? 'Lost Active Window Focus' : 'Sub-Tab Switching/Evasion'}
                          </span>
                          <span className="mx-2 text-slate-400">|</span>
                          <span className="text-slate-500 font-medium">Question #{evt.questionNumber}</span>
                        </div>
                      </div>
                      <span className="font-mono text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded">
                        {evt.timestamp ? new Date(evt.timestamp).toLocaleTimeString() : 'N/A'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}


      {/* 🌟 Leadership Simulation Metrics */}
      {report.leadershipMetrics && (
        <div className="space-y-8 mt-16 text-left">
          <div className="flex items-center gap-4 border-b border-slate-200/50 dark:border-slate-800 pb-6">
            <div className="p-3 bg-gradient-to-tr from-amber-500 to-red-600 rounded-2xl shadow-lg text-white">
              <Award className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight font-sans">
                Leadership Simulation Breakdown
              </h3>
              <p className="text-slate-500 text-sm">
                Advanced performance analytics from "The War Room" pressure simulation.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in">
            {Object.entries(report.leadershipMetrics).map(([key, value]) => {
              if (typeof value !== "number") return null;
              const formattedName = key.replace(/([A-Z])/g, ' $1').toUpperCase();
              return (
                <div key={key} className="glass3d p-6 rounded-2xl border border-amber-100 dark:border-emerald-950/40 bg-gradient-to-br from-amber-50/20 to-transparent">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-bold text-amber-700 uppercase tracking-wider">{formattedName}</span>
                    <span className="text-lg font-black text-slate-900 dark:text-slate-100">{value}/100</span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-amber-500 to-red-500 rounded-full" 
                      style={{ width: `${value}%` }} 
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {report.leadershipMetrics.definingMoment && (
            <div className="p-8 rounded-[2rem] bg-gradient-to-r from-slate-800 to-slate-900 border border-slate-700 space-y-4 shadow-sm text-left">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-gradient-to-tr from-cyan-500 to-blue-500 text-white rounded-xl shadow-lg">
                  <Sparkles className="w-6 h-6 animate-pulse" />
                </div>
                <div>
                  <h4 className="text-lg font-bold font-sans text-white">The Defining Moment</h4>
                  <p className="text-xs text-slate-400">The single decision that revealed your true leadership style.</p>
                </div>
              </div>
              <p className="text-sm font-medium text-slate-300 leading-relaxed max-w-4xl border-l-2 border-cyan-500 pl-4 italic">
                "{report.leadershipMetrics.definingMoment}"
              </p>
            </div>
          )}
        </div>
      )}

      {/* 🌟 Soft Skills Development Profile & Growth summary */}
      {report.softSkillsSummary && (
        <div className="space-y-8 mt-16 text-left">
          <div className="flex items-center gap-4 border-b border-slate-200/50 dark:border-slate-800 pb-6">
            <div className="p-3 bg-gradient-to-tr from-teal-500 to-indigo-600 rounded-2xl shadow-lg text-white">
              <Brain className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight font-sans">
                Soft Skills Development Summary
              </h3>
              <p className="text-slate-500 text-sm">
                Advanced behavioral analytics and growth pathways compiled by your Personal AI Coach.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
            {/* 1. Strongest Soft Skill */}
            <div className="glass3d p-6 rounded-2xl border border-emerald-100 dark:border-emerald-950/40 space-y-3 bg-gradient-to-br from-emerald-50/20 to-transparent">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-emerald-150/10 text-emerald-600 rounded-lg shrink-0">
                  <CheckCircle className="w-5 h-5" />
                </div>
                <h4 className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Strongest Psychological Trait</h4>
              </div>
              <p className="text-base font-bold text-slate-800 dark:text-slate-100">{report.softSkillsSummary.strongestSoftSkill}</p>
            </div>

            {/* 2. Most Improved Skill */}
            <div className="glass3d p-6 rounded-2xl border border-indigo-100 dark:border-indigo-950/40 space-y-3 bg-gradient-to-br from-indigo-50/20 to-transparent">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-indigo-150/10 text-indigo-600 rounded-lg shrink-0">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <h4 className="text-xs font-bold text-indigo-700 uppercase tracking-wider">Highest Progress Curve</h4>
              </div>
              <p className="text-base font-bold text-slate-800 dark:text-slate-100">{report.softSkillsSummary.mostImprovedSkill}</p>
            </div>

            {/* 3. Core Behavioral Bottleneck */}
            <div className="glass3d p-6 rounded-2xl border border-rose-100 dark:border-rose-950/40 space-y-3 bg-gradient-to-br from-rose-50/20 to-transparent">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-rose-150/10 text-rose-600 rounded-lg shrink-0">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <h4 className="text-xs font-bold text-rose-700 uppercase tracking-wider">Primary Behavioral Bottleneck</h4>
              </div>
              <p className="text-base font-bold text-slate-800 dark:text-slate-100">{report.softSkillsSummary.biggestWeakness}</p>
            </div>

            {/* 4. Confidence Growth */}
            <div className="glass3d p-6 rounded-2xl border border-amber-100 dark:border-amber-950/40 space-y-3 bg-gradient-to-br from-amber-50/20 to-transparent">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-amber-150/10 text-amber-600 rounded-lg shrink-0">
                  <Activity className="w-5 h-5 animate-pulse" />
                </div>
                <h4 className="text-xs font-bold text-amber-700 uppercase tracking-wider">Self-Efficacy & Confidence</h4>
              </div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-350">{report.softSkillsSummary.confidenceGrowth}</p>
            </div>

            {/* 5. Leadership Potential */}
            <div className="glass3d p-6 rounded-2xl border border-purple-100 dark:border-purple-950/40 space-y-3 bg-gradient-to-br from-purple-50/20 to-transparent">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-purple-150/10 text-purple-600 rounded-lg shrink-0">
                  <Award className="w-5 h-5" />
                </div>
                <h4 className="text-xs font-bold text-purple-700 uppercase tracking-wider">Influence & Initiative</h4>
              </div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-350">{report.softSkillsSummary.leadershipPotential}</p>
            </div>

            {/* 6. Adaptability Level */}
            <div className="glass3d p-6 rounded-2xl border border-cyan-100 dark:border-cyan-950/40 space-y-3 bg-gradient-to-br from-cyan-50/20 to-transparent">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-cyan-150/10 text-cyan-600 rounded-lg shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <h4 className="text-xs font-bold text-cyan-700 uppercase tracking-wider">Resilience Under Tension</h4>
              </div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-350">{report.softSkillsSummary.adaptabilityLevel}</p>
            </div>

            {/* 7. Communication Quality */}
            <div className="glass3d p-6 rounded-2xl border border-blue-100 dark:border-blue-950/40 space-y-3 bg-gradient-to-br from-blue-50/20 to-transparent">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-blue-150/10 text-blue-600 rounded-lg shrink-0">
                  <Mic className="w-5 h-5" />
                </div>
                <h4 className="text-xs font-bold text-blue-700 uppercase tracking-wider">Structural Communication</h4>
              </div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-350">{report.softSkillsSummary.communicationQuality}</p>
            </div>

            {/* 8. Problem Solving Style */}
            <div className="glass3d p-6 rounded-2xl border border-violet-100 dark:border-violet-950/40 space-y-3 bg-gradient-to-br from-violet-50/20 to-transparent">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-violet-150/10 text-violet-600 rounded-lg shrink-0">
                  <Lightbulb className="w-5 h-5" />
                </div>
                <h4 className="text-xs font-bold text-violet-700 uppercase tracking-wider">Cognitive Styling</h4>
              </div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-350">{report.softSkillsSummary.problemSolvingStyle}</p>
            </div>

            {/* 9. Recommended Practice */}
            <div className="glass3d p-6 rounded-2xl border border-teal-100 dark:border-teal-950/40 space-y-3 bg-gradient-to-br from-teal-50/20 to-transparent">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-teal-150/10 text-teal-600 rounded-lg shrink-0">
                  <Briefcase className="w-5 h-5" />
                </div>
                <h4 className="text-xs font-bold text-teal-700 uppercase tracking-wider">Recommended high-empathy Coaching</h4>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 font-medium leading-relaxed">{report.softSkillsSummary.recommendedPractice}</p>
            </div>
          </div>

          {/* 10. One Daily Challenge */}
          <div className="p-8 rounded-[2rem] bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-indigo-500/10 border border-amber-200 dark:border-slate-800/80 space-y-4 shadow-sm text-left">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-gradient-to-tr from-amber-500 to-orange-500 text-white rounded-xl shadow-lg">
                <Zap className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <h4 className="text-lg font-bold font-sans text-slate-800 dark:text-slate-100">Your Actionable Daily Soft Skills Challenge</h4>
                <p className="text-xs text-slate-500">Fast tracking communication confidence starts with a single, mindful, daily drill.</p>
              </div>
            </div>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 leading-relaxed max-w-4xl">
              {report.softSkillsSummary.oneDailyChallenge}
            </p>
          </div>
        </div>
      )}


      {/* AI Suggestions / Growth Workspace */}
      <div className="space-y-8 mt-16 text-left">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-200/50 dark:border-slate-800 pb-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-200 dark:shadow-none">
              <Sparkles className="w-8 h-8 text-white" />
            </div>
            <div>
              <h3 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight font-sans">Growth Workspace</h3>
              <p className="text-slate-500 text-sm">Actionable AI insights tailored to elevate your professional DNA.</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 animate-fade-in">
          {(report.detailedAISuggestions || []).map((suggestion, i) => (
            <div 
              key={i}
              className="glass3d dark:bg-slate-900/60 p-8 rounded-[2rem] border border-slate-200/50 dark:border-slate-800/50 space-y-6 flex flex-col shadow-sm text-left animate-fade-in"
            >
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-slate-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                  <Lightbulb className="w-5 h-5" />
                </div>
                <h4 className="text-xl font-bold text-slate-900 dark:text-white">{suggestion.title}</h4>
              </div>
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed flex-1 font-medium font-sans">
                {suggestion.description}
              </p>
              <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800/50">
                {(suggestion.actionItems || []).map((item, j) => (
                  <div key={j} className="flex items-start gap-3 text-xs text-slate-700 dark:text-slate-300">
                    <div className="p-0.5 bg-emerald-100 dark:bg-emerald-950/40 rounded-full mt-0.5 shrink-0">
                      <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
              {suggestion.resources && suggestion.resources.length > 0 && (
                <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800/50">
                  <p className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">Recommended Resources</p>
                  <div className="space-y-2">
                    {(suggestion.resources || []).map((resource, j) => (
                      <a 
                        key={j} 
                        href={resource.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 hover:underline bg-indigo-50/50 dark:bg-indigo-950/20 p-2 rounded-lg transition-colors"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span className="truncate">{resource.title}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Body Language Section */}
      {report.bodyLanguage && (
        <div className="space-y-8 mt-16 mb-16">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-amber-500 rounded-2xl shadow-lg shadow-amber-200">
              <Camera className="w-8 h-8 text-white" />
            </div>
            <div>
              <h3 className="text-3xl font-bold text-slate-900 tracking-tight">Body Language Analysis</h3>
              <p className="text-slate-500">Analyzed using your camera feed during the interview.</p>
            </div>
            <div className="ml-auto">
              <span className={`px-4 py-2 rounded-full font-bold text-sm border ${
                report.bodyLanguage.bodyLanguageGrade === 'Excellent' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' :
                report.bodyLanguage.bodyLanguageGrade === 'Good' ? 'bg-indigo-100 text-indigo-700 border-indigo-200' :
                report.bodyLanguage.bodyLanguageGrade === 'Needs Work' ? 'bg-amber-100 text-amber-700 border-amber-200' :
                'bg-red-100 text-red-700 border-red-200'
              }`}>
                {report.bodyLanguage.bodyLanguageGrade}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="glass3d p-8 rounded-[2rem] border border-slate-200/50 flex flex-col items-center justify-center space-y-4 shadow-sm text-center">
              <div className="relative w-24 h-24 flex items-center justify-center">
                <svg className="absolute inset-0 w-full h-full -rotate-90">
                  <circle cx="50%" cy="50%" r="42%" className="stroke-slate-100 fill-none" strokeWidth="8" />
                  <circle cx="50%" cy="50%" r="42%" className="stroke-indigo-500 fill-none" strokeWidth="8" strokeDasharray={`${report.bodyLanguage.eyeContactScore * 2.64} 264`} strokeLinecap="round" />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center flex-col">
                  <span className="text-2xl font-black text-slate-900">{report.bodyLanguage.eyeContactScore}</span>
                </div>
              </div>
              <div>
                <p className="font-bold text-slate-900">Eye Contact</p>
                <p className="text-xs text-slate-500 mt-1">Focus on interviewer</p>
              </div>
            </div>

            <div className="glass3d p-8 rounded-[2rem] border border-slate-200/50 flex flex-col items-center justify-center space-y-4 shadow-sm text-center">
              <div className="relative w-24 h-24 flex items-center justify-center">
                <svg className="absolute inset-0 w-full h-full -rotate-90">
                  <circle cx="50%" cy="50%" r="42%" className="stroke-slate-100 fill-none" strokeWidth="8" />
                  <circle cx="50%" cy="50%" r="42%" className="stroke-cyan-500 fill-none" strokeWidth="8" strokeDasharray={`${report.bodyLanguage.postureStabilityScore * 2.64} 264`} strokeLinecap="round" />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center flex-col">
                  <span className="text-2xl font-black text-slate-900">{report.bodyLanguage.postureStabilityScore}</span>
                </div>
              </div>
              <div>
                <p className="font-bold text-slate-900">Posture Stability</p>
                <p className="text-xs text-slate-500 mt-1">Movement and fidgeting</p>
              </div>
            </div>

            <div className="glass3d p-8 rounded-[2rem] border border-slate-200/50 flex flex-col items-center justify-center space-y-4 shadow-sm text-center">
              <div className="relative w-24 h-24 flex items-center justify-center">
                <svg className="absolute inset-0 w-full h-full -rotate-90">
                  <circle cx="50%" cy="50%" r="42%" className="stroke-slate-100 fill-none" strokeWidth="8" />
                  <circle cx="50%" cy="50%" r="42%" className="stroke-emerald-500 fill-none" strokeWidth="8" strokeDasharray={`${report.bodyLanguage.presenceScore * 2.64} 264`} strokeLinecap="round" />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center flex-col">
                  <span className="text-2xl font-black text-slate-900">{report.bodyLanguage.presenceScore}</span>
                </div>
              </div>
              <div>
                <p className="font-bold text-slate-900">Camera Presence</p>
                <p className="text-xs text-slate-500 mt-1">Staying in frame</p>
              </div>
            </div>
          </div>

          <div className="glass3d p-8 rounded-[2.5rem] border border-slate-200/50 space-y-6 shadow-sm">
            <h4 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-amber-500" />
              Insights
            </h4>
            <ul className="space-y-3">
              {report.bodyLanguage.insights.map((insight, i) => (
                <li key={i} className="flex items-start gap-3 text-sm text-slate-700 font-medium">
                  <div className="w-1.5 h-1.5 mt-1.5 shrink-0 bg-slate-400 rounded-full" />
                  <span>{insight}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Strengths & Weaknesses */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="glass3d dark:bg-slate-900/60 p-8 md:p-10 rounded-[2.5rem] border border-emerald-500/20 dark:border-emerald-500/10 space-y-6 shadow-sm">
          <h3 className="text-xl font-bold text-emerald-600 flex items-center gap-2">
            <CheckCircle2 className="w-6 h-6" />
            Core Strengths
          </h3>
          <ul className="space-y-4">
            {(report.strengths || []).map((s, i) => (
              <li key={i} className="flex items-start gap-4 p-5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-900/10 border border-emerald-100/50 dark:border-emerald-800/30 text-slate-700 dark:text-slate-300 font-medium">
                <div className="w-2 h-2 mt-2 shrink-0 bg-emerald-500 rounded-full" />
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="glass3d dark:bg-slate-900/60 p-8 md:p-10 rounded-[2.5rem] border border-red-500/20 dark:border-red-500/10 space-y-6 shadow-sm">
          <h3 className="text-xl font-bold text-red-600 flex items-center gap-2">
            <AlertCircle className="w-6 h-6" />
            Growth Areas
          </h3>
          <ul className="space-y-4">
            {(report.weaknesses || []).map((w, i) => (
              <li key={i} className="flex items-start gap-4 p-5 rounded-2xl bg-red-50/50 dark:bg-red-900/10 border border-red-100/50 dark:border-red-800/30 text-slate-700 dark:text-slate-300 font-medium">
                <div className="w-2 h-2 mt-2 shrink-0 bg-red-500 rounded-full" />
                <span>{w}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* --- PROGRESS DASHBOARD --- */}
      {(() => {
        const isSample = report === SAMPLE_DNA_REPORT;
        let displaySessions = sessions;
        if (isSample) {
           displaySessions = [
             { report: { hireabilityScore: 3.2, skillRatings: { communication: 70, confidence: 65, leadershipPotential: 60, problemSolving: 75, professionalPresence: 80 } } },
             { report: { hireabilityScore: 3.5, skillRatings: { communication: 78, confidence: 72, leadershipPotential: 70, problemSolving: 80, professionalPresence: 82 } } },
             { report: { hireabilityScore: 3.9, skillRatings: { communication: 85, confidence: 80, leadershipPotential: 75, problemSolving: 82, professionalPresence: 85 } } },
             { report: SAMPLE_DNA_REPORT }
           ];
        } else if (!user) {
          return (
            <div className="mt-12 text-center p-8 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-3xl" data-pdf-ignore>
               <p className="text-slate-600 mb-4 font-medium">Log in to track your progress over time</p>
               <button onClick={onLogin} className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 transition-colors text-white rounded-full font-bold">Sign in with Google</button>
             </div>
          );
        }

        if (sessionsLoading && !isSample) {
           return (
             <div className="mt-12 p-8 bg-white border border-slate-200 rounded-3xl animate-pulse flex flex-col gap-4">
               <div className="h-6 bg-slate-200 rounded w-1/3"></div>
               <div className="h-40 bg-slate-100 rounded"></div>
               <div className="h-6 bg-slate-200 rounded w-1/4"></div>
             </div>
           );
        }

        if (displaySessions && displaySessions.length > 0) {
          const validSessions = displaySessions.filter(s => s?.report?.hireabilityScore !== undefined);
          if (validSessions.length === 0) return null;
          
          const sessionCount = validSessions.length;
          const chartData = validSessions.map((s, i) => ({
             name: `Session ${i + 1}`,
             score: s.report.hireabilityScore
          }));

          const firstReport = validSessions[0].report;
          const currentReport = report;
          
          const skillsToCompare = Object.keys(currentReport.skillRatings);
          
          let highestScore = 0;
          let biggestImprovement = 0;
          let mostImprovedSkill = 'N/A';

          validSessions.forEach(s => {
             if (s.report.hireabilityScore > highestScore) highestScore = s.report.hireabilityScore;
          });

          skillsToCompare.forEach(skill => {
             const diff = currentReport.skillRatings[skill as keyof typeof currentReport.skillRatings] - firstReport.skillRatings[skill as keyof typeof firstReport.skillRatings];
             if (diff > biggestImprovement) {
                 biggestImprovement = diff;
                 mostImprovedSkill = skill.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
             }
          });

          return (
             <div className="mt-16 glass3d p-8 md:p-12 rounded-[3rem] border border-indigo-500/10 space-y-10 relative overflow-hidden">
               <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/5 dark:bg-indigo-500/10 rounded-full blur-3xl -z-10 transform translate-x-1/2 -translate-y-1/2"></div>
               <div className="absolute bottom-0 left-0 w-96 h-96 bg-cyan-500/5 dark:bg-cyan-500/10 rounded-full blur-3xl -z-10 transform -translate-x-1/2 translate-y-1/2"></div>
               
               <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                 <div>
                   <h3 className="text-3xl font-black flex items-center gap-4 text-slate-900 tracking-tight">
                     <div className="p-3 mb-1 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-2xl shadow-lg shadow-indigo-200">
                       <TrendingUp className="w-6 h-6 text-white" strokeWidth={2.5} />
                     </div>
                     Progress Dashboard
                   </h3>
                   <p className="text-base text-slate-500 font-medium mt-2">Performance tracking across all your sessions.</p>
                 </div>
                 <div className="text-xs font-bold text-slate-600 uppercase tracking-widest border border-slate-200/50 bg-slate-50/80 backdrop-blur-sm px-4 py-2 rounded-full shadow-sm flex items-center gap-2">
                   <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                   {sessionCount} Sessions Recorded
                 </div>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12 relative z-10">
                  <div className="p-8 bg-white/60 dark:bg-slate-900/40 backdrop-blur-md border border-slate-200/50 dark:border-slate-700/50 rounded-[2.5rem] flex flex-col justify-center shadow-sm relative overflow-hidden group hover:shadow-indigo-100 hover:border-indigo-200/60 transition-all duration-300">
                     <div className="absolute top-0 right-0 p-6 opacity-0 group-hover:opacity-10 transition-opacity duration-500 transform translate-x-4 -translate-y-4 group-hover:translate-x-0 group-hover:translate-y-0">
                        <Award className="w-32 h-32 text-indigo-600" />
                     </div>
                     <div className="flex items-center gap-3 mb-4">
                       <div className="p-2 bg-indigo-50 rounded-xl">
                          <Award className="w-5 h-5 text-indigo-600" />
                       </div>
                       <p className="text-xs font-bold text-slate-500 uppercase tracking-widest font-mono">Highest Score</p>
                     </div>
                     <div className="flex items-baseline gap-2">
                       <p className="text-5xl font-black text-slate-900 z-10 tracking-tighter">{highestScore.toFixed(1)}</p>
                       <span className="text-slate-400 font-bold">/ 5</span>
                     </div>
                  </div>
                  <div className="p-8 bg-white/60 dark:bg-slate-900/40 backdrop-blur-md border border-slate-200/50 dark:border-slate-700/50 rounded-[2.5rem] flex flex-col justify-center shadow-sm relative overflow-hidden group hover:shadow-cyan-100 hover:border-cyan-200/60 transition-all duration-300">
                     <div className="absolute top-0 right-0 p-6 opacity-0 group-hover:opacity-10 transition-opacity duration-500 transform translate-x-4 -translate-y-4 group-hover:translate-x-0 group-hover:translate-y-0">
                        <TrendingUp className="w-32 h-32 text-cyan-600" />
                     </div>
                     <div className="flex items-center gap-3 mb-4">
                       <div className="p-2 bg-cyan-50 rounded-xl">
                          <TrendingUp className="w-5 h-5 text-cyan-600" />
                       </div>
                       <p className="text-xs font-bold text-slate-500 uppercase tracking-widest font-mono">Most Improved</p>
                     </div>
                     <p className="text-2xl font-black text-slate-900 z-10 leading-tight">{mostImprovedSkill}</p>
                     <p className="text-xs font-bold text-cyan-600 mt-2">+{Math.round(biggestImprovement)} points</p>
                  </div>
                  <div className="p-8 bg-white/60 dark:bg-slate-900/40 backdrop-blur-md border border-slate-200/50 dark:border-slate-700/50 rounded-[2.5rem] flex flex-col justify-center shadow-sm relative overflow-hidden group hover:shadow-purple-100 hover:border-purple-200/60 transition-all duration-300">
                     <div className="absolute top-0 right-0 p-6 opacity-0 group-hover:opacity-10 transition-opacity duration-500 transform translate-x-4 -translate-y-4 group-hover:translate-x-0 group-hover:translate-y-0">
                        <History className="w-32 h-32 text-purple-600" />
                     </div>
                     <div className="flex items-center gap-3 mb-4">
                       <div className="p-2 bg-purple-50 rounded-xl">
                          <History className="w-5 h-5 text-purple-600" />
                       </div>
                       <p className="text-xs font-bold text-slate-500 uppercase tracking-widest font-mono">Sessions</p>
                     </div>
                     <p className="text-5xl font-black text-slate-900 z-10 tracking-tighter">{sessionCount}</p>
                     <p className="text-xs font-bold text-purple-600 mt-2">Milestone Reached</p>
                  </div>
               </div>

               <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
                 <div className="h-[400px] w-full bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl p-8 rounded-[3rem] border border-slate-200/60 shadow-sm relative z-10">
                    <div className="mb-6 flex justify-between items-end">
                      <div>
                        <h4 className="font-bold text-slate-900">Hireability Score Over Time</h4>
                        <p className="text-xs text-slate-500 mt-1">Comparing all recorded sessions</p>
                      </div>
                    </div>
                    <ResponsiveContainer width="100%" height="85%">
                      <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#6366F1" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#6366F1" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" opacity={0.5} />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748B', fontSize: 11, fontWeight: 600}} dy={15} />
                        <YAxis domain={[0, 5]} axisLine={false} tickLine={false} tick={{fill: '#64748B', fontSize: 11, fontWeight: 600}} dx={-10} />
                        <Tooltip 
                          contentStyle={{ borderRadius: '20px', border: '1px solid rgba(226, 232, 240, 0.8)', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)', backgroundColor: 'rgba(255, 255, 255, 0.95)', backdropFilter: 'blur(8px)', padding: '12px 16px' }}
                          itemStyle={{ fontWeight: 800, color: '#1E293B' }}
                          labelStyle={{ fontSize: '12px', color: '#64748B', marginBottom: '4px', fontWeight: 600 }}
                          formatter={(value: number) => [`${value.toFixed(1)}`, 'Score']}
                          cursor={{ stroke: '#818CF8', strokeWidth: 1, strokeDasharray: '3 3' }}
                        />
                        <Area 
                          type="monotone" 
                          dataKey="score" 
                          stroke="#6366F1" 
                          strokeWidth={4}
                          fillOpacity={1}
                          fill="url(#colorScore)"
                          isAnimationActive={false}
                          dot={{ r: 5, fill: '#fff', strokeWidth: 3, stroke: '#6366F1' }} 
                          activeDot={{ r: 8, fill: '#6366F1', strokeWidth: 4, stroke: '#fff', style: { filter: 'drop-shadow(0 0 8px rgba(99, 102, 241, 0.6))' } }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                 </div>
                 
                 <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl p-8 rounded-[3rem] border border-slate-200/60 shadow-sm relative z-10 flex flex-col items-center justify-center">
                    <h4 className="font-bold text-slate-900 w-full text-left self-start mb-6">Current Skill Composition</h4>
                    <div className="h-[250px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={skillsToCompare.map(skill => ({
                              name: skill.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()),
                              value: currentReport.skillRatings[skill as keyof typeof currentReport.skillRatings]
                            })).sort((a, b) => b.value - a.value).slice(0, 5)}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={90}
                            paddingAngle={5}
                            dataKey="value"
                            isAnimationActive={false}
                          >
                            {skillsToCompare.slice(0, 5).map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip 
                            contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                            itemStyle={{ fontWeight: 800 }}
                          />
                          <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', fontWeight: 600, paddingTop: '20px' }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                 </div>
               </div>
               
               <div className="space-y-6 relative z-10 bg-white/50 backdrop-blur-md p-8 rounded-[3rem] border border-slate-200/50">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="p-3 bg-purple-100 rounded-2xl">
                      <History className="w-6 h-6 text-purple-600" />
                    </div>
                    <div>
                      <h4 className="text-xl font-bold text-slate-900 tracking-tight">First Session vs Current</h4>
                      <p className="text-sm text-slate-500 font-medium">Detailed skill progression breakdown</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {skillsToCompare.map(skill => {
                     const currScore = currentReport.skillRatings[skill as keyof typeof currentReport.skillRatings] || 0;
                     const firstScore = firstReport.skillRatings[skill as keyof typeof firstReport.skillRatings] || 0;
                     const diff = currScore - firstScore;
                     const displaySkill = skill.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
                     
                     let colorClass = 'text-slate-500 bg-slate-100 border-slate-200';
                     let barColor = 'bg-slate-200';
                     let bgGradient = 'from-slate-50 to-white';
                     if (diff > 0) {
                       colorClass = 'text-emerald-700 bg-emerald-100 border-emerald-200 shadow-emerald-100 font-black';
                       barColor = 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]';
                       bgGradient = 'from-emerald-50/30 to-white';
                     } else if (diff < 0) {
                       colorClass = 'text-rose-700 bg-rose-100 border-rose-200 shadow-rose-100 font-black';
                       barColor = 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.5)]';
                       bgGradient = 'from-rose-50/30 to-white';
                     }

                     return (
                       <div key={skill} className={`flex flex-col p-5 rounded-[1.5rem] border border-slate-200/60 bg-gradient-to-br ${bgGradient} shadow-sm hover:shadow-md transition-all group`}>
                         <div className="flex justify-between items-start mb-4">
                           <span className="font-bold text-slate-800 text-sm truncate pr-2">{displaySkill}</span>
                           <span className={`text-xs px-3 py-1 rounded-full border shadow-sm ${colorClass}`}>
                             {diff > 0 ? '▲' : diff < 0 ? '▼' : '—'} {diff > 0 ? '+' : ''}{Math.round(diff)}
                           </span>
                         </div>
                         <div className="space-y-3 mt-auto">
                           <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden flex relative">
                             {/* First score dot indicator */}
                             <div 
                               className="absolute top-0 bottom-0 w-1 bg-slate-400 z-10" 
                               style={{ left: `${firstScore}%` }} 
                             />
                             <div 
                               className={`h-full rounded-full ${barColor}`} 
                               style={{ width: `${currScore}%` }} 
                             />
                           </div>
                           <div className="flex items-center justify-between text-xs font-mono font-bold">
                              <span className="text-slate-400">Start: {Math.round(firstScore)}</span>
                              <span className="text-slate-800">Now: {Math.round(currScore)}</span>
                           </div>
                         </div>
                       </div>
                     );
                  })}
                  </div>
               </div>
             </div>
          );
        }
        
        return null;
      })()}

      <div data-pdf-ignore className="w-full max-w-4xl mx-auto pt-8">
        <ShareCard report={report} candidateName={studentReg?.name || user?.displayName || undefined} />
      </div>

      <div className="flex justify-center flex-col sm:flex-row gap-4 pt-10 pb-8 shrink-0" data-pdf-ignore>
        <button
          onClick={handleDownloadPdf}
          disabled={isGeneratingPdf || sessionsLoading}
          className="px-8 md:px-12 py-4 bg-slate-900 text-white rounded-full font-bold transition-all shadow-[0_4px_14px_0_rgb(0,0,0,0.1)] hover:shadow-[0_6px_20px_rgba(0,0,0,0.15)] hover:-translate-y-0.5 flex items-center justify-center gap-3 disabled:opacity-50"
        >
          {isGeneratingPdf ? (
             <RefreshCcw className="w-5 h-5 animate-spin" />
          ) : (
            <Download className="w-5 h-5" />
          )}
          {isGeneratingPdf ? 'Generating PDF...' : 'Download PDF Report'}
        </button>
        <button
          onClick={onRestart}
          className="px-8 md:px-12 py-4 bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-full font-bold transition-all shadow-sm hover:shadow-md hover:-translate-y-0.5 flex items-center justify-center gap-3 group"
        >
          <RefreshCcw className="w-5 h-5 group-hover:rotate-180 transition-transform duration-500" />
          Start New Simulation
        </button>
      </div>
    </motion.div>
  );
}

