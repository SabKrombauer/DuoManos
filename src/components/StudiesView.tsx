import React, { useEffect, useState } from 'react';
import { CheckCircle2, Flame, GraduationCap, Pause, Play, Repeat, RotateCcw, Search, Shuffle, Sparkles, Target } from 'lucide-react';
import {
  LEVEL_META,
  STUDY_MODULES,
  type LibrasSign,
  type StudyLevelId,
  type StudyModule,
} from '../data/librasSigns';
import {
  type DailyGoalProgress,
  type DayActivity,
  type LevelProgress,
  type UserLevelInfo,
} from '../utils/gamification';
import { LessonRunnerModal } from './LessonRunnerModal';
import { VLibrasPlayer } from './VLibrasPlayer';
import { XpProgressChart } from './XpProgressChart';

interface StudiesViewProps {
  userName: string;
  userLevelInfo: UserLevelInfo;
  wordOfTheDay: LibrasSign;
  isWordOfDayPracticed: boolean;
  practicedSignIds: string[];
  streak: number;
  xp: number;
  xpByDate: Record<string, number>;
  weeklyActivity: DayActivity[];
  levelProgress: LevelProgress[];
  overallProgress?: number;
  dailyGoalProgress: DailyGoalProgress;
  completedModuleIds: string[];
  accountDisplayName?: string | null;
  profilePhotoUrl?: string | null;
  onUpdateUserName?: (nextName: string) => boolean;
  onUpdateDailyXpGoal: (nextGoal: number) => void;
  onPracticeWordOfDay: (signId: string) => void;
  onCompleteModule: (moduleId: string, xpReward: number, signIds: string[]) => void;
  onTranslateWord?: (word: string) => void;
}

