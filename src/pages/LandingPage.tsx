import { useEffect, useId, useRef, useState, type MouseEvent } from 'react';
import {
  ArrowDown, ArrowRight, ArrowUpRight, Check, CheckCircle2, ChevronDown,
  Cloud, Hand, Keyboard, Menu, RotateCcw, ShieldCheck, Sparkles, Target, Volume2, X
} from 'lucide-react';
import type { NavTab } from '../types';
import { THEME_OPTIONS } from '../utils/themeStorage';
import { evaluateLandingDemo, LANDING_FAQ, LANDING_PROMPT, LANDING_LESSON_COUNT, LANDING_LEVEL_COUNT, LANDING_STAGES } from '../utils/landingDemo';
import './landing.css';

interface LandingPageProps {
  onNavigate: (tab: NavTab) => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  isAuthenticated: boolean;
  highContrast: boolean;
  dyslexicFont: boolean;
}

const FAQ = LANDING_FAQ;

function Brand() {
  return <span className="lp-brand"><span className="lp-brand-icon"><Keyboard size={23} strokeWidth={1.7} /></span><span>keycraft<span className="lp-brand-dot">.</span></span></span>;
}

function AnimatedFactCount({ target, pad = 2 }: { target: number; pad?: number }) {
  const [value, setValue] = useState(target);
  const nodeRef = useRef<HTMLSpanElement>(null);
  const animatedRef = useRef(false);

  useEffect(() => {
    const node = nodeRef.current;
    if (!node || animatedRef.current) return;
    if (typeof IntersectionObserver === 'undefined') return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    let frameId = 0;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting) || animatedRef.current) return;
        animatedRef.current = true;
        observer.disconnect();
        const duration = 680;
        const start = performance.now();
        const tick = (now: number) => {
          const progress = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          setValue(Math.round(eased * target));
          if (progress < 1) frameId = requestAnimationFrame(tick);
        };
        setValue(0);
        frameId = requestAnimationFrame(tick);
      },
      { threshold: 0.35 }
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      if (frameId) cancelAnimationFrame(frameId);
    };
  }, [target]);

  return <span ref={nodeRef}>{String(value).padStart(pad, '0')}</span>;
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
  return <div className="lp-demo-wrap">
    <div className="lp-demo-note"><span>Go on, give it a try</span><ArrowDown size={21} /></div>
    <div className="lp-demo">
      <div className="lp-demo-top"><span className="lp-demo-status"><i /> A LITTLE PRACTICE</span><span>01 / HOME ROW</span></div>
      <div className="lp-demo-heading"><span>Your first eight keys.</span><button onClick={reset} type="button" aria-label="Reset eight-key demo"><RotateCcw size={17} /></button></div>
      <p className="lp-demo-description">Find F and J. Let your fingers take it from here.</p>
      <div className="lp-demo-tiles" aria-hidden="true">
        {Array.from(LANDING_PROMPT).map((char, index) => <span key={index} className={`lp-demo-tile ${index < demo.correctCount ? 'is-correct' : ''} ${index === demo.correctCount && !demo.complete ? 'is-current' : ''} ${index === demo.correctCount && demo.hasError ? 'is-error' : ''}`}>{char === ' ' ? '␣' : char}{index < demo.correctCount && <Check size={10} />}</span>)}
      </div>
      <label htmlFor={inputId} className="lp-sr-only">Type these eight characters: {Array.from(LANDING_PROMPT).map((char) => char === ' ' ? 'space' : char).join(', ')}</label>
      <input id={inputId} ref={inputRef} className="lp-demo-input" value={demo.input} onChange={(e) => setValue(e.target.value.slice(0, LANDING_PROMPT.length))} maxLength={LANDING_PROMPT.length} readOnly={demo.complete} type="text" inputMode="text" autoCapitalize="none" autoComplete="off" autoCorrect="off" spellCheck={false} placeholder="Click here and type the keys above" aria-describedby={`${inputId}-status`} aria-invalid={demo.hasError} />
      <div id={`${inputId}-status`} className="lp-demo-feedback" role="status">
        {demo.complete ? <><CheckCircle2 size={15} /> Nice start. Ready for the next step?</> : demo.hasError ? 'Check the highlighted character. Backspace to give it another go.' : <><span>{demo.correctCount} / 8 keys</span><span>Small steps count.</span></>}
      </div>
      <PreviewKeyboard activeKey={demo.nextKey} />
      <div className="lp-demo-bottom"><span><ShieldCheck size={14} /> Just a preview. Nothing is saved.</span><a href="/lessons" onClick={onStart}>Choose a lesson <ArrowUpRight size={15} /></a></div>
    </div>
    <div className="lp-demo-caption"><span className="lp-caption-key">F</span><span className="lp-caption-key">J</span><span>A good place to start.</span><span className="lp-caption-line" /></div>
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

