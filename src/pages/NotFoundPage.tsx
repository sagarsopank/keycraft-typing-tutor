import React from 'react';
import { Compass, Home, BookOpen } from 'lucide-react';
import { NavTab } from '../types';
import { getPathForTab } from '../utils/seo';

interface NotFoundPageProps {
  onNavigate: (tab: NavTab) => void;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({ onNavigate }) => {
  const go = (e: React.MouseEvent<HTMLAnchorElement>, tab: NavTab) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(tab);
  };

  return (
    <div className="w-full max-w-lg mx-auto px-4 py-16 animate-fadeIn select-text">
      <div className="p-8 rounded-[28px] glass-card border border-white/95 shadow-md text-center space-y-4 text-[#15345C]">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center text-[#087bee]">
          <Compass className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-extrabold text-[#08254B]">Page Not Found (404)</h1>
        <p className="text-xs text-[#5d718c] leading-relaxed">
          That URL doesn&apos;t match a KeyCraft lesson or guide page. Jump back into touch typing
          practice or explore all 11 lessons below.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <a
            href={getPathForTab('practice')}
            onClick={(e) => go(e, 'practice')}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#168bff] to-[#087bee] text-white text-xs font-bold shadow-md hover:brightness-105"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Start Typing Practice</span>
          </a>
          <a
            href={getPathForTab('lessons')}
            onClick={(e) => go(e, 'lessons')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-[#15345C] hover:bg-slate-50"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#087bee]" />
            <span>Browse Lessons</span>
          </a>
        </div>
      </div>
    </div>
  );
};
