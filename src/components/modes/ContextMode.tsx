import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  ArrowRight,
  BookText,
  CheckCircle2,
  Loader2,
  PenLine,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { Deck, WordCard } from '../../types';
import { playSound, speakText } from '../../utils/sound';
import { BUILTIN_CEFR_DECKS } from '../../data/cefrDecks';
import {
  ContextSentence,
  SentenceFeedback,
  checkUserSentence,
  escapeRegExp,
  generateContextSentences,
  isGroqConfigured,
} from '../../services/groq';
import { AnimatedProgressBar, EASE_EXPO } from '../MotionPrimitives';

interface ContextModeProps {
  deck: Deck;
  soundEnabled: boolean;
  onExit: () => void;
  onRecordResult: (cardId: string, correct: boolean, xpGain?: number) => void;
}

type QType = 'choice' | 'type' | 'compose';

interface Question {
  card: WordCard;
  data: ContextSentence;
  type: QType;
  options?: string[];
}

const SESSION_SIZE = 8;

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

function buildQuestions(
  cards: WordCard[],
  sentences: ContextSentence[],
  deckCards: WordCard[]
): Question[] {
  return cards.map((card, i) => {
    const data = sentences.find((s) => s.cardId === card.id)!;
    let type: QType;
    if (isGroqConfigured) {
      type = (['choice', 'type', 'compose'] as QType[])[i % 3];
    } else {
      type = i % 2 === 0 ? 'choice' : 'type';
    }

    let options: string[] | undefined;
    if (type === 'choice') {
      const pool = shuffle([...deckCards, ...BUILTIN_CEFR_DECKS[0].cards]);
      const distractors: string[] = [];
      for (const c of pool) {
        if (c.term.toLowerCase() !== card.term.toLowerCase() && !distractors.includes(c.term)) {
          distractors.push(c.term);
        }
        if (distractors.length === 3) break;
      }
      options = shuffle([card.term, ...distractors]);
    }
    return { card, data, type, options };
  });
}

/** Renders the sentence with the target word replaced by a blank (or highlighted when revealed). */
const SentenceView: React.FC<{
  sentence: string;
  term: string;
  reveal: boolean;
  filled?: string;
  ok?: boolean;
}> = ({ sentence, term, reveal, filled, ok }) => {
  const parts = sentence.split(new RegExp(`(${escapeRegExp(term)})`, 'i'));
  return (
    <p className="font-display text-xl sm:text-2xl font-bold text-t-primary leading-relaxed">
      {parts.map((part, i) => {
        const isTarget = part.toLowerCase() === term.toLowerCase();
        if (!isTarget) return <span key={i}>{part}</span>;
        if (reveal) {
          return (
            <span
              key={i}
              className="px-1.5 rounded-md"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent-1)' }}
            >
              {part}
            </span>
          );
        }
        return (
          <span
            key={i}
            className="inline-block min-w-[84px] align-baseline mx-1 px-2 text-center rounded-md border-b-2"
            style={{
              borderColor: ok === false ? '#fb7185' : 'var(--accent-1)',
              background: 'var(--bg-chip)',
              color: 'var(--accent-1)',
            }}
          >
            {filled || '\u00A0'}
          </span>
        );
      })}
    </p>
  );
};

