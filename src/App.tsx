import { useActivityFocus, returnFocusToActiveTyping } from './hooks/useActivityFocus';
import { useMemo, useState, useEffect, useLayoutEffect, useCallback, useRef, lazy, Suspense, type SetStateAction } from 'react';
import { AppSettings, NavTab, PracticeSession } from './types';
import { soundEngine } from './utils/soundEngine';
import { CheckCircle2, Cloud, RotateCcw, X } from 'lucide-react';
import { getStoredSessions } from './utils/historyStorage';
import { DEFAULT_SETTINGS, getStoredSettings } from './utils/settingsStorage';
import { getGuestGenuineSessions } from './utils/cloudStorageCache';
import { calculateCumulativeXp } from './services/syncService';
import { useAuth } from './hooks/useAuth';
import { useCloudSync } from './hooks/useCloudSync';
import { useVisitorAnalytics } from './hooks/useVisitorAnalytics';
import { useTypingEngine } from './hooks/useTypingEngine';
import { applyDocumentFont, ensureFontLoaded } from './utils/fontLoader';
import { applyDocumentPage } from './utils/themeStorage';
import { LandingPage } from './pages/LandingPage';
import { applyPageSeo, getPathForTab, resolveTabFromLocation } from './utils/seo';
import { initGA4, trackGA4PageView } from './services/ga4Service';
import { StudentHome } from './pages/StudentHome';
import { summarizeLessons, type LessonSummary } from './utils/lessonProgress';
import { Dialog, DialogContent, DialogTitle } from './components/ui/dialog';
import { Header } from './components/Header';
import { TypingDisplay } from './components/TypingDisplay';
import { KeyboardChassis } from './components/KeyboardChassis';
import { CompletionModal } from './components/CompletionModal';
import { AuthModal, AuthModalMode } from './components/auth/AuthModal';

