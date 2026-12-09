import { WordCard } from '../types';

const GROQ_KEY = (import.meta.env.VITE_GROQ_API_KEY as string | undefined)?.trim();
const GROQ_MODEL =
  (import.meta.env.VITE_GROQ_MODEL as string | undefined)?.trim() || 'llama-3.3-70b-versatile';
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

export const isGroqConfigured = Boolean(GROQ_KEY);

const HISTORY_KEY = 'lexiflow_ctx_history_v1';
const HISTORY_LIMIT = 6;

export interface ContextSentence {
  cardId: string;
  sentence: string; // full English sentence containing the target word
  translation: string; // Russian translation
  source: 'ai' | 'offline';
}

export interface SentenceFeedback {
  ok: boolean;
  feedback: string;
  corrected?: string;
}

/* ---------- history (anti-repeat) ---------- */
function loadHistory(): Record<string, string[]> {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveHistory(items: ContextSentence[]) {
  const h = loadHistory();
  for (const it of items) {
    const list = h[it.cardId] || [];
    h[it.cardId] = [...list, it.sentence].slice(-HISTORY_LIMIT);
  }
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(h));
  } catch {
    /* ignore quota errors */
  }
}

/* ---------- helpers ---------- */
export function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function containsTerm(sentence: string, term: string) {
  return new RegExp(escapeRegExp(term), 'i').test(sentence);
}

/** Offline fallback: reuse the card's built-in example sentence. */
export function offlineSentence(card: WordCard): ContextSentence {
  if (card.example && containsTerm(card.example, card.term)) {
    return {
      cardId: card.id,
      sentence: card.example,
      translation: card.exampleTranslation || card.translation,
      source: 'offline',
    };
  }
  return {
    cardId: card.id,
    sentence: `The word "${card.term}" means «${card.translation}».`,
    translation: `Слово "${card.term}" означает «${card.translation}».`,
    source: 'offline',
  };
}

async function callGroq(messages: { role: string; content: string }[], temperature = 0.9) {
  const res = await fetch(GROQ_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${GROQ_KEY}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages,
      temperature,
      response_format: { type: 'json_object' },
    }),
  });
  if (!res.ok) {
    throw new Error(`Groq ${res.status}: ${(await res.text()).slice(0, 160)}`);
  }
  const data = await res.json();
  return JSON.parse(data.choices?.[0]?.message?.content || '{}');
}

/* ---------- public API ---------- */
export async function generateContextSentences(
  cards: WordCard[],
  level: string
): Promise<ContextSentence[]> {
  if (!isGroqConfigured) return cards.map(offlineSentence);

  const history = loadHistory();
  const avoid = cards.flatMap((c) => history[c.id] || []);
  const cefr = level === 'CUSTOM' ? 'B1' : level;

  try {
    const json = await callGroq([
      {
        role: 'system',
        content:
          'You are an expert English teacher writing natural, varied example sentences for Russian-speaking learners. Reply with JSON only.',
      },
      {
        role: 'user',
        content: `CEFR level: ${cefr}.
For EACH word below write ONE new English sentence (8-16 words) that uses the word EXACTLY as written (do not inflect it), once, in a clear natural context.
Rules:
- Vary topics, tenses, and structure (statements, questions, negatives, dialogues). Do not repeat patterns.
- The sentence must make the meaning of the word guessable from context.
- Do NOT reuse or paraphrase any sentence from the AVOID list.
- Also give a natural Russian translation of the sentence.

Words:
${cards
  .map((c) => `- id=${c.id} | ${c.term} (${c.translation}${c.partOfSpeech ? ', ' + c.partOfSpeech : ''})`)
  .join('\n')}

AVOID:
${avoid.length ? avoid.map((s) => `- ${s}`).join('\n') : '(none)'}

Return JSON: {"items":[{"id":"...","sentence":"...","translation":"..."}]}`,
      },
    ]);

    const byId = new Map<string, { sentence: string; translation: string }>();
    for (const it of json.items || []) {
      if (it?.id && it?.sentence) byId.set(String(it.id), it);
    }

    const result: ContextSentence[] = cards.map((card) => {
      const it = byId.get(card.id);
      if (it && containsTerm(it.sentence, card.term)) {
        return {
          cardId: card.id,
          sentence: it.sentence.trim(),
          translation: (it.translation || '').trim(),
          source: 'ai' as const,
        };
      }
      return offlineSentence(card);
    });

    saveHistory(result.filter((r) => r.source === 'ai'));
    return result;
  } catch (err) {
    console.error('Groq generation failed, using offline sentences:', err);
    return cards.map(offlineSentence);
  }
}

export async function checkUserSentence(
  card: WordCard,
  userSentence: string
): Promise<SentenceFeedback> {
  // Cheap local check first.
  if (!containsTerm(userSentence, card.term)) {
    return {
      ok: false,
      feedback: `В предложении нет слова «${card.term}». Попробуйте ещё раз.`,
    };
  }
  if (!isGroqConfigured) {
    return {
      ok: userSentence.trim().split(/\s+/).length >= 4,
      feedback:
        userSentence.trim().split(/\s+/).length >= 4
          ? 'Слово использовано. Подключите Groq, чтобы получать проверку грамматики.'
          : 'Составьте предложение хотя бы из 4 слов.',
    };
  }
  try {
    const json = await callGroq(
      [
        {
          role: 'system',
          content:
            'You are a friendly English teacher. Reply with JSON only, feedback in Russian, max 2 short sentences.',
        },
        {
          role: 'user',
          content: `Target word: "${card.term}" (${card.translation}).
Student sentence: "${userSentence}"
Judge: is the word used correctly in meaning and grammar? Minor typos are OK.
Return JSON: {"ok": boolean, "feedback": "...", "corrected": "improved sentence or empty string"}`,
        },
      ],
      0.3
    );
    return {
      ok: Boolean(json.ok),
      feedback: String(json.feedback || ''),
      corrected: json.corrected ? String(json.corrected) : undefined,
    };
  } catch (err) {
    console.error(err);
    return { ok: true, feedback: 'Не удалось проверить через AI, засчитано.' };
  }
}