export function LandingPage({ onNavigate, onOpenAuth, isAuthenticated, highContrast, dyslexicFont }: LandingPageProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const navigate = (tab: NavTab) => (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault(); setMenuOpen(false); onNavigate(tab);
  };
  const openAuth = (mode: 'login' | 'signup') => { setMenuOpen(false); onOpenAuth(mode); };
  useEffect(() => {
    if (!menuOpen) return;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false); menuButtonRef.current?.focus();
    };
    const onResize = () => { if (window.innerWidth >= 900) setMenuOpen(false); };
    document.addEventListener('keydown', onEscape);
    window.addEventListener('resize', onResize);
    return () => { document.removeEventListener('keydown', onEscape); window.removeEventListener('resize', onResize); };
  }, [menuOpen]);

  const start = navigate('lessons');
  return <div className={`landing-page ${highContrast ? 'lp-high-contrast' : ''} ${dyslexicFont ? 'lp-dyslexic' : ''}`}>
    <a className="lp-skip" href="#lp-main">Skip to content</a>
    <header className="lp-header">
      <div className="lp-container lp-header-inner">
        <a href="/" onClick={navigate('home')} className="lp-brand-link" aria-label="KeyCraft home"><Brand /></a>
        <button ref={menuButtonRef} className="lp-mobile-toggle" type="button" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen} aria-controls={menuId} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
        <nav id={menuId} className={`lp-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Main navigation">
          <a href="/lessons" onClick={navigate('lessons')}>Lessons</a>
          <a href="/typing-test" onClick={navigate('typing-test')}>60s Speed Test</a>
          <a href="/passages" onClick={navigate('passages')}>Passages</a>
          <a href="#features" onClick={() => setMenuOpen(false)}>Features</a>
          <a href="#faq" onClick={() => setMenuOpen(false)}>FAQ</a>
          {!isAuthenticated && <button type="button" className="lp-login" onClick={() => openAuth('login')}>Log in <ArrowUpRight size={15} /></button>}
          <a className="lp-button lp-button-small" href="/lessons" onClick={start}>{isAuthenticated ? 'Choose a lesson' : 'Start typing'}<ArrowUpRight size={17} /></a>
        </nav>
      </div>
    </header>

    <main id="lp-main" tabIndex={-1}>
      <section className="lp-hero lp-container" aria-labelledby="lp-hero-title">
        <div className="lp-hero-decor" aria-hidden="true">
          <span className="lp-float-key lp-float-key-1">F</span>
          <span className="lp-float-key lp-float-key-2">J</span>
          <span className="lp-float-key lp-float-key-3">K</span>
          <span className="lp-float-key lp-float-key-4">space</span>
        </div>
        <div className="lp-hero-copy">
          <div className="lp-eyebrow"><span className="lp-small-spark">✳</span> A SKILL FOR EVERY DAY</div>
          <h1 id="lp-hero-title">Build your<br />typing <span className="lp-rhythm">rhythm<span className="lp-hero-period">.</span><svg viewBox="0 0 330 21" preserveAspectRatio="none" aria-hidden="true"><path d="M4 16Q150-5 326 10" pathLength={100} /></svg></span></h1>
          <p className="lp-hero-description">Learn proper finger placement, build accuracy, and track your speed across {LANDING_LEVEL_COUNT} focused levels. One good keystroke at a time.</p>
          <div className="lp-hero-actions"><a href="/lessons" className="lp-button" onClick={start}>Start typing free <ArrowUpRight size={20} /></a><a href="#curriculum" className="lp-text-link">Explore the lessons <ArrowDown size={17} /></a></div>
          <p className="lp-hero-note"><CheckCircle2 size={16} /> No account needed. Just you and the keyboard.</p>
        </div>
        <TypingPreview onStart={start} />
      </section>

      <div className="lp-container lp-facts" aria-label="Curriculum at a glance">
        <div><strong><AnimatedFactCount target={LANDING_LESSON_COUNT} /><span> /</span></strong><p>Guided lessons<span>Start simple. Build confidence.</span></p></div>
        <div><strong><AnimatedFactCount target={LANDING_LEVEL_COUNT} pad={3} /><span> /</span></strong><p>Progressive levels<span>A next step, every session.</span></p></div>
        <div><strong><AnimatedFactCount target={LANDING_STAGES.length} /><span> /</span></strong><p>Learning stages<span>From home row to fluent flow.</span></p></div>
      </div>

      <section id="curriculum" className="lp-section lp-snow" aria-labelledby="lp-curriculum-title">
        <div className="lp-container">
          <div className="lp-section-heading"><div><p className="lp-eyebrow">01 / YOUR LEARNING PATH</p><h2 id="lp-curriculum-title">Small steps.<br />Lasting confidence.</h2></div><p>You don’t need to know every key today. Follow a clear path from your first home-row exercise to more confident typing.</p></div>
          <div className="lp-path">
            {LANDING_STAGES.map((stage, index) => <article className="lp-path-step" key={stage.name}>
              <div className="lp-path-marker"><span>0{index + 1}</span><i /></div>
              <span className="lp-path-meta">{stage.lessons} LESSONS · {stage.levels} LEVELS</span>
              <h3>{stage.name}</h3>
              <p>{['Get comfortable with J, F, and Space. Give your fingers a dependable place to begin.', 'Explore new letter keys, then return to your anchors. Build your reach without losing your rhythm.', 'Connect the skills you’ve learned with punctuation, reviews, and more varied practice.'][index]}</p>
              <a href="/lessons" onClick={navigate('lessons')} aria-label={`Explore ${stage.name} lessons`}>Explore this stage <ArrowUpRight size={17} /></a>
            </article>)}
          </div>
          <div className="lp-path-bottom"><span><Sparkles size={17} /> Learn. Review. Practice. Play. Put it together.</span><a href="/lessons" className="lp-outline-link" onClick={navigate('lessons')}>Browse all {LANDING_LEVEL_COUNT} levels <ArrowRight size={17} /></a></div>
        </div>
      </section>

      <section id="features" className="lp-section lp-features" aria-labelledby="lp-features-title">
        <div className="lp-container">
          <div className="lp-section-heading"><div><p className="lp-eyebrow">02 / MADE FOR YOUR NEXT KEYSTROKE</p><h2 id="lp-features-title">See the key.<br />Find your flow.</h2></div><p>Clear guidance, a little play, and useful feedback make every practice session feel purposeful.</p></div>
          <div className="lp-feature-layout">
            <FeaturePreview />
            <div className="lp-feature-list">
              {[
                { icon: Hand, title: 'Know where your fingers go', copy: 'Animated hand and finger guides connect each on-screen cue to a key on your keyboard.' },
                { icon: Keyboard, title: 'Put your accuracy in play', copy: 'Switch between focused character drills and falling-letter practice as you work through the levels.' },
                { icon: Target, title: 'Make progress you can see', copy: 'Track speed and accuracy, spot your troubled keys, and turn them into a focused drill.' }
              ].map(({ icon: Icon, title, copy }, index) => <article key={title}><span className="lp-feature-icon"><Icon size={22} strokeWidth={1.6} /></span><div><span className="lp-feature-number">0{index + 1}</span><h3>{title}</h3><p>{copy}</p></div></article>)}
              <a href="/lessons" className="lp-text-link" onClick={start}>Find your starting point <ArrowRight size={18} /></a>
            </div>
          </div>
        </div>
      </section>

      <section className="lp-section lp-snow lp-personalize" aria-labelledby="lp-personalize-title">
        <div className="lp-container">
          <div className="lp-personalize-layout"><div><p className="lp-eyebrow">03 / YOUR SPACE TO PRACTICE</p><h2 id="lp-personalize-title">Make yourself<br />comfortable.</h2><p>Find a look, sound, and reading size that works for you. Your practice space should feel like yours.</p><div className="lp-option-list"><span><Sparkles size={17} /> 3 interface themes</span><span><Keyboard size={17} /> 3 keyboard finishes</span><span><Volume2 size={17} /> 5 sound profiles</span><span><CheckCircle2 size={17} /> High contrast & adjustable type</span></div><a href="/settings" className="lp-outline-link" onClick={navigate('settings')}>Explore your settings <ArrowUpRight size={17} /></a></div>
            <div className="lp-theme-previews" aria-label="Three KeyCraft app themes">
              {THEME_OPTIONS.map((theme) => <a key={theme.id} href="/settings" onClick={navigate('settings')} className={`lp-theme-card lp-theme-${theme.id}`}>
                <div className="lp-theme-sample" aria-hidden="true">
                  <div className="lp-theme-topbar"><span className="lp-theme-dots"><i /><i /><i /></span><span className="lp-theme-wpm">64 WPM</span></div>
                  <span className="lp-theme-bar" />
                  <div className="lp-theme-keys">{['f', 'j', 'f', 'j'].map((letter, key) => <span key={key}>{letter}</span>)}</div>
                  <span className="lp-theme-space" />
                </div>
                <div className="lp-theme-label">
                  <span className="lp-theme-name">{theme.name}{theme.id === 'obsidian-gold' && <span className="lp-theme-badge">✦ Default</span>}</span>
                  <ArrowUpRight size={17} />
                </div>
              </a>)}
            </div>
          </div>
          <div className="lp-cloud-note"><span className="lp-cloud-icon"><Cloud size={30} strokeWidth={1.5} /></span><div><h3>Practice first. Sync when you’re ready.</h3><p>Start as a guest with progress saved in this browser. An optional free account lets your sessions and preferences travel with you.</p></div>{isAuthenticated ? <a href="/lessons" className="lp-cloud-action" onClick={start}>Choose a lesson <ArrowRight size={16} /></a> : <button type="button" className="lp-cloud-action" onClick={() => openAuth('signup')}>Create free account <ArrowUpRight size={16} /></button>}</div>
        </div>
      </section>

      <section id="faq" className="lp-section lp-faq" aria-labelledby="lp-faq-title"><div className="lp-container lp-faq-layout"><div><p className="lp-eyebrow">A FEW GOOD QUESTIONS</p><h2 id="lp-faq-title">Before your<br />first session.</h2><p>Everything you need to get started.<br />Still curious? <a href="/about" onClick={navigate('about')}>Meet KeyCraft <ArrowUpRight size={15} /></a></p></div><div className="lp-faq-items">{FAQ.map(([question, answer]) => <details key={question}><summary>{question}<ChevronDown size={20} /></summary><p>{answer}</p></details>)}</div></div></section>

      <section className="lp-final lp-container" aria-labelledby="lp-final-title"><span className="lp-final-decoration" aria-hidden="true">[ f + j ]</span><p className="lp-eyebrow">YOUR KEYBOARD. YOUR POTENTIAL.</p><h2 id="lp-final-title">A good habit starts<br />with a single key.</h2><a href="/lessons" className="lp-button" onClick={start}>Let’s start typing <ArrowUpRight size={21} /></a><p>Free practice. A clear path. Your own pace.</p></section>
    </main>

    <footer className="lp-footer lp-container"><div className="lp-footer-top"><div><a href="/" onClick={navigate('home')} className="lp-brand-link" aria-label="KeyCraft home"><Brand /></a><p>Type. Learn. Find your rhythm.</p></div><nav aria-label="Learning links"><span>GET TYPING</span><a href="/practice" onClick={navigate('practice')}>Practice</a><a href="/lessons" onClick={navigate('lessons')}>Lessons</a><a href="/typing-test" onClick={navigate('typing-test')}>60s Speed Test</a><a href="/passages" onClick={navigate('passages')}>Passage Tests</a><a href="/settings" onClick={navigate('settings')}>Settings</a></nav><nav aria-label="KeyCraft information"><span>KEYCRAFT</span><a href="/about" onClick={navigate('about')}>About</a><a href="/contact" onClick={navigate('contact')}>Contact & support</a></nav><nav aria-label="Legal links"><span>THE DETAILS</span><a href="/privacy" onClick={navigate('privacy')}>Privacy policy</a><a href="/terms" onClick={navigate('terms')}>Terms of use</a></nav></div><div className="lp-footer-bottom"><span>© {new Date().getFullYear()} KeyCraft Typing</span><span>Made for your next step forward. <ArrowUpRight size={14} /></span></div></footer>
  </div>;
}
