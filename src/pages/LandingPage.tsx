import { useEffect, useId, useRef, useState, type MouseEvent } from 'react';
import {
  ArrowRight, ArrowUpRight, Check, CheckCircle2, ChevronDown, Cloud,
  Hand, Keyboard, Menu, RotateCcw, ShieldCheck, Target, Volume2, X, SunMoon, Type
} from 'lucide-react';
import type { NavTab } from '../types';
import { ThemeSwitcher } from '../components/ThemeSwitcher';
import { useDialogFocusTrap } from '../hooks/useDialogFocusTrap';
import { evaluateLandingDemo, LANDING_FAQ, LANDING_PROMPT, LANDING_LESSON_COUNT, LANDING_LEVEL_COUNT, LANDING_STAGES } from '../utils/landingDemo';
import './landing.css';

interface LandingPageProps {
  onNavigate: (tab: NavTab) => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  isAuthenticated: boolean;
  highContrast: boolean;
  dyslexicFont: boolean;
}

function Brand() {
  return <span className="lp-brand"><span className="lp-brand-icon"><Keyboard size={20} strokeWidth={1.8} /></span>KeyCraft<span className="lp-brand-product">Typing</span></span>;
}

function PreviewKeyboard({ activeKey = 'j', hands = false }: { activeKey?: string | null; hands?: boolean }) {
  return <div className={`lp-keyboard ${hands ? 'lp-keyboard-guided' : ''}`} aria-hidden="true">
    {['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].map((row) => <div className="lp-keyboard-row" key={row}>
      {Array.from(row).map((key) => <span key={key} className={`lp-key ${key === activeKey ? 'lp-key-active' : ''} ${key === 'f' || key === 'j' ? 'lp-key-home' : ''}`}>{key}</span>)}
    </div>)}
    <div className="lp-keyboard-row"><span className={`lp-key lp-space ${activeKey === ' ' ? 'lp-key-active' : ''}`}>space</span></div>
    {hands && <svg className="lp-hand-lines" viewBox="0 0 480 132" fill="none">
      <path d="M65 125 47 82Q42 70 49 67Q55 65 63 77L73 88 64 45Q62 35 69 34Q76 33 80 45L89 72 83 23Q82 13 89 13Q97 13 99 25L105 68 108 17Q108 7 115 8Q123 9 122 21L122 70 132 33Q135 23 142 26Q149 29 145 41L137 88Q135 108 147 128" />
      <path d="M415 125 433 82Q438 70 431 67Q425 65 417 77L407 88 416 45Q418 35 411 34Q404 33 400 45L391 72 397 23Q398 13 391 13Q383 13 381 25L375 68 372 17Q372 7 365 8Q357 9 358 21L358 70 348 33Q345 23 338 26Q331 29 335 41L343 88Q345 108 333 128" />
      <path className="lp-finger-cue" d="M347 86 344 38Q342 29 348 27" />
    </svg>}
  </div>;
}

