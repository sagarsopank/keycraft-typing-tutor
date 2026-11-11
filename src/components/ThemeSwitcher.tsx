import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Palette, Sparkles } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { THEME_OPTIONS } from '../utils/themeStorage';

interface ThemeSwitcherProps {
  onMenuOpenChange?: (isOpen: boolean) => void;
}

export const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({ onMenuOpenChange }) => {
  const { theme, isDarkNeon, setTheme } = useTheme();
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
        className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 focus:outline-none focus:ring-2 ${
          isDarkNeon
            ? isOpen
              ? 'bg-gradient-to-r from-[#00B8FF] to-[#087BFF] text-white shadow-[0_0_18px_rgba(0,184,255,0.65)] border border-cyan-300/40 focus:ring-[#00F0FF]'
              : 'text-[#9FB2D0] hover:text-white hover:bg-[#00B8FF]/15 border border-transparent hover:border-[#00B8FF]/30 focus:ring-[#00F0FF]'
            : isOpen
            ? 'bg-gradient-to-r from-[#168bff] to-[#087bee] text-white shadow-[0_2px_12px_rgba(22,139,255,0.6)] border border-blue-400/30 focus:ring-[#38bdf8]'
            : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent focus:ring-[#38bdf8]'
        }`}
      >
        <Palette className={`w-3.5 h-3.5 ${isDarkNeon && !isOpen ? 'text-[#00F0FF]' : ''}`} />
        <span>Themes</span>
        <ChevronDown
          className={`w-3 h-3 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label="Select Interface Theme"
          className={`absolute -right-11 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 top-full mt-2.5 w-[288px] sm:w-[308px] rounded-2xl p-2 z-50 animate-scaleUp ${
            isDarkNeon
              ? 'bg-[#0B1835]/95 backdrop-blur-2xl border border-[rgba(0,190,255,0.32)] shadow-[0_20px_50px_rgba(2,6,23,0.85),0_0_28px_rgba(0,184,255,0.2)] text-white'
              : 'bg-white/95 backdrop-blur-2xl border border-white/90 shadow-[0_18px_40px_rgba(8,37,75,0.2)] text-[#15345C]'
          }`}
        >
          <div
            className={`px-3 py-2 flex items-center justify-between border-b mb-1.5 ${
              isDarkNeon ? 'border-[#00B8FF]/15' : 'border-slate-100'
            }`}
          >
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider">
              <Sparkles className={`w-3.5 h-3.5 ${isDarkNeon ? 'text-[#00F0FF]' : 'text-[#087bee]'}`} />
              <span className={isDarkNeon ? 'text-[#9FB2D0]' : 'text-[#526580]'}>
                Select Theme
              </span>
            </div>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                isDarkNeon
                  ? 'bg-[#00B8FF]/15 text-[#00F0FF] border border-[#00B8FF]/30'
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
                  className={`w-full text-left p-2.5 rounded-xl flex items-center gap-3 transition-all ${
                    isDarkNeon
                      ? isSelected
                        ? 'bg-gradient-to-r from-[#00B8FF]/20 to-[#8B35FF]/20 border border-[#00F0FF]/50 shadow-[0_0_16px_rgba(0,184,255,0.2)]'
                        : 'hover:bg-white/5 border border-transparent hover:border-[#00B8FF]/20'
                      : isSelected
                      ? 'bg-[#dceeff] border border-[#93c5fd]'
                      : 'hover:bg-slate-50 border border-transparent'
                  }`}
                >
                  {/* Theme Swatch Chip */}
                  <div
                    className="w-10 h-10 rounded-xl shrink-0 border border-white/20 flex items-end justify-end p-1 shadow-sm"
                    style={{ background: opt.previewBg }}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-white/40"
                      style={{ background: opt.previewAccent }}
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-xs font-extrabold truncate ${
                          isDarkNeon ? 'text-white' : 'text-[#08254B]'
                        }`}
                      >
                        {opt.name}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                          isDarkNeon
                            ? 'bg-[#8B35FF]/25 text-[#d8b4fe] border border-[#8B35FF]/35'
                            : 'bg-slate-100 text-[#526580]'
                        }`}
                      >
                        {opt.badge}
                      </span>
                    </div>
                    <div
                      className={`text-[11px] truncate mt-0.5 ${
                        isDarkNeon ? 'text-[#9FB2D0]' : 'text-[#64748b]'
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
