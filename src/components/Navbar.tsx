import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  BookOpen,
  Layers,
  Flame,
  Volume2,
  VolumeX,
  Plus,
  Star,
  Palette,
  Check,
  Compass,
  Cloud,
  CloudOff,
  Loader2,
} from 'lucide-react';
import { ThemeId, UserStats } from '../types';
import { AnimatedCounter, EASE_EXPO, THEME_OPTIONS } from './MotionPrimitives';

export type NavTab = 'home' | 'cefr' | 'my-decks' | 'starred';

interface NavbarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenImport: () => void;
  stats: UserStats;
  starredCount: number;
  onToggleSound: () => void;
  activeTheme: ThemeId;
  onSelectTheme: (theme: ThemeId) => void;
  cloudUserEmail?: string | null;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  onOpenAuth: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  onOpenImport,
  stats,
  starredCount,
  onToggleSound,
  activeTheme,
  onSelectTheme,
  cloudUserEmail,
  syncStatus,
  onOpenAuth,
}) => {
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setThemeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const navItems: { id: NavTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'home', label: 'Обзор', icon: <Compass className="w-4 h-4" /> },
    { id: 'cefr', label: 'A1–C1', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'my-decks', label: 'Модули', icon: <Layers className="w-4 h-4" /> },
    {
      id: 'starred',
      label: 'Сложные',
      icon: <Star className="w-4 h-4" />,
      badge: starredCount > 0 ? starredCount : undefined,
    },
  ];

  const userLevel = Math.floor(stats.xp / 250) + 1;

  return (
    <header className="sticky top-0 z-40 pt-2.5 sm:pt-3 px-3 sm:px-6 space-y-2">
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.45, ease: EASE_EXPO }}
        className="max-w-7xl mx-auto h-14 sm:h-16 px-3 sm:px-5 rounded-2xl surface-card flex items-center justify-between gap-2 sm:gap-4"
      >
        {/* Brand Logo */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => onSelectTab('home')}
          className="flex items-center gap-2.5 group focus:outline-none shrink-0"
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl accent-gradient-bg flex items-center justify-center shadow-lg transition-transform duration-300 group-hover:rotate-6">
            <Sparkles
              className="w-4 h-4 sm:w-5 sm:h-5 transition-transform duration-300 group-hover:scale-110"
              style={{ color: 'var(--on-accent)' }}
            />
          </div>
          <div className="text-left">
            <div className="font-display font-extrabold text-sm sm:text-base tracking-tight text-t-primary leading-none">
              LEXI<span className="accent-gradient-text">FLOW</span>
            </div>
            <div className="text-[9px] sm:text-[10px] font-mono uppercase tracking-[0.22em] text-t-muted mt-0.5 sm:mt-1 hidden xs:block sm:block">
              Vocab Atelier
            </div>
          </div>
        </motion.button>

        {/* Desktop Center Navigation Pills */}
        <nav
          className="hidden md:flex items-center gap-1 rounded-xl p-1"
          style={{
            background: 'var(--bg-chip)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`relative px-3.5 lg:px-4 py-1.5 rounded-lg text-xs lg:text-sm font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                  active ? '' : 'text-t-secondary hover:text-t-primary'
                }`}
                style={active ? { color: 'var(--on-accent)' } : undefined}
              >
                {active && (
                  <motion.div
                    layoutId="nav-active-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg accent-gradient-bg shadow-md"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  {item.icon}
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span
                      className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold leading-none"
                      style={{
                        background: active
                          ? 'rgba(0,0,0,0.2)'
                          : 'var(--accent-soft)',
                        color: active ? 'var(--on-accent)' : 'var(--accent-1)',
                      }}
                    >
                      {item.badge}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Streak */}
          <motion.div
            whileHover={{ scale: 1.05 }}
            title="Дней подряд"
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-mono font-bold"
            style={{
              background: 'var(--accent-soft)',
              border: '1px solid var(--border-accent)',
              color: 'var(--accent-1)',
            }}
          >
            <motion.span
              animate={{ scale: [1, 1.18, 1] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            >
              <Flame className="w-3.5 h-3.5 fill-current" />
            </motion.span>
            <AnimatedCounter value={stats.streak} />
          </motion.div>

          {/* XP / Level */}
          <div
            title={`Уровень ${userLevel} • Всего ${stats.xp} XP`}
            className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-xl surface-chip text-xs font-mono font-semibold"
          >
            <span className="font-bold" style={{ color: 'var(--accent-1)' }}>
              LV.{userLevel}
            </span>
            <span className="opacity-30">|</span>
            <span className="text-t-primary">
              <AnimatedCounter value={stats.xp} /> XP
            </span>
          </div>

          {/* Theme Palette Switcher */}
          <div className="relative" ref={menuRef}>
            <motion.button
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => setThemeMenuOpen((o) => !o)}
              title="Сменить цветовую тему"
              className="p-2 rounded-xl surface-chip flex items-center gap-1.5"
            >
              <Palette className="w-4 h-4" style={{ color: 'var(--accent-1)' }} />
            </motion.button>

            <AnimatePresence>
              {themeMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.95 }}
                  transition={{ duration: 0.2, ease: EASE_EXPO }}
                  className="absolute right-0 mt-2.5 w-64 p-2 rounded-2xl surface-card shadow-2xl z-50 space-y-1"
                  style={{
                    background: 'var(--bg-surface-solid)',
                    border: '1px solid var(--border-strong)',
                  }}
                >
                  <div className="px-2.5 py-1.5 text-[10px] font-mono uppercase tracking-widest text-t-muted">
                    Цветовая палитра
                  </div>
                  {THEME_OPTIONS.map((t) => {
                    const isSelected = activeTheme === t.id;
                    return (
                      <button
                        key={t.id}
                        onClick={() => {
                          onSelectTheme(t.id);
                          setThemeMenuOpen(false);
                        }}
                        className="w-full px-2.5 py-2.5 rounded-xl flex items-center justify-between gap-2.5 text-left transition-all"
                        style={{
                          background: isSelected ? 'var(--accent-soft)' : 'transparent',
                          border: isSelected
                            ? '1px solid var(--border-accent)'
                            : '1px solid transparent',
                        }}
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="flex -space-x-1.5 shrink-0">
                            {t.swatches.map((color, idx) => (
                              <span
                                key={idx}
                                className="w-4 h-4 rounded-full border border-white/25 shadow-sm"
                                style={{ backgroundColor: color }}
                              />
                            ))}
                          </div>
                          <div>
                            <div className="text-xs font-bold text-t-primary leading-tight">
                              {t.name}
                            </div>
                            <div className="text-[11px] text-t-muted leading-tight mt-0.5">
                              {t.subtitle}
                            </div>
                          </div>
                        </div>
                        {isSelected && (
                          <Check
                            className="w-4 h-4 shrink-0"
                            style={{ color: 'var(--accent-1)' }}
                          />
                        )}
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Sound Toggle */}
          <motion.button
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            onClick={onToggleSound}
            title={stats.soundEnabled ? 'Звуки включены' : 'Звуки выключены'}
            className="p-2 rounded-xl surface-chip"
          >
            {stats.soundEnabled ? (
              <Volume2 className="w-4 h-4" style={{ color: 'var(--accent-1)' }} />
            ) : (
              <VolumeX className="w-4 h-4 text-t-muted" />
            )}
          </motion.button>

          {/* Cloud / Supabase Auth Button */}
          <motion.button
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.95 }}
            onClick={onOpenAuth}
            title={
              cloudUserEmail
                ? `Облако: ${cloudUserEmail}`
                : 'Войти для синхронизации в облаке'
            }
            className={`px-2.5 py-2 rounded-xl flex items-center gap-1.5 text-xs font-bold transition-colors ${
              cloudUserEmail ? 'accent-badge' : 'surface-chip'
            }`}
          >
            {syncStatus === 'syncing' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : syncStatus === 'error' ? (
              <CloudOff className="w-4 h-4 text-rose-400" />
            ) : (
              <Cloud className="w-4 h-4" />
            )}
            <span className="hidden md:inline max-w-[96px] truncate">
              {cloudUserEmail ? cloudUserEmail.split('@')[0] : 'Облако'}
            </span>
          </motion.button>

          {/* Bulk Import CTA */}
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            onClick={onOpenImport}
            className="btn-primary flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold"
          >
            <Plus className="w-4 h-4 stroke-[2.6]" />
            <span className="hidden sm:inline">Новый сет</span>
          </motion.button>
        </div>
      </motion.div>

      {/* Mobile Dedicated 4-Tab Navigation Bar */}
      <nav
        className="md:hidden max-w-7xl mx-auto grid grid-cols-4 gap-1 p-1 rounded-2xl surface-card"
      >
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`relative py-2 px-1 rounded-xl text-[11px] font-bold transition-colors flex flex-col sm:flex-row items-center justify-center gap-1 ${
                active ? '' : 'text-t-secondary'
              }`}
              style={active ? { color: 'var(--on-accent)' } : undefined}
            >
              {active && (
                <motion.div
                  layoutId="nav-active-pill-mobile"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl accent-gradient-bg shadow-sm"
                />
              )}
              <span className="relative z-10 flex items-center gap-1">
                {item.icon}
                <span className="truncate">{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className="px-1 py-0.2 rounded-full text-[9px] font-mono font-bold leading-none"
                    style={{
                      background: active ? 'rgba(0,0,0,0.2)' : 'var(--accent-soft)',
                      color: active ? 'var(--on-accent)' : 'var(--accent-1)',
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </nav>
    </header>
  );
};
