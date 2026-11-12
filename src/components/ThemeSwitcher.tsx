import React, { useCallback, useEffect, useState } from 'react';
import { DropdownMenu } from 'radix-ui';
import { Check, ChevronDown, Sparkles } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { THEME_OPTIONS, normalizeAppTheme } from '../utils/themeStorage';
import { ThemeIcon } from './ThemeIcon';

interface ThemeSwitcherProps {
  onMenuOpenChange?: (isOpen: boolean) => void;
}

export const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({ onMenuOpenChange }) => {
  const { theme, isClay, isProfessional, setTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const handleOpenChange = useCallback((open: boolean) => {
    setIsOpen(open);
    onMenuOpenChange?.(open);
  }, [onMenuOpenChange]);

  useEffect(() => () => onMenuOpenChange?.(false), [onMenuOpenChange]);

  return (
    <DropdownMenu.Root open={isOpen} onOpenChange={handleOpenChange}>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label="Themes"
          className={`flex items-center gap-1 sm:gap-1.5 px-2 min-[480px]:px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-[10.5px] min-[480px]:text-[11px] sm:text-xs font-semibold transition-all duration-150 whitespace-nowrap focus:outline-none focus-visible:ring-2 ${
            isProfessional
              ? `kc-pro-secondary focus-visible:ring-[var(--kc-accent-primary)] ${isOpen ? 'bg-[var(--kc-accent-soft)] text-[var(--kc-accent-primary)]' : ''}`
              : isClay
              ? isOpen
                ? 'clay-pill-press bg-[#FDBCB4] text-[#1F2937] font-bold border-2 border-white/75 shadow-[inset_-3px_-3px_6px_rgba(0,0,0,0.08),4px_4px_10px_rgba(0,0,0,0.12)]'
                : 'clay-pill-press text-[#374151] hover:text-[#1F2937] hover:bg-[#FFD1DC]/75 border-2 border-transparent font-bold'
              : isOpen
              ? 'bg-gradient-to-r from-[#168bff] to-[#087bee] text-white shadow-[0_2px_12px_rgba(22,139,255,0.6)] border border-blue-400/30 focus-visible:ring-[#38bdf8]'
              : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent focus-visible:ring-[#38bdf8]'
          }`}
        >
          <ThemeIcon themeId={theme} className="hidden min-[480px]:inline-block w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span>Themes</span>
          <ChevronDown className={`w-2.5 h-2.5 sm:w-3 sm:h-3 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`} />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          aria-label="Select Interface Theme"
          align="center"
          sideOffset={10}
          collisionPadding={8}
          avoidCollisions
          style={{
            width: 'min(336px, calc(100vw - 16px))',
            maxHeight: 'min(480px, var(--radix-dropdown-menu-content-available-height))',
            overscrollBehavior: 'contain'
          }}
          className={`p-2 z-[70] overflow-y-auto outline-none animate-scaleUp ${
            isProfessional
              ? 'kc-pro-card rounded-2xl'
              : isClay
              ? 'rounded-3xl bg-[#E6E6FA] border-[4px] border-white/65 shadow-[inset_-4px_-4px_8px_rgba(0,0,0,0.1),8px_8px_18px_rgba(0,0,0,0.16)] text-[#374151]'
              : 'rounded-2xl bg-white/95 backdrop-blur-2xl border border-white/90 shadow-[0_18px_40px_rgba(8,37,75,0.2)] text-[#15345C]'
          }`}
        >
          <DropdownMenu.Label className={`px-3 py-2 flex items-center justify-between border-b mb-1.5 ${isProfessional ? 'border-[var(--kc-border-color)]' : isClay ? 'border-[#6D28D9]/15' : 'border-slate-100'}`}>
            <span className={`flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${isProfessional ? 'kc-pro-muted' : isClay ? 'text-[#4B5563]' : 'text-[#475569]'}`}>
              <Sparkles className={`w-3.5 h-3.5 ${isProfessional ? 'kc-pro-accent' : isClay ? 'text-[#EC4899]' : 'text-[#0369A1]'}`} />
              Select Theme
            </span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isProfessional ? 'kc-pro-badge' : isClay ? 'bg-[#FFD1DC] text-[#831843] border-2 border-white/70' : 'bg-[#dceeff] text-[#0369A1]'}`}>
              {THEME_OPTIONS.length} Available
            </span>
          </DropdownMenu.Label>
          <DropdownMenu.RadioGroup value={theme} onValueChange={(next) => setTheme(normalizeAppTheme(next))} className="space-y-1.5">
            {THEME_OPTIONS.map((opt) => {
              const isSelected = theme === opt.id;
              return (
                <DropdownMenu.RadioItem
                  key={opt.id}
                  value={opt.id}
                  textValue={opt.name}
                  className={`w-full text-left p-2.5 flex items-center gap-3 outline-none cursor-pointer transition-colors ${
                    isProfessional
                      ? `rounded-xl border border-transparent data-[highlighted]:bg-[var(--kc-accent-soft)] data-[highlighted]:ring-2 data-[highlighted]:ring-inset data-[highlighted]:ring-[var(--kc-accent-primary)] ${isSelected ? 'bg-[var(--kc-accent-soft)] border-[var(--kc-border-color)]' : ''}`
                      : isClay
                      ? isSelected
                        ? 'clay-pill-press rounded-2xl bg-[#FDBCB4] border-[3px] border-white/75 shadow-[inset_-3px_-3px_6px_rgba(0,0,0,0.08),5px_5px_12px_rgba(0,0,0,0.12)] data-[highlighted]:ring-2 data-[highlighted]:ring-[#6D28D9]'
                        : 'clay-pill-press rounded-2xl bg-white/55 border-[3px] border-white/60 data-[highlighted]:bg-[#ADD8E6]/65 data-[highlighted]:ring-2 data-[highlighted]:ring-[#6D28D9]'
                      : isSelected
                      ? 'rounded-xl bg-[#dceeff] border border-[#93c5fd] data-[highlighted]:ring-2 data-[highlighted]:ring-[#0369A1]'
                      : 'rounded-xl border border-transparent data-[highlighted]:bg-slate-50 data-[highlighted]:ring-2 data-[highlighted]:ring-[#0369A1]'
                  }`}
                >
                  <ThemeIcon themeId={opt.id} className="w-10 h-10 shrink-0 rounded-xl shadow-sm" />
                  <span className="flex-1 min-w-0">
                    <span className="flex items-center gap-1.5">
                      <span className={`text-xs font-extrabold ${isProfessional ? 'text-[var(--kc-text-primary)]' : isClay ? 'text-[#1F2937]' : 'text-[#08254B]'}`}>{opt.name}</span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${isProfessional ? 'kc-pro-panel kc-pro-muted' : isClay ? 'bg-[#B5EAD7] text-[#065F46] border border-white/70' : 'bg-slate-100 text-[#526580]'}`}>{opt.badge}</span>
                    </span>
                    <span className={`block text-[11px] leading-relaxed mt-0.5 ${isProfessional ? 'kc-pro-muted' : isClay ? 'text-[#374151]' : 'text-[#64748b]'}`}>{opt.subtitle}</span>
                  </span>
                  <DropdownMenu.ItemIndicator className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${isProfessional ? 'bg-[var(--kc-accent-primary)] text-[var(--kc-on-accent)]' : isClay ? 'bg-[#98FF98] text-[#065F46] border-2 border-white/80' : 'bg-[#087bee] text-white'}`}>
                    <Check className="w-3 h-3" />
                  </DropdownMenu.ItemIndicator>
                </DropdownMenu.RadioItem>
              );
            })}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
};
