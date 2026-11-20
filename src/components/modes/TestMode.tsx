import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { ArrowLeft, CheckCircle2, XCircle, ClipboardCheck, RotateCcw } from 'lucide-react';
import { Deck, WordCard } from '../../types';
import { playSound } from '../../utils/sound';
import { BUILTIN_CEFR_DECKS } from '../../data/cefrDecks';

interface TestModeProps {
  deck: Deck;
  soundEnabled: boolean;
  onExit: () => void;
  onRecordResult: (cardId: string, correct: boolean, xpGain?: number) => void;
}

interface ExamQuestion {
  id: string;
  card: WordCard;
  type: 'tf' | 'mcq' | 'written';
  shownTranslation?: string;
  tfExpected?: boolean;
  options?: string[];
}

export const TestMode: React.FC<TestModeProps> = ({
  deck,
  soundEnabled,
  onExit,
  onRecordResult,
}) => {
  const [seed, setSeed] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const questions: ExamQuestion[] = useMemo(() => {
    const shuffled = [...deck.cards].sort(() => Math.random() - 0.5);
    return shuffled.map((card, i) => {
      const mod = i % 3;
      if (mod === 0) {
        const isTrue = Math.random() >= 0.5;
        const pool = [
          ...deck.cards.filter((c) => c.id !== card.id),
          ...BUILTIN_CEFR_DECKS[0].cards,
        ];
        const fake = pool[Math.floor(Math.random() * pool.length)];
        return {
          id: `q-${card.id}`,
          card,
          type: 'tf',
          shownTranslation: isTrue ? card.translation : fake.translation,
          tfExpected: isTrue,
        };
      }
      if (mod === 1) {
        const pool = [
          ...deck.cards.filter((c) => c.id !== card.id),
          ...BUILTIN_CEFR_DECKS[2].cards,
        ].sort(() => Math.random() - 0.5);
        const distractors: string[] = [];
        for (const p of pool) {
          if (p.translation !== card.translation && !distractors.includes(p.translation)) {
            distractors.push(p.translation);
          }
          if (distractors.length === 3) break;
        }
        return {
          id: `q-${card.id}`,
          card,
          type: 'mcq',
          options: [card.translation, ...distractors].sort(() => Math.random() - 0.5),
        };
      }
      return {
        id: `q-${card.id}`,
        card,
        type: 'written',
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deck.cards, seed]);

  const isQuestionCorrect = (q: ExamQuestion): boolean => {
    const ans = (answers[q.id] || '').trim();
    if (q.type === 'tf') {
      return ans === (q.tfExpected ? 'true' : 'false');
    }
    if (q.type === 'mcq') {
      return ans === q.card.translation;
    }
    return ans.toLowerCase() === q.card.term.trim().toLowerCase();
  };

  const handleSubmitExam = () => {
    let rightCount = 0;
    questions.forEach((q) => {
      const ok = isQuestionCorrect(q);
      if (ok) rightCount++;
      onRecordResult(q.card.id, ok, ok ? 14 : 3);
    });
    setSubmitted(true);
    playSound('victory', soundEnabled);
    if (rightCount / Math.max(questions.length, 1) >= 0.7) {
      confetti({ particleCount: 95, spread: 80, origin: { y: 0.6 } });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const correctTotal = submitted
    ? questions.filter((q) => isQuestionCorrect(q)).length
    : 0;
  const percent = submitted
    ? Math.round((correctTotal / Math.max(questions.length, 1)) * 100)
    : 0;

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12">
      <div className="flex items-center justify-between">
        <button
          onClick={onExit}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>К модулю</span>
        </button>

        <div className="flex items-center gap-2 text-sm font-bold text-cyan-300">
          <ClipboardCheck className="w-4 h-4" />
          <span>Итоговый тест ({questions.length} вопросов)</span>
        </div>
      </div>

      {submitted && (
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel rounded-3xl p-6 sm:p-8 border border-cyan-400/30 flex flex-col sm:flex-row items-center justify-between gap-6"
        >
          <div className="space-y-1 text-center sm:text-left">
            <div className="text-xs uppercase tracking-wider text-cyan-300 font-bold">
              Результат экзамена
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white">
              {percent}% ({correctTotal} из {questions.length})
            </h2>
            <p className="text-sm text-slate-400">
              Ниже показан полный разбор каждого ответа.
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => {
                setAnswers({});
                setSubmitted(false);
                setSeed((s) => s + 1);
              }}
              className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white font-bold text-sm"
            >
              <RotateCcw className="w-4 h-4" />
              Новый вариант
            </button>
          </div>
        </motion.div>
      )}

      <div className="space-y-4">
        {questions.map((q, idx) => {
          const val = answers[q.id] || '';
          const ok = submitted ? isQuestionCorrect(q) : null;

          return (
            <div
              key={q.id}
              className={`glass-panel rounded-2xl p-5 sm:p-6 border space-y-4 ${
                submitted
                  ? ok
                    ? 'border-emerald-400/40'
                    : 'border-rose-400/40'
                  : 'border-white/10'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Вопрос {idx + 1} •{' '}
                  {q.type === 'tf'
                    ? 'Правда / Ложь'
                    : q.type === 'mcq'
                    ? 'Выбор ответа'
                    : 'Письменный перевод'}
                </span>
                {submitted && (
                  <span
                    className={`flex items-center gap-1 text-xs font-bold ${
                      ok ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {ok ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" /> Верно
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4" /> Ошибка
                      </>
                    )}
                  </span>
                )}
              </div>

              {q.type === 'tf' && (
                <div className="space-y-4">
                  <div className="text-lg sm:text-xl font-bold text-white">
                    <span className="text-violet-300">{q.card.term}</span> — это «
                    {q.shownTranslation}»?
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { k: 'true', label: 'Верно' },
                      { k: 'false', label: 'Неверно' },
                    ].map((btn) => (
                      <button
                        key={btn.k}
                        disabled={submitted}
                        onClick={() => setAnswers((p) => ({ ...p, [q.id]: btn.k }))}
                        className={`py-3 rounded-xl border font-semibold text-sm transition-all ${
                          val === btn.k
                            ? 'bg-violet-600/35 border-violet-400 text-white'
                            : 'bg-white/[0.03] hover:bg-white/[0.08] border-white/10 text-slate-300'
                        }`}
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>
                  {submitted && !ok && (
                    <p className="text-xs text-rose-300">
                      На самом деле: <strong>{q.card.term}</strong> = {q.card.translation}
                    </p>
                  )}
                </div>
              )}

              {q.type === 'mcq' && (
                <div className="space-y-4">
                  <div className="text-lg sm:text-xl font-bold text-white">
                    Выберите перевод слова <span className="text-cyan-300">{q.card.term}</span>:
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options?.map((opt) => (
                      <button
                        key={opt}
                        disabled={submitted}
                        onClick={() => setAnswers((p) => ({ ...p, [q.id]: opt }))}
                        className={`p-3.5 rounded-xl border text-left text-sm font-medium transition-all ${
                          val === opt
                            ? 'bg-violet-600/35 border-violet-400 text-white'
                            : 'bg-white/[0.03] hover:bg-white/[0.08] border-white/10 text-slate-200'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                  {submitted && !ok && (
                    <p className="text-xs text-rose-300">
                      Правильный ответ: <strong>{q.card.translation}</strong>
                    </p>
                  )}
                </div>
              )}

              {q.type === 'written' && (
                <div className="space-y-3">
                  <div className="text-lg sm:text-xl font-bold text-white">
                    Напишите по-английски: «
                    <span className="text-emerald-300">{q.card.translation}</span>»
                  </div>
                  <input
                    disabled={submitted}
                    value={val}
                    onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                    placeholder="Ваш ответ на английском..."
                    className="w-full px-4 py-3 rounded-xl bg-[#060914] border border-white/15 focus:border-violet-500 text-sm sm:text-base text-white outline-none"
                  />
                  {submitted && !ok && (
                    <p className="text-xs text-rose-300">
                      Правильный ответ: <strong>{q.card.term}</strong>
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!submitted && (
        <div className="flex justify-center pt-2">
          <button
            onClick={handleSubmitExam}
            className="px-8 py-4 rounded-2xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-cyan-500 text-white font-display font-extrabold text-base shadow-xl shadow-violet-600/30 hover:scale-[1.02] transition-transform"
          >
            Проверить весь тест ✨
          </button>
        </div>
      )}
    </div>
  );
};
