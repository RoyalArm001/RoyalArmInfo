'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  Award,
  BookMarked,
  BookOpen,
  Brain,
  Clock,
  Flame,
  GraduationCap,
  HelpCircle,
  History,
  LayoutDashboard,
  Lock,
  Languages,
  Menu,
  MessageCircle,
  MessageSquare,
  Mic,
  Moon,
  Settings,
  Sparkles,
  Sun,
  Cloud,
  Briefcase,
  User,
  X,
} from 'lucide-react';
import {
  calculateNextSRS,
  DEFAULT_USER_PROGRESS,
  getTodayDateString,
  learningRepository,
  normalizeAndValidateState,
  recordLearningAttempt,
} from './lib/storage';
import {
  CEFRLevel,
  ExerciseItem,
  LearningGoalId,
  LessonProgressRecord,
  MorningReminderSettings,
  ProfessionId,
  ProficiencyTier,
  StudySessionRecord,
  TeacherMessage,
  ThemeMode,
  SkillType,
  UserProgressData,
  UserSettingsRecord,
} from './lib/types';
import { useDisplaySettings } from './lib/use-display-settings';
import { StudyActivityContext } from './lib/study-activity';
import { useWakeLock } from './lib/use-wake-lock';
import { WAKE_STATUS_AM } from './lib/wake-lock';
import { useStudyTimer } from './lib/use-study-timer';
import { LESSONS_DATA, LESSON_CATEGORIES } from './data/lessons';
import { speakEnglish, compareSpokenToTarget } from './lib/speech';
import { computeEffectiveDarkMode, getTimeStringInTimezone, UI_TEXT } from './lib/i18n';
import OnboardingView from './components/OnboardingView';
import PublicIntroduction from './components/PublicIntroduction';
import DashboardView from './components/DashboardView';
import LearningPlanView from './components/LearningPlanView';
import { areCourseLessonsComplete, canOpenCourseLesson, getCourseLessons, getFirstUnverifiedIndex, getNextCourseLevel, isCorrectWrittenAnswer, isCoursePageUnlocked, isCourseReadingComplete, isCourseStepComplete } from './lib/learning-path';
import { A1_CHAPTERS, A1_FINAL_QUESTIONS } from './data/a1-course';
import { getProfileDraft } from './lib/profile-draft';
import ExercisesView from './components/ExercisesView';
import VocabularyView from './components/VocabularyView';
import ProfileView from './components/ProfileView';
import SettingsView from './components/SettingsView';
import CloudAuthModal from './components/CloudAuthModal';
import {
  CloudSession,
  cloudSyncPull,
  cloudSyncPush,
  getProgressSignature,
  getStoredCloudSession,
  mergeProgressData,
} from './lib/cloud-sync';
import DailyWordsView from './components/DailyWordsView';
import SpeedCheckView from './components/SpeedCheckView';
import { HayLingoAccountHeaderBar } from './components/HayLingoAuthPages';

const BookLibraryView = dynamic(() => import('./components/BookLibraryView'), {
  loading: () => <div className="p-8 text-center text-slate-400 font-bold">Գրադարանը բեռնվում է…</div>,
});
const GrammarAcademyView = dynamic(() => import('./components/GrammarAcademyView'), {
  loading: () => <div className="p-8 text-center text-slate-400 font-bold">Քերականությունը բեռնվում է…</div>,
});
const AccentAcademyView = dynamic(() => import('./components/AccentAcademyView'), {
  loading: () => <div className="p-8 text-center text-slate-400 font-bold">Արտասանության ակադեմիան բեռնվում է…</div>,
});
const DailyQuestionsView = dynamic(() => import('./components/DailyQuestionsView'), {
  loading: () => <div className="p-8 text-center text-slate-400 font-bold">Օրվա հարցերը բեռնվում են…</div>,
});
const DailyConversationsView = dynamic(() => import('./components/DailyConversationsView'), {
  loading: () => <div className="p-8 text-center text-slate-400 font-bold">Առօրյա զրույցները բեռնվում են…</div>,
});
const ITEnglishView = dynamic(() => import('./components/ITEnglishView'), {
  loading: () => <div className="p-8 text-center text-slate-400 font-bold">Մասնագիտական դասընթացը բեռնվում է…</div>,
});
const LearningHistoryView = dynamic(() => import('./components/LearningHistoryView'), {
  loading: () => <div className="p-8 text-center text-slate-400 font-bold">Ուսուցման պատմությունը բեռնվում է…</div>,
});
const TeacherView = dynamic(() => import('./components/TeacherView'), {
  loading: () => <div className="p-8 text-center text-slate-400 font-bold">Ուսուցիչը բեռնվում է…</div>,
});
const VoicePracticeView = dynamic(() => import('./components/VoicePracticeView'), {
  loading: () => <div className="p-8 text-center text-slate-400 font-bold">Ձայնային պարապմունքը բեռնվում է…</div>,
});
import {
  getPageMemoryFromURL,
  resolveInitialPageMemory,
  setPageMemory,
} from './lib/page-memory';
import PWAManager, { TAB_QUERY_MAP } from './components/PWAManager';
import { LogoIcon } from './components/Logo';
import { APP_VERSION } from './lib/pwa';

const TranslationView = dynamic(() => import('./components/TranslationView'), {
  loading: () => <p className="p-6 text-slate-500">Բառարանը բեռնվում է…</p>,
});

type NavTabId =
  | 'Dashboard'
  | 'Lessons'
  | 'Speed Check'
  | 'Exercises'
  | 'Study Assistant'
  | 'Voice Practice'
  | 'IT English'
  | 'Vocabulary'
  | 'Translation'
  | 'Daily Words'
  | 'Daily Questions'
  | 'Daily Conversations'
  | 'Book Library'
  | 'Grammar Academy'
  | 'Accent Academy'
  | 'My Progress'
  | 'Profile'
  | 'Settings';

const NAV_ITEMS: { id: NavTabId; labelAm: string; subAm: string; icon: any }[] = [
  { id: 'Dashboard', labelAm: 'Գլխավոր', subAm: 'Բացահայտիր HayLingo-ն', icon: LayoutDashboard },
  { id: 'Daily Words', labelAm: 'Օրվա 3 բառերը', subAm: 'Օրական մարտահրավեր', icon: Sparkles },
  { id: 'Daily Questions', labelAm: 'Օրվա հարցերը', subAm: '10 ամենօրյա հարց', icon: HelpCircle },
  { id: 'Daily Conversations', labelAm: 'Առօրյա զրույցներ', subAm: '12 կենդանի թեմա', icon: MessageSquare },
  { id: 'Book Library', labelAm: 'Գրադարան & Պոեզիա', subAm: '15 գիրք & 10 պոեմ', icon: BookOpen },
  { id: 'Grammar Academy', labelAm: 'Քերականություն', subAm: '18 թեմա (A1–C2)', icon: GraduationCap },
  { id: 'Accent Academy', labelAm: 'Արտասանություն & ակցենտ', subAm: '🇺🇸 US vs 🇬🇧 UK', icon: Languages },
  { id: 'Lessons', labelAm: UI_TEXT.nav.lessons, subAm: `${LESSON_CATEGORIES.length} բաժին · ${LESSONS_DATA.length} դաս`, icon: BookOpen },
  { id: 'Speed Check', labelAm: 'Ստուգել իմ արագությունը', subAm: '1–5 րոպե · 1 վրկ ցուցադրում', icon: Clock },
  { id: 'Exercises', labelAm: UI_TEXT.nav.exercises, subAm: 'Վարժություններ Ա–Զ', icon: Brain },
  { id: 'Study Assistant', labelAm: UI_TEXT.nav.teacher, subAm: 'Հարց ու պատասխան', icon: MessageCircle },
  { id: 'Voice Practice', labelAm: UI_TEXT.nav.voice, subAm: 'Խոսք և Առավոտյան ռեժիմ', icon: Mic },
  { id: 'IT English', labelAm: UI_TEXT.nav.itEnglish, subAm: 'Աշխատանքային շփում տարբեր ոլորտներում', icon: Briefcase },
  { id: 'Vocabulary', labelAm: UI_TEXT.nav.vocabulary, subAm: '210 բառ և Քարտեր', icon: BookMarked },
  { id: 'Translation', labelAm: UI_TEXT.nav.translation, subAm: 'Հայերեն ↔ Անգլերեն', icon: Languages },
  { id: 'My Progress', labelAm: UI_TEXT.nav.history, subAm: 'Գրաֆիկներ և Սխալներ', icon: History },
  { id: 'Profile', labelAm: UI_TEXT.nav.profile, subAm: 'Անձնական տվյալներ', icon: User },
  { id: 'Settings', labelAm: UI_TEXT.nav.settings, subAm: 'Տեսք, Ժամ և Տվյալներ', icon: Settings },
];

