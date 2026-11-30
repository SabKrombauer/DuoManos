import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  resendEmailVerification,
  sendPasswordReset,
  sendWelcomeEmailRequest,
  signInWithEmail,
  signInWithGoogle,
  signOutGoogle,
  signUpWithEmail,
} from '../firebase';
import {
  DEFAULT_APP_SETTINGS,
  mergeAppSettings,
  mergeStudyProgress,
  sanitizeAccountSyncPayload,
  sanitizeAppSettings,
  type AppSettings,
} from '../utils/accountSettings';
import type { UserStudyState } from '../utils/gamification';

const SETTINGS_STORAGE_KEY = 'sinaliza_libras_settings_v1';

export type AccountSyncStatus = 'local' | 'syncing' | 'synced' | 'error';

function loadLocalSettings(): AppSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_APP_SETTINGS };
    return sanitizeAppSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_APP_SETTINGS };
  }
}

interface UseAccountSyncOptions {
  studyState: UserStudyState;
  hydrateStudyState: (nextState: UserStudyState) => void;
}

export function useAccountSync({ studyState, hydrateStudyState }: UseAccountSyncOptions) {
  const [settings, setSettings] = useState<AppSettings>(() => loadLocalSettings());
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<AccountSyncStatus>('local');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const studyStateRef = useRef(studyState);
  studyStateRef.current = studyState;

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const hydratedUidRef = useRef<string | null>(null);
  const lastUploadedJsonRef = useRef<string>('');

  // Persist local settings changes immediately
  useEffect(() => {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  // Listen to Firebase Auth state & perform initial Firestore sync on sign-in
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthReady(true);

      if (!user) {
        hydratedUidRef.current = null;
        lastUploadedJsonRef.current = '';
        setSyncStatus('local');
        return;
      }

      if (!user.emailVerified) {
        hydratedUidRef.current = null;
        lastUploadedJsonRef.current = '';
        setSyncStatus('local');
        if (user.displayName) {
          hydrateStudyState(mergeStudyProgress(studyStateRef.current, null, user.displayName));
        }
        return;
      }

      const accountPath = `users/${user.uid}/private/account`;
      const docRef = doc(db, 'users', user.uid, 'private', 'account');
      setSyncStatus('syncing');
      setAuthError(null);

      try {
        let snap;
        try {
          snap = await getDoc(docRef);
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, accountPath);
        }

        const currentStudy = studyStateRef.current;
        const currentSettings = settingsRef.current;

        if (snap.exists()) {
          const remoteData = snap.data() as Partial<UserStudyState> & { settings?: unknown };
          const mergedStudy = mergeStudyProgress(currentStudy, remoteData, user.displayName);
          const mergedSettings = mergeAppSettings(currentSettings, remoteData.settings);

          hydrateStudyState(mergedStudy);
          setSettings(mergedSettings);

          const payload = sanitizeAccountSyncPayload(user.uid, mergedStudy, mergedSettings);
          const payloadJson = JSON.stringify(payload);
          lastUploadedJsonRef.current = payloadJson;

          try {
            await updateDoc(docRef, {
              userName: payload.userName,
              xp: payload.xp,
              dailyXpGoal: payload.dailyXpGoal,
              completedModuleIds: payload.completedModuleIds,
              practicedSignIds: payload.practicedSignIds,
              studyDates: payload.studyDates,
              xpByDate: payload.xpByDate,
              settings: payload.settings,
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.UPDATE, accountPath);
          }
        } else {
          const mergedStudy = mergeStudyProgress(currentStudy, null, user.displayName);
          hydrateStudyState(mergedStudy);
          const payload = sanitizeAccountSyncPayload(user.uid, mergedStudy, currentSettings);
          lastUploadedJsonRef.current = JSON.stringify(payload);

          try {
            await setDoc(docRef, {
              ...payload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, accountPath);
          }
        }

        hydratedUidRef.current = user.uid;
        setSyncStatus('synced');
        setLastSyncedAt(
          new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
        );
      } catch {
        // Fallback silently to local persistence so end users never see internal Firestore rule errors
        setSyncStatus('local');
        setAuthError(null);
      }
    });

    return () => unsubscribe();
  }, [hydrateStudyState]);

  // Debounced cloud sync whenever studyState or settings change while signed in and verified
  useEffect(() => {
    if (!authUser || !authUser.emailVerified || hydratedUidRef.current !== authUser.uid) return;

    const payload = sanitizeAccountSyncPayload(authUser.uid, studyState, settings);
    const serialized = JSON.stringify(payload);
    if (serialized === lastUploadedJsonRef.current) return;

    const timer = window.setTimeout(async () => {
      const accountPath = `users/${authUser.uid}/private/account`;
      const docRef = doc(db, 'users', authUser.uid, 'private', 'account');
      setSyncStatus('syncing');

      try {
        try {
          await updateDoc(docRef, {
            userName: payload.userName,
            xp: payload.xp,
            dailyXpGoal: payload.dailyXpGoal,
            completedModuleIds: payload.completedModuleIds,
            practicedSignIds: payload.practicedSignIds,
            studyDates: payload.studyDates,
            xpByDate: payload.xpByDate,
            settings: payload.settings,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, accountPath);
        }

        lastUploadedJsonRef.current = serialized;
        setSyncStatus('synced');
        setLastSyncedAt(
          new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
        );
      } catch {
        setSyncStatus('local');
      }
    }, 600);

    return () => window.clearTimeout(timer);
  }, [authUser, studyState, settings]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => sanitizeAppSettings({ ...prev, ...patch }));
  }, []);

  const connectWithGoogle = useCallback(async (): Promise<boolean> => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const { user, isNewUser } = await signInWithGoogle();
      if (isNewUser) {
        void sendWelcomeEmailRequest(user, user.displayName || undefined);
      }
      return true;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Login cancelado. Clique em "Conectar com o Google" para tentar novamente.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'O navegador bloqueou a janela de login do Google. Permita pop-ups para este site.'
        );
      } else {
        setAuthError('Não foi possível conectar sua conta Google neste momento.');
      }
      return false;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const registerWithEmail = useCallback(
    async (name: string, email: string, password: string): Promise<boolean> => {
      setAuthLoading(true);
      setAuthError(null);
      try {
        const createdUser = await signUpWithEmail(name, email, password);
        setAuthUser(auth.currentUser ?? createdUser);
        void sendWelcomeEmailRequest(createdUser, name);
        return true;
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code || '';
        if (code === 'auth/email-already-in-use') {
          setAuthError('Este e-mail já está cadastrado. Tente entrar com sua conta.');
        } else if (code === 'auth/invalid-email') {
          setAuthError('Endereço de e-mail inválido.');
        } else if (code === 'auth/weak-password') {
          setAuthError('A senha precisa ter pelo menos 6 caracteres.');
        } else if (code === 'auth/operation-not-allowed') {
          setAuthError(
            'O cadastro por e-mail está indisponível no momento. Tente entrar com Google ou continuar como visitante.'
          );
        } else {
          setAuthError('Não foi possível criar sua conta agora. Tente novamente.');
        }
        return false;
      } finally {
        setAuthLoading(false);
      }
    },
    []
  );

  const loginWithEmail = useCallback(async (email: string, password: string): Promise<boolean> => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithEmail(email, password);
      return true;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setAuthError('E-mail ou senha incorretos.');
      } else if (code === 'auth/too-many-requests') {
        setAuthError('Muitas tentativas. Aguarde alguns instantes e tente novamente.');
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'O login por e-mail está indisponível no momento. Tente entrar com Google ou continuar como visitante.'
        );
      } else {
        setAuthError('Não foi possível entrar agora. Tente novamente.');
      }
      return false;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const handleResendVerification = useCallback(async (): Promise<boolean> => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await resendEmailVerification();
      return true;
    } catch {
      setAuthError('Não foi possível reenviar o e-mail de verificação agora.');
      return false;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const resetPasswordWithEmail = useCallback(async (email: string): Promise<boolean> => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await sendPasswordReset(email);
      return true;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/invalid-email') {
        setAuthError('Endereço de e-mail inválido.');
      } else if (code === 'auth/user-not-found') {
        setAuthError('Não encontramos uma conta cadastrada com este e-mail.');
      } else if (code === 'auth/too-many-requests') {
        setAuthError('Muitas tentativas. Aguarde alguns instantes e tente novamente.');
      } else {
        setAuthError('Não foi possível enviar o link de redefinição agora. Tente novamente.');
      }
      return false;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const disconnectGoogle = useCallback(async (): Promise<void> => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signOutGoogle();
      hydrateStudyState({
        ...studyStateRef.current,
        userName: 'Estudante de Libras',
      });
      setSettings((prev) => sanitizeAppSettings({ ...prev, profilePhoto: undefined }));
    } catch {
      setAuthError('Erro ao desconectar sua conta.');
    } finally {
      setAuthLoading(false);
    }
  }, []);

  return {
    authUser,
    authReady,
    authLoading,
    authError,
    verificationPending: Boolean(authUser && !authUser.emailVerified),
    syncStatus,
    lastSyncedAt,
    settings,
    updateSettings,
    connectWithGoogle,
    registerWithEmail,
    loginWithEmail,
    resendVerificationEmail: handleResendVerification,
    resetPasswordWithEmail,
    clearAuthError,
    disconnectGoogle,
  };
}
