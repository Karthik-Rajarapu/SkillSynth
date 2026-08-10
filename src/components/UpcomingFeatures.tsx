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

import publicSpeakingImg from '../assets/images/public_speaking_lab_scene.png';
import groupDiscussionImg from '../assets/images/group_discussion_arena_scene.png';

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
      className="py-16 sm:py-20 lg:py-24 bg-[#F5EFEB] border-t border-[#E5DDD0] relative overflow-hidden transition-colors duration-500"
    >
      {/* Soft Ambient Warm Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] max-w-[1300px] h-[550px] bg-gradient-to-b from-[#EFE5D5]/60 via-[#E8DCC8]/30 to-transparent rounded-full blur-3xl pointer-events-none -z-0" />

      <div className="max-w-[1400px] mx-auto px-6 lg:px-12 relative z-10">
        
        {/* Section Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="text-center max-w-2xl mx-auto mb-12 sm:mb-16 space-y-3.5"
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#EBE0CF] border border-[#DDD3BF] text-[#8C5D35] text-xs font-semibold uppercase tracking-wider shadow-2xs">
            <span>✦</span>
            <span>UPCOMING FEATURES</span>
          </div>

          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#2C241D] tracking-tight font-['Playfair_Display',serif] flex items-center justify-center gap-3">
            <span>Upcoming Features</span>
          </h2>

          <p className="text-[#6F6255] text-base md:text-lg font-normal font-['Inter',sans-serif]">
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
            className={`bg-[#FAF7F2] rounded-[32px] border border-[#E5DDD0] p-8 sm:p-9 lg:p-10 transition-all duration-500 ease-out flex flex-col justify-between relative overflow-hidden group ${
              hoveredCard === 1 
                ? 'shadow-[0_25px_60px_rgba(78,59,44,0.1)] border-[#8C5D35]/40 -translate-y-1' 
                : 'shadow-[0_15px_45px_rgba(78,59,44,0.04)]'
            }`}
          >
            <div className="flex flex-col md:flex-row items-stretch justify-between gap-6 lg:gap-8 h-full">
              
              {/* Card 1 Left Content Area (~60% width) */}
              <div className="w-full md:w-[60%] flex flex-col justify-between h-full space-y-5 text-left">
                
                <div className="space-y-4">
                  {/* Circular Icon Badge */}
                  <div className="w-11 h-11 rounded-full bg-[#EBE0CF] border border-[#DDD3BF] flex items-center justify-center text-[#8C5D35] shadow-2xs shrink-0">
                    <Mic className="w-5 h-5" />
                  </div>

                  {/* Title & Subtitle */}
                  <div>
                    <h3 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#2C241D] font-['Playfair_Display',serif] leading-tight">
                      Public Speaking Lab
                    </h3>
                    <p className="text-sm font-serif font-semibold text-[#8C5D35] mt-1">
                      Build confidence. Speak with impact.
                    </p>
                  </div>

                  {/* Description */}
                  <p className="text-[#574C43] text-xs sm:text-sm leading-relaxed font-['Inter',sans-serif]">
                    Master the art of public speaking through AI-powered speech practice, structured presentations, storytelling challenges, audience simulations, and personalized feedback. Track your improvement across confidence, delivery, clarity, structure, persuasion, and stage presence.
                  </p>
                </div>

                {/* Highlights List */}
                <div className="space-y-2.5 pt-1">
                  <p className="text-xs font-bold text-[#2C241D] uppercase tracking-wider">
                    HIGHLIGHTS
                  </p>
                  <div className="flex flex-col gap-2">
                    {card1Highlights.map((item, idx) => {
                      const IconComp = item.icon;
                      return (
                        <div key={idx} className="flex items-center gap-2.5 text-xs sm:text-sm text-[#4E3B2C] font-medium">
                          <span className="w-6 h-6 rounded-full bg-[#EBE0CF] border border-[#DDD3BF] flex items-center justify-center text-[#8C5D35] shrink-0">
                            <IconComp className="w-3.5 h-3.5" />
                          </span>
                          <span className="whitespace-nowrap">{item.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Coming Soon Button */}
                <div className="pt-2">
                  <div className="inline-flex items-center gap-2 px-4.5 py-2 rounded-full bg-[#EBE0CF] border border-[#DDD3BF] text-[#2C241D] text-xs font-bold shadow-2xs group-hover:bg-[#DFD4BF] transition-colors">
                    <Star className="w-3.5 h-3.5 fill-[#8C5D35] text-[#8C5D35]" />
                    <span>Coming Soon</span>
                  </div>
                </div>

              </div>

              {/* Card 1 Right Image Visual Area (~40% width, ~65% height centered) */}
              <div className="w-full md:w-[40%] flex items-center justify-center h-full my-auto shrink-0 py-2">
                <div className="relative w-full max-w-[310px] sm:max-w-[340px] aspect-[3.6/4.8] rounded-3xl overflow-hidden border border-[#E5DDD0]/80 shadow-xs group-hover:scale-[1.01] transition-transform duration-500">
                  <img 
                    src={publicSpeakingImg} 
                    alt="Public Speaking Lab AI Simulation" 
                    className="w-full h-full object-cover rounded-3xl opacity-95"
                  />
                  {/* Soft atmospheric gradient overlay at bottom to smoothly blend into card */}
                  <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#FAF7F2] via-[#FAF7F2]/50 to-transparent pointer-events-none" />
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
            className={`bg-[#FAF7F2] rounded-[32px] border border-[#E5DDD0] p-8 sm:p-9 lg:p-10 transition-all duration-500 ease-out flex flex-col justify-between relative overflow-hidden group ${
              hoveredCard === 2 
                ? 'shadow-[0_25px_60px_rgba(78,59,44,0.1)] border-[#8C5D35]/40 -translate-y-1' 
                : 'shadow-[0_15px_45px_rgba(78,59,44,0.04)]'
            }`}
          >
            <div className="flex flex-col md:flex-row items-stretch justify-between gap-6 lg:gap-8 h-full">
              
              {/* Card 2 Left Content Area (~60% width) */}
              <div className="w-full md:w-[60%] flex flex-col justify-between h-full space-y-5 text-left">
                
                <div className="space-y-4">
                  {/* Circular Icon Badge */}
                  <div className="w-11 h-11 rounded-full bg-[#EBE0CF] border border-[#DDD3BF] flex items-center justify-center text-[#8C5D35] shadow-2xs shrink-0">
                    <MessageSquare className="w-5 h-5" />
                  </div>

                  {/* Title & Subtitle */}
                  <div>
                    <h3 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#2C241D] font-['Playfair_Display',serif] leading-tight">
                      Group Discussion Arena
                    </h3>
                    <p className="text-sm font-serif font-semibold text-[#8C5D35] mt-1">
                      Think. Collaborate. Lead.
                    </p>
                  </div>

                  {/* Description */}
                  <p className="text-[#574C43] text-xs sm:text-sm leading-relaxed font-['Inter',sans-serif]">
                    Practice real-world Group Discussions in AI-powered simulations designed to improve communication, teamwork, leadership, critical thinking, and problem-solving. Learn how to contribute effectively, influence discussions, and stand out in placement GD rounds.
                  </p>
                </div>

                {/* Highlights List */}
                <div className="space-y-2.5 pt-1">
                  <p className="text-xs font-bold text-[#2C241D] uppercase tracking-wider">
                    HIGHLIGHTS
                  </p>
                  <div className="flex flex-col gap-2">
                    {card2Highlights.map((item, idx) => {
                      const IconComp = item.icon;
                      return (
                        <div key={idx} className="flex items-center gap-2.5 text-xs sm:text-sm text-[#4E3B2C] font-medium">
                          <span className="w-6 h-6 rounded-full bg-[#EBE0CF] border border-[#DDD3BF] flex items-center justify-center text-[#8C5D35] shrink-0">
                            <IconComp className="w-3.5 h-3.5" />
                          </span>
                          <span className="whitespace-nowrap">{item.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Coming Soon Button */}
                <div className="pt-2">
                  <div className="inline-flex items-center gap-2 px-4.5 py-2 rounded-full bg-[#EBE0CF] border border-[#DDD3BF] text-[#2C241D] text-xs font-bold shadow-2xs group-hover:bg-[#DFD4BF] transition-colors">
                    <Star className="w-3.5 h-3.5 fill-[#8C5D35] text-[#8C5D35]" />
                    <span>Coming Soon</span>
                  </div>
                </div>

              </div>

              {/* Card 2 Right Image Visual Area (~40% width, ~65% height centered) */}
              <div className="w-full md:w-[40%] flex items-center justify-center h-full my-auto shrink-0 py-2">
                <div className="relative w-full max-w-[310px] sm:max-w-[340px] aspect-[3.6/4.8] rounded-3xl overflow-hidden border border-[#E5DDD0]/80 shadow-xs group-hover:scale-[1.01] transition-transform duration-500">
                  <img 
                    src={groupDiscussionImg} 
                    alt="Group Discussion Arena AI Simulation" 
                    className="w-full h-full object-cover rounded-3xl opacity-95"
                  />
                  {/* Soft atmospheric gradient overlay at bottom to smoothly blend into card */}
                  <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#FAF7F2] via-[#FAF7F2]/50 to-transparent pointer-events-none" />
                </div>
              </div>

            </div>
          </motion.div>

        </div>

      </div>
    </section>
  );
};
