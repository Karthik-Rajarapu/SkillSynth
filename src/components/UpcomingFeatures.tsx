import React, { useState } from 'react';
import { motion } from 'framer-motion';

import publicSpeakingImg from '../assets/images/public_speaking_lab_scene.png';
import groupDiscussionImg from '../assets/images/group_discussion_arena_scene.png';

export const UpcomingFeatures: React.FC = () => {
  const [hoveredCard, setHoveredCard] = useState<number | null>(null);

  const card1Highlights = [
    { title: "AI Speech Analysis", icon: "⚡" },
    { title: "Presentation Simulator", icon: "🖥️" },
    { title: "Storytelling Challenges", icon: "📖" },
    { title: "Audience Simulation", icon: "👥" },
    { title: "Performance Tracking", icon: "📊" },
    { title: "Public Speaking DNA", icon: "🧬" }
  ];

  const card2Highlights = [
    { title: "AI GD Simulator", icon: "💬" },
    { title: "Team Collaboration Analysis", icon: "👥" },
    { title: "Leadership & Participation Score", icon: "⭐" },
    { title: "Argument & Critical Thinking Evaluation", icon: "⚖️" },
    { title: "Real-Time Feedback", icon: "⚡" },
    { title: "GD Performance Insights", icon: "📊" }
  ];

  return (
    <section 
      id="upcoming-features" 
      className="py-[120px] bg-[#F2EBDC] dark:bg-[#070D1E] border-t border-[#D8CBB7] dark:border-[#1E3563] relative overflow-hidden perspective-1200 transition-colors duration-500"
    >
      {/* Soft Ambient Background Glow */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[90%] max-w-[1300px] h-[550px] bg-gradient-to-b from-[#EBE1CD]/70 dark:from-[#1E3A8A]/50 via-[#DFD4BF]/40 dark:via-[#0B142B]/30 to-transparent rounded-full blur-3xl pointer-events-none -z-0" />

      <div className="max-w-[1400px] mx-auto px-6 lg:px-12 relative z-10">
        
        {/* Section Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="text-center max-w-2xl mx-auto mb-16 space-y-4"
        >
          {/* Small Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#EBE1CD] dark:bg-[#1B2D59] border border-[#D8CBB7] dark:border-[#23396C] text-[#8B5E34] dark:text-[#38BDF8] text-xs font-semibold uppercase tracking-wider shadow-2xs">
            <span>🚀</span>
            <span>UPCOMING FEATURES</span>
          </div>

          {/* Main Heading with Decorative Star Sparkles */}
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#2C241D] dark:text-[#F8FAFC] tracking-tight font-['Playfair_Display',serif] flex items-center justify-center gap-4">
            <span className="text-[#C5A880] dark:text-[#38BDF8] text-2xl font-serif">✦</span>
            <span>Upcoming Features</span>
            <span className="text-[#C5A880] dark:text-[#38BDF8] text-2xl font-serif">✦</span>
          </h2>

          {/* Subtitle */}
          <p className="text-[#6F6255] dark:text-[#94A3B8] text-base md:text-lg font-normal font-['Inter',sans-serif]">
            Powering your future skills with AI-driven practice and real-world simulations.
          </p>
        </motion.div>

        {/* Two Large Feature Cards Side-by-Side */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          
          {/* CARD 1: PUBLIC SPEAKING LAB */}
          <motion.div 
            initial={{ opacity: 0, y: 35 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            onMouseEnter={() => setHoveredCard(1)}
            onMouseLeave={() => setHoveredCard(null)}
            className={`bg-[#FFFDF8] dark:bg-[#111D3B] rounded-[32px] border border-[#D8CBB7] dark:border-[#23396C] p-7 sm:p-9 transition-all duration-500 ease-out flex flex-col justify-between relative overflow-hidden group ${
              hoveredCard === 1 
                ? 'shadow-[0_25px_60px_rgba(78,59,44,0.12)] dark:shadow-[0_25px_60px_rgba(2,12,38,0.7)] border-[#8B5E34]/50 dark:border-[#38BDF8]/60 -translate-y-1.5' 
                : 'shadow-[0_15px_45px_rgba(78,59,44,0.06)] dark:shadow-[0_15px_45px_rgba(2,12,38,0.4)] hover:border-[#8B5E34]/30 dark:hover:border-[#38BDF8]/40'
            }`}
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              
              {/* Card 1 Content (Left Side - ~50% width) */}
              <div className="md:col-span-6 space-y-5 text-left flex flex-col justify-between h-full">
                
                <div className="space-y-4">
                  {/* Header Icon + Title */}
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-full bg-[#EBE1CD] dark:bg-[#1B2D59] border border-[#D8CBB7] dark:border-[#23396C] flex items-center justify-center text-[#8B5E34] dark:text-[#38BDF8] shadow-2xs shrink-0">
                      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 100-6 3 3 0 000 6z" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-2xl sm:text-3xl font-bold text-[#2C241D] dark:text-[#F8FAFC] font-['Playfair_Display',serif]">
                        Public Speaking Lab
                      </h3>
                      <p className="text-sm font-semibold text-[#8B5E34] dark:text-[#38BDF8] font-['Playfair_Display',serif] mt-0.5">
                        Build confidence. Speak with impact.
                      </p>
                    </div>
                  </div>

                  {/* Description */}
                  <p className="text-[#6F6255] dark:text-[#94A3B8] text-xs sm:text-sm leading-relaxed font-['Inter',sans-serif]">
                    Master the art of public speaking through AI-powered speech practice, structured presentations, storytelling challenges, audience simulations, and personalized feedback. Track your improvement across confidence, delivery, clarity, structure, persuasion, and stage presence.
                  </p>
                </div>

                {/* Highlights Header & List */}
                <div className="space-y-3 pt-2">
                  <p className="text-xs font-bold text-[#2C241D] dark:text-[#F8FAFC] uppercase tracking-wider">
                    Highlights
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {card1Highlights.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-xs text-[#4E3B2C] dark:text-[#CBD5E1] font-medium">
                        <span className="w-6 h-6 rounded-full bg-[#EBE1CD] dark:bg-[#1B2D59] border border-[#D8CBB7] dark:border-[#23396C] flex items-center justify-center text-[10px] shrink-0 text-[#8B5E34] dark:text-[#38BDF8]">
                          {item.icon}
                        </span>
                        <span className="truncate">{item.title}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Coming Soon Button */}
                <div className="pt-4">
                  <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#EBE1CD] dark:bg-[#1B2D59] border border-[#D8CBB7] dark:border-[#23396C] text-[#2C241D] dark:text-[#F8FAFC] text-xs font-bold shadow-2xs group-hover:bg-[#DFD4BF] dark:group-hover:bg-[#23396C] transition-colors">
                    <span className="text-[#8B5E34] dark:text-[#38BDF8]">★</span>
                    <span>Coming Soon</span>
                  </div>
                </div>

              </div>

              {/* Card 1 Visual Scene Showcase (Right Side - ~50% width) */}
              <div className="md:col-span-6 relative w-full h-[320px] sm:h-[380px] rounded-2xl overflow-hidden border border-[#D8CBB7]/70 dark:border-[#23396C] shadow-xs group-hover:scale-[1.01] transition-transform duration-500">
                <img 
                  src={publicSpeakingImg} 
                  alt="Public Speaking Lab AI Simulation" 
                  className="w-full h-full object-cover rounded-2xl opacity-90 dark:opacity-80"
                />
                {/* Soft atmospheric gradient overlay at bottom to smoothly blend into card */}
                <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#FFFDF8] dark:from-[#111D3B] via-[#FFFDF8]/60 dark:via-[#111D3B]/60 to-transparent pointer-events-none" />
              </div>

            </div>
          </motion.div>

          {/* CARD 2: GROUP DISCUSSION ARENA */}
          <motion.div 
            initial={{ opacity: 0, y: 35 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.8, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            onMouseEnter={() => setHoveredCard(2)}
            onMouseLeave={() => setHoveredCard(null)}
            className={`bg-[#FFFDF8] dark:bg-[#111D3B] rounded-[32px] border border-[#D8CBB7] dark:border-[#23396C] p-7 sm:p-9 transition-all duration-500 ease-out flex flex-col justify-between relative overflow-hidden group ${
              hoveredCard === 2 
                ? 'shadow-[0_25px_60px_rgba(78,59,44,0.12)] dark:shadow-[0_25px_60px_rgba(2,12,38,0.7)] border-[#8B5E34]/50 dark:border-[#38BDF8]/60 -translate-y-1.5' 
                : 'shadow-[0_15px_45px_rgba(78,59,44,0.06)] dark:shadow-[0_15px_45px_rgba(2,12,38,0.4)] hover:border-[#8B5E34]/30 dark:hover:border-[#38BDF8]/40'
            }`}
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              
              {/* Card 2 Content (Left Side - ~50% width) */}
              <div className="md:col-span-6 space-y-5 text-left flex flex-col justify-between h-full">
                
                <div className="space-y-4">
                  {/* Header Icon + Title */}
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-full bg-[#EBE1CD] dark:bg-[#1B2D59] border border-[#D8CBB7] dark:border-[#23396C] flex items-center justify-center text-[#8B5E34] dark:text-[#38BDF8] shadow-2xs shrink-0">
                      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H7a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-2xl sm:text-3xl font-bold text-[#2C241D] dark:text-[#F8FAFC] font-['Playfair_Display',serif]">
                        Group Discussion Arena
                      </h3>
                      <p className="text-sm font-semibold text-[#8B5E34] dark:text-[#38BDF8] font-['Playfair_Display',serif] mt-0.5">
                        Think. Collaborate. Lead.
                      </p>
                    </div>
                  </div>

                  {/* Description */}
                  <p className="text-[#6F6255] dark:text-[#94A3B8] text-xs sm:text-sm leading-relaxed font-['Inter',sans-serif]">
                    Practice real-world Group Discussions in AI-powered simulations designed to improve communication, teamwork, leadership, critical thinking, and problem-solving. Learn how to contribute effectively, influence discussions, and stand out in placement GD rounds.
                  </p>
                </div>

                {/* Highlights Header & List */}
                <div className="space-y-3 pt-2">
                  <p className="text-xs font-bold text-[#2C241D] dark:text-[#F8FAFC] uppercase tracking-wider">
                    Highlights
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {card2Highlights.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-xs text-[#4E3B2C] dark:text-[#CBD5E1] font-medium">
                        <span className="w-6 h-6 rounded-full bg-[#EBE1CD] dark:bg-[#1B2D59] border border-[#D8CBB7] dark:border-[#23396C] flex items-center justify-center text-[10px] shrink-0 text-[#8B5E34] dark:text-[#38BDF8]">
                          {item.icon}
                        </span>
                        <span className="truncate">{item.title}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Coming Soon Button */}
                <div className="pt-4">
                  <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#EBE1CD] dark:bg-[#1B2D59] border border-[#D8CBB7] dark:border-[#23396C] text-[#2C241D] dark:text-[#F8FAFC] text-xs font-bold shadow-2xs group-hover:bg-[#DFD4BF] dark:group-hover:bg-[#23396C] transition-colors">
                    <span className="text-[#8B5E34] dark:text-[#38BDF8]">★</span>
                    <span>Coming Soon</span>
                  </div>
                </div>

              </div>

              {/* Card 2 Visual Scene Showcase (Right Side - ~50% width) */}
              <div className="md:col-span-6 relative w-full h-[320px] sm:h-[380px] rounded-2xl overflow-hidden border border-[#D8CBB7]/70 dark:border-[#23396C] shadow-xs group-hover:scale-[1.01] transition-transform duration-500">
                <img 
                  src={groupDiscussionImg} 
                  alt="Group Discussion Arena AI Simulation" 
                  className="w-full h-full object-cover rounded-2xl opacity-90 dark:opacity-80"
                />
                {/* Soft atmospheric gradient overlay at bottom to smoothly blend into card */}
                <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#FFFDF8] dark:from-[#111D3B] via-[#FFFDF8]/60 dark:via-[#111D3B]/60 to-transparent pointer-events-none" />
              </div>

            </div>
          </motion.div>

        </div>

      </div>
    </section>
  );
};
