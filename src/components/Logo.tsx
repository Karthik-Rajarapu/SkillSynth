import React from 'react';

export function Logo({ className = "w-8 h-8", ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <defs>
        <linearGradient id="logo-head-grad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#3ba8f6" />
          <stop offset="100%" stopColor="#1e6ecb" />
        </linearGradient>
        <linearGradient id="logo-collar-top" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#29b6f6" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
        <linearGradient id="logo-collar-left" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
        <linearGradient id="logo-collar-right" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
        <linearGradient id="logo-red-panel" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ff4b4b" />
          <stop offset="100%" stopColor="#bf212d" />
        </linearGradient>
        <linearGradient id="logo-yellow-panel" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffb300" />
          <stop offset="100%" stopColor="#f57c00" />
        </linearGradient>
        <linearGradient id="logo-green-panel-top" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#4caf50" />
          <stop offset="100%" stopColor="#1b5e20" />
        </linearGradient>
        <linearGradient id="logo-green-panel-bottom" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
        
        {/* Inner box gradients */}
        <linearGradient id="logo-box-top" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffeb3b" />
          <stop offset="100%" stopColor="#ffd54f" />
        </linearGradient>
        <linearGradient id="logo-box-left" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#e53935" />
          <stop offset="100%" stopColor="#c62828" />
        </linearGradient>
        <linearGradient id="logo-box-right" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fb8c00" />
          <stop offset="100%" stopColor="#f4511e" />
        </linearGradient>
      </defs>

      {/* Hexagon shadows */}
      <path d="M50 95 L15 75 L15 35 L50 55 L85 35 L85 75 Z" fill="#090d16" />
      <path d="M15 35 L50 15 L85 35 L50 55 Z" fill="#05070a" />
      
      {/* 3D Hexagon panels with rich volumetric color gradients & solid premium fallbacks */}
      <path d="M15 75 L50 95 L50 65 L15 45 Z" fill="#f57c00" style={{ fill: "url(#logo-yellow-panel)" }} />
      <path d="M15 35 L50 55 L50 65 L15 45 Z" fill="#bf212d" style={{ fill: "url(#logo-red-panel)" }} />
      <path d="M85 75 L50 95 L50 65 L85 45 Z" fill="#059669" style={{ fill: "url(#logo-green-panel-bottom)" }} />
      <path d="M85 35 L50 55 L50 65 L85 45 Z" fill="#1b5e20" style={{ fill: "url(#logo-green-panel-top)" }} />
      
      {/* Blue Wings/Collar surrounding the avatar head */}
      <path d="M50 40 L28 27 L50 15 L72 27 Z" fill="#38BDF8" style={{ fill: "url(#logo-collar-top)" }} />
      
      {/* Blue Avatar Head sphere */}
      <circle cx="50" cy="22" r="14" fill="#3B82F6" style={{ fill: "url(#logo-head-grad)" }} />

      {/* Blue Front Lapels of the Collar */}
      <path d="M15 35 L28 27 L50 40 L37 47 Z" fill="#0284C7" style={{ fill: "url(#logo-collar-left)" }} opacity="0.95" />
      <path d="M85 35 L72 27 L50 40 L63 47 Z" fill="#0284C7" style={{ fill: "url(#logo-collar-right)" }} opacity="0.95" />
      
      {/* Small shipping cardboard box nested inside */}
      <g transform="translate(0, -6)">
        <path d="M50 52 L42 57 L50 62 L58 57 Z" fill="#FBBF24" style={{ fill: "url(#logo-box-top)" }} />
        <path d="M42 57 L42 66 L50 71 L50 62 Z" fill="#EF4444" style={{ fill: "url(#logo-box-left)" }} />
        <path d="M58 57 L58 66 L50 71 L50 62 Z" fill="#F59E0B" style={{ fill: "url(#logo-box-right)" }} />
      </g>
    </svg>
  );
}
