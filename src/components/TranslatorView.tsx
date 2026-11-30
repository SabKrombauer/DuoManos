import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Search,
  Volume2,
} from 'lucide-react';
import { LIBRAS_SIGNS } from '../data/librasSigns';
import {
  extractTranscriptFromResults,
  getSpeechRecognitionConstructor,
  getSpeechRecognitionErrorMessage,
  isSpeechRecognitionSupported,
  type SpeechRecognitionLike,
} from '../utils/speechRecognition';
import {
  parseVlibrasApiResponse,
  translateTextToLibras,
  type TranslationResult,
} from '../utils/vlibrasGloss';
import { VLibrasPlayer, type VLibrasAvatarId } from './VLibrasPlayer';

interface TranslatorViewProps {
  initialPhrase?: string;
  defaultAvatar?: VLibrasAvatarId;
  defaultSpeed?: 0.7 | 1 | 1.4;
}

const AVATARS: Array<{ id: VLibrasAvatarId; label: string }> = [
  { id: 'icaro', label: 'Ícaro' },
  { id: 'hosana', label: 'Hosana' },
  { id: 'guga', label: 'Guga' },
];

export const TranslatorView: React.FC<TranslatorViewProps> = ({
  initialPhrase = 'Olá, tudo bem?',
  defaultAvatar = 'icaro',
  defaultSpeed = 1,
}) => {
  const [query, setQuery] = useState(initialPhrase);
  const [translation, setTranslation] = useState<TranslationResult>(() =>
    translateTextToLibras(initialPhrase)
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [playFullPhrase, setPlayFullPhrase] = useState(true);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<0.7 | 1 | 1.4>(defaultSpeed);
  const [avatar, setAvatar] = useState<VLibrasAvatarId>(defaultAvatar);
  const [replayKey, setReplayKey] = useState(0);
  const [isLoadingApi, setIsLoadingApi] = useState(false);
  const [speechSupported] = useState(() => isSpeechRecognitionSupported());
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const voiceTranscriptRef = useRef<string>('');
  const voiceTranslatedRef = useRef<boolean>(false);

  useEffect(() => {
    setAvatar(defaultAvatar);
  }, [defaultAvatar]);

  useEffect(() => {
    setSpeed(defaultSpeed);
  }, [defaultSpeed]);

  const tokens = translation.tokens;
  const activeToken = tokens[activeIndex] || tokens[0];
  const activeSign = activeToken?.sign || LIBRAS_SIGNS.find((s) => s.id === 'ola')!;
  const playerGloss = playFullPhrase
    ? translation.glossSentence.replace(/\?/g, '').trim() || activeSign.gloss
    : activeToken?.gloss || activeSign.gloss;

  // Sync if navigated here with a new initialPhrase
  useEffect(() => {
    if (initialPhrase && initialPhrase !== query) {
      setQuery(initialPhrase);
      setTranslation(translateTextToLibras(initialPhrase));
      setActiveIndex(0);
      setPlayFullPhrase(true);
      setIsPlaying(true);
      setReplayKey((k) => k + 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPhrase]);

  const handleTranslate = useCallback(async (textToTranslate: string) => {
    const trimmed = textToTranslate.trim();
    if (!trimmed) return;

    const localResult = translateTextToLibras(trimmed);
    setTranslation(localResult);
    setActiveIndex(0);
    setPlayFullPhrase(true);
    setIsPlaying(true);
    setReplayKey((k) => k + 1);
    setIsLoadingApi(true);

    try {
      const res = await fetch(`/api/vlibras/translate?text=${encodeURIComponent(trimmed)}`);
      if (res.ok) {
        const data = (await res.json()) as { gloss?: string | null };
        const parsedGloss = parseVlibrasApiResponse(data.gloss);
        if (parsedGloss) {
          setTranslation(translateTextToLibras(trimmed, parsedGloss));
        }
      }
    } catch {
      // Keep local gloss translation cleanly
    } finally {
      setIsLoadingApi(false);
    }
  }, []);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, []);

  const handleToggleVoiceInput = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      return;
    }

    const SpeechRecognitionCtor = getSpeechRecognitionConstructor();
    if (!SpeechRecognitionCtor) {
      setVoiceError('Reconhecimento de voz indisponível neste navegador.');
      return;
    }

    setVoiceError(null);
    voiceTranscriptRef.current = '';
    voiceTranslatedRef.current = false;

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = 'pt-BR';
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event) => {
        const { transcript, isFinal } = extractTranscriptFromResults(event.results);
        if (!transcript) return;

        voiceTranscriptRef.current = transcript;
        setQuery(transcript);

        if (isFinal && !voiceTranslatedRef.current) {
          voiceTranslatedRef.current = true;
          void handleTranslate(transcript);
        }
      };

      recognition.onerror = (event) => {
        const message = getSpeechRecognitionErrorMessage(event.error);
        if (message) {
          setVoiceError(message);
        }
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
        const finalText = voiceTranscriptRef.current.trim();
        if (finalText && !voiceTranslatedRef.current) {
          voiceTranslatedRef.current = true;
          void handleTranslate(finalText);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      recognitionRef.current = null;
      setVoiceError('Não foi possível iniciar o microfone. Tente novamente.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setVoiceError(null);
    void handleTranslate(query);
  };

  const handleSpeakPortuguese = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(translation.sourceText);
    utterance.lang = 'pt-BR';
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  };

  return (
    <section aria-labelledby="translator-heading" className="space-y-4 sm:space-y-6">
      {/* Intro & Avatar Selector Header */}
      <div className="flex flex-col gap-3 sm:gap-4 desktop:flex-row desktop:items-end desktop:justify-between">
        <div className="max-w-2xl">
          <h1
            id="translator-heading"
            className="text-xl font-bold tracking-tight text-[#3B1E0E] dark:text-[#F3EFF5] sm:text-3xl [text-wrap:balance]"
          >
            Tradução de palavras e frases
          </h1>
          <p className="mt-1 hidden text-sm leading-relaxed text-[#6E4B35] dark:text-[#C4BAC9] sm:block">
            Digite ou fale uma palavra ou frase em português para traduzir para Libras.
          </p>
        </div>

        {/* Avatar Picker (Ícaro / Hosana / Guga) */}
        <div className="flex flex-col gap-1.5 desktop:items-end">
          <span
            id="translator-avatar-label"
            className="text-xs font-medium text-[#7D5D49] dark:text-[#C4BAC9]"
          >
            Troque seu avatar
          </span>
          <div
            className="grid w-full grid-cols-3 items-center gap-1 rounded-xl bg-[#EFE4D2] dark:bg-[#323232] p-1 sm:inline-flex sm:w-auto"
            role="group"
            aria-labelledby="translator-avatar-label"
          >
            {AVATARS.map((av) => {
              const active = avatar === av.id;
              return (
                <button
                  key={av.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setAvatar(av.id)}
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
      </div>

      {/* Main Translator Layout: 1) Input, 2) Avatar, 3) Libras Sequence */}
      <div className="grid grid-cols-1 gap-4 sm:gap-5 desktop:grid-cols-12 desktop:grid-rows-[auto_1fr] desktop:items-stretch">
        {/* 1. Input Card */}
        <div className="rounded-2xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#292929] p-4 sm:p-5 desktop:col-span-5 desktop:col-start-1 desktop:row-start-1">
          <form onSubmit={handleSubmit} className="space-y-3">
            <label
              htmlFor="translator-input"
              className="block text-sm font-semibold text-[#3B1E0E] dark:text-[#F3EFF5]"
            >
              Texto em português para traduzir
            </label>
            <div className="relative">
              <textarea
                id="translator-input"
                rows={2}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (voiceError) setVoiceError(null);
                }}
                placeholder="Ex.: Olá, tudo bem? Eu quero aprender Libras."
                className="w-full resize-none rounded-xl border border-[#E2D2BA] bg-[#FAF4EA] px-4 py-3 text-sm text-[#3B1E0E] placeholder:text-[#7D5D49] focus:border-[#8B5D8E] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#8B5D8E]/20 dark:border-[#4A4A4A] dark:bg-[#171717] dark:text-[#F3EFF5] dark:placeholder:text-[#9E93A4] dark:focus:border-[#C79AC9] dark:focus:bg-[#242424] dark:focus:ring-[#C79AC9]/20"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleToggleVoiceInput}
                disabled={!speechSupported}
                aria-pressed={isListening}
                aria-label={
                  !speechSupported
                    ? 'Reconhecimento de voz indisponível neste navegador'
                    : isListening
                      ? 'Parar reconhecimento de voz'
                      : 'Falar palavra ou frase em português'
                }
                title={
                  !speechSupported
                    ? 'Reconhecimento de voz indisponível neste navegador'
                    : isListening
                      ? 'Parar captação de voz'
                      : 'Falar em português para traduzir'
                }
                className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50 ${
                  isListening
                    ? 'border-[#8B5D8E] bg-[#8B5D8E] text-white hover:bg-[#7A4F7D]'
                    : 'border-[#E2D2BA] bg-[#FAF4EA] text-[#3B1E0E] hover:bg-[#EFE4D2] dark:border-[#4A4A4A] dark:bg-[#323232] dark:text-[#F3EFF5] dark:hover:bg-[#3C3C3C]'
                }`}
              >
                {isListening ? (
                  <>
                    <span className="h-2 w-2 rounded-full bg-[#F66F97] dark:bg-[#EAD3EC] animate-pulse" aria-hidden="true" />
                    <MicOff className="h-4 w-4" />
                    Ouvindo...
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4 text-[#8B5D8E] dark:text-[#DFAFE4]" />
                    Falar
                  </>
                )}
              </button>

              <button
                type="submit"
                disabled={!query.trim()}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#F66F97] px-5 py-2.5 text-sm font-bold text-[#3B1E0E] hover:bg-[#EE5B87] dark:bg-[#8B5D8E] dark:text-white dark:hover:bg-[#9D6DA0] disabled:cursor-not-allowed disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <Search className="h-4 w-4" />
                Traduzir para Libras
              </button>
            </div>

            {isListening && (
              <p
                role="status"
                aria-live="polite"
                className="rounded-xl border border-[#8B5D8E]/30 bg-[#8B5D8E]/10 dark:border-[#C79AC9]/35 dark:bg-[#8B5D8E]/25 px-3 py-2 text-xs font-medium text-[#3B1E0E] dark:text-[#F3EFF5]"
              >
                Fale a palavra ou frase em português. Toque em &ldquo;Ouvindo...&rdquo; para parar.
              </p>
            )}

            {!speechSupported && (
              <p className="text-xs text-[#6E4B35] dark:text-[#C4BAC9]">
                Seu navegador não suporta reconhecimento de voz. Digite o texto acima para traduzir.
              </p>
            )}

            {voiceError && (
              <p
                role="alert"
                className="rounded-xl border border-[#FA500B]/35 bg-[#FA500B]/10 dark:border-[#F66F97]/45 dark:bg-[#3A212B] px-3 py-2 text-xs font-medium text-[#8A2B04] dark:text-[#FFB3CC]"
              >
                {voiceError}
              </p>
            )}
          </form>
        </div>

        {/* 2. Embedded VLibras 3D Player Stage */}
        <div className="flex flex-col overflow-hidden rounded-2xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#292929] desktop:col-span-7 desktop:col-start-6 desktop:row-start-1 desktop:row-span-2">
          {/* Stage Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#EFE5D6] dark:border-[#2F2F2F] px-4 py-2.5 sm:px-5 sm:py-3.5">
            <div className="min-w-0">
              <p className="truncate text-base font-semibold text-[#3B1E0E] dark:text-[#F3EFF5]">
                {playFullPhrase
                  ? translation.glossSentence || activeSign.gloss
                  : `${activeToken?.gloss} — ${activeSign.word}`}
                {isLoadingApi && (
                  <span className="ml-2 text-xs font-medium text-[#8B5D8E] dark:text-[#DFAFE4]">
                    Sincronizando...
                  </span>
                )}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                aria-label={isPlaying ? 'Pausar sinalização' : 'Reproduzir sinalização'}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#F66F97] px-3.5 py-2 text-xs font-bold text-[#3B1E0E] hover:bg-[#EE5B87] dark:bg-[#8B5D8E] dark:text-white dark:hover:bg-[#9D6DA0] transition-colors whitespace-nowrap shrink-0"
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {isPlaying ? 'Pausar' : 'Reproduzir'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlayFullPhrase(true);
                  setIsPlaying(true);
                  setReplayKey((k) => k + 1);
                }}
                aria-label="Reiniciar sequência de sinais"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#E2D2BA] bg-[#FFFDF9] text-[#3B1E0E] hover:bg-[#F2E7D5] dark:border-[#383838] dark:bg-[#323232] dark:text-[#F3EFF5] dark:hover:bg-[#3C3C3C] transition-colors"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Embedded Official VLibras 3D Stage */}
          <div className="relative h-[220px] sm:h-[360px] desktop:h-[420px] bg-[#FFFDF9] dark:bg-[#292929]">
            <VLibrasPlayer
              gloss={playerGloss}
              isPlaying={isPlaying}
              speed={speed}
              avatar={avatar}
              replayKey={replayKey}
              title="Tradutor 3D VLibras"
            />
          </div>

          {/* Stage Footer: Speed & Speech Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EFE5D6] dark:border-[#2F2F2F] px-4 py-2.5 sm:px-5 sm:py-3">
            <div className="flex items-center gap-1.5" role="group" aria-label="Velocidade da animação">
              <span className="text-xs font-medium text-[#6E4B35] dark:text-[#C4BAC9] mr-1">Velocidade:</span>
              {([0.7, 1, 1.4] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setSpeed(spd)}
                  className={`min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-medium font-mono tabular-nums transition-colors ${
                    speed === spd
                      ? 'bg-[#8B5D8E] text-white'
                      : 'bg-[#EFE4D2] text-[#6E4B35] hover:bg-[#E5D7C0] dark:bg-[#323232] dark:text-[#C4BAC9] dark:hover:bg-[#3C3C3C]'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleSpeakPortuguese}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-[#3B1E0E] hover:bg-[#EFE4D2] dark:text-[#F3EFF5] dark:hover:bg-[#323232] transition-colors whitespace-nowrap"
            >
              <Volume2 className="h-4 w-4 text-[#FA500B] dark:text-[#F66F97]" />
              Ouvir frase em português
            </button>
          </div>
        </div>

        {/* 3. Gloss Timeline Card */}
        <div className="rounded-2xl border border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#292929] p-4 sm:p-5 space-y-4 desktop:col-span-5 desktop:col-start-1 desktop:row-start-2">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#3B1E0E] dark:text-[#F3EFF5]">
                Sequência em Libras
              </h2>
              <span className="text-xs font-mono text-[#7D5D49] dark:text-[#9E93A4]">
                {tokens.length} {tokens.length === 1 ? 'sinal' : 'sinais'}
              </span>
            </div>
            <p
              data-testid="gloss-sentence"
              className="mt-1.5 rounded-xl bg-[#FAF4EA] px-3.5 py-2.5 font-mono text-sm font-medium text-[#3B1E0E] border border-[#E2D2BA] dark:border-[#383838] dark:bg-[#171717] dark:text-[#F3EFF5]"
            >
              {translation.glossSentence || 'Digite uma frase acima para traduzir'}
            </p>
          </div>

          {/* Interactive Token Strip */}
          {tokens.length > 0 && (
            <div className="flex flex-wrap gap-1.5" role="list" aria-label="Sinais da frase">
              <button
                type="button"
                onClick={() => {
                  setPlayFullPhrase(true);
                  setIsPlaying(true);
                  setReplayKey((k) => k + 1);
                }}
                className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  playFullPhrase
                    ? 'bg-[#8B5D8E] text-white'
                    : 'bg-[#EFE4D2] text-[#6E4B35] hover:bg-[#E5D7C0] dark:bg-[#323232] dark:text-[#C4BAC9] dark:hover:bg-[#3C3C3C]'
                }`}
              >
                Frase completa
              </button>
              {tokens.map((tok, idx) => {
                const active = !playFullPhrase && idx === activeIndex;
                return (
                  <button
                    key={tok.id}
                    type="button"
                    onClick={() => {
                      setPlayFullPhrase(false);
                      setActiveIndex(idx);
                      setIsPlaying(true);
                      setReplayKey((k) => k + 1);
                    }}
                    className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#FEB860] text-[#3B1E0E] dark:bg-[#F66F97] dark:text-[#3B1E0E]'
                        : 'bg-[#EFE4D2] text-[#6E4B35] hover:bg-[#E5D7C0] dark:bg-[#323232] dark:text-[#C4BAC9] dark:hover:bg-[#3C3C3C]'
                    }`}
                  >
                    {tok.gloss}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
