import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Cloud,
  Mail,
  Lock,
  Loader2,
  CheckCircle2,
  AlertCircle,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import { User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { EASE_EXPO } from './MotionPrimitives';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  lastSyncedAt: number | null;
  onForceSync: () => void;
  onSignOut: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  user,
  syncStatus,
  lastSyncedAt,
  onForceSync,
  onSignOut,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);

    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        onClose();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        if (data.session) {
          onClose();
        } else {
          setInfoMsg(
            'Аккаунт создан! Проверьте почту и перейдите по ссылке подтверждения, затем войдите.'
          );
        }
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Ошибка авторизации. Проверьте данные.';
      setErrorMsg(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 20, filter: 'blur(6px)' }}
          animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          transition={{ duration: 0.25, ease: EASE_EXPO }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md rounded-[28px] surface-card shadow-2xl overflow-hidden"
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
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl accent-gradient-bg flex items-center justify-center shadow-md">
                <Cloud className="w-5 h-5" style={{ color: 'var(--on-accent)' }} />
              </div>
              <div>
                <h2 className="font-display font-bold text-base sm:text-lg text-t-primary">
                  Облако Supabase
                </h2>
                <p className="text-xs text-t-secondary">
                  Синхронизация слов и прогресса
                </p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 rounded-xl surface-chip">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 space-y-5">
            {!isSupabaseConfigured ? (
              <div className="space-y-3 text-sm text-t-secondary">
                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="font-bold text-t-primary">
                      Ключи Supabase ещё не добавлены
                    </div>
                    <p className="text-xs leading-relaxed">
                      Создайте файл <code className="font-mono text-t-primary">.env</code> в
                      корне проекта и добавьте переменные{' '}
                      <code className="font-mono text-t-primary">VITE_SUPABASE_URL</code> и{' '}
                      <code className="font-mono text-t-primary">VITE_SUPABASE_ANON_KEY</code>.
                    </p>
                  </div>
                </div>
                <p className="text-xs text-t-muted">
                  SQL-схема для таблиц уже готова в файле{' '}
                  <code className="font-mono text-t-primary">supabase/schema.sql</code>.
                </p>
              </div>
            ) : user ? (
              <div className="space-y-4">
                <div
                  className="p-4 rounded-2xl space-y-2"
                  style={{
                    background: 'var(--bg-chip)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="text-[11px] font-mono uppercase tracking-wider text-t-muted">
                    Вы вошли как
                  </div>
                  <div className="font-bold text-sm text-t-primary break-all">
                    {user.email}
                  </div>
                  <div className="flex items-center gap-2 text-xs pt-1">
                    {syncStatus === 'syncing' ? (
                      <span className="flex items-center gap-1.5 text-t-secondary">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Синхронизация...
                      </span>
                    ) : syncStatus === 'error' ? (
                      <span className="flex items-center gap-1.5 text-rose-400">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Ошибка синхронизации
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5 text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Данные в облаке
                        {lastSyncedAt && (
                          <span className="text-t-muted font-mono">
                            ({new Date(lastSyncedAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })})
                          </span>
                        )}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onForceSync}
                    disabled={syncStatus === 'syncing'}
                    className="flex-1 surface-chip py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-4 h-4 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
                    />
                    Обновить из облака
                  </button>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="py-2.5 px-4 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Выйти
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Mode Toggle */}
                <div
                  className="grid grid-cols-2 gap-1 p-1 rounded-xl"
                  style={{
                    background: 'var(--bg-chip)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className={`py-2 rounded-lg text-xs font-bold transition-all ${
                      mode === 'login' ? 'btn-primary' : 'text-t-secondary'
                    }`}
                  >
                    Вход
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className={`py-2 rounded-lg text-xs font-bold transition-all ${
                      mode === 'register' ? 'btn-primary' : 'text-t-secondary'
                    }`}
                  >
                    Регистрация
                  </button>
                </div>

                <div className="space-y-3">
                  <div className="relative">
                    <Mail className="w-4 h-4 text-t-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl surface-input text-sm outline-none"
                    />
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-t-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Пароль (минимум 6 символов)"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl surface-input text-sm outline-none"
                    />
                  </div>
                </div>

                {errorMsg && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400">
                    {errorMsg}
                  </div>
                )}

                {infoMsg && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-400">
                    {infoMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {mode === 'login'
                      ? 'Войти и синхронизировать'
                      : 'Создать аккаунт'}
                  </span>
                </button>

                <p className="text-[11px] text-t-muted text-center leading-relaxed">
                  При первом входе ваши локальные модули и XP автоматически объединятся с облаком.
                </p>
              </form>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
