import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Check,
  ChevronRight,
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
  X,
  Zap
} from 'lucide-react';
import {
  AppSettings,
  AppTheme,
  FontFamilyPreference,
  FontSizePreference,
  HandSkinTone,
  KeyboardStyle,
  SoundProfile
} from '../types';
import { soundEngine } from '../utils/soundEngine';
import { isAnalyticsOptedOut, setAnalyticsOptOut } from '../services/analyticsService';
import { useTheme } from '../context/ThemeContext';
import { THEME_OPTIONS } from '../utils/themeStorage';
import { DEFAULT_SETTINGS } from '../utils/settingsStorage';
import { getFontOption } from '../utils/fontRegistry';
import { FontPickerModal } from '../components/FontPickerModal';
import { ThemeIcon } from '../components/ThemeIcon';
import { cn } from '@/src/lib/utils';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/src/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/src/components/ui/select';
import { Switch } from '@/src/components/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '@/src/components/ui/toggle-group';
import { Separator } from '@/src/components/ui/separator';
import { Button } from '@/src/components/ui/button';
import { Label } from '@/src/components/ui/label';
import { Badge } from '@/src/components/ui/badge';

interface SettingsPageProps {
  settings: AppSettings;
  onUpdateSettings: (updater: (prev: AppSettings) => AppSettings) => void;
  onResetSettings: () => void;
  onNavigateToPractice: () => void;
  onAnalyticsPreferenceChange?: () => void;
}

type SettingsSectionTab = 'all' | 'guides' | 'sound' | 'appearance' | 'behavior';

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
  { id: 'tactile', label: 'Tactile Brown' },
  { id: 'clicky', label: 'Clicky Blue' },
  { id: 'thock', label: 'Deep Thock' },
  { id: 'gentle', label: 'Gentle Linear' },
  { id: 'soft', label: 'Soft Mute' }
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

interface SwitchRowProps {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
}

