import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, LogIn, Mail, UserCheck, UserPlus } from 'lucide-react';
import { validateResetEmailInput, validateSignInInput, validateSignUpInput } from '../utils/onboarding';

interface WelcomeAuthScreenProps {
  authReady: boolean;
  authLoading: boolean;
  authError: string | null;
  initialView?: 'choices' | 'signup' | 'signin';
  allowBackToApp?: boolean;
  onClearError: () => void;
  onRegisterWithEmail: (name: string, email: string, password: string) => Promise<boolean>;
  onLoginWithEmail: (email: string, password: string) => Promise<boolean>;
  onResetPassword?: (email: string) => Promise<boolean>;
  onConnectGoogle: () => Promise<boolean>;
  onEnterAsGuest: () => void;
  onSuccessAuth: (mode: 'google' | 'email', displayName?: string) => void;
  onCancelToApp?: () => void;
}

export const WelcomeAuthScreen: React.FC<WelcomeAuthScreenProps> = ({
  authReady,
  authLoading,
  authError,
  initialView = 'choices',
  allowBackToApp = false,
  onClearError,
  onRegisterWithEmail,
  onLoginWithEmail,
  onResetPassword,
  onConnectGoogle,
  onEnterAsGuest,
  onSuccessAuth,
  onCancelToApp,
}) => {
  const [view, setView] = useState<'choices' | 'signup' | 'signin' | 'reset'>(initialView);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  const visibleError = localError || authError;

  const switchView = (next: 'choices' | 'signup' | 'signin' | 'reset') => {
    setLocalError(null);
    setResetSent(false);
    onClearError();
    setView(next);
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    onClearError();

    const checked = validateSignUpInput({ name, email, password });
    if (checked.valid === false) {
      setLocalError(checked.error);
      return;
    }

    const ok = await onRegisterWithEmail(checked.name, checked.email, checked.password);
    if (ok) {
      onSuccessAuth('email', checked.name);
    }
  };

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    onClearError();

    const checked = validateSignInInput({ email, password });
    if (checked.valid === false) {
      setLocalError(checked.error);
      return;
    }

    const ok = await onLoginWithEmail(checked.email, checked.password);
    if (ok) {
      onSuccessAuth('email');
    }
  };

  const handleGoogleClick = async () => {
    setLocalError(null);
    onClearError();
    const ok = await onConnectGoogle();
    if (ok) {
      onSuccessAuth('google');
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setResetSent(false);
    onClearError();

    const checked = validateResetEmailInput(email);
    if (checked.valid === false) {
      setLocalError(checked.error);
      return;
    }

    if (!onResetPassword) return;
    const ok = await onResetPassword(checked.email);
    if (ok) {
      setResetSent(true);
    }
  };

  return (
    <div
      data-testid="welcome-auth-screen"
      className="min-h-screen flex flex-col items-center justify-center bg-[#F6EDDE] px-4 py-8 text-[#3B1E0E] dark:bg-[#1F1F1F] dark:text-[#F3EFF5] transition-colors duration-200"
    >
      <div className="w-full max-w-md rounded-3xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#292929] p-6 sm:p-8 shadow-sm space-y-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <img
            src="/assets/aistudio/image_a583b568.png"
            alt="Logo DuoManos"
            className="h-20 w-20 rounded-full object-cover border-2 border-[#E2D2BA] dark:border-[#383838] shadow-xs"
          />
          <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-[#3B1E0E] dark:text-[#F3EFF5]">
            {view === 'signup'
              ? 'Criar conta'
              : view === 'signin'
                ? 'Entrar na conta'
                : view === 'reset'
                  ? 'Redefinir senha'
                  : 'Bem-vindo ao DuoManos'}
          </h1>
        </div>

        {/* Error Banner */}
        {visibleError && (
          <p
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-[#F66F97]/45 dark:bg-[#3A212B] dark:text-[#FFB3CC] leading-relaxed"
          >
            {visibleError}
          </p>
        )}

        {/* Primary Choices */}
        {view === 'choices' && (
          <div className="space-y-3">
            <button
              type="button"
              data-testid="welcome-create-account-btn"
              onClick={() => switchView('signup')}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#F66F97] px-4 py-3 text-sm font-bold text-[#3B1E0E] hover:bg-[#EE5B87] dark:bg-[#8B5D8E] dark:text-white dark:hover:bg-[#9D6DA0] transition-colors"
            >
              <UserPlus className="h-4 w-4" />
              Criar conta
            </button>

            <button
              type="button"
              data-testid="welcome-google-btn"
              disabled={!authReady || authLoading}
              onClick={() => void handleGoogleClick()}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-xl border border-[#E2D2BA] bg-[#FFFDF9] px-4 py-3 text-sm font-semibold text-[#3B1E0E] hover:bg-[#FAF4EA] dark:border-[#383838] dark:bg-[#323232] dark:text-[#F3EFF5] dark:hover:bg-[#3C3C3C] disabled:opacity-50 transition-colors"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-4 w-4 shrink-0"
              >
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                />
              </svg>
              {authLoading ? 'Conectando...' : 'Logar com Google'}
            </button>

            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <div className="w-full border-t border-[#EFE5D6] dark:border-[#2F2F2F]" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-[#FFFDF9] dark:bg-[#292929] px-3 text-xs text-[#7D5D49] dark:text-[#9E93A4]">ou</span>
              </div>
            </div>

            <button
              type="button"
              data-testid="welcome-guest-btn"
              onClick={onEnterAsGuest}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#E2D2BA] bg-[#FAF4EA] px-4 py-3 text-sm font-semibold text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#383838] dark:bg-[#171717] dark:text-[#F3EFF5] dark:hover:bg-[#323232] transition-colors"
            >
              <UserCheck className="h-4 w-4 text-[#8B5D8E] dark:text-[#C79AC9]" />
              Entrar como visitante
            </button>

            <div className="pt-2 text-center">
              <button
                type="button"
                data-testid="welcome-go-signin-btn"
                onClick={() => switchView('signin')}
                className="text-xs font-semibold text-[#8B5D8E] dark:text-[#C79AC9] hover:underline"
              >
                Já tenho conta · Entrar com e-mail
              </button>
            </div>
          </div>
        )}

        {/* Create Account (Sign Up) Form */}
        {view === 'signup' && (
          <form onSubmit={handleSignUpSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label htmlFor="auth-signup-name" className="block text-xs font-semibold text-[#3B1E0E] dark:text-[#F3EFF5]">
                Nome do estudante
              </label>
              <input
                id="auth-signup-name"
                type="text"
                autoComplete="name"
                maxLength={40}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Como você quer aparecer no perfil"
                className="min-h-[44px] w-full rounded-xl border border-[#D5C3AA] bg-[#FAF4EA] px-3.5 text-sm text-[#3B1E0E] placeholder:text-[#7D5D49] focus:border-[#8B5D8E] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#8B5D8E]/20 dark:border-[#4A4A4A] dark:bg-[#171717] dark:text-[#F3EFF5] dark:placeholder:text-[#9E93A4] dark:focus:border-[#C79AC9] dark:focus:bg-[#242424] dark:focus:ring-[#C79AC9]/20"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="auth-signup-email" className="block text-xs font-semibold text-[#3B1E0E] dark:text-[#F3EFF5]">
                E-mail
              </label>
              <input
                id="auth-signup-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                className="min-h-[44px] w-full rounded-xl border border-[#D5C3AA] bg-[#FAF4EA] px-3.5 text-sm text-[#3B1E0E] placeholder:text-[#7D5D49] focus:border-[#8B5D8E] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#8B5D8E]/20 dark:border-[#4A4A4A] dark:bg-[#171717] dark:text-[#F3EFF5] dark:placeholder:text-[#9E93A4] dark:focus:border-[#C79AC9] dark:focus:bg-[#242424] dark:focus:ring-[#C79AC9]/20"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="auth-signup-password" className="block text-xs font-semibold text-[#3B1E0E] dark:text-[#F3EFF5]">
                Senha
              </label>
              <div className="relative">
                <input
                  id="auth-signup-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="min-h-[44px] w-full rounded-xl border border-[#D5C3AA] bg-[#FAF4EA] pl-3.5 pr-11 text-sm text-[#3B1E0E] placeholder:text-[#7D5D49] focus:border-[#8B5D8E] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#8B5D8E]/20 dark:border-[#4A4A4A] dark:bg-[#171717] dark:text-[#F3EFF5] dark:placeholder:text-[#9E93A4] dark:focus:border-[#C79AC9] dark:focus:bg-[#242424] dark:focus:ring-[#C79AC9]/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#7D5D49] hover:text-[#3B1E0E] dark:text-[#9E93A4] dark:hover:text-[#F3EFF5]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#F66F97] px-4 py-3 text-sm font-bold text-[#3B1E0E] hover:bg-[#EE5B87] dark:bg-[#8B5D8E] dark:text-white dark:hover:bg-[#9D6DA0] disabled:opacity-50 transition-colors"
            >
              <UserPlus className="h-4 w-4" />
              {authLoading ? 'Criando conta...' : 'Criar conta'}
            </button>

            <div className="flex items-center justify-between pt-1 text-xs">
              <button
                type="button"
                onClick={() => (allowBackToApp && onCancelToApp ? onCancelToApp() : switchView('choices'))}
                className="inline-flex items-center gap-1 font-medium text-[#6E4B35] hover:text-[#3B1E0E] dark:text-[#C4BAC9] dark:hover:text-[#F3EFF5]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Voltar
              </button>
              <button
                type="button"
                onClick={() => switchView('signin')}
                className="font-semibold text-[#8B5D8E] dark:text-[#C79AC9] hover:underline"
              >
                Já tenho conta
              </button>
            </div>
          </form>
        )}

        {/* Sign In Form */}
        {view === 'signin' && (
          <form onSubmit={handleSignInSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label htmlFor="auth-signin-email" className="block text-xs font-semibold text-[#3B1E0E] dark:text-[#F3EFF5]">
                E-mail
              </label>
              <input
                id="auth-signin-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                className="min-h-[44px] w-full rounded-xl border border-[#D5C3AA] bg-[#FAF4EA] px-3.5 text-sm text-[#3B1E0E] placeholder:text-[#7D5D49] focus:border-[#8B5D8E] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#8B5D8E]/20 dark:border-[#4A4A4A] dark:bg-[#171717] dark:text-[#F3EFF5] dark:placeholder:text-[#9E93A4] dark:focus:border-[#C79AC9] dark:focus:bg-[#242424] dark:focus:ring-[#C79AC9]/20"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="auth-signin-password" className="block text-xs font-semibold text-[#3B1E0E] dark:text-[#F3EFF5]">
                  Senha
                </label>
                {onResetPassword && (
                  <button
                    type="button"
                    data-testid="auth-forgot-password-btn"
                    onClick={() => switchView('reset')}
                    className="text-xs font-semibold text-[#8B5D8E] dark:text-[#DFAFE4] hover:underline"
                  >
                    Esqueci minha senha
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="auth-signin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Sua senha"
                  className="min-h-[44px] w-full rounded-xl border border-[#D5C3AA] bg-[#FAF4EA] pl-3.5 pr-11 text-sm text-[#3B1E0E] placeholder:text-[#7D5D49] focus:border-[#8B5D8E] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#8B5D8E]/20 dark:border-[#4A4A4A] dark:bg-[#171717] dark:text-[#F3EFF5] dark:placeholder:text-[#9E93A4] dark:focus:border-[#C79AC9] dark:focus:bg-[#242424] dark:focus:ring-[#C79AC9]/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#7D5D49] hover:text-[#3B1E0E] dark:text-[#9E93A4] dark:hover:text-[#F3EFF5]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#F66F97] px-4 py-3 text-sm font-bold text-[#3B1E0E] hover:bg-[#EE5B87] dark:bg-[#8B5D8E] dark:text-white dark:hover:bg-[#9D6DA0] disabled:opacity-50 transition-colors"
            >
              <LogIn className="h-4 w-4" />
              {authLoading ? 'Entrando...' : 'Entrar'}
            </button>

            <div className="flex items-center justify-between pt-1 text-xs">
              <button
                type="button"
                onClick={() => (allowBackToApp && onCancelToApp ? onCancelToApp() : switchView('choices'))}
                className="inline-flex items-center gap-1 font-medium text-[#6E4B35] hover:text-[#3B1E0E] dark:text-[#C4BAC9] dark:hover:text-[#F3EFF5]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Voltar
              </button>
              <button
                type="button"
                onClick={() => switchView('signup')}
                className="font-semibold text-[#8B5D8E] dark:text-[#C79AC9] hover:underline"
              >
                Criar conta
              </button>
            </div>
          </form>
        )}

        {/* Forgot / Reset Password Form */}
        {view === 'reset' && (
          <form onSubmit={handleResetSubmit} className="space-y-4" noValidate>
            <p className="text-xs leading-relaxed text-[#6E4B35] dark:text-[#C4BAC9]">
              Informe o e-mail da sua conta para receber um link de redefinição de senha.
            </p>

            {resetSent && (
              <div
                role="status"
                data-testid="auth-reset-success"
                className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-200 leading-relaxed"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  Link enviado! Verifique sua caixa de entrada e a pasta de spam para criar uma nova senha.
                </span>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="auth-reset-email" className="block text-xs font-semibold text-[#3B1E0E] dark:text-[#F3EFF5]">
                E-mail
              </label>
              <input
                id="auth-reset-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                className="min-h-[44px] w-full rounded-xl border border-[#D5C3AA] bg-[#FAF4EA] px-3.5 text-sm text-[#3B1E0E] placeholder:text-[#7D5D49] focus:border-[#8B5D8E] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#8B5D8E]/20 dark:border-[#4A4A4A] dark:bg-[#171717] dark:text-[#F3EFF5] dark:placeholder:text-[#9E93A4] dark:focus:border-[#C79AC9] dark:focus:bg-[#242424] dark:focus:ring-[#C79AC9]/20"
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              data-testid="auth-reset-submit-btn"
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#F66F97] px-4 py-3 text-sm font-bold text-[#3B1E0E] hover:bg-[#EE5B87] dark:bg-[#8B5D8E] dark:text-white dark:hover:bg-[#9D6DA0] disabled:opacity-50 transition-colors"
            >
              <Mail className="h-4 w-4" />
              {authLoading ? 'Enviando...' : 'Enviar link para redefinir'}
            </button>

            <div className="flex items-center justify-between pt-1 text-xs">
              <button
                type="button"
                onClick={() => switchView('signin')}
                className="inline-flex items-center gap-1 font-medium text-[#6E4B35] hover:text-[#3B1E0E] dark:text-[#C4BAC9] dark:hover:text-[#F3EFF5]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Voltar para entrar
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
