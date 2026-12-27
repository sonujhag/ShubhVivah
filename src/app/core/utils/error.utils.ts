export function parseAppError(err: unknown, context = 'action'): { title: string; message: string; code?: string } {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      title: 'You are offline',
      message: 'Please check your internet connection and try again.',
      code: 'OFFLINE',
    };
  }

  const e = err as { code?: string; message?: string } | null;
  const code = e?.code ?? '';
  const msg = e?.message ?? '';

  if (code === '23505') {
    if (msg.includes('uq_interest_pair')) {
      return { title: 'Already Sent', message: 'You have already sent an interest to this profile.', code };
    }
    if (msg.includes('uq_shortlist_pair')) {
      return { title: 'Already Shortlisted', message: 'This profile is already in your shortlist.', code };
    }
    return { title: 'Duplicate Entry', message: 'This action was already completed.', code };
  }

  if (msg.toLowerCase().includes('invalid login credentials')) {
    return { title: 'Invalid Credentials', message: 'Incorrect email or password.', code: 'AUTH_INVALID' };
  }
  if (msg.toLowerCase().includes('already registered')) {
    return { title: 'Account Exists', message: 'This email is already registered. Try logging in.', code: 'USER_EXISTS' };
  }
  if (msg.toLowerCase().includes('email not confirmed')) {
    return { title: 'Verify Email', message: 'Please confirm your email link before signing in.', code: 'EMAIL_UNCONFIRMED' };
  }
  if (msg.toLowerCase().includes('failed to fetch')) {
    return { title: 'Network Error', message: 'Cannot reach Supabase. Check your internet and config.', code: 'NETWORK' };
  }

  return {
    title: `Failed to complete ${context}`,
    message: msg || 'Something went wrong. Please try again.',
    code,
  };
}
