import React from 'react';
import { ArrowLeft, FileText } from 'lucide-react';
import { NavTab } from '../types';
import { getPathForTab } from '../utils/seo';

interface TermsPageProps {
  onNavigate: (tab: NavTab) => void;
}

export const TermsPage: React.FC<TermsPageProps> = ({ onNavigate }) => {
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

      <article className="p-6 sm:p-10 rounded-[32px] glass-card border border-white/95 shadow-sm space-y-5 text-[#15345C]">
        <div className="flex items-center gap-2 text-xs font-bold text-[#087bee]">
          <FileText className="w-4 h-4" />
          <span>Service Agreement</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#08254B] tracking-tight">
          Terms and Conditions
        </h1>
        <p className="text-xs text-[#64748b]">Last Updated: November 10, 2026</p>

        <section className="space-y-2 text-xs sm:text-sm text-[#476082] leading-relaxed">
          <h2 className="text-base font-extrabold text-[#15345C]">1. Acceptance of Terms</h2>
          <p>
            By accessing or using KeyCraft, you agree to be bound by these Terms and Conditions and
            our{' '}
            <a
              href={getPathForTab('privacy')}
              onClick={(e) => go(e, 'privacy')}
              className="font-bold text-[#087bee] hover:underline"
            >
              Privacy Policy
            </a>
            . If you do not agree, please discontinue use of the site.
          </p>
        </section>

        <section className="space-y-2 text-xs sm:text-sm text-[#476082] leading-relaxed">
          <h2 className="text-base font-extrabold text-[#15345C]">2. Permitted Educational Use</h2>
          <p>
            KeyCraft provides interactive touch typing lessons, practice drills, and personal speed
            analytics free of charge for individual learning and educational use. You agree not to
            attempt unauthorized access to administrative endpoints, disrupt infrastructure, or scrape
            service APIs automatically.
          </p>
        </section>

        <section className="space-y-2 text-xs sm:text-sm text-[#476082] leading-relaxed">
          <h2 className="text-base font-extrabold text-[#15345C]">3. Accounts &amp; Security</h2>
          <p>
            Creating an account is optional. When registering, you are responsible for maintaining
            the confidentiality of your password and providing a valid email address you control.
          </p>
        </section>

        <section className="space-y-2 text-xs sm:text-sm text-[#476082] leading-relaxed">
          <h2 className="text-base font-extrabold text-[#15345C]">4. Disclaimer of Warranties</h2>
          <p>
            KeyCraft is provided &ldquo;as is&rdquo; without warranties of any kind. While we work
            to keep cloud synchronization and lessons reliable, browser local storage backups or
            service availability are not guaranteed without interruption.
          </p>
        </section>

        <section className="space-y-2 text-xs sm:text-sm text-[#476082] leading-relaxed">
          <h2 className="text-base font-extrabold text-[#15345C]">5. Contact</h2>
          <p>
            Questions regarding these terms may be sent via our{' '}
            <a
              href={getPathForTab('contact')}
              onClick={(e) => go(e, 'contact')}
              className="font-bold text-[#087bee] hover:underline"
            >
              Contact page
            </a>
            .
          </p>
        </section>
      </article>
    </div>
  );
};
