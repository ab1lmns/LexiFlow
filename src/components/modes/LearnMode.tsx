import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { ArrowLeft, Volume2, Brain, CheckCircle2, XCircle, RotateCcw } from 'lucide-react';
import { Deck, WordCard } from '../../types';
import { playSound, speakText } from '../../utils/sound';
import { BUILTIN_CEFR_DECKS } from '../../data/cefrDecks';

interface LearnModeProps {
  deck: Deck;
  soundEnabled: boolean;
  onExit: () => void;
  onRecordResult: (cardId: string, correct: boolean, xpGain?: number) => void;
}

// Each card needs 2 points in Adaptive Learn to be fully mastered in session:
// Stage 0 -> Multiple Choice (EN -> RU)
// Stage 1 -> Active Recall Choice (RU -> EN) or Written Recall
export const LearnMode: React.FC<LearnModeProps> = ({
  deck,
  soundEnabled,
  onExit,
  onRecordResult,
}) => {
  const [stages, setStages] = useState<Record<string, number>>(() =>
    Object.fromEntries(deck.cards.map((c) => [c.id, 0]))
  );
  const [activeCardId, setActiveCardId] = useState<string>(() => deck.cards[0]?.id || '');
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [roundSeed, setRoundSeed] = useState(0);

  const totalGoal = deck.cards.length * 2;
  const currentPoints = Object.values(stages).reduce((acc, v) => acc + Math.min(v, 2), 0);
  const isCompleted = currentPoints >= totalGoal;

  const activeCard = useMemo(
    () => deck.cards.find((c) => c.id === activeCardId) || deck.cards[0],
    [deck.cards, activeCardId]
  );

  const stage = activeCard ? stages[activeCard.id] ?? 0 : 0;

  // Build distractors pool (deck cards + fallback built-in cards if deck has < 4 cards)
  const options = useMemo(() => {
    if (!activeCard) return [];
    const askRuToEn = stage === 1;
    const correctVal = askRuToEn ? activeCard.term : activeCard.translation;

    const poolCards: WordCard[] = [
      ...deck.cards.filter((c) => c.id !== activeCard.id),
      ...BUILTIN_CEFR_DECKS[0].cards,
    ];

    const uniqueDistractors: string[] = [];
    const shuffledPool = [...poolCards].sort(() => Math.random() - 0.5);
    for (const c of shuffledPool) {
      const candidate = askRuToEn ? c.term : c.translation;
      if (candidate !== correctVal && !uniqueDistractors.includes(candidate)) {
        uniqueDistractors.push(candidate);
      }
      if (uniqueDistractors.length === 3) break;
    }

    return [correctVal, ...uniqueDistractors].sort(() => Math.random() - 0.5);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCard, stage, roundSeed, deck.cards]);

  const pickNextCard = (updatedStages: Record<string, number>, currentId: string) => {
    const incomplete = deck.cards.filter((c) => (updatedStages[c.id] ?? 0) < 2);
    if (incomplete.length === 0) {
      playSound('victory', soundEnabled);
      confetti({ particleCount: 90, spread: 75, origin: { y: 0.6 } });
      return;
    }
    const others = incomplete.filter((c) => c.id !== currentId);
    const nextPool = others.length > 0 ? others : incomplete;
    const next = nextPool[Math.floor(Math.random() * nextPool.length)];
    setActiveCardId(next.id);
    setSelectedOption(null);
    setTypedAnswer('');
    setFeedback(null);
    setRoundSeed((s) => s + 1);
  };

  const handleChooseOption = (option: string) => {
    if (feedback || !activeCard) return;
    const askRuToEn = stage === 1;
    const expected = askRuToEn ? activeCard.term : activeCard.translation;
    const isCorrect = option === expected;

    setSelectedOption(option);
    setFeedback(isCorrect ? 'correct' : 'wrong');
    playSound(isCorrect ? 'correct' : 'wrong', soundEnabled);
    speakText(activeCard.term, 'en-US');
    onRecordResult(activeCard.id, isCorrect, isCorrect ? 15 : 3);

    const updated = {
      ...stages,
      [activeCard.id]: isCorrect ? (stages[activeCard.id] ?? 0) + 1 : 0,
    };
    setStages(updated);

    setTimeout(() => {
      pickNextCard(updated, activeCard.id);
    }, isCorrect ? 850 : 1650);
  };

  const handleRestart = () => {
    const fresh = Object.fromEntries(deck.cards.map((c) => [c.id, 0]));
    setStages(fresh);
    setActiveCardId(deck.cards[0]?.id || '');
    setSelectedOption(null);
    setTypedAnswer('');
    setFeedback(null);
    setRoundSeed((s) => s + 1);
  };

  if (isCompleted) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-xl mx-auto glass-panel rounded-3xl p-8 text-center space-y-6 border border-white/15"
      >
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-violet-500 to-fuchsia-600 mx-auto flex items-center justify-center text-4xl shadow-xl shadow-violet-500/30">
          🧠
        </div>
        <div>
          <h2 className="font-display text-3xl font-extrabold text-white">
            100% Усвоение достигнуто!
          </h2>
          <p className="text-slate-400 mt-2">
            Каждое из {deck.cards.length} слов успешно пройдено в двух направлениях (EN → RU и RU → EN).
          </p>
        </div>
        <div className="flex justify-center gap-3">
          <button
            onClick={handleRestart}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white font-bold text-sm"
          >
            <RotateCcw className="w-4 h-4" />
            Закрепить ещё раз
          </button>
          <button
            onClick={onExit}
            className="px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/15 text-slate-200 font-semibold text-sm"
          >
            Вернуться к модулю
          </button>
        </div>
      </motion.div>
    );
  }

  const askRuToEn = stage === 1;
  const promptText = askRuToEn ? activeCard.translation : activeCard.term;
  const correctText = askRuToEn ? activeCard.term : activeCard.translation;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={onExit}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Выход</span>
        </button>

        <div className="flex items-center gap-2 text-sm font-mono font-bold" style={{ color: 'var(--accent-1)' }}>
          <Brain className="w-4 h-4" />
          <span>Умное заучивание • {Math.round((currentPoints / totalGoal) * 100)}%</span>
        </div>
      </div>

      {/* Mastery Bar */}
      <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'var(--bg-chip)' }}>
        <motion.div
          className="h-full accent-gradient-bg relative overflow-hidden"
          animate={{ width: `${(currentPoints / totalGoal) * 100}%` }}
          transition={{ type: 'spring', stiffness: 240, damping: 26 }}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer" />
        </motion.div>
      </div>

      {/* Question Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${activeCard.id}-${stage}-${roundSeed}`}
          initial={{ opacity: 0, y: 16, filter: 'blur(4px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -14, filter: 'blur(4px)' }}
          transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
          className="surface-card rounded-[28px] p-6 sm:p-8 space-y-7"
          style={{ borderColor: 'var(--border-strong)' }}
        >
          <div className="flex items-center justify-between">
            <span className="px-3 py-1 rounded-full text-xs font-mono font-bold accent-badge">
              {askRuToEn ? 'Этап 2/2 • Вспомните оригинал' : 'Этап 1/2 • Знакомство'}
            </span>
            {!askRuToEn && (
              <motion.button
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => speakText(activeCard.term, 'en-US')}
                className="p-2.5 rounded-xl surface-chip"
                style={{ color: 'var(--accent-1)' }}
              >
                <Volume2 className="w-5 h-5" />
              </motion.button>
            )}
          </div>

          <div className="space-y-2 py-2">
            <div className="text-xs uppercase tracking-wider text-slate-400">
              {askRuToEn ? 'Переведите на английский:' : 'Выберите точный перевод:'}
            </div>
            <h3 className="font-display text-2xl sm:text-4xl font-extrabold text-white">
              {promptText}
            </h3>
            {!askRuToEn && activeCard.phonetic && (
              <div className="text-sm text-slate-400 font-mono">{activeCard.phonetic}</div>
            )}
          </div>

          {/* Options Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {options.map((opt, idx) => {
              const isSelected = selectedOption === opt;
              const isRightOption = opt === correctText;

              let btnStyle =
                'bg-white/[0.04] hover:bg-white/[0.09] border-white/10 text-slate-100';
              if (feedback) {
                if (isRightOption) {
                  btnStyle =
                    'bg-emerald-500/20 border-emerald-400 text-emerald-200 shadow-lg shadow-emerald-500/15';
                } else if (isSelected && !isRightOption) {
                  btnStyle = 'bg-rose-500/20 border-rose-400 text-rose-200';
                } else {
                  btnStyle = 'bg-white/[0.02] border-white/5 text-slate-500 opacity-60';
                }
              }

              return (
                <motion.button
                  key={opt}
                  whileHover={!feedback ? { scale: 1.015 } : undefined}
                  whileTap={!feedback ? { scale: 0.98 } : undefined}
                  onClick={() => handleChooseOption(opt)}
                  disabled={!!feedback}
                  className={`p-4 rounded-2xl border text-left font-medium text-sm sm:text-base transition-all flex items-center justify-between gap-3 ${btnStyle}`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-lg bg-white/10 text-xs font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <span>{opt}</span>
                  </div>
                  {feedback && isRightOption && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  )}
                  {feedback && isSelected && !isRightOption && (
                    <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                  )}
                </motion.button>
              );
            })}
          </div>

          {feedback === 'wrong' && (
            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-xs sm:text-sm text-rose-200">
              Правильный ответ: <strong className="text-white">{correctText}</strong>. Карточка скоро вернётся для закрепления!
            </div>
          )}
          {typedAnswer && null}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
