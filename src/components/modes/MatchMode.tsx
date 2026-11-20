import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { ArrowLeft, Timer, Trophy, RotateCcw, Flame } from 'lucide-react';
import { Deck } from '../../types';
import { playSound, speakText } from '../../utils/sound';

interface MatchModeProps {
  deck: Deck;
  bestTime?: number;
  soundEnabled: boolean;
  onExit: () => void;
  onFinishMatch: (seconds: number, xpGain: number) => void;
}

interface Tile {
  uid: string;
  cardId: string;
  text: string;
  kind: 'term' | 'translation';
}

export const MatchMode: React.FC<MatchModeProps> = ({
  deck,
  bestTime,
  soundEnabled,
  onExit,
  onFinishMatch,
}) => {
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [selectedTile, setSelectedTile] = useState<Tile | null>(null);
  const [wrongPair, setWrongPair] = useState<string[]>([]);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [combo, setCombo] = useState(0);
  const [isNewRecord, setIsNewRecord] = useState(false);

  const startNewRound = () => {
    const picked = [...deck.cards]
      .sort(() => Math.random() - 0.5)
      .slice(0, Math.min(6, deck.cards.length));

    const generated: Tile[] = [];
    picked.forEach((c) => {
      generated.push({ uid: `en-${c.id}`, cardId: c.id, text: c.term, kind: 'term' });
      generated.push({
        uid: `ru-${c.id}`,
        cardId: c.id,
        text: c.translation,
        kind: 'translation',
      });
    });

    setTiles(generated.sort(() => Math.random() - 0.5));
    setMatchedIds([]);
    setSelectedTile(null);
    setWrongPair([]);
    setElapsedMs(0);
    setCombo(0);
    setIsNewRecord(false);
    setIsRunning(true);
  };

  useEffect(() => {
    startNewRound();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deck.id]);

  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      setElapsedMs((t) => t + 100);
    }, 100);
    return () => clearInterval(interval);
  }, [isRunning]);

  const totalPairs = tiles.length / 2;
  const isFinished = totalPairs > 0 && matchedIds.length === totalPairs;

  const handleTileClick = (tile: Tile) => {
    if (!isRunning || matchedIds.includes(tile.cardId) || wrongPair.length > 0) return;

    if (tile.kind === 'term') {
      speakText(tile.text, 'en-US');
    }

    if (!selectedTile) {
      playSound('click', soundEnabled);
      setSelectedTile(tile);
      return;
    }

    if (selectedTile.uid === tile.uid) {
      setSelectedTile(null);
      return;
    }

    // Check match!
    if (selectedTile.cardId === tile.cardId && selectedTile.kind !== tile.kind) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      playSound(nextCombo >= 3 ? 'combo' : 'correct', soundEnabled);

      const updatedMatched = [...matchedIds, tile.cardId];
      setMatchedIds(updatedMatched);
      setSelectedTile(null);

      if (updatedMatched.length === totalPairs) {
        setIsRunning(false);
        const finalSec = Number((elapsedMs / 1000).toFixed(1));
        if (!bestTime || finalSec < bestTime) {
          setIsNewRecord(true);
        }
        playSound('victory', soundEnabled);
        confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
        onFinishMatch(finalSec, 35 + nextCombo * 5);
      }
    } else {
      // Mismatch penalty (+1.0s)
      playSound('wrong', soundEnabled);
      setCombo(0);
      setElapsedMs((t) => t + 1000);
      setWrongPair([selectedTile.uid, tile.uid]);
      setTimeout(() => {
        setWrongPair([]);
        setSelectedTile(null);
      }, 420);
    }
  };

  const formattedSeconds = (elapsedMs / 1000).toFixed(1);

  if (isFinished) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-xl mx-auto glass-panel rounded-3xl p-8 text-center space-y-6 border border-white/15"
      >
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-cyan-400 to-violet-600 mx-auto flex items-center justify-center text-4xl shadow-xl shadow-cyan-500/25">
          ⚡
        </div>
        <div>
          {isNewRecord && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-bold mb-2">
              <Trophy className="w-3.5 h-3.5" /> НОВЫЙ РЕКОРД МОДУЛЯ!
            </span>
          )}
          <h2 className="font-display text-4xl font-extrabold text-white">
            {formattedSeconds} сек!
          </h2>
          <p className="text-slate-400 mt-1">
            Все пары найдены молниеносно. {bestTime ? `Лучшее время: ${Math.min(bestTime, Number(formattedSeconds))} с` : ''}
          </p>
        </div>

        <div className="flex justify-center gap-3">
          <button
            onClick={startNewRound}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-violet-600 text-white font-bold text-sm shadow-lg shadow-cyan-500/25"
          >
            <RotateCcw className="w-4 h-4" />
            Побью рекорд!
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
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onExit}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Назад</span>
        </button>

        <div className="flex items-center gap-3">
          {combo >= 2 && (
            <motion.div
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-orange-500/20 border border-orange-400/40 text-orange-300 text-xs font-extrabold"
            >
              <Flame className="w-4 h-4 fill-orange-400 text-orange-400" />
              КОМБО x{combo}
            </motion.div>
          )}

          <div className="flex items-center gap-2 px-4 py-2 rounded-2xl glass-panel border border-cyan-400/30 font-mono text-lg font-bold text-cyan-300">
            <Timer className="w-4 h-4 text-cyan-400" />
            <span>{formattedSeconds}s</span>
          </div>

          {bestTime && (
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs font-semibold">
              <Trophy className="w-3.5 h-3.5" />
              Рекорд: {bestTime}s
            </div>
          )}
        </div>
      </div>

      {/* Match Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
        <AnimatePresence>
          {tiles.map((tile) => {
            const isMatched = matchedIds.includes(tile.cardId);
            const isSelected = selectedTile?.uid === tile.uid;
            const isWrong = wrongPair.includes(tile.uid);

            return (
              <motion.button
                key={tile.uid}
                layout
                animate={
                  isMatched
                    ? { scale: 0.8, opacity: 0 }
                    : isWrong
                    ? { x: [-6, 6, -5, 5, 0] }
                    : { scale: 1, opacity: 1 }
                }
                transition={{ duration: 0.24 }}
                disabled={isMatched}
                onClick={() => handleTileClick(tile)}
                className={`min-h-[108px] sm:min-h-[124px] p-4 rounded-2xl border text-center flex items-center justify-center font-semibold text-sm sm:text-base transition-all ${
                  isMatched
                    ? 'pointer-events-none opacity-0'
                    : isWrong
                    ? 'bg-rose-500/25 border-rose-400 text-rose-100 shadow-lg shadow-rose-500/20'
                    : isSelected
                    ? 'bg-violet-600/35 border-violet-400 text-white scale-[1.03] shadow-xl shadow-violet-500/25'
                    : tile.kind === 'term'
                    ? 'glass-panel hover:border-violet-400/50 text-white'
                    : 'glass-panel hover:border-cyan-400/50 text-cyan-100'
                }`}
              >
                <span className="line-clamp-3 break-words">{tile.text}</span>
              </motion.button>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
};
