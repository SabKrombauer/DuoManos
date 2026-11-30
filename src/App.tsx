import { useCallback, useState } from 'react';
import { BookOpen, Camera, GraduationCap, Languages, User } from 'lucide-react';
import { AccountSettingsView } from './components/AccountSettingsView';
import { CameraTranslatorView } from './components/CameraTranslatorView';
import { DictionaryView } from './components/DictionaryView';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MobilePortraitLock } from './components/MobilePortraitLock';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SplashScreen } from './components/SplashScreen';
import { StudiesView } from './components/StudiesView';
import { TranslatorView } from './components/TranslatorView';
import { WelcomeAuthScreen } from './components/WelcomeAuthScreen';
import { useAccountSync } from './hooks/useAccountSync';
import { useStudyProgress } from './hooks/useStudyProgress';
import { useTheme } from './hooks/useTheme';
import { useViewportMode } from './hooks/useViewportMode';
import {
  clearOnboardingRecord,
  loadOnboardingRecord,
  resolvePostSplashPhase,
  saveOnboardingRecord,
  type OnboardingRecord,
  type StartupPhase,
} from './utils/onboarding';

type AppTab = 'tradutor' | 'estudos' | 'camera' | 'dicionario' | 'conta';

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: typeof Languages }> = [
  { id: 'tradutor', label: 'Tradutor', icon: Languages },
  { id: 'estudos', label: 'Estudos', icon: GraduationCap },
  { id: 'camera', label: 'Câmera', icon: Camera },
  { id: 'dicionario', label: 'Dicionário', icon: BookOpen },
  { id: 'conta', label: 'Conta', icon: User },
];

