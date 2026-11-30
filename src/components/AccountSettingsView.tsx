import React, { useRef, useState } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  ArrowLeftRight,
  Camera,
  Check,
  CheckCircle2,
  Cloud,
  CloudOff,
  Flame,
  GraduationCap,
  LogOut,
  Monitor,
  Moon,
  Pencil,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  Target,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import { resizeImageFileToAvatarDataUrl } from '../utils/profilePhoto';
import type { AccountSyncStatus } from '../hooks/useAccountSync';
import type {
  AppSettings,
  AvatarPreference,
  SpeedPreference,
} from '../utils/accountSettings';
import {
  type DailyGoalProgress,
  type UserLevelInfo,
} from '../utils/gamification';
import type { ThemeMode } from '../utils/theme';

interface AccountSettingsViewProps {
  authUser: FirebaseUser | null;
  authReady: boolean;
  authLoading: boolean;
  authError: string | null;
  verificationPending?: boolean;
  syncStatus: AccountSyncStatus;
  lastSyncedAt: string | null;
  userName: string;
  xp: number;
  streak: number;
  userLevelInfo: UserLevelInfo;
  dailyGoalProgress: DailyGoalProgress;
  settings: AppSettings;
  themeMode: ThemeMode;
  onChangeThemeMode: (mode: ThemeMode) => void;
  onConnectGoogle: () => Promise<boolean>;
  onDisconnectGoogle: () => Promise<void>;
  onResendVerification?: () => Promise<boolean>;
  onOpenEmailAuth?: () => void;
  onUpdateUserName: (nextName: string) => boolean;
  onUpdateDailyXpGoal: (nextGoal: number) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onResetProgress: () => void;
  onSwitchAccount?: () => Promise<void> | void;
  onSignOutAccount?: () => Promise<void> | void;
}

const AVATAR_OPTIONS: Array<{ id: AvatarPreference; label: string }> = [
  { id: 'icaro', label: 'Ícaro' },
  { id: 'hosana', label: 'Hosana' },
  { id: 'guga', label: 'Guga' },
];

const SPEED_OPTIONS: SpeedPreference[] = [0.7, 1, 1.4];

