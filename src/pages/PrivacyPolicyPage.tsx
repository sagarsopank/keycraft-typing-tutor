import React from 'react';
import { ArrowLeft, Shield } from 'lucide-react';
import { NavTab } from '../types';
import { getPathForTab } from '../utils/seo';

interface PrivacyPolicyPageProps {
  onNavigate: (tab: NavTab) => void;
}

export const PrivacyPolicyPage: React.FC<PrivacyPolicyPageProps> = ({ onNavigate }) => {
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
          <Shield className="w-4 h-4" />
          <span>Privacy &amp; Data Protection</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#08254B] tracking-tight">
          Privacy Policy
        </h1>
        <p className="text-xs text-[#64748b]">Effective Date: November 10, 2026</p>

        <section className="space-y-2 text-xs sm:text-sm text-[#476082] leading-relaxed">
          <h2 className="text-base font-extrabold text-[#15345C]">1. Overview</h2>
          <p>
            KeyCraft (&ldquo;we&rdquo;, &ldquo;our&rdquo;, &ldquo;us&rdquo;) respects your privacy.
            You can use KeyCraft as a guest without creating an account or providing personal
            information. This Privacy Policy describes what data is processed in your browser and,
            if you choose to register, in our backend database.
          </p>
        </section>

        <section className="space-y-2 text-xs sm:text-sm text-[#476082] leading-relaxed">
          <h2 className="text-base font-extrabold text-[#15345C]">
            2. Typing Content Is Never Logged
          </h2>
          <p>
            KeyCraft does <strong>not</strong> record or transmit raw typed passages or keystroke
            sequences to analytics or cloud storage. Only summary performance metrics (such as Net
            WPM, Raw WPM, accuracy percentage, error count, lesson/level identifier, XP earned, and
            drill duration) are stored.
          </p>
        </section>

        <section className="space-y-2 text-xs sm:text-sm text-[#476082] leading-relaxed">
          <h2 className="text-base font-extrabold text-[#15345C]">
            3. Browser Storage &amp; Optional Cloud Accounts
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Guest Practice:</strong> Preferences (
              <code className="px-1 py-0.5 rounded bg-slate-100 text-[#15345C] text-[11px]">
                typing_tutor_settings_v1
              </code>
              ) and practice history (
              <code className="px-1 py-0.5 rounded bg-slate-100 text-[#15345C] text-[11px]">
                typing_tutor_sessions_v2
              </code>
              ) remain strictly in your browser&apos;s local storage.
            </li>
            <li>
              <strong>Registered Accounts:</strong> If you sign up using an email address and
              password, authentication is managed via Supabase Auth, and your practice history and
              preferences are synchronized securely with PostgreSQL Row Level Security (RLS) so only
              your account can access your records.
            </li>
          </ul>
        </section>

        <section className="space-y-2 text-xs sm:text-sm text-[#476082] leading-relaxed">
          <h2 className="text-base font-extrabold text-[#15345C]">
            4. Analytics &amp; Opt-Out Controls
          </h2>
          <p>
            KeyCraft collects minimal, non-fingerprinting usage telemetry (random session ID,
            visited tab/route, and active browsing duration) to understand overall site engagement.
            Where Google Analytics 4 is enabled, aggregated typing milestones (such as lesson
            starts, lesson completions, and WPM/accuracy summaries) are also sent. You can disable
            analytics at any time via your browser&apos;s <strong>Do Not Track</strong> setting or on
            the{' '}
            <a
              href={getPathForTab('settings')}
              onClick={(e) => go(e, 'settings')}
              className="font-bold text-[#087bee] hover:underline"
            >
              KeyCraft Settings page
            </a>
            .
          </p>
        </section>

        <section className="space-y-2 text-xs sm:text-sm text-[#476082] leading-relaxed">
          <h2 className="text-base font-extrabold text-[#15345C]">
            5. Third-Party Advertising &amp; Cookies Notice
          </h2>
          <p>
            Third-party vendors, including Google, may use cookies to serve ads based on a
            user&apos;s prior visits to this website or other websites when advertising is enabled.
            Google&apos;s use of advertising cookies enables it and its partners to serve ads to
            users based on visits to this site and/or other sites on the Internet. Users may opt out
            of personalized advertising by visiting{' '}
            <a
              href="https://www.google.com/settings/ads"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-[#087bee] hover:underline"
            >
              Google Ads Settings
            </a>
            .
          </p>
        </section>

        <section className="space-y-2 text-xs sm:text-sm text-[#476082] leading-relaxed">
          <h2 className="text-base font-extrabold text-[#15345C]">6. Contact</h2>
          <p>
            For privacy or data requests, please reach us via our{' '}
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