function isAutostartRequested(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const [startupPhase, setStartupPhase] = useState<StartupPhase>(() =>
    isAutostartRequested() ? 'app' : 'splash'
  );
  const [onboarding, setOnboarding] = useState<OnboardingRecord>(() => loadOnboardingRecord());
  const [openedAuthFromAccount, setOpenedAuthFromAccount] = useState(false);

  const [activeTab, setActiveTab] = useState<AppTab>('tradutor');
  const [translatorPhrase, setTranslatorPhrase] = useState<string>('Olá, tudo bem?');
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const { themeMode, setThemeMode } = useTheme();
  const viewport = useViewportMode();

  const {
    state,
    wordOfTheDay,
    streak,
    weeklyActivity,
    levelProgress,
    overallProgress,
    userLevelInfo,
    dailyGoalProgress,
    isWordOfDayPracticed,
    updateUserName,
    updateDailyXpGoal,
    hydrateState,
    resetProgress,
    recordActivityToday,
    completeModule,
  } = useStudyProgress();

  const {
    authUser,
    authReady,
    authLoading,
    authError,
    verificationPending,
    syncStatus,
    lastSyncedAt,
    settings,
    updateSettings,
    connectWithGoogle,
    registerWithEmail,
    loginWithEmail,
    resendVerificationEmail,
    resetPasswordWithEmail,
    clearAuthError,
    disconnectGoogle,
  } = useAccountSync({
    studyState: state,
    hydrateStudyState: hydrateState,
  });

  const showNotice = (msg: string) => {
    setFeedbackNotice(msg);
    window.setTimeout(() => {
      setFeedbackNotice((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  const handleSplashFinish = useCallback(() => {
    const next = resolvePostSplashPhase({
      onboarding,
      hasAuthUser: Boolean(authUser),
    });
    setActiveTab('tradutor');
    setStartupPhase(next);
  }, [onboarding, authUser]);

  const handleEnterAsGuest = () => {
    const saved = saveOnboardingRecord('guest');
    setOnboarding(saved);
    setOpenedAuthFromAccount(false);
    setActiveTab('tradutor');
    setStartupPhase('app');
  };

  const handleSuccessAuth = (mode: 'google' | 'email', displayName?: string) => {
    if (displayName) {
      updateUserName(displayName);
    }
    const saved = saveOnboardingRecord(mode);
    setOnboarding(saved);
    setOpenedAuthFromAccount(false);
    setActiveTab('tradutor');
    setStartupPhase('app');
    showNotice(mode === 'google' ? 'Conta Google conectada com sucesso.' : 'Conta conectada com sucesso.');
  };

  const handlePracticeSign = (signId: string) => {
    recordActivityToday(signId, 15);
    showNotice('Prática registrada na sua sequência de estudos.');
  };

  const handleSendToTranslator = (word: string) => {
    setTranslatorPhrase(word);
    setActiveTab('tradutor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSwitchAccount = async () => {
    clearAuthError();
    if (authUser) {
      await disconnectGoogle();
    }
    setOnboarding(clearOnboardingRecord());
    setOpenedAuthFromAccount(false);
    setStartupPhase('auth');
  };

  const handleSignOutAccount = async () => {
    clearAuthError();
    if (authUser) {
      await disconnectGoogle();
    }
    setOnboarding(clearOnboardingRecord());
    setOpenedAuthFromAccount(false);
    setStartupPhase('auth');
    showNotice(authUser ? 'Você saiu da sua conta.' : 'Sessão local encerrada.');
  };

  if (startupPhase === 'splash') {
    return (
      <>
        <SplashScreen authReady={authReady} onFinish={handleSplashFinish} />
        <MobilePortraitLock visible={viewport.isMobileLandscapeLocked} />
      </>
    );
  }

  if (startupPhase === 'auth') {
    return (
      <>
        <WelcomeAuthScreen
          authReady={authReady}
          authLoading={authLoading}
          authError={authError}
          initialView={openedAuthFromAccount ? 'signup' : 'choices'}
          allowBackToApp={openedAuthFromAccount}
          onClearError={clearAuthError}
          onRegisterWithEmail={registerWithEmail}
          onLoginWithEmail={loginWithEmail}
          onResetPassword={resetPasswordWithEmail}
          onConnectGoogle={connectWithGoogle}
          onEnterAsGuest={handleEnterAsGuest}
          onSuccessAuth={handleSuccessAuth}
          onCancelToApp={() => {
            clearAuthError();
            setOpenedAuthFromAccount(false);
            setStartupPhase('app');
          }}
        />
        <MobilePortraitLock visible={viewport.isMobileLandscapeLocked} />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F6EDDE] text-[#3B1E0E] dark:bg-[#1F1F1F] dark:text-[#F3EFF5] transition-colors duration-200">
      {/* Three-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-[#E2D2BA] bg-[#FFFDF9]/95 dark:border-[#383838] dark:bg-[#292929]/95 backdrop-blur-md transition-colors duration-200">
        <div className="mx-auto flex h-14 md:h-16 max-w-4xl desktop:max-w-7xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 desktop:px-8">
          {/* Zone 1: Brand logo + wordmark */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setActiveTab('tradutor')}
              className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[#3B1E0E] dark:text-[#F3EFF5] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#8B5D8E] dark:focus-visible:outline-[#C79AC9] rounded-lg"
            >
              <img
                src="/assets/aistudio/image_a583b568.png"
                alt="Logo DuoManos"
                className="h-9 w-9 sm:h-10 sm:w-10 rounded-full object-cover border border-[#3B1E0E]/15 dark:border-[#F3EFF5]/20 shrink-0"
              />
              <span>DuoManos</span>
            </button>
          </div>

          {/* Zone 2: Single-line navigation links (desktop only; mobile & tablet use bottom bar) */}
          <nav
            aria-label="Navegação principal"
            className="hidden desktop:flex items-center gap-7"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-[#8B5D8E] dark:text-[#DFAFE4] font-bold'
                      : 'text-[#6E4B35] hover:text-[#3B1E0E] dark:text-[#C4BAC9] dark:hover:text-[#F3EFF5]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[17px] h-[3px] rounded-t-full bg-[#F66F97] dark:bg-[#DFAFE4]"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-4xl desktop:max-w-7xl flex-1 px-4 pt-4 pb-[calc(6.5rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:pt-6 desktop:px-8 desktop:pt-8 desktop:pb-12">
        {activeTab === 'tradutor' && (
          <TranslatorView
            initialPhrase={translatorPhrase}
            defaultAvatar={settings.defaultAvatar}
            defaultSpeed={settings.defaultSpeed}
          />
        )}
        {activeTab === 'estudos' && (
          <StudiesView
            userName={state.userName}
            userLevelInfo={userLevelInfo}
            wordOfTheDay={wordOfTheDay}
            isWordOfDayPracticed={isWordOfDayPracticed}
            practicedSignIds={state.practicedSignIds}
            streak={streak}
            xp={state.xp}
            xpByDate={state.xpByDate}
            weeklyActivity={weeklyActivity}
            levelProgress={levelProgress}
            overallProgress={overallProgress}
            dailyGoalProgress={dailyGoalProgress}
            completedModuleIds={state.completedModuleIds}
            accountDisplayName={authUser?.displayName ?? null}
            profilePhotoUrl={settings.profilePhoto || authUser?.photoURL || null}
            onUpdateUserName={(nextName) => {
              const updated = updateUserName(nextName);
              if (updated) showNotice('Nome do estudante atualizado.');
              return updated;
            }}
            onUpdateDailyXpGoal={(nextGoal) => {
              updateDailyXpGoal(nextGoal);
              showNotice(`Meta diária definida para ${nextGoal} XP.`);
            }}
            onPracticeWordOfDay={(id) => handlePracticeSign(id)}
            onCompleteModule={(modId, xpReward, signIds) => {
              completeModule(modId, xpReward, signIds);
              showNotice(`Módulo concluído! +${xpReward} XP adicionados.`);
            }}
            onTranslateWord={handleSendToTranslator}
          />
        )}
        {activeTab === 'camera' && <CameraTranslatorView />}
        {activeTab === 'dicionario' && (
          <DictionaryView
            onPracticeSign={handlePracticeSign}
            practicedSignIds={state.practicedSignIds}
          />
        )}
        {activeTab === 'conta' && (
          <AccountSettingsView
            authUser={authUser}
            authReady={authReady}
            authLoading={authLoading}
            authError={authError}
            verificationPending={verificationPending}
            syncStatus={syncStatus}
            lastSyncedAt={lastSyncedAt}
            userName={state.userName}
            xp={state.xp}
            streak={streak}
            userLevelInfo={userLevelInfo}
            dailyGoalProgress={dailyGoalProgress}
            settings={settings}
            themeMode={themeMode}
            onChangeThemeMode={(mode) => {
              setThemeMode(mode);
              showNotice(
                mode === 'dark'
                  ? 'Modo noturno ativado.'
                  : mode === 'light'
                    ? 'Modo claro ativado.'
                    : 'Tema sincronizado com o sistema.'
              );
            }}
            onConnectGoogle={async () => {
              const ok = await connectWithGoogle();
              if (ok) {
                setOnboarding(saveOnboardingRecord('google'));
                showNotice('Conta Google conectada com sucesso.');
              }
              return ok;
            }}
            onDisconnectGoogle={async () => {
              await disconnectGoogle();
              showNotice('Conta desconectada.');
            }}
            onResendVerification={async () => {
              const ok = await resendVerificationEmail();
              if (ok) showNotice('E-mail de verificação reenviado.');
              return ok;
            }}
            onOpenEmailAuth={() => {
              clearAuthError();
              setOpenedAuthFromAccount(true);
              setStartupPhase('auth');
            }}
            onUpdateUserName={(nextName) => {
              const updated = updateUserName(nextName);
              if (updated) showNotice('Nome do perfil atualizado.');
              return updated;
            }}
            onUpdateDailyXpGoal={(nextGoal) => {
              updateDailyXpGoal(nextGoal);
              showNotice(`Meta diária definida para ${nextGoal} XP.`);
            }}
            onUpdateSettings={(patch) => {
              updateSettings(patch);
              showNotice('Configurações salvas.');
            }}
            onResetProgress={() => {
              resetProgress();
              showNotice('Progresso de estudos reiniciado.');
            }}
            onSwitchAccount={handleSwitchAccount}
            onSignOutAccount={handleSignOutAccount}
          />
        )}
      </main>

      {/* Quiet Editorial Footer (Desktop) */}
      <footer className="hidden desktop:block border-t border-[#E2D2BA] bg-[#FFFDF9] dark:border-[#383838] dark:bg-[#292929] transition-colors duration-200">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 text-xs text-[#7D5D49] dark:text-[#9E93A4] desktop:px-8">
          <span>DuoManos · Inclusão e aprendizado em Língua Brasileira de Sinais</span>
        </div>
      </footer>

      {/* Mobile & Tablet Ergonomic Bottom Tab Bar (Thumb Zone) */}
      <MobileBottomNav
        items={NAV_ITEMS}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
      />

      {/* Feedback Notice */}
      {feedbackNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] left-4 right-4 z-50 rounded-xl bg-[#3B1E0E] px-4 py-2.5 text-center text-xs font-medium text-[#F6EDDE] dark:border dark:border-[#4A4A4A] dark:bg-[#292929] dark:text-[#F3EFF5] shadow-lg sm:left-auto sm:right-4 sm:text-left desktop:top-20 desktop:bottom-auto desktop:right-6"
        >
          {feedbackNotice}
        </div>
      )}

      <OfflineIndicator />
      <MobilePortraitLock visible={viewport.isMobileLandscapeLocked} />
    </div>
  );
}
