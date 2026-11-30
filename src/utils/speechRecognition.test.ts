import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractTranscriptFromResults,
  getSpeechRecognitionConstructor,
  getSpeechRecognitionErrorMessage,
  isSpeechRecognitionSupported,
  type SpeechRecognitionConstructor,
} from './speechRecognition';

test('getSpeechRecognitionConstructor detects standard or webkit prefix', () => {
  const MockStandard = function () {} as unknown as SpeechRecognitionConstructor;
  const MockWebkit = function () {} as unknown as SpeechRecognitionConstructor;

  assert.equal(getSpeechRecognitionConstructor({ SpeechRecognition: MockStandard }), MockStandard);
  assert.equal(getSpeechRecognitionConstructor({ webkitSpeechRecognition: MockWebkit }), MockWebkit);
  assert.equal(getSpeechRecognitionConstructor({}), null);
  assert.equal(isSpeechRecognitionSupported({}), false);
  assert.equal(isSpeechRecognitionSupported({ webkitSpeechRecognition: MockWebkit }), true);
});

test('extractTranscriptFromResults joins segments and tracks final flag', () => {
  const interim = extractTranscriptFromResults({
    length: 1,
    0: {
      isFinal: false,
      length: 1,
      0: { transcript: 'olá tudo' },
    },
  });
  assert.equal(interim.transcript, 'olá tudo');
  assert.equal(interim.isFinal, false);

  const finalRes = extractTranscriptFromResults({
    length: 2,
    0: {
      isFinal: true,
      length: 1,
      0: { transcript: '  Olá ' },
    },
    1: {
      isFinal: true,
      length: 1,
      0: { transcript: ' tudo bem ' },
    },
  });
  assert.equal(finalRes.transcript, 'Olá tudo bem');
  assert.equal(finalRes.isFinal, true);
});

test('getSpeechRecognitionErrorMessage maps browser error codes to Portuguese feedback', () => {
  assert.equal(getSpeechRecognitionErrorMessage('aborted'), null);
  assert.match(getSpeechRecognitionErrorMessage('not-allowed') || '', /microfone/i);
  assert.match(getSpeechRecognitionErrorMessage('no-speech') || '', /fala/i);
  assert.match(getSpeechRecognitionErrorMessage('audio-capture') || '', /microfone/i);
  assert.match(getSpeechRecognitionErrorMessage('network') || '', /rede/i);
  assert.match(getSpeechRecognitionErrorMessage('unknown-err') || '', /voz/i);
});
