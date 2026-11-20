import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Wand2,
  Sparkles,
  Plus,
  Trash2,
  ArrowLeftRight,
  Check,
  Loader2,
  FileText,
  Volume2,
} from 'lucide-react';
import { CEFRLevel, Deck } from '../types';
import {
  ParsedDraftCard,
  parseSmartWordStack,
  enrichSingleCardOnline,
  finalizeCards,
} from '../data/offlineDictionary';
import { speakText } from '../utils/sound';

interface BulkImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveDeck: (deck: Deck, launchImmediately: boolean) => void;
  editingDeck?: Deck | null;
}

const ICONS = ['🚀', '⚡', '🧠', '🔥', '💎', '🌟', '📚', '🎯', '🌍', '💡', '🎨', '🛸'];
const GRADIENTS = [
  'from-violet-600 to-indigo-600',
  'from-fuchsia-600 to-pink-600',
  'from-cyan-500 to-blue-600',
  'from-emerald-500 to-teal-600',
  'from-amber-500 to-orange-600',
  'from-rose-500 to-purple-600',
];

const SAMPLE_WITHOUT_TRANSLATIONS = `serendipity
resilient
breakthrough
vivid
negotiate
ubiquitous
relentless
foster`;

const SAMPLE_WITH_TRANSLATIONS = `ephemeral — мимолётный, недолговечный
cut corners — халтурить, экономить на качестве
lucrative — высокодоходный, прибыльный
seamless — бесшовный, плавный
inevitable — неизбежный
pragmatic — прагматичный`;

