import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Download, 
  Share2, 
  Check, 
  Copy, 
  Layers, 
  Linkedin, 
  Twitter, 
  Instagram,
  MessageSquare, 
  Sparkles, 
  Award, 
  ShieldCheck, 
  User, 
  QrCode, 
  RefreshCw 
} from 'lucide-react';
import { SkillSynthReport } from '../types';

interface ShareCardProps {
  report: SkillSynthReport;
  candidateName?: string;
}

type CardTheme = 'cyber' | 'gold' | 'emerald';

export function ShareCard({ report, candidateName = 'Verified Candidate' }: ShareCardProps) {
  const [name, setName] = useState(candidateName || 'Verified Candidate');
  const [selectedTheme, setSelectedTheme] = useState<CardTheme>('cyber');
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const hireability = report.hireabilityScore || 0;
  const ratingPercent = Math.round((hireability / 5) * 100);

  // Themes configurations
  const themeStyles = {
    cyber: {
      name: 'Midnight Cyber',
      bg: 'bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-950',
      border: 'border-indigo-500/30',
      accent: 'text-cyan-400',
      accentBg: 'bg-cyan-500/10',
      accentBorder: 'border-cyan-500/20',
      badge: 'bg-cyan-500/10 text-cyan-400 border-cyan-400/20',
      primaryGlow: 'shadow-[0_0_50px_-12px_rgba(6,182,212,0.3)]',
      gradientBar: 'from-cyan-400 to-indigo-500',
      canvasColors: {
        bgStart: '#020617',
        bgMid: '#070a24',
        bgEnd: '#020617',
        accent: '#22d3ee',
        textMuted: '#94a3b8',
        brand: '#6366f1',
        barFill: '#06b6d4',
      }
    },
    gold: {
      name: 'Gold Premium',
      bg: 'bg-gradient-to-br from-neutral-950 via-amber-950/40 to-neutral-950',
      border: 'border-amber-500/30',
      accent: 'text-amber-400',
      accentBg: 'bg-amber-500/10',
      accentBorder: 'border-amber-500/20',
      badge: 'bg-amber-500/10 text-amber-400 border-amber-400/20',
      primaryGlow: 'shadow-[0_0_50px_-12px_rgba(245,158,11,0.3)]',
      gradientBar: 'from-amber-400 to-amber-600',
      canvasColors: {
        bgStart: '#0a0a0a',
        bgMid: '#1e1104',
        bgEnd: '#0a0a0a',
        accent: '#fbbf24',
        textMuted: '#a3a3a3',
        brand: '#d97706',
        barFill: '#f59e0b',
      }
    },
    emerald: {
      name: 'Emerald Aura',
      bg: 'bg-gradient-to-br from-slate-950 via-emerald-950/40 to-slate-950',
      border: 'border-emerald-500/30',
      accent: 'text-emerald-400',
      accentBg: 'bg-emerald-500/10',
      accentBorder: 'border-emerald-500/20',
      badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-400/20',
      primaryGlow: 'shadow-[0_0_50px_-12px_rgba(16,185,129,0.3)]',
      gradientBar: 'from-emerald-400 to-teal-500',
      canvasColors: {
        bgStart: '#020617',
        bgMid: '#022c22',
        bgEnd: '#020617',
        accent: '#34d399',
        textMuted: '#94a3b8',
        brand: '#059669',
        barFill: '#10b981',
      }
    }
  };

  const currentStyle = themeStyles[selectedTheme];

  // Professional social post templates
  const getShareText = () => {
    return `🔥 Thrilled to share that I've just completed the multi-dimensional AI interview simulation on SkillSynth and received my official SkillSynth DNA Report!

📊 My Overall Hireability Rating: ${hireability.toFixed(1)} / 5.0 (${ratingPercent}%)
🧠 Top Competencies:
• Communication Quality: ${report.skillRatings.communication}%
• Leadership Potential: ${report.skillRatings.leadershipPotential}%
• Confidence Level: ${report.skillRatings.confidence}%
• Professional Presence: ${report.skillRatings.professionalPresence}%
• Problem Solving Style: ${report.skillRatings.problemSolving}%

It was an immersive experience powered by behavioral biometrics and real-time AI feedback. SYSTEM AUTHENTICITY VERIFIED.

🚀 Check out your own SkillSynth DNA assessment: https://skillsynth.ai

#SkillSynthDNA #AIInterview #CareerGrowth #ProfessionalDNA #AIPath`;
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(getShareText());
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2500);
    } catch (err) {
      console.error('Failed to copy text', err);
    }
  };

  const handleShareWhatsApp = () => {
    const text = encodeURIComponent(getShareText());
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  };

  const handleShareTwitter = () => {
    const text = encodeURIComponent(`I just unlocked my @SkillSynth DNA Report with a ${hireability.toFixed(1)}/5.0 Overall Rating! Check out my score & test your professional DNA: https://skillsynth.ai #SkillSynthDNA`);
    window.open(`https://twitter.com/intent/tweet?text=${text}`, '_blank');
  };

  const handleShareLinkedIn = () => {
    // Open LinkedIn feed or helper modal to guide user to copy and drag image
    handleCopyText();
    alert("Post template copied to clipboard! Opening LinkedIn... Drag and drop your downloaded PNG to create a stunning visual post.");
    window.open(`https://www.linkedin.com/sharing/share-offsite/`, '_blank');
  };

  const handleShareInstagram = async () => {
    try {
      const dataUrl = await renderCanvasImage();
      const blob = await (await fetch(dataUrl)).blob();
      const file = new File([blob], `SkillSynth_DNA_${name.replace(/\s+/g, '_')}.png`, { type: 'image/png' });
      
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await handleCopyText(); // Copy caption
        await navigator.share({
          title: 'SkillSynth DNA Report',
          text: getShareText(),
          files: [file]
        });
      } else {
        // Fallback for desktop/unsupported browsers
        await handleCopyText();
        await handleDownloadPNG();
        alert("Image downloaded and caption copied! Open Instagram to post to your Feed or Story.");
        window.open('https://instagram.com', '_blank');
      }
    } catch (err) {
      console.error('Error sharing to Instagram', err);
      handleCopyText();
      alert("Caption copied! Please use the download button to get your image for Instagram.");
    }
  };

  const renderCanvasImage = () => {
    return new Promise<string>((resolve, reject) => {
      const canvas = canvasRef.current;
      if (!canvas) return reject('No canvas element found');

      const ctx = canvas.getContext('2d');
      if (!ctx) return reject('No canvas context');

      setIsGenerating(true);

      const dpr = window.devicePixelRatio || 1;
      const size = 1080;
      canvas.width = size;
      canvas.height = size;

      // Draw background gradient
      const grad = ctx.createRadialGradient(size / 2, size / 2, 50, size / 2, size / 2, size * 0.7);
      const colors = currentStyle.canvasColors;
      grad.addColorStop(0, colors.bgMid);
      grad.addColorStop(1, colors.bgEnd);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Draw futuristic grid overlay
      ctx.strokeStyle = `${colors.brand}12`;
      ctx.lineWidth = 1;
      const gridSize = 45;
      for (let i = 0; i < size; i += gridSize) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, size);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(size, i);
        ctx.stroke();
      }

      // Draw DNA double helix math-based curve in background
      ctx.lineWidth = 2;
      ctx.strokeStyle = `${colors.accent}15`;
      ctx.beginPath();
      for (let x = 0; x < size; x++) {
        const yOffset = size / 2 + Math.sin(x * 0.01) * 60;
        if (x === 0) ctx.moveTo(x, yOffset);
        else ctx.lineTo(x, yOffset);
      }
      ctx.stroke();

      ctx.strokeStyle = `${colors.brand}15`;
      ctx.beginPath();
      for (let x = 0; x < size; x++) {
        const yOffset = size / 2 + Math.sin(x * 0.01 + Math.PI) * 60;
        if (x === 0) ctx.moveTo(x, yOffset);
        else ctx.lineTo(x, yOffset);
      }
      ctx.stroke();

      // Draw DNA ladder connections
      for (let x = gridSize; x < size; x += gridSize * 1.5) {
        const y1 = size / 2 + Math.sin(x * 0.01) * 60;
        const y2 = size / 2 + Math.sin(x * 0.01 + Math.PI) * 60;
        ctx.strokeStyle = x % 2 === 0 ? `${colors.accent}10` : `${colors.brand}10`;
        ctx.beginPath();
        ctx.moveTo(x, y1);
        ctx.lineTo(x, y2);
        ctx.stroke();

        // Little atoms
        ctx.fillStyle = `${colors.accent}25`;
        ctx.beginPath();
        ctx.arc(x, y1, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, y2, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw a subtle outer border frame
      ctx.strokeStyle = `${colors.brand}50`;
      ctx.lineWidth = 8;
      ctx.strokeRect(30, 30, size - 60, size - 60);

      ctx.strokeStyle = `${colors.accent}80`;
      ctx.lineWidth = 2;
      ctx.strokeRect(38, 38, size - 76, size - 76);

      // Corner tech-marks
      const marks = [
        [38, 38, 50, 50],
        [size - 38, 38, -50, 50],
        [38, size - 38, 50, -50],
        [size - 38, size - 38, -50, -50]
      ];
      ctx.strokeStyle = colors.accent;
      ctx.lineWidth = 4;
      marks.forEach(([x, y, dx, dy]) => {
        ctx.beginPath();
        ctx.moveTo(x, y + dy);
        ctx.lineTo(x, y);
        ctx.lineTo(x + dx, y);
        ctx.stroke();
      });

      // Draw Header: brand text
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 36px "Inter", sans-serif';
      ctx.fillText('SKILLSYNTH', 80, 110);

      ctx.fillStyle = colors.accent;
      ctx.font = 'bold 16px "JetBrains Mono", monospace';
      ctx.fillText('OFFICIAL SKILLSYNTH DNA SECURITY STATUS', 80, 140);

      // Logo icon drawing (SkillSynth emblem - concentric hexagons / DNA nodes)
      ctx.save();
      ctx.translate(size - 130, 120);
      ctx.strokeStyle = colors.accent;
      ctx.lineWidth = 3;
      // Draw concentric circles with nodes
      for (let r = 15; r <= 35; r += 10) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Divider line
      ctx.strokeStyle = `${colors.brand}30`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(80, 180);
      ctx.lineTo(size - 80, 180);
      ctx.stroke();

      // Draw Candidate Name
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 68px "Inter", sans-serif';
      ctx.fillText(name.toUpperCase(), 80, 270);

      ctx.fillStyle = colors.textMuted;
      ctx.font = 'bold 18px "JetBrains Mono", monospace';
      ctx.fillText('VERIFIED ASSESSMENT IDENTIFICATION SEQUENCE', 80, 310);

      // LARGE HIREABILITY SCORE DIAL (Left side center)
      const dialX = size / 2 - 200;
      const dialY = size / 2 + 100;
      const dialRadius = 150;

      // Draw Dial shadow/outer halo
      const glowGrad = ctx.createRadialGradient(dialX, dialY, dialRadius - 20, dialX, dialY, dialRadius + 40);
      glowGrad.addColorStop(0, `${colors.accent}00`);
      glowGrad.addColorStop(0.8, `${colors.accent}12`);
      glowGrad.addColorStop(1, `${colors.accent}00`);
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(dialX, dialY, dialRadius + 40, 0, Math.PI * 2);
      ctx.fill();

      // Base circle ring
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.arc(dialX, dialY, dialRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Score arc path
      const endAngle = (hireability / 5) * (Math.PI * 2) - Math.PI / 2;
      ctx.strokeStyle = colors.accent;
      ctx.lineWidth = 18;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(dialX, dialY, dialRadius, -Math.PI / 2, endAngle);
      ctx.stroke();

      // Inner text score
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 96px "Inter", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(hireability.toFixed(1), dialX, dialY + 15);

      ctx.fillStyle = colors.textMuted;
      ctx.font = 'bold 16px "JetBrains Mono", monospace';
      ctx.fillText('HIREABILITY SCORE', dialX, dialY + 55);

      ctx.fillStyle = colors.accent;
      ctx.font = '800 24px "Inter", sans-serif';
      ctx.fillText('/ 5.0 Rating', dialX, dialY - 55);

      // COMPETENCIES / METRICS (Right side)
      ctx.textAlign = 'left';
      const rightX = size / 2 + 80;
      let scoreY = size / 2 - 60;

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 24px "Inter", sans-serif';
      ctx.fillText('BEHAVIORAL DNA METRICS', rightX, scoreY - 20);

      // Progress bars for top competencies
      const metrics = [
        { label: 'Communication Quality', value: report.skillRatings.communication },
        { label: 'Professional Presence', value: report.skillRatings.professionalPresence },
        { label: 'Leadership Potential', value: report.skillRatings.leadershipPotential },
        { label: 'Problem Solving Style', value: report.skillRatings.problemSolving },
        { label: 'Confidence Level', value: report.skillRatings.confidence }
      ];

      metrics.forEach((m) => {
        ctx.fillStyle = colors.textMuted;
        ctx.font = 'bold 16px "Inter", sans-serif';
        ctx.fillText(m.label.toUpperCase(), rightX, scoreY + 15);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 18px "JetBrains Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`${m.value}%`, size - 80, scoreY + 15);
        ctx.textAlign = 'left';

        // Draw track
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(rightX, scoreY + 28, 380, 10, 5) : ctx.rect(rightX, scoreY + 28, 380, 10);
        ctx.fill();

        // Draw progress
        ctx.fillStyle = colors.barFill;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(rightX, scoreY + 28, (m.value / 100) * 380, 10, 5) : ctx.rect(rightX, scoreY + 28, (m.value / 100) * 380, 10);
        ctx.fill();

        scoreY += 60;
      });

      // Bottom Section divider
      ctx.strokeStyle = `${colors.brand}30`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(80, size - 220);
      ctx.lineTo(size - 80, size - 220);
      ctx.stroke();

      // Biometrics / Authenticity stamp
      const bottomY = size - 140;

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px "Inter", sans-serif';
      ctx.fillText('BIOMETRIC VALIDATION', 80, bottomY);

      ctx.fillStyle = colors.accent;
      ctx.font = '800 24px "JetBrains Mono", monospace';
      const bodyGrade = report.bodyLanguage?.bodyLanguageGrade || "GRADE A+";
      ctx.fillText(`${bodyGrade} DETECTED`, 80, bottomY + 35);

      ctx.fillStyle = colors.textMuted;
      ctx.font = 'normal 14px "Inter", sans-serif';
      ctx.fillText('Verified anti-plagiarism & dynamic webcam neural gaze tracker.', 80, bottomY + 60);

      // Fake bar-code at bottom-right for cyber security feel
      const barcodeX = size - 320;
      const barcodeY = size - 170;
      ctx.fillStyle = '#ffffff';
      
      // Draw elegant fake barcode lines
      const barcodePattern = [2, 6, 3, 1, 8, 2, 4, 1, 9, 3, 2, 6, 2, 8, 4, 2, 1, 5, 3, 6, 2, 8];
      let currentBarX = barcodeX;
      barcodePattern.forEach((w, idx) => {
        ctx.fillStyle = idx % 2 === 0 ? '#ffffff' : 'transparent';
        if (ctx.fillStyle === '#ffffff') {
          ctx.fillRect(currentBarX, barcodeY, w * 2.5, 45);
        }
        currentBarX += (w * 2.5) + 3;
      });

      ctx.fillStyle = colors.accent;
      ctx.font = '800 13px "JetBrains Mono", monospace';
      ctx.fillText('SYS.SKILLSYNTH.VERIFIED.SECURE', barcodeX, barcodeY + 65);

      // URL at center bottom
      ctx.textAlign = 'center';
      ctx.fillStyle = colors.textMuted;
      ctx.font = 'bold 15px "JetBrains Mono", monospace';
      ctx.fillText('GENERATE YOUR PROFESSIONAL PORTFOLIO AT: WWW.SKILLSYNTH.AI', size / 2, size - 60);

      // Restore and convert to image data URL
      try {
        const dataUrl = canvas.toDataURL('image/png');
        setIsGenerating(false);
        resolve(dataUrl);
      } catch (err) {
        setIsGenerating(false);
        reject(err);
      }
    });
  };

  const handleDownloadPNG = async () => {
    try {
      const dataUrl = await renderCanvasImage();
      const link = document.createElement('a');
      link.download = `SkillSynth_DNA_Report_${name.replace(/\s+/g, '_')}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Error generating image', err);
      alert('Failed to generate high-resolution image card. Please try again.');
    }
  };

  return (
    <div id="skillsynth-share-card-section" className="w-full glass3d p-8 md:p-12 rounded-[2.5rem] border border-indigo-500/10 dark:border-indigo-500/5 relative overflow-hidden group">
      {/* Visual glowing blobs background */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/5 dark:bg-indigo-500/10 rounded-full blur-3xl pointer-events-none -mr-40 -mt-40 transition-all duration-700 group-hover:scale-125" />
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-cyan-500/5 dark:bg-cyan-500/10 rounded-full blur-3xl pointer-events-none -ml-40 -mb-40 transition-all duration-700 group-hover:scale-125" />

      {/* Title block */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-10 pb-8 border-b border-slate-200/60 dark:border-slate-800/60">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 text-indigo-600 dark:text-indigo-400 text-[10px] font-mono uppercase tracking-wider">
            <Sparkles className="w-3 h-3 text-indigo-500 animate-pulse" />
            Social Booster
          </div>
          <h3 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Share Your <span className="text-gradient">SkillSynth DNA</span>
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
            Generate and customize a beautiful digital share card representing your validated performance.
          </p>
        </div>

        {/* Theme select controls */}
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-mono font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Style Theme:</span>
          <div className="flex gap-2 bg-slate-100 dark:bg-slate-900 p-1 rounded-2xl border border-slate-200/50 dark:border-slate-800">
            {(['cyber', 'gold', 'emerald'] as CardTheme[]).map((theme) => (
              <button
                key={theme}
                onClick={() => setSelectedTheme(theme)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all capitalize cursor-pointer ${
                  selectedTheme === theme 
                    ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-md border border-slate-200/60 dark:border-slate-700/60' 
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {themeStyles[theme].name.split(' ')[1]}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Name Customizer & Quick Actions Column */}
        <div className="lg:col-span-5 space-y-8 text-left">
          {/* Form input */}
          <div className="space-y-3 bg-slate-50/50 dark:bg-slate-900/30 p-6 rounded-3xl border border-slate-200/40 dark:border-slate-800/50">
            <label className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest block">
              Customize Display Name
            </label>
            <div className="relative">
              <User className="absolute left-4 top-3.5 w-5 h-5 text-slate-400" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={25}
                placeholder="Enter your name"
                className="w-full pl-12 pr-4 py-3 bg-white dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-sm font-semibold shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500"
              />
            </div>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 leading-normal">
              Type the name you want to display on your high-resolution share certificate.
            </p>
          </div>

          {/* Quick share links */}
          <div className="space-y-4">
            <h4 className="text-xs font-mono font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              Instant Social Sharing
            </h4>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                onClick={handleShareLinkedIn}
                className="flex items-center gap-3 px-5 py-3.5 bg-slate-50 dark:bg-slate-900 hover:bg-[#0077b5]/10 dark:hover:bg-[#0077b5]/10 border border-slate-200 dark:border-slate-800 hover:border-[#0077b5]/40 text-slate-700 dark:text-slate-300 hover:text-[#0077b5] dark:hover:text-[#0077b5] rounded-2xl font-bold text-xs transition-all shadow-sm hover:shadow cursor-pointer"
              >
                <Linkedin className="w-4 h-4 shrink-0" />
                Share on LinkedIn
              </button>

              <button
                onClick={handleShareWhatsApp}
                className="flex items-center gap-3 px-5 py-3.5 bg-slate-50 dark:bg-slate-900 hover:bg-[#25D366]/10 dark:hover:bg-[#25D366]/10 border border-slate-200 dark:border-slate-800 hover:border-[#25D366]/40 text-slate-700 dark:text-slate-300 hover:text-[#25D366] dark:hover:text-[#25D366] rounded-2xl font-bold text-xs transition-all shadow-sm hover:shadow cursor-pointer"
              >
                <MessageSquare className="w-4 h-4 shrink-0" />
                Send via WhatsApp
              </button>

              <button
                onClick={handleShareTwitter}
                className="flex items-center gap-3 px-5 py-3.5 bg-slate-50 dark:bg-slate-900 hover:bg-slate-950/10 dark:hover:bg-slate-100/10 border border-slate-200 dark:border-slate-800 hover:border-slate-400/40 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-2xl font-bold text-xs transition-all shadow-sm hover:shadow cursor-pointer"
              >
                <Twitter className="w-4 h-4 shrink-0" />
                Tweet Achievement
              </button>

              <button
                onClick={handleShareInstagram}
                className="flex items-center gap-3 px-5 py-3.5 bg-slate-50 dark:bg-slate-900 hover:bg-[#E1306C]/10 dark:hover:bg-[#E1306C]/10 border border-slate-200 dark:border-slate-800 hover:border-[#E1306C]/40 text-slate-700 dark:text-slate-300 hover:text-[#E1306C] dark:hover:text-[#E1306C] rounded-2xl font-bold text-xs transition-all shadow-sm hover:shadow cursor-pointer"
              >
                <Instagram className="w-4 h-4 shrink-0" />
                Share to Instagram
              </button>

              <button
                onClick={handleCopyText}
                className="flex items-center gap-3 px-5 py-3.5 bg-slate-50 dark:bg-slate-900 hover:bg-indigo-50 dark:hover:bg-indigo-950/20 border border-slate-200 dark:border-slate-800 hover:border-indigo-400/40 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-2xl font-bold text-xs transition-all shadow-sm hover:shadow cursor-pointer"
              >
                {copiedText ? <Check className="w-4 h-4 text-emerald-500 shrink-0" /> : <Copy className="w-4 h-4 shrink-0" />}
                {copiedText ? 'Copied Template!' : 'Copy Social Text'}
              </button>
            </div>
          </div>

          {/* Guide Note */}
          <div className="p-5 rounded-2xl bg-amber-500/5 border border-amber-500/10 text-amber-800 dark:text-amber-400 text-[11px] leading-relaxed flex gap-3">
            <Award className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Tips for LinkedIn sharing:</span> Click "Share on LinkedIn" to copy your optimized performance stats automatically. Then drag & drop your downloaded premium PNG image to make your post stand out and catch the eye of top recruiters!
            </div>
          </div>
        </div>

        {/* Live Card Preview Column */}
        <div className="lg:col-span-7 flex flex-col items-center space-y-6">
          <div className="w-full flex items-center justify-between">
            <span className="text-xs font-mono font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              Live Card Preview (Scale 1:1)
            </span>
            <div className="flex gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            </div>
          </div>

          {/* CSS-based Card Preview mimicking the Canvas rendering beautifully */}
          <div className={`w-full max-w-[420px] aspect-square rounded-[2rem] border ${currentStyle.border} ${currentStyle.bg} ${currentStyle.primaryGlow} p-6 flex flex-col justify-between text-left relative overflow-hidden transition-all duration-500 hover:scale-[1.02]`}>
            {/* Fine Tech overlay elements */}
            <div className="absolute top-4 left-4 text-[7px] font-mono text-slate-500 dark:text-slate-600 uppercase tracking-widest">SkillSynth DNA Assessment Module</div>
            <div className="absolute top-4 right-4 text-[7px] font-mono text-slate-500 dark:text-slate-600 uppercase tracking-widest">SYS v3.1</div>

            {/* Corner visual marks */}
            <div className={`absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 ${currentStyle.accent === 'text-cyan-400' ? 'border-cyan-400' : currentStyle.accent === 'text-amber-400' ? 'border-amber-400' : 'border-emerald-400'}`} />
            <div className={`absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 ${currentStyle.accent === 'text-cyan-400' ? 'border-cyan-400' : currentStyle.accent === 'text-amber-400' ? 'border-amber-400' : 'border-emerald-400'}`} />
            <div className={`absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 ${currentStyle.accent === 'text-cyan-400' ? 'border-cyan-400' : currentStyle.accent === 'text-amber-400' ? 'border-amber-400' : 'border-emerald-400'}`} />
            <div className={`absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 ${currentStyle.accent === 'text-cyan-400' ? 'border-cyan-400' : currentStyle.accent === 'text-amber-400' ? 'border-amber-400' : 'border-emerald-400'}`} />

            {/* Glowing DNA double helix vector mimic in bg */}
            <div className="absolute inset-0 opacity-[0.03] bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />

            {/* Card Header */}
            <div className="flex justify-between items-start mt-2 relative z-10">
              <div className="space-y-0.5">
                <span className="text-sm font-black text-white tracking-wider block">SKILLSYNTH</span>
                <span className={`text-[8px] font-bold font-mono uppercase tracking-widest ${currentStyle.accent}`}>
                  DNA SECURITY SECURE
                </span>
              </div>
              <div className={`w-8 h-8 rounded-full border border-white/15 flex items-center justify-center bg-white/5`}>
                <Award className={`w-4 h-4 ${currentStyle.accent}`} />
              </div>
            </div>

            {/* Name Block */}
            <div className="my-1 relative z-10">
              <span className="text-2xl font-black text-white tracking-tight leading-none block truncate uppercase">
                {name}
              </span>
              <span className="text-[8px] font-mono font-bold text-slate-500 uppercase tracking-widest mt-1 block">
                VERIFIED SEQUENCE MATCH
              </span>
            </div>

            {/* Mid core contents (Score Dial + Mini Stats) */}
            <div className="grid grid-cols-12 gap-4 items-center relative z-10 my-1">
              {/* Score Arc Mimic */}
              <div className="col-span-5 flex flex-col items-center justify-center">
                <div className="relative w-24 h-24 flex items-center justify-center bg-slate-950/60 dark:bg-black/40 rounded-full border border-white/5">
                  <svg className="w-full h-full transform -rotate-90 absolute">
                    <circle cx="48" cy="48" r="40" fill="none" stroke="#1e293b" strokeWidth="6" />
                    <circle cx="48" cy="48" r="40" fill="none" stroke="currentColor" strokeWidth="6" strokeDasharray={251.2} strokeDashoffset={251.2 - (251.2 * hireability) / 5} className={currentStyle.accent} strokeLinecap="round" />
                  </svg>
                  <div className="text-center">
                    <span className="text-2xl font-black text-white leading-none block">{hireability.toFixed(1)}</span>
                    <span className="text-[7px] font-mono font-bold text-slate-500 uppercase">Rating</span>
                  </div>
                </div>
              </div>

              {/* Skill Bars Mimic */}
              <div className="col-span-7 space-y-1 text-left">
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[8px] font-semibold text-slate-400">
                    <span>COMMUNICATION</span>
                    <span className="text-white">{report.skillRatings.communication}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div className={`h-full bg-gradient-to-r ${currentStyle.gradientBar}`} style={{ width: `${report.skillRatings.communication}%` }} />
                  </div>
                </div>

                <div className="space-y-0.5">
                  <div className="flex justify-between text-[8px] font-semibold text-slate-400">
                    <span>PROBLEM SOLVING</span>
                    <span className="text-white">{report.skillRatings.problemSolving}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div className={`h-full bg-gradient-to-r ${currentStyle.gradientBar}`} style={{ width: `${report.skillRatings.problemSolving}%` }} />
                  </div>
                </div>

                <div className="space-y-0.5">
                  <div className="flex justify-between text-[8px] font-semibold text-slate-400">
                    <span>PRESENCE</span>
                    <span className="text-white">{report.skillRatings.professionalPresence}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div className={`h-full bg-gradient-to-r ${currentStyle.gradientBar}`} style={{ width: `${report.skillRatings.professionalPresence}%` }} />
                  </div>
                </div>

                <div className="space-y-0.5">
                  <div className="flex justify-between text-[8px] font-semibold text-slate-400">
                    <span>LEADERSHIP</span>
                    <span className="text-white">{report.skillRatings.leadershipPotential}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div className={`h-full bg-gradient-to-r ${currentStyle.gradientBar}`} style={{ width: `${report.skillRatings.leadershipPotential}%` }} />
                  </div>
                </div>

                <div className="space-y-0.5">
                  <div className="flex justify-between text-[8px] font-semibold text-slate-400">
                    <span>CONFIDENCE</span>
                    <span className="text-white">{report.skillRatings.confidence}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div className={`h-full bg-gradient-to-r ${currentStyle.gradientBar}`} style={{ width: `${report.skillRatings.confidence}%` }} />
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom biometric verification */}
            <div className="flex justify-between items-end border-t border-white/5 pt-3 mt-1 relative z-10">
              <div className="space-y-0.5">
                <span className="text-[7px] font-mono text-slate-500 uppercase block">Validated Biometrics</span>
                <span className={`text-[10px] font-extrabold ${currentStyle.accent} font-mono block`}>
                  {report.bodyLanguage?.bodyLanguageGrade || "GRADE A+"} APPROVED
                </span>
              </div>
              <div className="flex items-center gap-1.5 opacity-60">
                <QrCode className="w-5 h-5 text-white" />
                <span className="text-[7px] font-mono text-slate-500 leading-none">ID# {Math.floor(100000 + Math.random() * 900000)}</span>
              </div>
            </div>
          </div>

          {/* Main Download Button */}
          <button
            onClick={handleDownloadPNG}
            disabled={isGenerating}
            className="w-full max-w-[420px] py-4 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-bold text-sm transition-all shadow-[0_4px_12px_rgba(0,0,0,0.1)] hover:shadow-lg flex items-center justify-center gap-2.5 group cursor-pointer"
          >
            {isGenerating ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4 group-hover:-translate-y-0.5 transition-transform" />
            )}
            {isGenerating ? 'Rendering HQ Image...' : 'Download High-Resolution PNG'}
          </button>
        </div>
      </div>

      {/* Hidden high-res canvas rendering target */}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