const LessonsPage = lazy(() =>
  import('./pages/LessonsPage').then((m) => ({ default: m.LessonsPage }))
);
const StatsPage = lazy(() =>
  import('./pages/StatsPage').then((m) => ({ default: m.StatsPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);
const ResetPasswordPage = lazy(() =>
  import('./pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage }))
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const PrivacyPolicyPage = lazy(() =>
  import('./pages/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage }))
);
const TermsPage = lazy(() =>
  import('./pages/TermsPage').then((m) => ({ default: m.TermsPage }))
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const PassagePracticePage = lazy(() =>
  import('./pages/PassagePracticePage').then((m) => ({ default: m.PassagePracticePage }))
);
const TypingSpeedTestPage = lazy(() =>
  import('./pages/TypingSpeedTestPage').then((m) => ({ default: m.TypingSpeedTestPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

const MICRO_FOOTER_LINKS: Array<{ tab: NavTab; label: string }> = [
  { tab: 'about', label: 'About' },
  { tab: 'privacy', label: 'Privacy' },
  { tab: 'terms', label: 'Terms' },
  { tab: 'contact', label: 'Contact' }
];

export default function App() {
  const getInitialTab = (): NavTab => {
    try {
      return resolveTabFromLocation(
        window.location.pathname,
        window.location.hash,
        window.location.search
      );
    } catch {
      return 'home';
    }
  };

  const [activeTab, setActiveTabState] = useState<NavTab>(getInitialTab);
  const isActivity = activeTab === 'practice' || activeTab === 'passages' || activeTab === 'typing-test';
  const [activitySettingsOpen, setActivitySettingsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const isHome = activeTab === 'home';
  useLayoutEffect(() => { applyDocumentPage(activeTab); }, [activeTab]);
  
  const auth = useAuth();
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>('login');
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState<boolean>(false);
  const [isToolbarMenuOpen, setIsToolbarMenuOpen] = useState<boolean>(false);
  const [analyticsSyncNonce, setAnalyticsSyncNonce] = useState<number>(0);

  const setActiveTab = useCallback((tab: NavTab, replace = false) => {
    setActivitySettingsOpen(false);
    applyDocumentPage(tab);
    setActiveTabState(tab);
    try {
      const targetPath = getPathForTab(tab);
      const currentFull = `${window.location.pathname}${window.location.hash}`;
      if (tab !== 'not-found' && currentFull !== targetPath) {
        if (replace) window.history.replaceState({ tab }, '', targetPath);
        else window.history.pushState({ tab }, '', targetPath);
      }
      if (window.scrollY > 24) {
        window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (auth.isRecoveryMode && activeTab !== 'reset-password') {
      setActiveTab('reset-password');
    }
  }, [auth.isRecoveryMode, activeTab, setActiveTab]);

  useEffect(() => {
    const handlePopState = () => {
      setActivitySettingsOpen(false);
      try {
        setActiveTabState(
          resolveTabFromLocation(
            window.location.pathname,
            window.location.hash,
            window.location.search
          )
        );
      } catch {
        setActiveTabState('home');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (isHome && auth.isAuthenticated && !auth.isLoading && !auth.isRecoveryMode) setActiveTab('student', true);
  }, [isHome, auth.isAuthenticated, auth.isLoading, auth.isRecoveryMode, setActiveTab]);

  useEffect(() => {
    initGA4();
  }, []);

  useEffect(() => {
    const seoMeta = applyPageSeo(activeTab);
    const trackedPath =
      activeTab === 'not-found' ? window.location.pathname || '/404' : seoMeta.path;
    trackGA4PageView(trackedPath, seoMeta.title);
    if (activeTab === 'admin' || activeTab === 'reset-password') {
      auth.ensureAuthInitialized();
    }
  }, [activeTab, auth.ensureAuthInitialized]);

  const [practiceHistory, setPracticeHistory] = useState<PracticeSession[]>(() =>
    getStoredSessions()
  );
  const [xp, setXp] = useState<number>(() =>
    calculateCumulativeXp(getGuestGenuineSessions(), 250)
  );
  const [settings, setSettings] = useState<AppSettings>(() => getStoredSettings());
  const isDyslexicActive = settings.dyslexicFont || settings.fontFamily === 'opendyslexic';
  useLayoutEffect(() => {
    document.documentElement.setAttribute('data-high-contrast', String(settings.highContrast));
    document.documentElement.setAttribute('data-dyslexic', String(isDyslexicActive));
    applyDocumentPage(activeTab);
    return () => {
      document.documentElement.removeAttribute('data-high-contrast');
      document.documentElement.removeAttribute('data-dyslexic');
    };
  }, [settings.highContrast, isDyslexicActive, activeTab]);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const handleApplyAnalyticsOptOut = useCallback(() => {
    setAnalyticsSyncNonce((n) => n + 1);
  }, []);

  const cloudSync = useCloudSync({
    userId: auth.user?.id ?? null,
    isAuthLoading: auth.isLoading,
    onApplyHistory: setPracticeHistory,
    onApplySettings: setSettings,
    onApplyXp: setXp,
    onApplyAnalyticsOptOut: handleApplyAnalyticsOptOut
  });

  useVisitorAnalytics({
    pagePath: authModalOpen ? 'auth' : activeTab,
    accessToken: auth.session?.access_token ?? null
  });

  useEffect(() => {
    soundEngine.setEnabled(settings.soundEnabled);
    soundEngine.setVolume(settings.soundVolume);
    const effectiveFont = isDyslexicActive ? 'opendyslexic' : settings.fontFamily;
    applyDocumentFont(effectiveFont);
    if (isDyslexicActive) {
      void ensureFontLoaded('opendyslexic');
    }
  }, [settings, isDyslexicActive]);

  // Only user edits are persisted. Applying cloud state must never echo a write
  // back to the server or rely on a render-order suppression flag.
  const handleUpdateSettings = useCallback((action: SetStateAction<AppSettings>) => {
    const next = typeof action === 'function' ? action(settingsRef.current) : action;
    settingsRef.current = next;
    setSettings(next);
    void cloudSync.persistSettingsChange(next);
  }, [cloudSync.persistSettingsChange]);

  const activityBlocked = authModalOpen || accountOpen || activitySettingsOpen;
  useActivityFocus(activeTab, activityBlocked || isToolbarMenuOpen);

  const engine = useTypingEngine({
    activeTab,
    setActiveTab,
    userId: auth.user?.id ?? null,
    settings,
    practiceHistory,
    xp,
    setXp,
    authModalOpen: activityBlocked,
    isToolbarMenuOpen,
    isThemeMenuOpen,
    persistCompletedSession: cloudSync.persistCompletedSession
  });

  const handleResetSettings = useCallback(() => {
    handleUpdateSettings({ ...DEFAULT_SETTINGS });
    soundEngine.setEnabled(DEFAULT_SETTINGS.soundEnabled);
    soundEngine.setVolume(DEFAULT_SETTINGS.soundVolume);
  }, [handleUpdateSettings]);

  const summaries = useMemo(() => summarizeLessons(engine.lessonsList, practiceHistory, engine.completedLevels),
    [engine.lessonsList, practiceHistory, engine.completedLevels]);
  const activeIndex = engine.isPlaying && !engine.isScreenComplete && !engine.isGameOver ? engine.currentLessonIdx : null;
  function chooseLevel(index: number, level: number) {
    engine.loadLevel(index, level);
    setActiveTab('practice');
  }
  function openLesson(item: LessonSummary) {
    if (item.index === activeIndex) setActiveTab('practice');
    else chooseLevel(item.index, item.next);
  }
  const handleClearHistory = useCallback(() => {
    cloudSync.handleClearHistory();
    engine.resetProgressCaches();
  }, [cloudSync.handleClearHistory, engine.resetProgressCaches]);

  const settingsView = <SettingsPage
                key={analyticsSyncNonce}
                embedded={isActivity}
                settings={settings}
                onUpdateSettings={handleUpdateSettings}
                onResetSettings={handleResetSettings}
                onNavigateToPractice={() => isActivity ? setActivitySettingsOpen(false) : setActiveTab('practice')}
                onAnalyticsPreferenceChange={() => {
                  if (auth.user) {
                    cloudSync.persistSettingsChange({ ...settings }, true);
                  }
                }}
              />;
  return (
    <div
      className={`kc-app min-h-screen w-full flex flex-col items-center overflow-x-hidden font-sans relative ${
        isHome ? 'landing-app' : 'kc-professional-app'
      }`}
    >
      {/* Universal Top Navigation Header */}
      <div className="w-full relative z-20">
        <Header
          onActivitySettings={() => setActivitySettingsOpen(true)}
          onAccountOpenChange={setAccountOpen}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          stats={engine.stats}
          xpBonusAnim={engine.xpBonusAnim}
          showLiveHud={settings.showLiveHud}
          isAuthenticated={auth.isAuthenticated}
          isAuthLoading={auth.isLoading}
          profile={auth.profile}
          syncStatus={cloudSync.syncStatus}
          onOpenAuthModal={(mode) => {
            auth.ensureAuthInitialized();
            setAuthModalMode(mode);
            setAuthModalOpen(true);
          }}
          onSignOut={async () => {
            await auth.signOut();
            if (activeTab === 'admin' || activeTab === 'reset-password') {
              setActiveTab('practice');
            }
          }}
          onSyncNow={() => cloudSync.manualSyncNow()}
          onUpdateDisplayName={(name) => auth.saveDisplayName(name)}
          onNavigationMenuOpenChange={setIsThemeMenuOpen}
        />
      </div>

      {/* Studio Landing Page */}
      {isHome && (
        <LandingPage
          onNavigate={setActiveTab}
          onOpenAuth={(mode) => {
            auth.ensureAuthInitialized();
            setAuthModalMode(mode);
            setAuthModalOpen(true);
          }}
          isAuthenticated={auth.isAuthenticated}
          highContrast={settings.highContrast}
          dyslexicFont={isDyslexicActive}
          hasProgress={engine.stats.typedCount > 0}
          activeLessonTitle={engine.currentLesson.title}
          onStartFirstLesson={() => {
            engine.loadLevel(0, 0);
            setActiveTab('practice');
          }}
        />
      )}

      {/* Cloud Sync / Auth Notification Toast */}
      {(auth.authNotice || cloudSync.syncNotice) && (
        <div
          role="status"
          className="kc-app-notice fixed bottom-5 right-5 z-40 max-w-sm px-4 py-3 flex items-center gap-2.5"
        >
          {cloudSync.syncNotice ? (
            <Cloud className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span className="text-xs font-medium flex-1">
            {auth.authNotice || cloudSync.syncNotice}
          </span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => {
              auth.clearAuthNotice();
              cloudSync.clearSyncNotice();
            }}
            className="p-1 rounded-lg transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {isActivity && <div className="kc-session-nav">
        <a href={activeTab === 'practice' ? '/lessons' : '/student'} onClick={event => {
          if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault(); setActiveTab(activeTab === 'practice' ? 'lessons' : 'student');
        }}>← {activeTab === 'practice' ? 'Back to lessons' : 'Student Home'}</a>
      </div>}
      {/* Primary Practice Workspace */}
      {activeTab === 'practice' && (
        <main className="w-full max-w-[1000px] flex-1 flex flex-col items-center px-3 sm:px-4 pt-1 pb-2 relative z-10 animate-fadeIn">
          <h1 className="sr-only">Keycraft Typing — Free Interactive Touch Typing Practice</h1>
          <div className="w-full max-w-[820px] mb-4">
            {/* Breadcrumb & Return to Curriculum */}
            <div className="flex items-center justify-between mb-1">
              <button
                type="button"
                onClick={() => setActiveTab('lessons')}
                className="text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors inline-flex items-center gap-1"
              >
                <span>← Lessons</span>
              </button>
            </div>

            {/* Editorial Title & Restart Button */}
            <div className="flex items-start justify-between gap-4 mt-1 mb-2">
              <div>
                <span className="kc-eyebrow mb-1">Guided Lesson</span>
                <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-foreground tracking-tight">
                  {engine.currentLesson.title}
                </h1>
              </div>

              <button
                type="button"
                onClick={() => engine.loadLevel(engine.currentLessonIdx, engine.currentLevelIdx)}
                className="px-4 py-2 rounded-full border border-border bg-card hover:bg-secondary text-xs sm:text-sm font-semibold transition-colors shadow-sm inline-flex items-center gap-1.5"
                title="Restart current drill [R]"
              >
                <span>Restart</span>
                <RotateCcw size={13} />
              </button>
            </div>

            {/* Understated Telemetry */}
            <div className="flex items-center gap-3 sm:gap-4 text-xs font-mono text-muted-foreground font-medium py-1">
              <span>
                {Math.floor(engine.stats.elapsedSeconds / 60)
                  .toString()
                  .padStart(2, '0')}
                :
                {(engine.stats.elapsedSeconds % 60).toString().padStart(2, '0')}
              </span>
              <span>—</span>
              <span>{engine.stats.wpm > 0 ? `${engine.stats.wpm} WPM` : '— WPM'}</span>
              <span>—</span>
              <span>{engine.stats.typedCount > 0 ? `${engine.stats.accuracy}% accuracy` : '— accuracy'}</span>
              <span>•</span>
              <button
                type="button"
                onClick={engine.isPaused ? engine.resumeTyping : engine.pauseForGameOver}
                className="hover:text-foreground underline underline-offset-2 transition-colors cursor-pointer"
              >
                {engine.isPaused ? 'Resume' : 'Pause'}
              </button>
            </div>
          </div>

          <div className="w-full max-w-[820px] flex flex-col items-center">
            <TypingDisplay
              lessonId={engine.currentLesson.id}
              currentLevel={engine.currentLevel}
              flatChars={engine.flatChars}
              charStates={engine.charStates}
              cursorIndex={engine.cursorIndex}
              errorFlashIndex={engine.errorFlashIndex}
              isPlaying={engine.isPlaying}
              isScreenComplete={engine.isScreenComplete}
              activeCharObj={engine.activeCharObj}
              displayStyle={engine.currentLevel.style}
              lessonTitle={engine.currentLesson.title}
              levelNumber={engine.currentLevel.levelNumber}
              totalLevels={engine.currentLesson.levels.length}
              elapsedSeconds={engine.stats.elapsedSeconds}
              minDurationSeconds={engine.currentLevel.minDurationSeconds}
              timeLimit={engine.timeLimit}
              fontSize={settings.fontSize}
              fontFamily={settings.fontFamily}
              highContrast={settings.highContrast}
              dyslexicFont={settings.dyslexicFont}
              isFocused={!activityBlocked && engine.isFocused}
              isPaused={engine.isPaused}
              isGameOver={engine.isGameOver}
              onFocusClick={engine.resumeTyping}
              onGroundMiss={engine.handleFallingMiss}
              onGameOver={engine.pauseForGameOver}
              onRetryGame={engine.restartCurrentLevel}
            />

            {/* Instruction Prompt & Show Hands Toggle */}
            <div className="w-full max-w-[820px] flex flex-wrap items-center justify-between gap-2 mt-3 mb-3 px-1 text-xs">
              <p className="font-medium text-foreground">
                {engine.currentLevel.guideHint || 'Press the highlighted character to begin.'}
              </p>
              <label className="inline-flex items-center gap-2 cursor-pointer select-none text-muted-foreground hover:text-foreground font-medium">
                <input
                  type="checkbox"
                  checked={settings.showHands}
                  onChange={(e) => handleUpdateSettings((s) => ({ ...s, showHands: e.target.checked }))}
                  className="w-4 h-4 rounded border-border accent-[var(--kc-studio-green)] cursor-pointer"
                />
                <span>Show hands</span>
              </label>
            </div>

            <KeyboardChassis
              activeKeyInfo={engine.activeKeyInfo}
              pressedPhysicalKey={engine.pressedPhysicalKey}
              keyPressSeq={engine.keyPressSeq}
              capsLockOn={engine.capsLockOn}
              highlightBumps={engine.currentLevel.step === 'learn'}
              settings={settings}
              onKeyClick={engine.handleCharacterInput}
              onOpenSettings={() => setActivitySettingsOpen(true)}
            />

            {/* Mobile Touch Typing Advisory */}
            <div className="w-full max-w-[820px] lg:hidden mt-4 p-3 rounded-xl bg-secondary/60 border border-border text-center text-xs text-muted-foreground">
              <p>Physical external keyboard recommended for touch typing muscle memory.</p>
            </div>
          </div>
        </main>
      )}

      {/* Lazy-Loaded Views */}
      {activeTab !== 'practice' && !isHome && (
        <main className="w-full flex-1 relative z-10">
          <Suspense
            fallback={
              <div className="w-full max-w-[1000px] mx-auto px-4 py-12 text-center">
                <div className="inline-flex items-center px-5 py-3 glass-card text-sm font-medium kc-muted">
                  Loading view...
                </div>
              </div>
            }
          >
            {activeTab === 'passages' && (
              <PassagePracticePage
                settings={settings}
                onUpdateSettings={handleUpdateSettings}
                interactionBlocked={activityBlocked || isThemeMenuOpen}
                setXp={setXp}
                onReportTroubledKeys={engine.recordExternalTroubledKeys}
                onCompleteSession={cloudSync.persistCompletedSession}
                onPracticeWeakKeys={() => {
                  engine.handlePracticeWeakKeys();
                  setActiveTab('practice');
                }}
                onNavigate={tab => tab === 'settings' ? setActivitySettingsOpen(true) : setActiveTab(tab)}
                onMenuOpenChange={setIsToolbarMenuOpen}
              />
            )}

            {activeTab === 'typing-test' && (
              <TypingSpeedTestPage
                settings={settings}
                interactionBlocked={activityBlocked || isThemeMenuOpen}
                setXp={setXp}
                onReportTroubledKeys={engine.recordExternalTroubledKeys}
                onCompleteSession={cloudSync.persistCompletedSession}
                onPracticeWeakKeys={() => {
                  engine.handlePracticeWeakKeys();
                  setActiveTab('practice');
                }}
                onNavigate={setActiveTab}
              />
            )}

            {activeTab === 'student' && <StudentHome summaries={summaries} activeIndex={activeIndex}
              activeLevel={engine.currentLevelIdx} onOpen={openLesson} onNavigate={setActiveTab}/>}
            {activeTab === 'lessons' && <LessonsPage summaries={summaries} activeIndex={activeIndex}
              onOpen={openLesson} onChoose={chooseLevel} onWeakKeys={Object.keys(engine.troubledKeys).length ? () => {
                engine.handlePracticeWeakKeys(); setActiveTab('practice');
              } : undefined}/>}
            {activeTab === 'stats' && (
              <StatsPage
                stats={engine.stats}
                practiceHistory={practiceHistory}
                onPracticeWeakKeys={() => {
                  engine.handlePracticeWeakKeys();
                  setActiveTab('practice');
                }}
                onNavigateToPractice={() => setActiveTab('practice')}
                onClearHistory={!auth.isAuthenticated ? handleClearHistory : undefined}
              />
            )}

            {activeTab === 'settings' && settingsView}

            {activeTab === 'admin' && (
              <AdminPage
                isAuthLoading={auth.isLoading}
                isAuthenticated={auth.isAuthenticated}
                profile={auth.profile}
                onOpenSignIn={() => {
                  auth.ensureAuthInitialized();
                  setAuthModalMode('login');
                  setAuthModalOpen(true);
                }}
                onNavigateToPractice={() => setActiveTab('practice')}
              />
            )}

            {activeTab === 'reset-password' && (
              <ResetPasswordPage
                isAuthenticated={auth.isAuthenticated}
                onSuccessComplete={() => {
                  auth.clearRecoveryMode();
                  setActiveTab('practice');
                }}
                onBackToPractice={() => {
                  auth.clearRecoveryMode();
                  setActiveTab('practice');
                }}
                onOpenAuthModal={() => {
                  auth.ensureAuthInitialized();
                  setAuthModalMode('forgot');
                  setAuthModalOpen(true);
                }}
              />
            )}

            {activeTab === 'about' && <AboutPage onNavigate={setActiveTab} />}
            {activeTab === 'privacy' && <PrivacyPolicyPage onNavigate={setActiveTab} />}
            {activeTab === 'terms' && <TermsPage onNavigate={setActiveTab} />}
            {activeTab === 'contact' && <ContactPage onNavigate={setActiveTab} />}
            {activeTab === 'not-found' && <NotFoundPage onNavigate={setActiveTab} />}
          </Suspense>
        </main>
      )}

      {/* Editorial Studio Footer with Dynamic Storage Telemetry and Navigation Links */}
      {!isHome && (
        <footer
          aria-label="KeyCraft studio information and legal links"
          className="w-full py-4 px-6 border-t border-border mt-auto relative z-10 bg-[var(--kc-bg-main)]"
        >
          <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
            <span className="font-serif font-medium text-foreground/80">KeyCraft Typing Studio</span>

            <nav className="inline-flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-medium">
              {MICRO_FOOTER_LINKS.map((item) => (
                <a
                  key={item.tab}
                  href={getPathForTab(item.tab)}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    e.preventDefault();
                    setActiveTab(item.tab);
                  }}
                  className={`transition-colors hover:text-foreground hover:underline underline-offset-4 ${
                    activeTab === item.tab ? 'text-foreground font-semibold' : ''
                  }`}
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <span className="font-mono text-[11px] inline-flex items-center gap-1.5 opacity-90">
              {auth.isAuthenticated
                ? cloudSync.syncStatus.state === 'syncing'
                  ? '◌ Syncing with cloud…'
                  : cloudSync.syncStatus.state === 'error'
                  ? '⚠ Saved locally (cloud sync offline)'
                  : '✔ Synced with cloud'
                : '● Progress saved on this device'}
            </span>
          </div>
        </footer>
      )}

      {isActivity && <Dialog open={activitySettingsOpen} onOpenChange={setActivitySettingsOpen}>
        <DialogContent
          className="kc-session-settings"
          aria-describedby={undefined}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            returnFocusToActiveTyping();
          }}
        >
          <DialogTitle className="sr-only">Activity settings</DialogTitle>
          <Suspense fallback={<p>Loading settings…</p>}>{settingsView}</Suspense>
        </DialogContent>
      </Dialog>}
      {/* Auth Modal */}
      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        isConfigured={auth.isConfigured}
        onClose={() => setAuthModalOpen(false)}

      />

      {/* Completion Celebration Modal */}
      <CompletionModal
        isOpen={activeTab === 'practice' && engine.isScreenComplete}
        lesson={engine.currentLesson}
        levelNumber={engine.currentLevel.levelNumber}
        totalLevels={engine.currentLesson.levels.length}
        currentStepLabel={engine.currentLevel.stepLabel}
        nextStepLabel={
          engine.currentLesson.levels[engine.currentLevelIdx + 1]?.stepLabel
        }
        hasNextLevelOrLesson={engine.hasNextLevelOrLesson}
        stats={engine.stats}
        screenTroubledKeys={engine.screenTroubledKeys}
        onNextScreen={engine.advanceToNextLevelOrLesson}
        onRedoScreen={() => engine.loadLevel(engine.currentLessonIdx, engine.currentLevelIdx)}
        onPracticeWeakKeys={
          Object.keys(engine.screenTroubledKeys).length > 0
            ? engine.handlePracticeWeakKeys
            : undefined
        }
        onNavigateToStats={() => {
          engine.setIsScreenComplete(false);
          setActiveTab('stats');
        }}
        onNavigateToLessons={() => {
          engine.setIsScreenComplete(false);
          setActiveTab('lessons');
        }}
      />
    </div>
  );
}
