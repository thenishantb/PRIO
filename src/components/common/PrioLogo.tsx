import React from 'react';

interface PrioLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  withSubtitle?: boolean;
  animate?: boolean;
  align?: 'center' | 'left';
}

/**
 * Reusable sleek Priority Icon representing the 4 stacked horizontal bars
 * with the signature purple gradient spectrum from the logo.
 */
export function PrioIcon({ className = "w-8 h-8", animate = false }: { className?: string; animate?: boolean }) {
  return (
    <svg 
      className={`${className} ${animate ? 'animate-pulse' : ''}`}
      viewBox="0 0 36 36" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Top bar (Deep Purple) */}
      <rect x="0" y="2" width="34" height="5.5" rx="2.75" fill="#7C3AED" />
      {/* Second bar (Medium purple) */}
      <rect x="0" y="11" width="25" height="5.5" rx="2.75" fill="#9061F9" />
      {/* Third bar (Light purple) */}
      <rect x="0" y="20" width="16" height="5.5" rx="2.75" fill="#B497FF" />
      {/* Fourth bar (Lightest purple/lavender) */}
      <rect x="0" y="29" width="8" height="5.5" rx="2.75" fill="#D1C4FF" />
    </svg>
  );
}

/**
 * Custom bold Wordmark component for "prio" with the purple dot over the 'i'.
 * Reconstructed geometrically to ensure flawless rendering on all platforms and screen densities.
 */
export function PrioWordmark({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  const sizeClasses = {
    sm: 'text-lg tracking-tight',
    md: 'text-2xl tracking-tight',
    lg: 'text-3xl tracking-tight',
    xl: 'text-5xl tracking-tight',
  };

  const dotSizeClasses = {
    sm: 'w-1 h-1 -top-[1px]',
    md: 'w-1.5 h-1.5 -top-[2px]',
    lg: 'w-1.5 h-1.5 -top-[3px]',
    xl: 'w-2.5 h-2.5 -top-[5px]',
  };

  return (
    <span className={`font-sans font-extrabold text-white leading-none inline-flex items-baseline ${sizeClasses[size]}`}>
      <span>pr</span>
      <span className="relative inline-flex justify-center">
        {/* Dotless-i to prevent double-dot issues, with absolute purple dot aligned perfectly */}
        <span className="text-white">ı</span>
        <span className={`absolute rounded-full bg-[#7C3AED] ${dotSizeClasses[size]}`}></span>
      </span>
      <span>o</span>
    </span>
  );
}

/**
 * Full Brand Logo component combining the icon, the lowercase wordmark, and the subtitle.
 * Designed exactly as provided in the user's logo attachment.
 */
export default function PrioLogo({ 
  className = "", 
  size = "md", 
  withSubtitle = true,
  animate = false,
  align = "center"
}: PrioLogoProps) {
  
  // Icon sizes
  const iconSizeMap = {
    sm: 'w-6 h-6',
    md: 'w-8 h-8',
    lg: 'w-11 h-11',
    xl: 'w-16 h-16'
  };

  // Subtitle spacing & text sizing
  const subtitleSizeMap = {
    sm: 'text-[7px] tracking-[0.2em] mt-1',
    md: 'text-[9px] tracking-[0.25em] mt-1.5',
    lg: 'text-[11px] tracking-[0.3em] mt-2',
    xl: 'text-[13px] tracking-[0.35em] mt-3'
  };

  const isLeft = align === 'left';

  return (
    <div className={`flex flex-col select-none ${isLeft ? 'items-start justify-start' : 'items-center justify-center'} ${className}`}>
      {/* Horizontal block combining Icon & Wordmark */}
      <div className="flex items-center space-x-3.5 md:space-x-4">
        <PrioIcon className={iconSizeMap[size]} animate={animate} />
        <PrioWordmark size={size} />
      </div>

      {/* Subtitle centered below as per logo guidelines */}
      {withSubtitle && (
        <p className={`font-mono font-medium text-[#94A3B8] uppercase ${isLeft ? 'text-left' : 'text-center'} ${subtitleSizeMap[size]}`}>
          AI Priority Companion
        </p>
      )}
    </div>
  );
}
