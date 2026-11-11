import React, { useState, useRef, useEffect } from 'react';
import {
  Activity,
  ArrowLeft,
  Check,
  Eye,
  Hand,
  Keyboard,
  Palette,
  Play,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Sparkles,
  SunMoon,
  Type,
  Volume2,
  VolumeX,
  Zap
} from 'lucide-react';
import {
  AppSettings,
  AppTheme,
  FontSizePreference,
  HandSkinTone,
  KeyboardStyle,
  SoundProfile
} from '../types';
import { soundEngine } from '../utils/soundEngine';
import { isAnalyticsOptedOut, setAnalyticsOptOut } from '../services/analyticsService';
import { useTheme } from '../context/ThemeContext';
import { THEME_OPTIONS } from '../utils/themeStorage';

interface SettingsPageProps {
  settings: AppSettings;
  onUpdateSettings: (updater: (prev: AppSettings) => AppSettings) => void;
  onResetSettings: () => void;
  onNavigateToPractice: () => void;
  onAnalyticsPreferenceChange?: () => void;
}

const SKIN_TONE_OPTIONS: ReadonlyArray<{
  id: HandSkinTone;
  label: string;
  swatch: string;
}> = [
  { id: 'medium-light', label: 'Medium', swatch: 'bg-[#f5c6a5]' },
  { id: 'fair', label: 'Fair', swatch: 'bg-[#ffdfc4]' },
  { id: 'golden', label: 'Golden', swatch: 'bg-[#d89f76]' },
  { id: 'deep', label: 'Deep', swatch: 'bg-[#8d5524]' },
  { id: 'cyber', label: 'Cyber', swatch: 'bg-[#38bdf8]' }
];

const SOUND_PROFILE_OPTIONS: ReadonlyArray<{ id: SoundProfile; label: string }> = [
  { id: 'tactile', label: 'Tactile' },
  { id: 'clicky', label: 'Clicky' },
  { id: 'thock', label: 'Deep Thock' },
  { id: 'gentle', label: 'Gentle' },
  { id: 'soft', label: 'Soft' }
];

const KEYBOARD_STYLE_OPTIONS: ReadonlyArray<{
  id: KeyboardStyle;
  label: string;
  swatch: string;
}> = [
  { id: 'glass', label: 'Glass', swatch: 'bg-sky-400' },
  { id: 'marble', label: 'Marble', swatch: 'bg-slate-300' },
  { id: 'classic', label: 'Classic', swatch: 'bg-slate-500' }
];

const FONT_SIZE_OPTIONS: ReadonlyArray<{
  id: FontSizePreference;
  label: string;
  title: string;
}> = [
  { id: 'small', label: 'S', title: 'Small text' },
  { id: 'standard', label: 'M', title: 'Standard text' },
  { id: 'large', label: 'L', title: 'Large text' },
  { id: 'extralarge', label: 'XL', title: 'Extra Large text' }
];

const THEME_SHORT_LABELS: Record<AppTheme, string> = {
  'dark-neon': 'Dark Neon',
  'glass-light': 'Glass',
  claymorphism: 'Soft Clay'
};