export const ContextMode: React.FC<ContextModeProps> = ({
  deck,
  soundEnabled,
  onExit,
  onRecordResult,
}) => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [round, setRound] = useState(0);

  const [selected, setSelected] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [checked, setChecked] = useState(false);
  const [wasCorrect, setWasCorrect] = useState(false);
  const [checking, setChecking] = useState(false);
  const [feedback, setFeedback] = useState<SentenceFeedback | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Load a fresh set of sentences (AI or offline).
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setIndex(0);
    setCorrectCount(0);
    const picked = shuffle(deck.cards).slice(0, Math.min(SESSION_SIZE, deck.cards.length));
    generateContextSentences(picked, deck.level).then((sentences) => {
      if (cancelled) return;
      setQuestions(buildQuestions(picked, sentences, deck.cards));
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [deck, round]);

  const q = questions[index];
  const isFinished = !loading && index >= questions.length && questions.length > 0;
  const aiCount = useMemo(() => questions.filter((x) => x.data.source === 'ai').length, [questions]);

  useEffect(() => {
    if (q && q.type !== 'choice' && !checked) inputRef.current?.focus();
  }, [q, checked]);

  const resetQuestionState = () => {
    setSelected(null);
    setInput('');
    setChecked(false);
    setWasCorrect(false);
    setChecking(false);
    setFeedback(null);
  };

  const finishQuestion = (ok: boolean, xp: number) => {
    if (!q) return;
    setChecked(true);
    setWasCorrect(ok);
    if (ok) setCorrectCount((c) => c + 1);
    playSound(ok ? 'correct' : 'wrong', soundEnabled);
    speakText(q.data.sentence, 'en-US');
    onRecordResult(q.card.id, ok, ok ? xp : 3);
  };

  const handleChoice = (opt: string) => {
    if (!q || checked) return;
    setSelected(opt);
    finishQuestion(opt.toLowerCase() === q.card.term.toLowerCase(), 16);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!q || checked || checking || !input.trim()) return;

    if (q.type === 'type') {
      const ok = input.trim().toLowerCase() === q.card.term.trim().toLowerCase();
      finishQuestion(ok, 20);
      return;
    }

    // compose: write your own sentence
    setChecking(true);
    const result = await checkUserSentence(q.card, input.trim());
    setFeedback(result);
    setChecking(false);
    finishQuestion(result.ok, 28);
  };

  const handleNext = () => {
    const next = index + 1;
    if (next >= questions.length) {
      playSound('victory', soundEnabled);
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
    }
    resetQuestionState();
    setIndex(next);
  };

  const restart = () => {
    resetQuestionState();
    setRound((r) => r + 1);
  };

  /* ---------- Loading ---------- */
  if (loading) {
    return (
      <div className="max-w-2xl mx-auto surface-card rounded-[28px] p-10 text-center space-y-4">
        <Loader2 className="w-9 h-9 animate-spin mx-auto" style={{ color: 'var(--accent-1)' }} />
        <h3 className="font-display font-bold text-lg text-t-primary">
          {isGroqConfigured ? 'AI придумывает новые предложения…' : 'Готовим предложения…'}
        </h3>
        <p className="text-sm text-t-muted">
          {isGroqConfigured
            ? 'Каждый раз новые контексты, без повторений.'
            : 'Офлайн-режим: используются примеры из слов.'}
        </p>
      </div>
    );
  }

  /* ---------- Finished ---------- */
  if (isFinished) {
    const percent = Math.round((correctCount / questions.length) * 100);
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-xl mx-auto surface-card rounded-[28px] p-8 text-center space-y-6"
      >
        <div className="w-20 h-20 rounded-3xl accent-gradient-bg mx-auto flex items-center justify-center text-4xl shadow-xl">
          📖
        </div>
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-black text-t-primary">
            Контекст пройден!
          </h2>
          <p className="text-t-secondary mt-2">
            Правильно: <strong className="text-t-primary">{correctCount}</strong> из{' '}
            {questions.length} ({percent}%)
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            onClick={restart}
            className="btn-primary flex items-center gap-2 px-5 py-3 rounded-2xl font-bold text-sm"
          >
            <RotateCcw className="w-4 h-4" />
            Новые предложения
          </button>
          <button onClick={onExit} className="surface-chip px-5 py-3 rounded-2xl font-semibold text-sm">
            К модулю
          </button>
        </div>
      </motion.div>
    );
  }

  if (!q) return null;

  const typeLabel =
    q.type === 'choice'
      ? 'Выберите слово'
      : q.type === 'type'
      ? 'Впишите слово'
      : 'Составьте своё предложение';

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <button
          onClick={onExit}
          className="surface-chip flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Выход</span>
        </button>
        <div className="flex items-center gap-2 text-xs sm:text-sm font-mono font-bold">
          <span style={{ color: 'var(--accent-1)' }} className="flex items-center gap-1.5">
            <BookText className="w-4 h-4" />
            {index + 1} / {questions.length}
          </span>
          <span
            className="px-2 py-0.5 rounded-md text-[10px] accent-badge"
            title={aiCount > 0 ? 'Предложения сгенерированы AI' : 'Подключите Groq для AI-предложений'}
          >
            {aiCount > 0 ? 'AI • GROQ' : 'OFFLINE'}
          </span>
        </div>
      </div>

      <AnimatedProgressBar percent={(index / questions.length) * 100} className="h-2" />

      <AnimatePresence mode="wait">
        <motion.div
          key={`${round}-${index}`}
          initial={{ opacity: 0, y: 16, filter: 'blur(4px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -12, filter: 'blur(4px)' }}
          transition={{ duration: 0.26, ease: EASE_EXPO }}
          className="surface-card rounded-[28px] p-5 sm:p-8 space-y-6"
          style={{ borderColor: 'var(--border-strong)' }}
        >
          <div className="flex items-center justify-between">
            <span className="px-3 py-1 rounded-full text-xs font-mono font-bold accent-badge">
              {typeLabel}
            </span>
            <button
              onClick={() => speakText(q.data.sentence, 'en-US')}
              className="p-2.5 rounded-xl surface-chip"
              style={{ color: 'var(--accent-1)' }}
              title="Озвучить предложение"
            >
              <Volume2 className="w-5 h-5" />
            </button>
          </div>

          {q.type === 'compose' ? (
            <div className="space-y-2">
              <div className="text-xs font-mono uppercase tracking-wider text-t-muted">
                Придумайте предложение со словом
              </div>
              <div
                className="font-display text-3xl sm:text-4xl font-black"
                style={{ color: 'var(--accent-1)' }}
              >
                {q.card.term}
              </div>
              <div className="text-sm text-t-secondary">
                {q.card.translation}
                {q.card.phonetic ? ` • ${q.card.phonetic}` : ''}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <SentenceView
                sentence={q.data.sentence}
                term={q.card.term}
                reveal={checked}
                filled={q.type === 'choice' ? selected || undefined : input}
                ok={checked ? wasCorrect : undefined}
              />
              <p className="text-sm text-t-muted">
                {checked ? q.data.translation : `Подсказка: «${q.card.translation}»`}
              </p>
            </div>
          )}

          {/* Answer area */}
          {q.type === 'choice' && q.options && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {q.options.map((opt, idx) => {
                const isRight = opt.toLowerCase() === q.card.term.toLowerCase();
                const isSel = selected === opt;
                let style = 'surface-chip';
                if (checked) {
                  if (isRight) style = 'bg-emerald-500/20 border-emerald-400 text-emerald-400';
                  else if (isSel) style = 'bg-rose-500/20 border-rose-400 text-rose-400';
                  else style = 'surface-chip opacity-50';
                }
                return (
                  <motion.button
                    key={opt}
                    whileHover={!checked ? { scale: 1.015 } : undefined}
                    whileTap={!checked ? { scale: 0.98 } : undefined}
                    onClick={() => handleChoice(opt)}
                    disabled={checked}
                    className={`p-4 rounded-2xl border text-left font-semibold text-sm sm:text-base flex items-center justify-between gap-3 transition-all ${style}`}
                  >
                    <span className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-lg text-xs font-mono font-bold flex items-center justify-center shrink-0 bg-black/10">
                        {idx + 1}
                      </span>
                      {opt}
                    </span>
                    {checked && isRight && <CheckCircle2 className="w-5 h-5 shrink-0" />}
                    {checked && isSel && !isRight && <XCircle className="w-5 h-5 shrink-0" />}
                  </motion.button>
                );
              })}
            </div>
          )}

          {q.type !== 'choice' && (
            <form onSubmit={handleSubmit} className="space-y-3">
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={checked || checking}
                placeholder={
                  q.type === 'type' ? 'Введите пропущенное слово…' : 'Напишите предложение на английском…'
                }
                autoComplete="off"
                autoCapitalize="off"
                className="w-full px-4 py-3.5 rounded-2xl surface-input text-base outline-none"
              />
              {!checked && (
                <button
                  type="submit"
                  disabled={!input.trim() || checking}
                  className="btn-primary w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {checking ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : q.type === 'compose' ? (
                    <Sparkles className="w-4 h-4" />
                  ) : (
                    <PenLine className="w-4 h-4" />
                  )}
                  {q.type === 'compose' ? 'Проверить предложение' : 'Проверить'}
                </button>
              )}
            </form>
          )}

          {/* Result */}
          {checked && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-4 rounded-2xl text-sm space-y-1.5 border ${
                wasCorrect
                  ? 'bg-emerald-500/10 border-emerald-500/30'
                  : 'bg-rose-500/10 border-rose-500/30'
              }`}
            >
              <div
                className={`font-bold flex items-center gap-2 ${
                  wasCorrect ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {wasCorrect ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                {wasCorrect ? 'Верно!' : q.type === 'compose' ? 'Почти' : `Правильно: ${q.card.term}`}
              </div>
              {q.type === 'compose' && feedback ? (
                <>
                  <p className="text-t-secondary">{feedback.feedback}</p>
                  {feedback.corrected && (
                    <p className="text-t-primary italic">→ {feedback.corrected}</p>
                  )}
                </>
              ) : (
                <p className="text-t-secondary italic">“{q.data.sentence}”</p>
              )}
            </motion.div>
          )}

          {checked && (
            <button
              onClick={handleNext}
              autoFocus
              className="btn-primary w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2"
            >
              {index + 1 >= questions.length ? 'Завершить' : 'Дальше'}
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
