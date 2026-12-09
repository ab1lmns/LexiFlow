export type CEFRLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'CUSTOM';

export interface WordCard {
  id: string;
  term: string;
  translation: string;
  phonetic?: string;
  partOfSpeech?: string;
  example?: string;
  exampleTranslation?: string;
}

export interface Deck {
  id: string;
  title: string;
  description: string;
  level: CEFRLevel;
  category: string;
  icon: string;
  gradient: string;
  isBuiltIn?: boolean;
  createdAt: number;
  cards: WordCard[];
}

export interface WordProgress {
  mastery: number; // 0 to 100
  correctCount: number;
  wrongCount: number;
  lastReviewed?: number;
  starred?: boolean;
}

export type StudyMode =
  | 'flashcards'
  | 'learn'
  | 'match'
  | 'write'
  | 'sprint'
  | 'builder'
  | 'test'
  | 'context';

export type ThemeId =
  | 'amber-noir'
  | 'editorial-paper'
  | 'matcha-night'
  | 'crimson-carbon';

export interface UserStats {
  xp: number;
  streak: number;
  lastStudyDate: string; // YYYY-MM-DD
  totalReviewed: number;
  bestMatchTimes: Record<string, number>; // deckId -> seconds
  bestSprintScores: Record<string, number>; // deckId -> score
  soundEnabled: boolean;
  theme?: ThemeId;
}
