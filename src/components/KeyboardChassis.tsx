import React, { memo, useRef, useState } from 'react';
import { Settings, Smartphone } from 'lucide-react';
import { ActiveKeyInfo, AppSettings, KeyDefinition, KeyboardStyle } from '../types';
import { KEYBOARD_ROWS, FINGER_ZONE_COLORS, FINGER_ZONE_COLORS_HIGH_CONTRAST, FINGER_ZONE_COLORS_CLAY } from '../data/keyboard';
import { HandsOverlay } from './HandsOverlay';

// The keyboard keeps its established non-Clay rendering independently of app mode.
const isClay = false;

interface KeyboardChassisProps {
  activeKeyInfo: ActiveKeyInfo;
  pressedPhysicalKey: string | null;
  keyPressSeq?: number;
  capsLockOn?: boolean;
  highlightBumps?: boolean;
  settings: AppSettings;
  onKeyClick: (char: string, code: string) => void;
  onOpenSettings?: () => void;
}

// Home row resting keys that have subtle resting warmth/guides
const HOME_ROW_KEYS = new Set(['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon']);

// Modifier/control keys that should not emit printable characters when clicked
const NON_CHAR_KEY_IDS = new Set([
  'Tab',
  'CapsLock',
  'ShiftLeft',
  'ShiftRight',
  'ControlLeft',
  'ControlRight',
  'MetaLeft',
  'MetaRight',
  'AltLeft',
  'AltRight'
]);

