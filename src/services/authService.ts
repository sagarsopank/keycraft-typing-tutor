import type { User } from '@supabase/supabase-js';
import { getAuthRedirectUrl, getSupabaseClient } from '../lib/supabase/client';
import { UserProfile, UserRole } from '../types';

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function validatePassword(password: string): string | null {
  if (password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password should include at least one letter and one number.';
  }
  return null;
}

export function formatAuthError(error: unknown): string {
  const rawMessage =
    error && typeof error === 'object' && 'message' in error
      ? String((error as { message: unknown }).message)
      : typeof error === 'string'
        ? error
        : '';
  const errorCode =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code: unknown }).code).toLowerCase()
      : '';

  const lower = rawMessage.toLowerCase();
  if (!rawMessage) return 'Something went wrong during authentication. Please try again.';
  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please check your details and try again.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please verify your email address first. Check your inbox for the verification link.';
  }
  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return 'An account with this email already exists. Try signing in or resetting your password.';
  }
  if (lower.includes('password should be at least')) {
    return 'Password must be at least 8 characters long.';
  }
  if (errorCode === 'over_email_send_rate_limit' || lower.includes('email rate limit')) {
    return 'Hourly confirmation email limit reached (Supabase free mailer allows 2 emails/hour). Please try again later or sign in with an existing account.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Too many attempts right now. Please wait a minute and try again.';
  }
  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'Unable to reach KeyCraft servers right now. Check your internet connection.';
  }
  return rawMessage;
}

export async function signUpWithEmail(params: {
  email: string;
  password: string;
  displayName?: string;
}): Promise<{
  user: User | null;
  requiresEmailVerification: boolean;
  error: string | null;
}> {
  const supabase = await getSupabaseClient();
  if (!supabase) {
    return {
      user: null,
      requiresEmailVerification: false,
      error: 'Cloud authentication is not configured yet.'
    };
  }

  const email = params.email.trim();
  const displayName = (params.displayName || '').trim() || email.split('@')[0] || 'Typist';

  const { data, error } = await supabase.auth.signUp({
    email,
    password: params.password,
    options: {
      data: { display_name: displayName },
      emailRedirectTo: getAuthRedirectUrl()
    }
  });

  if (error) {
    return {
      user: null,
      requiresEmailVerification: false,
      error: formatAuthError(error)
    };
  }

  const requiresEmailVerification = Boolean(data.user && !data.session);
  return {
    user: data.user,
    requiresEmailVerification,
    error: null
  };
}

export async function signInWithEmail(params: {
  email: string;
  password: string;
}): Promise<{ user: User | null; error: string | null }> {
  const supabase = await getSupabaseClient();
  if (!supabase) {
    return { user: null, error: 'Cloud authentication is not configured yet.' };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: params.email.trim(),
    password: params.password
  });

  if (error) {
    return { user: null, error: formatAuthError(error) };
  }

  return { user: data.user, error: null };
}

export async function signOutUser(): Promise<{ error: string | null }> {
  const supabase = await getSupabaseClient();
  if (!supabase) return { error: null };
  try {
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    return { error: error ? formatAuthError(error) : null };
  } catch (err) {
    return { error: formatAuthError(err) };
  }
}

export async function requestPasswordReset(email: string): Promise<{ error: string | null }> {
  const supabase = await getSupabaseClient();
  if (!supabase) {
    return { error: 'Cloud authentication is not configured yet.' };
  }
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: getAuthRedirectUrl('reset-password')
  });
  return { error: error ? formatAuthError(error) : null };
}

export async function resendVerificationEmail(email: string): Promise<{ error: string | null }> {
  const supabase = await getSupabaseClient();
  if (!supabase) {
    return { error: 'Cloud authentication is not configured yet.' };
  }
  const trimmed = email.trim();
  if (!trimmed) {
    return { error: 'Enter your email address first.' };
  }
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: trimmed,
    options: {
      emailRedirectTo: getAuthRedirectUrl()
    }
  });
  return { error: error ? formatAuthError(error) : null };
}

export async function updateUserPassword(newPassword: string): Promise<{ error: string | null }> {
  const supabase = await getSupabaseClient();
  if (!supabase) {
    return { error: 'Cloud authentication is not configured yet.' };
  }
  const { error } = await supabase.auth.updateUser({
    password: newPassword
  });
  return { error: error ? formatAuthError(error) : null };
}

export async function fetchUserProfileAndRole(user: User): Promise<UserProfile> {
  const defaultName =
    (typeof user.user_metadata?.display_name === 'string' && user.user_metadata.display_name) ||
    (user.email ? user.email.split('@')[0] : 'Typist');

  const fallbackProfile: UserProfile = {
    id: user.id,
    email: user.email || '',
    displayName: defaultName,
    role: 'user',
    emailVerified: Boolean(user.email_confirmed_at),
    createdAt: user.created_at
  };

  const supabase = await getSupabaseClient();
  if (!supabase) return fallbackProfile;

  try {
    const [profileRes, roleRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('display_name, created_at')
        .eq('id', user.id)
        .maybeSingle(),
      supabase.from('user_roles').select('role').eq('user_id', user.id).maybeSingle()
    ]);

    const emailVerified = Boolean(user.email_confirmed_at);
    const role: UserRole = emailVerified && roleRes.data?.role === 'admin' ? 'admin' : 'user';
    return {
      id: user.id,
      email: user.email || '',
      displayName: profileRes.data?.display_name || defaultName,
      role,
      emailVerified,
      createdAt: profileRes.data?.created_at || user.created_at
    };
  } catch {
    return fallbackProfile;
  }
}

export async function updateUserDisplayName(
  userId: string,
  displayName: string
): Promise<{ error: string | null }> {
  const supabase = await getSupabaseClient();
  if (!supabase) {
    return { error: 'Cloud profile updates are not configured.' };
  }
  const cleaned = displayName.trim().slice(0, 60);
  if (!cleaned) {
    return { error: 'Display name cannot be empty.' };
  }

  const { error } = await supabase
    .from('profiles')
    .update({ display_name: cleaned })
    .eq('id', userId);

  if (error) {
    return { error: 'Failed to update display name. Please try again.' };
  }

  // Non-blocking sync to auth metadata for display convenience
  supabase.auth.updateUser({ data: { display_name: cleaned } }).catch(() => {});
  return { error: null };
}
