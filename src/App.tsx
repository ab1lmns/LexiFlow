import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Plus, Layers, Star } from 'lucide-react';
import { User } from '@supabase/supabase-js';
import {
  CEFRLevel,
  Deck,
  StudyMode,
  ThemeId,
  UserStats,
  WordCard,
  WordProgress,
} from './types';
import { supabase } from './lib/supabase';
import {
  deleteCloudDeck,
  fetchCloudUserData,
  upsertCloudDeck,
  upsertCloudDecksBatch,
  upsertCloudProgressBatch,
  upsertCloudUserStats,
  upsertCloudWordProgress,
} from './services/supabaseSync';
import { AuthModal } from './components/AuthModal';
import {
  AmbientBackground,
  PageTransition,
  StaggerContainer,
  StaggerItem,
} from './components/MotionPrimitives';
import { BUILTIN_CEFR_DECKS } from './data/cefrDecks';
import {
  parseSmartWordStack,
  enrichSingleCardOnline,
  finalizeCards,
} from './data/offlineDictionary';
import { Navbar, NavTab } from './components/Navbar';
import { HomeView } from './components/HomeView';
import { CefrCatalogView } from './components/CefrCatalogView';
import { DeckCard } from './components/DeckCard';
import { DeckDetailView } from './components/DeckDetailView';
import { BulkImportModal } from './components/BulkImportModal';
import { FlashcardsMode } from './components/modes/FlashcardsMode';
import { LearnMode } from './components/modes/LearnMode';
import { MatchMode } from './components/modes/MatchMode';
import { WriteMode } from './components/modes/WriteMode';
import { SprintMode } from './components/modes/SprintMode';
import { BuilderMode } from './components/modes/BuilderMode';
import { TestMode } from './components/modes/TestMode';
import { ContextMode } from './components/modes/ContextMode';

const STORAGE_KEYS = {
  CUSTOM_DECKS: 'lexiflow_custom_decks_v1',
  PROGRESS: 'lexiflow_word_progress_v1',
  STATS: 'lexiflow_user_stats_v1',
};

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

const DEFAULT_STATS: UserStats = {
  xp: 0,
  streak: 1,
  lastStudyDate: todayISO(),
  totalReviewed: 0,
  bestMatchTimes: {},
  bestSprintScores: {},
  soundEnabled: true,
  theme: 'amber-noir',
};

