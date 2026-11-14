import React, { useState } from 'react';
import { ArrowLeft, Mail, CheckCircle2, AlertCircle, Send, Copy, Check } from 'lucide-react';
import { NavTab } from '../types';
import { getPathForTab } from '../utils/seo';
import { isValidEmail } from '../services/authService';

interface ContactPageProps {
  onNavigate: (tab: NavTab) => void;
}

function readContactEmail(): string {
  try {
    const val = import.meta.env.VITE_CONTACT_EMAIL;
    if (typeof val === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim())) {
      return val.trim();
    }
  } catch {
    // Ignore
  }
  return '';
}

const PUBLIC_CONTACT_EMAIL = readContactEmail();

export const ContactPage: React.FC<ContactPageProps> = ({ onNavigate }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Feedback');
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);

  const formattedMessage = `Subject: [KeyCraft ${topic}] Message from ${name.trim()}\nFrom: ${name.trim()} (${email.trim()})\n\n${message.trim()}`;

  const handleCopyInquiry = async () => {
    try {
      await navigator.clipboard.writeText(formattedMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const go = (e: React.MouseEvent<HTMLAnchorElement>, tab: NavTab) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(tab);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim()) {
      setErrorMsg('Please enter your name.');
      return;
    }
    if (!isValidEmail(email)) {
      setErrorMsg('Please enter a valid email address so we can reply.');
      return;
    }
    if (message.trim().length < 10) {
      setErrorMsg('Please include a short message (at least 10 characters).');
      return;
    }

    if (PUBLIC_CONTACT_EMAIL) {
      const subject = encodeURIComponent(`[KeyCraft ${topic}] Message from ${name.trim()}`);
      const body = encodeURIComponent(
        `From: ${name.trim()} (${email.trim()})\nTopic: ${topic}\n\n${message.trim()}`
      );
      window.location.href = `mailto:${PUBLIC_CONTACT_EMAIL}?subject=${subject}&body=${body}`;
    }
    setSubmitted(true);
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

      <div className="p-6 sm:p-10 rounded-[22px] bg-card border border-border shadow-none">
        <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground mb-2">
          <Mail className="w-4 h-4" />
          <span>Support &amp; Feedback</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold kc-title tracking-tight mb-2">
          Contact KeyCraft
        </h1>
        <p className="text-xs sm:text-sm kc-muted leading-relaxed mb-6">
          Have a lesson suggestion, accessibility request, bug report, or privacy question? Reach
          out using the form below.
        </p>

        {PUBLIC_CONTACT_EMAIL && (
          <div className="mb-6 p-4 rounded-[16px] bg-background border border-border text-xs kc-text">
            Direct Support Email:{' '}
            <a
              href={`mailto:${PUBLIC_CONTACT_EMAIL}`}
              className="font-bold underline hover:no-underline"
            >
              {PUBLIC_CONTACT_EMAIL}
            </a>
          </div>
        )}

        {submitted ? (
          <div className="p-6 rounded-[16px] bg-[var(--kc-surface-sage)] border border-[var(--kc-border-firm)] space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm text-[var(--kc-color-1)]">
              <CheckCircle2 className="w-5 h-5 text-[var(--kc-success)]" />
              <span>
                {PUBLIC_CONTACT_EMAIL ? 'Email Draft Opened' : 'Formatted Inquiry Ready'}
              </span>
            </div>
            <p className="text-xs text-[var(--kc-color-2)] leading-relaxed">
              {PUBLIC_CONTACT_EMAIL
                ? 'Your email client has been opened with your formatted message to our support inbox.'
                : 'No public support inbox is configured yet, so messages are not sent automatically from this page. You can copy your formatted inquiry below.'}
            </p>
            {!PUBLIC_CONTACT_EMAIL && (
              <div className="space-y-2">
                <pre className="p-3 rounded-[10px] bg-background border border-border text-[11px] kc-text whitespace-pre-wrap font-mono">
                  {formattedMessage}
                </pre>
                <button
                  type="button"
                  onClick={handleCopyInquiry}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-border bg-card text-foreground hover:bg-accent text-xs font-semibold transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Formatted Inquiry</span>
                    </>
                  )}
                </button>
              </div>
            )}
            <div>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setCopied(false);
                  setMessage('');
                }}
                className="mt-1 px-4 py-2 rounded-[10px] bg-[var(--kc-color-1)] text-white text-xs font-semibold hover:opacity-90 transition-opacity"
              >
                Send Another Message
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 max-w-xl" noValidate>
            {errorMsg && (
              <div
                role="alert"
                className="p-3 rounded-[10px] bg-[var(--kc-danger-soft)] border border-[var(--kc-danger)] text-[var(--kc-danger)] text-xs flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="contact-name" className="block text-xs font-bold kc-title mb-1">
                  Your Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex"
                  className="w-full px-3 py-2.5 rounded-[10px] border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-foreground/20"
                />
              </div>

              <div>
                <label htmlFor="contact-email" className="block text-xs font-bold kc-title mb-1">
                  Your Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3 py-2.5 rounded-[10px] border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-foreground/20"
                />
              </div>
            </div>

            <div>
              <label htmlFor="contact-topic" className="block text-xs font-bold kc-title mb-1">
                Topic
              </label>
              <select
                id="contact-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-3 py-2.5 rounded-[10px] border border-border bg-background text-foreground text-xs font-medium focus:outline-none focus:ring-2 focus:ring-foreground/20"
              >
                <option value="Feedback">General Feedback</option>
                <option value="Bug Report">Bug Report</option>
                <option value="Account Support">Account &amp; Cloud Sync Help</option>
                <option value="Privacy Request">Privacy / Data Inquiry</option>
              </select>
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-xs font-bold kc-title mb-1">
                Message
              </label>
              <textarea
                id="contact-message"
                rows={4}
                maxLength={1500}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us how we can help..."
                className="w-full px-3 py-2.5 rounded-[10px] border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-foreground/20"
              />
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[10px] bg-[var(--kc-color-1)] text-white text-xs font-bold hover:opacity-90 transition-opacity"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{PUBLIC_CONTACT_EMAIL ? 'Send Message' : 'Format Support Message'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
