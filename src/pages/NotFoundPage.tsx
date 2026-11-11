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
      <div className="p-8 rounded-[28px] glass-card border text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl kc-badge-accent border flex items-center justify-center">
          <Compass className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-extrabold kc-title">Page Not Found (404)</h1>
        <p className="text-xs kc-muted leading-relaxed">
          That URL doesn&apos;t match a KeyCraft lesson or guide page. Jump back into touch typing
          practice or explore all 11 lessons below.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <a
            href={getPathForTab('practice')}
            onClick={(e) => go(e, 'practice')}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#00B8FF] to-[#087BFF] text-white text-xs font-bold shadow-md hover:brightness-105"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Start Typing Practice</span>
          </a>
          <a
            href={getPathForTab('lessons')}
            onClick={(e) => go(e, 'lessons')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl kc-btn-secondary border text-xs font-bold"
          >
            <BookOpen className="w-3.5 h-3.5 kc-accent-text" />
            <span>Browse Lessons</span>
          </a>
        </div>
      </div>
    </div>
  );
};
