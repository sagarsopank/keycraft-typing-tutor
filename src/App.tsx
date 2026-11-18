import { useState, useEffect, useLayoutEffect, useCallback, useRef, lazy, Suspense, type SetStateAction } from 'react';
import { AppSettings, NavTab, PracticeSession } from './types';
import { soundEngine } from './utils/soundEngine';
import { CheckCircle2, Cloud, X } from 'lucide-react';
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
import { Header } from './components/Header';
import { CompletionModal } from './components/CompletionModal';
import { AuthModal, AuthModalMode } from './components/auth/AuthModal';
import { RouteErrorBoundary } from './components/RouteErrorBoundary';
import { RouteAnnouncer } from './components/RouteAnnouncer';

const PracticeView = lazy(() =>
  import('./pages/PracticeView').then((m) => ({ default: m.PracticeView }))
);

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
  const isHome = activeTab === 'home';
  useLayoutEffect(() => { applyDocumentPage(activeTab); }, [activeTab]);
  
  const auth = useAuth();
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>('login');
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState<boolean>(false);
  const [isToolbarMenuOpen, setIsToolbarMenuOpen] = useState<boolean>(false);
  const [analyticsSyncNonce, setAnalyticsSyncNonce] = useState<number>(0);
  const [routeAnnouncement, setRouteAnnouncement] = useState('');
  const mainContentRef = useRef<HTMLElement>(null);

  const focusMainHeading = useCallback(() => {
    setTimeout(() => {
      const heading = document.querySelector('main h1, main h2, [data-main-heading]') as HTMLElement | null;
      if (heading) {
        heading.setAttribute('tabindex', '-1');
        heading.focus({ preventScroll: true });
      } else if (mainContentRef.current) {
        mainContentRef.current.setAttribute('tabindex', '-1');
        mainContentRef.current.focus({ preventScroll: true });
      }
    }, 60);
  }, []);

  const setActiveTab = useCallback((tab: NavTab) => {
    applyDocumentPage(tab);
    setActiveTabState(tab);
    try {
      const targetPath = getPathForTab(tab);
      const currentFull = `${window.location.pathname}${window.location.hash}`;
      if (tab !== 'not-found' && currentFull !== targetPath) {
        window.history.pushState({ tab }, '', targetPath);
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
    initGA4();
  }, []);

  useEffect(() => {
    const seoMeta = applyPageSeo(activeTab);
    const trackedPath =
      activeTab === 'not-found' ? window.location.pathname || '/404' : seoMeta.path;
    trackGA4PageView(trackedPath, seoMeta.title);
    setRouteAnnouncement(`Navigated to ${seoMeta.title}`);
    focusMainHeading();
    if (activeTab === 'admin' || activeTab === 'reset-password') {
      auth.ensureAuthInitialized();
    }
  }, [activeTab, auth.ensureAuthInitialized, focusMainHeading]);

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

  const engine = useTypingEngine({
    activeTab,
    setActiveTab,
    userId: auth.user?.id ?? null,
    settings,
    practiceHistory,
    xp,
    setXp,
    authModalOpen,
    isToolbarMenuOpen,
    isThemeMenuOpen,
    persistCompletedSession: cloudSync.persistCompletedSession
  });

  const handleResetSettings = useCallback(() => {
    handleUpdateSettings({ ...DEFAULT_SETTINGS });
    soundEngine.setEnabled(DEFAULT_SETTINGS.soundEnabled);
    soundEngine.setVolume(DEFAULT_SETTINGS.soundVolume);
  }, [handleUpdateSettings]);

  const handleClearHistory = useCallback(() => {
    cloudSync.handleClearHistory();
    engine.resetProgressCaches();
  }, [cloudSync.handleClearHistory, engine.resetProgressCaches]);

  return (
    <div
      className={`kc-app min-h-screen w-full flex flex-col items-center overflow-x-hidden font-sans relative ${
        isHome ? 'landing-app' : 'kc-professional-app'
      }`}
    >
      {!isHome && (
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-emerald-600 focus:text-white focus:font-semibold focus:rounded-lg focus:shadow-lg focus:outline-none"
        >
          Skip to main content
        </a>
      )}
      <RouteAnnouncer message={routeAnnouncement} />

      {/* Top Navigation Header */}
      {isHome && <LandingPage
        onNavigate={setActiveTab}
        onOpenAuth={(mode) => { auth.ensureAuthInitialized(); setAuthModalMode(mode); setAuthModalOpen(true); }}
        isAuthenticated={auth.isAuthenticated}
        highContrast={settings.highContrast}
        dyslexicFont={isDyslexicActive}
      />}
      {!isHome && <div className="w-full relative z-20">
        <Header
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
      </div>}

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

      {/* Primary Practice Workspace */}
      {activeTab === 'practice' && (
        <main
          id="main-content"
          ref={mainContentRef}
          tabIndex={-1}
          className="w-full max-w-[1000px] flex-1 flex flex-col items-center px-3 sm:px-4 pt-1 pb-2 relative z-10 animate-fadeIn focus:outline-none"
        >
          <h1 className="sr-only">Keycraft Typing — Free Interactive Touch Typing Practice</h1>
          <RouteErrorBoundary onReturnToPractice={() => setActiveTab('practice')}>
            <Suspense
              fallback={
                <div className="w-full max-w-[820px] mx-auto px-4 py-16 text-center">
                  <div className="inline-flex items-center px-5 py-3 glass-card text-sm font-medium kc-muted">
                    Loading practice interface...
                  </div>
                </div>
              }
            >
              <PracticeView
                engine={engine}
                settings={settings}
                authModalOpen={authModalOpen}
                setActiveTab={setActiveTab}
                setIsToolbarMenuOpen={setIsToolbarMenuOpen}
              />
            </Suspense>
          </RouteErrorBoundary>
        </main>
      )}

      {/* Lazy-Loaded Views */}
      {activeTab !== 'practice' && !isHome && (
        <main
          id="main-content"
          ref={mainContentRef}
          tabIndex={-1}
          className="w-full flex-1 relative z-10 focus:outline-none"
        >
          <RouteErrorBoundary onReturnToPractice={() => setActiveTab('practice')}>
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
                  interactionBlocked={authModalOpen || isThemeMenuOpen}
                  setXp={setXp}
                  onReportTroubledKeys={engine.recordExternalTroubledKeys}
                  onCompleteSession={cloudSync.persistCompletedSession}
                  onPracticeWeakKeys={() => {
                    engine.handlePracticeWeakKeys();
                    setActiveTab('practice');
                  }}
                  onNavigate={setActiveTab}
                  onMenuOpenChange={setIsToolbarMenuOpen}
                />
              )}

              {activeTab === 'typing-test' && (
                <TypingSpeedTestPage
                  settings={settings}
                  interactionBlocked={authModalOpen || isThemeMenuOpen}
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

              {activeTab === 'lessons' && (
                <LessonsPage
                  lessons={engine.lessonsList}
                  currentLessonIdx={engine.currentLessonIdx}
                  currentLevelIdx={engine.currentLevelIdx}
                  troubledKeys={engine.troubledKeys}
                  practiceHistory={practiceHistory}
                  completedLevels={engine.completedLevels}
                  onSelectScreen={(lessonIdx, levelIdx = 0) => {
                    engine.loadLevel(lessonIdx, levelIdx);
                    setActiveTab('practice');
                  }}
                  onSelectWeakKeysDrill={() => {
                    engine.handlePracticeWeakKeys();
                    setActiveTab('practice');
                  }}
                  onNavigateToPractice={() => setActiveTab('practice')}
                />
              )}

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

              {activeTab === 'settings' && (
                <SettingsPage
                  key={analyticsSyncNonce}
                  settings={settings}
                  onUpdateSettings={handleUpdateSettings}
                  onResetSettings={handleResetSettings}
                  onNavigateToPractice={() => setActiveTab('practice')}
                  onAnalyticsPreferenceChange={() => {
                    if (auth.user) {
                      cloudSync.persistSettingsChange({ ...settings }, true);
                    }
                  }}
                />
              )}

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
          </RouteErrorBoundary>
        </main>
      )}

      {/* Ultra-Compact Single-Line Micro-Footer for Legal & Info Navigation */}
      {!isHome && <footer
        aria-label="KeyCraft information and legal links"
        className="w-full py-1 px-4 text-center relative z-10"
      >
        <nav className="inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] font-medium kc-muted">
          {MICRO_FOOTER_LINKS.map((item, idx) => (
            <span key={item.tab} className="inline-flex items-center gap-3">
              {idx > 0 && <span aria-hidden="true">•</span>}
              <a
                href={getPathForTab(item.tab)}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  setActiveTab(item.tab);
                }}
                className={`transition-colors underline-offset-2 hover:underline ${
                  activeTab === item.tab ? 'kc-accent-text font-bold' : ''
                }`}
              >
                {item.label}
              </a>
            </span>
          ))}
        </nav>
      </footer>}

      {/* Auth Modal */}
      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        isConfigured={auth.isConfigured}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={() => { if (isHome) setActiveTab('practice'); }}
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
