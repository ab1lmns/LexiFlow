import { supabase } from '../lib/supabase';
import { Deck, ThemeId, UserStats, WordProgress } from '../types';

export interface CloudUserData {
  customDecks: Deck[];
  progressMap: Record<string, WordProgress>;
  stats: UserStats | null;
}

export async function fetchCloudUserData(userId: string): Promise<CloudUserData> {
  if (!supabase) {
    return { customDecks: [], progressMap: {}, stats: null };
  }

  const [decksRes, progressRes, statsRes] = await Promise.all([
    supabase
      .from('custom_decks')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    supabase.from('word_progress').select('*').eq('user_id', userId),
    supabase.from('user_stats').select('*').eq('user_id', userId).maybeSingle(),
  ]);

  if (decksRes.error) throw decksRes.error;
  if (progressRes.error) throw progressRes.error;
  if (statsRes.error) throw statsRes.error;

  const customDecks: Deck[] = (decksRes.data || []).map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    level: row.level,
    category: row.category,
    icon: row.icon,
    gradient: row.gradient,
    isBuiltIn: false,
    createdAt: Number(row.created_at),
    cards: Array.isArray(row.cards) ? row.cards : [],
  }));

  const progressMap: Record<string, WordProgress> = {};
  for (const row of progressRes.data || []) {
    progressMap[row.card_id] = {
      mastery: row.mastery ?? 0,
      correctCount: row.correct_count ?? 0,
      wrongCount: row.wrong_count ?? 0,
      lastReviewed: row.last_reviewed ? Number(row.last_reviewed) : undefined,
      starred: Boolean(row.starred),
    };
  }

  const stats: UserStats | null = statsRes.data
    ? {
        xp: statsRes.data.xp ?? 0,
        streak: statsRes.data.streak ?? 1,
        lastStudyDate: statsRes.data.last_study_date,
        totalReviewed: statsRes.data.total_reviewed ?? 0,
        bestMatchTimes: statsRes.data.best_match_times ?? {},
        bestSprintScores: statsRes.data.best_sprint_scores ?? {},
        soundEnabled: statsRes.data.sound_enabled ?? true,
        theme: (statsRes.data.theme as ThemeId) || 'amber-noir',
      }
    : null;

  return { customDecks, progressMap, stats };
}

export async function upsertCloudDeck(userId: string, deck: Deck): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('custom_decks').upsert(
    {
      user_id: userId,
      id: deck.id,
      title: deck.title,
      description: deck.description,
      level: deck.level,
      category: deck.category,
      icon: deck.icon,
      gradient: deck.gradient,
      cards: deck.cards,
      created_at: deck.createdAt,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,id' }
  );
  if (error) throw error;
}

export async function upsertCloudDecksBatch(userId: string, decks: Deck[]): Promise<void> {
  if (!supabase || decks.length === 0) return;
  const rows = decks.map((deck) => ({
    user_id: userId,
    id: deck.id,
    title: deck.title,
    description: deck.description,
    level: deck.level,
    category: deck.category,
    icon: deck.icon,
    gradient: deck.gradient,
    cards: deck.cards,
    created_at: deck.createdAt,
    updated_at: new Date().toISOString(),
  }));
  const { error } = await supabase
    .from('custom_decks')
    .upsert(rows, { onConflict: 'user_id,id' });
  if (error) throw error;
}

export async function deleteCloudDeck(userId: string, deckId: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('custom_decks')
    .delete()
    .eq('user_id', userId)
    .eq('id', deckId);
  if (error) throw error;
}

export async function upsertCloudWordProgress(
  userId: string,
  cardId: string,
  progress: WordProgress
): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('word_progress').upsert(
    {
      user_id: userId,
      card_id: cardId,
      mastery: progress.mastery,
      correct_count: progress.correctCount,
      wrong_count: progress.wrongCount,
      last_reviewed: progress.lastReviewed ?? null,
      starred: Boolean(progress.starred),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,card_id' }
  );
  if (error) throw error;
}

export async function upsertCloudProgressBatch(
  userId: string,
  progressMap: Record<string, WordProgress>
): Promise<void> {
  if (!supabase) return;
  const entries = Object.entries(progressMap);
  if (entries.length === 0) return;

  const rows = entries.map(([cardId, p]) => ({
    user_id: userId,
    card_id: cardId,
    mastery: p.mastery,
    correct_count: p.correctCount,
    wrong_count: p.wrongCount,
    last_reviewed: p.lastReviewed ?? null,
    starred: Boolean(p.starred),
    updated_at: new Date().toISOString(),
  }));

  const { error } = await supabase
    .from('word_progress')
    .upsert(rows, { onConflict: 'user_id,card_id' });
  if (error) throw error;
}

export async function upsertCloudUserStats(
  userId: string,
  stats: UserStats
): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('user_stats').upsert(
    {
      user_id: userId,
      xp: stats.xp,
      streak: stats.streak,
      last_study_date: stats.lastStudyDate,
      total_reviewed: stats.totalReviewed,
      best_match_times: stats.bestMatchTimes,
      best_sprint_scores: stats.bestSprintScores,
      sound_enabled: stats.soundEnabled,
      theme: stats.theme || 'amber-noir',
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );
  if (error) throw error;
}
