import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearOnboardingRecord,
  DEFAULT_ONBOARDING_RECORD,
  resolvePostSplashPhase,
  sanitizeOnboardingRecord,
  validateResetEmailInput,
  validateSignInInput,
  validateSignUpInput,
} from './onboarding';

test('sanitizeOnboardingRecord normalizes invalid or partial inputs cleanly', () => {
  assert.deepEqual(sanitizeOnboardingRecord(null), DEFAULT_ONBOARDING_RECORD);
  assert.deepEqual(sanitizeOnboardingRecord({ completed: true, mode: 'unknown' }), DEFAULT_ONBOARDING_RECORD);
  assert.deepEqual(sanitizeOnboardingRecord({ completed: false, mode: 'guest' }), DEFAULT_ONBOARDING_RECORD);

  const valid = sanitizeOnboardingRecord({
    completed: true,
    mode: 'guest',
    completedAt: '2026-11-28T10:00:00.000Z',
  });
  assert.deepEqual(valid, {
    completed: true,
    mode: 'guest',
    completedAt: '2026-11-28T10:00:00.000Z',
  });
});

test('resolvePostSplashPhase sends first-time users to auth and returning users to app', () => {
  assert.equal(
    resolvePostSplashPhase({ onboarding: DEFAULT_ONBOARDING_RECORD, hasAuthUser: false }),
    'auth'
  );
  assert.equal(
    resolvePostSplashPhase({
      onboarding: { completed: true, mode: 'guest', completedAt: '2026-11-28T10:00:00.000Z' },
      hasAuthUser: false,
    }),
    'app'
  );
  assert.equal(
    resolvePostSplashPhase({ onboarding: DEFAULT_ONBOARDING_RECORD, hasAuthUser: true }),
    'app'
  );
});

test('validateSignUpInput enforces valid name, email, and password length', () => {
  assert.deepEqual(
    validateSignUpInput({ name: 'A', email: 'ana@example.com', password: 'secret' }),
    { valid: false, error: 'Informe um nome com pelo menos 2 caracteres.' }
  );
  assert.deepEqual(
    validateSignUpInput({ name: 'Ana Silva', email: 'invalido', password: 'secret' }),
    { valid: false, error: 'Informe um endereço de e-mail válido.' }
  );
  assert.deepEqual(
    validateSignUpInput({ name: 'Ana Silva', email: 'ana@example.com', password: '123' }),
    { valid: false, error: 'A senha deve ter pelo menos 6 caracteres.' }
  );
  assert.deepEqual(
    validateSignUpInput({ name: '  Ana Silva  ', email: ' ANA@Example.com ', password: 'secret123' }),
    { valid: true, name: 'Ana Silva', email: 'ana@example.com', password: 'secret123' }
  );
});

test('validateSignInInput checks valid email and non-empty password', () => {
  assert.deepEqual(validateSignInInput({ email: '', password: 'abc' }), {
    valid: false,
    error: 'Informe um endereço de e-mail válido.',
  });
  assert.deepEqual(validateSignInInput({ email: 'ana@example.com', password: '' }), {
    valid: false,
    error: 'Informe sua senha.',
  });
  assert.deepEqual(validateSignInInput({ email: 'ana@example.com', password: 'secret' }), {
    valid: true,
    email: 'ana@example.com',
    password: 'secret',
  });
});

test('validateResetEmailInput normalizes valid emails and rejects invalid ones', () => {
  assert.deepEqual(validateResetEmailInput(''), {
    valid: false,
    error: 'Informe um endereço de e-mail válido.',
  });
  assert.deepEqual(validateResetEmailInput('sem-arroba'), {
    valid: false,
    error: 'Informe um endereço de e-mail válido.',
  });
  assert.deepEqual(validateResetEmailInput('  Ana@Example.COM '), {
    valid: true,
    email: 'ana@example.com',
  });
});

test('clearOnboardingRecord resets onboarding state to default', () => {
  assert.deepEqual(clearOnboardingRecord(), DEFAULT_ONBOARDING_RECORD);
});