const THEME_OPTIONS: Array<{ id: ThemeMode; label: string; icon: typeof Sun }> = [
  { id: 'light', label: 'Claro', icon: Sun },
  { id: 'dark', label: 'Noturno', icon: Moon },
  { id: 'system', label: 'Sistema', icon: Monitor },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const AccountSettingsView: React.FC<AccountSettingsViewProps> = ({
  authUser,
  authReady,
  authLoading,
  authError,
  verificationPending = false,
  syncStatus,
  lastSyncedAt,
  userName,
  xp,
  streak,
  userLevelInfo,
  dailyGoalProgress,
  settings,
  themeMode,
  onChangeThemeMode,
  onConnectGoogle,
  onDisconnectGoogle,
  onResendVerification,
  onOpenEmailAuth,
  onUpdateUserName,
  onUpdateDailyXpGoal,
  onUpdateSettings,
  onResetProgress,
  onSwitchAccount,
  onSignOutAccount,
}) => {
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [draftName, setDraftName] = useState(userName);
  const [draftPhoto, setDraftPhoto] = useState<string | undefined>(settings.profilePhoto);
  const [nameError, setNameError] = useState<string | null>(null);
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetChecked, setResetChecked] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const openProfileEditor = () => {
    setDraftName(userName);
    setDraftPhoto(settings.profilePhoto);
    setNameError(null);
    setPhotoError(null);
    setIsEditingProfile(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onUpdateUserName(draftName);
    if (!ok) {
      setNameError('Informe um nome com pelo menos 2 caracteres.');
      return;
    }
    if (draftPhoto !== settings.profilePhoto) {
      onUpdateSettings({ profilePhoto: draftPhoto });
    }
    setNameError(null);
    setPhotoError(null);
    setIsEditingProfile(false);
  };

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setPhotoError(null);
    setPhotoBusy(true);
    try {
      const dataUrl = await resizeImageFileToAvatarDataUrl(file);
      setAvatarLoadError(false);
      setDraftPhoto(dataUrl);
    } catch (err) {
      setPhotoError(
        err instanceof Error ? err.message : 'Não foi possível atualizar a foto de perfil.'
      );
    } finally {
      setPhotoBusy(false);
    }
  };

  const googlePhotoUrl = authUser?.photoURL && !avatarLoadError ? authUser.photoURL : null;
  const activePhoto = isEditingProfile ? draftPhoto : settings.profilePhoto;
  const photoUrl = activePhoto || googlePhotoUrl;

  return (
    <section aria-labelledby="account-heading" className="space-y-6">
      {/* Header */}
      <div className="max-w-2xl">
        <h1
          id="account-heading"
          className="text-2xl font-bold tracking-tight text-[#3B1E0E] dark:text-[#F3EFF5] sm:text-3xl [text-wrap:balance]"
        >
          Conta &amp; Configurações
        </h1>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-6 desktop:grid-cols-12 desktop:items-start">
        {/* Left Column (5 cols): Google Account Connection & Profile */}
        <div className="space-y-6 desktop:col-span-5">
          {/* Google Account Card */}
          <div className="rounded-2xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#292929] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#3B1E0E] dark:text-[#F3EFF5] flex items-center gap-2">
                <UserIcon className="h-4 w-4 text-[#8B5D8E] dark:text-[#DFAFE4]" />
                Conta
              </h2>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6E4B35] dark:text-[#C4BAC9]">
                {authUser ? (
                  verificationPending ? (
                    <>
                      <Cloud className="h-3.5 w-3.5 text-[#9B5707] dark:text-[#FF8EB2]" />
                      Verificação pendente
                    </>
                  ) : syncStatus === 'syncing' ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#8B5D8E] dark:text-[#DFAFE4]" />
                      Sincronizando...
                    </>
                  ) : syncStatus === 'error' ? (
                    <>
                      <CloudOff className="h-3.5 w-3.5 text-[#FA500B] dark:text-[#F66F97]" />
                      Erro de sincronização
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      Conectada{lastSyncedAt ? ` · ${lastSyncedAt}` : ''}
                    </>
                  )
                ) : (
                  <>
                    <Cloud className="h-3.5 w-3.5 text-[#7D5D49] dark:text-[#9E93A4]" />
                    Modo visitante
                  </>
                )}
              </span>
            </div>

            {authUser ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3.5 rounded-xl bg-[#FAF4EA] dark:bg-[#171717] p-3.5 border border-[#EFE5D6] dark:border-[#2F2F2F]">
                  {photoUrl ? (
                    <img
                      src={photoUrl}
                      alt={`Foto de ${authUser.displayName || userName}`}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarLoadError(true)}
                      className="h-12 w-12 shrink-0 rounded-xl object-cover border border-[#E2D2BA] dark:border-[#383838]"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FEB860] dark:bg-[#F66F97] font-display text-sm font-bold text-[#3B1E0E]"
                    >
                      {getInitials(authUser.displayName || userName)}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p
                      data-testid="google-account-name"
                      className="text-sm font-bold text-[#3B1E0E] dark:text-[#F3EFF5] truncate"
                    >
                      {authUser.displayName || userName}
                    </p>
                    <p
                      data-testid="google-account-email"
                      className="text-xs text-[#6E4B35] dark:text-[#C4BAC9] truncate"
                    >
                      {authUser.email}
                    </p>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-[#6E4B35] dark:text-[#C4BAC9]">
                  {verificationPending
                    ? 'Confirme seu e-mail para sincronizar.'
                    : 'Progresso sincronizado na nuvem.'}
                </p>

                {verificationPending && onResendVerification && (
                  <button
                    type="button"
                    disabled={authLoading}
                    onClick={() => void onResendVerification()}
                    className="inline-flex min-h-[40px] w-full items-center justify-center rounded-xl border border-[#FEB860] bg-[#FFF3DF] px-4 py-2 text-xs font-semibold text-[#9B5707] hover:bg-[#FFE8C2] dark:border-[#F66F97]/50 dark:bg-[#3A212B] dark:text-[#FF9EBE] dark:hover:bg-[#492936] disabled:opacity-50 transition-colors"
                  >
                    Reenviar e-mail de verificação
                  </button>
                )}

                <button
                  type="button"
                  disabled={authLoading}
                  onClick={() => void onDisconnectGoogle()}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#E2D2BA] bg-[#FFFDF9] px-4 py-2 text-sm font-semibold text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#383838] dark:bg-[#323232] dark:text-[#F3EFF5] dark:hover:bg-[#3C3C3C] disabled:opacity-50 transition-colors"
                >
                  <LogOut className="h-4 w-4 text-[#6E4B35] dark:text-[#C4BAC9]" />
                  {authLoading ? 'Desconectando...' : 'Desconectar conta'}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-[#6E4B35] dark:text-[#C4BAC9]">
                  Salve seu progresso na nuvem.
                </p>

                <button
                  type="button"
                  data-testid="google-connect-button"
                  disabled={!authReady || authLoading}
                  onClick={() => void onConnectGoogle()}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#F66F97] px-4 py-2.5 text-sm font-bold text-[#3B1E0E] hover:bg-[#EE5B87] dark:bg-[#8B5D8E] dark:text-white dark:hover:bg-[#9D6DA0] disabled:opacity-50 transition-colors"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="h-4 w-4 shrink-0 rounded-full bg-white p-0.5"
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
                  {authLoading ? 'Conectando...' : 'Conectar com o Google'}
                </button>

                {onOpenEmailAuth && (
                  <button
                    type="button"
                    onClick={onOpenEmailAuth}
                    className="inline-flex min-h-[42px] w-full items-center justify-center rounded-xl border border-[#E2D2BA] bg-[#FAF4EA] px-4 py-2 text-xs font-semibold text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#383838] dark:bg-[#171717] dark:text-[#F3EFF5] dark:hover:bg-[#323232] transition-colors"
                  >
                    Criar conta ou entrar com e-mail
                  </button>
                )}
              </div>
            )}

            {authError && (
              <p
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-[#F66F97]/45 dark:bg-[#3A212B] dark:text-[#FFB3CC]"
              >
                {authError}
              </p>
            )}
          </div>

          {/* Learner Profile Summary & Name / Photo Edit */}
          <div className="rounded-2xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#292929] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#3B1E0E] dark:text-[#F3EFF5]">Perfil de Estudos</h2>
              {!isEditingProfile && (
                <button
                  type="button"
                  data-testid="account-edit-profile-btn"
                  onClick={openProfileEditor}
                  className="inline-flex min-h-[30px] shrink-0 items-center gap-1 rounded-lg border border-[#E2D2BA] bg-[#FAF4EA] px-2.5 py-1 text-[11px] font-semibold text-[#6E4B35] hover:bg-[#EFE4D2] hover:text-[#3B1E0E] dark:border-[#383838] dark:bg-[#323232] dark:text-[#C4BAC9] dark:hover:bg-[#3C3C3C] dark:hover:text-[#F3EFF5] whitespace-nowrap transition-colors"
                >
                  <Pencil className="h-3 w-3" />
                  Editar
                </button>
              )}
            </div>

            {/* Unified Profile Summary & Editor (Photo + Name & XP) */}
            {!isEditingProfile ? (
              <div className="flex items-center gap-3.5 rounded-xl border border-[#EFE5D6] bg-[#FAF4EA] p-3.5 dark:border-[#2F2F2F] dark:bg-[#171717]">
                {photoUrl ? (
                  <img
                    src={photoUrl}
                    alt={`Foto de perfil de ${userName}`}
                    referrerPolicy="no-referrer"
                    onError={() => {
                      if (settings.profilePhoto) {
                        onUpdateSettings({ profilePhoto: undefined });
                      } else {
                        setAvatarLoadError(true);
                      }
                    }}
                    className="h-12 w-12 shrink-0 rounded-xl object-cover border border-[#E2D2BA] dark:border-[#383838]"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FEB860] dark:bg-[#F66F97] font-display text-sm font-bold text-[#3B1E0E]"
                  >
                    {getInitials(userName)}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p
                    data-testid="account-profile-name"
                    className="text-sm font-bold leading-snug break-words text-[#3B1E0E] dark:text-[#F3EFF5]"
                  >
                    {userName}
                  </p>
                  <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-mono font-bold tabular-nums text-[#9B5707] dark:text-[#FF8EB2]">
                    <Flame className="h-3.5 w-3.5 text-[#FA500B] dark:text-[#F66F97]" />
                    {xp} XP
                  </span>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSaveProfile}
                className="space-y-4 rounded-xl border border-[#EFE5D6] bg-[#FAF4EA] p-3.5 dark:border-[#2F2F2F] dark:bg-[#171717]"
              >
                {/* Photo edit row */}
                <div className="flex flex-wrap items-center gap-3.5">
                  {photoUrl ? (
                    <img
                      src={photoUrl}
                      alt={`Prévia da foto de ${draftName || userName}`}
                      referrerPolicy="no-referrer"
                      onError={() => {
                        if (draftPhoto) {
                          setDraftPhoto(undefined);
                        } else {
                          setAvatarLoadError(true);
                        }
                      }}
                      className="h-14 w-14 shrink-0 rounded-2xl object-cover border border-[#E2D2BA] dark:border-[#383838]"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#FEB860] dark:bg-[#F66F97] font-display text-base font-bold text-[#3B1E0E]"
                    >
                      {getInitials(draftName || userName)}
                    </div>
                  )}

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={photoInputRef}
                        type="file"
                        accept="image/*"
                        aria-label="Selecionar foto de perfil"
                        data-testid="account-photo-input"
                        onChange={(e) => void handlePhotoFileChange(e)}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={photoBusy}
                        data-testid="account-change-photo-btn"
                        onClick={() => photoInputRef.current?.click()}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#E2D2BA] bg-[#FFFDF9] px-3 py-1 text-xs font-semibold text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#383838] dark:bg-[#323232] dark:text-[#F3EFF5] dark:hover:bg-[#3C3C3C] disabled:opacity-50 transition-colors"
                      >
                        <Camera className="h-3.5 w-3.5 text-[#8B5D8E] dark:text-[#DFAFE4]" />
                        {photoBusy ? 'Processando...' : 'Mudar foto'}
                      </button>

                      {draftPhoto && (
                        <button
                          type="button"
                          data-testid="account-remove-photo-btn"
                          onClick={() => {
                            setPhotoError(null);
                            setDraftPhoto(undefined);
                          }}
                          className="inline-flex min-h-[36px] items-center rounded-lg px-2.5 py-1 text-xs font-medium text-[#7D5D49] hover:bg-[#EFE4D2] hover:text-[#3B1E0E] dark:text-[#9E93A4] dark:hover:bg-[#323232] dark:hover:text-[#F3EFF5] transition-colors"
                        >
                          {googlePhotoUrl ? 'Usar foto do Google' : 'Remover'}
                        </button>
                      )}
                    </div>
                    {photoError && (
                      <p role="alert" className="text-xs font-medium text-rose-700 dark:text-[#FF8EB2]">
                        {photoError}
                      </p>
                    )}
                  </div>
                </div>

                {/* Name edit input */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="account-name-input"
                    className="block text-xs font-medium text-[#7D5D49] dark:text-[#9E93A4]"
                  >
                    Nome
                  </label>
                  <input
                    id="account-name-input"
                    type="text"
                    maxLength={40}
                    value={draftName}
                    onChange={(e) => {
                      setDraftName(e.target.value);
                      if (nameError) setNameError(null);
                    }}
                    className="min-h-[40px] w-full rounded-xl border border-[#D5C3AA] bg-[#FFFDF9] px-3 text-sm text-[#3B1E0E] focus:border-[#8B5D8E] focus:outline-none focus:ring-2 focus:ring-[#8B5D8E]/20 dark:border-[#4A4A4A] dark:bg-[#292929] dark:text-[#F3EFF5] dark:focus:border-[#C79AC9]"
                  />
                  {authUser?.displayName && authUser.displayName !== draftName && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraftName(authUser.displayName!);
                        setNameError(null);
                      }}
                      className="text-xs font-semibold text-[#8B5D8E] dark:text-[#DFAFE4] hover:underline"
                    >
                      Usar nome da conta ({authUser.displayName})
                    </button>
                  )}
                  {nameError && (
                    <p role="alert" className="text-xs font-medium text-rose-700 dark:text-[#FF8EB2]">
                      {nameError}
                    </p>
                  )}
                </div>

                {/* Form actions */}
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    data-testid="account-cancel-profile-btn"
                    onClick={() => {
                      setIsEditingProfile(false);
                      setNameError(null);
                      setPhotoError(null);
                    }}
                    className="inline-flex min-h-[38px] items-center justify-center rounded-xl border border-[#E2D2BA] bg-[#FFFDF9] px-3.5 py-1.5 text-xs font-semibold text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#383838] dark:bg-[#323232] dark:text-[#F3EFF5] dark:hover:bg-[#3C3C3C] transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    data-testid="account-save-profile-btn"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#F66F97] px-4 py-1.5 text-xs font-bold text-[#3B1E0E] hover:bg-[#EE5B87] dark:bg-[#8B5D8E] dark:text-white dark:hover:bg-[#9D6DA0] transition-colors"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Salvar
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-2 gap-3 border-t border-[#EFE5D6] dark:border-[#2F2F2F] pt-3.5 text-xs">
              <div>
                <p className="text-[#7D5D49] dark:text-[#9E93A4]">Nível atual</p>
                <p className="mt-0.5 font-semibold text-[#3B1E0E] dark:text-[#F3EFF5] flex items-center gap-1.5">
                  <GraduationCap className="h-3.5 w-3.5 text-[#8B5D8E] dark:text-[#DFAFE4] shrink-0" />
                  <span className="truncate">{userLevelInfo.title}</span>
                </p>
              </div>
              <div>
                <p className="text-[#7D5D49] dark:text-[#9E93A4]">Sequência</p>
                <p className="mt-0.5 font-mono font-semibold tabular-nums text-[#3B1E0E] dark:text-[#F3EFF5]">
                  {streak} {streak === 1 ? 'dia consecutivo' : 'dias consecutivos'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (7 cols): Application & Accessibility Preferences */}
        <div className="space-y-6 desktop:col-span-7">
          <div className="rounded-2xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#292929] p-5 space-y-6">
            <div className="border-b border-[#EFE5D6] dark:border-[#2F2F2F] pb-4">
              <h2 className="text-base font-bold text-[#3B1E0E] dark:text-[#F3EFF5] flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-[#8B5D8E] dark:text-[#DFAFE4]" />
                Configurações do Aplicativo
              </h2>
            </div>

            {/* Setting 0: Theme / Dark Mode */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-semibold text-[#3B1E0E] dark:text-[#F3EFF5]">
                Modo noturno
              </p>
              <div
                role="group"
                aria-label="Modo noturno"
                className="inline-flex items-center gap-1 rounded-xl bg-[#EFE4D2] dark:bg-[#323232] p-1 self-start sm:self-auto"
              >
                {THEME_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = themeMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onChangeThemeMode(opt.id)}
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#FFFDF9] text-[#3B1E0E] shadow-xs ring-1 ring-[#E2D2BA] dark:bg-[#8B5D8E] dark:text-white dark:ring-[#DFAFE4]/50'
                          : 'text-[#6E4B35] hover:text-[#3B1E0E] dark:text-[#C4BAC9] dark:hover:text-[#F3EFF5]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Setting 1: Default VLibras Avatar */}
            <div className="flex flex-col gap-3 border-t border-[#EFE5D6] dark:border-[#2F2F2F] pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-semibold text-[#3B1E0E] dark:text-[#F3EFF5]">
                Intérprete padrão
              </p>
              <div
                role="group"
                aria-label="Intérprete padrão"
                className="inline-flex items-center gap-1 rounded-xl bg-[#EFE4D2] dark:bg-[#323232] p-1 self-start sm:self-auto"
              >
                {AVATAR_OPTIONS.map((av) => {
                  const active = settings.defaultAvatar === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdateSettings({ defaultAvatar: av.id })}
                      className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#FFFDF9] text-[#3B1E0E] shadow-xs ring-1 ring-[#E2D2BA] dark:bg-[#292929] dark:text-[#F3EFF5] dark:ring-[#4A4A4A]'
                          : 'text-[#6E4B35] hover:text-[#3B1E0E] dark:text-[#C4BAC9] dark:hover:text-[#F3EFF5]'
                      }`}
                    >
                      {av.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Setting 2: Default Playback Speed */}
            <div className="flex flex-col gap-3 border-t border-[#EFE5D6] dark:border-[#2F2F2F] pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-semibold text-[#3B1E0E] dark:text-[#F3EFF5]">
                Velocidade padrão
              </p>
              <div
                role="group"
                aria-label="Velocidade padrão"
                className="inline-flex items-center gap-1 rounded-xl bg-[#EFE4D2] dark:bg-[#323232] p-1 self-start sm:self-auto"
              >
                {SPEED_OPTIONS.map((spd) => {
                  const active = settings.defaultSpeed === spd;
                  return (
                    <button
                      key={spd}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdateSettings({ defaultSpeed: spd })}
                      className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-semibold font-mono tabular-nums transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#FFFDF9] text-[#3B1E0E] shadow-xs ring-1 ring-[#E2D2BA] dark:bg-[#292929] dark:text-[#F3EFF5] dark:ring-[#4A4A4A]'
                          : 'text-[#6E4B35] hover:text-[#3B1E0E] dark:text-[#C4BAC9] dark:hover:text-[#F3EFF5]'
                      }`}
                    >
                      {spd}x
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Setting 3: Daily XP Goal (Interactive Slider) */}
            <div className="flex flex-col gap-3 border-t border-[#EFE5D6] dark:border-[#2F2F2F] pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <label
                  htmlFor="settings-daily-xp-goal"
                  className="text-sm font-semibold text-[#3B1E0E] dark:text-[#F3EFF5] flex items-center gap-1.5"
                >
                  <Target className="h-4 w-4 text-[#FA500B] dark:text-[#F66F97]" />
                  Meta diária de XP
                </label>
                <p className="text-xs text-[#7D5D49] dark:text-[#9E93A4]">
                  Hoje: {dailyGoalProgress.todayXp}/{dailyGoalProgress.dailyGoal} XP ({dailyGoalProgress.percentage}%)
                </p>
              </div>
              <div className="flex w-full sm:w-64 items-center gap-3">
                <input
                  id="settings-daily-xp-goal"
                  type="range"
                  min={10}
                  max={200}
                  step={10}
                  aria-label="Meta diária de XP nas configurações"
                  value={Math.min(200, Math.max(10, dailyGoalProgress.dailyGoal))}
                  onChange={(e) => onUpdateDailyXpGoal(Number(e.target.value))}
                  style={{
                    background: `linear-gradient(to right, var(--slider-fill) 0%, var(--slider-fill) ${Math.round(((Math.min(200, Math.max(10, dailyGoalProgress.dailyGoal)) - 10) / 190) * 100)}%, var(--slider-track) ${Math.round(((Math.min(200, Math.max(10, dailyGoalProgress.dailyGoal)) - 10) / 190) * 100)}%, var(--slider-track) 100%)`,
                  }}
                  className="xp-range-slider flex-1"
                />
                <span className="min-w-[74px] rounded-lg bg-[#EFE4D2] dark:bg-[#323232] px-2.5 py-1.5 text-center text-xs font-bold font-mono tabular-nums text-[#3B1E0E] dark:text-[#F3EFF5] whitespace-nowrap">
                  {dailyGoalProgress.dailyGoal} XP
                </span>
              </div>
            </div>

            {/* Setting 4: Reset Study Progress */}
            <div className="border-t border-[#EFE5D6] dark:border-[#2F2F2F] pt-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm font-semibold text-[#3B1E0E] dark:text-[#F3EFF5]">
                  Reiniciar progresso de estudos
                </p>

                <button
                  type="button"
                  data-testid="reset-progress-open-btn"
                  onClick={() => {
                    setResetChecked(false);
                    setResetModalOpen(true);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#FAC6B2] bg-[#FFEFE8] px-3.5 py-2 text-xs font-semibold text-[#C83D05] hover:bg-[#FFE1D4] dark:border-[#F66F97]/45 dark:bg-[#3A212B] dark:text-[#FF9EBE] dark:hover:bg-[#492936] transition-colors whitespace-nowrap self-start sm:self-auto"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reiniciar progresso
                </button>
              </div>
            </div>

            {/* Setting 5: Sign Out or Switch Account */}
            {(onSwitchAccount || onSignOutAccount) && (
              <div
                data-testid="account-session-actions"
                className="border-t border-[#EFE5D6] dark:border-[#2F2F2F] pt-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm font-semibold text-[#3B1E0E] dark:text-[#F3EFF5]">
                    Sair ou trocar de conta
                  </p>

                  <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                    {onSwitchAccount && (
                      <button
                        type="button"
                        disabled={authLoading}
                        data-testid="account-switch-btn"
                        onClick={() => void onSwitchAccount()}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E2D2BA] bg-[#FAF4EA] px-3.5 py-2 text-xs font-semibold text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#383838] dark:bg-[#323232] dark:text-[#F3EFF5] dark:hover:bg-[#3C3C3C] disabled:opacity-50 transition-colors whitespace-nowrap"
                      >
                        <ArrowLeftRight className="h-3.5 w-3.5 text-[#8B5D8E] dark:text-[#DFAFE4]" />
                        Trocar de conta
                      </button>
                    )}

                    {onSignOutAccount && (
                      <button
                        type="button"
                        disabled={authLoading}
                        data-testid="account-logout-btn"
                        onClick={() => void onSignOutAccount()}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#FAC6B2] bg-[#FFEFE8] px-3.5 py-2 text-xs font-semibold text-[#C83D05] hover:bg-[#FFE1D4] dark:border-[#F66F97]/45 dark:bg-[#3A212B] dark:text-[#FF9EBE] dark:hover:bg-[#492936] disabled:opacity-50 transition-colors whitespace-nowrap"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        {authUser ? 'Sair da conta' : 'Sair'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Double-Verification Modal for Resetting Study Progress */}
      {resetModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-progress-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#3B1E0E]/60 dark:bg-black/75 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#292929] p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="reset-progress-modal-title"
                  className="text-lg font-bold text-[#3B1E0E] dark:text-[#F3EFF5]"
                >
                  Reiniciar progresso?
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#6E4B35] dark:text-[#C4BAC9]">
                  Isso apagará seu XP, sequência e módulos concluídos.
                </p>
              </div>
              <button
                type="button"
                aria-label="Fechar confirmação"
                onClick={() => {
                  setResetModalOpen(false);
                  setResetChecked(false);
                }}
                className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl text-[#7D5D49] hover:bg-[#EFE4D2] hover:text-[#3B1E0E] dark:text-[#9E93A4] dark:hover:bg-[#323232] dark:hover:text-[#F3EFF5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <label className="flex items-start gap-2.5 rounded-xl border border-[#E2D2BA] bg-[#FAF4EA] p-3 text-xs font-medium text-[#3B1E0E] dark:border-[#383838] dark:bg-[#171717] dark:text-[#F3EFF5] cursor-pointer select-none">
              <input
                type="checkbox"
                data-testid="reset-progress-confirm-checkbox"
                checked={resetChecked}
                onChange={(e) => setResetChecked(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#FA500B] dark:accent-[#F66F97] shrink-0"
              />
              <span>Tenho certeza que quero zerar meu progresso de estudos.</span>
            </label>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setResetModalOpen(false);
                  setResetChecked(false);
                }}
                className="min-h-[40px] rounded-xl border border-[#E2D2BA] bg-[#FFFDF9] px-4 py-2 text-xs font-medium text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#383838] dark:bg-[#323232] dark:text-[#F3EFF5] dark:hover:bg-[#3C3C3C] transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!resetChecked}
                data-testid="reset-progress-confirm-btn"
                onClick={() => {
                  onResetProgress();
                  setResetModalOpen(false);
                  setResetChecked(false);
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#FA500B] px-4 py-2 text-xs font-bold text-white hover:bg-[#D84306] dark:bg-[#EE5B87] dark:hover:bg-[#F66F97] dark:hover:text-[#3B1E0E] disabled:opacity-40 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Confirmar reinício
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
