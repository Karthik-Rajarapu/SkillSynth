import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { Trophy, Clock, CheckCircle, Activity, Brain, UserCheck, RefreshCcw, ChevronRight, Share2, Download } from 'lucide-react';
import { JamReport } from '../types';
import { jsPDF } from 'jspdf';
import { toPng } from 'html-to-image';

interface JamReportViewProps {
  report: JamReport;
  onRestart: () => void;
  onHome?: () => void;
}

export function JamReportView({ report: rawReport, onRestart, onHome }: JamReportViewProps) {
  // Normalize so a partial/malformed evaluation never white-screens the view.
  const report: JamReport = {
    ...rawReport,
    score: typeof rawReport?.score === 'number' ? rawReport.score : 0,
    verdict: rawReport?.verdict ?? 'Evaluation Complete',
    substance: {
      clarity: '', relevance: '', contentDepth: '', structure: '',
      ...(rawReport?.substance || {})
    },
    delivery: {
      fluency: '', paceLabel: 'Moderate', wpm: 0, fillerCount: 0, longestPause: '—',
      ...(rawReport?.delivery || {}),
      fillerWords: Array.isArray(rawReport?.delivery?.fillerWords) ? rawReport.delivery.fillerWords : []
    },
    presence: rawReport?.presence ?? '',
    feedback: {
      topLeverageFix: '',
      ...(rawReport?.feedback || {}),
      strengths: Array.isArray(rawReport?.feedback?.strengths) ? rawReport.feedback.strengths : [],
      improvements: Array.isArray(rawReport?.feedback?.improvements) ? rawReport.feedback.improvements : []
    },
    transcript: rawReport?.transcript ?? ''
  };
  const shareCardRef = useRef<HTMLDivElement>(null);
  const fullReportRef = useRef<HTMLDivElement>(null);
  const isExcellent = report.score >= 80;
  const isGood = report.score >= 60 && report.score < 80;
  
  const scoreColor = isExcellent ? 'text-green-600 dark:text-green-400' : isGood ? 'text-blue-600 dark:text-blue-400' : 'text-amber-600 dark:text-amber-400';
  const scoreBg = isExcellent ? 'bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800' : isGood ? 'bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800' : 'bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-amber-800';

  const generateCanvasCard = (): HTMLCanvasElement => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    // Background Gradient
    const gradient = ctx.createLinearGradient(0, 0, 1200, 630);
    if (isExcellent) {
      gradient.addColorStop(0, '#f0fdf4');
      gradient.addColorStop(1, '#dcfce7');
    } else if (isGood) {
      gradient.addColorStop(0, '#eff6ff');
      gradient.addColorStop(1, '#dbeafe');
    } else {
      gradient.addColorStop(0, '#fffbeb');
      gradient.addColorStop(1, '#fef3c7');
    }
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1200, 630);

    // Subtle border
    ctx.strokeStyle = isExcellent ? '#bbf7d0' : isGood ? '#bfdbfe' : '#fde68a';
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, 1188, 618);

    // Title
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 36px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('JUST A MINUTE (JAM) SIMULATION', 600, 100);

    // Score
    ctx.font = 'black 200px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = isExcellent ? '#16a34a' : isGood ? '#2563eb' : '#d97706';
    const scoreText = report.score.toString();
    const scoreWidth = ctx.measureText(scoreText).width;
    
    ctx.fillText(scoreText, 600 - 80, 320);

    // /100
    ctx.font = 'bold 60px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = isExcellent ? 'rgba(22, 163, 74, 0.5)' : isGood ? 'rgba(37, 99, 235, 0.5)' : 'rgba(217, 119, 6, 0.5)';
    ctx.fillText('/100', 600 + (scoreWidth/2) - 20, 320);

    // Verdict Background pill
    ctx.font = 'bold 32px system-ui, -apple-system, sans-serif';
    const verdictText = `"${report.verdict}"`;
    const verdictWidth = ctx.measureText(verdictText).width;
    
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.beginPath();
    ctx.roundRect = ctx.roundRect || function(x: number, y: number, w: number, h: number, r: number) {
      this.beginPath();
      this.moveTo(x + r, y);
      this.arcTo(x + w, y, x + w, y + h, r);
      this.arcTo(x + w, y + h, x, y + h, r);
      this.arcTo(x, y + h, x, y, r);
      this.arcTo(x, y, x + r, y, r);
      this.closePath();
      return this;
    };
    ctx.roundRect(600 - (verdictWidth/2) - 30, 390, verdictWidth + 60, 60, 30);
    ctx.fill();

    // Verdict Text
    ctx.fillStyle = '#0f172a';
    ctx.fillText(verdictText, 600, 432);

    // Stats
    const drawStat = (x: number, label: string, value: string) => {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.beginPath();
      ctx.roundRect(x - 140, 490, 280, 100, 20);
      ctx.fill();
      
      ctx.fillStyle = '#64748b';
      ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
      ctx.fillText(label.toUpperCase(), x, 530);
      
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
      ctx.fillText(value, x, 565);
    }

    drawStat(300, 'Fluency', report.delivery.fluency);
    drawStat(600, 'Pace', `${report.delivery.wpm} wpm`);
    drawStat(900, 'Fillers', `${report.delivery.fillerCount} detected`);

    return canvas;
  };

  const handleShare = async () => {
    try {
      const canvas = generateCanvasCard();
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) return;
      const file = new File([blob], 'jam_score.png', { type: 'image/png' });
      
      // Share API if supported
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'My JAM Performance DNA',
          text: `I just scored ${report.score}/100 on my Just A Minute (JAM) simulation! 🚀\n\nVerdict: ${report.verdict}\n\n#JAM #InterviewPrep #Communication`,
          files: [file]
        });
      } else {
        // Fallback to download
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'jam_score_card.png';
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.error("Error generating share card", err);
      alert("Could not generate share card.");
    }
  };

  const handleDownload = async () => {
    if (!fullReportRef.current) return;
    try {
      const dataUrl = await toPng(fullReportRef.current, { quality: 1, backgroundColor: '#ffffff' });
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'px',
        format: [fullReportRef.current.offsetWidth, fullReportRef.current.offsetHeight]
      });
      pdf.addImage(dataUrl, 'PNG', 0, 0, fullReportRef.current.offsetWidth, fullReportRef.current.offsetHeight);
      pdf.save('jam_report.pdf');
    } catch (err) {
      console.error("Error downloading report", err);
      alert("Could not download report.");
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-8 pb-20">
      <div className="flex justify-end gap-3">
        <button
          onClick={handleDownload}
          className="flex items-center px-4 py-2 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-sm text-sm font-medium"
        >
          <Download className="w-4 h-4 mr-2" />
          Download Report
        </button>
        <button
          onClick={handleShare}
          className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-sm text-sm font-medium"
        >
          <Share2 className="w-4 h-4 mr-2" />
          Share Results
        </button>
      </div>

      <div ref={fullReportRef} className="space-y-8 bg-slate-50 dark:bg-slate-950 p-4 sm:p-8 rounded-3xl">
      {/* Share Card (Visible but styled nicely for capture) */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex justify-center"
      >
        <div 
          ref={shareCardRef}
          className={`relative overflow-hidden flex flex-col items-center justify-center p-10 rounded-3xl border-2 shadow-xl ${scoreBg} w-full max-w-2xl text-center`}
        >
          <div className="absolute top-0 right-0 p-6 opacity-10">
            <Trophy className="w-48 h-48" />
          </div>
          <div className="relative z-10 flex flex-col items-center space-y-4">
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 tracking-wide uppercase">
              Just A Minute (JAM) Simulation
            </h2>
            <div className="flex items-baseline justify-center space-x-2">
              <span className={`text-8xl font-black ${scoreColor} tracking-tighter`}>
                {report.score}
              </span>
              <span className={`text-3xl font-bold ${scoreColor} opacity-50`}>/100</span>
            </div>
            <div className="bg-white/60 dark:bg-black/20 backdrop-blur-sm px-6 py-3 rounded-2xl border border-white/50 dark:border-white/10 mt-4">
              <p className="text-lg text-slate-900 dark:text-slate-100 font-semibold">
                "{report.verdict}"
              </p>
            </div>
            <div className="grid grid-cols-3 gap-4 w-full mt-6">
              <div className="flex flex-col items-center p-3 bg-white/40 dark:bg-black/20 rounded-xl">
                <Activity className="w-5 h-5 text-indigo-500 mb-1" />
                <span className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">Fluency</span>
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1">{report.delivery.fluency}</span>
              </div>
              <div className="flex flex-col items-center p-3 bg-white/40 dark:bg-black/20 rounded-xl">
                <Clock className="w-5 h-5 text-amber-500 mb-1" />
                <span className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">Pace</span>
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1">{report.delivery.wpm} wpm</span>
              </div>
              <div className="flex flex-col items-center p-3 bg-white/40 dark:bg-black/20 rounded-xl">
                <CheckCircle className="w-5 h-5 text-green-500 mb-1" />
                <span className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">Fillers</span>
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1">{report.delivery.fillerCount}</span>
              </div>
            </div>
            <div className="mt-6 text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-widest pt-4 border-t border-slate-300/30 dark:border-slate-600/30 w-full">
              AI-Powered Evaluation
            </div>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Delivery DNA */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm"
        >
          <div className="flex items-center space-x-3 mb-6">
            <Activity className="w-6 h-6 text-indigo-500" />
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Delivery DNA</h2>
          </div>
          
          <div className="space-y-4">
            <div className="flex justify-between items-center py-3 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">Pacing (WPM)</span>
              <span className="font-semibold text-slate-900 dark:text-white">{report.delivery.wpm} <span className="text-xs text-slate-500 uppercase">({report.delivery.paceLabel})</span></span>
            </div>
            <div className="flex flex-col py-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex justify-between items-center mb-1">
                <span className="text-slate-500 dark:text-slate-400">Fluency</span>
                <span className="font-semibold text-slate-900 dark:text-white">{report.delivery.fluency}</span>
              </div>
            </div>
            <div className="flex flex-col py-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex justify-between items-center mb-2">
                <span className="text-slate-500 dark:text-slate-400">Filler Words</span>
                <span className="font-semibold text-red-500">{report.delivery.fillerCount} detected</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {report.delivery.fillerWords.map((word, i) => (
                  <span key={i} className="px-2 py-1 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-xs rounded-md font-mono">
                    "{word}"
                  </span>
                ))}
                {report.delivery.fillerWords.length === 0 && <span className="text-sm text-green-500">None detected!</span>}
              </div>
            </div>
            <div className="flex justify-between items-center py-3">
              <span className="text-slate-500 dark:text-slate-400">Longest Pause</span>
              <span className="font-semibold text-slate-900 dark:text-white">{report.delivery.longestPause}</span>
            </div>
          </div>
        </motion.div>

        {/* Substance DNA */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm"
        >
          <div className="flex items-center space-x-3 mb-6">
            <Brain className="w-6 h-6 text-purple-500" />
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Substance DNA</h2>
          </div>

          <div className="space-y-4">
            <div className="flex flex-col space-y-1 pb-3 border-b border-slate-100 dark:border-slate-800">
              <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">Structure</span>
              <p className="text-slate-900 dark:text-slate-100 text-sm leading-relaxed">{report.substance.structure}</p>
            </div>
            <div className="flex flex-col space-y-1 pb-3 border-b border-slate-100 dark:border-slate-800">
              <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">Relevance</span>
              <p className="text-slate-900 dark:text-slate-100 text-sm leading-relaxed">{report.substance.relevance}</p>
            </div>
            <div className="flex flex-col space-y-1 pb-3 border-b border-slate-100 dark:border-slate-800">
              <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">Content Depth</span>
              <p className="text-slate-900 dark:text-slate-100 text-sm leading-relaxed">{report.substance.contentDepth}</p>
            </div>
            <div className="flex flex-col space-y-1">
              <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">Clarity</span>
              <p className="text-slate-900 dark:text-slate-100 text-sm leading-relaxed">{report.substance.clarity}</p>
            </div>
          </div>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col h-full"
        >
          <div className="flex items-center space-x-3 mb-4">
            <CheckCircle className="w-6 h-6 text-green-500" />
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Strengths</h2>
          </div>
          <ul className="space-y-3 flex-1">
            {report.feedback.strengths.map((str, idx) => (
              <li key={idx} className="flex items-start">
                <ChevronRight className="w-5 h-5 text-green-500 mr-2 flex-shrink-0 mt-0.5" />
                <span className="text-slate-700 dark:text-slate-300 text-sm">{str}</span>
              </li>
            ))}
          </ul>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col h-full"
        >
          <div className="flex items-center space-x-3 mb-4">
            <Clock className="w-6 h-6 text-amber-500" />
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Improvements</h2>
          </div>
          <ul className="space-y-3 mb-4 flex-1">
            {report.feedback.improvements.map((imp, idx) => (
              <li key={idx} className="flex items-start">
                <ChevronRight className="w-5 h-5 text-amber-500 mr-2 flex-shrink-0 mt-0.5" />
                <span className="text-slate-700 dark:text-slate-300 text-sm">{imp}</span>
              </li>
            ))}
          </ul>
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-2">#1 Leverage Fix:</h4>
            <p className="text-sm text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 p-3 rounded-lg border border-slate-200 dark:border-slate-700">
              {report.feedback.topLeverageFix}
            </p>
          </div>
        </motion.div>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-800 p-6"
      >
        <div className="flex items-center space-x-3 mb-4">
          <UserCheck className="w-6 h-6 text-cyan-500" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Presence & Body Language</h2>
        </div>
        <p className="text-slate-700 dark:text-slate-300 text-sm leading-relaxed bg-white dark:bg-slate-900 p-4 rounded-lg border border-slate-200 dark:border-slate-700">
          {report.presence}
        </p>
      </motion.div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm"
      >
        <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Full Transcript</h2>
        <div className="bg-slate-50 dark:bg-slate-950 p-6 rounded-xl border border-slate-100 dark:border-slate-800 font-mono text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed ">
          {report.transcript || "[No transcript available]"}
        </div>
      </motion.div>
      </div>

      <div className="flex justify-center gap-4 pt-8">
        <button
          onClick={onRestart}
          className="flex items-center px-8 py-3 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-full font-semibold hover:bg-slate-800 dark:hover:bg-white transition-colors"
        >
          <RefreshCcw className="w-5 h-5 mr-2" />
          Start New Simulation
        </button>
        {onHome && (
          <button
            onClick={onHome}
            className="flex items-center px-8 py-3 bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-full font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            Return Home
          </button>
        )}
      </div>
    </div>
  );
}
