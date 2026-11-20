import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { ArrowLeft, Volume2, RotateCcw, Undo2, Sparkles } from 'lucide-react';
import { Deck, WordCard } from '../../types';
import { playSound, speakText } from '../../utils/sound';

interface BuilderModeProps {
  deck: Deck;
  soundEnabled: boolean;
  onExit: () => void;
  onRecordResult: (cardId: string, correct: boolean, xpGain?: number) => void;
}

interface CharTile {
  id: string;
  char: string;
}

export const BuilderMode: React.FC<BuilderModeProps> = ({
  deck,
  soundEnabled,
  onExit,
  onRecordResult,
}) => {
  const [cards] = useState<WordCard[]>(() =>
    [...deck.cards].sort(() => Math.random() - 0.5)
  );
  const [index, setIndex] = useState(0);
  const [pool, setPool] = useState<CharTile[]>([]);
  const [picked, setPicked] = useState<CharTile[]>([]);
  const [solved, setSolved] = useState(false);

  const currentCard = cards[index];
  const isFinished = index >= cards.length;

  const initTiles = useCallback((word: string) => {
    const chars = word.split('').map((ch, idx) => ({
      id: `ch-${idx}-${ch}`,
      char: ch,
    }));
    // Shuffle letters while ensuring it isn't identical if length > 2
    const shuffled = [...chars].sort(() => Math.random() - 0.5);
    setPool(shuffled);
    setPicked([]);
    setSolved(false);
  }, []);

  useEffect(() => {
    if (currentCard) {
      initTiles(currentCard.term);
    }
  }, [currentCard, initTiles]);

  const selectTile = useCallback(
    (tile: CharTile) => {
      if (solved || !currentCard) return;
      playSound('click', soundEnabled);
      const nextPicked = [...picked, tile];
      const nextPool = pool.filter((t) => t.id !== tile.id);
      setPicked(nextPicked);
      setPool(nextPool);

      if (nextPool.length === 0) {
        const assembled = nextPicked.map((t) => t.char).join('');
        if (assembled.toLowerCase() === currentCard.term.toLowerCase()) {
          setSolved(true);
          playSound('correct', soundEnabled);
          speakText(currentCard.term, 'en-US');
          onRecordResult(currentCard.id, true, 16);
          setTimeout(() => {
            if (index + 1 >= cards.length) {
              playSound('victory', soundEnabled);
              confetti({ particleCount: 75, spread: 70, origin: { y: 0.6 } });
            }
            setIndex((i) => i + 1);
          }, 900);
        } else {
          playSound('wrong', soundEnabled);
          onRecordResult(currentCard.id, false, 3);
        }
      }
    },
    [solved, currentCard, picked, pool, soundEnabled, onRecordResult, index, cards.length]
  );

  const removePicked = (tile: CharTile) => {
    if (solved) return;
    playSound('click', soundEnabled);
    setPicked((prev) => prev.filter((t) => t.id !== tile.id));
    setPool((prev) => [...prev, tile]);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isFinished || solved) return;
      if (e.key === 'Backspace' && picked.length > 0) {
        const last = picked[picked.length - 1];
        removePicked(last);
        return;
      }
      const match = pool.find((t) => t.char.toLowerCase() === e.key.toLowerCase());
      if (match) {
        selectTile(match);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool, picked, isFinished, solved, selectTile]);

  if (isFinished) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-xl mx-auto glass-panel rounded-3xl p-8 text-center space-y-6 border border-white/15"
      >
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-fuchsia-500 to-violet-600 mx-auto flex items-center justify-center text-4xl">
          🧩
        </div>
        <h2 className="font-display text-3xl font-extrabold text-white">
          Все слова собраны по буквам!
        </h2>
        <p className="text-slate-400">
          Вы отлично прокачали зрительную память на написание всех {cards.length} слов.
        </p>
        <div className="flex justify-center gap-3">
          <button
            onClick={() => setIndex(0)}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-fuchsia-600 to-violet-600 text-white font-bold text-sm"
          >
            <RotateCcw className="w-4 h-4" />
            Собрать заново
          </button>
          <button
            onClick={onExit}
            className="px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/15 text-slate-200 font-semibold text-sm"
          >
            К модулю
          </button>
        </div>
      </motion.div>
    );
  }

  const isWrongFull =
    pool.length === 0 &&
    !solved &&
    picked.map((t) => t.char).join('').toLowerCase() !== currentCard.term.toLowerCase();

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={onExit}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Назад</span>
        </button>

        <span className="text-sm font-bold text-fuchsia-300">
          Конструктор слов • {index + 1} / {cards.length}
        </span>
      </div>

      <div className="glass-panel rounded-3xl p-6 sm:p-9 border border-white/15 space-y-7 text-center">
        <div className="space-y-2">
          <span className="text-xs uppercase tracking-widest text-slate-400">
            Соберите слово из букв (можно печатать с клавиатуры):
          </span>
          <h3 className="font-display text-2xl sm:text-4xl font-extrabold text-white">
            {currentCard.translation}
          </h3>
          <button
            onClick={() => speakText(currentCard.term, 'en-US')}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-cyan-300"
          >
            <Volume2 className="w-3.5 h-3.5" />
            Подсказка звуком
          </button>
        </div>

        {/* Picked Answer Slots */}
        <div
          className={`min-h-[72px] p-4 rounded-2xl border flex flex-wrap items-center justify-center gap-2 transition-colors ${
            solved
              ? 'bg-emerald-500/15 border-emerald-400'
              : isWrongFull
              ? 'bg-rose-500/15 border-rose-400'
              : 'bg-[#060914] border-white/10'
          }`}
        >
          {picked.length === 0 && (
            <span className="text-sm text-slate-500">Нажимайте на буквы ниже...</span>
          )}
          {picked.map((t) => (
            <motion.button
              layoutId={t.id}
              key={t.id}
              onClick={() => removePicked(t)}
              className="min-w-[40px] h-11 px-2.5 rounded-xl bg-gradient-to-b from-violet-500 to-indigo-600 text-white font-mono font-bold text-lg shadow-md flex items-center justify-center"
            >
              {t.char === ' ' ? '␣' : t.char}
            </motion.button>
          ))}
        </div>

        {/* Scrambled Pool */}
        <div className="flex flex-wrap items-center justify-center gap-2 min-h-[56px]">
          {pool.map((t) => (
            <motion.button
              layoutId={t.id}
              key={t.id}
              whileHover={{ scale: 1.07 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => selectTile(t)}
              className="min-w-[42px] h-11 px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-slate-100 font-mono font-bold text-lg flex items-center justify-center"
            >
              {t.char === ' ' ? '␣' : t.char}
            </motion.button>
          ))}
        </div>

        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            onClick={() => initTiles(currentCard.term)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-slate-300 font-medium"
          >
            <Undo2 className="w-3.5 h-3.5" />
            Сбросить буквы
          </button>
          <button
            onClick={() => {
              if (pool.length === 0 || solved) return;
              const nextChar = currentCard.term[picked.length];
              const matchingTile = pool.find(
                (t) => t.char.toLowerCase() === nextChar?.toLowerCase()
              );
              if (matchingTile && picked.map((p) => p.char).join('').toLowerCase() === currentCard.term.slice(0, picked.length).toLowerCase()) {
                selectTile(matchingTile);
              } else {
                initTiles(currentCard.term);
              }
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-xs text-amber-200 font-semibold"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Следующая буква
          </button>
        </div>
      </div>
    </div>
  );
};
