import React, { useState } from 'react';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  variant?: 'light' | 'dark';
}

const LOGO_SRC = '/assets/aistudio/Screenshot_20261127-173149_Facebook_7282a1db.jpg';

export default function Logo({ className = '', size = 'md', variant = 'light' }: LogoProps) {
  const [imgError, setImgError] = useState(false);

  const heightClasses = {
    sm: 'h-7',
    md: 'h-9',
    lg: 'h-14',
  };

  const isDark = variant === 'dark';

  return (
    <div
      className={`flex items-center shrink-0 ${
        isDark ? 'bg-white px-2.5 py-1 rounded-lg shadow-sm' : ''
      } ${className}`}
    >
      {!imgError ? (
        <img
          src={LOGO_SRC}
          alt="Townstarcourier Services"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`${heightClasses[size]} w-auto object-contain ${
            isDark ? '' : 'mix-blend-multiply'
          } select-none`}
        />
      ) : (
        <span className="font-bold tracking-tight text-[#0B3033] text-[15px] whitespace-nowrap">
          Townstarcourier Services
        </span>
      )}
    </div>
  );
}
