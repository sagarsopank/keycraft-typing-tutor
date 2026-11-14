import React from 'react';
import { ArrowLeft, BookOpen, Hand, ShieldCheck, Volume2 } from 'lucide-react';
import { NavTab } from '../types';
import { getPathForTab } from '../utils/seo';

interface AboutPageProps {
  onNavigate: (tab: NavTab) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  const go = (e: React.MouseEvent<HTMLAnchorElement>, tab: NavTab) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(tab);
  };

  return (
    <div className="w-full max-w-[840px] mx-auto px-4 sm:px-6 py-6 pb-20 animate-fadeIn select-text">
      <a
        href={getPathForTab('practice')}
        onClick={(e) => go(e, 'practice')}
        className="mb-6 inline-flex items-center gap-2 px-3.5 py-2 rounded-[10px] border border-border bg-card text-foreground hover:bg-accent text-xs font-semibold shadow-none transition-colors"
      >
        <ArrowLeft className="w-4 h-4 text-muted-foreground" />
        <span>Back to Practice</span>
      </a>

      <article className="p-6 sm:p-10 rounded-[22px] bg-card border border-border shadow-none space-y-6">
        <div>
          <span className="inline-block px-3 py-1 rounded-[10px] bg-[var(--kc-surface-sand)] border border-[var(--kc-border-firm)] text-[var(--kc-text-primary)] text-xs font-semibold mb-3">
            About KeyCraft
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold kc-title tracking-tight mb-3">
            Helping Anyone Build Confident, Sight-Free Touch Typing
          </h1>
          <p className="text-sm kc-muted leading-relaxed">
            <strong className="kc-title">KeyCraft</strong> is an interactive touch typing web application built to teach
            proper ten-finger keyboard technique through focused, bite-sized practice rather than
            overwhelming walls of text. Whether you are learning the home row for the first time or
            refining accuracy above 70 WPM, every drill reinforces clean finger travel from rest
            position to target key.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-5 rounded-[16px] bg-background border border-border space-y-2">
            <div className="flex items-center gap-2 font-bold text-sm kc-title">
              <BookOpen className="w-4 h-4 text-foreground" />
              <h2>Learn the Keys 1 Curriculum</h2>
            </div>
            <p className="text-xs kc-muted leading-relaxed">
              Organized into three stages—<strong className="kc-text">Starting Out</strong>,{' '}
              <strong className="kc-text">Reaching Out</strong>, and <strong className="kc-text">The Home Stretch</strong>—KeyCraft teaches
              every letter, Space, Period, Comma, Semicolon, and Enter across 11 structured lessons
              with 10 levels each (110 levels total).
            </p>
          </div>

          <div className="p-5 rounded-[16px] bg-background border border-border space-y-2">
            <div className="flex items-center gap-2 font-bold text-sm kc-title">
              <Hand className="w-4 h-4 text-foreground" />
              <h2>Visual Hand &amp; Finger Mapping</h2>
            </div>
            <p className="text-xs kc-muted leading-relaxed">
              Our translucent animated hand overlay and column-aligned falling key tiles map visual
              cues straight to your physical keyboard so learners keep their eyes on the screen
              instead of glancing down at keycaps.
            </p>
          </div>

          <div className="p-5 rounded-[16px] bg-background border border-border space-y-2">
            <div className="flex items-center gap-2 font-bold text-sm kc-title">
              <Volume2 className="w-4 h-4 text-foreground" />
              <h2>Accessibility &amp; Audio Craft</h2>
            </div>
            <p className="text-xs kc-muted leading-relaxed">
              KeyCraft includes 5 synthesized mechanical sound profiles built with Web Audio,
              customizable practice font scaling, WCAG High Contrast mode, dyslexia-friendly letter
              spacing, synchronized light and dark interface modes, and 3 keyboard chassis styles (Glass, Marble, Classic).
            </p>
          </div>

          <div className="p-5 rounded-[16px] bg-background border border-border space-y-2">
            <div className="flex items-center gap-2 font-bold text-sm kc-title">
              <ShieldCheck className="w-4 h-4 text-foreground" />
              <h2>Free Practice First, Optional Sync</h2>
            </div>
            <p className="text-xs kc-muted leading-relaxed">
              Registration is never forced. Practice sessions save locally in your browser by
              default, with free optional account sign-in if you want your XP, lesson completions,
              and preferences synced across multiple devices.
            </p>
          </div>
        </div>

        <div className="pt-4 border-t kc-divider flex flex-wrap gap-3 text-xs font-bold">
          <a
            href={getPathForTab('lessons')}
            onClick={(e) => go(e, 'lessons')}
            className="kc-accent-text hover:underline"
          >
            Explore Lessons Curriculum &rarr;
          </a>
          <a
            href={getPathForTab('contact')}
            onClick={(e) => go(e, 'contact')}
            className="kc-accent-text hover:underline"
          >
            Contact Support &rarr;
          </a>
        </div>
      </article>
    </div>
  );
};
