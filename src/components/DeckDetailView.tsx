import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Layers,
  Brain,
  Zap,
  PenTool,
  Flame,
  Puzzle,
  ClipboardCheck,
  BookText,
  Volume2,
  Star,
  Search,
  Edit3,
  Trash2,
  Copy,
  Trophy,
  ArrowUpRight,
} from 'lucide-react';
import { Deck, StudyMode, UserStats, WordProgress } from '../types';
import { CEFR_LEVEL_META } from '../data/cefrDecks';
import { speakText } from '../utils/sound';
import {
  AnimatedProgressBar,
  EASE_EXPO,
  SpotlightCard,
  StaggerContainer,
  StaggerItem,
} from './MotionPrimitives';

interface DeckDetailViewProps {
  deck: Deck;
  progressMap: Record<string, WordProgress>;
  stats: UserStats;
  onBack: () => void;
  onStartMode: (mode: StudyMode) => void;
  onToggleStar: (cardId: string) => void;
  onEditOrClone: (deck: Deck) => void;
  onDeleteDeck?: (deckId: string) => void;
}

export const DeckDetailView: React.FC<DeckDetailViewProps> = ({
  deck,
  progressMap,
  stats,
  onBack,
  onStartMode,
  onToggleStar,
  onEditOrClone,
  onDeleteDeck,
}) => {
  const [search, setSearch] = useState('');
  const meta = CEFR_LEVEL_META[deck.level] || CEFR_LEVEL_META.CUSTOM;

  const avgMastery =
    deck.cards.length > 0
      ? Math.round(
          deck.cards.reduce((acc, c) => acc + (progressMap[c.id]?.mastery ?? 0), 0) /
            deck.cards.length
        )
      : 0;

  const bestMatch = stats.bestMatchTimes[deck.id];
  const bestSprint = stats.bestSprintScores[deck.id];

  const modes: {
    id: StudyMode;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    badge?: string;
    featured?: boolean;
  }[] = [
    {
      id: 'flashcards',
      title: '3D Карточки + Свайпы',
      subtitle: 'Переворот, озвучка и сортировка «Знаю / Учу»',
      icon: <Layers className="w-5 h-5" />,
      badge: 'Хит',
      featured: true,
    },
    {
      id: 'learn',
      title: 'Умное заучивание',
      subtitle: 'Адаптивный алгоритм до 100% запоминания',
      icon: <Brain className="w-5 h-5" />,
      badge: 'AI-темп',
    },
    {
      id: 'match',
      title: 'Подбор пар на время',
      subtitle: 'Соедини все карточки быстрее секундомера',
      icon: <Zap className="w-5 h-5" />,
      badge: bestMatch ? `Рекорд: ${bestMatch}s` : 'Игра',
    },
    {
      id: 'write',
      title: 'Письмо и Диктант',
      subtitle: 'Ввод по переводу или на слух с подсказками',
      icon: <PenTool className="w-5 h-5" />,
    },
    {
      id: 'sprint',
      title: 'Блиц «Правда / Ложь»',
      subtitle: 'Аркадный спринт на 45 секунд с комбо x4',
      icon: <Flame className="w-5 h-5" />,
      badge: bestSprint ? `${bestSprint} pts` : 'Драйв',
    },
    {
      id: 'builder',
      title: 'Конструктор букв',
      subtitle: 'Собери английское слово из перемешанных плиток',
      icon: <Puzzle className="w-5 h-5" />,
    },
    {
      id: 'context',
      title: 'Контекст и предложения',
      subtitle: 'AI придумывает новые предложения, а ты вставляешь слова и пишешь свои',
      icon: <BookText className="w-5 h-5" />,
      badge: 'AI',
    },
    {
      id: 'test',
      title: 'Экзамен с разбором',
      subtitle: 'Комбинированный тест из 3 типов заданий',
      icon: <ClipboardCheck className="w-5 h-5" />,
    },
  ];

  const filteredCards = deck.cards.filter(
    (c) =>
      c.term.toLowerCase().includes(search.toLowerCase()) ||
      c.translation.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-9 pb-16">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <motion.button
          whileHover={{ x: -3 }}
          whileTap={{ scale: 0.97 }}
          onClick={onBack}
          className="surface-chip flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Назад к каталогу</span>
        </motion.button>

        <div className="flex items-center gap-2">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onEditOrClone(deck)}
            className="surface-chip flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold"
          >
            {deck.isBuiltIn ? (
              <>
                <Copy className="w-4 h-4" style={{ color: 'var(--accent-1)' }} />
                <span>Клонировать себе</span>
              </>
            ) : (
              <>
                <Edit3 className="w-4 h-4" style={{ color: 'var(--accent-1)' }} />
                <span>Редактировать слова</span>
              </>
            )}
          </motion.button>

          {!deck.isBuiltIn && onDeleteDeck && deck.id !== 'starred-virtual' && (
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onDeleteDeck(deck.id)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs sm:text-sm font-semibold text-rose-400 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              <span>Удалить</span>
            </motion.button>
          )}
        </div>
      </div>

      {/* Hero Banner */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: EASE_EXPO }}
        className="relative rounded-[30px] surface-card p-6 sm:p-8 overflow-hidden"
        style={{ borderColor: 'var(--border-strong)' }}
      >
        <div
          className="absolute -top-24 -right-24 w-72 h-72 rounded-full blur-[100px] pointer-events-none opacity-80"
          style={{ background: 'var(--orb-1)' }}
        />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4 sm:gap-5">
            <motion.div
              whileHover={{ rotate: -8, scale: 1.08 }}
              transition={{ type: 'spring', stiffness: 320, damping: 18 }}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl flex items-center justify-center text-3xl sm:text-4xl shadow-xl shrink-0"
              style={{
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-strong)',
              }}
            >
              {deck.icon}
            </motion.div>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-3 py-0.5 rounded-lg text-xs font-mono font-bold border ${meta.badgeClass}`}
                >
                  {meta.label}
                </span>
                <span className="text-xs font-mono uppercase tracking-wider text-t-muted">
                  • {deck.category}
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-4xl font-black text-t-primary tracking-tight">
                {deck.title}
              </h1>
              <p className="text-sm sm:text-base text-t-secondary max-w-2xl leading-relaxed">
                {deck.description}
              </p>
            </div>
          </div>

          <div
            className="md:w-60 shrink-0 p-4 rounded-2xl space-y-2.5"
            style={{
              background: 'var(--bg-input)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div className="flex items-center justify-between text-xs font-mono text-t-muted">
              <span>ПРОГРЕСС</span>
              <span className="font-bold text-t-primary">{avgMastery}%</span>
            </div>
            <AnimatedProgressBar percent={avgMastery} className="h-2" />
            <div className="text-xs font-mono text-t-muted flex items-center justify-between pt-1">
              <span>{deck.cards.length} карточек</span>
              {bestMatch && (
                <span
                  className="flex items-center gap-1 font-bold"
                  style={{ color: 'var(--accent-1)' }}
                >
                  <Trophy className="w-3.5 h-3.5" /> {bestMatch}s
                </span>
              )}
            </div>
          </div>
        </div>
      </motion.div>

      {/* 7 Study Modes Grid */}
      <div className="space-y-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-t-muted font-bold">
            Interactive Modes
          </div>
          <h2 className="font-display text-lg sm:text-2xl font-extrabold text-t-primary mt-1">
            Выберите режим тренировки
          </h2>
        </div>

        <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {modes.map((m) => (
            <StaggerItem key={m.id}>
              <SpotlightCard
                onClick={() => onStartMode(m.id)}
                className="text-left p-5 rounded-2xl cursor-pointer group h-full"
              >
                <div className="flex flex-col justify-between gap-4 h-full">
                  <div className="flex items-start justify-between">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 ${
                        m.featured ? 'accent-gradient-bg shadow-lg' : ''
                      }`}
                      style={
                        m.featured
                          ? { color: 'var(--on-accent)' }
                          : {
                              background: 'var(--accent-soft)',
                              color: 'var(--accent-1)',
                              border: '1px solid var(--border-accent)',
                            }
                      }
                    >
                      {m.icon}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {m.badge && (
                        <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-mono font-bold accent-badge">
                          {m.badge}
                        </span>
                      )}
                      <ArrowUpRight className="w-4 h-4 text-t-muted group-hover:text-t-accent transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </div>
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-sm sm:text-base text-t-primary group-hover:text-t-accent transition-colors">
                      {m.title}
                    </h3>
                    <p className="text-xs text-t-secondary mt-1 leading-relaxed">
                      {m.subtitle}
                    </p>
                  </div>
                </div>
              </SpotlightCard>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>

      {/* Words List */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-t-muted font-bold">
              Vocabulary List
            </div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-t-primary mt-0.5">
              Слова в модуле ({deck.cards.length})
            </h2>
          </div>
          <div className="relative sm:w-72">
            <Search className="w-4 h-4 text-t-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск слова или перевода..."
              className="w-full pl-9 pr-4 py-2 rounded-xl surface-input text-sm outline-none"
            />
          </div>
        </div>

        <div className="space-y-2.5">
          {filteredCards.map((card, idx) => {
            const prog = progressMap[card.id];
            const mastery = prog?.mastery ?? 0;
            const starred = !!prog?.starred;

            return (
              <motion.div
                key={card.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.28,
                  delay: Math.min(idx * 0.02, 0.25),
                  ease: EASE_EXPO,
                }}
                className="p-4 sm:p-5 rounded-2xl surface-card surface-card-hover flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-display font-bold text-base sm:text-lg text-t-primary">
                        {card.term}
                      </span>
                      {card.phonetic && (
                        <span className="text-xs text-t-muted font-mono">
                          {card.phonetic}
                        </span>
                      )}
                      {card.partOfSpeech && (
                        <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-md accent-badge font-bold">
                          {card.partOfSpeech}
                        </span>
                      )}
                    </div>
                    {card.example && (
                      <p className="text-xs text-t-muted mt-1.5 italic">
                        “{card.example}”
                      </p>
                    )}
                  </div>

                  <div>
                    <div
                      className="text-base font-bold"
                      style={{ color: 'var(--accent-1)' }}
                    >
                      {card.translation}
                    </div>
                    {card.exampleTranslation && (
                      <p className="text-xs text-t-muted mt-0.5">
                        {card.exampleTranslation}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 shrink-0">
                  <div
                    title={`Усвоение: ${mastery}%`}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold ${
                      mastery >= 80
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : mastery > 0
                        ? 'accent-badge'
                        : 'surface-chip'
                    }`}
                  >
                    {mastery}%
                  </div>

                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => speakText(card.term, 'en-US')}
                    className="p-2 rounded-xl surface-chip"
                    style={{ color: 'var(--accent-1)' }}
                    title="Прослушать произношение"
                  >
                    <Volume2 className="w-4 h-4" />
                  </motion.button>

                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.85 }}
                    onClick={() => onToggleStar(card.id)}
                    className={`p-2 rounded-xl transition-colors ${
                      starred ? 'accent-badge' : 'surface-chip'
                    }`}
                    title="Отметить как сложное"
                  >
                    <Star className={`w-4 h-4 ${starred ? 'fill-current' : ''}`} />
                  </motion.button>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
