import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  Volume2,
  Star,
  Shuffle,
  RotateCcw,
  Check,
  X,
  ArrowLeftRight,
  Sparkles,
} from 'lucide-react';
import { Deck, WordCard, WordProgress } from '../../types';
import { playSound, speakText } from '../../utils/sound';

interface FlashcardsModeProps {
  deck: Deck;
  progressMap: Record<string, WordProgress>;
  soundEnabled: boolean;
  onExit: () => void;
  onRecordResult: (cardId: string, correct: boolean, xpGain?: number) => void;
  onToggleStar: (cardId: string) => void;
}

export const FlashcardsMode: React.FC<FlashcardsModeProps> = ({
  deck,
  progressMap,
  soundEnabled,
  onExit,
  onRecordResult,
  onToggleStar,
}) => {
  const [queue, setQueue] = useState<WordCard[]>(() => [...deck.cards]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [reverseSides, setReverseSides] = useState(false);
  const [knownIds, setKnownIds] = useState<string[]>([]);
  const [learningIds, setLearningIds] = useState<string[]>([]);
  const [exitDirection, setExitDirection] = useState<'left' | 'right' | null>(null);

  const x = useMotionValue(0);
  const rotate = useTransform(x, [-220, 220], [-14, 14]);
  const rightGlow = useTransform(x, [25, 140], [0, 1]);
  const leftGlow = useTransform(x, [-140, -25], [1, 0]);

  const currentCard = queue[currentIndex];
  const isFinished = currentIndex >= queue.length;

  const handleFlip = useCallback(() => {
    if (isFinished) return;
    playSound('flip', soundEnabled);
    setIsFlipped((f) => !f);
  }, [isFinished, soundEnabled]);

  const handleVerdict = useCallback(
    (knewIt: boolean) => {
      if (!currentCard || exitDirection) return;
      setExitDirection(knewIt ? 'right' : 'left');
      playSound(knewIt ? 'correct' : 'wrong', soundEnabled);
      onRecordResult(currentCard.id, knewIt, knewIt ? 12 : 4);

      if (knewIt) {
        setKnownIds((prev) => [...prev, currentCard.id]);
      } else {
        setLearningIds((prev) => [...prev, currentCard.id]);
      }

      setTimeout(() => {
        setIsFlipped(false);
        setExitDirection(null);
        x.set(0);
        if (currentIndex + 1 >= queue.length) {
          playSound('victory', soundEnabled);
          confetti({ particleCount: 70, spread: 65, origin: { y: 0.65 } });
        }
        setCurrentIndex((i) => i + 1);
      }, 210);
    },
    [currentCard, exitDirection, soundEnabled, onRecordResult, currentIndex, queue.length, x]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isFinished) return;
      if (e.code === 'Space') {
        e.preventDefault();
        handleFlip();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleVerdict(true);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handleVerdict(false);
      } else if (e.key.toLowerCase() === 's' && currentCard) {
        speakText(currentCard.term, 'en-US');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleFlip, handleVerdict, isFinished, currentCard]);

  const handleShuffle = () => {
    const remaining = [...queue.slice(currentIndex)].sort(() => Math.random() - 0.5);
    setQueue([...queue.slice(0, currentIndex), ...remaining]);
    setIsFlipped(false);
    playSound('click', soundEnabled);
  };

  const handleRestart = (onlyMissed: boolean) => {
    const subset = onlyMissed
      ? deck.cards.filter((c) => learningIds.includes(c.id))
      : [...deck.cards];
    setQueue(subset.length > 0 ? subset : [...deck.cards]);
    setCurrentIndex(0);
    setKnownIds([]);
    setLearningIds([]);
    setIsFlipped(false);
  };

  if (isFinished) {
    const accuracy = Math.round((knownIds.length / Math.max(queue.length, 1)) * 100);
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-xl mx-auto glass-panel rounded-3xl p-8 text-center space-y-6 border border-white/15"
      >
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-emerald-400 to-cyan-500 mx-auto flex items-center justify-center text-4xl shadow-xl shadow-emerald-500/25">
          🎉
        </div>
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
            Сессия карточек завершена!
          </h2>
          <p className="text-slate-400 mt-1">
            Вы разобрали все {queue.length} слов модуля «{deck.title}»
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25">
            <div className="text-2xl font-extrabold text-emerald-300">{knownIds.length}</div>
            <div className="text-xs text-emerald-200/70">Знаю отлично</div>
          </div>
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25">
            <div className="text-2xl font-extrabold text-amber-300">{learningIds.length}</div>
            <div className="text-xs text-amber-200/70">Ещё учу</div>
          </div>
          <div className="p-4 rounded-2xl bg-violet-500/10 border border-violet-500/25">
            <div className="text-2xl font-extrabold text-violet-300">{accuracy}%</div>
            <div className="text-xs text-violet-200/70">Уверенность</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {learningIds.length > 0 && (
            <button
              onClick={() => handleRestart(true)}
              className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-bold text-sm shadow-lg shadow-amber-500/25"
            >
              <Sparkles className="w-4 h-4" />
              Добить сложные ({learningIds.length})
            </button>
          )}
          <button
            onClick={() => handleRestart(false)}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/15 text-white font-semibold text-sm"
          >
            <RotateCcw className="w-4 h-4" />
            Пройти заново
          </button>
          <button
            onClick={onExit}
            className="px-5 py-3 rounded-2xl bg-white/5 hover:bg-white/10 text-slate-300 font-medium text-sm"
          >
            К модулю
          </button>
        </div>
      </motion.div>
    );
  }

  const isStarred = !!progressMap[currentCard.id]?.starred;
  const frontTitle = reverseSides ? currentCard.translation : currentCard.term;
  const backTitle = reverseSides ? currentCard.term : currentCard.translation;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onExit}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-sm font-medium transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Назад к модулю</span>
        </button>

        <div className="flex items-center gap-3 text-xs sm:text-sm">
          <span className="px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/25 font-semibold">
            Учу: {learningIds.length}
          </span>
          <span className="text-slate-300 font-bold">
            {currentIndex + 1} / {queue.length}
          </span>
          <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 font-semibold">
            Знаю: {knownIds.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setReverseSides((r) => !r);
              setIsFlipped(false);
            }}
            title="Поменять лицевую сторону"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-slate-300"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>{reverseSides ? 'RU → EN' : 'EN → RU'}</span>
          </button>
          <button
            onClick={handleShuffle}
            title="Перемешать оставшиеся"
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300"
          >
            <Shuffle className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div
        className="h-2 rounded-full overflow-hidden"
        style={{ background: 'var(--bg-chip)' }}
      >
        <motion.div
          className="h-full accent-gradient-bg relative overflow-hidden"
          animate={{ width: `${((currentIndex + 1) / queue.length) * 100}%` }}
          transition={{ type: 'spring', stiffness: 260, damping: 28 }}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer" />
        </motion.div>
      </div>

      {/* 3D Interactive Swipe & Flip Card */}
      <div className="relative h-[370px] sm:h-[430px] perspective-1200 select-none">
        {/* Stacked Depth Cards Behind Active Card */}
        {currentIndex + 2 < queue.length && (
          <div
            className="absolute inset-x-8 -bottom-4 top-6 rounded-[30px] surface-card opacity-35 scale-[0.94] pointer-events-none"
          />
        )}
        {currentIndex + 1 < queue.length && (
          <div
            className="absolute inset-x-4 -bottom-2 top-3 rounded-[30px] surface-card opacity-65 scale-[0.97] pointer-events-none"
          />
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={currentCard.id}
            style={{ x, rotate }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.85}
            onDragEnd={(_, info) => {
              if (info.offset.x > 105) {
                handleVerdict(true);
              } else if (info.offset.x < -105) {
                handleVerdict(false);
              }
            }}
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            animate={{
              opacity: exitDirection ? 0 : 1,
              x: exitDirection === 'right' ? 360 : exitDirection === 'left' ? -360 : 0,
              rotate: exitDirection === 'right' ? 12 : exitDirection === 'left' ? -12 : 0,
              scale: 1,
              y: 0,
            }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            onClick={handleFlip}
            className="w-full h-full cursor-pointer relative z-10"
          >
            {/* Swipe Status Overlays */}
            <motion.div
              style={{ opacity: rightGlow }}
              className="pointer-events-none absolute top-6 left-6 z-30 px-4 py-1.5 rounded-xl bg-emerald-500/20 border-2 border-emerald-400 text-emerald-300 font-display font-extrabold tracking-wider text-xs sm:text-sm uppercase"
            >
              ЗНАЮ ОТЛИЧНО ✓
            </motion.div>
            <motion.div
              style={{ opacity: leftGlow }}
              className="pointer-events-none absolute top-6 right-6 z-30 px-4 py-1.5 rounded-xl bg-amber-500/20 border-2 border-amber-400 text-amber-300 font-display font-extrabold tracking-wider text-xs sm:text-sm uppercase"
            >
              ЕЩЁ УЧУ ↺
            </motion.div>

            {/* Inner 3D Rotating Container */}
            <motion.div
              animate={{ rotateY: isFlipped ? 180 : 0 }}
              transition={{ type: 'spring', stiffness: 250, damping: 23 }}
              className="w-full h-full preserve-3d relative"
            >
              {/* FRONT FACE */}
              <div
                className="absolute inset-0 backface-hidden rounded-[30px] surface-card shadow-2xl p-7 sm:p-10 flex flex-col justify-between"
                style={{
                  background: 'var(--bg-surface-solid)',
                  border: '1px solid var(--border-strong)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-widest px-3 py-1 rounded-full accent-badge">
                    {reverseSides ? 'Перевод' : currentCard.partOfSpeech || 'Термин'}
                  </span>
                  <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                    <motion.button
                      whileHover={{ scale: 1.08 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={() =>
                        speakText(
                          reverseSides ? currentCard.translation : currentCard.term,
                          reverseSides ? 'ru-RU' : 'en-US'
                        )
                      }
                      className="p-2.5 rounded-xl surface-chip"
                      style={{ color: 'var(--accent-1)' }}
                      title="Произношение (клавиша S)"
                    >
                      <Volume2 className="w-5 h-5" />
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.08 }}
                      whileTap={{ scale: 0.88 }}
                      onClick={() => onToggleStar(currentCard.id)}
                      className={`p-2.5 rounded-xl transition-colors ${
                        isStarred ? 'accent-badge' : 'surface-chip'
                      }`}
                      title="Добавить в сложные"
                    >
                      <Star className={`w-5 h-5 ${isStarred ? 'fill-current' : ''}`} />
                    </motion.button>
                  </div>
                </div>

                <div className="text-center space-y-3 my-auto">
                  <h3 className="font-display text-3xl sm:text-5xl font-black text-t-primary tracking-tight break-words">
                    {frontTitle}
                  </h3>
                  {!reverseSides && currentCard.phonetic && (
                    <p className="text-base sm:text-lg text-t-muted font-mono">
                      {currentCard.phonetic}
                    </p>
                  )}
                </div>

                <div className="text-center text-xs text-t-muted font-mono">
                  Клик или <kbd className="px-1.5 py-0.5 rounded surface-chip text-t-primary">Space</kbd> — перевернуть • Свайп ← / →
                </div>
              </div>

              {/* BACK FACE */}
              <div
                className="absolute inset-0 backface-hidden rotate-y-180 rounded-[30px] surface-card shadow-2xl p-7 sm:p-10 flex flex-col justify-between"
                style={{
                  background: 'var(--bg-surface-solid)',
                  border: '1px solid var(--border-accent)',
                  boxShadow: 'var(--card-hover-shadow)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-widest px-3 py-1 rounded-full accent-badge">
                    {reverseSides ? 'Оригинал (EN)' : 'Значение и контекст'}
                  </span>
                  <div onClick={(e) => e.stopPropagation()}>
                    <motion.button
                      whileHover={{ scale: 1.08 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={() => speakText(currentCard.term, 'en-US')}
                      className="p-2.5 rounded-xl surface-chip"
                      style={{ color: 'var(--accent-1)' }}
                    >
                      <Volume2 className="w-5 h-5" />
                    </motion.button>
                  </div>
                </div>

                <div className="text-center space-y-4 my-auto">
                  <h3
                    className="font-display text-2xl sm:text-4xl font-black"
                    style={{ color: 'var(--accent-1)' }}
                  >
                    {backTitle}
                  </h3>
                  {reverseSides && currentCard.phonetic && (
                    <p className="text-sm text-t-muted font-mono">{currentCard.phonetic}</p>
                  )}

                  {currentCard.example && (
                    <div
                      className="max-w-lg mx-auto p-4 rounded-2xl space-y-1"
                      style={{
                        background: 'var(--bg-chip)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <p className="text-sm sm:text-base text-t-primary italic">
                        “{currentCard.example}”
                      </p>
                      {currentCard.exampleTranslation && (
                        <p className="text-xs sm:text-sm text-t-secondary">
                          {currentCard.exampleTranslation}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="text-center text-xs text-t-muted font-mono">
                  Оцените знание кнопками ниже или <kbd className="px-1.5 py-0.5 rounded surface-chip text-t-primary">←</kbd> / <kbd className="px-1.5 py-0.5 rounded surface-chip text-t-primary">→</kbd>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-4 max-w-md mx-auto pt-1">
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => handleVerdict(false)}
          className="flex items-center justify-center gap-2.5 py-3.5 px-5 rounded-2xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-200 font-bold text-sm sm:text-base transition-colors"
        >
          <X className="w-5 h-5 text-amber-400" />
          <span>Ещё учу</span>
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => handleVerdict(true)}
          className="flex items-center justify-center gap-2.5 py-3.5 px-5 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 font-bold text-sm sm:text-base transition-colors shadow-lg shadow-emerald-500/10"
        >
          <Check className="w-5 h-5 text-emerald-400" />
          <span>Знаю!</span>
        </motion.button>
      </div>
    </div>
  );
};
