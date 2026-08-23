import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Mic, 
  Monitor, 
  BookOpen, 
  Target, 
  TrendingUp, 
  Lightbulb, 
  Gamepad2, 
  Users, 
  Star, 
  Scale, 
  Zap, 
  BarChart2,
  MessageSquare
} from 'lucide-react';

const publicSpeakingImg = '/public-speaking-lab.jpg';
const groupDiscussionImg = '/group-discussion-arena.jpg';


export const UpcomingFeatures: React.FC = () => {
  const [hoveredCard, setHoveredCard] = useState<number | null>(null);

  const card1Highlights = [
    { label: "Speech", icon: Mic },
    { label: "Presentation", icon: Monitor },
    { label: "Storytelling", icon: BookOpen },
    { label: "Simulation", icon: Target },
    { label: "Tracking", icon: TrendingUp },
    { label: "Tips", icon: Lightbulb }
  ];

  const card2Highlights = [
    { label: "Simulator", icon: Gamepad2 },
    { label: "Collaboration", icon: Users },
    { label: "Leadership", icon: Star },
    { label: "Argument", icon: Scale },
    { label: "Feedback", icon: Zap },
    { label: "Performance", icon: BarChart2 }
  ];

  return (
    <section 
      id="upcoming-features" 
      className="py-16 sm:py-20 lg:py-24 bg-[#ECE8DF] border-t border-[#D8D3C9] relative overflow-hidden transition-colors duration-500"
    >
      {/* Soft Ambient Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] max-w-[1300px] h-[550px] bg-gradient-to-b from-[#E8E2D5]/50 via-[#F2ECE1]/30 to-transparent rounded-full blur-3xl pointer-events-none -z-0" />

      <div className="max-w-[1280px] xl:max-w-[1320px] mx-auto px-6 lg:px-10 relative z-10">
        
        {/* Section Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="text-center max-w-2xl mx-auto mb-10 sm:mb-12 space-y-3"
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#E8E2D5] border border-[#D8D3C9] text-[#5A3D28] text-xs font-extrabold uppercase tracking-wider shadow-2xs font-['Inter',sans-serif]">
            <span>✦</span>
            <span>UPCOMING FEATURES</span>
          </div>

          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-[#111111] tracking-tight font-['Playfair_Display',serif] leading-[1.22] flex items-center justify-center gap-3">
            <span>Upcoming Features</span>
          </h2>

          <p className="text-[#111827] text-base md:text-lg font-bold font-['Inter',sans-serif] leading-[1.55]">
            Powering your future skills with AI-driven practice and real-world simulations.
          </p>
        </motion.div>

        {/* Two Large Feature Cards Side-by-Side */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          
          {/* CARD 1: PUBLIC SPEAKING LAB */}
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            onMouseEnter={() => setHoveredCard(1)}
            onMouseLeave={() => setHoveredCard(null)}
            className={`bg-[#FBFAF7] rounded-[32px] border border-[#D8D3C9] p-7 sm:p-8 lg:p-9 transition-all duration-500 ease-out flex flex-col justify-between relative overflow-hidden group ${
              hoveredCard === 1 
                ? 'shadow-[0_25px_60px_rgba(23,20,17,0.06)] border-[#8B6B4A]/50 -translate-y-1' 
                : 'shadow-[0_15px_45px_rgba(23,20,17,0.03)]'
            }`}
          >
            <div className="flex flex-col justify-between h-full space-y-6 text-left">
              
              {/* Header: Badge, Title, Subtitle, Description */}
              <div className="space-y-4">
                <div className="w-11 h-11 rounded-full bg-[#F2ECE1] border border-[#D8D3C9] flex items-center justify-center text-[#8B6B4A] shadow-2xs shrink-0 mb-1">
                  <Mic className="w-5 h-5" />
                </div>

                <div className="space-y-2">
                  <h3 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#111111] font-['Playfair_Display',serif] tracking-tight leading-[1.22]">
                    Public Speaking Lab
                  </h3>
                  <p className="text-sm sm:text-[15px] font-bold text-[#8A5525] font-['Playfair_Display',serif] italic leading-[1.45]">
                    Build confidence. Speak with impact.
                  </p>
                </div>

                <p className="text-[#111827] text-xs sm:text-sm font-bold leading-[1.62] font-['Inter',sans-serif] pt-1">
                  Master the art of public speaking through AI-powered speech practice, structured presentations, storytelling challenges, audience simulations, and personalized feedback. Track your improvement across confidence, delivery, clarity, structure, persuasion, and stage presence.
                </p>
              </div>

              {/* Full Uncropped Photo Display */}
              <div className="w-full relative aspect-[3/2] rounded-2xl sm:rounded-3xl overflow-hidden border border-[#D8D3C9]/80 shadow-xs group-hover:scale-[1.01] transition-transform duration-500 bg-[#EFECE6]">
                <img 
                  src={publicSpeakingImg} 
                  alt="Public Speaking Lab AI Simulation" 
                  className="w-full h-full object-cover rounded-2xl sm:rounded-3xl"
                />
              </div>

              {/* Highlights List & Coming Soon */}
              <div className="space-y-4 pt-1">
                <div>
                  <p className="text-xs font-extrabold text-[#111111] uppercase tracking-wider mb-3 font-['Inter',sans-serif]">
                    HIGHLIGHTS
                  </p>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-3.5">
                    {card1Highlights.map((item, idx) => {
                      const IconComp = item.icon;
                      return (
                        <div key={idx} className="flex items-center gap-2.5 text-xs sm:text-sm text-[#111111] font-bold font-['Inter',sans-serif]">
                          <span className="w-6 h-6 rounded-full bg-[#F2ECE1] border border-[#D8D3C9] flex items-center justify-center text-[#8B6B4A] shrink-0">
                            <IconComp className="w-3.5 h-3.5" />
                          </span>
                          <span className="whitespace-nowrap leading-snug">{item.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Coming Soon Button */}
                <div className="pt-2">
                  <div className="inline-flex items-center gap-2 px-4.5 py-2 rounded-full bg-[#E8E2D5] border border-[#D8D3C9] text-[#111111] text-xs font-extrabold font-['Inter',sans-serif] shadow-2xs group-hover:bg-[#DDD6CB] transition-colors">
                    <Star className="w-3.5 h-3.5 fill-[#8A5525] text-[#8A5525]" />
                    <span>Coming Soon</span>
                  </div>
                </div>
              </div>

            </div>
          </motion.div>

          {/* CARD 2: GROUP DISCUSSION ARENA */}
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            onMouseEnter={() => setHoveredCard(2)}
            onMouseLeave={() => setHoveredCard(null)}
            className={`bg-[#FBFAF7] rounded-[32px] border border-[#D8D3C9] p-7 sm:p-8 lg:p-9 transition-all duration-500 ease-out flex flex-col justify-between relative overflow-hidden group ${
              hoveredCard === 2 
                ? 'shadow-[0_25px_60px_rgba(23,20,17,0.06)] border-[#8B6B4A]/50 -translate-y-1' 
                : 'shadow-[0_15px_45px_rgba(23,20,17,0.03)]'
            }`}
          >
            <div className="flex flex-col justify-between h-full space-y-6 text-left">
              
              {/* Header: Badge, Title, Subtitle, Description */}
              <div className="space-y-4">
                <div className="w-11 h-11 rounded-full bg-[#F2ECE1] border border-[#D8D3C9] flex items-center justify-center text-[#8B6B4A] shadow-2xs shrink-0 mb-1">
                  <MessageSquare className="w-5 h-5" />
                </div>

                <div className="space-y-2">
                  <h3 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#111111] font-['Playfair_Display',serif] tracking-tight leading-[1.22]">
                    Group Discussion Arena
                  </h3>
                  <p className="text-sm sm:text-[15px] font-bold text-[#8A5525] font-['Playfair_Display',serif] italic leading-[1.45]">
                    Think. Collaborate. Lead.
                  </p>
                </div>

                <p className="text-[#111827] text-xs sm:text-sm font-bold leading-[1.62] font-['Inter',sans-serif] pt-1">
                  Practice real-world Group Discussions in AI-powered simulations designed to improve communication, teamwork, leadership, critical thinking, and problem-solving. Learn how to contribute effectively, influence discussions, and stand out in placement GD rounds.
                </p>
              </div>

              {/* Full Uncropped Photo Display */}
              <div className="w-full relative aspect-[3/2] rounded-2xl sm:rounded-3xl overflow-hidden border border-[#D8D3C9]/80 shadow-xs group-hover:scale-[1.01] transition-transform duration-500 bg-[#EFECE6]">
                <img 
                  src={groupDiscussionImg} 
                  alt="Group Discussion Arena AI Simulation" 
                  className="w-full h-full object-cover rounded-2xl sm:rounded-3xl"
                />
              </div>

              {/* Highlights List & Coming Soon */}
              <div className="space-y-4 pt-1">
                <div>
                  <p className="text-xs font-extrabold text-[#111111] uppercase tracking-wider mb-3 font-['Inter',sans-serif]">
                    HIGHLIGHTS
                  </p>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-3.5">
                    {card2Highlights.map((item, idx) => {
                      const IconComp = item.icon;
                      return (
                        <div key={idx} className="flex items-center gap-2.5 text-xs sm:text-sm text-[#111111] font-bold font-['Inter',sans-serif]">
                          <span className="w-6 h-6 rounded-full bg-[#F2ECE1] border border-[#D8D3C9] flex items-center justify-center text-[#8B6B4A] shrink-0">
                            <IconComp className="w-3.5 h-3.5" />
                          </span>
                          <span className="whitespace-nowrap leading-snug">{item.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Coming Soon Button */}
                <div className="pt-2">
                  <div className="inline-flex items-center gap-2 px-4.5 py-2 rounded-full bg-[#E8E2D5] border border-[#D8D3C9] text-[#111111] text-xs font-extrabold font-['Inter',sans-serif] shadow-2xs group-hover:bg-[#DDD6CB] transition-colors">
                    <Star className="w-3.5 h-3.5 fill-[#8A5525] text-[#8A5525]" />
                    <span>Coming Soon</span>
                  </div>
                </div>
              </div>

            </div>
          </motion.div>

        </div>

      </div>
    </section>
  );
};
