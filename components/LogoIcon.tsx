import React from 'react';

export const LogoIcon = ({ className = "w-8 h-8", customLogo = "" }: { className?: string, customLogo?: string }) => {
  if (customLogo) {
    return <img src={customLogo} alt="Logo" className={`${className} object-contain`} />;
  }
  return (
    <svg className={className} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Premium Gradient Definitions */}
      <defs>
        <radialGradient id="faceGradient" cx="50" cy="50" r="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="currentColor" stopOpacity="0.15" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0.02" />
        </radialGradient>
        <linearGradient id="shine" x1="20" y1="20" x2="80" y2="80" gradientUnits="userSpaceOnUse">
          <stop stopColor="white" stopOpacity="0.2" />
          <stop offset="0.5" stopColor="white" stopOpacity="0" />
          <stop offset="1" stopColor="white" stopOpacity="0.05" />
        </linearGradient>
      </defs>

      {/* Main Watch Case Outer Ring */}
      <circle cx="50" cy="50" r="46" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.2" />
      <circle cx="50" cy="50" r="42" stroke="currentColor" strokeWidth="4" />
      
      {/* Inner Watch Face Background */}
      <circle cx="50" cy="50" r="38" fill="url(#faceGradient)" />

      {/* 12-Hour Chrono Markers */}
      <g>
        {[...Array(12)].map((_, i) => (
          <rect
            key={i}
            x="48.5" y="6" width="3" height="8"
            rx="1"
            transform={`rotate(${i * 30} 50 50)`}
            fill="currentColor"
            fillOpacity={i % 3 === 0 ? "1" : "0.3"}
          />
        ))}
      </g>

      {/* Animated Skeleton Gear (The Heartbeat) */}
      <g className="animate-spin-slow">
        <circle cx="50" cy="50" r="14" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 2" strokeOpacity="0.4" />
        {[...Array(8)].map((_, i) => (
          <rect
            key={i}
            x="48" y="34" width="4" height="4"
            rx="1"
            transform={`rotate(${i * 45} 50 50)`}
            fill="currentColor"
            fillOpacity="0.4"
          />
        ))}
      </g>

      {/* The Brand 'W' Chevron - Integrated with center pinion */}
      <path 
        d="M32 44L44 68L50 56L56 68L68 44" 
        stroke="currentColor" 
        strokeWidth="6" 
        strokeLinecap="round" 
        strokeLinejoin="round" 
      />
      
      {/* Center Pinion (Jewel) */}
      <circle cx="50" cy="56" r="3.5" fill="currentColor" />
      <circle cx="50" cy="56" r="1.5" fill="white" fillOpacity="0.5" />

      {/* Sapphire Glass Shine (Lens Reflection) */}
      <path 
        d="M20 30C30 15 60 15 80 30" 
        stroke="url(#shine)" 
        strokeWidth="4" 
        strokeLinecap="round" 
        strokeOpacity="0.6"
      />

      {/* The Crown (Side View stylized as top) */}
      <path 
        d="M42 16L40 10L45 12L50 8L55 12L60 10L58 16H42Z" 
        fill="currentColor" 
      />
    </svg>
  );
};