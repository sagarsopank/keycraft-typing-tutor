import React from 'react';
import { Keyboard } from 'lucide-react';
import { NavTab } from '../types';
import { getPathForTab } from '../utils/seo';

interface FooterProps {
  activeTab: NavTab;
  onNavigate: (tab: NavTab) => void;
}

export const Footer: React.FC<FooterProps> = ({ activeTab, onNavigate }) => {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, tab: NavTab) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navLinkClass = (tab: NavTab) =>
    `text-xs font-semibold transition ${
      activeTab === tab ? 'text-[#087bee]' : 'text-[#526580] hover:text-[#15345C]'
    }`;

  return (
    <footer className="w-full max-w-[1240px] mx-auto px-4 sm:px-6 pb-8 pt-4 relative z-10 select-text">
      <div className="rounded-[24px] glass-card border border-white/95 px-6 py-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#168bff] to-[#087bee] flex items-center justify-center text-white shrink-0">
            <Keyboard className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-extrabold text-[#15345C]">
              KeyCraft — Interactive Touch Typing Tutor
            </div>
            <div className="text-[11px] text-[#71839d]">
              Free 11-lesson, 110-level browser typing trainer. No signup required to practice.
            </div>
          </div>
        </div>

        <nav aria-label="Footer Navigation" className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <a href={getPathForTab('practice')} onClick={(e) => handleLinkClick(e, 'practice')} className={navLinkClass('practice')}>
            Practice
          </a>
          <a href={getPathForTab('lessons')} onClick={(e) => handleLinkClick(e, 'lessons')} className={navLinkClass('lessons')}>
            Lessons
          </a>
          <a href={getPathForTab('stats')} onClick={(e) => handleLinkClick(e, 'stats')} className={navLinkClass('stats')}>
            Stats
          </a>
          <a href={getPathForTab('settings')} onClick={(e) => handleLinkClick(e, 'settings')} className={navLinkClass('settings')}>
            Settings
          </a>
          <a href={getPathForTab('about')} onClick={(e) => handleLinkClick(e, 'about')} className={navLinkClass('about')}>
            About Us
          </a>
          <a href={getPathForTab('contact')} onClick={(e) => handleLinkClick(e, 'contact')} className={navLinkClass('contact')}>
            Contact
          </a>
          <a href={getPathForTab('privacy')} onClick={(e) => handleLinkClick(e, 'privacy')} className={navLinkClass('privacy')}>
            Privacy Policy
          </a>
          <a href={getPathForTab('terms')} onClick={(e) => handleLinkClick(e, 'terms')} className={navLinkClass('terms')}>
            Terms
          </a>
        </nav>
      </div>
    </footer>
  );
};