export const BulkImportModal: React.FC<BulkImportModalProps> = ({
  isOpen,
  onClose,
  onSaveDeck,
  editingDeck,
}) => {
  const [step, setStep] = useState<'paste' | 'review'>('paste');
  const [rawText, setRawText] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [level, setLevel] = useState<CEFRLevel>('CUSTOM');
  const [selectedIcon, setSelectedIcon] = useState('🚀');
  const [selectedGradient, setSelectedGradient] = useState(GRADIENTS[0]);
  const [drafts, setDrafts] = useState<ParsedDraftCard[]>([]);
  const [isTranslating, setIsTranslating] = useState(false);
  const [translatedCount, setTranslatedCount] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    if (editingDeck) {
      setTitle(editingDeck.title);
      setDescription(editingDeck.description);
      setLevel(editingDeck.level);
      setSelectedIcon(editingDeck.icon || '🚀');
      setSelectedGradient(editingDeck.gradient || GRADIENTS[0]);
      setDrafts(
        editingDeck.cards.map((c) => ({
          id: c.id,
          term: c.term,
          translation: c.translation,
          phonetic: c.phonetic,
          partOfSpeech: c.partOfSpeech,
          example: c.example,
          needsAutoTranslate: false,
        }))
      );
      setStep('review');
    } else {
      setTitle('');
      setDescription('');
      setLevel('CUSTOM');
      setSelectedIcon('🚀');
      setSelectedGradient(GRADIENTS[0]);
      setRawText('');
      setDrafts([]);
      setStep('paste');
    }
  }, [isOpen, editingDeck]);

  if (!isOpen) return null;

  const runOnlineEnrichment = async (cardsToProcess: ParsedDraftCard[]) => {
    const needWork = cardsToProcess.filter((c) => !c.translation.trim() || !c.phonetic);
    if (needWork.length === 0) return;

    setIsTranslating(true);
    setTranslatedCount(0);

    const updated = [...cardsToProcess];
    for (let i = 0; i < updated.length; i++) {
      const item = updated[i];
      if (!item.translation.trim() || !item.phonetic) {
        const enriched = await enrichSingleCardOnline(item);
        updated[i] = enriched;
        setDrafts([...updated]);
        setTranslatedCount((c) => c + 1);
      }
    }
    setIsTranslating(false);
  };

  const handleParseStack = async () => {
    const parsed = parseSmartWordStack(rawText);
    if (parsed.length === 0) return;
    setDrafts(parsed);
    if (!title.trim()) {
      setTitle(`Мой сет (${parsed.length} слов)`);
    }
    setStep('review');
    await runOnlineEnrichment(parsed);
  };

  const handleSwapAll = () => {
    setDrafts((prev) =>
      prev.map((c) => ({
        ...c,
        term: c.translation,
        translation: c.term,
      }))
    );
  };

  const handleUpdateDraft = (id: string, field: 'term' | 'translation' | 'example', val: string) => {
    setDrafts((prev) => prev.map((c) => (c.id === id ? { ...c, [field]: val } : c)));
  };

  const handleAddEmptyCard = () => {
    setDrafts((prev) => [
      ...prev,
      {
        id: `draft-${Date.now()}-${Math.random()}`,
        term: '',
        translation: '',
        needsAutoTranslate: false,
      },
    ]);
  };

  const handleDeleteDraft = (id: string) => {
    setDrafts((prev) => prev.filter((c) => c.id !== id));
  };

  const handleCreate = (launchImmediately: boolean) => {
    const validCards = finalizeCards(drafts);
    if (validCards.length === 0) return;

    const newDeck: Deck = {
      id: editingDeck && !editingDeck.isBuiltIn ? editingDeck.id : `custom-${Date.now()}`,
      title: title.trim() || `Подборка (${validCards.length} слов)`,
      description:
        description.trim() ||
        `Персональный модуль • ${validCards.length} карточек с умным разбором`,
      level,
      category: 'Мои подборки',
      icon: selectedIcon,
      gradient: selectedGradient,
      isBuiltIn: false,
      createdAt: Date.now(),
      cards: validCards,
    };

    onSaveDeck(newDeck, launchImmediately);
    onClose();
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 24, filter: 'blur(6px)' }}
          animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, scale: 0.95, y: 15, filter: 'blur(4px)' }}
          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-4xl rounded-[28px] surface-card shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          style={{
            background: 'var(--bg-surface-solid)',
            border: '1px solid var(--border-strong)',
          }}
        >
          {/* Header */}
          <div
            className="px-6 py-5 flex items-center justify-between"
            style={{
              borderBottom: '1px solid var(--border-subtle)',
              background: 'var(--accent-soft)',
            }}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl accent-gradient-bg flex items-center justify-center shadow-lg">
                <Wand2 className="w-5 h-5" style={{ color: 'var(--on-accent)' }} />
              </div>
              <div>
                <h2 className="font-display font-bold text-lg sm:text-xl text-t-primary">
                  {editingDeck
                    ? editingDeck.isBuiltIn
                      ? `Клонировать «${editingDeck.title}»`
                      : 'Редактирование модуля'
                    : 'Умный импорт стопки слов'}
                </h2>
                <p className="text-xs sm:text-sm text-t-secondary">
                  Вставьте список слов{' '}
                  <span className="font-bold" style={{ color: 'var(--accent-1)' }}>
                    с переводами или без
                  </span>{' '}
                  — мы сами соберём карточки и транскрипции!
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl surface-chip"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Step Switcher */}
          <div
            className="px-6 pt-3.5 flex items-center gap-2 pb-3"
            style={{ borderBottom: '1px solid var(--border-subtle)' }}
          >
            <button
              onClick={() => setStep('paste')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                step === 'paste' ? 'accent-badge' : 'text-t-muted hover:text-t-primary'
              }`}
            >
              1. Вставка стопки текста
            </button>
            <span className="text-t-muted">→</span>
            <button
              onClick={() => drafts.length > 0 && setStep('review')}
              disabled={drafts.length === 0}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all disabled:opacity-40 ${
                step === 'review' ? 'accent-badge' : 'text-t-muted hover:text-t-primary'
              }`}
            >
              2. Настройка и карточки ({drafts.length})
            </button>
          </div>

          {/* Content Body */}
          <div className="p-6 overflow-y-auto flex-1 space-y-5">
            {step === 'paste' ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-violet-400" />
                    Вставьте слова (по одному в строке или через запятую)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setRawText(SAMPLE_WITHOUT_TRANSLATIONS)}
                      className="text-xs px-3 py-1.5 rounded-lg bg-violet-500/15 hover:bg-violet-500/25 text-violet-300 border border-violet-500/30 transition-colors"
                    >
                      ✨ Пример БЕЗ переводов
                    </button>
                    <button
                      type="button"
                      onClick={() => setRawText(SAMPLE_WITH_TRANSLATIONS)}
                      className="text-xs px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 transition-colors"
                    >
                      📋 Пример С переводами
                    </button>
                  </div>
                </div>

                <textarea
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  rows={10}
                  placeholder={`Можно просто столбиком без перевода:\nresilient\nserendipity\nbreakthrough\nvivid\n\nИли с переводом через тире / двоеточие / табуляцию:\nubiquitous — повсеместный\ncut corners : халтурить`}
                  className="w-full rounded-2xl surface-input p-4 text-sm sm:text-base outline-none font-mono leading-relaxed resize-y"
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-400">
                  <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                    <span className="text-violet-300 font-semibold block mb-0.5">⚡ Авто-перевод</span>
                    Если вставить только английские (или русские) слова, приложение само подберёт перевод!
                  </div>
                  <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                    <span className="text-cyan-300 font-semibold block mb-0.5">🔊 Транскрипция + Озвучка</span>
                    Автоматически находит фонетику `/.../` и примеры предложений из словаря.
                  </div>
                  <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                    <span className="text-emerald-300 font-semibold block mb-0.5">🧹 Умная очистка</span>
                    Понимает нумерацию (`1.`, `•`), тире, двоеточие, `Tab` из Excel/Notion.
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Deck Meta Settings */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-2xl bg-white/[0.03] border border-white/[0.07]">
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1">
                        Название модуля
                      </label>
                      <input
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Например: Слова из сериала Severance"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#070a17] border border-white/10 focus:border-violet-500 text-sm text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1">
                        Описание (необязательно)
                      </label>
                      <input
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Краткая заметка о наборе..."
                        className="w-full px-3.5 py-2 rounded-xl bg-[#070a17] border border-white/10 focus:border-violet-500 text-sm text-slate-200 outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex-1">
                        <label className="block text-xs font-semibold text-slate-400 mb-1">
                          Уровень CEFR
                        </label>
                        <select
                          value={level}
                          onChange={(e) => setLevel(e.target.value as CEFRLevel)}
                          className="w-full px-3 py-2.5 rounded-xl bg-[#070a17] border border-white/10 text-sm text-white outline-none"
                        >
                          <option value="CUSTOM">Свой модуль</option>
                          <option value="A1">A1 • Beginner</option>
                          <option value="A2">A2 • Elementary</option>
                          <option value="B1">B1 • Intermediate</option>
                          <option value="B2">B2 • Upper-Intermediate</option>
                          <option value="C1">C1 • Advanced</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-400 mb-1">
                          Цвет обложки
                        </label>
                        <div className="flex items-center gap-1.5 py-1.5">
                          {GRADIENTS.map((g) => (
                            <button
                              key={g}
                              type="button"
                              onClick={() => setSelectedGradient(g)}
                              className={`w-6 h-6 rounded-full bg-gradient-to-br ${g} transition-transform ${
                                selectedGradient === g
                                  ? 'scale-125 ring-2 ring-white'
                                  : 'opacity-65 hover:opacity-100'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1">
                        Иконка набора
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {ICONS.map((ic) => (
                          <button
                            key={ic}
                            type="button"
                            onClick={() => setSelectedIcon(ic)}
                            className={`w-8 h-8 rounded-lg text-base flex items-center justify-center transition-all ${
                              selectedIcon === ic
                                ? 'bg-violet-500/30 border border-violet-400 scale-110'
                                : 'bg-white/5 hover:bg-white/10 border border-transparent'
                            }`}
                          >
                            {ic}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Auto-translation banner */}
                {isTranslating && (
                  <div className="p-3.5 rounded-2xl bg-violet-500/15 border border-violet-400/30 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-sm text-violet-200">
                      <Loader2 className="w-4 h-4 animate-spin text-violet-400" />
                      <span>
                        Подбираем переводы, транскрипцию и примеры... ({translatedCount})
                      </span>
                    </div>
                  </div>
                )}

                {/* Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-300">
                    Карточки ({drafts.length})
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => runOnlineEnrichment(drafts)}
                      disabled={isTranslating}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/30 text-xs font-semibold text-violet-200 transition-colors disabled:opacity-50"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Доперевести пустые
                    </button>
                    <button
                      type="button"
                      onClick={handleSwapAll}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-300 transition-colors"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                      Поменять EN ↔ RU
                    </button>
                    <button
                      type="button"
                      onClick={handleAddEmptyCard}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-xs font-semibold text-cyan-200 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Добавить слово
                    </button>
                  </div>
                </div>

                {/* Editable Cards List */}
                <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                  {drafts.map((card, index) => (
                    <div
                      key={card.id}
                      className="p-3 rounded-2xl bg-[#080c1b] border border-white/[0.08] hover:border-violet-500/35 transition-colors flex flex-col sm:flex-row items-start sm:items-center gap-2.5"
                    >
                      <span className="text-xs font-bold text-slate-500 w-6 text-center shrink-0">
                        {index + 1}
                      </span>
                      <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className="relative">
                          <input
                            value={card.term}
                            onChange={(e) => handleUpdateDraft(card.id, 'term', e.target.value)}
                            placeholder="Слово (EN)"
                            className="w-full px-3 py-2 pr-9 rounded-xl bg-white/[0.04] border border-white/10 focus:border-violet-500 text-sm text-white font-medium outline-none"
                          />
                          {card.term && (
                            <button
                              type="button"
                              onClick={() => speakText(card.term, 'en-US')}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-cyan-300"
                              title="Прослушать"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {card.phonetic && (
                            <span className="text-[11px] text-slate-500 mt-0.5 block pl-1">
                              {card.phonetic} {card.partOfSpeech ? `• ${card.partOfSpeech}` : ''}
                            </span>
                          )}
                        </div>
                        <div>
                          <input
                            value={card.translation}
                            onChange={(e) =>
                              handleUpdateDraft(card.id, 'translation', e.target.value)
                            }
                            placeholder={
                              isTranslating ? 'Переводим...' : 'Перевод (RU)'
                            }
                            className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 focus:border-cyan-500 text-sm text-cyan-100 outline-none"
                          />
                          {card.example && (
                            <span className="text-[11px] text-slate-500 mt-0.5 block pl-1 truncate">
                              Пример: {card.example}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteDraft(card.id)}
                        className="p-2 rounded-xl text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0"
                        title="Удалить карточку"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div
            className="px-6 py-4 flex flex-wrap items-center justify-between gap-3"
            style={{
              borderTop: '1px solid var(--border-subtle)',
              background: 'var(--bg-elevated)',
            }}
          >
            {step === 'paste' ? (
              <>
                <span className="text-xs font-mono text-t-muted">
                  Строк распознано:{' '}
                  <strong className="text-t-primary">
                    {rawText.trim() ? parseSmartWordStack(rawText).length : 0}
                  </strong>
                </span>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-xl surface-chip text-sm font-semibold"
                  >
                    Отмена
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    type="button"
                    disabled={!rawText.trim()}
                    onClick={handleParseStack}
                    className="btn-primary flex items-center gap-2 px-5 py-2.5 rounded-xl disabled:opacity-40 text-sm font-bold"
                  >
                    <Wand2 className="w-4 h-4" />
                    Сделать флешкарточки
                  </motion.button>
                </div>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setStep('paste')}
                  className="px-4 py-2.5 rounded-xl surface-chip text-xs sm:text-sm font-semibold"
                >
                  ← Вставить ещё текст
                </button>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={drafts.length === 0}
                    onClick={() => handleCreate(false)}
                    className="px-4 py-2.5 rounded-xl surface-chip text-xs sm:text-sm font-bold text-t-primary"
                  >
                    Сохранить модуль
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    type="button"
                    disabled={drafts.length === 0}
                    onClick={() => handleCreate(true)}
                    className="btn-primary flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold"
                  >
                    <Check className="w-4 h-4 stroke-[2.5]" />
                    Сохранить и учить!
                  </motion.button>
                </div>
              </>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
