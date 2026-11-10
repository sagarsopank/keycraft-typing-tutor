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
    <div className="w-full max-w-[1000px] mx-auto px-4 sm:px-6 py-6 pb-20 animate-fadeIn select-text">
      <a
        href={getPathForTab('practice')}
        onClick={(e) => go(e, 'practice')}
        className="mb-6 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/85 hover:bg-white text-[#15345C] text-xs font-semibold shadow-xs border border-white/95 transition"
      >
        <ArrowLeft className="w-4 h-4 text-[#087bee]" />
        <span>Back to Practice</span>
      </a>

      <article className="p-6 sm:p-10 rounded-[32px] glass-card border border-white/95 shadow-sm space-y-6 text-[#15345C]">
        <div>
          <span className="inline-block px-3 py-1 rounded-full bg-[#dceeff] text-[#087bee] text-xs font-bold mb-3">
            About KeyCraft
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#08254B] tracking-tight mb-3">
            Helping Anyone Build Confident, Sight-Free Touch Typing
          </h1>
          <p className="text-sm text-[#476082] leading-relaxed">
            <strong>KeyCraft</strong> is an interactive touch typing web application built to teach
            proper ten-finger keyboard technique through focused, bite-sized practice rather than
            overwhelming walls of text. Whether you are learning the home row for the first time or
            refining accuracy above 70 WPM, every drill reinforces clean finger travel from rest
            position to target key.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl bg-slate-50/90 border border-slate-200/80 space-y-2">
            <div className="flex items-center gap-2 font-bold text-sm">
              <BookOpen className="w-4 h-4 text-[#087bee]" />
              <h2>Learn the Keys 1 Curriculum</h2>
            </div>
            <p className="text-xs text-[#5d718c] leading-relaxed">
              Organized into three stages—<strong>Starting Out</strong>,{' '}
              <strong>Reaching Out</strong>, and <strong>The Home Stretch</strong>—KeyCraft teaches
              every letter, Space, Period, Comma, Semicolon, and Enter across 11 structured lessons
              with 10 levels each (110 levels total).
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50/90 border border-slate-200/80 space-y-2">
            <div className="flex items-center gap-2 font-bold text-sm">
              <Hand className="w-4 h-4 text-[#087bee]" />
              <h2>Visual Hand &amp; Finger Mapping</h2>
            </div>
            <p className="text-xs text-[#5d718c] leading-relaxed">
              Our translucent animated hand overlay and column-aligned falling key tiles map visual
              cues straight to your physical keyboard so learners keep their eyes on the screen
              instead of glancing down at keycaps.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50/90 border border-slate-200/80 space-y-2">
            <div className="flex items-center gap-2 font-bold text-sm">
              <Volume2 className="w-4 h-4 text-[#087bee]" />
              <h2>Accessibility &amp; Audio Craft</h2>
            </div>
            <p className="text-xs text-[#5d718c] leading-relaxed">
              KeyCraft includes 5 synthesized mechanical sound profiles built with Web Audio,
              customizable display font scaling, WCAG High Contrast mode, dyslexia-friendly letter
              spacing, and 3 keyboard themes (Glass, Marble, Classic).
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50/90 border border-slate-200/80 space-y-2">
            <div className="flex items-center gap-2 font-bold text-sm">
              <ShieldCheck className="w-4 h-4 text-[#087bee]" />
              <h2>Free Practice First, Optional Sync</h2>
            </div>
            <p className="text-xs text-[#5d718c] leading-relaxed">
              Registration is never forced. Practice sessions save locally in your browser by
              default, with free optional account sign-in if you want your XP, lesson completions,
              and preferences synced across multiple devices.
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200/80 flex flex-wrap gap-3 text-xs font-bold">
          <a
            href={getPathForTab('lessons')}
            onClick={(e) => go(e, 'lessons')}
            className="text-[#087bee] hover:underline"
          >
            Explore Lessons Curriculum &rarr;
          </a>
          <a
            href={getPathForTab('contact')}
            onClick={(e) => go(e, 'contact')}
            className="text-[#087bee] hover:underline"
          >
            Contact Support &rarr;
          </a>
        </div>
      </article>
    </div>
  );
};