export function App() {
  const [customDecks, setCustomDecks] = useState<Deck[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CUSTOM_DECKS);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [progressMap, setProgressMap] = useState<Record<string, WordProgress>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PROGRESS);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [stats, setStats] = useState<UserStats>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.STATS);
      return saved ? { ...DEFAULT_STATS, ...JSON.parse(saved) } : DEFAULT_STATS;
    } catch {
      return DEFAULT_STATS;
    }
  });

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [cefrInitialLevel, setCefrInitialLevel] = useState<CEFRLevel | 'ALL'>('ALL');
  const [selectedDeck, setSelectedDeck] = useState<Deck | null>(null);
  const [activeMode, setActiveMode] = useState<StudyMode | null>(null);

  // Import / Edit Modal state
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [editingDeck, setEditingDeck] = useState<Deck | null>(null);
  const [prefillImportDeck, setPrefillImportDeck] = useState<Deck | null>(null);

  // Supabase Auth & Sync state
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const statsSyncTimerRef = useRef<number | null>(null);
  const skipNextStatsSyncRef = useRef(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CUSTOM_DECKS, JSON.stringify(customDecks));
  }, [customDecks]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(progressMap));
  }, [progressMap]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.STATS, JSON.stringify(stats));
  }, [stats]);

  const syncWithCloud = useCallback(async (user: User) => {
    setSyncStatus('syncing');
    try {
      const cloud = await fetchCloudUserData(user.id);

      // Merge local & cloud custom decks
      setCustomDecks((localDecks) => {
        const mergedMap = new Map<string, Deck>();
        for (const d of cloud.customDecks) mergedMap.set(d.id, d);
        const missingInCloud: Deck[] = [];
        for (const d of localDecks) {
          if (!mergedMap.has(d.id)) {
            mergedMap.set(d.id, d);
            missingInCloud.push(d);
          }
        }
        if (missingInCloud.length > 0) {
          upsertCloudDecksBatch(user.id, missingInCloud).catch(console.error);
        }
        return Array.from(mergedMap.values()).sort((a, b) => b.createdAt - a.createdAt);
      });

      // Merge local & cloud progress
      setProgressMap((localProgress) => {
        const merged: Record<string, WordProgress> = { ...localProgress };
        const toUpload: Record<string, WordProgress> = {};

        for (const [cardId, cp] of Object.entries(cloud.progressMap)) {
          const lp = merged[cardId];
          if (!lp || (cp.lastReviewed ?? 0) >= (lp.lastReviewed ?? 0)) {
            merged[cardId] = cp;
          }
        }
        for (const [cardId, lp] of Object.entries(localProgress)) {
          const cp = cloud.progressMap[cardId];
          if (!cp || (lp.lastReviewed ?? 0) > (cp.lastReviewed ?? 0)) {
            toUpload[cardId] = lp;
          }
        }
        if (Object.keys(toUpload).length > 0) {
          upsertCloudProgressBatch(user.id, toUpload).catch(console.error);
        }
        return merged;
      });

      // Merge stats (keep higher XP / totalReviewed)
      setStats((localStats) => {
        if (!cloud.stats) {
          upsertCloudUserStats(user.id, localStats).catch(console.error);
          return localStats;
        }
        const mergedStats: UserStats =
          localStats.xp > cloud.stats.xp
            ? localStats
            : { ...localStats, ...cloud.stats };
        skipNextStatsSyncRef.current = true;
        return mergedStats;
      });

      setSyncStatus('synced');
      setLastSyncedAt(Date.now());
    } catch (err) {
      console.error('Supabase sync error:', err);
      setSyncStatus('error');
    }
  }, []);

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user ?? null;
      setCloudUser(user);
      if (user) {
        syncWithCloud(user);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user ?? null;
      setCloudUser(user);
      if (user) {
        syncWithCloud(user);
      } else {
        setSyncStatus('idle');
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [syncWithCloud]);

  // Debounced sync for stats changes when signed in
  useEffect(() => {
    if (!cloudUser) return;
    if (skipNextStatsSyncRef.current) {
      skipNextStatsSyncRef.current = false;
      return;
    }
    if (statsSyncTimerRef.current) {
      window.clearTimeout(statsSyncTimerRef.current);
    }
    statsSyncTimerRef.current = window.setTimeout(() => {
      upsertCloudUserStats(cloudUser.id, stats)
        .then(() => {
          setSyncStatus('synced');
          setLastSyncedAt(Date.now());
        })
        .catch(() => setSyncStatus('error'));
    }, 800);

    return () => {
      if (statsSyncTimerRef.current) {
        window.clearTimeout(statsSyncTimerRef.current);
      }
    };
  }, [stats, cloudUser]);

  const activeTheme: ThemeId = stats.theme || 'amber-noir';

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', activeTheme);
  }, [activeTheme]);

  const allDecks = useMemo(
    () => [...customDecks, ...BUILTIN_CEFR_DECKS],
    [customDecks]
  );

  // Collect all starred cards across every deck
  const starredCards: WordCard[] = useMemo(() => {
    const map = new Map<string, WordCard>();
    for (const d of allDecks) {
      for (const c of d.cards) {
        if (progressMap[c.id]?.starred) {
          map.set(c.id, c);
        }
      }
    }
    return Array.from(map.values());
  }, [allDecks, progressMap]);

  const bumpActivityStats = (xpGain: number) => {
    const today = todayISO();
    setStats((prev) => {
      let nextStreak = prev.streak;
      if (prev.lastStudyDate !== today) {
        const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
        nextStreak = prev.lastStudyDate === yesterday ? prev.streak + 1 : 1;
      }
      return {
        ...prev,
        xp: prev.xp + xpGain,
        streak: nextStreak,
        lastStudyDate: today,
        totalReviewed: prev.totalReviewed + 1,
      };
    });
  };

  const handleRecordResult = (cardId: string, correct: boolean, xpGain = 10) => {
    setProgressMap((prev) => {
      const cur = prev[cardId] || {
        mastery: 0,
        correctCount: 0,
        wrongCount: 0,
        starred: false,
      };
      const delta = correct ? 34 : -20;
      const nextMastery = Math.max(0, Math.min(100, cur.mastery + delta));
      const updatedEntry: WordProgress = {
        ...cur,
        mastery: nextMastery,
        correctCount: cur.correctCount + (correct ? 1 : 0),
        wrongCount: cur.wrongCount + (correct ? 0 : 1),
        lastReviewed: Date.now(),
      };
      if (cloudUser) {
        upsertCloudWordProgress(cloudUser.id, cardId, updatedEntry).catch(console.error);
      }
      return {
        ...prev,
        [cardId]: updatedEntry,
      };
    });
    bumpActivityStats(xpGain);
  };

  const handleToggleStar = (cardId: string) => {
    setProgressMap((prev) => {
      const cur = prev[cardId] || {
        mastery: 0,
        correctCount: 0,
        wrongCount: 0,
        starred: false,
      };
      const updatedEntry: WordProgress = {
        ...cur,
        starred: !cur.starred,
      };
      if (cloudUser) {
        upsertCloudWordProgress(cloudUser.id, cardId, updatedEntry).catch(console.error);
      }
      return {
        ...prev,
        [cardId]: updatedEntry,
      };
    });
  };

  const handleFinishMatch = (seconds: number, xpGain: number) => {
    if (!selectedDeck) return;
    setStats((prev) => {
      const curBest = prev.bestMatchTimes[selectedDeck.id];
      return {
        ...prev,
        xp: prev.xp + xpGain,
        totalReviewed: prev.totalReviewed + 6,
        bestMatchTimes: {
          ...prev.bestMatchTimes,
          [selectedDeck.id]: curBest ? Math.min(curBest, seconds) : seconds,
        },
      };
    });
  };

  const handleFinishSprint = (score: number, xpGain: number) => {
    if (!selectedDeck) return;
    setStats((prev) => {
      const curBest = prev.bestSprintScores[selectedDeck.id] || 0;
      return {
        ...prev,
        xp: prev.xp + xpGain,
        totalReviewed: prev.totalReviewed + 10,
        bestSprintScores: {
          ...prev.bestSprintScores,
          [selectedDeck.id]: Math.max(curBest, score),
        },
      };
    });
  };

  const handleSaveDeck = (newDeck: Deck, launchImmediately: boolean) => {
    setCustomDecks((prev) => {
      const exists = prev.some((d) => d.id === newDeck.id);
      if (exists) {
        return prev.map((d) => (d.id === newDeck.id ? newDeck : d));
      }
      return [newDeck, ...prev];
    });
    if (cloudUser) {
      upsertCloudDeck(cloudUser.id, newDeck).catch(console.error);
    }
    setEditingDeck(null);
    setPrefillImportDeck(null);

    if (launchImmediately) {
      setSelectedDeck(newDeck);
      setActiveMode('flashcards');
    } else {
      setSelectedDeck(newDeck);
      setActiveMode(null);
    }
  };

  const handleDeleteDeck = (deckId: string) => {
    setCustomDecks((prev) => prev.filter((d) => d.id !== deckId));
    if (cloudUser) {
      deleteCloudDeck(cloudUser.id, deckId).catch(console.error);
    }
    setSelectedDeck(null);
    setActiveMode(null);
  };

  const handleOpenQuickPaste = async (rawText?: string) => {
    if (rawText && rawText.trim()) {
      const parsed = parseSmartWordStack(rawText);
      const tempDeck: Deck = {
        id: `custom-${Date.now()}`,
        title: `Мой сет (${parsed.length} слов)`,
        description: 'Создано через быстрый импорт стопки слов',
        level: 'CUSTOM',
        category: 'Мои подборки',
        icon: '⚡',
        gradient: 'from-violet-600 to-indigo-600',
        isBuiltIn: false,
        createdAt: Date.now(),
        cards: parsed.map((p) => ({
          id: p.id,
          term: p.term,
          translation: p.translation,
          phonetic: p.phonetic,
          partOfSpeech: p.partOfSpeech,
          example: p.example,
        })),
      };
      setPrefillImportDeck(tempDeck);
      setEditingDeck(tempDeck);
      setIsImportOpen(true);

      const needsOnline = parsed.some((p) => !p.translation.trim());
      if (needsOnline) {
        const enriched = await Promise.all(parsed.map((p) => enrichSingleCardOnline(p)));
        setEditingDeck((curr) =>
          curr && curr.id === tempDeck.id
            ? { ...curr, cards: finalizeCards(enriched) }
            : curr
        );
      }
    } else {
      setEditingDeck(null);
      setPrefillImportDeck(null);
      setIsImportOpen(true);
    }
  };

  const handleLaunchRandomLevelMix = (level: CEFRLevel | 'ALL') => {
    const sourceDecks =
      level === 'ALL'
        ? BUILTIN_CEFR_DECKS
        : BUILTIN_CEFR_DECKS.filter((d) => d.level === level);
    const pool = sourceDecks.flatMap((d) => d.cards);
    const sample = [...pool].sort(() => Math.random() - 0.5).slice(0, 15);
    const mixDeck: Deck = {
      id: `mix-${level}`,
      title: level === 'ALL' ? 'Супер-микс A1–C1' : `Блиц-микс уровня ${level}`,
      description: 'Случайная подборка из 15 слов выбранного уровня для быстрой разминки.',
      level: level === 'ALL' ? 'B1' : level,
      category: 'Случайный микс',
      icon: '🎲',
      gradient: 'from-violet-600 to-cyan-500',
      isBuiltIn: true,
      createdAt: Date.now(),
      cards: sample,
    };
    setSelectedDeck(mixDeck);
    setActiveMode('flashcards');
  };

  // Keep selectedDeck synced if edited
  const liveSelectedDeck = useMemo(() => {
    if (!selectedDeck) return null;
    const updatedCustom = customDecks.find((d) => d.id === selectedDeck.id);
    return updatedCustom || selectedDeck;
  }, [selectedDeck, customDecks]);

  return (
    <div className="min-h-screen text-t-primary flex flex-col relative">
      <AmbientBackground />

      <Navbar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          setSelectedDeck(null);
          setActiveMode(null);
          if (tab === 'cefr') setCefrInitialLevel('ALL');
        }}
        onOpenImport={() => {
          setEditingDeck(null);
          setIsImportOpen(true);
        }}
        stats={stats}
        starredCount={starredCards.length}
        onToggleSound={() =>
          setStats((s) => ({ ...s, soundEnabled: !s.soundEnabled }))
        }
        activeTheme={activeTheme}
        onSelectTheme={(theme) => setStats((s) => ({ ...s, theme }))}
        cloudUserEmail={cloudUser?.email}
        syncStatus={syncStatus}
        onOpenAuth={() => setIsAuthOpen(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
        <AnimatePresence mode="wait">
          {liveSelectedDeck && activeMode ? (
            <PageTransition key={`mode-${activeMode}-${liveSelectedDeck.id}`}>
              {activeMode === 'flashcards' && (
                <FlashcardsMode
                  deck={liveSelectedDeck}
                  progressMap={progressMap}
                  soundEnabled={stats.soundEnabled}
                  onExit={() => setActiveMode(null)}
                  onRecordResult={handleRecordResult}
                  onToggleStar={handleToggleStar}
                />
              )}
              {activeMode === 'learn' && (
                <LearnMode
                  deck={liveSelectedDeck}
                  soundEnabled={stats.soundEnabled}
                  onExit={() => setActiveMode(null)}
                  onRecordResult={handleRecordResult}
                />
              )}
              {activeMode === 'match' && (
                <MatchMode
                  deck={liveSelectedDeck}
                  bestTime={stats.bestMatchTimes[liveSelectedDeck.id]}
                  soundEnabled={stats.soundEnabled}
                  onExit={() => setActiveMode(null)}
                  onFinishMatch={handleFinishMatch}
                />
              )}
              {activeMode === 'write' && (
                <WriteMode
                  deck={liveSelectedDeck}
                  soundEnabled={stats.soundEnabled}
                  onExit={() => setActiveMode(null)}
                  onRecordResult={handleRecordResult}
                />
              )}
              {activeMode === 'sprint' && (
                <SprintMode
                  deck={liveSelectedDeck}
                  bestScore={stats.bestSprintScores[liveSelectedDeck.id]}
                  soundEnabled={stats.soundEnabled}
                  onExit={() => setActiveMode(null)}
                  onFinishSprint={handleFinishSprint}
                />
              )}
              {activeMode === 'builder' && (
                <BuilderMode
                  deck={liveSelectedDeck}
                  soundEnabled={stats.soundEnabled}
                  onExit={() => setActiveMode(null)}
                  onRecordResult={handleRecordResult}
                />
              )}
              {activeMode === 'context' && (
                <ContextMode
                  deck={liveSelectedDeck}
                  soundEnabled={stats.soundEnabled}
                  onExit={() => setActiveMode(null)}
                  onRecordResult={handleRecordResult}
                />
              )}
              {activeMode === 'test' && (
                <TestMode
                  deck={liveSelectedDeck}
                  soundEnabled={stats.soundEnabled}
                  onExit={() => setActiveMode(null)}
                  onRecordResult={handleRecordResult}
                />
              )}
            </PageTransition>
          ) : liveSelectedDeck ? (
            <PageTransition key={`detail-${liveSelectedDeck.id}`}>
              <DeckDetailView
                deck={liveSelectedDeck}
                progressMap={progressMap}
                stats={stats}
                onBack={() => setSelectedDeck(null)}
                onStartMode={(m) => setActiveMode(m)}
                onToggleStar={handleToggleStar}
                onEditOrClone={(d) => {
                  setEditingDeck(d);
                  setIsImportOpen(true);
                }}
                onDeleteDeck={handleDeleteDeck}
              />
            </PageTransition>
          ) : activeTab === 'home' ? (
            <PageTransition key="tab-home">
              <HomeView
                customDecks={customDecks}
                progressMap={progressMap}
                stats={stats}
                onOpenImportWithText={handleOpenQuickPaste}
                onSelectDeck={(d) => setSelectedDeck(d)}
                onJumpToLevel={(lvl) => {
                  setCefrInitialLevel(lvl);
                  setActiveTab('cefr');
                }}
              />
            </PageTransition>
          ) : activeTab === 'cefr' ? (
            <PageTransition key={`tab-cefr-${cefrInitialLevel}`}>
              <CefrCatalogView
                progressMap={progressMap}
                initialLevel={cefrInitialLevel}
                onSelectDeck={(d) => setSelectedDeck(d)}
                onLaunchRandomLevelMix={handleLaunchRandomLevelMix}
              />
            </PageTransition>
          ) : activeTab === 'my-decks' ? (
            <PageTransition key="tab-my-decks" className="space-y-6 pb-16">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-t-muted font-bold">
                    Personal Decks
                  </div>
                  <h1 className="font-display text-2xl sm:text-4xl font-black text-t-primary mt-1">
                    Мои модули ({customDecks.length})
                  </h1>
                  <p className="text-sm text-t-secondary mt-1">
                    Все ваши собственные списки слов, созданные через умный импорт
                  </p>
                </div>
                <button
                  onClick={() => {
                    setEditingDeck(null);
                    setIsImportOpen(true);
                  }}
                  className="btn-primary flex items-center gap-2 px-5 py-3 rounded-2xl font-bold text-sm"
                >
                  <Plus className="w-4 h-4" />
                  Создать новый модуль
                </button>
              </div>

              {customDecks.length === 0 ? (
                <div className="surface-card rounded-[28px] p-12 text-center space-y-4 max-w-xl mx-auto">
                  <div className="w-16 h-16 rounded-2xl accent-badge mx-auto flex items-center justify-center">
                    <Layers className="w-8 h-8" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-t-primary">
                    Пока нет личных модулей
                  </h3>
                  <p className="text-sm text-t-secondary">
                    Вставьте любую стопку слов (с переводами или просто списком на английском), и мы мгновенно сделаем из них интерактивные карточки!
                  </p>
                  <button
                    onClick={() => {
                      setEditingDeck(null);
                      setIsImportOpen(true);
                    }}
                    className="btn-primary px-6 py-3 rounded-2xl font-bold text-sm"
                  >
                    Вставить стопку слов ✨
                  </button>
                </div>
              ) : (
                <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {customDecks.map((d) => (
                    <StaggerItem key={d.id}>
                      <DeckCard
                        deck={d}
                        progressMap={progressMap}
                        onClick={() => setSelectedDeck(d)}
                      />
                    </StaggerItem>
                  ))}
                </StaggerContainer>
              )}
            </PageTransition>
          ) : (
            <PageTransition key="tab-starred" className="space-y-6 pb-16">
              {starredCards.length === 0 ? (
                <div className="surface-card rounded-[28px] p-12 text-center space-y-4 max-w-xl mx-auto mt-6">
                  <div className="w-16 h-16 rounded-2xl accent-badge mx-auto flex items-center justify-center">
                    <Star className="w-8 h-8" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-t-primary">
                    В «Сложных словах» пока пусто
                  </h3>
                  <p className="text-sm text-t-secondary">
                    Нажимайте на звёздочку ⭐ на любой карточке во время учёбы, чтобы собрать персональный модуль самых трудных слов!
                  </p>
                </div>
              ) : (
                <DeckDetailView
                  deck={{
                    id: 'starred-virtual',
                    title: 'Избранные сложные слова',
                    description:
                      'Ваша личная подборка трудных слов со звёздочкой для прицельной проработки.',
                    level: 'CUSTOM',
                    category: 'Приоритетное повторение',
                    icon: '⭐',
                    gradient: 'from-amber-500 to-orange-600',
                    isBuiltIn: true,
                    createdAt: Date.now(),
                    cards: starredCards,
                  }}
                  progressMap={progressMap}
                  stats={stats}
                  onBack={() => setActiveTab('home')}
                  onStartMode={(m) => {
                    setSelectedDeck({
                      id: 'starred-virtual',
                      title: 'Избранные сложные слова',
                      description: 'Ваша личная подборка трудных слов со звёздочкой.',
                      level: 'CUSTOM',
                      category: 'Приоритетное повторение',
                      icon: '⭐',
                      gradient: 'from-amber-500 to-orange-600',
                      isBuiltIn: true,
                      createdAt: Date.now(),
                      cards: starredCards,
                    });
                    setActiveMode(m);
                  }}
                  onToggleStar={handleToggleStar}
                  onEditOrClone={(d) => {
                    setEditingDeck(d);
                    setIsImportOpen(true);
                  }}
                />
              )}
            </PageTransition>
          )}
        </AnimatePresence>
      </main>

      <BulkImportModal
        isOpen={isImportOpen}
        onClose={() => {
          setIsImportOpen(false);
          setEditingDeck(null);
          if (prefillImportDeck) setPrefillImportDeck(null);
        }}
        onSaveDeck={handleSaveDeck}
        editingDeck={editingDeck}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        user={cloudUser}
        syncStatus={syncStatus}
        lastSyncedAt={lastSyncedAt}
        onForceSync={() => cloudUser && syncWithCloud(cloudUser)}
        onSignOut={async () => {
          if (supabase) {
            await supabase.auth.signOut();
          }
          setIsAuthOpen(false);
        }}
      />
    </div>
  );
}

export default App;
