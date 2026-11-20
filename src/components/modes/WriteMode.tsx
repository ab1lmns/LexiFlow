import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  Volume2,
  Lightbulb,
  Check,
  Headphones,
  Languages,
  RotateCcw,
} from 'lucide-react';
import { Deck, WordCard } from '../../types';
import { playSound, speakText } from '../../utils/sound';

interface WriteModeProps {
  deck: Deck;
  soundEnabled: boolean;
  onExit: () => void;
  onRecordResult: (cardId: string, correct: boolean, xpGain?: number) => void;
}

export const WriteMode: React.FC<WriteModeProps> = ({
  deck,
  soundEnabled,
  onExit,
  onRecordResult,
}) => {
  const [cards] = useState<WordCard[]>(() =>
    [...deck.cards].sort(() => Math.random() - 0.5)
  );
  const [index, setIndex] = useState(0);
  const [dictationMode, setDictationMode] = useState(false);
  const [input, setInput] = useState('');
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [score, setScore] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const currentCard = cards[index];
  const isFinished = index >= cards.length;

  useEffect(() => {
    if (!isFinished && currentCard) {
      inputRef.current?.focus();
      if (dictationMode) {
        speakText(currentCard.term, 'en-US');
      }
    }
  }, [index, dictationMode, isFinished, currentCard]);

  const normalize = (s: string) =>
    s
      .trim()
      .toLowerCase()
      .replace(/[’']/g, "'")
      .replace(/\s+/g, ' ');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCard || status !== 'idle' || !input.trim()) return;

    const cleanExpected = normalize(currentCard.term);
    const cleanInput = normalize(input);

    const isMatch = cleanInput === cleanExpected;
    setStatus(isMatch ? 'correct' : 'wrong');
    playSound(isMatch ? 'correct' : 'wrong', soundEnabled);
    speakText(currentCard.term, 'en-US');
    onRecordResult(currentCard.id, isMatch, isMatch ? 18 : 4);

    if (isMatch) {
      setScore((s) => s + 1);
      setTimeout(() => {
        nextWord();
      }, 850);
    }
  };

  const nextWord = () => {
    if (index + 1 >= cards.length) {
      playSound('victory', soundEnabled);
      confetti({ particleCount: 75, spread: 70, origin: { y: 0.6 } });
    }
    setInput('');
    setStatus('idle');
    setIndex((i) => i + 1);
  };

  const handleHint = () => {
    if (!currentCard || status !== 'idle') return;
    const target = currentCard.term;
    const nextLen = Math.min(input.length + 1, target.length);
    setInput(target.slice(0, nextLen));
    inputRef.current?.focus();
  };

  if (isFinished) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-xl mx-auto glass-panel rounded-3xl p-8 text-center space-y-6 border border-white/15"
      >
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-emerald-400 to-teal-600 mx-auto flex items-center justify-center text-4xl">
          ✍️
        </div>
        <div>
          <h2 className="font-display text-3xl font-extrabold text-white">
            Правописание пройдено!
          </h2>
          <p className="text-slate-400 mt-1">
            Точных ответов с первой попытки: <strong className="text-white">{score}</strong> из{' '}
            {cards.length}
          </p>
        </div>
        <div className="flex justify-center gap-3">
          <button
            onClick={() => {
              setIndex(0);
              setScore(0);
              setInput('');
              setStatus('idle');
            }}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-bold text-sm"
          >
            <RotateCcw className="w-4 h-4" />
            Ещё раз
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
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onExit}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Назад</span>
        </button>

        {/* Sub-mode Toggle: Translation vs Audio Dictation */}
        <div className="flex items-center bg-white/[0.05] p-1 rounded-xl border border-white/10">
          <button
            onClick={() => setDictationMode(false)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              !dictationMode
                ? 'bg-violet-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Languages className="w-3.5 h-3.5" />
            По переводу
          </button>
          <button
            onClick={() => setDictationMode(true)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              dictationMode
                ? 'bg-cyan-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Headphones className="w-3.5 h-3.5" />
            Аудио-диктант
          </button>
        </div>

        <span className="text-sm font-bold text-slate-300">
          {index + 1} / {cards.length}
        </span>
      </div>

      {/* Progress */}
      <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-emerald-400 to-cyan-500"
          animate={{ width: `${((index + 1) / cards.length) * 100}%` }}
        />
      </div>

      {/* Card */}
      <div className="glass-panel rounded-3xl p-6 sm:p-9 border border-white/15 space-y-6">
        {dictationMode ? (
          <div className="text-center space-y-4 py-3">
            <p className="text-xs uppercase tracking-widest text-cyan-300 font-semibold">
              Прослушайте и напишите услышанное слово
            </p>
            <button
              type="button"
              onClick={() => speakText(currentCard.term, 'en-US')}
              className="w-20 h-20 rounded-3xl bg-gradient-to-br from-cyan-500/30 to-violet-600/30 hover:from-cyan-500/45 hover:to-violet-600/45 border border-cyan-400/40 mx-auto flex items-center justify-center text-cyan-200 shadow-lg shadow-cyan-500/20 transition-all hover:scale-105"
            >
              <Volume2 className="w-9 h-9" />
            </button>
            <p className="text-sm text-slate-400">
              Перевод-подсказка: <span className="text-slate-200">{currentCard.translation}</span>
            </p>
          </div>
        ) : (
          <div className="space-y-2 py-2">
            <span className="text-xs uppercase tracking-widest text-violet-300 font-semibold">
              Напишите на английском:
            </span>
            <h3 className="font-display text-2xl sm:text-4xl font-extrabold text-white">
              {currentCard.translation}
            </h3>
            {currentCard.partOfSpeech && (
              <span className="inline-block text-xs px-2.5 py-0.5 rounded-md bg-white/5 text-slate-400">
                {currentCard.partOfSpeech}
              </span>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={status !== 'idle'}
            placeholder="Введите английское слово..."
            autoComplete="off"
            spellCheck={false}
            className={`w-full px-5 py-4 rounded-2xl bg-[#060914] border text-lg sm:text-xl font-semibold text-white outline-none transition-all ${
              status === 'correct'
                ? 'border-emerald-400 ring-2 ring-emerald-400/25 text-emerald-200'
                : status === 'wrong'
                ? 'border-rose-400 ring-2 ring-rose-400/25 text-rose-200'
                : 'border-white/15 focus:border-violet-500'
            }`}
          />

          {status === 'wrong' && (
            <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs text-rose-300">Правильное написание:</div>
                <div className="text-lg font-extrabold text-white tracking-wide">
                  {currentCard.term}{' '}
                  {currentCard.phonetic && (
                    <span className="text-sm font-normal text-slate-400 font-mono">
                      {currentCard.phonetic}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={nextWord}
                className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-semibold"
              >
                Понятно, дальше →
              </button>
            </div>
          )}

          {status === 'idle' && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleHint}
                className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 text-amber-300 text-xs sm:text-sm font-semibold transition-colors"
              >
                <Lightbulb className="w-4 h-4" />
                Открыть букву
              </button>

              <button
                type="submit"
                disabled={!input.trim()}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 disabled:opacity-40 text-white font-bold text-sm shadow-lg shadow-violet-600/25"
              >
                <Check className="w-4 h-4" />
                Проверить
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
