import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare,
  User,
  Mic,
  FileText,
  ChevronRight,
  Gauge,
  Activity,
  BarChart2,
  Star,
  Timer,
  Cpu,
  Target,
  Shield,
  CheckCircle,
  Users,
  Compass,
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

export type CareerDNATabKey =
  | 'communication'
  | 'leadership'
  | 'readiness'
  | 'recommendations';

export interface MetricItemData {
  key: CareerDNATabKey;
  title: string;
  desc: string;
  icon: React.ReactNode;
}

export interface SatelliteMetric {
  position: 'top' | 'right' | 'left';
  icon: React.ReactNode;
  label: string;
  value: string;
  sublabel: string;
  isAmber?: boolean;
}

export interface BottomCardData {
  label: string;
  value: string;
  pill: string;
  pillType: 'success' | 'amber';
}

export interface PanelConfig {
  category: string;
  title: string;
  score: number;
  statusBadge: string;
  satellites: [SatelliteMetric, SatelliteMetric, SatelliteMetric]; // top, right, left
  feedbackText: string;
  bottomCards: [BottomCardData, BottomCardData];
}

// ─── Animation Context ────────────────────────────────────────────────────────

interface PanelAnimContextType {
  animated: boolean;
  progress: number;
}

const PanelAnimContext = React.createContext<PanelAnimContextType>({
  animated: false,
  progress: 1,
});

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function parseLeadingNum(
  s: string,
): { num: number; isFloat: boolean; suffix: string } | null {
  const m = s.match(/^(\d+(?:\.\d+)?)(.*)/);
  if (!m) return null;
  const raw = m[1];
  return { num: parseFloat(raw), isFloat: raw.includes('.'), suffix: m[2] };
}

function AnimatedValue({ raw }: { raw: string }) {
  const { progress } = React.useContext(PanelAnimContext);
  const parsed = parseLeadingNum(raw);
  if (!parsed) return <>{raw}</>;
  const currentVal = progress * parsed.num;
  const display = parsed.isFloat
    ? currentVal.toFixed(1)
    : String(Math.round(currentVal));
  return <>{display}{parsed.suffix}</>;
}

// ─── Static Data Configs for All 4 Stages ─────────────────────────────────────

