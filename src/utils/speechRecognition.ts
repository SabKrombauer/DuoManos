export interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence?: number;
}

export interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

export interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

export interface SpeechRecognitionEventLike {
  resultIndex?: number;
  results: SpeechRecognitionResultListLike;
}

export interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

interface WindowWithSpeech {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

export function getSpeechRecognitionConstructor(
  win: WindowWithSpeech | undefined = typeof window !== 'undefined'
    ? (window as unknown as WindowWithSpeech)
    : undefined
): SpeechRecognitionConstructor | null {
  if (!win) return null;
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported(
  win: WindowWithSpeech | undefined = typeof window !== 'undefined'
    ? (window as unknown as WindowWithSpeech)
    : undefined
): boolean {
  return getSpeechRecognitionConstructor(win) !== null;
}

export function extractTranscriptFromResults(
  results: SpeechRecognitionResultListLike
): { transcript: string; isFinal: boolean } {
  const parts: string[] = [];
  let hasFinal = false;

  for (let i = 0; i < results.length; i += 1) {
    const result = results[i];
    if (!result || result.length === 0) continue;
    const alt = result[0];
    if (alt?.transcript) {
      parts.push(alt.transcript.trim());
    }
    if (result.isFinal) {
      hasFinal = true;
    }
  }

  return {
    transcript: parts.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim(),
    isFinal: hasFinal,
  };
}

export function getSpeechRecognitionErrorMessage(errorCode: string): string | null {
  switch (errorCode) {
    case 'aborted':
      return null;
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Permissão do microfone negada. Libere o microfone nas configurações do navegador.';
    case 'no-speech':
      return 'Nenhuma fala detectada. Fale mais perto do microfone e tente novamente.';
    case 'audio-capture':
      return 'Nenhum microfone disponível foi encontrado neste dispositivo.';
    case 'network':
      return 'Erro de rede ao reconhecer a fala. Verifique sua conexão e tente novamente.';
    default:
      return 'Não foi possível concluir o reconhecimento de voz. Tente novamente.';
  }
}