function TypingPreview({ onStart }: { onStart: (event: MouseEvent<HTMLAnchorElement>) => void }) {
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const demo = evaluateLandingDemo(value);
  const reset = () => { setValue(''); inputRef.current?.focus(); };
  return <div className="lp-demo">
    <div className="lp-demo-top"><span>TRY IT OUT</span><span>01 / HOME ROW</span></div>
    <div className="lp-demo-heading"><h2>Your first eight keys.</h2><button onClick={reset} type="button" aria-label="Reset eight-key demo"><RotateCcw size={17} /></button></div>
    <p className="lp-demo-description">Find F and J. Then type the sequence below.</p>
    <div className="lp-demo-tiles" aria-hidden="true">
      {Array.from(LANDING_PROMPT).map((char, index) => <span key={index} className={`lp-demo-tile ${index < demo.correctCount ? 'is-correct' : ''} ${index === demo.correctCount && !demo.complete ? 'is-current' : ''} ${index === demo.correctCount && demo.hasError ? 'is-error' : ''}`}>{char === ' ' ? '␣' : char}{index < demo.correctCount && <Check size={11} />}</span>)}
    </div>
    <label htmlFor={inputId} className="lp-sr-only">Type these eight characters: {Array.from(LANDING_PROMPT).map((char) => char === ' ' ? 'space' : char).join(', ')}</label>
    <input id={inputId} ref={inputRef} className="lp-demo-input" value={demo.input} onChange={(e) => setValue(e.target.value.slice(0, LANDING_PROMPT.length))} maxLength={LANDING_PROMPT.length} readOnly={demo.complete} type="text" inputMode="text" autoCapitalize="none" autoComplete="off" autoCorrect="off" spellCheck={false} placeholder="Click here to try it" aria-describedby={`${inputId}-status`} aria-invalid={demo.hasError} />
    <div id={`${inputId}-status`} className="lp-demo-feedback" role="status">
      {demo.complete ? <><CheckCircle2 size={16} /> Nice work. Your first step is complete.</> : demo.hasError ? 'Check the highlighted character. Backspace to try again.' : <><span>{demo.correctCount} of 8 keys</span><span>Take your time.</span></>}
    </div>
    <PreviewKeyboard activeKey={demo.nextKey} />
    <div className="lp-demo-bottom"><span><ShieldCheck size={14} /> Preview only. Nothing is saved.</span><a href="/lessons" onClick={onStart}>Choose a lesson <ArrowRight size={15} /></a></div>
  </div>;
}

function FeaturePreview() {
  const [active, setActive] = useState<'guidance' | 'games' | 'progress'>('guidance');
  const panelId = useId();
  const tabs = ['guidance', 'games', 'progress'] as const;
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  return <div className="lp-showcase">
    <div className="lp-showcase-tabs" role="tablist" aria-label="KeyCraft product previews">
      {tabs.map((tab, index) => <button key={tab} ref={(element) => { tabRefs.current[index] = element; }} id={`${panelId}-${tab}`} aria-controls={`${panelId}-panel`} role="tab" aria-selected={active === tab} tabIndex={active === tab ? 0 : -1} type="button" onClick={() => setActive(tab)} onKeyDown={(event) => {
        let next = index;
        if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = tabs.length - 1;
        else return;
        event.preventDefault(); setActive(tabs[next]); tabRefs.current[next]?.focus();
      }}>{tab === 'guidance' ? 'Finger guides' : tab === 'games' ? 'Typing games' : 'Your progress'}</button>)}
    </div>
    <div id={`${panelId}-panel`} role="tabpanel" aria-labelledby={`${panelId}-${active}`} tabIndex={0} className="lp-showcase-panel">
      <div className="lp-preview-label"><span>KEYCRAFT / PRODUCT PREVIEW</span><span className="lp-preview-dot" /></div>
      {active === 'guidance' ? <>
        <div className="lp-guide-cue"><Hand size={20} /><span>Right index finger <b>→ J</b></span></div>
        <PreviewKeyboard activeKey="j" hands />
        <p className="lp-preview-caption">A clear cue for the key. A guide for the finger.</p>
      </> : active === 'games' ? <>
        <div className="lp-game-preview" aria-hidden="true">{['f', 'j', 'f', '␣'].map((char, index) => <div className="lp-game-lane" key={index}><span style={{ top: `${16 + (index * 41) % 100}px` }}>{char}</span><i /></div>)}</div>
        <p className="lp-preview-caption">Catch the falling letters. Keep your accuracy in play.</p>
      </> : <>
        <div className="lp-example-label">EXAMPLE PROGRESS</div>
        <div className="lp-progress-numbers"><div><strong>48 <small>WPM</small></strong><span>Speed</span></div><div><strong>96<small>%</small></strong><span>Accuracy</span></div></div>
        <svg key="progress-graph" viewBox="0 0 440 140" className="lp-progress-graph" role="img" aria-label="Illustrative speed trend increasing across practice sessions">
          <path className="lp-graph-grid" d="M10 25H430M10 70H430M10 115H430" /><path className="lp-graph-fill" d="M10 115 80 98 150 103 220 66 290 75 360 36 430 18V130H10Z" /><path className="lp-graph-line" d="M10 115 80 98 150 103 220 66 290 75 360 36 430 18" pathLength={100} /><circle cx="430" cy="18" r="6" />
        </svg>
        <p className="lp-preview-caption">Illustrative data, not your account results.</p>
      </>}
    </div>
  </div>;
}