function navigateByKey(event: React.KeyboardEvent<HTMLElement>) {
  if (!['ArrowDown','ArrowUp','Home','End'].includes(event.key)) return;
  const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button'));
  const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
  if (index < 0) return;
  event.preventDefault();
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length-1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
  buttons[next]?.focus();
}

export default function HomePage({
  initialTab,
  guestMode = false,
}: {
  initialTab?: NavTabId;
  guestMode?: boolean;
} = {}) {
  const [activeTab, restoreActiveTab] = useState<NavTabId>(initialTab || 'Dashboard');
  const [pageSubId, setPageSubId] = useState<string | undefined>(undefined);
  const [pageStep, setPageStep] = useState<number | undefined>(undefined);
  const [pageMode, setPageMode] = useState<string | undefined>(undefined);

  const [sessionState, setSessionState] = useState<'idle' | 'active' | 'paused'>('idle');
  const setActiveTab = useCallback(
    (tab: NavTabId, subId?: string, step?: number, mode?: string) => {
      restoreActiveTab(tab);
      setPageSubId(subId);
      setPageStep(step);
      setPageMode(mode);
      setSessionState(
        [
          'Lessons',
      'Speed Check',
          'Speed Check',
          'Exercises',
          'Study Assistant',
          'Voice Practice',
          'IT English',
          'Vocabulary',
          'Daily Words',
          'Daily Questions',
          'Daily Conversations',
          'Book Library',
          'Grammar Academy',
          'Accent Academy',
        ].includes(tab)
          ? 'active'
          : 'idle'
      );
    },
    []
  );
  const navigateTab = useCallback(
    (tab: string, subId?: string, step?: number) =>
      setActiveTab(tab as NavTabId, subId, step),
    [setActiveTab]
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [cloudModalOpen, setCloudModalOpen] = useState<boolean>(false);
  const [cloudSession, setCloudSession] = useState<CloudSession | null>(null);

  useEffect(() => {
    setCloudSession(getStoredCloudSession());
  }, []);

  const handleProgressLoadedFromCloud = (merged: UserProgressData) => {
    setProgress((prev) => {
      const next = mergeProgressData(prev, merged);
      learningRepository.saveProgress(next).catch(() => {});
      return next;
    });
    setCloudSession(getStoredCloudSession());
  };
  const [sidebarOpen, setSidebarOpen] = useState(true);
  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape" && document.documentElement.dataset.layout === "desktop") {
        setSidebarOpen(false);
        document.querySelector<HTMLButtonElement>(".sidebar-toggle")?.focus();
      }
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);
  const [progress, setProgress] = useState<UserProgressData>(DEFAULT_USER_PROGRESS);
  const coursePageUnlocked = isCoursePageUnlocked(progress, activeTab);
  const consumeStudyMinutes = useStudyTimer(coursePageUnlocked ? activeTab : 'Dashboard');
  const [hydrated, setHydrated] = useState<boolean>(false);
  const [storageError, setStorageError] = useState(false);
  const [startInPlacement, setStartInPlacement] = useState<boolean>(false);
  const sessionRunning = sessionState === 'active';
  const isLearning =
    [
      'Lessons',
      'Speed Check',
      'Exercises',
      'Study Assistant',
      'Voice Practice',
      'IT English',
      'Vocabulary',
      'Daily Words',
      'Daily Questions',
      'Daily Conversations',
      'Book Library',
      'Grammar Academy',
      'Accent Academy',
    ].includes(activeTab) && coursePageUnlocked || (activeTab === 'My Progress' && startInPlacement);
  useDisplaySettings(progress.settings);
  const wake = useWakeLock(
    hydrated && progress.onboardingCompleted && isLearning && sessionRunning && progress.settings.keepScreenAwake,
    activeTab
  );
  useEffect(() => {
    if (!hydrated) return;
    try {
      sessionStorage.setItem(
        'haylingo-study-session',
        JSON.stringify({
          userId: progress.profile.id,
          tab: activeTab,
          subId: pageSubId,
          step: pageStep,
          mode: pageMode,
          state: sessionState,
          placement: startInPlacement,
        })
      );
    } catch {
      /* Storage may be disabled; learning still works. */
    }
  }, [hydrated, activeTab, pageSubId, pageStep, pageMode, sessionState, startInPlacement, progress.profile.id]);

  // Sync page memory with URL query params
  useEffect(() => {
    if (!hydrated) return;
    const tabSlug =
      Object.keys(TAB_QUERY_MAP).find((k) => TAB_QUERY_MAP[k] === activeTab) ||
      activeTab.toLowerCase().replace(/\s+/g, '-');

    setPageMemory({
      tab: tabSlug,
      subId: pageSubId,
      step: pageStep,
      mode: pageMode,
    });
  }, [activeTab, pageSubId, pageStep, pageMode, hydrated]);

  // Handle browser back / forward navigation (popstate)
  useEffect(() => {
    const handlePopState = () => {
      const mem = getPageMemoryFromURL();
      if (mem.tab) {
        const mapped = TAB_QUERY_MAP[mem.tab.toLowerCase()] || mem.tab;
        restoreActiveTab(mapped as NavTabId);
        setPageSubId(mem.subId);
        setPageStep(mem.step);
        setPageMode(mem.mode);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const trigger = Array.from(document.querySelectorAll<HTMLButtonElement>('[aria-label="Մենյու"]')).find(button => button.getClientRects().length > 0);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => document.querySelector<HTMLButtonElement>('#mobile-navigation button')?.focus(), 0);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); setMobileMenuOpen(false); }
      if (event.key === 'Tab') {
        const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('#mobile-navigation button'));
        const first = buttons[0], last = buttons[buttons.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    const onResize = () => { if (document.documentElement.dataset.layout === 'desktop') setMobileMenuOpen(false); };
    const layoutObserver = new MutationObserver(onResize);
    layoutObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-layout'] });
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      layoutObserver.disconnect();
      trigger?.focus();
    };
  }, [mobileMenuOpen]);


  // Load persisted state from LocalStorage + IndexedDB on mount
  useEffect(() => {
    let cancelled = false;
    const syncData = learningRepository.loadProgressSync();
    setProgress(syncData);

    learningRepository.loadProgressAsync().then((asyncData) => {
      if (cancelled) return;
      setProgress(asyncData);
      const mem = resolveInitialPageMemory('Dashboard');
      let tab = TAB_QUERY_MAP[mem.tab?.toLowerCase() || ''] || mem.tab || 'Dashboard';
      let state: 'idle' | 'active' | 'paused' = 'idle';
      try {
        const saved = JSON.parse(sessionStorage.getItem('haylingo-study-session') || 'null');
        const reload =
          (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming)?.type ===
          'reload';
        if (
          reload &&
          saved?.userId === asyncData.profile.id &&
          NAV_ITEMS.some((item) => item.id === saved.tab) &&
          ['idle', 'active', 'paused'].includes(saved.state)
        ) {
          tab = saved.tab;
          state = saved.state;
          setPageSubId(saved.subId);
          setPageStep(saved.step);
          setPageMode(saved.mode);
          setStartInPlacement(saved.placement === true);
        } else {
          setPageSubId(mem.subId);
          setPageStep(mem.step);
          setPageMode(mem.mode);
        }
      } catch {
        setPageSubId(mem.subId);
        setPageStep(mem.step);
        setPageMode(mem.mode);
      }
      restoreActiveTab(tab as NavTabId);
      setSessionState(state);
      setHydrated(true);
    });
    return () => {cancelled = true;};
  }, []);

  // Sync Dark Mode class on <html> and re-check Auto Mode every 60s
  useEffect(() => {
    const applyTheme = () => {
      const effectiveDark = computeEffectiveDarkMode({
        themeMode: progress.settings?.themeMode || 'light',
        timezone: progress.settings?.timezone || 'Asia/Yerevan',
        autoLightStartTime: progress.settings?.autoLightStartTime || '07:00',
        autoDarkStartTime: progress.settings?.autoDarkStartTime || '19:00',
      });
      if (typeof document !== 'undefined') {
        if (effectiveDark) {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      }
      if (effectiveDark !== progress.darkMode) {
        setProgress((prev) => ({ ...prev, darkMode: effectiveDark }));
      }
    };

    applyTheme();
    const interval = setInterval(applyTheme, 60000);
    return () => clearInterval(interval);
  }, [
    progress.settings?.themeMode,
    progress.settings?.timezone,
    progress.settings?.autoLightStartTime,
    progress.settings?.autoDarkStartTime,
    progress.darkMode,
  ]);

  const latestProgressRef = useRef<UserProgressData>(progress);
  const cloudPushTimerRef = useRef<number | null>(null);
  const hasPendingCloudPushRef = useRef<boolean>(false);
  const isCloudSyncingRef = useRef<boolean>(false);

  useEffect(() => {
    latestProgressRef.current = progress;
  }, [progress]);

  const flushLiveCloudPush = useCallback(async (keepalive = false) => {
    if (cloudPushTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(cloudPushTimerRef.current);
      cloudPushTimerRef.current = null;
    }
    if (!getStoredCloudSession()) {
      hasPendingCloudPushRef.current = false;
      return;
    }
    const snapshot = latestProgressRef.current;
    hasPendingCloudPushRef.current = false;
    const res = await cloudSyncPush(snapshot, { keepalive });
    if (res.ok) {
      setCloudSession(getStoredCloudSession());
      if (
        res.progressData &&
        getProgressSignature(res.progressData) !== getProgressSignature(latestProgressRef.current)
      ) {
        const merged = mergeProgressData(latestProgressRef.current, res.progressData);
        latestProgressRef.current = merged;
        setProgress(merged);
        learningRepository.saveProgress(merged).catch(() => {});
      }
    } else {
      hasPendingCloudPushRef.current = true;
    }
  }, []);

  const scheduleLiveCloudPush = useCallback(
    (nextProgress: UserProgressData) => {
      latestProgressRef.current = nextProgress;
      if (!getStoredCloudSession() || typeof window === 'undefined') return;
      hasPendingCloudPushRef.current = true;
      if (cloudPushTimerRef.current !== null) {
        window.clearTimeout(cloudPushTimerRef.current);
      }
      cloudPushTimerRef.current = window.setTimeout(() => {
        cloudPushTimerRef.current = null;
        void flushLiveCloudPush(false);
      }, 600);
    },
    [flushLiveCloudPush]
  );

  // Live Cross-Device Sync (Phone <-> Computer via MongoDB Atlas)
  useEffect(() => {
    if (!hydrated || typeof window === 'undefined') return;

    const syncWithCloudLive = async () => {
      const session = getStoredCloudSession();
      if (!session || isCloudSyncingRef.current) return;
      if (hasPendingCloudPushRef.current) {
        await flushLiveCloudPush(false);
        return;
      }
      isCloudSyncingRef.current = true;
      try {
        const res = await cloudSyncPull();
        if (res.ok && res.progressData) {
          const current = latestProgressRef.current;
          const merged = mergeProgressData(current, res.progressData);
          setCloudSession(getStoredCloudSession());
          if (getProgressSignature(merged) !== getProgressSignature(current)) {
            latestProgressRef.current = merged;
            setProgress(merged);
            learningRepository.saveProgress(merged).catch(() => {});
          }
          if (getProgressSignature(merged) !== getProgressSignature(res.progressData)) {
            await cloudSyncPush(merged);
            setCloudSession(getStoredCloudSession());
          }
        }
      } finally {
        isCloudSyncingRef.current = false;
      }
    };

    void syncWithCloudLive();

    const intervalId = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      void syncWithCloudLive();
    }, 8000);

    const handleFocusOrOnline = () => {
      void syncWithCloudLive();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void syncWithCloudLive();
      } else if (hasPendingCloudPushRef.current) {
        void flushLiveCloudPush(true);
      }
    };

    const handlePageHide = () => {
      if (hasPendingCloudPushRef.current) {
        void flushLiveCloudPush(true);
      }
    };

    window.addEventListener('focus', handleFocusOrOnline);
    window.addEventListener('online', handleFocusOrOnline);
    window.addEventListener('pagehide', handlePageHide);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleFocusOrOnline);
      window.removeEventListener('online', handleFocusOrOnline);
      window.removeEventListener('pagehide', handlePageHide);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [hydrated, cloudSession?.email, flushLiveCloudPush]);

  const updateAndPersist = (updater: (prev: UserProgressData) => UserProgressData) => {
    setProgress((prev) => {
      const updated = normalizeAndValidateState(updater(normalizeAndValidateState(prev)));
      learningRepository.saveProgress(updated).then(() => setStorageError(false)).catch(() => setStorageError(true));
      scheduleLiveCloudPush(updated);
      return updated;
    });
  };

  const handleSpeak = (text: string, customRate?: 'slow' | 'normal') => {
    const rateMode = customRate || progress.settings?.speechRate || progress.speechRate;
    speakEnglish(text, rateMode, undefined, {
      customRateNumeric: progress.settings?.voiceSpeedNumeric,
      selectedVoiceURI: progress.settings?.selectedVoiceURI,
    });
  };

  const handleCycleThemeMode = () => {
    const current = progress.settings?.themeMode || 'light';
    const nextMode: ThemeMode =
      current === 'light' ? 'dark' : current === 'dark' ? 'auto' : 'light';
    handleUpdateSettings({ themeMode: nextMode });
  };

  const handleCompleteOnboarding = (params: {
    firstName: string;
    lastName: string;
    age: number;
    profession: ProfessionId;
    customProfession: string;
    proficiencyTier: ProficiencyTier;
    cefrLevel: CEFRLevel;
    learningGoal: LearningGoalId;
    customGoal: string;
  }) => {
    const initialLessonId = getCourseLessons(params.cefrLevel)[0]?.id || '';
    const tz = progress.settings?.timezone || 'Asia/Yerevan';

    updateAndPersist((prev): UserProgressData => ({
      ...prev,
      onboardingCompleted: true,
      userName: `${params.firstName} ${params.lastName}`.trim(),
      level: params.cefrLevel,
      learningPath: {userId: prev.profile.id, entryLevel: params.cefrLevel, verifiedSentenceIds: [], writtenSentenceIds: []},
      currentLessonId: initialLessonId,
      profile: {
        ...prev.profile,
        firstName: params.firstName,
        lastName: params.lastName,
        age: params.age,
        profession: params.profession,
        customProfession: params.customProfession,
        proficiencyTier: params.proficiencyTier,
        learningGoal: params.learningGoal,
        customGoal: params.customGoal,
        learningStartDate: prev.profile?.learningStartDate || getTodayDateString(tz),
        updatedAt: Date.now(),
      },
    }));
    setActiveTab('Dashboard');
  };

  const handleUpdateProfile = (params: {
    firstName: string;
    lastName: string;
    age: number;
    profession: ProfessionId;
    customProfession: string;
    proficiencyTier: ProficiencyTier;
    level: CEFRLevel;
    learningGoal: LearningGoalId;
    customGoal: string;
  }) => {
    updateAndPersist((prev): UserProgressData => ({
      ...prev,
      userName: `${params.firstName} ${params.lastName}`.trim(),
      level: prev.level,
      profileDraft: undefined,
      profile: {
        ...prev.profile,
        firstName: params.firstName,
        lastName: params.lastName,
        age: params.age,
        profession: params.profession,
        customProfession: params.customProfession,
        proficiencyTier: params.proficiencyTier,
        learningGoal: params.learningGoal,
        customGoal: params.customGoal,
        updatedAt: Date.now(),
      },
    }));
  };

  const handleUpdateSettings = (partial: Partial<UserSettingsRecord>) => {
    updateAndPersist((prev): UserProgressData => {
      const nextSettings: UserSettingsRecord = {
        ...prev.settings,
        ...partial,
        updatedAt: Date.now(),
      };
      return {
        ...prev,
        settings: nextSettings,
        preferredMorningTime: nextSettings.preferredMorningTime,
        speechRate: nextSettings.speechRate,
      };
    });
  };

  const handleChangeLevel = (level: CEFRLevel) => {
    setSessionState('idle');
    updateAndPersist(prev => getNextCourseLevel(prev) === level ? {
      ...prev, level, currentLessonId: getCourseLessons(level)[0].id, currentSentenceIndex: 0,
    } : prev);
  };

  const handleOpenLesson = (lessonId: string, sentenceIdx: number = 0, startSession = true) => {
    if (!canOpenCourseLesson(progress, lessonId)) {
      setActiveTab('Lessons');
      return;
    }
    const lesson = getCourseLessons(progress.level).find(item => item.id === lessonId)!;
    sentenceIdx = Math.max(0, Math.min(sentenceIdx, getFirstUnverifiedIndex(progress, lesson)));
    setSessionState(startSession ? 'active' : 'idle');
    updateAndPersist((prev): UserProgressData => {
      if (!canOpenCourseLesson(prev, lessonId)) return prev;
      const existingLp = prev.lessonProgressMap?.[lessonId];
      const updatedLp: LessonProgressRecord = {
        id: lessonId,
        lessonId,
        status: existingLp?.status === 'completed' ? 'completed' : 'in-progress',
        lastSentenceIndex: sentenceIdx,
        completedSentenceIndices: existingLp?.completedSentenceIndices || [],
        timeSpentMinutes: existingLp?.timeSpentMinutes || 0,
        updatedAt: Date.now(),
      };
      return {
        ...prev,
        currentLessonId: lessonId,
        currentSentenceIndex: sentenceIdx,
        lessonProgressMap: {
          ...(prev.lessonProgressMap || {}),
          [lessonId]: updatedLp,
        },
      };
    });
    restoreActiveTab('Lessons');
  };

  const handleUpdateSentencePosition = (lessonId: string, sentenceIdx: number) => {
    if (sessionState === 'idle') setSessionState('active');
    updateAndPersist((prev): UserProgressData => {
      const lesson = getCourseLessons(prev.level).find(item => item.id === lessonId);
      if (!lesson || !canOpenCourseLesson(prev, lessonId) || sentenceIdx < 0 || sentenceIdx > getFirstUnverifiedIndex(prev, lesson)) return prev;
      const existingLp = prev.lessonProgressMap?.[lessonId];
      const completedIndices = Array.from(
        new Set([...(existingLp?.completedSentenceIndices || []), sentenceIdx])
      );
      const updatedLp: LessonProgressRecord = {
        id: lessonId,
        lessonId,
        status: existingLp?.status === 'completed' ? 'completed' : 'in-progress',
        lastSentenceIndex: sentenceIdx,
        completedSentenceIndices: completedIndices,
        timeSpentMinutes: existingLp?.timeSpentMinutes || 0,
        updatedAt: Date.now(),
      };
      return {
        ...prev,
        currentLessonId: lessonId,
        currentSentenceIndex: sentenceIdx,
        lessonProgressMap: {
          ...(prev.lessonProgressMap || {}),
          [lessonId]: updatedLp,
        },
      };
    });
  };

  const handleToggleSaveSentence = (sentenceId: string) => {
    updateAndPersist((prev): UserProgressData => {
      const exists = prev.savedSentenceIds.includes(sentenceId);
      const savedSentenceIds = exists
        ? prev.savedSentenceIds.filter((id) => id !== sentenceId)
        : [sentenceId, ...prev.savedSentenceIds];
      return { ...prev, savedSentenceIds };
    });
  };

  const handleCompleteLesson = (lessonId: string) => {
    setSessionState('idle');
    const minutes = consumeStudyMinutes();
    updateAndPersist((prev): UserProgressData => {
      const lesson = getCourseLessons(prev.level).find(item => item.id === lessonId);
      if (!lesson || !canOpenCourseLesson(prev, lessonId) || !lesson.sentences.every(sentence => isCourseStepComplete(prev, sentence.id)) || !isCourseReadingComplete(prev, lesson)) return prev;
      if (prev.completedLessonIds.includes(lessonId)) return prev;
      const courseLessons = getCourseLessons(prev.level);
      const nextLesson = courseLessons[courseLessons.findIndex(item => item.id === lessonId) + 1];
      const completedLessonIds = Array.from(new Set([...prev.completedLessonIds, lessonId]));
      const readingBoost = Math.min(100, prev.skills.reading + 3);
      const tz = prev.settings?.timezone || 'Asia/Yerevan';
      const existingLp = prev.lessonProgressMap?.[lessonId];
      const updatedLp: LessonProgressRecord = {
        id: lessonId,
        lessonId,
        status: 'completed',
        lastSentenceIndex: lesson.sentences.length - 1,
        completedSentenceIndices: (LESSONS_DATA.find(l => l.id === lessonId)?.sentences || []).map((_, i) => i),
        timeSpentMinutes: (existingLp?.timeSpentMinutes || 0) + minutes,
        completedAt: Date.now(),
        updatedAt: Date.now(),
      };
      const newSession: StudySessionRecord = {
        id: `hist-${Date.now()}`,
        date: getTodayDateString(tz),
        timestamp: Date.now(),
        activityType: 'lesson',
        referenceId: lessonId,
        titleAm: `Ավարտված դաս՝ ${lessonId}`,
        durationMinutes: minutes,
        correctDelta: 1,
        wrongDelta: 0,
      };
      return {
        ...prev,
        completedLessonIds,
        ...(nextLesson ? {currentLessonId: nextLesson.id, currentSentenceIndex: 0} : {}),
        totalStudyMinutes: (prev.totalStudyMinutes || 0) + minutes,
        dailyStudyMinutes: prev.dailyStudyMinutes + minutes,
        lessonProgressMap: {
          ...(prev.lessonProgressMap || {}),
          [lessonId]: updatedLp,
        },
        skills: {
          ...prev.skills,
          reading: readingBoost,
        },
        history: [newSession, ...prev.history].slice(0, 100),
      };
    });
  };

  const handleRecordExerciseResult = ({
    exercise,
    isCorrect,
    userAnswer,
  }: {
    exercise: ExerciseItem;
    isCorrect: boolean;
    userAnswer: string;
  }) => {
    const minutes = consumeStudyMinutes();
    updateAndPersist((prev): UserProgressData => {
      const next = recordLearningAttempt(prev, {
        isCorrect,
        skill: exercise.skill,
        source: 'exercise',
        prompt: exercise.promptEn,
        userAnswer,
        correctAnswer: exercise.correctAnswer,
        explanationAm: exercise.explanationAm,
        activityTitleAm: `Վարժություն · ${exercise.category}`,
        minutesAdded: minutes,
        exerciseId: exercise.id,
        exerciseType: exercise.type,
        category: exercise.category,
      });
      const completedExerciseIds = isCorrect
        ? Array.from(new Set([...next.completedExerciseIds, exercise.id]))
        : next.completedExerciseIds;
      return {
        ...next,
        completedExerciseIds,
        mistakes: isCorrect ? next.mistakes.map(m => m.exerciseId === exercise.id ? {...m,resolved:true} : m) : next.mistakes,
      };
    });
  };

  const handleUpdateTeacherState = (params: {
    newMessages: TeacherMessage[];
    nextQuestionIndex: number;
    difficultyScore: number;
    masteredQuestionIds: string[];
    weakTopics: string[];
    isCorrect: boolean;
    prompt: string;
    userAnswer: string;
    correctAnswer: string;
    explanationAm: string;
  }) => {
    const minutes = consumeStudyMinutes();
    updateAndPersist((prev): UserProgressData => {
      const next = recordLearningAttempt(prev, {
        isCorrect: params.isCorrect,
        skill: 'writing',
        source: 'teacher',
        prompt: params.prompt,
        userAnswer: params.userAnswer,
        correctAnswer: params.correctAnswer,
        explanationAm: params.explanationAm,
        activityTitleAm: 'Պարապմունք Անձնական Ուսուցչի հետ',
        minutesAdded: minutes,
      });
      return {
        ...next,
        teacherSession: {
          currentQuestionIndex: params.nextQuestionIndex,
          difficultyScore: params.difficultyScore,
          masteredQuestionIds: params.masteredQuestionIds,
          weakTopics: params.weakTopics,
          messages: params.newMessages,
        },
      };
    });
  };

  const handleRecordVoiceSession = (
    isCorrect: boolean,
    prompt: string,
    spokenText: string,
    targetText: string
  ) => {
    const minutes = consumeStudyMinutes();
    updateAndPersist((prev): UserProgressData =>
      recordLearningAttempt(prev, {
        isCorrect,
        skill: 'speaking',
        source: 'voice',
        prompt,
        userAnswer: spokenText,
        correctAnswer: targetText,
        explanationAm: 'Խոսակցական վարժության տեքստային համեմատում։',
        activityTitleAm: 'Ձայնային պարապմունք',
        minutesAdded: minutes,
        matchRatio: compareSpokenToTarget(spokenText, targetText).matchRatio,
      })
    );
  };

  const handleCompleteRoleplay = (
    scenarioId: string,
    isGood: boolean,
    prompt: string,
    userReply: string,
    expectedReply: string,
    skill: SkillType = 'speaking'
  ) => {
    const minutes = consumeStudyMinutes();
    updateAndPersist((prev): UserProgressData => {
      const next = recordLearningAttempt(prev, {
        isCorrect: isGood,
        skill,
        source: 'roleplay',
        prompt,
        userAnswer: userReply,
        correctAnswer: expectedReply,
        explanationAm: 'Աշխատանքային երկխոսության պատասխան։',
        activityTitleAm: `Մասնագիտական երկխոսություն (${scenarioId})`,
        minutesAdded: minutes,
      });
      return {
        ...next,
        completedRoleplayIds: isGood ? Array.from(new Set([...next.completedRoleplayIds, scenarioId])) : next.completedRoleplayIds,
      };
    });
  };

  const handleToggleFavoriteWord = (wordId: string) => {
    updateAndPersist((prev): UserProgressData => {
      const exists = prev.favoriteWordIds.includes(wordId);
      const favoriteWordIds = exists
        ? prev.favoriteWordIds.filter((id) => id !== wordId)
        : [wordId, ...prev.favoriteWordIds];
      return { ...prev, favoriteWordIds };
    });
  };

  const handleGradeSRSWord = (
    wordId: string,
    grade: 'again' | 'hard' | 'good' | 'easy'
  ) => {
    const minutes = consumeStudyMinutes();
    updateAndPersist((prev): UserProgressData => {
      const nextSRS = calculateNextSRS(wordId, prev.srsWords[wordId], grade);
      const learnedWordIds =
        grade !== 'again'
          ? Array.from(new Set([...prev.learnedWordIds, wordId]))
          : prev.learnedWordIds;
      return {
        ...prev,
        learnedWordIds,
        totalStudyMinutes: (prev.totalStudyMinutes || 0) + minutes,
        dailyStudyMinutes: prev.dailyStudyMinutes + minutes,
        history: [{id: `vocab-${Date.now()}`,date:getTodayDateString(prev.settings.timezone),timestamp:Date.now(),activityType:'vocabulary' as const,referenceId:wordId,titleAm:'Բառի կրկնում',durationMinutes:minutes,correctDelta:0,wrongDelta:0},...prev.history].slice(0,100),
        srsWords: {
          ...prev.srsWords,
          [wordId]: nextSRS,
        },
      };
    });
  };

  const handleCompletePlacement = (calculatedLevel: CEFRLevel, scorePercent: number) => {
    setSessionState('idle');
    const minutes = consumeStudyMinutes();
    updateAndPersist((prev): UserProgressData => {
      const tz = prev.settings?.timezone || 'Asia/Yerevan';
      const newEntry: StudySessionRecord = {
        id: `placement-${Date.now()}`,
        date: getTodayDateString(tz),
        timestamp: Date.now(),
        activityType: 'placement',
        titleAm: `Մակարդակի ստուգում՝ ${calculatedLevel} (${scorePercent}%)`,
        durationMinutes: minutes,
        correctDelta: 1,
        wrongDelta: 0,
      };
      return {
        ...prev,
        level: prev.level,
        placementCompleted: true,
        totalStudyMinutes: (prev.totalStudyMinutes || 0) + minutes,
        dailyStudyMinutes: prev.dailyStudyMinutes + minutes,
        skills: prev.skills,
        history: [newEntry, ...prev.history].slice(0, 100),
      };
    });
  };

  const handleResolveMistake = (mistakeId: string) => {
    updateAndPersist((prev): UserProgressData => ({
      ...prev,
      mistakes: prev.mistakes.map((m) =>
        m.id === mistakeId ? { ...m, resolved: true } : m
      ),
    }));
  };

  const handleExportJson = () => {
    const jsonStr = learningRepository.exportToJson(progress);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `haylingo-backup-${getTodayDateString(progress.settings?.timezone)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (jsonText: string) => {
    const res = await learningRepository.importFromJson(jsonText);
    if (res.ok && res.data) {
      setProgress(res.data);
    }
    return { ok: res.ok, errorAm: res.errorAm };
  };

  const handleUpdateMorningReminder = (partial: Partial<MorningReminderSettings>) => {
    updateAndPersist((prev): UserProgressData => ({
      ...prev,
      morningReminder: {
        ...(prev.morningReminder || DEFAULT_USER_PROGRESS.morningReminder!),
        ...partial,
        updatedAt: Date.now(),
      },
    }));
  };

  const handleExportSqlite = async () => {
    await learningRepository.exportToSqlite?.(progress);
  };

  const handleImportSqlite = async (file: File) => {
    const res = await learningRepository.importFromSqlite?.(file);
    if (res?.ok && res.data) {
      setProgress(res.data);
      return { ok: true };
    }
    return { ok: false, errorAm: res?.errorAm };
  };

  const handleWipeAllData = async () => {
    const fresh = await learningRepository.resetProgress();
    setProgress(fresh);
    setActiveTab('Dashboard');
  };

  if (!hydrated) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-950 p-4 md:p-8">
        <div className="w-full max-w-4xl rounded-3xl bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900 p-6 md:p-8 text-white">
          <PublicIntroduction />
          <p role="status" className="mt-6 text-sm text-emerald-100">Բեռնվում է ուսուցման միջավայրը...</p>
          <noscript><p className="mt-3">Դասերն ու վարժությունները սկսելու համար միացրեք JavaScript-ը բրաուզերի կարգավորումներում։</p></noscript>
        </div>
      </main>
    );
  }

  // Show Onboarding screen on first visit unless Guest Mode or explicit tab is requested
  if (!progress.onboardingCompleted && !guestMode && !initialTab) {
    return (
      <>
      <HayLingoAccountHeaderBar />
      <OnboardingView
        initialProfile={progress.profile}
        onCompleteOnboarding={handleCompleteOnboarding}
        onLogin={() => setCloudModalOpen(true)}
        signedInEmail={cloudSession?.email}
      />
      <CloudAuthModal
        isOpen={cloudModalOpen}
        onClose={() => {
          setCloudModalOpen(false);
          setCloudSession(getStoredCloudSession());
        }}
        currentProgress={progress}
        initialMode="login"
        allowRegistration={true}
        onProgressLoadedFromCloud={handleProgressLoadedFromCloud}
        onLoginSuccess={() => {
          setCloudSession(getStoredCloudSession());
          setCloudModalOpen(false);
        }}
      />
      </>
    );
  }

  return (
    <div data-sidebar-open={sidebarOpen} data-menu-open={mobileMenuOpen} className="app-shell min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <HayLingoAccountHeaderBar />
      {storageError && <div role="alert" className="fixed top-0 inset-x-0 z-50 bg-amber-100 text-amber-950 p-3 text-center">Առաջընթացը չի պահպանվել բրաուզերում։ Էջը փակելուց առաջ Կարգավորումներից արտահանեք JSON պահուստը։</div>}
      <a href="#learning-main" className="skip-link">Անցնել պարապմունքին</a>
      <header className="navigation-header">
        <div className="navigation-brand">
          <button type="button" className="navigation-button nav-desktop-only sidebar-toggle" aria-label="Մենյու" aria-expanded={sidebarOpen} aria-controls="mobile-navigation" onClick={() => setSidebarOpen(open => !open)}>
            {sidebarOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
          <button type="button" className="navigation-button nav-mobile-only" aria-label="Մենյու" aria-expanded={mobileMenuOpen} aria-controls="mobile-navigation" onClick={() => setMobileMenuOpen(open => !open)}>
            {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
          <LogoIcon size={34} />
          <span className="navigation-wordmark">Hay<span>Lingo</span></span>
        </div>
        <span className="navigation-page-title">{NAV_ITEMS.find(item => item.id === activeTab)?.labelAm}</span>
        <div className="navigation-header-actions">
          <div id="header-install-actions" />
          <button
            type="button"
            className="navigation-button relative"
            onClick={() => setCloudModalOpen(true)}
            title="Առցանց հաշիվ և բազա (MySQL)"
            aria-label="Առցանց բազա"
          >
            <Cloud size={20} className={cloudSession ? 'text-emerald-500' : undefined} />

            {cloudSession && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
            )}
          </button>
          <button type="button" className="navigation-button" onClick={handleCycleThemeMode} aria-label="Փոխել թեման">
            {progress.darkMode ? <Moon size={20} /> : <Sun size={20} />}
          </button>
        </div>
      </header>
      {mobileMenuOpen && <button type="button" className="navigation-backdrop" aria-label="Փակել մենյուն դրսից" onClick={() => setMobileMenuOpen(false)} />}
      <aside id="mobile-navigation" aria-label="Բաժինների ընտրացանկ" className="app-sidebar">
        <div className="navigation-sidebar-heading">
          <span>Բաժիններ</span>
          <button type="button" className="navigation-button nav-mobile-only" aria-label="Փակել մենյուն" onClick={() => setMobileMenuOpen(false)}><X size={20} /></button>
        </div>
        <nav className="navigation-list" aria-label="Բաժինների ընտրություն" onKeyDown={navigateByKey}>
          {[
            {title:'Գլխավոր', ids:['Dashboard']},
            {title:'Սովորել', ids:['Lessons','Speed Check','Daily Words','Daily Questions','Exercises','Daily Conversations','Book Library','Grammar Academy','Accent Academy','Voice Practice','IT English']},
            {title:'Գործիքներ', ids:['Study Assistant','Vocabulary','Translation']},
            {title:'Անձնական', ids:['My Progress','Profile','Settings']},
          ].map(group => {
            const items = group.ids
              .map(id => NAV_ITEMS.find(item => item.id === id))
              .filter((item): item is typeof NAV_ITEMS[number] => Boolean(item))
              .filter(item => isCoursePageUnlocked(progress, item.id));
            if (!items.length) return null;
            return <div key={group.title} className="navigation-group">
              <p className="navigation-group-title">{group.title}</p>
              {items.map(item => {
                const Icon = item.icon;
                return <button type="button" key={item.id} aria-current={activeTab === item.id ? 'page' : undefined} className="navigation-item" onClick={() => {setStartInPlacement(false);setActiveTab(item.id);setMobileMenuOpen(false);}}>
                  <Icon size={19} aria-hidden="true" /><span>{item.labelAm}</span>
                </button>;
              })}
            </div>;
          })}
        </nav>
        <div className="navigation-footer"><span><Flame size={16} aria-hidden="true" />{progress.streakDays} օր</span><span>{progress.level}</span><small>{APP_VERSION}</small></div>
      </aside>

      {/* Main Content Area */}
      <StudyActivityContext.Provider value={{start: () => setSessionState(value => value === 'idle' ? 'active' : value), finish: () => setSessionState('idle')}}>
      <main id="learning-main" tabIndex={-1} className="app-main">
        <PWAManager
          installTargetId="header-install-actions"
          morningPracticeTime={progress.morningReminder?.reminderTime || progress.settings?.preferredMorningTime || '08:00'}
          timezone={progress.settings?.timezone || 'Asia/Yerevan'}
          morningReminderEnabled={progress.morningReminder?.isEnabled}
          morningReminderTopic={progress.morningReminder?.topic}
          morningReminderTaskCount={progress.morningReminder?.taskCount}
          onNavigateTab={navigateTab}
        />
        <div className="app-content mx-auto px-4 sm:px-6 md:px-8 py-6 md:py-8">
          {/* Top Status Bar */}
          {activeTab !== 'Dashboard' && (
          <div className="app-top-status hidden md:flex flex-wrap gap-3 items-center justify-between mb-6 pb-4 border-b border-slate-200/80 dark:border-slate-800/80">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                ԱՆԳԼԵՐԵՆԻ ՈՒՍՈՒՑՄԱՆ ԱՆՁՆԱԿԱՆ ՀԱՐԹԱԿ ·{' '}
                {getTimeStringInTimezone(progress.settings?.timezone || 'Asia/Yerevan')} (
                {progress.settings?.timezone || 'Asia/Yerevan'})
              </div>
              <div className="text-lg font-bold mt-0.5">
                Բարի գալուստ, {progress.userName} 👋
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setActiveTab('Profile')}
                className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 text-xs font-bold flex items-center gap-2 transition"
              >
                <User size={15} className="text-emerald-600" />
                <span>{progress.userName}</span>
              </button>
              <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold flex items-center gap-2">
                <Flame size={15} className="text-amber-500" />
                <span>{progress.streakDays} օր</span>
              </div>
              <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold flex items-center gap-2">
                <Award size={15} className="text-emerald-500" />
                <span>Մակարդակ՝ {progress.level}</span>
              </div>
              <button
                onClick={() => setActiveTab('Settings')}
                className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 transition"
                title="Կարգավորումներ"
              >
                <Settings size={16} />
              </button>
            </div>
          </div>
          )}

          {isLearning && <section aria-label="Պարապմունքի էկրանը" className="study-session-bar mb-5 p-3 rounded-xl border border-emerald-300 flex flex-wrap gap-3 items-center justify-between">
            <div><p>{sessionRunning ? 'Պարապմունքն ընթացքի մեջ է' : sessionState === 'paused' ? 'Պարապմունքն ընդմիջված է' : 'Պարապմունքն ավարտված է կամ դեռ չի սկսվել'}</p><p aria-live="polite" data-wake-status={wake.status} className="text-sm">{WAKE_STATUS_AM[wake.status]}</p></div>
            <div className="flex flex-wrap gap-2">
              {sessionRunning ? <button type="button" className="rounded-xl px-3 py-2 bg-emerald-600 text-white" onClick={() => setSessionState('paused')}>Ընդմիջել դասը</button> : <button type="button" className="rounded-xl px-3 py-2 bg-emerald-600 text-white" onClick={() => setSessionState('active')}>{sessionState === 'paused' ? 'Շարունակել դասը' : 'Սկսել պարապմունքը'}</button>}
              {sessionState !== 'idle' && <button type="button" className="rounded-xl border px-3 py-2" onClick={() => setSessionState('idle')}>Դադարեցնել դասը</button>}
            </div>
            <label className="flex gap-2 items-start text-sm"><input type="checkbox" checked={progress.settings.keepScreenAwake} onChange={event => handleUpdateSettings({keepScreenAwake:event.target.checked})} /><span>Դասի ընթացքում էկրանը միացված պահել</span></label>
            {['released','denied'].includes(wake.status) && <button type="button" className="underline" onClick={wake.retry}>Կրկին միացնել էկրանի պահումը</button>}
          </section>}
          {activeTab === 'Dashboard' && <DashboardView progress={progress} onOpenLesson={handleOpenLesson} onNavigate={navigateTab} canNavigate={tab => isCoursePageUnlocked(progress, tab)} />}

          {activeTab === 'Lessons' && (
            <LearningPlanView
              progress={progress}
              onSelectLesson={handleOpenLesson}
              onUpdateSentencePosition={handleUpdateSentencePosition}
              onCompleteLesson={handleCompleteLesson}
              onToggleSaveSentence={handleToggleSaveSentence}
              onSpeak={handleSpeak}
              onVerify={(lessonId, sentenceId, answer) => updateAndPersist(prev => {
                const lesson = getCourseLessons(prev.level).find(item => item.id === lessonId);
                if (!lesson || !canOpenCourseLesson(prev, lessonId)) return prev;
                const sentence = lesson.sentences[getFirstUnverifiedIndex(prev, lesson)];
                if (!sentence || sentence.id !== sentenceId || isCourseStepComplete(prev, sentenceId) || !answer.trim()) return prev;
                const correct = isCorrectWrittenAnswer(sentence, answer);
                const path = prev.learningPath!;
                return {...prev,
                  learningPath: {...path,
                    verifiedSentenceIds: correct ? Array.from(new Set([...path.verifiedSentenceIds, sentenceId])) : path.verifiedSentenceIds,
                    writtenSentenceIds: correct ? [...(path.writtenSentenceIds || []), sentenceId] : (path.writtenSentenceIds || []),
                  },
                  correctAnswersCount: prev.correctAnswersCount + (correct ? 1 : 0),
                  wrongAnswersCount: prev.wrongAnswersCount + (correct ? 0 : 1),
                };
              })}
              onVerifyCourseQuestion={(kind, questionId, answer) => updateAndPersist(prev => {
                if (prev.level !== 'A1' || !answer.trim() || !prev.learningPath) return prev;
                const question = (kind === 'reading' ? A1_CHAPTERS.flatMap(chapter => chapter.questions) : A1_FINAL_QUESTIONS).find(item => item.id === questionId);
                if (!question) return prev;
                const lesson = getCourseLessons('A1').find(item => item.id === question.lessonId);
                if (kind === 'reading' && (!lesson || !canOpenCourseLesson(prev, lesson.id) || !lesson.sentences.every(sentence => isCourseStepComplete(prev, sentence.id)))) return prev;
                if (kind === 'assessment' && !areCourseLessonsComplete(prev, 'A1')) return prev;
                const field = kind === 'reading' ? 'readingAnswerIds' : 'assessmentAnswerIds';
                const completed = prev.learningPath[field] || [];
                if (completed.includes(question.id)) return prev;
                const correct = isCorrectWrittenAnswer(question, answer);
                return {...prev,
                  learningPath: {...prev.learningPath, [field]: correct ? [...completed, question.id] : completed},
                  correctAnswersCount: prev.correctAnswersCount + (correct ? 1 : 0),
                  wrongAnswersCount: prev.wrongAnswersCount + (correct ? 0 : 1),
                };
              })}
              onAdvance={() => {const next = getNextCourseLevel(progress); if (next) handleChangeLevel(next);}}
            />
          )}

          {activeTab === 'Speed Check' && (
            <SpeedCheckView
              progress={progress}
              onSpeak={handleSpeak}
              onOpenLessons={() => setActiveTab('Lessons')}
              onRecordWordSuccess={() => {
                updateAndPersist((prev) => ({
                  ...prev,
                  correctAnswersCount: prev.correctAnswersCount + 1,
                }));
              }}
            />
          )}
          {false && (
            <div
            />
          )}

          {!coursePageUnlocked && <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <Lock size={28} className="text-amber-500" aria-hidden="true" />
            <h1 className="text-xl font-bold">Նախ ավարտիր {progress.level} դասապլանը</h1>
            <p className="text-sm leading-relaxed text-slate-500">Այս բաժինը դեռ փակ է։ Շարունակիր ընթացիկ դասը և անցիր բոլոր ստուգումները։</p>
            <button type="button" onClick={() => setActiveTab('Lessons')} className="rounded-xl bg-emerald-600 px-4 py-3 font-semibold text-white">Բացել իմ դասապլանը</button>
          </section>}
          {coursePageUnlocked && <>
          {activeTab === 'Exercises' && (
            <ExercisesView
              progress={progress}
              onSpeak={handleSpeak}
              onRecordExerciseResult={handleRecordExerciseResult}
            />
          )}

          {activeTab === 'Study Assistant' && (
            <TeacherView
              progress={progress}
              onSpeak={handleSpeak}
              onUpdateTeacherState={handleUpdateTeacherState}
            />
          )}

          {activeTab === 'Voice Practice' && (
            <VoicePracticeView
              progress={progress}
              onUpdateMorningTime={(time) => handleUpdateSettings({ preferredMorningTime: time })}
              onUpdateSpeechRate={(rate) => handleUpdateSettings({ speechRate: rate })}
              onRecordVoiceSession={handleRecordVoiceSession}
            />
          )}

          {activeTab === 'IT English' && (
            <ITEnglishView
              progress={progress}
              onSpeak={handleSpeak}
              onCompleteRoleplay={handleCompleteRoleplay}
            />
          )}

          {activeTab === 'Vocabulary' && (
            <VocabularyView
              progress={progress}
              onSpeak={handleSpeak}
              onToggleFavoriteWord={handleToggleFavoriteWord}
              onGradeSRSWord={handleGradeSRSWord}
            />
          )}

          {activeTab === 'Daily Words' && (
            <DailyWordsView
              userProgress={progress}
              onSaveProgress={(upd) => updateAndPersist(() => upd)}
              onNavigateTab={(tab, subId, step) => {
                setPageSubId(subId);
                setPageStep(step);
                setActiveTab((TAB_QUERY_MAP[tab.toLowerCase()] || tab) as NavTabId, subId, step);
              }}
              initialStep={pageStep}
            />
          )}

          {activeTab === 'Daily Questions' && (
            <DailyQuestionsView
              key={`${progress.profile.id}-${progress.level}-${getTodayDateString(progress.settings?.timezone)}`}
              userProgress={progress}
              onSaveProgress={(upd) => updateAndPersist(() => upd)}
              onNavigateTab={(tab, subId, step) => {
                setPageSubId(subId);
                setPageStep(step);
                setActiveTab((TAB_QUERY_MAP[tab.toLowerCase()] || tab) as NavTabId, subId, step);
              }}
              initialStep={pageStep}
            />
          )}

          {activeTab === 'Daily Conversations' && (
            <DailyConversationsView
              userProgress={progress}
              onSaveProgress={(upd) => updateAndPersist(() => upd)}
              onNavigateTab={(tab, subId, step) => {
                setPageSubId(subId);
                setPageStep(step);
                setActiveTab((TAB_QUERY_MAP[tab.toLowerCase()] || tab) as NavTabId, subId, step);
              }}
              initialTopicId={pageSubId}
              initialStep={pageStep}
            />
          )}

          {activeTab === 'Book Library' && (
            <BookLibraryView
              userProgress={progress}
              onSaveProgress={(upd) => updateAndPersist(() => upd)}
              onNavigateTab={(tab, subId, step) => {
                setPageSubId(subId);
                setPageStep(step);
                setActiveTab((TAB_QUERY_MAP[tab.toLowerCase()] || tab) as NavTabId, subId, step);
              }}
              initialItemId={pageSubId}
              initialStep={pageStep}
              initialMode={pageMode as any}
            />
          )}

          {activeTab === 'Grammar Academy' && (
            <GrammarAcademyView
              userProgress={progress}
              onSaveProgress={(upd) => updateAndPersist(() => upd)}
              onNavigateTab={(tab, subId, step) => {
                setPageSubId(subId);
                setPageStep(step);
                setActiveTab((TAB_QUERY_MAP[tab.toLowerCase()] || tab) as NavTabId, subId, step);
              }}
              initialTopicId={pageSubId}
              initialStep={pageStep}
            />
          )}

          {activeTab === 'Accent Academy' && (
            <AccentAcademyView
              userProgress={progress}
              onSaveProgress={(upd) => updateAndPersist(() => upd)}
              onNavigateTab={(tab, subId, step) => {
                setPageSubId(subId);
                setPageStep(step);
                setActiveTab((TAB_QUERY_MAP[tab.toLowerCase()] || tab) as NavTabId, subId, step);
              }}
              initialModuleId={pageSubId}
              initialStep={pageStep}
            />
          )}

          {activeTab === 'Translation' && <TranslationView onSpeak={handleSpeak} />}

          {activeTab === 'My Progress' && (
            <LearningHistoryView
              progress={progress}
              startInPlacementMode={startInPlacement}
              onResumeLessonAtSentence={(lessonId, sIdx) => handleOpenLesson(lessonId, sIdx)}
              onCompletePlacement={handleCompletePlacement}
              onResolveMistake={handleResolveMistake}
              onNavigate={(tab) => setActiveTab(tab as NavTabId)}
              onSpeak={handleSpeak}
            />
          )}

          {activeTab === 'Profile' && (
            <ProfileView
              progress={progress}
              onUpdateProfile={handleUpdateProfile}
              onUpdateDraft={patch => updateAndPersist(prev => ({...prev, profileDraft: {...getProfileDraft(prev), ...patch, userId: prev.profile.id}}))}
              onDiscardDraft={() => updateAndPersist(prev => ({...prev, profileDraft: undefined}))}
              onOpenLesson={(lessonId) => handleOpenLesson(lessonId, 0)}
              onSpeak={handleSpeak}
            />
          )}

          {activeTab === 'Settings' && (
            <SettingsView
              progress={progress}
              onUpdateSettings={handleUpdateSettings}
              onUpdateMorningReminder={handleUpdateMorningReminder}
              onChangeLevel={handleChangeLevel}
              onExportJson={handleExportJson}
              onImportJson={handleImportJson}
              onExportSqlite={handleExportSqlite}
              onImportSqlite={handleImportSqlite}
              onWipeAllData={handleWipeAllData}
              onSpeak={handleSpeak}
              onProgressLoadedFromCloud={handleProgressLoadedFromCloud}
            />
          )}
          </>}
        </div>
      </main>
      </StudyActivityContext.Provider>

      {/* Mobile Bottom Navigation Bar (PWA Native App Experience) */}
      <nav
        aria-label="Հիմնական բաժիններ"
        className="app-bottom-nav fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 px-2 py-1.5 flex items-center justify-around shadow-lg"
      >
        <button
          onClick={() => {
            setStartInPlacement(false);
            setActiveTab('Dashboard');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition ${
            activeTab === 'Dashboard'
              ? 'text-emerald-600 dark:text-emerald-400 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <LayoutDashboard size={20} />
          <span className="text-[10px] mt-0.5">Գլխավոր</span>
        </button>

        <button
          onClick={() => {
            setStartInPlacement(false);
            setActiveTab('Lessons');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition ${
            activeTab === 'Lessons'
              ? 'text-emerald-600 dark:text-emerald-400 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <BookOpen size={20} />
          <span className="text-[10px] mt-0.5">Դասապլան</span>
        </button>

        {isCoursePageUnlocked(progress, 'Exercises') && <button
          onClick={() => {
            setStartInPlacement(false);
            setActiveTab('Exercises');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition ${
            activeTab === 'Exercises'
              ? 'text-emerald-600 dark:text-emerald-400 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Brain size={20} />
          <span className="text-[10px] mt-0.5">Վարժանք</span>
        </button>}

        {isCoursePageUnlocked(progress, 'Voice Practice') && <button
          onClick={() => {
            setStartInPlacement(false);
            setActiveTab('Voice Practice');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition ${
            activeTab === 'Voice Practice'
              ? 'text-emerald-600 dark:text-emerald-400 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Mic size={20} />
          <span className="text-[10px] mt-0.5">Ձայնային</span>
        </button>}

        <button
          onClick={() => {
            setStartInPlacement(false);
            setActiveTab('Profile');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition ${
            activeTab === 'Profile'
              ? 'text-emerald-600 dark:text-emerald-400 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <User size={20} />
          <span className="text-[10px] mt-0.5">Պրոֆիլ</span>
        </button>
      </nav>
      <CloudAuthModal
        isOpen={cloudModalOpen}
        onClose={() => {
          setCloudModalOpen(false);
          setCloudSession(getStoredCloudSession());
        }}
        currentProgress={progress}
        onProgressLoadedFromCloud={handleProgressLoadedFromCloud}
      />
    </div>
  );
}
