import React, { useState } from 'react';
import {
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowLeft
} from 'lucide-react';
import { updateUserPassword, validatePassword } from '../services/authService';

interface ResetPasswordPageProps {
  isAuthenticated: boolean;
  onSuccessComplete: () => void;
  onBackToPractice: () => void;
  onOpenAuthModal: () => void;
}

export const ResetPasswordPage: React.FC<ResetPasswordPageProps> = ({
  isAuthenticated,
  onSuccessComplete,
  onBackToPractice,
  onOpenAuthModal
}) => {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isComplete, setIsComplete] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const issue = validatePassword(newPassword);
    if (issue) {
      setErrorMsg(issue);
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    const res = await updateUserPassword(newPassword);
    setIsSubmitting(false);

    if (res.error) {
      setErrorMsg(res.error);
      return;
    }
    setIsComplete(true);
  };

  return (
    <div className="w-full max-w-lg mx-auto px-4 py-10 animate-fadeIn select-text">
      <button
        type="button"
        onClick={onBackToPractice}
        className="mb-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#15345C] hover:text-[#087bee] transition"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Practice</span>
      </button>

      <div className="rounded-[28px] glass-card border border-white/95 shadow-lg p-6 sm:p-8 text-[#15345C]">
        <div className="w-12 h-12 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center text-[#087bee] mb-4">
          <KeyRound className="w-6 h-6" />
        </div>

        <h1 className="text-xl font-extrabold tracking-tight mb-1">Set a New Password</h1>
        <p className="text-xs text-[#64748b] mb-6">
          Choose a strong password for your KeyCraft account (at least 8 characters with letters and
          numbers).
        </p>

        {isComplete ? (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span>Password Updated Successfully</span>
            </div>
            <p className="text-xs text-emerald-700">
              Your password has been changed and your session is active.
            </p>
            <button
              type="button"
              onClick={onSuccessComplete}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#168bff] to-[#087bee] text-white text-xs font-bold shadow-md hover:brightness-105 transition"
            >
              Continue to Practice
            </button>
          </div>
        ) : !isAuthenticated ? (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 space-y-3">
            <p className="text-xs leading-relaxed">
              Your recovery session is missing or has expired. Request a new password reset link via
              Sign In &rarr; Forgot Password.
            </p>
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="px-4 py-2 rounded-xl bg-[#087bee] text-white text-xs font-bold hover:brightness-110 transition"
            >
              Open Sign In Dialog
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMsg && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <label htmlFor="reset-new-pwd" className="block text-xs font-bold mb-1">
                New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="reset-new-pwd"
                  type={showNew ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 chars (letter + number)"
                  className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#087bee]"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                >
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="reset-confirm-pwd" className="block text-xs font-bold mb-1">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="reset-confirm-pwd"
                  type={showConfirm ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                  className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#087bee]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#168bff] to-[#087bee] text-white text-xs font-bold shadow-md hover:brightness-105 disabled:opacity-60 transition flex items-center justify-center gap-2"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isSubmitting ? 'Updating Password...' : 'Update Password'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
