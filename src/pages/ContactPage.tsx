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
    <div className="w-full max-w-[1000px] mx-auto px-4 sm:px-6 py-6 pb-20 animate-fadeIn select-text">
      <a
        href={getPathForTab('practice')}
        onClick={(e) => go(e, 'practice')}
        className="mb-6 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/85 hover:bg-white text-[#15345C] text-xs font-semibold shadow-xs border border-white/95 transition"
      >
        <ArrowLeft className="w-4 h-4 text-[#087bee]" />
        <span>Back to Practice</span>
      </a>

      <div className="p-6 sm:p-10 rounded-[32px] glass-card border border-white/95 shadow-sm text-[#15345C]">
        <div className="flex items-center gap-2 text-xs font-bold text-[#087bee] mb-2">
          <Mail className="w-4 h-4" />
          <span>Support &amp; Feedback</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#08254B] tracking-tight mb-2">
          Contact KeyCraft
        </h1>
        <p className="text-xs sm:text-sm text-[#476082] leading-relaxed mb-6">
          Have a lesson suggestion, accessibility request, bug report, or privacy question? Reach
          out using the form below.
        </p>

        {PUBLIC_CONTACT_EMAIL && (
          <div className="mb-6 p-4 rounded-2xl bg-sky-50 border border-sky-200 text-xs text-[#15345C]">
            Direct Support Email:{' '}
            <a
              href={`mailto:${PUBLIC_CONTACT_EMAIL}`}
              className="font-bold text-[#087bee] hover:underline"
            >
              {PUBLIC_CONTACT_EMAIL}
            </a>
          </div>
        )}

        {submitted ? (
          <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span>
                {PUBLIC_CONTACT_EMAIL ? 'Email Draft Opened' : 'Formatted Inquiry Ready'}
              </span>
            </div>
            <p className="text-xs text-emerald-800 leading-relaxed">
              {PUBLIC_CONTACT_EMAIL
                ? 'Your email client has been opened with your formatted message to our support inbox.'
                : 'No public support inbox is configured yet, so messages are not sent automatically from this page. You can copy your formatted inquiry below.'}
            </p>
            {!PUBLIC_CONTACT_EMAIL && (
              <div className="space-y-2">
                <pre className="p-3 rounded-xl bg-white/90 border border-emerald-200 text-[11px] text-slate-700 whitespace-pre-wrap font-mono">
                  {formattedMessage}
                </pre>
                <button
                  type="button"
                  onClick={handleCopyInquiry}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-emerald-300 text-emerald-800 text-xs font-bold hover:bg-emerald-100 transition"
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
                className="mt-1 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:brightness-105"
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
                className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="contact-name" className="block text-xs font-bold mb-1">
                  Your Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#087bee]"
                />
              </div>

              <div>
                <label htmlFor="contact-email" className="block text-xs font-bold mb-1">
                  Your Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#087bee]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="contact-topic" className="block text-xs font-bold mb-1">
                Topic
              </label>
              <select
                id="contact-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#087bee]"
              >
                <option value="Feedback">General Feedback</option>
                <option value="Bug Report">Bug Report</option>
                <option value="Account Support">Account &amp; Cloud Sync Help</option>
                <option value="Privacy Request">Privacy / Data Inquiry</option>
              </select>
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-xs font-bold mb-1">
                Message
              </label>
              <textarea
                id="contact-message"
                rows={4}
                maxLength={1500}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us how we can help..."
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#087bee]"
              />
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#168bff] to-[#087bee] text-white text-xs font-bold shadow-md hover:brightness-105 transition"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send Message</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
