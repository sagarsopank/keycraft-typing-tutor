import React, { useEffect, useState } from 'react';
import {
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/src/components/ui/dialog';
import { Button } from '@/src/components/ui/button';
import { returnFocusToActiveTyping } from '../../hooks/useActivityFocus';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { Badge } from '@/src/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import { Separator } from '@/src/components/ui/separator';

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

  const titleText = verificationEmail
    ? 'Verify Your Email'
    : resetSentEmail
      ? 'Check Your Inbox'
      : mode === 'login'
        ? 'Welcome Back'
        : mode === 'signup'
          ? 'Create Free Account'
          : 'Reset Password';

  const descriptionText = verificationEmail
    ? `Confirmation sent to ${verificationEmail}`
    : resetSentEmail
      ? `Password reset instructions sent to ${resetSentEmail}`
      : mode === 'signup'
        ? 'Save lessons, WPM history, and preferences across devices.'
        : mode === 'forgot'
          ? 'We will email you a secure password recovery link.'
          : 'Sign in to sync your typing progress online.';

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        className="kc-auth-dialog sm:max-w-md rounded-3xl border border-border p-0 gap-0 overflow-hidden select-text"
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          returnFocusToActiveTyping();
        }}
      >
        <DialogHeader className="px-6 pt-5 pb-4 bg-muted/50 border-b border-border gap-1.5 text-left">
          <Badge variant="secondary" className="w-fit gap-1.5">
            <Cloud className="size-3 kc-accent-text" />
            <span>KeyCraft Cloud Account</span>
          </Badge>
          <DialogTitle className="text-xl font-extrabold tracking-tight text-foreground">
            {titleText}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {descriptionText}
          </DialogDescription>
        </DialogHeader>

        <div className="p-6 flex flex-col gap-4">
          {verificationEmail ? (
            <div className="text-center py-1 flex flex-col items-center gap-4">
              <div className="size-14 rounded-2xl border border-border bg-accent/60 text-accent-foreground flex items-center justify-center">
                <CheckCircle2 className="size-7 kc-text-success" />
              </div>
              <div className="flex flex-col gap-1.5">
                <h3 className="text-base font-bold text-foreground">Confirmation Email Sent</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  We sent a verification link to{' '}
                  <span className="font-bold text-foreground">{verificationEmail}</span>. Open that
                  link to verify your account and sync your practice progress automatically.
                </p>
              </div>
              <div className="w-full flex flex-col gap-2">
                <Button type="button" onClick={onClose} className="w-full rounded-xl font-bold">
                  Continue Practising as Guest
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isResending}
                  onClick={() => handleResendVerification(verificationEmail)}
                >
                  {isResending ? 'Sending link...' : 'Resend confirmation email'}
                </Button>
                {resendStatus && (
                  <p className="text-[11px] font-medium kc-accent-text">{resendStatus}</p>
                )}
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  onClick={() => switchMode('login')}
                >
                  Already verified? Sign in
                </Button>
              </div>
            </div>
          ) : resetSentEmail ? (
            <div className="text-center py-1 flex flex-col items-center gap-4">
              <div className="size-14 rounded-2xl border border-border bg-accent/60 text-accent-foreground flex items-center justify-center">
                <KeyRound className="size-7 kc-accent-text" />
              </div>
              <div className="flex flex-col gap-1.5">
                <h3 className="text-base font-bold text-foreground">Recovery Email Sent</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  If an account exists for{' '}
                  <span className="font-bold text-foreground">{resetSentEmail}</span>, a password
                  reset link has been sent. Check your inbox and spam folder.
                </p>
              </div>
              <Button
                type="button"
                onClick={() => switchMode('login')}
                className="w-full rounded-xl font-bold"
              >
                Back to Sign In
              </Button>
            </div>
          ) : (
            <>
              {mode !== 'forgot' && (
                <Tabs
                  value={mode}
                  onValueChange={(value) => switchMode(value as AuthModalMode)}
                  className="w-full"
                >
                  <TabsList className="grid w-full grid-cols-2 h-9">
                    <TabsTrigger value="login" className="text-xs font-bold">
                      Sign In
                    </TabsTrigger>
                    <TabsTrigger value="signup" className="text-xs font-bold">
                      Create Account
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="p-3 rounded-xl border border-destructive/40 bg-destructive/10 text-xs text-destructive flex items-start gap-2"
                >
                  <AlertCircle className="size-4 shrink-0 mt-0.5" />
                  <div className="flex flex-col gap-1">
                    <div>{errorMsg}</div>
                    {mode === 'login' &&
                      errorMsg.toLowerCase().includes('verify your email') &&
                      isValidEmail(email) && (
                        <button
                          type="button"
                          disabled={isResending}
                          onClick={() => handleResendVerification(email)}
                          className="font-bold kc-accent-text hover:underline text-left"
                        >
                          {isResending ? 'Sending...' : 'Resend confirmation email'}
                        </button>
                      )}
                    {resendStatus && (
                      <div className="kc-accent-text font-medium">{resendStatus}</div>
                    )}
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="flex flex-col gap-3.5" noValidate>
                {mode === 'signup' && (
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="auth-display-name" className="text-xs font-bold text-foreground">
                      Display Name{' '}
                      <span className="font-normal text-muted-foreground">(optional)</span>
                    </Label>
                    <div className="relative">
                      <User className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <Input
                        id="auth-display-name"
                        type="text"
                        autoComplete="name"
                        maxLength={60}
                        placeholder="e.g. Alex"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="pl-9 h-9 text-xs"
                      />
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="auth-email" className="text-xs font-bold text-foreground">
                    Email Address
                  </Label>
                  <div className="relative">
                    <Mail className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      id="auth-email"
                      type="email"
                      required
                      aria-invalid={Boolean(errorMsg && !isValidEmail(email.trim()))}
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-9 h-9 text-xs"
                    />
                  </div>
                </div>

                {mode !== 'forgot' && (
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="auth-password" className="text-xs font-bold text-foreground">
                        Password
                      </Label>
                      {mode === 'login' && (
                        <Button
                          type="button"
                          variant="link"
                          size="xs"
                          onClick={() => switchMode('forgot')}
                          className="h-auto p-0 text-[11px] font-semibold"
                        >
                          Forgot Password?
                        </Button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <Input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                        placeholder={
                          mode === 'signup' ? 'At least 8 chars (letter + number)' : 'Enter password'
                        }
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="pl-9 pr-10 h-9 text-xs"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                      >
                        {showPassword ? <EyeOff /> : <Eye />}
                      </Button>
                    </div>
                  </div>
                )}

                {mode === 'signup' && (
                  <div className="flex flex-col gap-1.5">
                    <Label
                      htmlFor="auth-confirm-password"
                      className="text-xs font-bold text-foreground"
                    >
                      Confirm Password
                    </Label>
                    <div className="relative">
                      <Lock className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <Input
                        id="auth-confirm-password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        placeholder="Re-enter your password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="pl-9 pr-10 h-9 text-xs"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => setShowConfirmPassword((v) => !v)}
                        aria-label={
                          showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                        }
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                      >
                        {showConfirmPassword ? <EyeOff /> : <Eye />}
                      </Button>
                    </div>
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={isSubmitting}
                  size="lg"
                  className="w-full mt-1 rounded-xl font-bold"
                >
                  {isSubmitting && <Loader2 data-icon="inline-start" className="animate-spin" />}
                  {isSubmitting
                    ? 'Please wait...'
                    : mode === 'login'
                      ? 'Sign In'
                      : mode === 'signup'
                        ? 'Create Account & Sync Progress'
                        : 'Send Reset Link'}
                </Button>

                {mode === 'forgot' && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => switchMode('login')}
                    className="w-full"
                  >
                    Back to Sign In
                  </Button>
                )}
              </form>
            </>
          )}
        </div>

        {!verificationEmail && !resetSentEmail && (
          <>
            <Separator />
            <DialogFooter className="mx-0 mb-0 rounded-none border-t-0 bg-muted/30 px-6 py-3 sm:justify-center">
              <p className="text-[11px] text-center text-muted-foreground">
                Practice works freely without signing in. Creating an account keeps your sessions and
                settings backed up online.
              </p>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
