import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Palette, Sparkles } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { THEME_OPTIONS } from '../utils/themeStorage';

interface ThemeSwitcherProps {
  onMenuOpenChange?: (isOpen: boolean) => void;
}

export const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({ onMenuOpenChange }) => {
  const { theme, isDarkNeon, isClay, setTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    onMenuOpenChange?.(isOpen);
  }, [isOpen, onMenuOpenChange]);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label="Themes"
        className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 focus:outline-none focus-visible:ring-2 ${
          isDarkNeon
            ? isOpen
              ? 'bg-gradient-to-r from-[#00B8FF] to-[#087BFF] text-white shadow-[0_0_18px_rgba(0,184,255,0.65)] border border-cyan-300/40 focus-visible:ring-[#00F0FF]'
              : 'text-[#9FB2D0] hover:text-white hover:bg-[#00B8FF]/15 border border-transparent hover:border-[#00B8FF]/30 focus-visible:ring-[#00F0FF]'
            : isClay
            ? isOpen
              ? 'clay-pill-press bg-[#FDBCB4] text-[#1F2937] font-bold border-[3px] border-white/75 shadow-[inset_-3px_-3px_6px_rgba(0,0,0,0.08),4px_4px_10px_rgba(0,0,0,0.12)]'
              : 'clay-pill-press text-[#374151] hover:text-[#1F2937] hover:bg-[#FFD1DC]/75 border-[3px] border-transparent font-bold'
            : isOpen
            ? 'bg-gradient-to-r from-[#168bff] to-[#087bee] text-white shadow-[0_2px_12px_rgba(22,139,255,0.6)] border border-blue-400/30 focus-visible:ring-[#38bdf8]'
            : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent focus-visible:ring-[#38bdf8]'
        }`}
      >
        <Palette
          className={`w-3.5 h-3.5 ${
            isDarkNeon && !isOpen
              ? 'text-[#00F0FF]'
              : isClay
              ? 'text-[#6D28D9]'
              : ''
          }`}
        />
        <span>Themes</span>
        <ChevronDown
          className={`w-3 h-3 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label="Select Interface Theme"
          className={`absolute -right-11 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 top-full mt-2.5 w-[288px] sm:w-[312px] p-2 z-50 animate-scaleUp ${
            isDarkNeon
              ? 'rounded-2xl bg-[#0B1835]/95 backdrop-blur-2xl border border-[rgba(0,190,255,0.32)] shadow-[0_20px_50px_rgba(2,6,23,0.85),0_0_28px_rgba(0,184,255,0.2)] text-white'
              : isClay
              ? 'rounded-3xl bg-[#E6E6FA] border-[4px] border-white/65 shadow-[inset_-4px_-4px_8px_rgba(0,0,0,0.1),8px_8px_18px_rgba(0,0,0,0.16)] text-[#374151]'
              : 'rounded-2xl bg-white/95 backdrop-blur-2xl border border-white/90 shadow-[0_18px_40px_rgba(8,37,75,0.2)] text-[#15345C]'
          }`}
        >
          <div
            className={`px-3 py-2 flex items-center justify-between border-b mb-1.5 ${
              isDarkNeon
                ? 'border-[#00B8FF]/15'
                : isClay
                ? 'border-[#6D28D9]/15'
                : 'border-slate-100'
            }`}
          >
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider">
              <Sparkles
                className={`w-3.5 h-3.5 ${
                  isDarkNeon ? 'text-[#00F0FF]' : isClay ? 'text-[#EC4899]' : 'text-[#087bee]'
                }`}
              />
              <span
                className={
                  isDarkNeon ? 'text-[#9FB2D0]' : isClay ? 'text-[#4B5563]' : 'text-[#526580]'
                }
              >
                Select Theme
              </span>
            </div>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                isDarkNeon
                  ? 'bg-[#00B8FF]/15 text-[#00F0FF] border border-[#00B8FF]/30'
                  : isClay
                  ? 'bg-[#FFD1DC] text-[#831843] border-2 border-white/70'
                  : 'bg-[#dceeff] text-[#087bee]'
              }`}
            >
              {THEME_OPTIONS.length} Available
            </span>
          </div>

          <div className="space-y-1.5">
            {THEME_OPTIONS.map((opt) => {
              const isSelected = theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isSelected}
                  onClick={() => {
                    setTheme(opt.id);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left p-2.5 flex items-center gap-3 transition-all ${
                    isDarkNeon
                      ? isSelected
                        ? 'rounded-xl bg-gradient-to-r from-[#00B8FF]/20 to-[#8B35FF]/20 border border-[#00F0FF]/50 shadow-[0_0_16px_rgba(0,184,255,0.2)]'
                        : 'rounded-xl hover:bg-white/5 border border-transparent hover:border-[#00B8FF]/20'
                      : isClay
                      ? isSelected
                        ? 'clay-pill-press rounded-2xl bg-[#FDBCB4] border-[3px] border-white/75 shadow-[inset_-3px_-3px_6px_rgba(0,0,0,0.08),5px_5px_12px_rgba(0,0,0,0.12)]'
                        : 'clay-pill-press rounded-2xl bg-white/55 hover:bg-[#ADD8E6]/65 border-[3px] border-white/60'
                      : isSelected
                      ? 'rounded-xl bg-[#dceeff] border border-[#93c5fd]'
                      : 'rounded-xl hover:bg-slate-50 border border-transparent'
                  }`}
                >
                  {/* Theme Swatch Chip */}
                  <div
                    className={`w-10 h-10 rounded-xl shrink-0 flex items-end justify-end p-1 shadow-sm ${
                      isClay ? 'border-2 border-white/80' : 'border border-white/20'
                    }`}
                    style={{ background: opt.previewBg }}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-white/60"
                      style={{ background: opt.previewAccent }}
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-xs font-extrabold truncate ${
                          isDarkNeon ? 'text-white' : isClay ? 'text-[#1F2937]' : 'text-[#08254B]'
                        }`}
                      >
                        {opt.name}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                          isDarkNeon
                            ? 'bg-[#8B35FF]/25 text-[#d8b4fe] border border-[#8B35FF]/35'
                            : isClay
                            ? 'bg-[#B5EAD7] text-[#065F46] border border-white/70'
                            : 'bg-slate-100 text-[#526580]'
                        }`}
                      >
                        {opt.badge}
                      </span>
                    </div>
                    <div
                      className={`text-[11px] truncate mt-0.5 ${
                        isDarkNeon ? 'text-[#9FB2D0]' : isClay ? 'text-[#374151]' : 'text-[#64748b]'
                      }`}
                    >
                      {opt.subtitle}
                    </div>
                  </div>

                  {isSelected && (
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                        isDarkNeon
                          ? 'bg-[#00E59B]/20 text-[#00E59B] border border-[#00E59B]/40'
                          : isClay
                          ? 'bg-[#98FF98] text-[#065F46] border-2 border-white/80'
                          : 'bg-[#087bee] text-white'
                      }`}
                    >
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
