import { sanitizeUserName } from './gamification';

export type StartupPhase = 'splash' | 'auth' | 'app';
export type OnboardingMode = 'google' | 'email' | 'guest';

export interface OnboardingRecord {
  completed: boolean;
  mode: OnboardingMode | null;
  completedAt: string | null;
}

export const ONBOARDING_STORAGE_KEY = 'duomanos_onboarding_v1';

export const DEFAULT_ONBOARDING_RECORD: OnboardingRecord = {
  completed: false,
  mode: null,
  completedAt: null,
};

const VALID_MODES: OnboardingMode[] = ['google', 'email', 'guest'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function sanitizeOnboardingRecord(raw: unknown): OnboardingRecord {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_ONBOARDING_RECORD };
  }

  const obj = raw as Partial<OnboardingRecord>;
  const mode = VALID_MODES.includes(obj.mode as OnboardingMode)
    ? (obj.mode as OnboardingMode)
    : null;
  const completed = obj.completed === true && mode !== null;
  const completedAt =
    completed && typeof obj.completedAt === 'string' && obj.completedAt.trim().length > 0
      ? obj.completedAt.trim()
      : null;

  return {
    completed,
    mode: completed ? mode : null,
    completedAt,
  };
}

export function loadOnboardingRecord(): OnboardingRecord {
  if (typeof window === 'undefined') return { ...DEFAULT_ONBOARDING_RECORD };
  try {
    const raw = window.localStorage.getItem(ONBOARDING_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_ONBOARDING_RECORD };
    return sanitizeOnboardingRecord(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_ONBOARDING_RECORD };
  }
}

export function saveOnboardingRecord(mode: OnboardingMode): OnboardingRecord {
  const record: OnboardingRecord = {
    completed: true,
    mode,
    completedAt: new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(record));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }
  return record;
}

export function clearOnboardingRecord(): OnboardingRecord {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(ONBOARDING_STORAGE_KEY);
    } catch {
      // Ignore storage errors cleanly
    }
  }
  return { ...DEFAULT_ONBOARDING_RECORD };
}

export function resolvePostSplashPhase(options: {
  onboarding: OnboardingRecord;
  hasAuthUser: boolean;
}): 'auth' | 'app' {
  if (options.hasAuthUser || options.onboarding.completed) {
    return 'app';
  }
  return 'auth';
}

export function validateSignUpInput(input: {
  name: string;
  email: string;
  password: string;
}): { valid: true; name: string; email: string; password: string } | { valid: false; error: string } {
  const cleanName = sanitizeUserName(input.name);
  if (!cleanName) {
    return { valid: false, error: 'Informe um nome com pelo menos 2 caracteres.' };
  }

  const cleanEmail = input.email.trim().toLowerCase();
  if (!cleanEmail || !EMAIL_RE.test(cleanEmail)) {
    return { valid: false, error: 'Informe um endereço de e-mail válido.' };
  }

  if (input.password.length < 6) {
    return { valid: false, error: 'A senha deve ter pelo menos 6 caracteres.' };
  }

  return {
    valid: true,
    name: cleanName,
    email: cleanEmail,
    password: input.password,
  };
}

export function validateSignInInput(input: {
  email: string;
  password: string;
}): { valid: true; email: string; password: string } | { valid: false; error: string } {
  const cleanEmail = input.email.trim().toLowerCase();
  if (!cleanEmail || !EMAIL_RE.test(cleanEmail)) {
    return { valid: false, error: 'Informe um endereço de e-mail válido.' };
  }

  if (!input.password) {
    return { valid: false, error: 'Informe sua senha.' };
  }

  return {
    valid: true,
    email: cleanEmail,
    password: input.password,
  };
}

export function validateResetEmailInput(
  email: string
): { valid: true; email: string } | { valid: false; error: string } {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !EMAIL_RE.test(cleanEmail)) {
    return { valid: false, error: 'Informe um endereço de e-mail válido.' };
  }
  return { valid: true, email: cleanEmail };
}
