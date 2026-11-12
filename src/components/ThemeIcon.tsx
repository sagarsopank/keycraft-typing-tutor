import React, { useId } from 'react';
import { AppTheme } from '../types';

interface ThemeIconProps {
  themeId: AppTheme;
  className?: string;
}

/**
 * Crisp bespoke vector emblem for each Keycraft Typing interface theme.
 * Scopes internal gradient IDs via React.useId() so multiple sizes render safely together.
 */
export const ThemeIcon: React.FC<ThemeIconProps> = ({ themeId, className = 'w-10 h-10' }) => {
  const uid = useId().replace(/:/g, '');

  if (themeId === 'porcelain-violet') {
    const porcelain = `kc-porcelain-${uid}`;
    return (
      <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
        <defs><linearGradient id={porcelain} x1="9" y1="11" x2="31" y2="32" gradientUnits="userSpaceOnUse"><stop stopColor="#8B5CF6" /><stop offset="1" stopColor="#6D28D9" /></linearGradient></defs>
        <rect x="2" y="2" width="36" height="36" rx="10" fill="#F6F5FA" stroke="#DCD6E8" />
        <rect x="7" y="9" width="26" height="24" rx="5" fill="#FFFFFF" stroke="#E3DDED" />
        <path d="M11 14H29" stroke="#E3DDED" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="11" y="18" width="7" height="7" rx="2" fill={`url(#${porcelain})`} />
        <rect x="21" y="18" width="7" height="7" rx="2" fill="#EDE5FA" />
        <path d="M14 29H26" stroke="#6D28D9" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M29 5 30 7 32 8 30 9 29 11 28 9 26 8 28 7Z" fill="#6D28D9" />
      </svg>
    );
  }

  if (themeId === 'obsidian-gold') {
    return (
      <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className}>
        <rect x="2" y="2" width="36" height="36" rx="10" fill="#111318" stroke="#393B42" />
        <rect x="7" y="8" width="26" height="25" rx="5" fill="#1B1E25" stroke="#36363B" />
        <path d="M11 13H29" stroke="#49433A" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="11" y="17" width="7" height="7" rx="2" fill="#E3B66F" />
        <path d="M13 21H16" stroke="#251D11" strokeWidth="1.1" strokeLinecap="round" />
        <rect x="21" y="17" width="7" height="7" rx="2" fill="#2A2E36" stroke="#55504A" />
        <path d="M14 28H26" stroke="#E3B66F" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="30" cy="7" r="3" fill="#E3B66F" /><circle cx="31.5" cy="5.7" r="2.5" fill="#111318" />
      </svg>
    );
  }

  // claymorphism (Soft Clay)
  const clayTile = `kc-clay-tile-${uid}`;
  const clayKeyTop = `kc-clay-top-${uid}`;
  const clayAccent = `kc-clay-accent-${uid}`;

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={clayTile} x1="4" y1="3" x2="36" y2="37" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#EDE9FE" />
        </linearGradient>
        <linearGradient id={clayKeyTop} x1="9" y1="12" x2="26" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFD1DC" />
          <stop offset="100%" stopColor="#FDBCB4" />
        </linearGradient>
        <linearGradient id={clayAccent} x1="21" y1="18" x2="32" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#6D28D9" />
        </linearGradient>
      </defs>

      <rect x="2" y="2" width="36" height="36" rx="11" fill={`url(#${clayTile})`} />
      <rect
        x="2.8"
        y="2.8"
        width="34.4"
        height="34.4"
        rx="10.2"
        stroke="#C4B5FD"
        strokeWidth="1.6"
      />

      {/* Base pillow shadow + primary peach 3D clay cap */}
      <rect x="8.5" y="13" width="17.5" height="15.5" rx="5.5" fill="#F4A39B" />
      <rect
        x="8.5"
        y="11"
        width="17.5"
        height="14.5"
        rx="5.5"
        fill={`url(#${clayKeyTop})`}
        stroke="#FFFFFF"
        strokeWidth="1.4"
      />
      <rect x="13.5" y="19.5" width="7.5" height="2" rx="1" fill="#6D28D9" fillOpacity="0.65" />

      {/* Overlapping sculpted violet-mint accent pill */}
      <rect
        x="21.5"
        y="19"
        width="11"
        height="11"
        rx="4"
        fill={`url(#${clayAccent})`}
        stroke="#FFFFFF"
        strokeWidth="1.5"
      />
      <circle cx="27" cy="24.5" r="2" fill="#B5EAD7" />
    </svg>
  );
};
