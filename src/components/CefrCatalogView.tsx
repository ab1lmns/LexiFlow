import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Shuffle, BookOpen, Filter } from 'lucide-react';
import { CEFRLevel, Deck, WordProgress } from '../types';
import { BUILTIN_CEFR_DECKS, CEFR_LEVEL_META } from '../data/cefrDecks';
import { DeckCard } from './DeckCard';
import { AnimatedProgressBar, EASE_EXPO } from './MotionPrimitives';

interface CefrCatalogViewProps {
  progressMap: Record<string, WordProgress>;
  initialLevel?: CEFRLevel | 'ALL';
  onSelectDeck: (deck: Deck) => void;
  onLaunchRandomLevelMix: (level: CEFRLevel | 'ALL') => void;
}

const LEVELS: ('ALL' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1')[] = [
  'ALL',
  'A1',
  'A2',
  'B1',
  'B2',
  'C1',
];

export const CefrCatalogView: React.FC<CefrCatalogViewProps> = ({
  progressMap,
  initialLevel = 'ALL',
  onSelectDeck,
  onLaunchRandomLevelMix,
}) => {
  const [selectedLevel, setSelectedLevel] = useState<'ALL' | CEFRLevel>(initialLevel);
  const [selectedCategory, setSelectedCategory] = useState<string>('Все темы');
  const [query, setQuery] = useState('');

  const categories = useMemo(() => {
    const set = new Set<string>(['Все темы']);
    BUILTIN_CEFR_DECKS.forEach((d) => {
      if (selectedLevel === 'ALL' || d.level === selectedLevel) {
        set.add(d.category);
      }
    });
    return Array.from(set);
  }, [selectedLevel]);

  const filteredDecks = useMemo(() => {
    return BUILTIN_CEFR_DECKS.filter((d) => {
      const matchLevel = selectedLevel === 'ALL' || d.level === selectedLevel;
      const matchCat = selectedCategory === 'Все темы' || d.category === selectedCategory;
      const q = query.trim().toLowerCase();
      const matchQuery =
        !q ||
        d.title.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        d.cards.some(
          (c) =>
            c.term.toLowerCase().includes(q) || c.translation.toLowerCase().includes(q)
        );
      return matchLevel && matchCat && matchQuery;
    });
  }, [selectedLevel, selectedCategory, query]);

  const getLevelMastery = (lvl: 'A1' | 'A2' | 'B1' | 'B2' | 'C1') => {
    const decks = BUILTIN_CEFR_DECKS.filter((d) => d.level === lvl);
    const allCards = decks.flatMap((d) => d.cards);
    if (allCards.length === 0) return 0;
    const sum = allCards.reduce((acc, c) => acc + (progressMap[c.id]?.mastery ?? 0), 0);
    return Math.round(sum / allCards.length);
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Header Banner */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: EASE_EXPO }}
        className="relative rounded-[28px] surface-card p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 overflow-hidden"
        style={{ borderColor: 'var(--border-strong)' }}
      >
        <div
          className="absolute -top-24 -right-16 w-72 h-72 rounded-full blur-[90px] pointer-events-none opacity-75"
          style={{ background: 'var(--orb-1)' }}
        />

        <div className="space-y-2.5 max-w-2xl relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold accent-badge">
            <BookOpen className="w-3.5 h-3.5" />
            CEFR • 25 ТЕМАТИЧЕСКИХ МОДУЛЕЙ
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-black text-t-primary tracking-tight">
            Каталог лексики A1–C1
          </h1>
          <p className="text-sm sm:text-base text-t-secondary leading-relaxed">
            От базового общения в поездках до IT-инженерии, финансов, академического английского и продвинутых идиом.
          </p>
        </div>

        <motion.button
          whileHover={{ scale: 1.03, y: -2 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => onLaunchRandomLevelMix(selectedLevel)}
          className="btn-primary relative z-10 flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-2xl font-bold text-sm shrink-0"
        >
          <Shuffle className="w-4 h-4" />
          <span>
            Микс-тренировка{' '}
            {selectedLevel === 'ALL' ? 'A1–C1' : `уровня ${selectedLevel}`} (15 слов)
          </span>
        </motion.button>
      </motion.div>

      {/* Interactive CEFR Level Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {LEVELS.map((lvl) => {
          const active = selectedLevel === lvl;
          if (lvl === 'ALL') {
            return (
              <motion.button
                key="ALL"
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  setSelectedLevel('ALL');
                  setSelectedCategory('Все темы');
                }}
                className="relative p-4 rounded-2xl text-left transition-all flex flex-col justify-between surface-card"
                style={
                  active
                    ? {
                        borderColor: 'var(--accent-1)',
                        background: 'var(--accent-soft)',
                      }
                    : undefined
                }
              >
                <div className="font-display font-extrabold text-lg text-t-primary">
                  Все уровни
                </div>
                <div className="text-xs font-mono text-t-muted mt-3">
                  {BUILTIN_CEFR_DECKS.length} тем • 300 слов
                </div>
              </motion.button>
            );
          }

          const meta = CEFR_LEVEL_META[lvl];
          const mastery = getLevelMastery(lvl);
          return (
            <motion.button
              key={lvl}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                setSelectedLevel(lvl);
                setSelectedCategory('Все темы');
              }}
              className="relative p-4 rounded-2xl text-left transition-all flex flex-col justify-between surface-card"
              style={
                active
                  ? {
                      borderColor: 'var(--accent-1)',
                      background: 'var(--accent-soft)',
                    }
                  : undefined
              }
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className={`font-display font-black text-2xl ${
                      active ? 'accent-gradient-text' : 'text-t-primary'
                    }`}
                  >
                    {lvl}
                  </span>
                  <span className="text-xs font-mono font-bold text-t-secondary">
                    {mastery}%
                  </span>
                </div>
                <div className="text-xs text-t-muted mt-0.5 line-clamp-1">{meta.short}</div>
              </div>
              <div className="mt-3">
                <AnimatedProgressBar percent={mastery} className="h-1.5" />
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Selected Level Description */}
      <AnimatePresence mode="wait">
        {selectedLevel !== 'ALL' && (
          <motion.div
            key={selectedLevel}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: EASE_EXPO }}
            className="px-5 py-3.5 rounded-2xl surface-card text-sm text-t-secondary"
          >
            <strong className="text-t-primary font-display">
              {CEFR_LEVEL_META[selectedLevel].label}:
            </strong>{' '}
            {CEFR_LEVEL_META[selectedLevel].description}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search & Category Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <Filter className="w-4 h-4 text-t-muted shrink-0" />
          {categories.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <motion.button
                key={cat}
                whileTap={{ scale: 0.96 }}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  isActive ? 'btn-primary' : 'surface-chip'
                }`}
              >
                {cat}
              </motion.button>
            );
          })}
        </div>

        <div className="relative md:w-80 shrink-0">
          <Search className="w-4 h-4 text-t-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Найти тему или слово..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl surface-input text-sm outline-none"
          />
        </div>
      </div>

      {/* Decks Grid */}
      {filteredDecks.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="surface-card rounded-3xl p-12 text-center space-y-2"
        >
          <div className="text-3xl">🔍</div>
          <h3 className="font-display font-bold text-lg text-t-primary">Ничего не найдено</h3>
          <p className="text-sm text-t-muted">
            Попробуйте сбросить фильтры или изменить поисковый запрос.
          </p>
        </motion.div>
      ) : (
        <motion.div
          layout
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          <AnimatePresence mode="popLayout">
            {filteredDecks.map((deck, idx) => (
              <motion.div
                key={deck.id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{
                  duration: 0.32,
                  delay: Math.min(idx * 0.03, 0.24),
                  ease: EASE_EXPO,
                }}
              >
                <DeckCard
                  deck={deck}
                  progressMap={progressMap}
                  onClick={() => onSelectDeck(deck)}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
};