// Memoized chiclet keycap supporting Glass, Marble, and Classic styles
const KeyCap: React.FC<{
  keyObj: KeyDefinition;
  isHighlighted: boolean;
  isPhysicallyPressed: boolean;
  isVirtualShiftActive: boolean;
  effectiveCaps: boolean;
  highlightBumps: boolean;
  fingerBgColor?: string;
  highContrast: boolean;
  keyboardStyle: KeyboardStyle;
  
  isClay: boolean;
  onKeyClick: (char: string, code: string) => void;
  onVisualModifierPress: (code: string) => void;
  onToggleVirtualShift: () => void;
  onToggleVirtualCaps: () => void;
  onConsumeVirtualShift: () => void;
}> = memo(({ keyObj, isHighlighted, isPhysicallyPressed, isVirtualShiftActive, effectiveCaps, highlightBumps, fingerBgColor, highContrast, keyboardStyle, isClay, onKeyClick, onVisualModifierPress, onToggleVirtualShift, onToggleVirtualCaps, onConsumeVirtualShift }) => {
  const handleClick = () => {
    if (keyObj.id === 'ShiftLeft' || keyObj.id === 'ShiftRight') {
      onVisualModifierPress(keyObj.id);
      onToggleVirtualShift();
      return;
    }
    if (keyObj.id === 'CapsLock') {
      onVisualModifierPress(keyObj.id);
      onToggleVirtualCaps();
      return;
    }
    if (NON_CHAR_KEY_IDS.has(keyObj.id)) {
      onVisualModifierPress(keyObj.id);
      return;
    }

    if (keyObj.id === 'Space') {
      onKeyClick(' ', 'Space');
      onConsumeVirtualShift();
    } else if (keyObj.id === 'Backspace') {
      onKeyClick('Backspace', 'Backspace');
    } else if (keyObj.id === 'Enter') {
      onKeyClick('\n', 'Enter');
      onConsumeVirtualShift();
    } else if (keyObj.label && keyObj.label.length === 1) {
      const isUpper = isVirtualShiftActive !== effectiveCaps;
      const ch = isUpper ? keyObj.label.toUpperCase() : keyObj.label.toLowerCase();
      onKeyClick(ch, keyObj.id);
      onConsumeVirtualShift();
    } else if (keyObj.bottom) {
      const ch = isVirtualShiftActive ? keyObj.top || keyObj.bottom : keyObj.bottom;
      onKeyClick(ch, keyObj.id);
      onConsumeVirtualShift();
    }
  };

  const isHomeRow = HOME_ROW_KEYS.has(keyObj.id);
  const isShiftLatched =
    isVirtualShiftActive && (keyObj.id === 'ShiftLeft' || keyObj.id === 'ShiftRight');
  const isCapsLatched = effectiveCaps && keyObj.id === 'CapsLock';

  let styleClasses = '';
  const roundedClass = isClay ? 'rounded-2xl' : keyboardStyle === 'classic' ? 'rounded-lg' : 'rounded-xl';

  if (isHighlighted || isShiftLatched) {
    if (highContrast) {
      styleClasses = 'bg-blue-700 text-white border-2 border-blue-900 shadow-lg font-bold scale-[1.03] z-10';
    } else if (isClay) {
      styleClasses =
        'bg-[#FDBCB4] text-[#1F2937] border-[3px] border-white/85 shadow-[inset_-3px_-3px_6px_rgba(0,0,0,0.1),6px_6px_12px_rgba(0,0,0,0.16)] font-extrabold scale-[1.05] z-10';
    } else if (keyboardStyle === 'marble') {
      styleClasses = 'bg-gradient-to-b from-[#2563eb] via-[#1d4ed8] to-[#1e40af] text-white border-b-2 border-b-[#1e3a8a] shadow-[0_2px_0_#172554,0_0_18px_rgba(37,99,235,0.6)] font-extrabold scale-[1.03] z-10';
    } else if (keyboardStyle === 'classic') {
      styleClasses = 'bg-gradient-to-b from-[#0284c7] to-[#0369a1] text-white border-t border-t-[#38bdf8] border-x border-x-[#0284c7] border-b-[3px] border-b-[#075985] shadow-[0_3px_0_#0c4a6e,0_0_14px_rgba(2,132,199,0.5)] font-extrabold scale-[1.03] z-10';
    } else {
      // Glass (default)
      styleClasses = 'bg-gradient-to-b from-[#168bff] to-[#087bee] text-white border-transparent blue-glow font-extrabold scale-[1.03] z-10';
    }
  } else if (isPhysicallyPressed) {
    if (isClay && !highContrast) {
      styleClasses = `${fingerBgColor ? '' : 'bg-[#FFD1DC]'} text-[#1F2937] border-[3px] border-white/80 scale-[0.96] shadow-[inset_3px_3px_6px_rgba(0,0,0,0.12),1px_1px_3px_rgba(0,0,0,0.08)] font-bold`;
    } else if (keyboardStyle === 'marble') {
      styleClasses = `${fingerBgColor ? '' : 'bg-[#cbd5e1]'} text-[#0f172a] border-[#94a3b8] translate-y-[1px] shadow-inner font-bold`;
    } else if (keyboardStyle === 'classic') {
      styleClasses = `${fingerBgColor ? '' : 'bg-[#e2e8f0]'} text-[#0f172a] border-b border-b-[#94a3b8] translate-y-[2px] shadow-[0_1px_0_#64748b] font-bold`;
    } else {
      // Glass (default)
      styleClasses = `${fingerBgColor ? '' : 'bg-[#dceeff]'} text-[#15345C] border-[#93c5fd] translate-y-[1px] shadow-inner font-bold`;
    }
  } else {
    // Normal resting key (omit opaque/gradient backgrounds when color-coded finger zone tint is active)
    if (isClay && !highContrast) {
      styleClasses = `${
        fingerBgColor ? '' : 'bg-[#FFFDFD] hover:bg-[#F5EFFF]'
      } text-[#374151] border-[3px] border-white/80 shadow-[inset_-3px_-3px_6px_rgba(0,0,0,0.08),4px_4px_10px_rgba(0,0,0,0.1)] clay-pill-press`;
    } else if (keyboardStyle === 'marble') {
      styleClasses = `${
        fingerBgColor ? '' : 'bg-gradient-to-b from-[#ffffff] via-[#f8fafc] to-[#e2e8f0]'
      } text-[#1e293b] border-t border-l border-r border-[#ffffff] border-b-2 border-b-[#94a3b8] shadow-[0_2px_0_#94a3b8,0_4px_8px_rgba(15,23,42,0.08)] hover:brightness-95`;
    } else if (keyboardStyle === 'classic') {
      styleClasses = `${
        fingerBgColor ? '' : 'bg-[#f8fafc]'
      } text-[#1e293b] border-t-2 border-t-white border-x border-x-[#e2e8f0] border-b-[3px] border-b-[#94a3b8] shadow-[0_3px_0_#64748b,0_5px_8px_rgba(0,0,0,0.12)] hover:brightness-95`;
    } else {
      // Glass (default)
      styleClasses = `${
        fingerBgColor ? '' : 'bg-white/95 hover:bg-white'
      } text-[#15345C] border border-white/90 shadow-[0_2px_0_#cbdcf0,0_4px_8px_rgba(12,40,90,0.06)]`;
    }
  }

  return (
    <button
      type="button"
      id={`virtual-key-${keyObj.id}`}
      onClick={handleClick}
      aria-label={keyObj.ariaLabel || keyObj.label || keyObj.bottom || keyObj.id}
      aria-pressed={isHighlighted || isShiftLatched || isCapsLatched ? 'true' : undefined}
      data-key-state={isHighlighted || isShiftLatched || isCapsLatched ? 'active' : isPhysicallyPressed ? 'pressed' : 'resting'}
      data-finger-zone={fingerBgColor ? 'true' : undefined}
      data-caps-active={isCapsLatched ? 'true' : undefined}
      style={fingerBgColor ? { backgroundColor: fingerBgColor } : undefined}
      className={`kc-keycap relative shrink-0 h-[44px] ${keyObj.width} ${roundedClass} font-sans select-none transition-[transform,opacity] duration-100 flex items-center justify-center focus:outline-none focus-visible:ring-2 ${
        isClay ? 'focus-visible:ring-[#6D28D9]' : 'focus-visible:ring-[#00F0FF]'
      } ${styleClasses}`}
    >
      {/* Home row resting guide glow */}
      {isHomeRow && !isHighlighted && (
        <span
          className={`kc-key-anchor absolute -top-0.5 w-2 h-1 rounded-full blur-[1px] ${
            (isClay && !highContrast
              ? 'bg-[#EC4899]/55'
              : 'bg-amber-400/40')
          }`}
          title="Home row resting anchor"
        />
      )}

      {/* Dual-legend keys (numbers & symbols, plus Backspace) */}
      {keyObj.top && keyObj.bottom ? (
        <div
          className={`w-full h-full flex flex-col items-center justify-between py-[4px] font-bold leading-none overflow-hidden px-1 ${
            keyObj.bottom.length > 5 ? 'text-[9.5px]' : 'text-[11.5px]'
          }`}
        >
          <span
            className={`kc-key-legend-top ${
              (isClay && !highContrast
                ? 'text-[#4B5563]'
                : isHighlighted
                ? 'text-blue-100'
                : 'text-[#71839d]')
            }`}
          >
            {keyObj.top}
          </span>
          <span
            className={`kc-key-legend-bottom ${
              (isClay && !highContrast
                ? 'text-[#1F2937]'
                : isHighlighted
                ? 'text-white'
                : 'text-[#15345C]')
            }`}
          >
            {keyObj.bottom}
          </span>
        </div>
      ) : keyObj.id === 'CapsLock' ? (
        // Caps Lock with live LED indicator dot
        <div className="w-full h-full flex items-center justify-start gap-1 px-2 text-[10px] font-semibold tracking-tight whitespace-nowrap overflow-hidden">
          <span
            className={`kc-caps-led w-2 h-2 rounded-full shrink-0 transition-colors ${
              effectiveCaps
                ? (isClay
                  ? 'bg-[#EC4899] shadow-[0_0_6px_rgba(236,72,153,0.75)]'
                  : 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.9)]')
                : 'bg-slate-300'
            }`}
          />
          <span
            className={`kc-key-legend-bottom ${
              (isClay && !highContrast
                ? 'text-[#374151]'
                : 'text-[#15345C]')
            }`}
          >
            Caps Lock
          </span>
        </div>
      ) : keyObj.align === 'bottom-left' ? (
        <div
          className={`w-full h-full flex items-end justify-start pb-2 font-semibold leading-none tracking-tight overflow-hidden ${
            (keyObj.label?.length ?? 0) > 6 ? 'px-1.5 text-[10px]' : 'px-2.5 text-[11px]'
          }`}
        >
          <span>{keyObj.label}</span>
        </div>
      ) : keyObj.align === 'bottom-right' ? (
        <div
          className={`w-full h-full flex items-end justify-end pb-2 font-semibold leading-none tracking-tight overflow-hidden ${
            (keyObj.label?.length ?? 0) > 6 ? 'px-1.5 text-[10px]' : 'px-2.5 text-[11px]'
          }`}
        >
          <span>{keyObj.label}</span>
        </div>
      ) : (
        <div className="w-full h-full flex items-center justify-center text-[13.5px] font-bold">
          <span>{keyObj.label}</span>
        </div>
      )}

      {/* Tactile Bumps on F and J (emphasized with Learn Step pulse & ridge label) */}
      {keyObj.bump && (
        <span
          title="Tactile home-row bump"
          className={`kc-key-bump absolute left-1/2 -translate-x-1/2 rounded-full transition-all ${
            highlightBumps
              ? `bottom-[4px] w-[18px] h-[4px] ${
                  isHighlighted
                    ? isClay
                      ? 'bg-[#6D28D9] ring-2 ring-[#6D28D9]/45'
                      : 'bg-white ring-2 ring-cyan-200/80'
                    : (isClay && !highContrast
                    ? 'bg-[#EC4899] shadow-[0_0_8px_rgba(236,72,153,0.65)]'
                    : 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.7)]')
                }`
              : `bottom-[5px] w-[12px] h-[2px] ${
                  isHighlighted
                    ? isClay
                      ? 'bg-[#1F2937]'
                      : 'bg-white'
                    : (isClay && !highContrast
                    ? 'bg-[#6D28D9]/55'
                    : 'bg-[#98a8bc]')
                }`
          }`}
        />
      )}
    </button>
  );
});

