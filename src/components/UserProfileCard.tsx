import React, { useState } from 'react';
import { Check, Flame, GraduationCap, Pencil, X } from 'lucide-react';
import { sanitizeUserName, type UserLevelInfo } from '../utils/gamification';

interface UserProfileCardProps {
  userName: string;
  xp: number;
  levelInfo: UserLevelInfo;
  accountDisplayName?: string | null;
  profilePhotoUrl?: string | null;
  onUpdateUserName?: (nextName: string) => boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const UserProfileCard: React.FC<UserProfileCardProps> = ({
  userName,
  xp,
  levelInfo,
  accountDisplayName,
  profilePhotoUrl,
  onUpdateUserName,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draftName, setDraftName] = useState(userName);
  const [error, setError] = useState<string | null>(null);
  const [photoLoadError, setPhotoLoadError] = useState(false);

  const cleanAccountName = accountDisplayName ? sanitizeUserName(accountDisplayName) : null;
  const canUseAccountName = Boolean(cleanAccountName && cleanAccountName !== userName);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateUserName) return;
    const ok = onUpdateUserName(draftName);
    if (!ok) {
      setError('Informe um nome com pelo menos 2 caracteres.');
      return;
    }
    setError(null);
    setIsEditing(false);
  };

  return (
    <section
      aria-labelledby="user-profile-heading"
      className="rounded-2xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#292929] p-5"
    >
      <div className="flex flex-col gap-5 desktop:flex-row desktop:items-center desktop:justify-between">
        {/* Identity */}
        <div className="flex items-center gap-4 min-w-0 flex-1">
          {profilePhotoUrl && !photoLoadError ? (
            <img
              src={profilePhotoUrl}
              alt={`Foto de perfil de ${userName}`}
              referrerPolicy="no-referrer"
              onError={() => setPhotoLoadError(true)}
              className="h-12 w-12 shrink-0 rounded-xl object-cover border border-[#E2D2BA] dark:border-[#383838]"
            />
          ) : (
            <div
              aria-hidden="true"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FEB860] dark:bg-[#F66F97] font-display text-base font-bold text-[#3B1E0E] ring-1 ring-[#3B1E0E]/15 dark:ring-[#FF9EBE]/30"
            >
              {getInitials(userName)}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <p
              id="user-profile-heading"
              className="text-xs font-medium text-[#7D5D49] dark:text-[#9E93A4]"
            >
              Nome do estudante
            </p>

            {!isEditing ? (
              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                <h2
                  data-testid="user-profile-name"
                  className="text-lg font-bold tracking-tight text-[#3B1E0E] dark:text-[#F3EFF5] truncate max-w-xs sm:max-w-md"
                >
                  {userName}
                </h2>
                {onUpdateUserName && (
                  <button
                    type="button"
                    aria-label="Alterar nome do estudante"
                    onClick={() => {
                      setDraftName(userName === 'Estudante de Libras' ? '' : userName);
                      setError(null);
                      setIsEditing(true);
                    }}
                    className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-[#E2D2BA] bg-[#FAF4EA] px-2 py-0.5 text-[11px] font-medium text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#383838] dark:bg-[#323232] dark:text-[#F3EFF5] dark:hover:bg-[#3C3C3C] transition-colors"
                  >
                    <Pencil className="h-3 w-3" />
                    {userName === 'Estudante de Libras' ? 'Colocar nome' : 'Editar'}
                  </button>
                )}
              </div>
            ) : (
              <form onSubmit={handleSave} className="mt-1 space-y-2 max-w-md">
                <div className="flex items-center gap-1.5">
                  <label htmlFor="student-profile-name-input" className="sr-only">
                    Nome do estudante
                  </label>
                  <input
                    id="student-profile-name-input"
                    type="text"
                    maxLength={40}
                    autoFocus
                    placeholder="Digite seu nome"
                    value={draftName}
                    onChange={(e) => {
                      setDraftName(e.target.value);
                      if (error) setError(null);
                    }}
                    className="min-h-[38px] flex-1 min-w-0 rounded-xl border border-[#D5C3AA] bg-[#FAF4EA] px-3 text-sm text-[#3B1E0E] placeholder:text-[#7D5D49] focus:border-[#8B5D8E] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#8B5D8E]/20 dark:border-[#4A4A4A] dark:bg-[#171717] dark:text-[#F3EFF5] dark:placeholder:text-[#9E93A4] dark:focus:border-[#C79AC9]"
                  />
                  <button
                    type="submit"
                    aria-label="Salvar nome do estudante"
                    className="inline-flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-xl bg-[#F66F97] text-[#3B1E0E] hover:bg-[#EE5B87] dark:bg-[#8B5D8E] dark:text-white dark:hover:bg-[#9D6DA0]"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Cancelar edição do nome"
                    onClick={() => {
                      setError(null);
                      setIsEditing(false);
                    }}
                    className="inline-flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-xl border border-[#E2D2BA] bg-[#FFFDF9] text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#383838] dark:bg-[#323232] dark:text-[#F3EFF5] dark:hover:bg-[#3C3C3C]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {canUseAccountName && cleanAccountName && onUpdateUserName && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateUserName(cleanAccountName);
                      setError(null);
                      setIsEditing(false);
                    }}
                    className="text-[11px] font-semibold text-[#8B5D8E] dark:text-[#DFAFE4] hover:underline"
                  >
                    Usar nome da conta ({cleanAccountName})
                  </button>
                )}

                {error && (
                  <p role="alert" className="text-xs font-medium text-rose-700 dark:text-[#FF8EB2]">
                    {error}
                  </p>
                )}
              </form>
            )}
          </div>
        </div>

        {/* Accumulated XP & Current Level */}
        <div className="flex flex-col gap-4 border-t border-[#EFE5D6] dark:border-[#2F2F2F] pt-4 sm:flex-row sm:items-center sm:gap-8 desktop:border-t-0 desktop:border-l desktop:pl-8 desktop:pt-0">
          <div>
            <p className="text-xs text-[#7D5D49] dark:text-[#9E93A4]">XP acumulado</p>
            <p
              data-testid="user-profile-xp"
              className="mt-0.5 flex items-center gap-1.5 text-lg font-bold font-mono tabular-nums text-[#9B5707] dark:text-[#FF8EB2]"
            >
              <Flame className="h-4 w-4 text-[#FA500B] dark:text-[#F66F97]" />
              {xp} XP
            </p>
          </div>

          <div className="min-w-[210px]">
            <div className="flex items-center justify-between gap-3">
              <p
                data-testid="user-profile-level"
                className="flex items-center gap-1.5 text-sm font-semibold text-[#3B1E0E] dark:text-[#F3EFF5]"
              >
                <GraduationCap className="h-4 w-4 text-[#8B5D8E] dark:text-[#DFAFE4]" />
                {levelInfo.title}
              </p>
            </div>
            <div className="mt-1.5 flex items-center gap-2">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#EFE4D2] dark:bg-[#323232]">
                <div
                  className="h-full bg-[#F66F97] dark:bg-[#B377B8] transition-all duration-300"
                  style={{ width: `${levelInfo.progressPercentage}%` }}
                />
              </div>
              <span className="text-[11px] font-mono tabular-nums text-[#7D5D49] dark:text-[#9E93A4] whitespace-nowrap">
                {levelInfo.nextLevelXp !== null
                  ? `${xp}/${levelInfo.nextLevelXp} XP`
                  : 'Nível máximo'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