const PANEL_CONFIGS: Record<CareerDNATabKey, PanelConfig> = {
  communication: {
    category: 'COMMUNICATION',
    title: 'Communication Scorecard',
    score: 84,
    statusBadge: '+ Outstanding',
    satellites: [
      {
        position: 'top',
        icon: <Gauge className="w-3.5 h-3.5" />,
        label: 'Average Pacing',
        value: '142 WPM',
        sublabel: 'Optimal Speed',
      },
      {
        position: 'right',
        icon: <MessageSquare className="w-3.5 h-3.5" />,
        label: 'Filler Words',
        value: '14%',
        sublabel: '• Moderate Filler Count',
        isAmber: true,
      },
      {
        position: 'left',
        icon: <Activity className="w-3.5 h-3.5" />,
        label: 'Tone Balance',
        value: 'Professional',
        sublabel: 'Tone',
      },
    ],
    feedbackText:
      'Evaluated candidate maintains standard professional tone with 84% variance scores. Pace is consistent, but repetitive filler usage like "you know" occurs under conceptual technical transitions.',
    bottomCards: [
      {
        label: 'Average Pacing',
        value: '142 WPM',
        pill: 'Optimal Speed',
        pillType: 'success',
      },
      {
        label: 'Filler Words Frequency',
        value: '14% Ratio',
        pill: '• Moderate Filler Count',
        pillType: 'amber',
      },
    ],
  },

  leadership: {
    category: 'LEADERSHIP',
    title: 'Leadership Alignment Metric',
    score: 92,
    statusBadge: '+ Exceptional',
    satellites: [
      {
        position: 'top',
        icon: <Star className="w-3.5 h-3.5" />,
        label: 'STAR Structuring',
        value: '92%',
        sublabel: 'Strong Framework',
      },
      {
        position: 'right',
        icon: <Shield className="w-3.5 h-3.5" />,
        label: 'Emotional Control',
        value: '88%',
        sublabel: '• High Composure',
        isAmber: false,
      },
      {
        position: 'left',
        icon: <Users className="w-3.5 h-3.5" />,
        label: 'Team Influence',
        value: 'Decisive',
        sublabel: 'High Impact',
      },
    ],
    feedbackText:
      'Demonstrates outstanding situational leadership and structured STAR framing. Successfully balances decisive decision-making with empathy under high-complexity behavioral scenarios.',
    bottomCards: [
      {
        label: 'STAR Structuring',
        value: '92% Match',
        pill: 'Strong Framework',
        pillType: 'success',
      },
      {
        label: 'Emotional Control',
        value: '88% Ratio',
        pill: '• High Composure',
        pillType: 'success',
      },
    ],
  },

  readiness: {
    category: 'INTERVIEW READINESS',
    title: 'Interview Readiness Score',
    score: 89,
    statusBadge: '+ Top 10% Tier',
    satellites: [
      {
        position: 'top',
        icon: <Timer className="w-3.5 h-3.5" />,
        label: 'Stress Recovery',
        value: '1.2 Sec',
        sublabel: 'Rapid Adaptability',
      },
      {
        position: 'right',
        icon: <Cpu className="w-3.5 h-3.5" />,
        label: 'Technical Depth',
        value: '94%',
        sublabel: '• Placement Ready',
        isAmber: false,
      },
      {
        position: 'left',
        icon: <CheckCircle className="w-3.5 h-3.5" />,
        label: 'Situational EQ',
        value: 'Top Tier',
        sublabel: 'Composure',
      },
    ],
    feedbackText:
      'Candidate ranks in the top tier for enterprise placement interviews. High composure and rapid question synthesis. Minor tuning recommended on long technical transitions.',
    bottomCards: [
      {
        label: 'Stress Recovery',
        value: '1.2 Sec',
        pill: 'Rapid Adaptability',
        pillType: 'success',
      },
      {
        label: 'Technical Depth',
        value: '94% Accuracy',
        pill: '• Placement Ready',
        pillType: 'success',
      },
    ],
  },

  recommendations: {
    category: 'ACTIONABLE GUIDANCE',
    title: 'Action Plan Readiness',
    score: 96,
    statusBadge: '+ Action Plan Active',
    satellites: [
      {
        position: 'top',
        icon: <Target className="w-3.5 h-3.5" />,
        label: 'Primary Focus',
        value: 'Pacing',
        sublabel: 'Optimal Control',
      },
      {
        position: 'right',
        icon: <BarChart2 className="w-3.5 h-3.5" />,
        label: 'STAR Framing',
        value: 'Quantify',
        sublabel: '• Add Metrics',
        isAmber: true,
      },
      {
        position: 'left',
        icon: <Compass className="w-3.5 h-3.5" />,
        label: 'Improvement Steps',
        value: 'Active',
        sublabel: 'High Alignment',
      },
    ],
    feedbackText:
      'Recommended Action Path: 1. Apply deliberate 1-second pauses before technical shifts. 2. Explicitly attach numeric metrics (e.g. % efficiency gained) to behavioral STAR results.',
    bottomCards: [
      {
        label: 'Primary Focus',
        value: 'Pacing Control',
        pill: 'PRIMARY PLACEMENT GAP',
        pillType: 'amber',
      },
      {
        label: 'STAR Framing',
        value: 'Quantify Impact',
        pill: '• Add Metrics',
        pillType: 'success',
      },
    ],
  },
};

const METRIC_ITEMS: MetricItemData[] = [
  {
    key: 'communication',
    title: 'Communication Score Check',
    desc: 'filler density; average pacing, tone balance.',
    icon: <MessageSquare className="w-4 h-4" />,
  },
  {
    key: 'leadership',
    title: 'Leadership Alignment Metric',
    desc: 'STAR formulation, emotional control.',
    icon: <User className="w-4 h-4" />,
  },
  {
    key: 'readiness',
    title: 'Interview Readiness Score',
    desc: 'situational EQ under stress, consistency.',
    icon: <Mic className="w-4 h-4" />,
  },
  {
    key: 'recommendations',
    title: 'Actionable Direct Guides',
    desc: 'tailored step-by-step custom improvement formulas.',
    icon: <FileText className="w-4 h-4" />,
  },
];

// ─── 3D Orbital Speedometer Gauge & Glass Satellites (STATIONARY CONTAINER) ───

