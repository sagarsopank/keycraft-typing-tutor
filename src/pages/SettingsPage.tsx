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
  FontFamilyPreference,
  FontSizePreference,
  HandSkinTone,
  KeyboardStyle,
  SoundProfile
} from '../types';
import { soundEngine } from '../utils/soundEngine';
import { isAnalyticsOptedOut, setAnalyticsOptOut } from '../services/analyticsService';
import { useTheme } from '../context/ThemeContext';
import { DEFAULT_SETTINGS } from '../utils/settingsStorage';
import { getFontOption } from '../utils/fontRegistry';
import { FontPickerModal } from '../components/FontPickerModal';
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
  embedded?: boolean;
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
  <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-3 rounded-lg border border-border bg-card">
    <Label
      htmlFor={id}
      className="flex items-center gap-2 text-sm font-medium text-foreground cursor-pointer select-none min-w-0"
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
  onNavigateToPractice, embedded = false,
  onAnalyticsPreferenceChange
}) => {
  const { isDark, setMode } = useTheme();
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
    showToast(`Practice font: ${label}`);
  };

  const activeToggleItemClass =
    'text-foreground data-[state=on]:border-primary data-[state=on]:bg-accent data-[state=on]:text-accent-foreground data-[state=on]:ring-1 data-[state=on]:ring-primary';

  const renderGuidesCard = () => (
    <Card className="grid grid-cols-1 md:grid-cols-[210px_minmax(0,1fr)] lg:grid-cols-[240px_minmax(0,1fr)] gap-5 md:gap-10 rounded-none border-0 border-b border-border bg-transparent py-8 shadow-none ring-0">
      <CardHeader className="px-0 content-start gap-4">
        <div className="flex items-center gap-2.5">
          <span className="size-7 rounded-lg bg-accent text-accent-foreground border border-border flex items-center justify-center shrink-0">
            <Hand className="size-4" />
          </span>
          <div className="flex flex-col gap-0.5 min-w-0">
            <CardTitle className="text-base font-semibold text-foreground">Hand Guides</CardTitle>
            <CardDescription className="text-sm">Follow familiar finger guidance as you build muscle memory.</CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="px-0 flex flex-col gap-5 min-w-0">
        <div className="grid grid-cols-1 gap-3">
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
            <div className="px-4 py-4 rounded-lg border border-border bg-card flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-sm font-medium text-foreground">
                <Label htmlFor="settings-hand-opacity" className="text-sm font-medium gap-1.5">
                  <Eye className="size-3.5 kc-accent-text" />
                  <span>Opacity</span>
                </Label>
                <Badge variant="secondary" className="font-mono text-sm tabular-nums">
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
                className="w-full h-5 cursor-pointer accent-primary"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-muted-foreground">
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
                      'gap-2 px-3 min-h-10 py-2 rounded-lg text-sm font-medium',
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
    <Card className="grid grid-cols-1 md:grid-cols-[210px_minmax(0,1fr)] lg:grid-cols-[240px_minmax(0,1fr)] gap-5 md:gap-10 rounded-none border-0 border-b border-border bg-transparent py-8 shadow-none ring-0">
      <CardHeader className="px-0 content-start gap-4">
        <div className="flex items-center gap-2.5">
          <span className="size-7 rounded-lg bg-accent text-accent-foreground border border-border flex items-center justify-center shrink-0">
            {settings.soundEnabled ? (
              <Volume2 className="size-4" />
            ) : (
              <VolumeX className="size-4" />
            )}
          </span>
          <div className="flex flex-col gap-0.5 min-w-0">
            <CardTitle className="text-base font-semibold text-foreground">Sound</CardTitle>
            <CardDescription className="text-sm">Choose the sound and volume that help you settle into a rhythm.</CardDescription>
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
              className="rounded-lg font-medium text-foreground"
            >
              <Play data-icon="inline-start" className="fill-current" />
              Test
            </Button>
          </CardAction>
        )}
      </CardHeader>

      <CardContent className="px-0 flex flex-col gap-5 min-w-0">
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
            <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-3 rounded-lg border border-border bg-card">
              <Label htmlFor="settings-sound-profile" className="text-sm font-medium text-foreground shrink-0">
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
                  className="w-44 min-h-10 text-sm font-medium"
                >
                  <SelectValue placeholder="Choose profile" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {SOUND_PROFILE_OPTIONS.map((prof) => (
                      <SelectItem key={prof.id} value={prof.id} className="text-sm font-medium">
                        {prof.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            <div className="px-4 py-4 rounded-lg border border-border bg-card flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-sm font-medium text-foreground">
                <Label htmlFor="settings-volume-slider" className="text-sm font-medium gap-1.5">
                  <Volume2 className="size-3.5 kc-accent-text" />
                  <span>Volume</span>
                </Label>
                <Badge variant="secondary" className="font-mono text-sm tabular-nums">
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
                className="w-full h-5 cursor-pointer accent-primary"
              />
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );

  const renderAppearanceCard = () => (
    <Card className="grid grid-cols-1 md:grid-cols-[210px_minmax(0,1fr)] lg:grid-cols-[240px_minmax(0,1fr)] gap-5 md:gap-10 rounded-none border-0 border-b border-border bg-transparent py-8 shadow-none ring-0">
      <CardHeader className="px-0 content-start gap-4">
        <div className="flex items-center gap-2.5">
          <span className="size-7 rounded-lg bg-accent text-accent-foreground border border-border flex items-center justify-center shrink-0">
            <Palette className="size-4" />
          </span>
          <div className="flex flex-col gap-0.5 min-w-0">
            <CardTitle className="text-base font-semibold text-foreground">Appearance</CardTitle>
            <CardDescription className="text-sm">Display mode, keyboard material, and practice text.</CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="px-0 flex flex-col gap-5 min-w-0">
        <div>
          <SwitchRow
            id="settings-dark-mode"
            label="Dark mode"
            icon={SunMoon}
            checked={isDark}
            onCheckedChange={(next) => {
              setMode(next ? 'dark' : 'light');
              showToast(next ? 'Dark mode on' : 'Light mode on');
            }}
          />
          <p className="text-sm text-muted-foreground mt-2">{isDark ? 'Dark appearance is on. Turn off for light mode.' : 'Light appearance is on. Turn on for dark mode.'}</p>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-muted-foreground flex items-center gap-1.5">
            <Keyboard className="size-3.5 kc-accent-text" />
            <span>Keyboard material</span>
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
                  'w-full gap-2 px-3 min-h-10 py-2 rounded-lg text-sm font-medium',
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

        <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-3 rounded-lg border border-border bg-card">
          <span className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Type className="size-4 kc-accent-text shrink-0" />
            <span>Practice text size</span>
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
                  'w-10 h-10 px-0 rounded-lg text-sm font-semibold',
                  activeToggleItemClass
                )}
              >
                {fs.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-3 rounded-lg border border-border bg-card">
          <span className="flex items-center gap-2 text-sm font-medium text-foreground shrink-0">
            <Type className="size-4 kc-accent-text shrink-0" />
            <span>Practice font</span>
          </span>
          <div className="flex items-center gap-1.5 min-w-0">
            {effectiveFontFamily !== DEFAULT_SETTINGS.fontFamily && (
              <Button
                type="button"
                variant="outline"
                size="icon-xs"
                title="Reset practice font to Raleway"
                aria-label="Reset practice font to Raleway"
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
              aria-label="Choose practice font"
              onClick={() => setFontPickerOpen(true)}
              className="rounded-lg min-h-10 font-medium text-foreground max-w-[220px]"
            >
              <span style={{ fontFamily: activeFontMeta.cssFamily }} className="truncate">
                {activeFontMeta.label}
              </span>
              <ChevronRight data-icon="inline-end" />
            </Button>
          </div>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed">Font and text size apply to typing exercises. Menus and navigation keep their standard font.</p>
      </CardContent>
    </Card>
  );

  const renderBehaviorCard = () => (
    <Card className="grid grid-cols-1 md:grid-cols-[210px_minmax(0,1fr)] lg:grid-cols-[240px_minmax(0,1fr)] gap-5 md:gap-10 rounded-none border-0 border-b border-border bg-transparent py-8 shadow-none ring-0">
      <CardHeader className="px-0 content-start gap-4">
        <div className="flex items-center gap-2.5">
          <span className="size-7 rounded-lg bg-accent text-accent-foreground border border-border flex items-center justify-center shrink-0">
            <ShieldCheck className="size-4" />
          </span>
          <div className="flex flex-col gap-0.5 min-w-0">
            <CardTitle className="text-base font-semibold text-foreground">Practice & accessibility</CardTitle>
            <CardDescription className="text-sm">Helpful feedback, readable text, and your privacy preferences.</CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="px-0 flex flex-col gap-4 min-w-0">
        <div className="grid grid-cols-1 gap-3">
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
            label="Dyslexia-friendly text"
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
              showToast(next ? 'OpenDyslexic active' : 'Default practice font (Raleway)');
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
    <div className="kc-settings-page w-full max-w-[1040px] mx-auto px-4 sm:px-6 py-8 sm:py-12 pb-20 flex flex-col gap-4">
      {/* Compact Save Feedback Pill */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-4 sm:bottom-6 sm:right-6 z-50 pointer-events-none max-w-[calc(100vw-2rem)]"
        >
          <Badge variant="default" className="px-4 py-2 text-sm font-medium shadow-xl gap-2">
            <Check className="size-3.5" />
            <span>{toastMessage}</span>
          </Badge>
        </div>
      )}

      <header className="mb-5">
        {!embedded && <Button type="button" variant="ghost" onClick={onNavigateToPractice} aria-label="Back to practice" className="-ml-2 mb-6 px-2 gap-2 text-sm text-muted-foreground">
          <ArrowLeft className="size-4" />Back to practice
        </Button>}
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.14em] text-muted-foreground mb-2">Your workspace</p>
            <h1 className="text-3xl sm:text-4xl font-semibold text-foreground tracking-tight">Settings</h1>
            <p className="text-base text-muted-foreground mt-3 leading-relaxed">Make practice feel right for you.</p>
          </div>
          <span className="inline-flex items-center gap-2 text-sm text-muted-foreground"><Check className="size-4" />Preferences save automatically</span>
        </div>
      </header>

      {/* Section Filter Tabs + Control Grid */}
      <Tabs
        value={activeSection}
        onValueChange={(v) => setActiveSection(v as SettingsSectionTab)}
        className="w-full flex flex-col gap-4"
      >
        <TabsList variant="line" aria-label="Settings categories" className="w-full group-data-horizontal/tabs:h-auto flex-wrap justify-start gap-x-5 gap-y-2 px-0 py-2 border-b border-border rounded-none">
          <TabsTrigger value="all" className="text-sm font-medium px-1 py-2 min-h-10 flex-initial">
            All settings
          </TabsTrigger>
          <TabsTrigger value="guides" className="text-sm font-medium px-1 py-2 min-h-10 flex-initial">
            Guides
          </TabsTrigger>
          <TabsTrigger value="sound" className="text-sm font-medium px-1 py-2 min-h-10 flex-initial">
            Sound
          </TabsTrigger>
          <TabsTrigger value="appearance" className="text-sm font-medium px-1 py-2 min-h-10 flex-initial">
            Appearance
          </TabsTrigger>
          <TabsTrigger value="behavior" className="text-sm font-medium px-1 py-2 min-h-10 flex-initial">
            Practice & accessibility
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-0">
          <div className="flex flex-col">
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

      <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-border">
        <p className="text-sm text-muted-foreground">Return your practice preferences to their defaults.</p>
        <Button type="button" variant="outline" onClick={() => { onResetSettings(); showToast('Defaults restored'); }} aria-label="Reset settings to defaults" className="min-h-10 px-3 gap-2 text-sm font-medium">
          <RotateCcw className="size-4" />Restore defaults
        </Button>
      </div>

      <FontPickerModal
        isOpen={fontPickerOpen}
        selectedFont={settings.fontFamily}
        onSelectFont={handleSelectFontFamily}
        onClose={() => setFontPickerOpen(false)}
      />
    </div>
  );
};