KeyCap.displayName = 'KeyCap';

export const KeyboardChassis: React.FC<KeyboardChassisProps> = ({
  activeKeyInfo,
  pressedPhysicalKey,
  keyPressSeq = 0,
  capsLockOn = false,
  highlightBumps = false,
  settings,
  onKeyClick,
  onOpenSettings
}) => {
  const keyboardRootRef = React.useRef<HTMLDivElement | null>(null);
  const modifierTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const [scale, setScale] = React.useState(1);
  const [showMobilePreview, setShowMobilePreview] = React.useState(true);
  const [isVirtualShiftActive, setIsVirtualShiftActive] = React.useState(false);
  const [isVirtualCapsActive, setIsVirtualCapsActive] = React.useState(false);
  const [modifierPress, setModifierPress] = React.useState<{ code: string | null; seq: number }>({
    code: null,
    seq: 0
  });

  const handleVisualModifierPress = React.useCallback((code: string) => {
    if (modifierTimerRef.current) clearTimeout(modifierTimerRef.current);
    setModifierPress((prev) => ({ code, seq: prev.seq + 1 }));
    modifierTimerRef.current = setTimeout(() => {
      setModifierPress((prev) => ({ ...prev, code: null }));
      modifierTimerRef.current = null;
    }, 90);
  }, []);

  React.useEffect(() => {
    return () => {
      if (modifierTimerRef.current) clearTimeout(modifierTimerRef.current);
    };
  }, []);

  const mobileInputRef = useRef<HTMLInputElement>(null);
  const isComposingRef = useRef(false);
  const [isMobileInputFocused, setIsMobileInputFocused] = useState(false);

  const effectivePressedKey = pressedPhysicalKey || modifierPress.code;
  const effectivePressSeq = keyPressSeq + modifierPress.seq;

  const handleToggleVirtualShift = React.useCallback(() => {
    setIsVirtualShiftActive((prev) => !prev);
  }, []);

  const handleToggleVirtualCaps = React.useCallback(() => {
    setIsVirtualCapsActive((prev) => !prev);
  }, []);

  const handleConsumeVirtualShift = React.useCallback(() => {
    setIsVirtualShiftActive(false);
  }, []);

  const effectiveCaps = capsLockOn || isVirtualCapsActive;

  React.useEffect(() => {
    const handleResize = () => {
      if (typeof window === 'undefined') return;
      const width = window.innerWidth;
      if (width < 780) {
        const nextScale = Math.min(1, Math.max(0.32, (width - 32) / 744));
        setScale(nextScale);
      } else {
        setScale(1);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <section
      aria-label="Interactive Virtual Keyboard"
      data-keyboard-finish={settings.keyboardStyle}
      data-high-contrast={settings.highContrast ? 'true' : undefined}
      className="kc-keyboard relative w-full flex flex-col items-center pb-2 pt-0.5 overflow-x-clip select-none"
    >
      {/* Mobile Touch Typing Summon Bar & Guide Toggle */}
      <div className="sm:hidden w-full max-w-sm px-3 mb-2.5">
        <div
          onClick={() => mobileInputRef.current?.focus()}
          className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border bg-[var(--kc-surface-card)] shadow-xs cursor-text transition-all focus-within:ring-2 focus-within:ring-[var(--kc-primary)]"
        >
          <div className="flex items-center gap-2 overflow-hidden">
            <Smartphone className="w-4 h-4 text-[var(--kc-primary)] shrink-0" />
            <span className="text-xs font-semibold text-[var(--kc-text-primary)] truncate">
              {isMobileInputFocused ? 'Mobile keyboard ready' : 'Tap to type with mobile keyboard'}
            </span>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowMobilePreview((v) => !v);
            }}
            aria-expanded={showMobilePreview}
            className="px-2 py-1 rounded-lg text-[10px] font-bold border border-[var(--kc-border)] text-[var(--kc-text-secondary)] hover:text-[var(--kc-text-primary)] shrink-0 transition"
          >
            {showMobilePreview ? 'Hide Guide' : 'Show Guide'}
          </button>
          <input
            ref={mobileInputRef}
            type="text"
            aria-label="Type with mobile keyboard"
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="sr-only"
            onFocus={() => setIsMobileInputFocused(true)}
            onBlur={() => setIsMobileInputFocused(false)}
            onCompositionStart={() => {
              isComposingRef.current = true;
            }}
            onCompositionEnd={(e) => {
              isComposingRef.current = false;
              const val = e.data || (e.target as HTMLInputElement).value;
              if (val) {
                for (const ch of val) onKeyClick(ch, '');
                (e.target as HTMLInputElement).value = '';
              }
            }}
            onBeforeInput={(e: React.FormEvent<HTMLInputElement> & { inputType?: string }) => {
              if (e.inputType === 'deleteContentBackward') {
                e.preventDefault();
                onKeyClick('Backspace', 'Backspace');
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Backspace') {
                e.preventDefault();
                onKeyClick('Backspace', 'Backspace');
              } else if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                onKeyClick(e.key === 'Enter' ? '\n' : ' ', e.code);
              }
            }}
            onChange={(e) => {
              if (isComposingRef.current) return;
              const val = e.target.value;
              if (val) {
                for (const ch of val) onKeyClick(ch, '');
                e.target.value = '';
              }
            }}
          />
        </div>
      </div>

      {/* Scaler Box to handle responsive fitting on any display width */}
      <div
        style={{
          width: Math.round(744 * scale),
          height: Math.round(350 * scale)
        }}
        className={`relative overflow-visible mx-auto ${showMobilePreview ? 'block' : 'hidden sm:block'}`}
      >
        <div
          ref={keyboardRootRef}
          style={{
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            width: 744,
            height: 350
          }}
          className="relative origin-top-left"
        >
          {/* Chassis Outer Shell: Clay, Glass, Marble, or Classic (exact 18px horizontal / 26px top inset) */}
          <div
            className={`kc-keyboard-shell w-[744px] rounded-[36px] px-[16px] pt-[24px] pb-[18px] relative transition-colors duration-200 ${
              settings.highContrast
                ? 'bg-[#cbd5e1] border-2 border-[#64748b]'
                : (isClay
                ? 'bg-[#ADD8E6] border-2 border-white/80 shadow-[inset_0_0_0_2px_rgba(255,255,255,0.65),inset_-4px_-4px_8px_rgba(0,0,0,0.1),8px_8px_16px_rgba(0,0,0,0.15)]'
                : settings.keyboardStyle === 'marble'
                ? 'bg-gradient-to-br from-[#f8fafc] via-[#edf2f7] to-[#e2e8f0] border-2 border-white/95 shadow-[0_20px_50px_rgba(15,23,42,0.14),inset_0_2px_4px_rgba(255,255,255,0.95)]'
                : settings.keyboardStyle === 'classic'
                ? 'bg-[#e2e8f0] border-2 border-[#cbd5e1] shadow-[0_20px_45px_rgba(15,23,42,0.15),inset_0_2px_5px_rgba(255,255,255,0.8)]'
                : 'glass-keyboard')
            }`}
          >
            {/* Top-right Keyboard Settings Link inside Bezel (matches reference layout) */}
            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className={`kc-keyboard-settings absolute top-[5px] right-[18px] inline-flex items-center gap-1 text-[11px] font-semibold underline underline-offset-2 transition z-30 focus:outline-none focus-visible:ring-2 rounded px-1 ${
                  (isClay
                    ? 'text-[#374151] hover:text-[#6D28D9] focus-visible:ring-[#6D28D9]'
                    : 'text-[#475569] hover:text-[#087bee] focus-visible:ring-[#168bff]')
                }`}
              >
                <Settings className="w-3 h-3" />
                <span>Keyboard Settings</span>
              </button>
            )}

            {/* 5 Rows of Mechanical Chiclet Keycaps */}
            <div className="flex flex-col gap-[6px]">
              {KEYBOARD_ROWS.map((row, rowIdx) => (
                <div key={rowIdx} className="flex items-center justify-between">
                  {row.map((keyObj) => {
                    const isTargetKey = activeKeyInfo.keyId === keyObj.id;
                    const isTargetShift = activeKeyInfo.shiftId === keyObj.id;
                    const isPhysicallyPressed = pressedPhysicalKey === keyObj.id;
                    const isHighlighted = isTargetKey || isTargetShift;

                    const fingerBgColor =
                      settings.colorCodedKeys && !isHighlighted
                        ? settings.highContrast
                          ? FINGER_ZONE_COLORS_HIGH_CONTRAST[keyObj.finger]
                          : (isClay
                          ? FINGER_ZONE_COLORS_CLAY[keyObj.finger]
                          : FINGER_ZONE_COLORS[keyObj.finger])
                        : undefined;

                    return (
                      <KeyCap
                        key={keyObj.id}
                        keyObj={keyObj}
                        isHighlighted={isHighlighted}
                        isPhysicallyPressed={isPhysicallyPressed}
                        isVirtualShiftActive={isVirtualShiftActive}
                        effectiveCaps={effectiveCaps}
                        highlightBumps={highlightBumps}
                        fingerBgColor={fingerBgColor}
                        highContrast={settings.highContrast}
                        keyboardStyle={settings.keyboardStyle}
                        
                        isClay={isClay}
                        onKeyClick={onKeyClick}
                        onVisualModifierPress={handleVisualModifierPress}
                        onToggleVirtualShift={handleToggleVirtualShift}
                        onToggleVirtualCaps={handleToggleVirtualCaps}
                        onConsumeVirtualShift={handleConsumeVirtualShift}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Realistic 3D Skinned & Skeletal Hands Overlay (graceful SVG fallback if WebGL unavailable) */}
        {settings.showHands && (
          <HandsOverlay
            activeKeyInfo={activeKeyInfo}
            isPressing={Boolean(effectivePressedKey)}
            pressedKey={effectivePressedKey}
            pressSeq={effectivePressSeq}
            keyboardRef={keyboardRootRef}
            opacity={settings.handOpacity}
            skinTone={settings.skinTone}
            visible={settings.showHands}
          />
        )}
      </div>
    </section>
  );
};