function OrbitalSpeedometer({
  score,
  satellites,
}: {
  score: number;
  satellites: [SatelliteMetric, SatelliteMetric, SatelliteMetric];
}) {
  const { animated, progress } = React.useContext(PanelAnimContext);
  const currentScore = progress * score;

  // Prominent center dial dimensions (slightly larger for clear visual dominance)
  const dialRadius = 74;
  const cx = 200;
  const cy = 138;
  const startAngle = 135;
  const sweep = 270;
  const pathLength = 2 * Math.PI * dialRadius * (sweep / 360);

  function polar(deg: number, r: number) {
    const rad = ((deg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }

  function arc(start: number, s: number, r: number) {
    const st = polar(start, r);
    const en = polar(start + s, r);
    return `M ${st.x} ${st.y} A ${r} ${r} 0 ${s > 180 ? 1 : 0} 1 ${en.x} ${en.y}`;
  }

  const strokeOffset = animated
    ? pathLength * (1 - score / 100)
    : pathLength;

  const topSat = satellites[0];
  const rightSat = satellites[1];
  const leftSat = satellites[2];

  return (
    <div className="relative w-full max-w-[460px] h-[270px] mx-auto flex items-center justify-center select-none shrink-0 overflow-visible">
      {/* Background SVG with concentric metallic orbital rings & connecting nodes */}
      <svg
        viewBox="0 0 400 270"
        className="w-full h-full absolute inset-0 overflow-visible"
      >
        <defs>
          <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#C99757" />
            <stop offset="40%" stopColor="#E6C687" />
            <stop offset="80%" stopColor="#B87B38" />
            <stop offset="100%" stopColor="#8A5525" />
          </linearGradient>

          <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E2D4C0" stopOpacity="0.8" />
            <stop offset="50%" stopColor="#C8A27A" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#E8DEC8" stopOpacity="0.6" />
          </linearGradient>

          <filter id="goldGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>

          <radialGradient id="centerDialBg" cx="45%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="70%" stopColor="#F9F6F0" />
            <stop offset="100%" stopColor="#ECE3D4" />
          </radialGradient>
        </defs>

        {/* Outer Orbit Ellipse (Stationary) */}
        <ellipse
          cx={cx}
          cy={cy}
          rx="172"
          ry="105"
          fill="none"
          stroke="url(#ringGrad)"
          strokeWidth="1.5"
          strokeDasharray="4 4"
          opacity="0.75"
        />

        {/* Inner Orbit Circle with Gold Sheen (Stationary) */}
        <ellipse
          cx={cx}
          cy={cy}
          rx="138"
          ry="84"
          fill="none"
          stroke="url(#goldGrad)"
          strokeWidth="1.8"
          opacity="0.85"
        />

        {/* Golden connecting nodal beads */}
        <circle cx={cx} cy={cy - 84} r="3.5" fill="#C99757" filter="url(#goldGlow)" />
        <circle cx={cx + 120} cy={cy + 42} r="3.5" fill="#C99757" filter="url(#goldGlow)" />
        <circle cx={cx - 120} cy={cy + 42} r="3.5" fill="#C99757" filter="url(#goldGlow)" />
        <circle cx={cx + 162} cy={cy - 18} r="2.5" fill="#C99757" opacity="0.6" />
        <circle cx={cx - 162} cy={cy - 18} r="2.5" fill="#C99757" opacity="0.6" />

        {/* Central Dial Pedestal & 3D Glass Layers (Prominent) */}
        <g transform={`translate(${cx}, ${cy})`}>
          <circle cx="0" cy="4" r={dialRadius + 8} fill="#8A5525" opacity="0.06" filter="url(#goldGlow)" />

          {/* Outer Gold Rim */}
          <circle
            cx="0"
            cy="0"
            r={dialRadius + 4}
            fill="none"
            stroke="url(#goldGrad)"
            strokeWidth="2.2"
            opacity="0.9"
          />

          {/* Inner Pedestal Fill */}
          <circle
            cx="0"
            cy="0"
            r={dialRadius}
            fill="url(#centerDialBg)"
            stroke="#E8E2D5"
            strokeWidth="2"
          />

          {/* Stationary Gauge Track */}
          <path
            d={arc(startAngle, sweep, dialRadius - 9)}
            fill="none"
            stroke="#ECE5D8"
            strokeWidth="10"
            strokeLinecap="round"
            transform={`translate(${-cx}, ${-cy})`}
          />

          {/* Animated Golden Speedometer Stroke */}
          <path
            d={arc(startAngle, sweep, dialRadius - 9)}
            fill="none"
            stroke="url(#goldGrad)"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={`${pathLength} ${pathLength}`}
            style={{
              strokeDashoffset: strokeOffset,
              transition: 'stroke-dashoffset 1.5s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            filter="url(#goldGlow)"
            transform={`translate(${-cx}, ${-cy})`}
          />

          {/* Center Glass Reflection Gloss Highlight */}
          <path
            d={`M ${-dialRadius + 14} 0 A ${dialRadius - 14} ${dialRadius - 14} 0 0 1 ${dialRadius - 14} 0 Z`}
            fill="white"
            opacity="0.35"
          />

          {/* Center Large Score Number */}
          <text
            x="0"
            y="-3"
            textAnchor="middle"
            dominantBaseline="middle"
            fill="#171411"
            fontFamily="'Playfair Display', Georgia, serif"
            fontWeight="900"
            fontSize="48"
            className="select-none tracking-tight"
          >
            {Math.round(currentScore)}
          </text>

          {/* /100 Subtitle */}
          <text
            x="0"
            y="26"
            textAnchor="middle"
            dominantBaseline="middle"
            fill="#5A534B"
            fontFamily="'Inter', sans-serif"
            fontWeight="700"
            fontSize="11.5"
            className="select-none"
          >
            /100
          </text>
        </g>
      </svg>

      {/* ── SATELLITE 1: TOP (12 o'clock) ── */}
      <div
        className="absolute top-[-10px] sm:top-0 left-1/2 -translate-x-1/2 w-[86px] h-[86px] sm:w-[106px] sm:h-[106px] rounded-full bg-white/90 backdrop-blur-md border border-[#E2D8C7] shadow-[0_10px_24px_rgba(80,55,30,0.09)] flex flex-col items-center justify-center p-1.5 sm:p-2 text-center"
        style={{ zIndex: 10 }}
      >
        <div className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5 rounded-full bg-[#F4EFE6] border border-[#D8CBB7] flex items-center justify-center text-[#8A5525] mb-0.5 shrink-0">
          {topSat.icon}
        </div>
        <span className="text-[6.5px] sm:text-[8px] font-extrabold text-[#5A534B] uppercase tracking-tight sm:tracking-wider leading-[1.15] max-w-[66px] sm:max-w-none text-center break-words">
          {topSat.label}
        </span>
        <span className="text-[11px] sm:text-[13px] font-black text-[#171411] font-serif leading-tight mt-0.5 max-w-[72px] sm:max-w-none text-center break-words">
          <AnimatedValue raw={topSat.value} />
        </span>
        <span className="text-[6.5px] sm:text-[7.5px] font-bold text-[#8A5525] leading-[1.15] mt-0.5 max-w-[66px] sm:max-w-none text-center break-words">
          {topSat.sublabel}
        </span>
      </div>

      {/* ── SATELLITE 2: RIGHT (4 o'clock) ── */}
      <div
        className="absolute right-[-4px] sm:right-1 top-[106px] sm:top-[102px] w-[88px] h-[88px] sm:w-[112px] sm:h-[112px] rounded-full bg-white/90 backdrop-blur-md border border-[#E2D8C7] shadow-[0_10px_24px_rgba(80,55,30,0.09)] flex flex-col items-center justify-center p-1.5 sm:p-2 text-center"
        style={{ zIndex: 10 }}
      >
        <div className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5 rounded-full bg-[#F4EFE6] border border-[#D8CBB7] flex items-center justify-center text-[#8A5525] mb-0.5 shrink-0">
          {rightSat.icon}
        </div>
        <span className="text-[6.5px] sm:text-[8px] font-extrabold text-[#5A534B] leading-[1.15] px-0.5 max-w-[70px] sm:max-w-none text-center break-words">
          {rightSat.label}
        </span>
        <span className="text-[11px] sm:text-[13.5px] font-black text-[#171411] font-serif leading-tight my-0.5 max-w-[72px] sm:max-w-none text-center break-words">
          <AnimatedValue raw={rightSat.value} />
        </span>
        <span
          className={`text-[6px] sm:text-[7.5px] font-extrabold px-1.5 py-0.5 rounded-[6px] sm:rounded-full leading-[1.1] max-w-[62px] sm:max-w-none inline-block text-center break-words ${
            rightSat.isAmber
              ? 'text-[#C07000] bg-[#FEF3C7] border border-[#FDE68A]'
              : 'text-[#8A5525] bg-[#E8E2D5] border border-[#D8D3C9]'
          }`}
        >
          {rightSat.sublabel}
        </span>
      </div>

      {/* ── SATELLITE 3: LEFT (8 o'clock) ── */}
      <div
        className="absolute left-[-4px] sm:left-1 top-[106px] sm:top-[102px] w-[86px] h-[86px] sm:w-[106px] sm:h-[106px] rounded-full bg-white/90 backdrop-blur-md border border-[#E2D8C7] shadow-[0_10px_24px_rgba(80,55,30,0.09)] flex flex-col items-center justify-center p-1.5 sm:p-2 text-center"
        style={{ zIndex: 10 }}
      >
        <div className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5 rounded-full bg-[#F4EFE6] border border-[#D8CBB7] flex items-center justify-center text-[#8A5525] mb-0.5 shrink-0">
          {leftSat.icon}
        </div>
        <span className="text-[6.5px] sm:text-[8px] font-extrabold text-[#5A534B] uppercase tracking-tight sm:tracking-wider leading-[1.15] max-w-[68px] sm:max-w-none text-center break-words">
          {leftSat.label}
        </span>
        <span className="text-[9.5px] sm:text-[12px] font-black text-[#171411] font-serif leading-tight my-0.5 max-w-[70px] sm:max-w-none text-center break-words tracking-tight sm:tracking-normal">
          <AnimatedValue raw={leftSat.value} />
        </span>
        <span className="text-[6.5px] sm:text-[7.5px] font-bold text-[#8A5525] leading-[1.15] max-w-[66px] sm:max-w-none text-center break-words">
          {leftSat.sublabel}
        </span>
      </div>
    </div>
  );
}

// ─── Bottom support card ──────────────────────────────────────────────────────

function BottomCard({ data }: { data: BottomCardData }) {
  return (
    <div className="flex-1 min-w-0 p-3 rounded-[16px] bg-[#FBFAF7] border border-[#D8D3C9] flex flex-col justify-between shadow-[0_4px_12px_rgba(80,55,30,0.03)]">
      <span
        className="text-[10px] font-extrabold text-[#5A534B] leading-tight uppercase tracking-wider whitespace-normal break-words"
        style={{ fontFamily: "'Inter', sans-serif" }}
      >
        {data.label}
      </span>
      <span
        className="text-[18px] sm:text-[20px] font-black text-[#171411] leading-tight font-serif my-0.5"
      >
        <AnimatedValue raw={data.value} />
      </span>
      <span
        className={`self-start text-[9px] font-extrabold tracking-wide px-2 py-0.5 rounded-full border leading-tight ${
          data.pillType === 'amber'
            ? 'bg-[#FEF3C7] text-[#C07000] border-[#FDE68A]'
            : 'bg-[#E8E2D5] text-[#5A3D28] border-[#D8D3C9]'
        }`}
        style={{ fontFamily: "'Inter', sans-serif" }}
      >
        {data.pill}
      </span>
    </div>
  );
}

// ─── Waveform Icon ────────────────────────────────────────────────────────────

function WaveformIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" className="shrink-0">
      <rect x="0" y="6" width="2" height="4" rx="1" fill="#8A5525" />
      <rect x="3.5" y="3" width="2" height="10" rx="1" fill="#8A5525" />
      <rect x="7" y="1" width="2" height="14" rx="1" fill="#8A5525" />
      <rect x="10.5" y="3" width="2" height="10" rx="1" fill="#8A5525" />
      <rect x="14" y="6" width="2" height="4" rx="1" fill="#8A5525" />
    </svg>
  );
}

// ─── THE ONE UNIFIED METRIC DETAIL PANEL (STABLE & PROPORTIONAL) ─────────────

export function CareerDNAMetricDetailPanel({
  config,
  activeTab,
}: {
  config: PanelConfig;
  activeTab?: CareerDNATabKey;
}) {
  const reduced = prefersReducedMotion();
  const [animated, setAnimated] = useState(reduced);
  const [progress, setProgress] = useState(reduced ? 1 : 0);
  const rafRef = useRef<number | null>(null);

  // Exact 2-phase reset + smooth 1.5s ease-out animation on every tab change
  useEffect(() => {
    if (reduced) {
      setAnimated(true);
      setProgress(1);
      return;
    }

    setAnimated(false);
    setProgress(0);

    let startTs: number | null = null;
    const duration = 1500; // 1.5s smooth duration

    const frameId1 = requestAnimationFrame(() => {
      const frameId2 = requestAnimationFrame(() => {
        setAnimated(true);

        const tick = (ts: number) => {
          if (startTs === null) startTs = ts;
          const elapsed = Math.min((ts - startTs) / duration, 1);
          const eased = 1 - Math.pow(1 - elapsed, 3.5);
          setProgress(eased);
          if (elapsed < 1) {
            rafRef.current = requestAnimationFrame(tick);
          } else {
            setProgress(1);
          }
        };

        rafRef.current = requestAnimationFrame(tick);
      });

      return () => cancelAnimationFrame(frameId2);
    });

    return () => {
      cancelAnimationFrame(frameId1);
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [config.score, config.category, activeTab, reduced]);

  return (
    <PanelAnimContext.Provider value={{ animated, progress }}>
      <div className="w-full h-full flex flex-col justify-between select-none">
        {/* Header: Category & Title & Status Pill */}
        <div className="flex flex-col mb-1 shrink-0">
          <p
            className="text-[10.5px] font-extrabold tracking-[0.14em] text-[#8A5525] uppercase mb-1"
            style={{ fontFamily: "'Inter', sans-serif" }}
          >
            {config.category}
          </p>
          <h3
            className="text-[24px] sm:text-[28px] font-black text-[#171411] leading-tight tracking-tight mb-1.5"
            style={{ fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 900 }}
          >
            {config.title}
          </h3>
          <span
            className="self-start inline-block text-[10.5px] font-extrabold tracking-[0.04em] px-3 py-0.5 rounded-full bg-[#E8E2D5] text-[#5A3D28] border border-[#D8D3C9]"
            style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800 }}
          >
            {config.statusBadge}
          </span>
        </div>

        {/* Central Orbital 3D Speedometer with Floating Glass Satellites */}
        <OrbitalSpeedometer
          score={config.score}
          satellites={config.satellites}
        />

        {/* Bottom Section Divider */}
        <div className="border-t border-[#E8E2D5] my-2.5 shrink-0" />

        {/* BOTTOM SECTION: 2 Boxes ABOVE, Full Width Tone Analysis Feedback BELOW */}
        <div className="flex flex-col gap-2.5 shrink-0">
          {/* 1. Two Supporting Metric Information Boxes ABOVE */}
          <div className="grid grid-cols-2 gap-3 w-full">
            <BottomCard data={config.bottomCards[0]} />
            <BottomCard data={config.bottomCards[1]} />
          </div>

          {/* 2. Tone Analysis Feedback BELOW (Full available width, complete readability) */}
          <div className="w-full pt-1">
            <div className="flex items-center gap-1.5 mb-1">
              <WaveformIcon />
              <span
                className="text-[10px] font-extrabold tracking-[0.13em] text-[#8A5525] uppercase"
                style={{ fontFamily: "'Inter', sans-serif" }}
              >
                TONE ANALYSIS FEEDBACK
              </span>
            </div>
            <p
              className="text-[12px] font-bold text-[#171411] leading-[1.55] whitespace-normal"
              style={{ fontFamily: "'Inter', sans-serif" }}
            >
              {config.feedbackText}
            </p>
          </div>
        </div>
      </div>
    </PanelAnimContext.Provider>
  );
}

// ─── CareerDNAInsightPanel ────────────────────────────────────────────────────

export function CareerDNAInsightPanel({
  activeTab,
}: {
  tabData?: unknown;
  activeTab: CareerDNATabKey;
}) {
  return (
    <CareerDNAMetricDetailPanel
      key={activeTab}
      activeTab={activeTab}
      config={PANEL_CONFIGS[activeTab]}
    />
  );
}

// ─── CareerDNAMetricItem ──────────────────────────────────────────────────────

export function CareerDNAMetricItem({
  item,
  isActive,
  onClick,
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
          ? 'bg-[#E8E2D5] text-[#171411] border-[#8B6B4A] shadow-[0_4px_16px_rgba(80,55,30,0.08)] -translate-y-0.5'
          : 'bg-[#FBFAF7] hover:bg-[#F2ECE1] text-[#171411] border-[#D8D3C9] hover:border-[#8B6B4A]/50 hover:-translate-y-0.5 hover:shadow-xs'
      }`}
    >
      <div className="flex items-center gap-3.5">
        <div
          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-transform duration-300 ${
            isActive
              ? 'bg-[#8B6B4A] text-white scale-105 shadow-xs'
              : 'bg-[#F2ECE1] text-[#8B6B4A] border border-[#D8D3C9]'
          }`}
        >
          {item.icon}
        </div>
        <div className="space-y-1">
          <p
            className="text-[14.5px] font-black text-[#171411] leading-tight font-['Inter',sans-serif]"
            style={{ fontFamily: "'Inter', sans-serif", fontWeight: 900, color: '#171411' }}
          >
            {item.title}
          </p>
          <p
            className="text-[12px] text-[#4A453E] font-bold font-['Inter',sans-serif] leading-tight"
            style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, color: '#4A453E' }}
          >
            {item.desc}
          </p>
        </div>
      </div>
      <ChevronRight
        className={`w-4 h-4 shrink-0 transition-transform duration-300 ${
          isActive ? 'text-[#8B6B4A] translate-x-1' : 'text-[#5A534B]/60'
        }`}
      />
    </button>
  );
}

// ─── CareerDNANavigation ──────────────────────────────────────────────────────

export function CareerDNANavigation({
  activeTab,
  onSelectTab,
}: {
  activeTab: CareerDNATabKey;
  onSelectTab: (tab: CareerDNATabKey) => void;
  onStart?: () => void;
}) {
  return (
    <div className="space-y-5 text-left flex flex-col justify-between">
      <div>
        <span
          className="text-xs font-extrabold tracking-[0.1em] text-[#8A5525] uppercase bg-[#E8E2D5] border border-[rgba(80,55,30,0.18)] px-4 py-1.5 rounded-full inline-block mb-3.5"
          style={{ fontFamily: "'Inter', sans-serif", fontWeight: 800, letterSpacing: '0.1em' }}
        >
          EXPLORE THE INTELLIGENCE REPORT
        </span>

        <div className="space-y-3">
          <h2
            className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-[#171411] leading-[1.22]"
            style={{ fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 900 }}
          >
            <span>The </span>
            <span className="text-[#8A5525]" style={{ fontWeight: 900, color: '#8A5525' }}>
              Career DNA
            </span>
            <br />
            <span>Report</span>
          </h2>

          <p
            className="text-[#171411] text-base sm:text-[16px] leading-[1.52] tracking-normal font-bold"
            style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, color: '#171411' }}
          >
            Click the metric tabs on the left to interact with the detailed
            employability intelligence provided for every candidate evaluated.
          </p>
        </div>

        <div className="space-y-3 pt-3">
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
    </div>
  );
}

