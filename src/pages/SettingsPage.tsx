import React, { useState, useRef, useEffect } from 'react';
import {
  Sliders,
  Volume2,
  Hand,
  Eye,
  Type,
  ArrowLeft,
  Check,
  RotateCcw,
  Sparkles,
  VolumeX,
  Play,
  ShieldCheck,
  Palette,
  Keyboard
} from 'lucide-react';
import { AppSettings, HandSkinTone, SoundProfile, FontSizePreference, KeyboardStyle } from '../types';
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
    }, 2500);
  };

  const skinToneOptions: Array<{ id: HandSkinTone; label: string; swatch: string }> = [
    { id: 'medium-light', label: 'Medium-Light', swatch: 'bg-[#f5c6a5]' },
    { id: 'fair', label: 'Fair Light', swatch: 'bg-[#ffdfc4]' },
    { id: 'golden', label: 'Golden Warm', swatch: 'bg-[#d89f76]' },
    { id: 'deep', label: 'Deep Rich', swatch: 'bg-[#8d5524]' },
    { id: 'cyber', label: 'Cyber Blue', swatch: 'bg-[#38bdf8]' }
  ];

  const soundProfileOptions: Array<{ id: SoundProfile; name: string; desc: string }> = [
    { id: 'tactile', name: 'Tactile Brown', desc: 'Balanced mechanical click with smooth return' },
    { id: 'clicky', name: 'Clicky Blue', desc: 'Crisp, high-pitched mechanical tactile response' },
    { id: 'thock', name: 'Deep Thock', desc: 'Deep bass acoustic signature from lubed linear switches' },
    { id: 'gentle', name: 'Gentle Tick', desc: 'Subtle minimalist feedback for quiet environments' },
    { id: 'soft', name: 'Soft Whisper', desc: 'Muted tactile dampening' }
  ];

  const keyboardStyleOptions: Array<{ id: KeyboardStyle; label: string }> = [
    { id: 'glass', label: 'Glass' },
    { id: 'marble', label: 'Marble' },
    { id: 'classic', label: 'Classic' }
  ];

  return (
    <div className="w-full max-w-[1240px] mx-auto px-4 sm:px-6 py-6 pb-28 select-none animate-fadeIn">
      {/* Toast Alert Notification */}
      {toastMessage && (
        <div
          className={`fixed top-20 right-6 z-50 text-white px-5 py-3 rounded-2xl shadow-xl border flex items-center gap-2 animate-scaleUp ${
            isDarkNeon
              ? 'bg-[#0B1835] border-[rgba(0,190,255,0.4)] shadow-[0_0_24px_rgba(0,184,255,0.28)]'
              : 'bg-[#08254B] border-white/20'
          }`}
        >
          <Check className={`w-4 h-4 ${isDarkNeon ? 'text-[#00E59B]' : 'text-emerald-400'}`} />
          <span className="text-xs font-bold">{toastMessage}</span>
        </div>
      )}

      {/* Top Breadcrumb & Return to Practice Button */}
      <div className="flex items-center justify-between mb-6">
        <button
          type="button"
          onClick={onNavigateToPractice}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full kc-btn-secondary text-xs font-semibold shadow-xs border transition-all hover:-translate-x-0.5"
        >
          <ArrowLeft className="w-4 h-4 kc-accent-text" />
          <span>Return to Practice</span>
        </button>

        <div className="flex items-center gap-2 text-xs kc-muted font-medium">
          <Sliders className="w-4 h-4 kc-accent-text" />
          <span>Application Settings</span>
          <span>•</span>
          <span>Saved Automatically</span>
        </div>
      </div>

      {/* Hero Header Section */}
      <div className="p-6 sm:p-8 rounded-[32px] glass-card border mb-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full kc-badge-accent text-xs font-bold mb-3 border">
            <Sliders className="w-3.5 h-3.5" />
            <span>Preferences & Customization</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold kc-title tracking-tight mb-2">
            Configure Your Typing Environment
          </h1>
          <p className="text-sm sm:text-base kc-muted leading-relaxed max-w-2xl">
            Tailor the visual hand guides, synthesized mechanical switch acoustics, typography,
            and strictness rules to match your personal touch-typing goals.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            onResetSettings();
            showToast('All settings reset to defaults');
          }}
          className="px-4 py-2.5 rounded-2xl kc-btn-secondary border text-xs font-bold transition flex items-center gap-1.5 shrink-0 shadow-xs"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset All to Defaults</span>
        </button>
      </div>

      {/* Main Settings Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* SECTION 1: HAND GUIDES & OVERLAY */}
        <div className="p-6 rounded-[28px] glass-card border space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b kc-divider">
            <div className="p-2 rounded-xl kc-badge-accent border">
              <Hand className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold kc-title">Hand Guides & Overlay</h2>
              <p className="text-xs kc-muted">Anatomical 3D hands with real-time finger positioning</p>
            </div>
          </div>

          {/* Toggle Hands */}
          <div className="flex items-center justify-between p-3 rounded-2xl kc-subpanel border">
            <div>
              <label htmlFor="settings-toggle-hands" className="text-xs font-bold kc-title block cursor-pointer">
                Show Translucent Hands
              </label>
              <span className="text-[11px] kc-muted">
                Displays ergonomic guide hands above virtual keyboard
              </span>
            </div>
            <input
              id="settings-toggle-hands"
              type="checkbox"
              checked={settings.showHands}
              onChange={(e) => {
                onUpdateSettings((s) => ({ ...s, showHands: e.target.checked }));
                showToast(e.target.checked ? 'Hand guides enabled' : 'Hand guides hidden');
              }}
              className="w-4 h-4 accent-[#087bee] rounded cursor-pointer"
            />
          </div>

          {settings.showHands && (
            <div className="space-y-4 pt-1">
              {/* Hand Transparency */}
              <div>
                <div className="flex justify-between text-xs font-semibold kc-title mb-1.5">
                  <label htmlFor="settings-hand-opacity">Hand Transparency</label>
                  <span className="font-extrabold kc-accent-text">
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
                    onUpdateSettings((s) => ({
                      ...s,
                      handOpacity: opacity
                    }));
                  }}
                  className="w-full accent-[#087bee] cursor-pointer"
                />
              </div>

              {/* Skin Tone Palette Swatches */}
              <div>
                <span className="block text-xs font-semibold kc-title mb-2">
                  Hand Tone Theme
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {skinToneOptions.map((tone) => {
                    const isSelected = settings.skinTone === tone.id;
                    return (
                      <button
                        key={tone.id}
                        type="button"
                        onClick={() => {
                          onUpdateSettings((s) => ({ ...s, skinTone: tone.id }));
                          showToast(`Hand tone changed to ${tone.label}`);
                        }}
                        className={`flex items-center gap-2 p-2 rounded-xl border text-xs font-semibold transition ${
                          isSelected
                            ? isDarkNeon
                              ? 'bg-[#00B8FF]/20 border-[#00F0FF] text-[#00F0FF] ring-1 ring-[#00F0FF]'
                              : isClay
                              ? 'bg-[#FDBCB4] border-2 border-white/85 text-[#1F2937] shadow-[inset_-2px_-2px_4px_rgba(0,0,0,0.08),3px_3px_8px_rgba(0,0,0,0.1)]'
                              : 'bg-[#dceeff] border-[#087bee] text-[#087bee] ring-1 ring-[#087bee]'
                            : 'kc-subpanel hover:opacity-90'
                        }`}
                      >
                        <span className={`w-4 h-4 rounded-full border border-black/10 shrink-0 ${tone.swatch}`} />
                        <span className="truncate">{tone.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Color Coded Finger Zones (always accessible even when hands are hidden) */}
          <div className="flex items-center justify-between p-3 rounded-2xl kc-subpanel border">
            <div>
              <label htmlFor="settings-toggle-color-keys" className="text-xs font-bold kc-title block cursor-pointer">
                Color-Coded Finger Zones
              </label>
              <span className="text-[11px] kc-muted">
                Tints keys according to the assigned touch finger
              </span>
            </div>
            <input
              id="settings-toggle-color-keys"
              type="checkbox"
              checked={settings.colorCodedKeys}
              onChange={(e) => {
                onUpdateSettings((s) => ({ ...s, colorCodedKeys: e.target.checked }));
                showToast(e.target.checked ? 'Color-coded zones enabled' : 'Color zones disabled');
              }}
              className="w-4 h-4 accent-[#087bee] rounded cursor-pointer"
            />
          </div>
        </div>

        {/* SECTION 2: MECHANICAL AUDIO FEEDBACK */}
        <div className="p-6 rounded-[28px] glass-card border space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b kc-divider">
            <div className="p-2 rounded-xl kc-badge-accent border">
              <Volume2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold kc-title">Mechanical Audio Feedback</h2>
              <p className="text-xs kc-muted">Synthesized switch acoustics using Web Audio API</p>
            </div>
          </div>

          {/* Toggle Audio */}
          <div className="flex items-center justify-between p-3 rounded-2xl kc-subpanel border">
            <div>
              <label htmlFor="settings-toggle-sound" className="text-xs font-bold kc-title block cursor-pointer">
                Keystroke Sound Effects
              </label>
              <span className="text-[11px] kc-muted">
                Auditory clicks for tactile cadence reinforcement
              </span>
            </div>
            <input
              id="settings-toggle-sound"
              type="checkbox"
              checked={settings.soundEnabled}
              onChange={(e) => {
                const val = e.target.checked;
                onUpdateSettings((s) => ({ ...s, soundEnabled: val }));
                soundEngine.setEnabled(val);
                showToast(val ? 'Audio feedback enabled' : 'Audio muted');
              }}
              className="w-4 h-4 accent-[#087bee] rounded cursor-pointer"
            />
          </div>

          {settings.soundEnabled && (
            <div className="space-y-4 pt-1">
              {/* Switch Profiles List with Test Buttons */}
              <div>
                <span className="block text-xs font-semibold kc-title mb-2">
                  Switch Sound Profile
                </span>
                <div className="space-y-2">
                  {soundProfileOptions.map((prof) => {
                    const isSelected = settings.soundProfile === prof.id;
                    return (
                      <div
                        key={prof.id}
                        className={`p-3 rounded-xl border flex items-center justify-between transition ${
                          isSelected
                            ? isDarkNeon
                              ? 'bg-[#00B8FF]/18 border-[#00F0FF] text-[#00F0FF]'
                              : 'bg-[#dceeff] border-[#087bee] text-[#087bee]'
                            : 'kc-subpanel hover:opacity-90'
                        }`}
                      >
                        <div
                          className="flex-1 cursor-pointer"
                          onClick={() => {
                            onUpdateSettings((s) => ({ ...s, soundProfile: prof.id }));
                            soundEngine.playKeyClick(prof.id);
                            showToast(`Profile changed to ${prof.name}`);
                          }}
                        >
                          <div className="text-xs font-bold">{prof.name}</div>
                          <div className="text-[11px] kc-muted">{prof.desc}</div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playKeyClick(prof.id);
                          }}
                          title="Test Click Sound"
                          className="px-2.5 py-1 rounded-lg kc-btn-secondary border text-xs font-bold kc-accent-text shadow-2xs flex items-center gap-1 shrink-0"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>Test</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Master Volume */}
              <div>
                <div className="flex justify-between text-xs font-semibold kc-title mb-1.5">
                  <label htmlFor="settings-volume-slider">Acoustic Volume</label>
                  <span className="font-extrabold kc-accent-text">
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
                  className="w-full accent-[#087bee] cursor-pointer"
                />
              </div>
            </div>
          )}
        </div>

        {/* SECTION 3: TYPING PREFERENCES & RULES */}
        <div className="p-6 rounded-[28px] glass-card border space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b kc-divider">
            <div className="p-2 rounded-xl kc-badge-accent border">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold kc-title">Typing Rules & Discipline</h2>
              <p className="text-xs kc-muted">Enforce muscle memory and accuracy standards</p>
            </div>
          </div>

          {/* Stop on error */}
          <div className="flex items-center justify-between p-3 rounded-2xl kc-subpanel border">
            <div>
              <label htmlFor="settings-stop-error" className="text-xs font-bold kc-title block cursor-pointer">
                Strict Muscle Memory (Require Correct Key)
              </label>
              <span className="text-[11px] kc-muted">
                Pauses the cursor on a mistake until the correct key is struck
              </span>
            </div>
            <input
              id="settings-stop-error"
              type="checkbox"
              checked={settings.stopOnError}
              onChange={(e) => {
                onUpdateSettings((s) => ({ ...s, stopOnError: e.target.checked }));
                showToast(e.target.checked ? 'Strict correction enabled' : 'Strict correction disabled');
              }}
              className="w-4 h-4 accent-[#087bee] rounded cursor-pointer"
            />
          </div>

          {/* Live Top HUD */}
          <div className="flex items-center justify-between p-3 rounded-2xl kc-subpanel border">
            <div>
              <label htmlFor="settings-live-hud" className="text-xs font-bold kc-title block cursor-pointer">
                Show Live WPM in Top Bar
              </label>
              <span className="text-[11px] kc-muted">
                Displays instantaneous speed counter during active typing drills
              </span>
            </div>
            <input
              id="settings-live-hud"
              type="checkbox"
              checked={settings.showLiveHud}
              onChange={(e) => {
                onUpdateSettings((s) => ({ ...s, showLiveHud: e.target.checked }));
                showToast(e.target.checked ? 'Live HUD enabled' : 'Live HUD hidden');
              }}
              className="w-4 h-4 accent-[#087bee] rounded cursor-pointer"
            />
          </div>
        </div>

        {/* SECTION 4: THEME, FONT & ACCESSIBILITY */}
        <div className="p-6 rounded-[28px] glass-card border space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b kc-divider">
            <div className="p-2 rounded-xl kc-badge-accent border">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold kc-title">Theme & Keyboard Appearance</h2>
              <p className="text-xs kc-muted">Visual interface theme, keyboard texture, typography, and contrast</p>
            </div>
          </div>

          {/* Interface Theme Switcher (synced with Header Themes menu) */}
          <div className="p-3.5 rounded-2xl kc-subpanel border">
            <span className="text-xs font-bold kc-title block mb-2.5">
              Interface Theme
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {THEME_OPTIONS.map((opt) => {
                const isSelected = theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setTheme(opt.id);
                      showToast(`Interface theme set to ${opt.name}`);
                    }}
                    className={`flex items-center gap-3 p-3 rounded-2xl border text-left transition ${
                      isSelected
                        ? isDarkNeon
                          ? 'bg-gradient-to-r from-[#00B8FF]/20 to-[#8B35FF]/20 border-[#00F0FF] shadow-[0_0_16px_rgba(0,184,255,0.2)]'
                          : isClay
                          ? 'clay-pill-press bg-[#FDBCB4] border-[3px] border-white/85 shadow-[inset_-3px_-3px_6px_rgba(0,0,0,0.08),5px_5px_12px_rgba(0,0,0,0.12)]'
                          : 'border-[#087bee] bg-blue-50/70 shadow-xs'
                        : 'kc-subpanel hover:opacity-90'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl shrink-0 border flex items-end justify-end p-1 shadow-xs ${
                        isClay ? 'border-white/80' : 'border-white/25'
                      }`}
                      style={{ background: opt.previewBg }}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/50"
                        style={{ background: opt.previewAccent }}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-extrabold kc-title truncate">{opt.name}</div>
                      <div className="text-[10px] kc-muted truncate">{opt.subtitle}</div>
                    </div>
                    {isSelected && <Check className="w-4 h-4 kc-accent-text shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Keyboard style option [Glass, Marble, Classic] */}
          <div className="p-3.5 rounded-2xl kc-subpanel border">
            <span className="text-xs font-bold kc-title block mb-2.5">
              Keyboard style
            </span>
            <div className="grid grid-cols-3 gap-2.5">
              {keyboardStyleOptions.map((opt) => {
                const isSelected = settings.keyboardStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onUpdateSettings((s) => ({ ...s, keyboardStyle: opt.id }));
                      showToast(`Keyboard style set to ${opt.label}`);
                    }}
                    className={`flex flex-col items-center justify-between p-3 rounded-2xl transition-all cursor-pointer ${
                      isSelected
                        ? isDarkNeon
                          ? 'border-2 border-[#00F0FF] bg-[#00B8FF]/20 shadow-[0_0_16px_rgba(0,240,255,0.25)] -translate-y-0.5'
                          : isClay
                          ? 'border-[3px] border-white/85 bg-[#ADD8E6] shadow-[inset_-3px_-3px_6px_rgba(0,0,0,0.08),5px_5px_12px_rgba(0,0,0,0.12)] -translate-y-0.5'
                          : 'border-2 border-[#168bff] bg-blue-50/70 shadow-[0_4px_14px_rgba(22,139,255,0.22)] ring-1 ring-[#168bff]/30 -translate-y-0.5'
                        : isDarkNeon
                        ? 'border border-[rgba(0,190,255,0.22)] bg-[#030817]/60 hover:border-[#00F0FF]/50'
                        : isClay
                        ? 'border-2 border-white/80 bg-white/60 hover:bg-white/80 shadow-2xs'
                        : 'border border-slate-200 bg-white hover:bg-slate-50/90 hover:border-slate-300 shadow-2xs'
                    }`}
                  >
                    {/* 2x2 Miniature Keycaps Preview matching screenshot */}
                    <div className="w-12 h-12 flex items-center justify-center mb-1.5">
                      {opt.id === 'glass' && (
                        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#dceeff]/60 border border-[#b9dcfe]/80 shadow-2xs">
                          <div className="w-4 h-4 rounded-full bg-white/95 border border-white shadow-[0_1px_2px_rgba(8,123,238,0.25)] flex items-center justify-center text-[8px] font-bold text-[#15345C]">W</div>
                          <div className="w-4 h-4 rounded-full bg-white/95 border border-white shadow-[0_1px_2px_rgba(8,123,238,0.25)] flex items-center justify-center text-[8px] font-bold text-[#15345C]">E</div>
                          <div className="w-4 h-4 rounded-full bg-white/95 border border-white shadow-[0_1px_2px_rgba(8,123,238,0.25)] flex items-center justify-center text-[8px] font-bold text-[#15345C]">S</div>
                          <div className="w-4 h-4 rounded-full bg-white/95 border border-white shadow-[0_1px_2px_rgba(8,123,238,0.25)] flex items-center justify-center text-[8px] font-bold text-[#15345C]">D</div>
                        </div>
                      )}
                      {opt.id === 'marble' && (
                        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200 shadow-2xs">
                          <div className="w-4 h-4 rounded-md bg-gradient-to-b from-white to-slate-200 border border-slate-300 shadow-[0_1px_2px_rgba(0,0,0,0.1)] flex items-center justify-center text-[8px] font-bold text-slate-700">W</div>
                          <div className="w-4 h-4 rounded-md bg-gradient-to-b from-white to-slate-200 border border-slate-300 shadow-[0_1px_2px_rgba(0,0,0,0.1)] flex items-center justify-center text-[8px] font-bold text-slate-700">E</div>
                          <div className="w-4 h-4 rounded-md bg-gradient-to-b from-white to-slate-200 border border-slate-300 shadow-[0_1px_2px_rgba(0,0,0,0.1)] flex items-center justify-center text-[8px] font-bold text-slate-700">S</div>
                          <div className="w-4 h-4 rounded-md bg-gradient-to-b from-white to-slate-200 border border-slate-300 shadow-[0_1px_2px_rgba(0,0,0,0.1)] flex items-center justify-center text-[8px] font-bold text-slate-700">D</div>
                        </div>
                      )}
                      {opt.id === 'classic' && (
                        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-200/80 border border-slate-300 shadow-2xs">
                          <div className="w-4 h-4 rounded-xs bg-[#f8fafc] border-t border-l border-r border-white border-b-2 border-b-slate-400 shadow-[0_1px_2px_rgba(0,0,0,0.15)] flex items-center justify-center text-[8px] font-extrabold text-slate-800">W</div>
                          <div className="w-4 h-4 rounded-xs bg-[#f8fafc] border-t border-l border-r border-white border-b-2 border-b-slate-400 shadow-[0_1px_2px_rgba(0,0,0,0.15)] flex items-center justify-center text-[8px] font-extrabold text-slate-800">E</div>
                          <div className="w-4 h-4 rounded-xs bg-[#f8fafc] border-t border-l border-r border-white border-b-2 border-b-slate-400 shadow-[0_1px_2px_rgba(0,0,0,0.15)] flex items-center justify-center text-[8px] font-extrabold text-slate-800">S</div>
                          <div className="w-4 h-4 rounded-xs bg-[#f8fafc] border-t border-l border-r border-white border-b-2 border-b-slate-400 shadow-[0_1px_2px_rgba(0,0,0,0.15)] flex items-center justify-center text-[8px] font-extrabold text-slate-800">D</div>
                        </div>
                      )}
                    </div>

                    {/* Label below */}
                    <span
                      className={`text-xs font-bold transition-colors ${
                        isSelected ? 'kc-accent-text' : 'kc-title'
                      }`}
                    >
                      {opt.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Font Size Selector */}
          <div className="p-3 rounded-2xl kc-subpanel border">
            <label htmlFor="settings-font-size" className="text-xs font-bold kc-title block mb-1">
              Typing Display Font Size
            </label>
            <select
              id="settings-font-size"
              value={settings.fontSize}
              onChange={(e) => {
                const fs = e.target.value as FontSizePreference;
                onUpdateSettings((s) => ({ ...s, fontSize: fs }));
                showToast(`Font scale updated to ${fs}`);
              }}
              className="w-full text-xs py-2 px-3 rounded-xl border kc-input font-semibold focus:outline-none focus:ring-2 focus:ring-[#00B8FF]"
            >
              <option value="extralarge">Extra Large (XL - Default)</option>
              <option value="large">Large (+15% Magnification)</option>
              <option value="standard">Standard</option>
              <option value="small">Small (Compact)</option>
            </select>
          </div>

          {/* High Contrast Mode */}
          <div className="flex items-center justify-between p-3 rounded-2xl kc-subpanel border">
            <div>
              <label htmlFor="settings-high-contrast" className="text-xs font-bold kc-title block cursor-pointer">
                High Contrast Mode (WCAG AAA)
              </label>
              <span className="text-[11px] kc-muted">
                Increases border emphasis and switches to ultra-high text contrast
              </span>
            </div>
            <input
              id="settings-high-contrast"
              type="checkbox"
              checked={settings.highContrast}
              onChange={(e) => {
                onUpdateSettings((s) => ({ ...s, highContrast: e.target.checked }));
                showToast(e.target.checked ? 'High contrast enabled' : 'Standard contrast restored');
              }}
              className="w-4 h-4 accent-[#087bee] rounded cursor-pointer"
            />
          </div>

          {/* Dyslexia-Friendly Lettering */}
          <div className="flex items-center justify-between p-3 rounded-2xl kc-subpanel border">
            <div>
              <label htmlFor="settings-dyslexic" className="text-xs font-bold kc-title block cursor-pointer">
                Dyslexia-Friendly Lettering
              </label>
              <span className="text-[11px] kc-muted">
                Weighted letterform baselines to prevent character inversion
              </span>
            </div>
            <input
              id="settings-dyslexic"
              type="checkbox"
              checked={settings.dyslexicFont}
              onChange={(e) => {
                onUpdateSettings((s) => ({ ...s, dyslexicFont: e.target.checked }));
                showToast(e.target.checked ? 'Dyslexic font enabled' : 'Lora font restored');
              }}
              className="w-4 h-4 accent-[#087bee] rounded cursor-pointer"
            />
          </div>

          {/* Anonymous Analytics Opt-Out */}
          <div className="flex items-center justify-between p-3 rounded-2xl kc-subpanel border">
            <div className="pr-3">
              <label
                htmlFor="settings-analytics-optout"
                className="text-xs font-bold kc-title block cursor-pointer"
              >
                Opt Out of Anonymous Site Analytics
              </label>
              <span className="text-[11px] kc-muted">
                Disables anonymous page-view & active-time tracking (KeyCraft never logs typed text or keystrokes)
              </span>
            </div>
            <input
              id="settings-analytics-optout"
              type="checkbox"
              checked={analyticsOptOutState}
              onChange={(e) => {
                const next = e.target.checked;
                setAnalyticsOptOut(next);
                setAnalyticsOptOutState(next);
                onAnalyticsPreferenceChange?.();
                showToast(next ? 'Anonymous analytics disabled' : 'Anonymous analytics enabled');
              }}
              className="w-4 h-4 accent-[#087bee] rounded cursor-pointer shrink-0"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