const NAV_ITEMS: ReadonlyArray<{ tab: NavTab; label: string; href: string }> = [
  { tab: 'practice', label: 'Practice', href: '/practice' },
  { tab: 'lessons', label: 'Lessons', href: '/lessons' },
  { tab: 'passages', label: 'Passages', href: '/passages' },
  { tab: 'typing-test', label: 'Speed Test', href: '/typing-test' },
  { tab: 'stats', label: 'Stats', href: '/stats' }
];

export function LandingPage({ onNavigate, onOpenAuth, isAuthenticated, highContrast, dyslexicFont }: LandingPageProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  useDialogFocusTrap({ isOpen: menuOpen, containerRef: menuRef, onClose: () => setMenuOpen(false) });
  const navigate = (tab: NavTab) => (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault(); setMenuOpen(false); onNavigate(tab);
  };
  const openAuth = (mode: 'login' | 'signup') => { setMenuOpen(false); onOpenAuth(mode); };
  useEffect(() => {
    if (!menuOpen) return;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onResize = () => { if (window.innerWidth >= 1024) setMenuOpen(false); };
    window.addEventListener('resize', onResize);
    return () => { document.body.style.overflow = oldOverflow; window.removeEventListener('resize', onResize); };
  }, [menuOpen]);

  const start = navigate('lessons');
  return <div className={`landing-page ${highContrast ? 'lp-high-contrast' : ''} ${dyslexicFont ? 'lp-dyslexic' : ''}`}>
    <a className="lp-skip" href="#main-content">Skip to content</a>
    <header className="lp-header">
      <div className="lp-container lp-header-inner">
        <a href="/" onClick={navigate('home')} className="lp-brand-link" aria-label="KeyCraft home"><Brand /></a>
        <nav className="lp-nav" aria-label="Main navigation">{NAV_ITEMS.map(({ tab, label, href }) => <a key={tab} href={href} onClick={navigate(tab)}>{label}</a>)}</nav>
        <div className="lp-header-actions">
          <a className="lp-settings-link" href="/settings" onClick={navigate('settings')}>Settings</a>
          <ThemeSwitcher />
          {isAuthenticated ? <a href="/practice" className="lp-account-link" onClick={navigate('practice')}>My practice <ArrowRight size={15} /></a> : <button type="button" className="lp-login" onClick={() => openAuth('login')}>Log in</button>}
          <button className="lp-mobile-toggle" type="button" aria-haspopup="dialog" aria-expanded={menuOpen} aria-controls={menuId} onClick={() => setMenuOpen(true)}><Menu size={18} /> <span>Menu</span></button>
        </div>
      </div>
    </header>
    {menuOpen && <div className="lp-mobile-overlay" onClick={(event) => { if (event.target === event.currentTarget) setMenuOpen(false); }}>
      <div id={menuId} ref={menuRef} role="dialog" aria-modal="true" aria-label="Navigation" tabIndex={-1} className="lp-mobile-drawer">
        <div className="lp-mobile-heading"><span>Navigation</span><button type="button" onClick={() => setMenuOpen(false)} aria-label="Close navigation"><X size={20} /></button></div>
        <nav aria-label="Mobile navigation">{NAV_ITEMS.map(({ tab, label, href }) => <a key={tab} href={href} onClick={navigate(tab)}>{label}<ArrowRight size={16} /></a>)}<a href="/settings" onClick={navigate('settings')}>Settings<ArrowRight size={16} /></a></nav>
        <div className="lp-mobile-appearance"><span>Appearance</span><ThemeSwitcher /></div>
        {!isAuthenticated && <button type="button" className="lp-button" onClick={() => openAuth('login')}>Log in</button>}
      </div>
    </div>}

    <main id="main-content" tabIndex={-1} inert={menuOpen}>
      <section className="lp-hero lp-container" aria-labelledby="lp-hero-title">
        <div className="lp-hero-copy">
          <p className="lp-eyebrow">A SMALL HABIT. A LASTING SKILL.</p>
          <h1 id="lp-hero-title">Better typing.<br />One key at a time.</h1>
          <p className="lp-hero-description">Build confidence at your keyboard. Learn proper finger placement, improve your accuracy, and find a rhythm that stays with you.</p>
          <div className="lp-hero-actions"><a href="/lessons" className="lp-button" onClick={start}>Start learning <ArrowRight size={18} /></a><a href="/typing-test" className="lp-button lp-button-secondary" onClick={navigate('typing-test')}>Take a speed test</a></div>
          <p className="lp-hero-note"><CheckCircle2 size={16} /> Free to practice. No account required.</p>
        </div>
        <TypingPreview onStart={start} />
      </section>

      <div className="lp-container lp-facts" aria-label="Curriculum at a glance">
        <div><strong>{LANDING_LESSON_COUNT}</strong><p>Guided lessons<span>Build the right foundation.</span></p></div>
        <div><strong>{LANDING_LEVEL_COUNT}</strong><p>Focused levels<span>Make progress at your pace.</span></p></div>
        <div><strong>{LANDING_STAGES.length}</strong><p>Learning stages<span>A clear path from the first key.</span></p></div>
      </div>

      <section id="curriculum" className="lp-section lp-section-surface" aria-labelledby="lp-curriculum-title">
        <div className="lp-container">
          <div className="lp-section-heading"><div><p className="lp-eyebrow">YOUR LEARNING PATH</p><h2 id="lp-curriculum-title">One skill, built step by step.</h2></div><p>Start with the home row. Add new keys as you gain confidence. Every lesson has a clear next step.</p></div>
          <div className="lp-path">
            {LANDING_STAGES.map((stage, index) => <article className="lp-path-step" key={stage.name}>
              <div className="lp-path-marker"><span>0{index + 1}</span><span>{stage.lessons} lessons · {stage.levels} levels</span></div>
              <h3>{stage.name}</h3>
              <p>{['Get comfortable with J, F, and Space. Give your fingers a dependable place to begin.', 'Reach new letter keys while returning to familiar anchors. Grow your range with each session.', 'Bring it together with punctuation, reviews, and more varied practice.'][index]}</p>
              <a href="/lessons" onClick={start} aria-label={`Explore ${stage.name} lessons`}>Explore lessons <ArrowRight size={16} /></a>
            </article>)}
          </div>
          <p className="lp-path-note">Learn. Review. Practice. Play. Put it together.</p>
        </div>
      </section>

      <section id="features" className="lp-section" aria-labelledby="lp-features-title">
        <div className="lp-container">
          <div className="lp-section-heading"><div><p className="lp-eyebrow">PURPOSEFUL PRACTICE</p><h2 id="lp-features-title">Guidance when you need it.</h2></div><p>Know what to practice and see how you improve, with clear feedback along the way.</p></div>
          <div className="lp-feature-layout">
            <FeaturePreview />
            <div className="lp-feature-list">
              {[
                { icon: Hand, title: 'Find the right finger', copy: 'Animated hand guides connect each on-screen cue to the right finger and key.' },
                { icon: Keyboard, title: 'Build accuracy through practice', copy: 'Focused drills and falling-letter games help turn deliberate keystrokes into a habit.' },
                { icon: Target, title: 'See what to work on next', copy: 'Track speed and accuracy, identify difficult keys, and practice them in a focused drill.' }
              ].map(({ icon: Icon, title, copy }) => <article key={title}><span className="lp-feature-icon"><Icon size={21} strokeWidth={1.7} /></span><div><h3>{title}</h3><p>{copy}</p></div></article>)}
              <a href="/lessons" className="lp-text-link" onClick={start}>Find your starting point <ArrowRight size={17} /></a>
            </div>
          </div>
        </div>
      </section>

      <section className="lp-section lp-section-surface" aria-labelledby="lp-comfort-title">
        <div className="lp-container">
          <div className="lp-comfort-layout"><div><p className="lp-eyebrow">YOUR PRACTICE SPACE</p><h2 id="lp-comfort-title">Comfort comes first.</h2><p>Settle into a workspace that works for you, with thoughtful controls that stay out of your way.</p><a href="/settings" className="lp-text-link" onClick={navigate('settings')}>Explore settings <ArrowRight size={17} /></a></div>
            <div className="lp-comfort-grid">
              {[{ icon: SunMoon, title: 'Light or dark', copy: 'One clean interface, in the mode you prefer.' }, { icon: Keyboard, title: 'Familiar guidance', copy: 'Choose your keyboard finish and hand guides.' }, { icon: Volume2, title: 'Your kind of quiet', copy: 'Five sound profiles, or silence when you need it.' }, { icon: Type, title: 'Easy to read', copy: 'Adjust practice text, contrast, and dyslexia support.' }].map(({ icon: Icon, title, copy }) => <article key={title}><Icon size={20} strokeWidth={1.7} /><h3>{title}</h3><p>{copy}</p></article>)}
            </div>
          </div>
          <div className="lp-cloud-note"><Cloud size={28} strokeWidth={1.5} /><div><h3>Start here. Keep going anywhere.</h3><p>Practice as a guest, with progress saved in this browser. Create a free account to sync your sessions and preferences across devices.</p></div>{isAuthenticated ? <a href="/lessons" className="lp-button lp-button-secondary" onClick={start}>Continue learning <ArrowRight size={16} /></a> : <button type="button" className="lp-button lp-button-secondary" onClick={() => openAuth('signup')}>Create an account <ArrowRight size={16} /></button>}</div>
        </div>
      </section>

      <section id="faq" className="lp-section" aria-labelledby="lp-faq-title"><div className="lp-container lp-faq-layout"><div><p className="lp-eyebrow">GOOD TO KNOW</p><h2 id="lp-faq-title">Before your first session.</h2><p>A few answers to help you get started.</p><a href="/contact" className="lp-text-link" onClick={navigate('contact')}>Get in touch <ArrowUpRight size={16} /></a></div><div className="lp-faq-items">{LANDING_FAQ.map(([question, answer]) => <details key={question}><summary>{question}<ChevronDown size={18} /></summary><p>{answer}</p></details>)}</div></div></section>
      <section className="lp-final lp-container" aria-labelledby="lp-final-title"><div><p className="lp-eyebrow">MAKE YOUR NEXT KEYSTROKE COUNT</p><h2 id="lp-final-title">A little practice goes a long way.</h2><p>Your first lesson is ready when you are.</p></div><a href="/lessons" className="lp-button" onClick={start}>Start learning <ArrowRight size={18} /></a></section>
    </main>

    <footer className="lp-footer lp-container" inert={menuOpen}><div className="lp-footer-top"><div><a href="/" onClick={navigate('home')} className="lp-brand-link" aria-label="KeyCraft home"><Brand /></a><p>Better typing, one session at a time.</p></div><nav aria-label="Learning links"><span>LEARN</span><a href="/practice" onClick={navigate('practice')}>Practice</a><a href="/lessons" onClick={start}>Lessons</a><a href="/typing-test" onClick={navigate('typing-test')}>Speed test</a><a href="/passages" onClick={navigate('passages')}>Passages</a></nav><nav aria-label="KeyCraft information"><span>KEYCRAFT</span><a href="/about" onClick={navigate('about')}>About</a><a href="/contact" onClick={navigate('contact')}>Contact</a><a href="/settings" onClick={navigate('settings')}>Settings</a></nav><nav aria-label="Legal links"><span>DETAILS</span><a href="/privacy" onClick={navigate('privacy')}>Privacy policy</a><a href="/terms" onClick={navigate('terms')}>Terms of use</a></nav></div><div className="lp-footer-bottom"><span>© {new Date().getFullYear()} KeyCraft Typing</span><span>Learn at your own pace.</span></div></footer>
  </div>;
}
