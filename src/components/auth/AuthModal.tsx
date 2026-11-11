import React, { useState, useEffect } from 'react';
import {
  X,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  KeyRound,
  Cloud
} from 'lucide-react';
import {
  isValidEmail,
  validatePassword,
  signInWithEmail,
  signUpWithEmail,
  requestPasswordReset,
  resendVerificationEmail
} from '../../services/authService';
import { useTheme } from '../../context/ThemeContext';

export type AuthModalMode = 'login' | 'signup' | 'forgot';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: AuthModalMode;
  isConfigured: boolean;
  onClose: () => void;
  onAuthSuccess?: (info: { mode: 'login' | 'signup'; email: string }) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode = 'login',
  isConfigured,
  onClose,
  onAuthSuccess
}) => {
  const { isDarkNeon, isClay } = useTheme();
  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [verificationEmail, setVerificationEmail] = useState<string | null>(null);
  const [resetSentEmail, setResetSentEmail] = useState<string | null>(null);
  const [resendStatus, setResendStatus] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setErrorMsg(null);
      setVerificationEmail(null);
      setResetSentEmail(null);
      setResendStatus(null);
    }
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const switchMode = (next: AuthModalMode) => {
    setMode(next);
    setErrorMsg(null);
    setVerificationEmail(null);
    setResetSentEmail(null);
    setResendStatus(null);
    setPassword('');
    setConfirmPassword('');
  };

  const handleResendVerification = async (targetEmail: string) => {
    setResendStatus(null);
    setIsResending(true);
    const res = await resendVerificationEmail(targetEmail);
    setIsResending(false);
    if (res.error) {
      setResendStatus(res.error);
    } else {
      setResendStatus('Verification email re-sent! Check your inbox.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!isConfigured) {
      setErrorMsg('Cloud authentication is not configured for this environment yet.');
      return;
    }

    const trimmedEmail = email.trim();
    if (!isValidEmail(trimmedEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    if (mode === 'forgot') {
      setIsSubmitting(true);
      const res = await requestPasswordReset(trimmedEmail);
      setIsSubmitting(false);
      if (res.error) {
        setErrorMsg(res.error);
        return;
      }
      setResetSentEmail(trimmedEmail);
      return;
    }

    if (mode === 'login') {
      if (!password) {
        setErrorMsg('Please enter your password.');
        return;
      }
      setIsSubmitting(true);
      const res = await signInWithEmail({ email: trimmedEmail, password });
      setIsSubmitting(false);
      if (res.error) {
        setErrorMsg(res.error);
        return;
      }
      onAuthSuccess?.({ mode: 'login', email: trimmedEmail });
      onClose();
      return;
    }

    // Sign Up validation
    const pwdIssue = validatePassword(password);
    if (pwdIssue) {
      setErrorMsg(pwdIssue);
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please check both fields.');
      return;
    }

    setIsSubmitting(true);
    const res = await signUpWithEmail({
      email: trimmedEmail,
      password,
      displayName: displayName.trim() || undefined
    });
    setIsSubmitting(false);

    if (res.error) {
      setErrorMsg(res.error);
      return;
    }

    if (res.requiresEmailVerification) {
      setVerificationEmail(trimmedEmail);
      return;
    }

    onAuthSuccess?.({ mode: 'signup', email: trimmedEmail });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn select-text ${
        isDarkNeon ? 'bg-[#030817]/80' : isClay ? 'bg-[#E6E6FA]/60' : 'bg-slate-950/60'
      }`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-[28px] kc-card-elevated backdrop-blur-xl border overflow-hidden">
        {/* Top Banner */}
        <div
          className={`px-6 py-5 flex items-start justify-between ${
            isDarkNeon
              ? 'text-white bg-gradient-to-r from-[#07132B] via-[#0d224f] to-[#1a1850] border-b border-[rgba(0,190,255,0.22)]'
              : isClay
              ? 'text-[#1F2937] bg-[#FDBCB4] border-b-[4px] border-white/60'
              : 'text-white bg-gradient-to-r from-[#071f3f] via-[#0c2d57] to-[#103b70]'
          }`}
        >
          <div>
            <div
              className={`inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider mb-1 ${
                isDarkNeon ? 'text-[#00F0FF]' : isClay ? 'text-[#6D28D9]' : 'text-sky-300'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>KeyCraft Cloud Account</span>
            </div>
            <h2 id="auth-modal-title" className="text-xl font-extrabold tracking-tight">
              {verificationEmail
                ? 'Verify Your Email'
                : resetSentEmail
                  ? 'Check Your Inbox'
                  : mode === 'login'
                    ? 'Welcome Back'
                    : mode === 'signup'
                      ? 'Create Free Account'
                      : 'Reset Password'}
            </h2>
            <p className={`text-xs mt-0.5 ${isClay ? 'text-[#374151]' : 'text-sky-100/80'}`}>
              {mode === 'signup'
                ? 'Save lessons, WPM history, and preferences across devices.'
                : mode === 'forgot'
                  ? 'We will email you a secure password recovery link.'
                  : 'Sign in to sync your typing progress online.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication modal"
            className={`p-1.5 rounded-full transition ${
              isClay ? 'text-[#374151] hover:text-[#1F2937] hover:bg-white/50' : 'text-sky-200 hover:text-white hover:bg-white/10'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {/* Verification Pending State */}
          {verificationEmail ? (
            <div className="text-center py-2 space-y-4">
              <div
                className={`w-14 h-14 mx-auto rounded-2xl border flex items-center justify-center ${
                  isDarkNeon
                    ? 'bg-[#00E59B]/15 border-[#00E59B]/40 text-[#00E59B]'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-600'
                }`}
              >
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-bold kc-title">Confirmation Email Sent</h3>
                <p className="text-xs kc-muted leading-relaxed">
                  We sent a verification link to{' '}
                  <span className="font-bold kc-title">{verificationEmail}</span>. Open that
                  link to verify your account and sync your practice progress automatically.
                </p>
              </div>
              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#00B8FF] to-[#087BFF] text-white text-xs font-bold shadow-md hover:brightness-105 transition"
                >
                  Continue Practising as Guest
                </button>
                <button
                  type="button"
                  disabled={isResending}
                  onClick={() => handleResendVerification(verificationEmail)}
                  className="text-xs font-semibold kc-muted hover:underline py-1 disabled:opacity-50"
                >
                  {isResending ? 'Sending link...' : 'Resend confirmation email'}
                </button>
                {resendStatus && (
                  <p className="text-[11px] font-medium kc-accent-text">{resendStatus}</p>
                )}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="text-xs font-semibold kc-accent-text hover:underline py-1"
                >
                  Already verified? Sign in
                </button>
              </div>
            </div>
          ) : resetSentEmail ? (
            <div className="text-center py-2 space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl kc-badge-accent border flex items-center justify-center">
                <KeyRound className="w-8 h-8" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-bold kc-title">Recovery Email Sent</h3>
                <p className="text-xs kc-muted leading-relaxed">
                  If an account exists for{' '}
                  <span className="font-bold kc-title">{resetSentEmail}</span>, a password reset
                  link has been sent. Check your inbox and spam folder.
                </p>
              </div>
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#00B8FF] to-[#087BFF] text-white text-xs font-bold shadow-md hover:brightness-105 transition"
              >
                Back to Sign In
              </button>
            </div>
          ) : (
            <>
              {/* Mode Switcher Tabs */}
              {mode !== 'forgot' && (
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl kc-subpanel border mb-5">
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className={`py-2 rounded-lg text-xs font-bold transition ${
                      mode === 'login'
                        ? isDarkNeon
                          ? 'bg-gradient-to-r from-[#00B8FF] to-[#087BFF] text-white shadow-xs'
                          : 'bg-white text-[#15345C] shadow-xs'
                        : 'kc-muted hover:opacity-90'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className={`py-2 rounded-lg text-xs font-bold transition ${
                      mode === 'signup'
                        ? isDarkNeon
                          ? 'bg-gradient-to-r from-[#00B8FF] to-[#087BFF] text-white shadow-xs'
                          : 'bg-white text-[#15345C] shadow-xs'
                        : 'kc-muted hover:opacity-90'
                    }`}
                  >
                    Create Account
                  </button>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className={`mb-4 p-3 rounded-xl border text-xs flex items-start gap-2 ${
                    isDarkNeon
                      ? 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                      : 'bg-rose-50 border-rose-200 text-rose-700'
                  }`}
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div>{errorMsg}</div>
                    {mode === 'login' &&
                      errorMsg.toLowerCase().includes('verify your email') &&
                      isValidEmail(email) && (
                        <button
                          type="button"
                          disabled={isResending}
                          onClick={() => handleResendVerification(email)}
                          className="font-bold kc-accent-text hover:underline block"
                        >
                          {isResending ? 'Sending...' : 'Resend confirmation email'}
                        </button>
                      )}
                    {resendStatus && <div className="kc-accent-text font-medium">{resendStatus}</div>}
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                {mode === 'signup' && (
                  <div>
                    <label
                      htmlFor="auth-display-name"
                      className="block text-xs font-bold kc-title mb-1"
                    >
                      Display Name <span className="font-normal kc-muted">(optional)</span>
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="auth-display-name"
                        type="text"
                        autoComplete="name"
                        maxLength={60}
                        placeholder="e.g. Alex"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border kc-input text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#00B8FF]"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className="block text-xs font-bold kc-title mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border kc-input text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#00B8FF]"
                    />
                  </div>
                </div>

                {mode !== 'forgot' && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor="auth-password"
                        className="block text-xs font-bold kc-title"
                      >
                        Password
                      </label>
                      {mode === 'login' && (
                        <button
                          type="button"
                          onClick={() => switchMode('forgot')}
                          className="text-[11px] font-semibold kc-accent-text hover:underline"
                        >
                          Forgot Password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                        placeholder={mode === 'signup' ? 'At least 8 chars (letter + number)' : 'Enter password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full pl-9 pr-10 py-2.5 rounded-xl border kc-input text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#00B8FF]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#00F0FF]"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}

                {mode === 'signup' && (
                  <div>
                    <label
                      htmlFor="auth-confirm-password"
                      className="block text-xs font-bold kc-title mb-1"
                    >
                      Confirm Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="auth-confirm-password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        placeholder="Re-enter your password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full pl-9 pr-10 py-2.5 rounded-xl border kc-input text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#00B8FF]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((v) => !v)}
                        aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#00F0FF]"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`w-full py-2.5 mt-1 rounded-xl text-xs font-bold disabled:opacity-60 transition flex items-center justify-center gap-2 ${
                    isClay
                      ? 'clay-pill-press bg-[#FDBCB4] text-[#1F2937] border-[3px] border-white/80 shadow-[inset_-3px_-3px_6px_rgba(0,0,0,0.08),5px_5px_12px_rgba(0,0,0,0.12)]'
                      : 'bg-gradient-to-r from-[#00B8FF] to-[#087BFF] text-white shadow-[0_6px_18px_rgba(0,184,255,0.38)] hover:brightness-110'
                  }`}
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {isSubmitting
                      ? 'Please wait...'
                      : mode === 'login'
                        ? 'Sign In'
                        : mode === 'signup'
                          ? 'Create Account & Sync Progress'
                          : 'Send Reset Link'}
                  </span>
                </button>

                {mode === 'forgot' && (
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="w-full py-2 rounded-xl text-xs font-semibold kc-muted hover:opacity-90 transition"
                  >
                    Back to Sign In
                  </button>
                )}
              </form>

              <p className="mt-4 pt-3 border-t kc-divider text-[11px] text-center kc-muted">
                Practice works freely without signing in. Creating an account keeps your sessions and
                settings backed up online.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