// ─── CareerDNAWorkspace (FIXED DIMENSIONS & STATIONARY) ───────────────────────

export function CareerDNAWorkspace({ activeTab }: { activeTab: CareerDNATabKey }) {
  return (
    <div className="w-full bg-[#FBFAF7] rounded-[28px] border border-[#D8D3C9] p-6 sm:p-7 shadow-[0_24px_60px_rgba(80,55,30,0.06)] min-h-[580px] lg:h-[580px] flex flex-col justify-between">
      <CareerDNAInsightPanel activeTab={activeTab} />
    </div>
  );
}

// ─── CareerDNASection root ────────────────────────────────────────────────────

export function CareerDNASection({ onStart }: { onStart?: () => void }) {
  const [activeTab, setActiveTab] = useState<CareerDNATabKey>('communication');

  return (
    <section
      id="report-showcase"
      className="pb-24 pt-12 bg-[#F4F1EA] border-t border-[#D8D3C9] relative overflow-hidden"
    >
      <div className="max-w-[1280px] xl:max-w-[1320px] mx-auto px-6 lg:px-10 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Column: Metric Navigation (Ends naturally after 4th card) */}
          <div className="lg:col-span-5 flex flex-col justify-between">
            <CareerDNANavigation
              activeTab={activeTab}
              onSelectTab={(tab) => setActiveTab(tab)}
              onStart={onStart}
            />
          </div>

          {/* Right Column: Stationary 3D Orbital Intelligence Dashboard */}
          <div className="lg:col-span-7 flex flex-col justify-start">
            <CareerDNAWorkspace activeTab={activeTab} />
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Legacy stub ──────────────────────────────────────────────────────────────
export function CareerDNAReportPreview() { return null; }

export default CareerDNASection;