interface ActiveLessonSession {
  module: StudyModule;
  customSigns?: LibrasSign[];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const StudiesView: React.FC<StudiesViewProps> = ({
  userName,
  userLevelInfo,
  wordOfTheDay,
  isWordOfDayPracticed,
  practicedSignIds,
  streak,
  xp,
  xpByDate,
  weeklyActivity,
  levelProgress,
  dailyGoalProgress,
  completedModuleIds,
  profilePhotoUrl,
  onUpdateDailyXpGoal,
  onPracticeWordOfDay,
  onCompleteModule,
}) => {
  const [selectedLevel, setSelectedLevel] = useState<'all' | StudyLevelId>('all');
  const [activeSession, setActiveSession] = useState<ActiveLessonSession | null>(null);
  const [dailySign, setDailySign] = useState<LibrasSign>(wordOfTheDay);
  const [dailyIsPlaying, setDailyIsPlaying] = useState(true);
  const [dailyIsLooping, setDailyIsLooping] = useState(false);
  const [dailyReplayKey, setDailyReplayKey] = useState(0);
  const [photoLoadError, setPhotoLoadError] = useState(false);

  useEffect(() => {
    setPhotoLoadError(false);
  }, [profilePhotoUrl]);

  // Dynamic VLibras catalog practice builder state
  const [deckTopic, setDeckTopic] = useState('');
  const [deckLevel, setDeckLevel] = useState<StudyLevelId>('iniciante');
  const [isGeneratingDeck, setIsGeneratingDeck] = useState(false);
  const [deckError, setDeckError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadDailyVlibrasSign() {
      try {
        const res = await fetch('/api/vlibras/word-of-the-day');
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          sign?: LibrasSign;
        };
        if (!cancelled && data.sign) {
          setDailySign(data.sign);
        }
      } catch {
        // Keep deterministic local wordOfTheDay cleanly
      }
    }
    void loadDailyVlibrasSign();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (activeSession || !dailyIsPlaying || !dailyIsLooping) return;
    const timer = window.setInterval(() => {
      setDailyReplayKey((k) => k + 1);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [activeSession, dailyIsPlaying, dailyIsLooping, dailySign.gloss]);

  const handleStartDynamicDeck = async (level: StudyLevelId, topic = '') => {
    setIsGeneratingDeck(true);
    setDeckError(null);
    try {
      const seed = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
      const params = new URLSearchParams({
        level,
        topic: topic.trim(),
        seed,
        count: '5',
      });
      const res = await fetch(`/api/vlibras/study-deck?${params.toString()}`);
      if (!res.ok) throw new Error('Falha ao carregar lição');
      const data = (await res.json()) as {
        module: StudyModule;
        signs: LibrasSign[];
      };
      setActiveSession({
        module: data.module,
        customSigns: data.signs,
      });
    } catch {
      setDeckError('Não foi possível montar a prática dinâmica do acervo VLibras agora.');
    } finally {
      setIsGeneratingDeck(false);
    }
  };

  const isDailyPracticed =
    practicedSignIds.includes(dailySign.id) ||
    (dailySign.id === wordOfTheDay.id && isWordOfDayPracticed);

  const levelsToRender: StudyLevelId[] =
    selectedLevel === 'all' ? ['iniciante', 'intermediario', 'avancado'] : [selectedLevel];

  return (
    <section aria-labelledby="studies-heading" className="space-y-6 sm:space-y-8">
      {/* Header */}
      <div>
        <h1
          id="studies-heading"
          className="text-xl font-bold tracking-tight text-[#3B1E0E] dark:text-[#F3EFF5] sm:text-3xl [text-wrap:balance]"
        >
          Área de Estudos
        </h1>
      </div>

      {/* Gamification Row: Palavra do Dia + Sequência & Progresso */}
      <div className="grid grid-cols-1 gap-5 sm:gap-6 desktop:grid-cols-12 desktop:items-stretch">
        {/* Palavra do Dia (7 cols) */}
        <div className="flex flex-col overflow-hidden rounded-2xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#292929] desktop:col-span-7">
          <div className="grid grid-cols-1 sm:grid-cols-12 flex-1">
            <div className="relative h-52 sm:h-auto sm:min-h-[260px] sm:col-span-5 bg-[#FFFDF9] dark:bg-[#292929] border-b sm:border-b-0 sm:border-r border-[#EFE5D6] dark:border-[#2F2F2F]">
              {!activeSession ? (
                <VLibrasPlayer
                  gloss={dailySign.gloss}
                  isPlaying={dailyIsPlaying}
                  replayKey={dailyReplayKey}
                  title={`Palavra do dia: ${dailySign.word}`}
                />
              ) : (
                <div className="flex h-full items-center justify-center p-4 text-xs text-[#7D5D49] dark:text-[#9E93A4]">
                  Player pausado durante a lição
                </div>
              )}
            </div>
            <div className="flex flex-col justify-between p-5 sm:col-span-7">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#7D5D49] dark:text-[#9E93A4]">
                  <span className="font-semibold text-[#9B5707] dark:text-[#FF8EB2] flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5 text-[#FEB860] dark:text-[#F66F97]" />
                    Palavra do dia
                  </span>
                </div>

                <h2 className="mt-2 text-2xl font-bold text-[#3B1E0E] dark:text-[#F3EFF5]">
                  {dailySign.word}
                </h2>
              </div>

              <div className="mt-5 space-y-3 pt-3 border-t border-[#EFE5D6] dark:border-[#2F2F2F]">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDailyIsPlaying((p) => !p)}
                    aria-label={dailyIsPlaying ? 'Pausar palavra do dia' : 'Reproduzir palavra do dia'}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#F66F97] px-3.5 py-2 text-xs font-bold text-[#3B1E0E] hover:bg-[#EE5B87] dark:bg-[#8B5D8E] dark:text-white dark:hover:bg-[#9D6DA0] transition-colors whitespace-nowrap shrink-0"
                  >
                    {dailyIsPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {dailyIsPlaying ? 'Pausar' : 'Reproduzir'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDailyIsPlaying(true);
                      setDailyReplayKey((k) => k + 1);
                    }}
                    aria-label="Repetir palavra do dia"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E2D2BA] bg-[#FFFDF9] px-3.5 py-2 text-xs font-semibold text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#383838] dark:bg-[#323232] dark:text-[#F3EFF5] dark:hover:bg-[#3C3C3C] transition-colors whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Repetir
                  </button>

                  <button
                    type="button"
                    aria-pressed={dailyIsLooping}
                    aria-label={dailyIsLooping ? 'Desativar loop contínuo' : 'Ativar loop contínuo'}
                    onClick={() => setDailyIsLooping((l) => !l)}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      dailyIsLooping
                        ? 'bg-[#8B5D8E] text-white'
                        : 'border border-[#E2D2BA] bg-[#FFFDF9] text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#383838] dark:bg-[#323232] dark:text-[#F3EFF5] dark:hover:bg-[#3C3C3C]'
                    }`}
                  >
                    <Repeat className="h-3.5 w-3.5" />
                    Loop
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onPracticeWordOfDay(dailySign.id)}
                    className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-colors whitespace-nowrap ${
                      isDailyPracticed
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-200'
                        : 'bg-[#F66F97] text-[#3B1E0E] hover:bg-[#EE5B87] dark:bg-[#8B5D8E] dark:text-white dark:hover:bg-[#9D6DA0]'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {isDailyPracticed ? 'Praticada hoje' : 'Praticar Palavra do Dia'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sequência de Estudos, Nível & Progresso (5 cols) */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#292929] p-5 desktop:col-span-5">
          <div className="space-y-4">
            {/* Student Identity, Level & Single XP Counter */}
            <div className="border-b border-[#EFE5D6] dark:border-[#2F2F2F] pb-4 space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {profilePhotoUrl && !photoLoadError ? (
                    <img
                      src={profilePhotoUrl}
                      alt={`Foto de perfil de ${userName}`}
                      referrerPolicy="no-referrer"
                      onError={() => setPhotoLoadError(true)}
                      className="h-10 w-10 shrink-0 rounded-xl object-cover border border-[#E2D2BA] dark:border-[#383838]"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FEB860] dark:bg-[#F66F97] font-display text-sm font-bold text-[#3B1E0E] ring-1 ring-[#3B1E0E]/15 dark:ring-[#FF9EBE]/30"
                    >
                      {getInitials(userName)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p
                      data-testid="user-profile-name"
                      className="truncate text-sm font-bold text-[#3B1E0E] dark:text-[#F3EFF5]"
                    >
                      {userName}
                    </p>
                    <p
                      data-testid="user-profile-level"
                      className="flex items-center gap-1 text-xs font-medium text-[#7D5D49] dark:text-[#C4BAC9] truncate"
                    >
                      <GraduationCap className="h-3.5 w-3.5 shrink-0 text-[#8B5D8E] dark:text-[#DFAFE4]" />
                      <span className="truncate">{userLevelInfo.title}</span>
                    </p>
                  </div>
                </div>

                <div
                  data-testid="user-profile-xp"
                  className="flex items-center gap-1.5 shrink-0 text-[#9B5707] dark:text-[#FF8EB2]"
                >
                  <Flame className="h-5 w-5 text-[#FA500B] dark:text-[#F66F97]" />
                  <span className="text-base font-bold font-mono tabular-nums">{xp} XP</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EFE4D2] dark:bg-[#323232]">
                  <div
                    className="h-full bg-[#F66F97] dark:bg-[#B377B8] transition-all duration-300"
                    style={{ width: `${userLevelInfo.progressPercentage}%` }}
                  />
                </div>
                <span className="text-[11px] font-mono tabular-nums text-[#7D5D49] dark:text-[#9E93A4] whitespace-nowrap">
                  {userLevelInfo.nextLevelXp !== null
                    ? `${xp}/${userLevelInfo.nextLevelXp} XP`
                    : 'Nível máximo'}
                </span>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[#7D5D49] dark:text-[#9E93A4]">Sequência de estudos</p>
              <div className="mt-1 flex items-baseline gap-2">
                <span
                  data-testid="study-streak-value"
                  className="text-3xl font-bold font-mono tabular-nums text-[#3B1E0E] dark:text-[#F3EFF5]"
                >
                  {streak}
                </span>
                <span className="text-sm font-medium text-[#6E4B35] dark:text-[#C4BAC9]">
                  {streak === 1 ? 'dia consecutivo' : 'dias consecutivos'}
                </span>
              </div>
            </div>

            {/* 7-day Streak Grid */}
            <div>
              <p className="text-xs text-[#7D5D49] dark:text-[#9E93A4] mb-2">Últimos 7 dias</p>
              <div className="grid grid-cols-7 gap-1.5">
                {weeklyActivity.map((day) => (
                  <div
                    key={day.dateStr}
                    className={`flex flex-col items-center justify-center rounded-xl border py-2 text-xs ${
                      day.active
                        ? 'border-[#FEB860] bg-[#FFF3DF] text-[#3B1E0E] dark:border-[#F66F97]/60 dark:bg-[#3A212B] dark:text-[#FF9EBE] font-semibold'
                        : day.isToday
                          ? 'border-[#D5C3AA] bg-[#EFE4D2] text-[#3B1E0E] dark:border-[#4A4A4A] dark:bg-[#323232] dark:text-[#F3EFF5]'
                          : 'border-[#EFE5D6] bg-[#FFFDF9] text-[#7D5D49] dark:border-[#2F2F2F] dark:bg-[#171717] dark:text-[#9E93A4]'
                    }`}
                  >
                    <span className="text-[11px]">{day.dayShort}</span>
                    <span className="mt-1 text-xs">{day.active ? '●' : '○'}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Daily XP Goal Selector & Visual Progress */}
          <div className="mt-5 border-t border-[#EFE5D6] dark:border-[#2F2F2F] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label
                htmlFor="daily-xp-goal-select"
                className="text-xs font-medium text-[#3B1E0E] dark:text-[#F3EFF5] flex items-center gap-1.5"
              >
                <Target className="h-4 w-4 text-[#FA500B] dark:text-[#F66F97]" />
                Meta diária de XP
              </label>
              <div className="flex items-center gap-2.5 w-full sm:w-52">
                <input
                  id="daily-xp-goal-select"
                  type="range"
                  min={10}
                  max={200}
                  step={10}
                  aria-label="Definir meta diária de XP"
                  value={Math.min(200, Math.max(10, dailyGoalProgress.dailyGoal))}
                  onChange={(e) => onUpdateDailyXpGoal(Number(e.target.value))}
                  style={{
                    background: `linear-gradient(to right, var(--slider-fill) 0%, var(--slider-fill) ${Math.round(((Math.min(200, Math.max(10, dailyGoalProgress.dailyGoal)) - 10) / 190) * 100)}%, var(--slider-track) ${Math.round(((Math.min(200, Math.max(10, dailyGoalProgress.dailyGoal)) - 10) / 190) * 100)}%, var(--slider-track) 100%)`,
                  }}
                  className="xp-range-slider flex-1"
                />
                <span className="min-w-[60px] rounded-lg bg-[#EFE4D2] dark:bg-[#323232] px-2 py-1 text-center text-xs font-bold font-mono tabular-nums text-[#3B1E0E] dark:text-[#F3EFF5] whitespace-nowrap">
                  {dailyGoalProgress.dailyGoal} XP
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs mb-1.5">
              <span
                data-testid="daily-goal-status"
                className={`font-medium flex items-center gap-1 ${
                  dailyGoalProgress.reached
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-[#6E4B35] dark:text-[#C4BAC9]'
                }`}
              >
                {dailyGoalProgress.reached ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Meta diária atingida!
                  </>
                ) : (
                  `Faltam ${dailyGoalProgress.remainingXp} XP hoje`
                )}
              </span>
              <span
                data-testid="daily-goal-values"
                className="font-mono font-semibold tabular-nums text-[#3B1E0E] dark:text-[#F3EFF5]"
              >
                {dailyGoalProgress.todayXp}/{dailyGoalProgress.dailyGoal} XP ({dailyGoalProgress.percentage}%)
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="Progresso da meta diária de XP"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={dailyGoalProgress.percentage}
              className="h-2.5 w-full overflow-hidden rounded-full bg-[#EFE4D2] dark:bg-[#323232]"
            >
              <div
                data-testid="daily-goal-progress-bar"
                className={`h-full transition-all duration-300 ${
                  dailyGoalProgress.reached ? 'bg-emerald-600 dark:bg-emerald-500' : 'bg-[#F66F97] dark:bg-[#B383B7]'
                }`}
                style={{ width: `${dailyGoalProgress.percentage}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Cumulative XP Learning Curve (Recharts) */}
      <XpProgressChart xpByDate={xpByDate} totalXp={xp} />

      {/* Dynamic Practice Generator over the Full 23,403-Sign VLibras Catalog */}
      <div className="rounded-2xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#292929] p-5">
        <div className="flex flex-col gap-4 desktop:flex-row desktop:items-end desktop:justify-between">
          <div className="max-w-xl">
            <h2 className="text-lg font-bold text-[#3B1E0E] dark:text-[#F3EFF5]">
              Teste seu conhecimento
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#6E4B35] dark:text-[#C4BAC9]">
              Escolha um tema ou nível para praticar sinais.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleStartDynamicDeck(deckLevel, deckTopic);
            }}
            className="flex flex-col gap-2 sm:flex-row sm:items-center"
          >
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D5D49] dark:text-[#9E93A4]" />
              <input
                type="text"
                aria-label="Tema opcional para quiz"
                value={deckTopic}
                onChange={(e) => setDeckTopic(e.target.value)}
                placeholder="Tema (ex.: escola, saúde)..."
                className="min-h-[44px] w-full sm:w-52 rounded-xl border border-[#E2D2BA] bg-[#FAF4EA] pl-9 pr-3 text-sm text-[#3B1E0E] placeholder:text-[#7D5D49] focus:border-[#8B5D8E] focus:bg-[#FFFDF9] focus:outline-none dark:border-[#4A4A4A] dark:bg-[#171717] dark:text-[#F3EFF5] dark:placeholder:text-[#9E93A4] dark:focus:border-[#C79AC9] dark:focus:bg-[#242424]"
              />
            </div>

            <select
              aria-label="Nível do quiz"
              value={deckLevel}
              onChange={(e) => setDeckLevel(e.target.value as StudyLevelId)}
              className="min-h-[44px] rounded-xl border border-[#E2D2BA] bg-[#FFFDF9] px-3 text-sm text-[#3B1E0E] focus:border-[#8B5D8E] focus:outline-none dark:border-[#4A4A4A] dark:bg-[#171717] dark:text-[#F3EFF5] dark:focus:border-[#C79AC9]"
            >
              <option value="iniciante">Iniciante</option>
              <option value="intermediario">Intermediário</option>
              <option value="avancado">Avançado</option>
            </select>

            <button
              type="submit"
              disabled={isGeneratingDeck}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#F66F97] px-4 py-2 text-sm font-bold text-[#3B1E0E] hover:bg-[#EE5B87] dark:bg-[#8B5D8E] dark:text-white dark:hover:bg-[#9D6DA0] disabled:opacity-50 whitespace-nowrap"
            >
              <Shuffle className="h-4 w-4" />
              {isGeneratingDeck ? 'Gerando quiz...' : 'Gerar quiz'}
            </button>
          </form>
        </div>

        {deckError && (
          <p className="mt-3 text-xs font-medium text-rose-700 dark:text-[#FF8EB2]">{deckError}</p>
        )}
      </div>

      {/* Level Filter Segmented Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2D2BA] dark:border-[#383838] pb-4">
        <div
          className="flex w-full items-center gap-1 overflow-x-auto rounded-xl bg-[#EFE4D2] dark:bg-[#323232] p-1 sm:inline-flex sm:w-auto scrollbar-thin"
          role="tablist"
          aria-label="Filtrar módulos por nível"
        >
          {(
            [
              { id: 'all', label: 'Todos os níveis' },
              { id: 'iniciante', label: 'Iniciante' },
              { id: 'intermediario', label: 'Intermediário' },
              { id: 'avancado', label: 'Avançado' },
            ] as const
          ).map((tab) => {
            const active = selectedLevel === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedLevel(tab.id)}
                className={`min-h-[40px] rounded-lg px-4 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#FFFDF9] text-[#3B1E0E] shadow-xs ring-1 ring-[#E2D2BA] dark:bg-[#292929] dark:text-[#F3EFF5] dark:ring-[#4A4A4A]'
                    : 'text-[#6E4B35] hover:text-[#3B1E0E] dark:text-[#C4BAC9] dark:hover:text-[#F3EFF5]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Study Phases by Level */}
      <div className="space-y-10">
        {levelsToRender.map((lvlId) => {
          const meta = LEVEL_META[lvlId];
          const lvlProg = levelProgress.find((p) => p.level === lvlId);
          const modules = STUDY_MODULES.filter((m) => m.level === lvlId);

          return (
            <div key={lvlId} className="space-y-4">
              {/* Level Banner */}
              <div className="overflow-hidden rounded-2xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#292929] p-5">
                <div className="flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#7D5D49] dark:text-[#9E93A4]">
                      <span>Fase de aprendizado</span>
                      <span className="font-mono tabular-nums font-medium text-[#3B1E0E] dark:text-[#F3EFF5]">
                        {lvlProg?.completedModules ?? 0}/{lvlProg?.totalModules ?? modules.length} concluídos ({lvlProg?.percentage ?? 0}%)
                      </span>
                    </div>
                    <h3 className="mt-1 text-xl font-bold text-[#3B1E0E] dark:text-[#F3EFF5]">{meta.label}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#6E4B35] dark:text-[#C4BAC9]">{meta.longDesc}</p>
                  </div>

                  <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EFE4D2] dark:bg-[#323232]">
                      <div
                        className={`h-full transition-all duration-300 ${
                          lvlId === 'iniciante'
                            ? 'bg-[#F66F97] dark:bg-[#B377B8]'
                            : lvlId === 'intermediario'
                              ? 'bg-[#8B5D8E] dark:bg-[#DFAFE4]'
                              : 'bg-[#FEB860] dark:bg-[#F66F97]'
                        }`}
                        style={{
                          width: `${lvlProg?.percentage ?? 0}%`,
                        }}
                      />
                    </div>
                    <button
                      type="button"
                      disabled={isGeneratingDeck}
                      onClick={() => void handleStartDynamicDeck(lvlId)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E2D2BA] bg-[#FAF4EA] px-3.5 py-1.5 text-xs font-semibold text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#5D3761] dark:bg-[#332236] dark:text-[#F4DFF6] dark:hover:bg-[#442D48] whitespace-nowrap shrink-0"
                    >
                      <Shuffle className="h-3.5 w-3.5 text-[#8B5D8E] dark:text-[#DFAFE4]" />
                      Gerar desafio
                    </button>
                  </div>
                </div>
              </div>

              {/* Modules Grid */}
              <div className="grid grid-cols-1 gap-4 desktop:grid-cols-2">
                {modules.map((mod) => {
                  const isCompleted = completedModuleIds.includes(mod.id);
                  return (
                    <div
                      key={mod.id}
                      className="flex flex-col justify-between rounded-2xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#292929] p-5 transition-colors hover:border-[#D5C3AA] dark:hover:border-[#4A4A4A]"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-[#7D5D49] dark:text-[#9E93A4]">
                          <span>
                            {mod.durationMinutes} min · {mod.signIds.length} sinais · +{mod.xpReward} XP
                          </span>
                          {isCompleted && (
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Concluído
                            </span>
                          )}
                        </div>
                        <h4 className="mt-2 text-base font-bold text-[#3B1E0E] dark:text-[#F3EFF5]">{mod.title}</h4>
                        <p className="mt-1 text-sm text-[#6E4B35] dark:text-[#C4BAC9]">{mod.subtitle}</p>
                      </div>

                      <div className="mt-5 flex items-center justify-end border-t border-[#EFE5D6] dark:border-[#2F2F2F] pt-3.5">
                        <button
                          type="button"
                          onClick={() => setActiveSession({ module: mod })}
                          className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                            isCompleted
                              ? 'border border-[#E2D2BA] bg-[#FFFDF9] text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#4A4A4A] dark:bg-[#323232] dark:text-[#F3EFF5] dark:hover:bg-[#3C3C3C]'
                              : 'bg-[#F66F97] text-[#3B1E0E] hover:bg-[#EE5B87] dark:bg-[#8B5D8E] dark:text-white dark:hover:bg-[#9D6DA0]'
                          }`}
                        >
                          <Play className="h-3.5 w-3.5" />
                          {isCompleted ? 'Revisar lição' : 'Iniciar lição'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Lesson Runner Modal */}
      {activeSession && (
        <LessonRunnerModal
          module={activeSession.module}
          customSigns={activeSession.customSigns}
          onClose={() => setActiveSession(null)}
          onComplete={onCompleteModule}
        />
      )}
    </section>
  );
};
