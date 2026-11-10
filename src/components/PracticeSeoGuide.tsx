import React from 'react';
import { BookOpen, Target, Keyboard, ArrowRight, Sparkles } from 'lucide-react';
import { NavTab } from '../types';
import { getPathForTab } from '../utils/seo';

interface PracticeSeoGuideProps {
  onNavigate: (tab: NavTab) => void;
}

export const PracticeSeoGuide: React.FC<PracticeSeoGuideProps> = ({ onNavigate }) => {
  const go = (e: React.MouseEvent<HTMLAnchorElement>, tab: NavTab) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section
      aria-labelledby="practice-hero-heading"
      className="w-full max-w-[1000px] mt-10 space-y-6 select-text"
    >
      <div className="p-6 sm:p-8 rounded-[28px] glass-card border border-white/95 shadow-sm">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#dceeff] text-[#087bee] text-[11px] font-bold mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          <span>100% Free Browser Touch Typing Tutor</span>
        </div>

        <h1
          id="practice-hero-heading"
          className="text-2xl sm:text-3xl font-extrabold text-[#08254B] tracking-tight mb-3"
        >
          Free Interactive Touch Typing Tutor &amp; Speed Practice
        </h1>

        <p className="text-sm text-[#476082] leading-relaxed mb-6">
          Build reliable muscle memory without looking down at your keyboard. KeyCraft guides your
          hands key-by-key through <strong>11 structured lessons and 110 progressive levels</strong>
          —starting from Home Row anchors (J, F, and Space) up to full-keyboard fluency—using
          real-time Net WPM scoring, translucent finger-placement guides, and targeted weak-key
          drills.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/80">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#15345C] mb-1.5">
              <BookOpen className="w-4 h-4 text-[#087bee]" />
              <h2 className="text-xs font-extrabold">Guided 110-Level Curriculum</h2>
            </div>
            <p className="text-xs text-[#5d718c] leading-relaxed">
              Every lesson combines horizontal key strips and 4-lane column-drop drills sized to at
              least 90 seconds of focused rhythm training.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/80">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#15345C] mb-1.5">
              <Keyboard className="w-4 h-4 text-[#087bee]" />
              <h2 className="text-xs font-extrabold">Live Anatomical Hand Guides</h2>
            </div>
            <p className="text-xs text-[#5d718c] leading-relaxed">
              Visual finger highlighting shows which finger presses every letter, complete with 5
              skin tones, keyboard themes, and WCAG high contrast.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/80">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#15345C] mb-1.5">
              <Target className="w-4 h-4 text-[#087bee]" />
              <h2 className="text-xs font-extrabold">Net WPM &amp; Weak-Key Drills</h2>
            </div>
            <p className="text-xs text-[#5d718c] leading-relaxed">
              KeyCraft tracks Net WPM, Raw WPM, accuracy percentage, and recurring error keys so
              you can generate custom weak-key practice instantly.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
          <a
            href={getPathForTab('lessons')}
            onClick={(e) => go(e, 'lessons')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#168bff] to-[#087bee] text-white text-xs font-bold shadow-sm hover:brightness-105 transition"
          >
            <span>Browse All 11 Lessons</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
          <a
            href={getPathForTab('stats')}
            onClick={(e) => go(e, 'stats')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 text-[#15345C] text-xs font-bold hover:bg-slate-50 transition"
          >
            <span>View Performance Stats</span>
          </a>
          <a
            href={getPathForTab('about')}
            onClick={(e) => go(e, 'about')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 text-[#15345C] text-xs font-bold hover:bg-slate-50 transition"
          >
            <span>How KeyCraft Works</span>
          </a>
        </div>
      </div>

      {/* Concise Touch Typing FAQ */}
      <div className="p-6 sm:p-7 rounded-[28px] glass-card border border-white/95 shadow-xs">
        <h2 className="text-base font-extrabold text-[#08254B] mb-4">
          Frequently Asked Questions
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[#476082] leading-relaxed">
          <div>
            <h3 className="font-bold text-[#15345C] mb-1">
              Do I need an account to practice typing on KeyCraft?
            </h3>
            <p>
              No. You can start typing right away as a guest with full access to all 11 lessons and
              110 levels. Creating an account is optional for syncing history and settings across
              devices.
            </p>
          </div>
          <div>
            <h3 className="font-bold text-[#15345C] mb-1">
              How are Net WPM and accuracy calculated?
            </h3>
            <p>
              One standard typing word equals 5 characters. Net WPM measures verified accurate
              characters per minute, while Raw WPM tracks total keystroke speed including mistakes.
            </p>
          </div>
          <div>
            <h3 className="font-bold text-[#15345C] mb-1">
              What are Strict, Normal, and Speed Rush modes?
            </h3>
            <p>
              <strong>Normal</strong> follows your Stop-on-Error setting, <strong>Strict</strong>{' '}
              requires correcting every typo before advancing, and <strong>Speed Rush</strong>{' '}
              keeps your cursor moving forward continuously for flow speed.
            </p>
          </div>
          <div>
            <h3 className="font-bold text-[#15345C] mb-1">
              Does KeyCraft record what text I type?
            </h3>
            <p>
              No. KeyCraft stores only numerical summary statistics (WPM, accuracy percentage,
              error counts, and drill duration)—never raw typed text.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
