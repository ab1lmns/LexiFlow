import React from 'react';
import { ArrowUpRight, Layers } from 'lucide-react';
import { Deck, WordProgress } from '../types';
import { CEFR_LEVEL_META } from '../data/cefrDecks';
import { AnimatedProgressBar, SpotlightCard } from './MotionPrimitives';

interface DeckCardProps {
  deck: Deck;
  progressMap: Record<string, WordProgress>;
  onClick: () => void;
}

export const DeckCard: React.FC<DeckCardProps> = ({ deck, progressMap, onClick }) => {
  const meta = CEFR_LEVEL_META[deck.level] || CEFR_LEVEL_META.CUSTOM;
  const total = deck.cards.length;
  const mastered = deck.cards.filter((c) => (progressMap[c.id]?.mastery ?? 0) >= 80).length;
  const avgMastery =
    total > 0
      ? Math.round(
          deck.cards.reduce((acc, c) => acc + (progressMap[c.id]?.mastery ?? 0), 0) / total
        )
      : 0;

  return (
    <SpotlightCard
      onClick={onClick}
      className="group cursor-pointer rounded-3xl p-5 sm:p-6 h-full"
    >
      <div className="flex flex-col justify-between gap-5 h-full">
        {/* Top Row */}
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 shadow-md"
              style={{
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-strong)',
              }}
            >
              {deck.icon}
            </div>
            <span
              className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider border ${meta.badgeClass}`}
            >
              {deck.level === 'CUSTOM' ? 'CUSTOM' : deck.level}
            </span>
          </div>

          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-t-muted font-semibold">
              {deck.category}
            </div>
            <h3 className="font-display font-bold text-base sm:text-lg text-t-primary group-hover:text-t-accent transition-colors mt-1 line-clamp-1 leading-snug">
              {deck.title}
            </h3>
            <p className="text-xs sm:text-sm text-t-secondary line-clamp-2 mt-1.5 leading-relaxed">
              {deck.description}
            </p>
          </div>
        </div>

        {/* Bottom Progress & Action */}
        <div className="space-y-3 pt-2" style={{ borderTop: '1px solid var(--border-subtle)' }}>
          <div className="flex items-center justify-between text-xs text-t-muted">
            <span className="flex items-center gap-1.5 font-mono font-semibold text-t-secondary">
              <Layers className="w-3.5 h-3.5" style={{ color: 'var(--accent-1)' }} />
              {total} слов
            </span>
            <span className="font-mono">
              <strong className="text-t-primary">{avgMastery}%</strong> ({mastered}/{total})
            </span>
          </div>

          <AnimatedProgressBar percent={avgMastery} className="h-1.5" />

          <div className="flex items-center justify-between text-xs font-bold pt-0.5">
            <span
              className="transition-colors"
              style={{ color: 'var(--accent-1)' }}
            >
              7 режимов практики
            </span>
            <span
              className="w-7 h-7 rounded-full flex items-center justify-center transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              style={{
                background: 'var(--accent-soft)',
                color: 'var(--accent-1)',
              }}
            >
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
        </div>
      </div>
    </SpotlightCard>
  );
};