interface ControlCardProps {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

const ControlCard: React.FC<ControlCardProps> = ({
  title,
  icon: Icon,
  headerAction,
  children
}) => (
  <section className="p-4 sm:p-5 rounded-2xl glass-card border space-y-3">
    <div className="flex items-center justify-between gap-2 pb-2.5 border-b kc-divider">
      <div className="flex items-center gap-2 min-w-0">
        <span className="w-7 h-7 rounded-lg kc-badge-accent border flex items-center justify-center shrink-0">
          <Icon className="w-4 h-4" />
        </span>
        <h2 className="text-sm font-extrabold kc-title tracking-tight truncate">{title}</h2>
      </div>
      {headerAction}
    </div>
    <div className="space-y-3">{children}</div>
  </section>
);

interface ToggleSwitchRowProps {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  checked: boolean;
  onToggle: (next: boolean) => void;
  isDarkNeon: boolean;
  isClay: boolean;
}

const ToggleSwitchRow: React.FC<ToggleSwitchRowProps> = ({
  id,
  label,
  icon: Icon,
  checked,
  onToggle,
  isDarkNeon,
  isClay
}) => (
  <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl kc-subpanel border">
    <label
      htmlFor={id}
      className="flex items-center gap-2 text-xs font-bold kc-title cursor-pointer select-none min-w-0"
    >
      <Icon className="w-4 h-4 kc-accent-text shrink-0" />
      <span className="truncate">{label}</span>
    </label>
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onToggle(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-150 focus:outline-none focus-visible:ring-2 ${
        checked
          ? isDarkNeon
            ? 'bg-gradient-to-r from-[#00B8FF] to-[#00F0FF] border-cyan-300/60 shadow-[0_0_10px_rgba(0,240,255,0.45)] focus-visible:ring-[#00F0FF]'
            : isClay
            ? 'bg-[#EC4899] border-white/80 focus-visible:ring-[#6D28D9]'
            : 'bg-[#087bee] border-blue-400 focus-visible:ring-[#087bee]'
          : isDarkNeon
          ? 'bg-[#030817] border-[rgba(0,190,255,0.28)] focus-visible:ring-[#00F0FF]'
          : isClay
          ? 'bg-white/75 border-slate-300 focus-visible:ring-[#6D28D9]'
          : 'bg-slate-200 border-slate-300 focus-visible:ring-[#087bee]'
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform duration-150 ${
          checked ? 'translate-x-4.5' : 'translate-x-0.5'
        }`}
      />
    </button>
  </div>
);

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  onUpdateSettings,
  onResetSettings,
  onNavigateToPractice,
  onAnalyticsPreferenceChange
}) => {
  const { theme, isDarkNeon, isClay, setTheme } = useTheme();
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [analyticsOptOutState, setAnalyticsOptOutState] = useState<boolean>(() =>
    isAnalyticsOptedOut()
  );
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (msg: string) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToastMessage(msg);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2200);
  };

  const getOptionButtonClass = (isSelected: boolean) =>
    isSelected
      ? isDarkNeon
        ? 'bg-[#00B8FF]/20 border-[#00F0FF] text-[#00F0FF] shadow-[0_0_12px_rgba(0,240,255,0.28)]'
        : isClay
        ? 'clay-pill-press bg-[#FDBCB4] border-white/85 text-[#1F2937] shadow-[inset_-2px_-2px_4px_rgba(0,0,0,0.08),3px_3px_8px_rgba(0,0,0,0.1)]'
        : 'bg-[#dceeff] border-[#087bee] text-[#087bee] shadow-2xs'
      : isDarkNeon
      ? 'bg-[#07132B]/80 border-[rgba(0,190,255,0.22)] text-[#9FB2D0] hover:text-white hover:border-[#00F0FF]/50'
      : isClay
      ? 'bg-white/65 border-white/80 text-[#374151] hover:bg-white/90'
      : 'bg-white/80 border-slate-200 text-[#475569] hover:border-slate-300 hover:text-[#15345C]';

  const sliderAccentClass = isDarkNeon
    ? 'accent-[#00F0FF]'
    : isClay
    ? 'accent-[#6D28D9]'
    : 'accent-[#087bee]';

  return (
    <div className="w-full max-w-[1040px] mx-auto px-4 sm:px-6 py-5 pb-20 select-none animate-fadeIn">
      {/* Compact Save Feedback Pill */}
      {toastMessage && (
        <div
          role="status"
          className={`fixed bottom-5 right-4 sm:bottom-6 sm:right-6 z-50 pointer-events-none max-w-[calc(100vw-2rem)] px-4 py-2 rounded-full border flex items-center gap-2 animate-scaleUp text-xs font-bold ${
            isDarkNeon
              ? 'bg-[#0B1835] text-white border-[rgba(0,190,255,0.45)] shadow-[0_0_20px_rgba(0,184,255,0.3)]'
              : isClay
              ? 'bg-[#98FF98] text-[#1F2937] border-white/80 shadow-lg'
              : 'bg-[#08254B] text-white border-white/20 shadow-xl'
          }`}
        >
          <Check
            className={`w-3.5 h-3.5 ${
              isDarkNeon ? 'text-[#00E59B]' : isClay ? 'text-[#065F46]' : 'text-emerald-400'
            }`}
          />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Compact Control Panel Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl glass-card border mb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onNavigateToPractice}
            aria-label="Back to Practice"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl kc-btn-secondary text-xs font-bold border transition"
          >
            <ArrowLeft className="w-3.5 h-3.5 kc-accent-text" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 kc-accent-text shrink-0" />
            <h1 className="text-base sm:text-lg font-extrabold kc-title tracking-tight">
              Settings
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onResetSettings();
            showToast('Defaults restored');
          }}
          aria-label="Reset settings to defaults"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl kc-btn-secondary border text-xs font-bold transition"
        >
          <RotateCcw className="w-3.5 h-3.5 kc-accent-text" />
          <span>Reset</span>
        </button>
      </div>

      {/* Compact 2x2 Control Panel Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 1. HAND GUIDES */}
        <ControlCard title="Hand Guides" icon={Hand}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <ToggleSwitchRow
              id="settings-toggle-hands"
              label="Show Hands"
              icon={Hand}
              checked={settings.showHands}
              isDarkNeon={isDarkNeon}
              isClay={isClay}
              onToggle={(next) => {
                onUpdateSettings((s) => ({ ...s, showHands: next }));
                showToast(next ? 'Hands on' : 'Hands off');
              }}
            />
            <ToggleSwitchRow
              id="settings-toggle-color-keys"
              label="Finger Zones"
              icon={Sparkles}
              checked={settings.colorCodedKeys}
              isDarkNeon={isDarkNeon}
              isClay={isClay}
              onToggle={(next) => {
                onUpdateSettings((s) => ({ ...s, colorCodedKeys: next }));
                showToast(next ? 'Finger zones on' : 'Finger zones off');
              }}
            />
          </div>

          {settings.showHands && (
            <>
              {/* Hand Opacity Slider */}
              <div className="px-3 py-2.5 rounded-xl kc-subpanel border space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold kc-title">
                  <label htmlFor="settings-hand-opacity" className="flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5 kc-accent-text" />
                    <span>Opacity</span>
                  </label>
                  <span className="font-mono kc-accent-text">
                    {Math.round(settings.handOpacity * 100)}%
                  </span>
                </div>
                <input
                  id="settings-hand-opacity"
                  type="range"
                  min="0.2"
                  max="0.95"
                  step="0.05"
                  value={settings.handOpacity}
                  onChange={(e) => {
                    const opacity = parseFloat(e.target.value);
                    if (!Number.isFinite(opacity)) return;
                    onUpdateSettings((s) => ({ ...s, handOpacity: opacity }));
                  }}
                  className={`w-full h-1.5 cursor-pointer ${sliderAccentClass}`}
                />
              </div>

              {/* Hand Tone Swatches */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider kc-muted block">
                  Hand Tone
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {SKIN_TONE_OPTIONS.map((tone) => {
                    const isSelected = settings.skinTone === tone.id;
                    return (
                      <button
                        key={tone.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          onUpdateSettings((s) => ({ ...s, skinTone: tone.id }));
                          showToast(`Hand tone: ${tone.label}`);
                        }}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition ${getOptionButtonClass(
                          isSelected
                        )}`}
                      >
                        <span
                          className={`w-3 h-3 rounded-full border border-black/15 shrink-0 ${tone.swatch}`}
                        />
                        <span>{tone.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </ControlCard>

        {/* 2. SOUND & AUDIO */}
        <ControlCard
          title="Sound"
          icon={settings.soundEnabled ? Volume2 : VolumeX}
          headerAction={
            settings.soundEnabled ? (
              <button
                type="button"
                aria-label="Test active sound profile"
                onClick={() => soundEngine.playKeyClick(settings.soundProfile)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg kc-btn-secondary border text-[11px] font-bold kc-accent-text transition"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>Test</span>
              </button>
            ) : null
          }
        >
          <ToggleSwitchRow
            id="settings-toggle-sound"
            label="Key Sounds"
            icon={settings.soundEnabled ? Volume2 : VolumeX}
            checked={settings.soundEnabled}
            isDarkNeon={isDarkNeon}
            isClay={isClay}
            onToggle={(next) => {
              onUpdateSettings((s) => ({ ...s, soundEnabled: next }));
              soundEngine.setEnabled(next);
              showToast(next ? 'Sound on' : 'Sound muted');
            }}
          />

          {settings.soundEnabled && (
            <>
              {/* Compact Sound Profile Selector Buttons */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider kc-muted block">
                  Sound Profile
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {SOUND_PROFILE_OPTIONS.map((prof) => {
                    const isSelected = settings.soundProfile === prof.id;
                    return (
                      <button
                        key={prof.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          onUpdateSettings((s) => ({ ...s, soundProfile: prof.id }));
                          soundEngine.playKeyClick(prof.id);
                          showToast(`Sound: ${prof.label}`);
                        }}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition ${getOptionButtonClass(
                          isSelected
                        )}`}
                      >
                        {prof.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Master Volume Slider */}
              <div className="px-3 py-2.5 rounded-xl kc-subpanel border space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold kc-title">
                  <label htmlFor="settings-volume-slider" className="flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 kc-accent-text" />
                    <span>Volume</span>
                  </label>
                  <span className="font-mono kc-accent-text">
                    {Math.round(settings.soundVolume * 100)}%
                  </span>
                </div>
                <input
                  id="settings-volume-slider"
                  type="range"
                  min="0.1"
                  max="1.0"
                  step="0.05"
                  value={settings.soundVolume}
                  onChange={(e) => {
                    const vol = parseFloat(e.target.value);
                    if (!Number.isFinite(vol)) return;
                    onUpdateSettings((s) => ({ ...s, soundVolume: vol }));
                    soundEngine.setVolume(vol);
                  }}
                  className={`w-full h-1.5 cursor-pointer ${sliderAccentClass}`}
                />
              </div>
            </>
          )}
        </ControlCard>

        {/* 3. APPEARANCE */}
        <ControlCard title="Appearance" icon={Palette}>
          {/* Interface Theme Segmented Buttons */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider kc-muted block">
              Interface Theme
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {THEME_OPTIONS.map((opt) => {
                const isSelected = theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setTheme(opt.id);
                      showToast(`Theme: ${opt.name}`);
                    }}
                    className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-bold transition ${getOptionButtonClass(
                      isSelected
                    )}`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-white/50 shrink-0"
                      style={{ background: opt.previewAccent }}
                    />
                    <span className="truncate">{THEME_SHORT_LABELS[opt.id]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Keyboard Style Segmented Buttons */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider kc-muted flex items-center gap-1.5">
              <Keyboard className="w-3.5 h-3.5 kc-accent-text" />
              <span>Keyboard Style</span>
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {KEYBOARD_STYLE_OPTIONS.map((opt) => {
                const isSelected = settings.keyboardStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      onUpdateSettings((s) => ({ ...s, keyboardStyle: opt.id }));
                      showToast(`Keyboard: ${opt.label}`);
                    }}
                    className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-bold transition ${getOptionButtonClass(
                      isSelected
                    )}`}
                  >
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${opt.swatch}`} />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Display Size Segmented Buttons */}
          <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl kc-subpanel border">
            <span className="flex items-center gap-2 text-xs font-bold kc-title">
              <Type className="w-4 h-4 kc-accent-text shrink-0" />
              <span>Display Size</span>
            </span>
            <div className="flex items-center gap-1" role="group" aria-label="Display Size">
              {FONT_SIZE_OPTIONS.map((fs) => {
                const isSelected = settings.fontSize === fs.id;
                return (
                  <button
                    key={fs.id}
                    type="button"
                    title={fs.title}
                    aria-label={fs.title}
                    aria-pressed={isSelected}
                    onClick={() => {
                      onUpdateSettings((s) => ({ ...s, fontSize: fs.id }));
                      showToast(`Text size: ${fs.label}`);
                    }}
                    className={`w-8 h-7 rounded-lg border text-xs font-extrabold transition flex items-center justify-center ${getOptionButtonClass(
                      isSelected
                    )}`}
                  >
                    {fs.label}
                  </button>
                );
              })}
            </div>
          </div>
        </ControlCard>

        {/* 4. BEHAVIOR & PRIVACY */}
        <ControlCard title="Behavior" icon={ShieldCheck}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <ToggleSwitchRow
              id="settings-stop-error"
              label="Strict Keys"
              icon={ShieldCheck}
              checked={settings.stopOnError}
              isDarkNeon={isDarkNeon}
              isClay={isClay}
              onToggle={(next) => {
                onUpdateSettings((s) => ({ ...s, stopOnError: next }));
                showToast(next ? 'Strict keys on' : 'Strict keys off');
              }}
            />
            <ToggleSwitchRow
              id="settings-live-hud"
              label="Live WPM"
              icon={Zap}
              checked={settings.showLiveHud}
              isDarkNeon={isDarkNeon}
              isClay={isClay}
              onToggle={(next) => {
                onUpdateSettings((s) => ({ ...s, showLiveHud: next }));
                showToast(next ? 'Live WPM on' : 'Live WPM hidden');
              }}
            />
            <ToggleSwitchRow
              id="settings-high-contrast"
              label="High Contrast"
              icon={SunMoon}
              checked={settings.highContrast}
              isDarkNeon={isDarkNeon}
              isClay={isClay}
              onToggle={(next) => {
                onUpdateSettings((s) => ({ ...s, highContrast: next }));
                showToast(next ? 'High contrast on' : 'Standard contrast');
              }}
            />
            <ToggleSwitchRow
              id="settings-dyslexic"
              label="Dyslexic Font"
              icon={Type}
              checked={settings.dyslexicFont}
              isDarkNeon={isDarkNeon}
              isClay={isClay}
              onToggle={(next) => {
                onUpdateSettings((s) => ({ ...s, dyslexicFont: next }));
                showToast(next ? 'Dyslexic font on' : 'Default font');
              }}
            />
          </div>

          <ToggleSwitchRow
            id="settings-analytics-optout"
            label="Analytics Opt-Out"
            icon={Activity}
            checked={analyticsOptOutState}
            isDarkNeon={isDarkNeon}
            isClay={isClay}
            onToggle={(next) => {
              setAnalyticsOptOut(next);
              setAnalyticsOptOutState(next);
              onAnalyticsPreferenceChange?.();
              showToast(next ? 'Analytics opted out' : 'Analytics active');
            }}
          />
        </ControlCard>
      </div>
    </div>
  );
};
