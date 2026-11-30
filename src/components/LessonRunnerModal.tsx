import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Pause, Play, Repeat, RotateCcw, Trophy, X } from 'lucide-react';
import { LIBRAS_SIGNS, type LibrasSign, type StudyModule } from '../data/librasSigns';
import { VLibrasPlayer } from './VLibrasPlayer';

interface LessonRunnerModalProps {
  module: StudyModule;
  customSigns?: LibrasSign[];
  onClose: () => void;
  onComplete: (moduleId: string, xpReward: number, signIds: string[]) => void;
}

export const LessonRunnerModal: React.FC<LessonRunnerModalProps> = ({
  module,
  customSigns,
  onClose,
  onComplete,
}) => {
  const signLookup = useMemo(() => {
    const map = new Map<string, LibrasSign>();
    for (const s of LIBRAS_SIGNS) map.set(s.id, s);
    if (customSigns) {
      for (const s of customSigns) map.set(s.id, s);
    }
    return map;
  }, [customSigns]);

  const signs = useMemo(
    () =>
      module.signIds
        .map((id) => signLookup.get(id))
        .filter((s): s is LibrasSign => Boolean(s)),
    [module.signIds, signLookup]
  );

  const [phase, setPhase] = useState<'learn' | 'quiz' | 'done'>('learn');
  const [signIdx, setSignIdx] = useState(0);
  const [quizIdx, setQuizIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isLooping, setIsLooping] = useState(true);
  const [replayKey, setReplayKey] = useState(0);

  const currentSign = signs[signIdx] || LIBRAS_SIGNS[0];
  const currentQuiz = module.quizzes[quizIdx];
  const quizTargetSign = currentQuiz?.targetSignId
    ? signLookup.get(currentQuiz.targetSignId) || null
    : null;

  useEffect(() => {
    setIsPlaying(true);
    setReplayKey((k) => k + 1);
  }, [phase, signIdx, quizIdx]);

  useEffect(() => {
    const hasPlayer = phase === 'learn' || (phase === 'quiz' && Boolean(quizTargetSign));
    if (!hasPlayer || !isPlaying || !isLooping) return;
    const timer = window.setInterval(() => {
      setReplayKey((k) => k + 1);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [phase, quizTargetSign, isPlaying, isLooping, signIdx, quizIdx]);

  const renderPlaybackControls = () => (
    <div className="flex flex-wrap items-center gap-1.5 border-t border-[#EFE5D6] dark:border-[#2F2F2F] bg-[#FFFDF9] dark:bg-[#292929] px-3 py-2">
      <button
        type="button"
        onClick={() => setIsPlaying((p) => !p)}
        aria-label={isPlaying ? 'Pausar sinalização' : 'Reproduzir sinalização'}
        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#F66F97] px-3 py-1.5 text-xs font-bold text-[#3B1E0E] hover:bg-[#EE5B87] dark:bg-[#8B5D8E] dark:text-white dark:hover:bg-[#9D6DA0] transition-colors whitespace-nowrap shrink-0"
      >
        {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        {isPlaying ? 'Pausar' : 'Reproduzir'}
      </button>

      <button
        type="button"
        onClick={() => {
          setIsPlaying(true);
          setReplayKey((k) => k + 1);
        }}
        aria-label="Repetir sinal"
        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E2D2BA] bg-[#FFFDF9] px-3 py-1.5 text-xs font-semibold text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#383838] dark:bg-[#323232] dark:text-[#F3EFF5] dark:hover:bg-[#3C3C3C] transition-colors whitespace-nowrap shrink-0"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Repetir
      </button>

      <button
        type="button"
        aria-pressed={isLooping}
        aria-label={isLooping ? 'Desativar loop contínuo' : 'Ativar loop contínuo'}
        onClick={() => setIsLooping((l) => !l)}
        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
          isLooping
            ? 'bg-[#8B5D8E] text-white'
            : 'border border-[#E2D2BA] bg-[#FFFDF9] text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#383838] dark:bg-[#323232] dark:text-[#F3EFF5] dark:hover:bg-[#3C3C3C]'
        }`}
      >
        <Repeat className="h-3.5 w-3.5" />
        Loop
      </button>
    </div>
  );

  const handleNextLearn = () => {
    if (signIdx < signs.length - 1) {
      setSignIdx((i) => i + 1);
    } else if (module.quizzes.length > 0) {
      setPhase('quiz');
      setQuizIdx(0);
    } else {
      finishLesson();
    }
  };

  const handleConfirmQuiz = () => {
    if (!selectedOption || !currentQuiz) return;
    if (selectedOption === currentQuiz.correctAnswer) {
      setCorrectCount((c) => c + 1);
    }
    setIsConfirmed(true);
  };

  const handleNextQuiz = () => {
    if (quizIdx < module.quizzes.length - 1) {
      setQuizIdx((i) => i + 1);
      setSelectedOption(null);
      setIsConfirmed(false);
    } else {
      finishLesson();
    }
  };

  const finishLesson = () => {
    setPhase('done');
    onComplete(module.id, module.xpReward, module.signIds);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lesson-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#3B1E0E]/60 dark:bg-black/75 p-3 sm:p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[95vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#292929] shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#EFE5D6] dark:border-[#2F2F2F] px-5 py-3.5 sm:px-6 sm:py-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#8B5D8E] dark:text-[#C79AC9]">
              {phase === 'learn'
                ? `Estudo visual · Sinal ${signIdx + 1} de ${signs.length}`
                : phase === 'quiz'
                  ? `Prática · Questão ${quizIdx + 1} de ${module.quizzes.length}`
                  : 'Módulo concluído'}
            </p>
            <h2 id="lesson-modal-title" className="truncate text-lg font-bold text-[#3B1E0E] dark:text-[#F3EFF5]">
              {module.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar lição"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#7D5D49] hover:bg-[#EFE4D2] hover:text-[#3B1E0E] dark:text-[#9E93A4] dark:hover:bg-[#323232] dark:hover:text-[#F3EFF5]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="h-1.5 w-full bg-[#EFE4D2] dark:bg-[#323232]">
          <div
            className="h-full bg-[#F66F97] dark:bg-[#B383B7] transition-all duration-300"
            style={{
              width:
                phase === 'done'
                  ? '100%'
                  : phase === 'learn'
                    ? `${Math.round(((signIdx + 1) / (signs.length + module.quizzes.length)) * 100)}%`
                    : `${Math.round(((signs.length + quizIdx + 1) / (signs.length + module.quizzes.length)) * 100)}%`,
            }}
          />
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {phase === 'learn' && currentSign && (
            <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-12 md:items-center">
              <div className="overflow-hidden rounded-2xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#171717] md:col-span-6">
                <div className="h-52 sm:h-64 md:h-72">
                  <VLibrasPlayer
                    gloss={currentSign.gloss}
                    isPlaying={isPlaying}
                    replayKey={replayKey}
                    title={`Sinal ${currentSign.word}`}
                  />
                </div>
                {renderPlaybackControls()}
              </div>

              <div className="space-y-3 sm:space-y-4 md:col-span-6">
                <div>
                  <span className="text-xs font-mono text-[#7D5D49] dark:text-[#9E93A4]">{currentSign.gloss}</span>
                  <h3 className="text-2xl font-bold text-[#3B1E0E] dark:text-[#F3EFF5]">{currentSign.word}</h3>
                </div>
              </div>
            </div>
          )}

          {phase === 'quiz' && currentQuiz && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-5 md:grid-cols-12 md:items-start">
                {quizTargetSign && (
                  <div className="overflow-hidden rounded-2xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#171717] md:col-span-5">
                    <div className="h-56">
                      <VLibrasPlayer
                        gloss={quizTargetSign.gloss}
                        isPlaying={isPlaying}
                        replayKey={replayKey}
                        title={`Questão: ${quizTargetSign.word}`}
                      />
                    </div>
                    {renderPlaybackControls()}
                  </div>
                )}

                <div className={quizTargetSign ? 'md:col-span-7 space-y-4' : 'md:col-span-12 space-y-4'}>
                  <h3 className="text-lg font-semibold text-[#3B1E0E] dark:text-[#F3EFF5]">
                    {currentQuiz.prompt}
                  </h3>

                  <div className="space-y-2.5" role="radiogroup" aria-label="Alternativas da questão">
                    {currentQuiz.options.map((option) => {
                      const isSelected = selectedOption === option;
                      const isCorrect = option === currentQuiz.correctAnswer;
                      let btnStyle =
                        'border-[#E2D2BA] bg-[#FFFDF9] text-[#3B1E0E] hover:bg-[#FAF4EA] dark:border-[#383838] dark:bg-[#171717] dark:text-[#F3EFF5] dark:hover:bg-[#323232]';
                      if (isConfirmed) {
                        if (isCorrect) {
                          btnStyle =
                            'border-emerald-600 bg-emerald-50 text-emerald-900 font-semibold dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-200';
                        } else if (isSelected) {
                          btnStyle =
                            'border-rose-500 bg-rose-50 text-rose-900 dark:border-[#F66F97] dark:bg-[#3A212B] dark:text-[#FFB3CC]';
                        }
                      } else if (isSelected) {
                        btnStyle =
                          'border-[#8B5D8E] bg-[#F4ECF5] text-[#5F3A63] font-semibold dark:border-[#DFAFE4] dark:bg-[#4E2C53] dark:text-[#F4DFF6]';
                      }

                      return (
                        <button
                          key={option}
                          type="button"
                          disabled={isConfirmed}
                          onClick={() => setSelectedOption(option)}
                          className={`flex min-h-[46px] w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition-colors ${btnStyle}`}
                        >
                          <span>{option}</span>
                          {isConfirmed && isCorrect && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {isConfirmed && (
                    <div className="rounded-xl border border-[#E2D2BA] bg-[#FAF4EA] dark:border-[#383838] dark:bg-[#171717] p-3.5 text-xs leading-relaxed text-[#6E4B35] dark:text-[#C4BAC9]">
                      <strong className="font-semibold text-[#3B1E0E] dark:text-[#F3EFF5]">
                        {selectedOption === currentQuiz.correctAnswer
                          ? 'Correto! '
                          : 'Explicação: '}
                      </strong>
                      {currentQuiz.explanation}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {phase === 'done' && (
            <div className="py-6 text-center space-y-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FFF3DF] text-[#9B5707] dark:bg-[#3A212B] dark:text-[#F66F97]">
                <Trophy className="h-8 w-8" />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-[#3B1E0E] dark:text-[#F3EFF5]">
                  Lição concluída com sucesso!
                </h3>
                <p className="mt-1 text-sm text-[#6E4B35] dark:text-[#C4BAC9]">
                  Você praticou {signs.length} sinais e acertou {correctCount} de {module.quizzes.length} questões.
                </p>
              </div>
              <div className="mx-auto flex max-w-sm justify-center gap-6 border-y border-[#EFE5D6] dark:border-[#2F2F2F] py-4 text-sm">
                <div>
                  <p className="text-xs text-[#7D5D49] dark:text-[#9E93A4]">Recompensa</p>
                  <p className="font-bold font-mono tabular-nums text-[#8B5D8E] dark:text-[#DFAFE4]">
                    +{module.xpReward} XP
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#7D5D49] dark:text-[#9E93A4]">Frequência</p>
                  <p className="font-bold text-[#3B1E0E] dark:text-[#F3EFF5]">Dia registrado</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-[#EFE5D6] dark:border-[#2F2F2F] px-5 py-3.5 sm:px-6 sm:py-4 bg-[#FAF4EA] dark:bg-[#171717]">
          {phase === 'learn' && (
            <>
              <button
                type="button"
                disabled={signIdx === 0}
                onClick={() => setSignIdx((i) => Math.max(0, i - 1))}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2D2BA] bg-[#FFFDF9] px-4 py-2 text-sm font-medium text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#4A4A4A] dark:bg-[#323232] dark:text-[#F3EFF5] dark:hover:bg-[#3C3C3C] disabled:opacity-40 whitespace-nowrap"
              >
                <ArrowLeft className="h-4 w-4" />
                Anterior
              </button>
              <button
                type="button"
                onClick={handleNextLearn}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#F66F97] px-5 py-2 text-sm font-bold text-[#3B1E0E] hover:bg-[#EE5B87] dark:bg-[#8B5D8E] dark:text-white dark:hover:bg-[#9D6DA0] whitespace-nowrap"
              >
                {signIdx < signs.length - 1 ? 'Próximo sinal' : 'Ir para o quiz'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </>
          )}

          {phase === 'quiz' && (
            <>
              {!isConfirmed ? (
                <button
                  type="button"
                  disabled={!selectedOption}
                  onClick={handleConfirmQuiz}
                  className="ml-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#F66F97] px-5 py-2 text-sm font-bold text-[#3B1E0E] hover:bg-[#EE5B87] dark:bg-[#8B5D8E] dark:text-white dark:hover:bg-[#9D6DA0] disabled:opacity-40 whitespace-nowrap shrink-0"
                >
                  Confirmar resposta
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleNextQuiz}
                  className="ml-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#F66F97] px-5 py-2 text-sm font-bold text-[#3B1E0E] hover:bg-[#EE5B87] dark:bg-[#8B5D8E] dark:text-white dark:hover:bg-[#9D6DA0] whitespace-nowrap shrink-0"
                >
                  {quizIdx < module.quizzes.length - 1 ? 'Próxima questão' : 'Concluir lição'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </>
          )}

          {phase === 'done' && (
            <button
              type="button"
              onClick={onClose}
              className="ml-auto inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#F66F97] px-6 py-2 text-sm font-bold text-[#3B1E0E] hover:bg-[#EE5B87] dark:bg-[#8B5D8E] dark:text-white dark:hover:bg-[#9D6DA0]"
            >
              Voltar para Área de Estudos
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
