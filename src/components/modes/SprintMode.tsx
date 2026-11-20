import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { ArrowLeft, Zap, Flame, Trophy, Check, X, RotateCcw } from 'lucide-react';
import { Deck } from '../../types';
import { playSound } from '../../utils/sound';
import { BUILTIN_CEFR_DECKS } from '../../data/cefrDecks';

interface SprintModeProps {
  deck: Deck;
  bestScore?: number;
  soundEnabled: boolean;
  onExit: () => void;
  onFinishSprint: (score: number, xpGain: number) => void;
}

interface SprintPrompt {
  id: string;
  term: string;
  shownTranslation: string;
  isTrue: boolean;
}

export const SprintMode: React.FC<SprintModeProps> = ({
  deck,
  bestScore = 0,
  soundEnabled,
  onExit,
  onFinishSprint,
}) => {
  const DURATION = 45; // crisp 45-second arcade blitz
  const [timeLeft, setTimeLeft] = useState(DURATION);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [prompt, setPrompt] = useState<SprintPrompt | null>(null);
  const [flash, setFlash] = useState<'good' | 'bad' | null>(null);
  const [isOver, setIsOver] = useState(false);

  const generatePrompt = useCallback((): SprintPrompt => {
    const card = deck.cards[Math.floor(Math.random() * deck.cards.length)];
    const isTrue = Math.random() >= 0.48;
    if (isTrue) {
      return {
        id: `${card.id}-${Math.random()}`,
        term: card.term,
        shownTranslation: card.translation,
        isTrue: true,
      };
    }
    const pool = [
      ...deck.cards.filter((c) => c.id !== card.id),
      ...BUILTIN_CEFR_DECKS[1].cards,
    ];
    const fake = pool[Math.floor(Math.random() * pool.length)];
    return {
      id: `${card.id}-${Math.random()}`,
      term: card.term,
      shownTranslation: fake.translation,
      isTrue: false,
    };
  }, [deck.cards]);

  useEffect(() => {
    setPrompt(generatePrompt());
  }, [generatePrompt]);

  useEffect(() => {
    if (isOver) return;
    if (timeLeft <= 0) {
      setIsOver(true);
      playSound('victory', soundEnabled);
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
      onFinishSprint(score, Math.max(20, Math.round(score / 8)));
      return;
    }
    const t = setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [timeLeft, isOver, score, soundEnabled, onFinishSprint]);

  const multiplier = streak >= 9 ? 4 : streak >= 5 ? 3 : streak >= 3 ? 2 : 1;

  const handleAnswer = useCallback(
    (userSaysTrue: boolean) => {
      if (isOver || !prompt) return;
      const right = userSaysTrue === prompt.isTrue;
      if (right) {
        const nextStreak = streak + 1;
        const mult = nextStreak >= 9 ? 4 : nextStreak >= 5 ? 3 : nextStreak >= 3 ? 2 : 1;
        setStreak(nextStreak);
        setScore((s) => s + 25 * mult);
        setFlash('good');
        playSound(mult >= 2 ? 'combo' : 'correct', soundEnabled);
      } else {
        setStreak(0);
        setFlash('bad');
        playSound('wrong', soundEnabled);
      }
      setTimeout(() => setFlash(null), 180);
      setPrompt(generatePrompt());
    },
    [isOver, prompt, streak, soundEnabled, generatePrompt]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isOver) return;
      if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleAnswer(true);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handleAnswer(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleAnswer, isOver]);

  const restart = () => {
    setScore(0);
    setStreak(0);
    setTimeLeft(DURATION);
    setIsOver(false);
    setPrompt(generatePrompt());
  };

  if (isOver) {
    const newBest = score > bestScore;
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-xl mx-auto glass-panel rounded-3xl p-8 text-center space-y-6 border border-white/15"
      >
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-amber-400 to-rose-600 mx-auto flex items-center justify-center text-4xl shadow-xl shadow-orange-500/25">
          🔥
        </div>
        <div>
          {newBest && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-bold mb-2">
              <Trophy className="w-3.5 h-3.5" /> НОВЫЙ РЕКОРД БЛИЦА!
            </span>
          )}
          <h2 className="font-display text-4xl font-extrabold text-white">{score} очков</h2>
          <p className="text-slate-400 mt-1">
            Лучший результат модуля: {Math.max(bestScore, score)} очков
          </p>
        </div>
        <div className="flex justify-center gap-3">
          <button
            onClick={restart}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-rose-500 text-slate-950 font-bold text-sm"
          >
            <RotateCcw className="w-4 h-4" />
            Ещё забег!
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

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={onExit}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Выход</span>
        </button>

        <div className="flex items-center gap-3">
          <div className="px-3.5 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-300 font-extrabold text-sm flex items-center gap-1.5">
            <Flame className="w-4 h-4 fill-amber-400" />
            <span>x{multiplier}</span>
          </div>
          <div className="px-4 py-1.5 rounded-xl glass-panel border border-white/15 font-display font-extrabold text-lg text-white">
            {score} pts
          </div>
          <div
            className={`px-3.5 py-1.5 rounded-xl font-mono font-bold text-base border ${
              timeLeft <= 10
                ? 'bg-rose-500/20 border-rose-400 text-rose-300 animate-pulse'
                : 'bg-cyan-500/15 border-cyan-400/30 text-cyan-200'
            }`}
          >
            {timeLeft}s
          </div>
        </div>
      </div>

      {/* Timer Bar */}
      <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500"
          animate={{ width: `${(timeLeft / DURATION) * 100}%` }}
          transition={{ duration: 0.4 }}
        />
      </div>

      {/* Prompt Card */}
      {prompt && (
        <AnimatePresence mode="wait">
          <motion.div
            key={prompt.id}
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.14 }}
            className={`glass-panel rounded-3xl p-8 sm:p-12 text-center space-y-6 border transition-colors ${
              flash === 'good'
                ? 'border-emerald-400 bg-emerald-500/10'
                : flash === 'bad'
                ? 'border-rose-400 bg-rose-500/10'
                : 'border-white/15'
            }`}
          >
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 text-xs text-slate-400">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              Совпадает ли перевод?
            </div>

            <div className="space-y-3 py-2">
              <div className="font-display text-3xl sm:text-5xl font-extrabold text-white">
                {prompt.term}
              </div>
              <div className="text-slate-500 text-sm">означает</div>
              <div className="font-display text-2xl sm:text-3xl font-bold text-cyan-300">
                {prompt.shownTranslation}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 max-w-md mx-auto pt-4">
              <button
                onClick={() => handleAnswer(false)}
                className="flex items-center justify-center gap-2 py-4 rounded-2xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-200 font-extrabold text-base transition-all active:scale-95"
              >
                <X className="w-5 h-5" />
                Ложь (←)
              </button>
              <button
                onClick={() => handleAnswer(true)}
                className="flex items-center justify-center gap-2 py-4 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 font-extrabold text-base transition-all active:scale-95"
              >
                <Check className="w-5 h-5" />
                Правда (→)
              </button>
            </div>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
};
