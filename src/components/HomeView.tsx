import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Wand2,
  BookOpen,
  Sparkles,
  Flame,
  Trophy,
  CheckCircle2,
  ArrowRight,
  Zap,
  Layers,
  ArrowUpRight,
} from 'lucide-react';
import { CEFRLevel, Deck, UserStats, WordProgress } from '../types';
import { BUILTIN_CEFR_DECKS, CEFR_LEVEL_META } from '../data/cefrDecks';
import { DeckCard } from './DeckCard';
import {
  AnimatedCounter,
  AnimatedProgressBar,
  EASE_EXPO,
  SpotlightCard,
  StaggerContainer,
  StaggerItem,
} from './MotionPrimitives';

interface HomeViewProps {
  customDecks: Deck[];
  progressMap: Record<string, WordProgress>;
  stats: UserStats;
  onOpenImportWithText: (prefillText?: string) => void;
  onSelectDeck: (deck: Deck) => void;
  onJumpToLevel: (level: CEFRLevel | 'ALL') => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  customDecks,
  progressMap,
  stats,
  onOpenImportWithText,
  onSelectDeck,
  onJumpToLevel,
}) => {
  const [quickPaste, setQuickPaste] = useState('');

  const masteredCount = Object.values(progressMap).filter((p) => p.mastery >= 80).length;
  const learningCount = Object.values(progressMap).filter(
    (p) => p.mastery > 0 && p.mastery < 80
  ).length;
  const userLevel = Math.floor(stats.xp / 250) + 1;
  const xpIntoLevel = stats.xp % 250;
  const quickLines = quickPaste
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean).length;

  const featuredDecks = [
    BUILTIN_CEFR_DECKS[0], // A1
    BUILTIN_CEFR_DECKS[5], // A2 Travel
    BUILTIN_CEFR_DECKS[14], // B1 Phrasal Verbs
    BUILTIN_CEFR_DECKS[16], // B2 IT
    BUILTIN_CEFR_DECKS[20], // C1 Academic
    BUILTIN_CEFR_DECKS[24], // C1 Idioms
  ];

  const handleQuickCreate = () => {
    onOpenImportWithText(quickPaste);
    setQuickPaste('');
  };

  return (
    <div className="space-y-12 pb-16">
      {/* EDITORIAL HERO SECTION */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EASE_EXPO }}
        className="relative rounded-[32px] surface-card p-6 sm:p-10 lg:p-12 overflow-hidden"
        style={{ borderColor: 'var(--border-strong)' }}
      >
        {/* Subtle Decorative Corner Glows */}
        <div
          className="absolute -top-28 -left-24 w-80 h-80 rounded-full blur-[95px] pointer-events-none opacity-80"
          style={{ background: 'var(--orb-1)' }}
        />
        <div
          className="absolute -bottom-32 -right-24 w-96 h-96 rounded-full blur-[110px] pointer-events-none opacity-75"
          style={{ background: 'var(--orb-2)' }}
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Editorial Pitch */}
          <div className="lg:col-span-7 space-y-6">
            <motion.div
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.08, duration: 0.4, ease: EASE_EXPO }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-mono font-bold tracking-wide accent-badge"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>8 РЕЖИМОВ • УМНЫЕ 3D-КАРТОЧКИ • A1–C1</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.14, duration: 0.5, ease: EASE_EXPO }}
              className="font-display text-3xl sm:text-5xl font-black text-t-primary leading-[1.08] tracking-tight"
            >
              Запоминай слова{' '}
              <span className="accent-gradient-text">быстрее</span>
              <br className="hidden sm:block" /> и с удовольствием
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.45, ease: EASE_EXPO }}
              className="text-t-secondary text-sm sm:text-base lg:text-lg leading-relaxed max-w-2xl"
            >
              Вставьте любой список слов —{' '}
              <strong className="text-t-primary font-bold">даже без переводов</strong> — и
              LexiFlow мгновенно соберёт карточки с переводом, транскрипцией, озвучкой и
              интерактивными тренажёрами.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.26, duration: 0.45, ease: EASE_EXPO }}
              className="flex flex-wrap items-center gap-3 pt-1"
            >
              <motion.button
                whileHover={{ scale: 1.03, y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onOpenImportWithText()}
                className="btn-primary flex items-center gap-2.5 px-6 py-3.5 rounded-2xl font-bold text-sm sm:text-base"
              >
                <Wand2 className="w-5 h-5" />
                <span>Умный импорт слов</span>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.03, y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onJumpToLevel('ALL')}
                className="surface-chip flex items-center gap-2.5 px-6 py-3.5 rounded-2xl font-bold text-sm sm:text-base text-t-primary"
              >
                <BookOpen className="w-5 h-5" style={{ color: 'var(--accent-1)' }} />
                <span>Каталог A1–C1</span>
              </motion.button>
            </motion.div>
          </div>

          {/* Right Instant Paste Studio Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ delay: 0.18, duration: 0.5, ease: EASE_EXPO }}
            className="lg:col-span-5"
          >
            <div
              className="rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4 relative overflow-hidden"
              style={{
                background: 'var(--bg-surface-solid)',
                border: '1px solid var(--border-strong)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-[11px] font-mono font-bold uppercase tracking-wider flex items-center gap-1.5"
                  style={{ color: 'var(--accent-1)' }}
                >
                  <Zap className="w-3.5 h-3.5 fill-current" />
                  Быстрый импорт
                </span>
                <div className="flex items-center gap-2">
                  {quickLines > 0 && (
                    <motion.span
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="px-2 py-0.5 rounded-md text-[11px] font-mono font-bold accent-badge"
                    >
                      {quickLines} строк
                    </motion.span>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setQuickPaste(
                        'serendipity\nresilient\nbreakthrough\nephemeral\ncut corners — халтурить'
                      )
                    }
                    className="text-xs font-semibold text-t-secondary hover:text-t-primary underline underline-offset-4 transition-colors"
                  >
                    Пример
                  </button>
                </div>
              </div>

              <textarea
                value={quickPaste}
                onChange={(e) => setQuickPaste(e.target.value)}
                rows={5}
                placeholder={`Вставьте слова столбиком:\napple\nnegotiate\nubiquitous\nили: vivid — яркий`}
                className="w-full rounded-2xl surface-input p-4 text-sm font-mono outline-none resize-none leading-relaxed"
              />

              <motion.button
                whileHover={{ scale: 1.015 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={handleQuickCreate}
                className="btn-primary w-full py-3.5 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2"
              >
                <Wand2 className="w-4 h-4" />
                <span>
                  {quickPaste.trim()
                    ? 'Собрать карточки и перевести'
                    : 'Открыть конструктор сетов'}
                </span>
              </motion.button>
            </div>
          </motion.div>
        </div>
      </motion.section>

      {/* KINETIC STATS STRIP */}
      <StaggerContainer className="grid grid-cols-2 lg:grid-cols-4 gap-4" delay={0.08}>
        <StaggerItem>
          <SpotlightCard className="p-5 rounded-2xl h-full">
            <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-t-muted">
              <span>Уровень</span>
              <Trophy className="w-4 h-4" style={{ color: 'var(--accent-1)' }} />
            </div>
            <div className="font-display text-2xl font-extrabold text-t-primary mt-2 flex items-baseline gap-2">
              <span>LV.{userLevel}</span>
              <span className="text-xs font-mono font-semibold text-t-muted">
                <AnimatedCounter value={stats.xp} /> XP
              </span>
            </div>
            <div className="mt-3">
              <AnimatedProgressBar percent={(xpIntoLevel / 250) * 100} className="h-1.5" />
            </div>
          </SpotlightCard>
        </StaggerItem>

        <StaggerItem>
          <SpotlightCard className="p-5 rounded-2xl h-full">
            <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-t-muted">
              <span>Серия дней</span>
              <Flame className="w-4 h-4 fill-current" style={{ color: 'var(--accent-2)' }} />
            </div>
            <div className="font-display text-2xl font-extrabold text-t-primary mt-2">
              <AnimatedCounter value={stats.streak} /> дн.
            </div>
            <div className="text-xs text-t-muted mt-1.5">Ритм формирует память</div>
          </SpotlightCard>
        </StaggerItem>

        <StaggerItem>
          <SpotlightCard className="p-5 rounded-2xl h-full">
            <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-t-muted">
              <span>Выучено</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="font-display text-2xl font-extrabold text-emerald-500 mt-2">
              <AnimatedCounter value={masteredCount} />
            </div>
            <div className="text-xs text-t-muted mt-1.5">
              В процессе: <strong className="text-t-secondary">{learningCount}</strong>
            </div>
          </SpotlightCard>
        </StaggerItem>

        <StaggerItem>
          <SpotlightCard className="p-5 rounded-2xl h-full">
            <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-t-muted">
              <span>Практика</span>
              <Layers className="w-4 h-4" style={{ color: 'var(--accent-1)' }} />
            </div>
            <div className="font-display text-2xl font-extrabold text-t-primary mt-2">
              <AnimatedCounter value={stats.totalReviewed} />
            </div>
            <div className="text-xs text-t-muted mt-1.5">Ответов во всех режимах</div>
          </SpotlightCard>
        </StaggerItem>
      </StaggerContainer>

      {/* CEFR ROADMAP STRIP */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-t-muted font-bold">
              CEFR Curriculum
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-t-primary mt-1">
              Маршрут от A1 до C1
            </h2>
          </div>
          <motion.button
            whileHover={{ x: 3 }}
            onClick={() => onJumpToLevel('ALL')}
            className="flex items-center gap-1.5 text-xs sm:text-sm font-bold transition-colors"
            style={{ color: 'var(--accent-1)' }}
          >
            <span>Смотреть все 25 тем</span>
            <ArrowRight className="w-4 h-4" />
          </motion.button>
        </div>

        <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4" delay={0.1}>
          {(['A1', 'A2', 'B1', 'B2', 'C1'] as const).map((lvl) => {
            const meta = CEFR_LEVEL_META[lvl];
            const count = BUILTIN_CEFR_DECKS.filter((d) => d.level === lvl).length;
            return (
              <StaggerItem key={lvl}>
                <SpotlightCard
                  onClick={() => onJumpToLevel(lvl)}
                  className="p-5 rounded-3xl cursor-pointer group h-full"
                >
                  <div className="flex flex-col justify-between gap-4 h-full">
                    <div className="flex items-center justify-between">
                      <span className="font-display text-3xl font-black accent-gradient-text tracking-tight">
                        {lvl}
                      </span>
                      <span
                        className="w-8 h-8 rounded-full flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        style={{
                          background: 'var(--bg-chip)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        <ArrowUpRight className="w-4 h-4" />
                      </span>
                    </div>

                    <div>
                      <div className="font-display font-bold text-sm text-t-primary">
                        {meta.short}
                      </div>
                      <p className="text-xs text-t-secondary line-clamp-2 mt-1.5 leading-relaxed">
                        {meta.description}
                      </p>
                    </div>

                    <div
                      className="text-[11px] font-mono font-semibold text-t-muted flex items-center justify-between pt-2.5"
                      style={{ borderTop: '1px solid var(--border-subtle)' }}
                    >
                      <span>{count} модулей</span>
                      <span style={{ color: 'var(--accent-1)' }}>Открыть</span>
                    </div>
                  </div>
                </SpotlightCard>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      </section>

      {/* USER CUSTOM DECKS (IF ANY) */}
      {customDecks.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-end justify-between">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-t-muted font-bold">
                Personal Collection
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-t-primary mt-1">
                Ваши модули ({customDecks.length})
              </h2>
            </div>
            <button
              onClick={() => onOpenImportWithText()}
              className="text-xs sm:text-sm font-bold hover:underline"
              style={{ color: 'var(--accent-1)' }}
            >
              + Создать ещё
            </button>
          </div>
          <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {customDecks.slice(0, 6).map((deck) => (
              <StaggerItem key={deck.id}>
                <DeckCard
                  deck={deck}
                  progressMap={progressMap}
                  onClick={() => onSelectDeck(deck)}
                />
              </StaggerItem>
            ))}
          </StaggerContainer>
        </section>
      )}

      {/* FEATURED THEMATIC DECKS */}
      <section className="space-y-5">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-t-muted font-bold">
            Curated Selection
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-t-primary mt-1">
            Популярные подборки
          </h2>
        </div>

        <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {featuredDecks.map((deck) => (
            <StaggerItem key={deck.id}>
              <DeckCard
                deck={deck}
                progressMap={progressMap}
                onClick={() => onSelectDeck(deck)}
              />
            </StaggerItem>
          ))}
        </StaggerContainer>
      </section>
    </div>
  );
};