const SwitchRow: React.FC<SwitchRowProps> = ({
  id,
  label,
  icon: Icon,
  checked,
  onCheckedChange
}) => (
  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-border bg-muted/45">
    <Label
      htmlFor={id}
      className="flex items-center gap-2 text-xs font-bold text-foreground cursor-pointer select-none min-w-0"
    >
      <Icon className="size-3.5 kc-accent-text shrink-0" />
      <span className="truncate">{label}</span>
    </Label>
    <Switch id={id} aria-label={label} checked={checked} onCheckedChange={onCheckedChange} />
  </div>
);

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  onUpdateSettings,
  onResetSettings,
  onNavigateToPractice,
  onAnalyticsPreferenceChange
}) => {
  const { theme, setTheme } = useTheme();
  const [activeSection, setActiveSection] = useState<SettingsSectionTab>('all');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [fontPickerOpen, setFontPickerOpen] = useState<boolean>(false);
  const [analyticsOptOutState, setAnalyticsOptOutState] = useState<boolean>(() =>
    isAnalyticsOptedOut()
  );
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const effectiveFontFamily =
    settings.fontFamily === 'default' ? DEFAULT_SETTINGS.fontFamily : settings.fontFamily;
  const activeFontMeta = getFontOption(effectiveFontFamily);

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

  const handleSelectFontFamily = (nextFont: FontFamilyPreference) => {
    const label = getFontOption(nextFont).label;
    onUpdateSettings((s) => ({
      ...s,
      fontFamily: nextFont,
      dyslexicFont: nextFont === 'opendyslexic'
    }));
    showToast(`Font: ${label}`);
  };

  const activeToggleItemClass =
    'text-foreground data-[state=on]:border-primary data-[state=on]:bg-accent data-[state=on]:text-accent-foreground data-[state=on]:ring-1 data-[state=on]:ring-primary';

  const renderGuidesCard = () => (
    <Card className="glass-card border border-border rounded-2xl gap-3 py-4">
      <CardHeader className="px-4 sm:px-5 pb-3 border-b border-border">
        <div className="flex items-center gap-2.5">
          <span className="size-7 rounded-lg bg-accent text-accent-foreground border border-border flex items-center justify-center shrink-0">
            <Hand className="size-4" />
          </span>
          <div className="flex flex-col gap-0.5 min-w-0">
            <CardTitle className="text-sm font-extrabold text-foreground">Hand Guides</CardTitle>
            <CardDescription className="text-[11px]">Visual finger overlay</CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="px-4 sm:px-5 flex flex-col gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <SwitchRow
            id="settings-toggle-hands"
            label="Show Hands"
            icon={Hand}
            checked={settings.showHands}
            onCheckedChange={(next) => {
              onUpdateSettings((s) => ({ ...s, showHands: next }));
              showToast(next ? 'Hands on' : 'Hands off');
            }}
          />
          <SwitchRow
            id="settings-toggle-color-keys"
            label="Finger Zones"
            icon={Sparkles}
            checked={settings.colorCodedKeys}
            onCheckedChange={(next) => {
              onUpdateSettings((s) => ({ ...s, colorCodedKeys: next }));
              showToast(next ? 'Finger zones on' : 'Finger zones off');
            }}
          />
        </div>

        {settings.showHands && (
          <>
            <div className="px-3 py-2.5 rounded-xl border border-border bg-muted/45 flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-foreground">
                <Label htmlFor="settings-hand-opacity" className="text-xs font-bold gap-1.5">
                  <Eye className="size-3.5 kc-accent-text" />
                  <span>Opacity</span>
                </Label>
                <Badge variant="secondary" className="font-mono text-[11px] tabular-nums">
                  {Math.round(settings.handOpacity * 100)}%
                </Badge>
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
                className="w-full h-1.5 cursor-pointer accent-primary"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Hand Tone
              </span>
              <ToggleGroup
                type="single"
                variant="outline"
                size="sm"
                spacing={2}
                aria-label="Hand Tone"
                value={settings.skinTone}
                onValueChange={(next) => {
                  if (!next) return;
                  const tone = next as HandSkinTone;
                  const label = SKIN_TONE_OPTIONS.find((t) => t.id === tone)?.label ?? tone;
                  onUpdateSettings((s) => ({ ...s, skinTone: tone }));
                  showToast(`Hand tone: ${label}`);
                }}
                className="flex-wrap justify-start w-full"
              >
                {SKIN_TONE_OPTIONS.map((tone) => (
                  <ToggleGroupItem
                    key={tone.id}
                    value={tone.id}
                    className={cn(
                      'gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold',
                      activeToggleItemClass
                    )}
                  >
                    <span
                      className={cn(
                        'size-3 rounded-full border border-black/15 shrink-0',
                        tone.swatch
                      )}
                    />
                    <span>{tone.label}</span>
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );

  const renderSoundCard = () => (
    <Card className="glass-card border border-border rounded-2xl gap-3 py-4">
      <CardHeader className="px-4 sm:px-5 pb-3 border-b border-border">
        <div className="flex items-center gap-2.5">
          <span className="size-7 rounded-lg bg-accent text-accent-foreground border border-border flex items-center justify-center shrink-0">
            {settings.soundEnabled ? (
              <Volume2 className="size-4" />
            ) : (
              <VolumeX className="size-4" />
            )}
          </span>
          <div className="flex flex-col gap-0.5 min-w-0">
            <CardTitle className="text-sm font-extrabold text-foreground">Sound</CardTitle>
            <CardDescription className="text-[11px]">Mechanical switch acoustics</CardDescription>
          </div>
        </div>
        {settings.soundEnabled && (
          <CardAction>
            <Button
              type="button"
              variant="outline"
              size="xs"
              aria-label="Test active sound profile"
              onClick={() => soundEngine.playKeyClick(settings.soundProfile)}
              className="rounded-lg font-bold text-foreground"
            >
              <Play data-icon="inline-start" className="fill-current" />
              Test
            </Button>
          </CardAction>
        )}
      </CardHeader>

      <CardContent className="px-4 sm:px-5 flex flex-col gap-3">
        <SwitchRow
          id="settings-toggle-sound"
          label="Key Sounds"
          icon={settings.soundEnabled ? Volume2 : VolumeX}
          checked={settings.soundEnabled}
          onCheckedChange={(next) => {
            onUpdateSettings((s) => ({ ...s, soundEnabled: next }));
            soundEngine.setEnabled(next);
            showToast(next ? 'Sound on' : 'Sound muted');
          }}
        />

        {settings.soundEnabled && (
          <>
            <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl border border-border bg-muted/45">
              <Label htmlFor="settings-sound-profile" className="text-xs font-bold text-foreground shrink-0">
                Sound Profile
              </Label>
              <Select
                value={settings.soundProfile}
                onValueChange={(value) => {
                  const prof = value as SoundProfile;
                  const label =
                    SOUND_PROFILE_OPTIONS.find((opt) => opt.id === prof)?.label ?? prof;
                  onUpdateSettings((s) => ({ ...s, soundProfile: prof }));
                  soundEngine.playKeyClick(prof);
                  showToast(`Sound: ${label}`);
                }}
              >
                <SelectTrigger
                  id="settings-sound-profile"
                  size="sm"
                  aria-label="Sound Profile"
                  className="w-44 text-xs font-bold"
                >
                  <SelectValue placeholder="Choose profile" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {SOUND_PROFILE_OPTIONS.map((prof) => (
                      <SelectItem key={prof.id} value={prof.id} className="text-xs font-medium">
                        {prof.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            <div className="px-3 py-2.5 rounded-xl border border-border bg-muted/45 flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-foreground">
                <Label htmlFor="settings-volume-slider" className="text-xs font-bold gap-1.5">
                  <Volume2 className="size-3.5 kc-accent-text" />
                  <span>Volume</span>
                </Label>
                <Badge variant="secondary" className="font-mono text-[11px] tabular-nums">
                  {Math.round(settings.soundVolume * 100)}%
                </Badge>
              </div>
              <input
                id="settings-volume-slider"
                type="range"
                min="0"
                max="1.0"
                step="0.05"
                value={settings.soundVolume}
                onChange={(e) => {
                  const vol = parseFloat(e.target.value);
                  if (!Number.isFinite(vol)) return;
                  onUpdateSettings((s) => ({ ...s, soundVolume: vol }));
                  soundEngine.setVolume(vol);
                }}
                className="w-full h-1.5 cursor-pointer accent-primary"
              />
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );

  const renderAppearanceCard = () => (
    <Card className="glass-card border border-border rounded-2xl gap-3 py-4">
      <CardHeader className="px-4 sm:px-5 pb-3 border-b border-border">
        <div className="flex items-center gap-2.5">
          <span className="size-7 rounded-lg bg-accent text-accent-foreground border border-border flex items-center justify-center shrink-0">
            <Palette className="size-4" />
          </span>
          <div className="flex flex-col gap-0.5 min-w-0">
            <CardTitle className="text-sm font-extrabold text-foreground">Appearance</CardTitle>
            <CardDescription className="text-[11px]">Theme, keyboard, typography</CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="px-4 sm:px-5 flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Interface Theme
          </span>
          <ToggleGroup
            type="single"
            variant="outline"
            spacing={2}
            aria-label="Interface Theme"
            value={theme}
            onValueChange={(next) => {
              if (!next) return;
              const nextTheme = next as AppTheme;
              const match = THEME_OPTIONS.find((opt) => opt.id === nextTheme);
              setTheme(nextTheme);
              if (match) showToast(`Theme: ${match.name}`);
            }}
            className="grid grid-cols-2 w-full"
          >
            {THEME_OPTIONS.map((opt) => (
              <ToggleGroupItem
                key={opt.id}
                value={opt.id}
                aria-label={opt.name}
                className={cn(
                  'w-full h-auto min-h-24 flex-col items-start justify-start gap-2 px-3 py-3 rounded-xl text-xs font-bold whitespace-normal',
                  activeToggleItemClass
                )}
              >
                <span className="flex items-center gap-2 text-left leading-snug">
                  <ThemeIcon themeId={opt.id} className="size-7 shrink-0" />
                  <span>{opt.name}</span>
                </span>
                <span aria-hidden="true" className="flex items-center gap-1 w-full rounded-md px-2 py-1.5 border border-border" style={{ background: opt.previewBg }}>
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ background: opt.previewAccent }} />
                  <span className="h-1 flex-1 rounded-full opacity-35" style={{ background: opt.colorScheme === 'dark' ? '#F4F3EE' : '#201B2D' }} />
                </span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Keyboard className="size-3.5 kc-accent-text" />
            <span>Keyboard Style</span>
          </span>
          <ToggleGroup
            type="single"
            variant="outline"
            spacing={2}
            aria-label="Keyboard Style"
            value={settings.keyboardStyle}
            onValueChange={(next) => {
              if (!next) return;
              const style = next as KeyboardStyle;
              const label =
                KEYBOARD_STYLE_OPTIONS.find((opt) => opt.id === style)?.label ?? style;
              onUpdateSettings((s) => ({ ...s, keyboardStyle: style }));
              showToast(`Keyboard: ${label}`);
            }}
            className="grid grid-cols-3 w-full"
          >
            {KEYBOARD_STYLE_OPTIONS.map((opt) => (
              <ToggleGroupItem
                key={opt.id}
                value={opt.id}
                className={cn(
                  'w-full gap-1.5 px-2.5 py-2 rounded-xl text-xs font-bold',
                  activeToggleItemClass
                )}
              >
                <span className={cn('size-2.5 rounded-full shrink-0', opt.swatch)} />
                <span>{opt.label}</span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        <Separator />

        <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl border border-border bg-muted/45">
          <span className="flex items-center gap-2 text-xs font-bold text-foreground">
            <Type className="size-4 kc-accent-text shrink-0" />
            <span>Display Size</span>
          </span>
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            spacing={1}
            aria-label="Display Size"
            value={settings.fontSize}
            onValueChange={(next) => {
              if (!next) return;
              const fs = next as FontSizePreference;
              const label = FONT_SIZE_OPTIONS.find((opt) => opt.id === fs)?.label ?? fs;
              onUpdateSettings((s) => ({ ...s, fontSize: fs }));
              showToast(`Text size: ${label}`);
            }}
          >
            {FONT_SIZE_OPTIONS.map((fs) => (
              <ToggleGroupItem
                key={fs.id}
                value={fs.id}
                title={fs.title}
                aria-label={fs.title}
                className={cn(
                  'w-8 h-7 px-0 rounded-lg text-xs font-extrabold',
                  activeToggleItemClass
                )}
              >
                {fs.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-border bg-muted/45">
          <span className="flex items-center gap-2 text-xs font-bold text-foreground shrink-0">
            <Type className="size-4 kc-accent-text shrink-0" />
            <span>Font Face</span>
          </span>
          <div className="flex items-center gap-1.5 min-w-0">
            {effectiveFontFamily !== DEFAULT_SETTINGS.fontFamily && (
              <Button
                type="button"
                variant="outline"
                size="icon-xs"
                title="Reset font to Raleway"
                aria-label="Reset font to Raleway"
                onClick={() => handleSelectFontFamily(DEFAULT_SETTINGS.fontFamily)}
                className="text-foreground"
              >
                <X />
              </Button>
            )}
            <Button
              type="button"
              variant={effectiveFontFamily !== DEFAULT_SETTINGS.fontFamily ? 'secondary' : 'outline'}
              size="sm"
              aria-label="Choose Font Face"
              onClick={() => setFontPickerOpen(true)}
              className="rounded-xl font-bold text-foreground max-w-[190px]"
            >
              <span style={{ fontFamily: activeFontMeta.cssFamily }} className="truncate">
                {activeFontMeta.label}
              </span>
              <ChevronRight data-icon="inline-end" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const renderBehaviorCard = () => (
    <Card className="glass-card border border-border rounded-2xl gap-3 py-4">
      <CardHeader className="px-4 sm:px-5 pb-3 border-b border-border">
        <div className="flex items-center gap-2.5">
          <span className="size-7 rounded-lg bg-accent text-accent-foreground border border-border flex items-center justify-center shrink-0">
            <ShieldCheck className="size-4" />
          </span>
          <div className="flex flex-col gap-0.5 min-w-0">
            <CardTitle className="text-sm font-extrabold text-foreground">Behavior</CardTitle>
            <CardDescription className="text-[11px]">Accuracy, HUD, privacy</CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="px-4 sm:px-5 flex flex-col gap-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <SwitchRow
            id="settings-stop-error"
            label="Strict Keys"
            icon={ShieldCheck}
            checked={settings.stopOnError}
            onCheckedChange={(next) => {
              onUpdateSettings((s) => ({ ...s, stopOnError: next }));
              showToast(next ? 'Strict keys on' : 'Strict keys off');
            }}
          />
          <SwitchRow
            id="settings-live-hud"
            label="Live WPM"
            icon={Zap}
            checked={settings.showLiveHud}
            onCheckedChange={(next) => {
              onUpdateSettings((s) => ({ ...s, showLiveHud: next }));
              showToast(next ? 'Live WPM on' : 'Live WPM hidden');
            }}
          />
          <SwitchRow
            id="settings-high-contrast"
            label="High Contrast"
            icon={SunMoon}
            checked={settings.highContrast}
            onCheckedChange={(next) => {
              onUpdateSettings((s) => ({ ...s, highContrast: next }));
              showToast(next ? 'High contrast on' : 'Standard contrast');
            }}
          />
          <SwitchRow
            id="settings-dyslexic"
            label="Dyslexic Font"
            icon={Type}
            checked={settings.dyslexicFont || settings.fontFamily === 'opendyslexic'}
            onCheckedChange={(next) => {
              onUpdateSettings((s) => ({
                ...s,
                dyslexicFont: next,
                fontFamily: next
                  ? 'opendyslexic'
                  : s.fontFamily === 'opendyslexic'
                    ? DEFAULT_SETTINGS.fontFamily
                    : s.fontFamily
              }));
              showToast(next ? 'OpenDyslexic active' : 'Default font (Raleway)');
            }}
          />
        </div>

        <Separator />

        <SwitchRow
          id="settings-analytics-optout"
          label="Analytics Opt-Out"
          icon={Activity}
          checked={analyticsOptOutState}
          onCheckedChange={(next) => {
            setAnalyticsOptOut(next);
            setAnalyticsOptOutState(next);
            onAnalyticsPreferenceChange?.();
            showToast(next ? 'Analytics opted out' : 'Analytics active');
          }}
        />
      </CardContent>
    </Card>
  );

  return (
    <div className="w-full max-w-[1040px] mx-auto px-4 sm:px-6 py-5 pb-20 animate-fadeIn flex flex-col gap-4">
      {/* Compact Save Feedback Pill */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-4 sm:bottom-6 sm:right-6 z-50 pointer-events-none max-w-[calc(100vw-2rem)]"
        >
          <Badge variant="default" className="px-4 py-2 text-xs font-bold shadow-xl gap-2">
            <Check className="size-3.5" />
            <span>{toastMessage}</span>
          </Badge>
        </div>
      )}

      {/* Compact Control Panel Top Bar */}
      <Card className="glass-card border border-border rounded-2xl py-3">
        <CardContent className="px-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onNavigateToPractice}
              aria-label="Back to Practice"
              className="rounded-xl font-bold text-foreground"
            >
              <ArrowLeft data-icon="inline-start" className="kc-accent-text" />
              Back
            </Button>

            <div className="flex items-center gap-2">
              <Sliders className="size-4 kc-accent-text shrink-0" />
              <h1 className="text-base sm:text-lg font-extrabold text-foreground tracking-tight">
                Settings
              </h1>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              onResetSettings();
              showToast('Defaults restored');
            }}
            aria-label="Reset settings to defaults"
            className="rounded-xl font-bold text-foreground"
          >
            <RotateCcw data-icon="inline-start" className="kc-accent-text" />
            Reset
          </Button>
        </CardContent>
      </Card>

      {/* Section Filter Tabs + Control Grid */}
      <Tabs
        value={activeSection}
        onValueChange={(v) => setActiveSection(v as SettingsSectionTab)}
        className="w-full flex flex-col gap-4"
      >
        <TabsList className="w-full sm:w-fit group-data-horizontal/tabs:h-auto flex-wrap justify-start gap-1 p-1 bg-muted/70">
          <TabsTrigger value="all" className="text-xs font-bold px-3 py-1.5 flex-initial">
            All Controls
          </TabsTrigger>
          <TabsTrigger value="guides" className="text-xs font-bold px-3 py-1.5 flex-initial">
            Guides
          </TabsTrigger>
          <TabsTrigger value="sound" className="text-xs font-bold px-3 py-1.5 flex-initial">
            Sound
          </TabsTrigger>
          <TabsTrigger value="appearance" className="text-xs font-bold px-3 py-1.5 flex-initial">
            Appearance
          </TabsTrigger>
          <TabsTrigger value="behavior" className="text-xs font-bold px-3 py-1.5 flex-initial">
            Behavior
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-0">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {renderGuidesCard()}
            {renderSoundCard()}
            {renderAppearanceCard()}
            {renderBehaviorCard()}
          </div>
        </TabsContent>

        <TabsContent value="guides" className="mt-0">
          {renderGuidesCard()}
        </TabsContent>

        <TabsContent value="sound" className="mt-0">
          {renderSoundCard()}
        </TabsContent>

        <TabsContent value="appearance" className="mt-0">
          {renderAppearanceCard()}
        </TabsContent>

        <TabsContent value="behavior" className="mt-0">
          {renderBehaviorCard()}
        </TabsContent>
      </Tabs>

      <FontPickerModal
        isOpen={fontPickerOpen}
        selectedFont={settings.fontFamily}
        onSelectFont={handleSelectFontFamily}
        onClose={() => setFontPickerOpen(false)}
      />
    </div>
  );
};
