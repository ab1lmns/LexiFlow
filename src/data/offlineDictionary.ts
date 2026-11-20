import { WordCard } from '../types';
import { BUILTIN_CEFR_DECKS } from './cefrDecks';

interface DictEntry {
  translation: string;
  phonetic?: string;
  partOfSpeech?: string;
  example?: string;
}

// Extra high-frequency & popular A1-C1 words for instant 0ms offline lookup
const EXTRA_WORDS: Record<string, [string, string?, string?]> = {
  apple: ['яблоко', '/ˈæpl/', 'noun'],
  water: ['вода', '/ˈwɔːtər/', 'noun'],
  book: ['книга', '/bʊk/', 'noun'],
  friend: ['друг', '/frend/', 'noun'],
  time: ['время', '/taɪm/', 'noun'],
  world: ['мир', '/wɜːrld/', 'noun'],
  dream: ['мечта, сон', '/driːm/', 'noun'],
  success: ['успех', '/səkˈses/', 'noun'],
  freedom: ['свобода', '/ˈfriːdəm/', 'noun'],
  journey: ['путешествие, путь', '/ˈdʒɜːrni/', 'noun'],
  challenge: ['вызов, сложная задача', '/ˈtʃælɪndʒ/', 'noun'],
  opportunity: ['возможность, шанс', '/ˌɑːpərˈtuːnəti/', 'noun'],
  breakthrough: ['прорыв, открытие', '/ˈbreɪkθruː/', 'noun'],
  relentless: ['неустанный, неослабевающий', '/rɪˈlentləs/', 'adj'],
  foster: ['способствовать, взращивать', '/ˈfɔːstər/', 'verb'],
  endeavor: ['стремление, начинание', '/ɪnˈdevər/', 'noun'],
  courage: ['смелость, мужество', '/ˈkɜːrɪdʒ/', 'noun'],
  wisdom: ['мудрость', '/ˈwɪzdəm/', 'noun'],
  purpose: ['цель, предназначение', '/ˈpɜːrpəs/', 'noun'],
  habit: ['привычка', '/ˈhæbɪt/', 'noun'],
  mindset: ['образ мышления, склад ума', '/ˈmaɪndset/', 'noun'],
  focus: ['фокус, концентрация', '/ˈfoʊkəs/', 'noun'],
  effort: ['усилие, старание', '/ˈefərt/', 'noun'],
  progress: ['прогресс, продвижение', '/ˈprɑːɡres/', 'noun'],
  discover: ['открывать, обнаруживать', '/dɪˈskʌvər/', 'verb'],
  create: ['создавать, творить', '/kriˈeɪt/', 'verb'],
  achieve: ['достигать, добиваться', '/əˈtʃiːv/', 'verb'],
  overcome: ['преодолевать', '/ˌoʊvərˈkʌm/', 'verb'],
  believe: ['верить', '/bɪˈliːv/', 'verb'],
  understand: ['понимать', '/ˌʌndərˈstænd/', 'verb'],
  develop: ['развивать, разрабатывать', '/dɪˈveləp/', 'verb'],
  explore: ['исследовать, изучать', '/ɪkˈsplɔːr/', 'verb'],
  imagine: ['представлять, воображать', '/ɪˈmædʒɪn/', 'verb'],
  decision: ['решение', '/dɪˈsɪʒn/', 'noun'],
  solution: ['решение (проблемы)', '/səˈluːʃn/', 'noun'],
  problem: ['проблема, задача', '/ˈprɑːbləm/', 'noun'],
  question: ['вопрос', '/ˈkwestʃən/', 'noun'],
  answer: ['ответ', '/ˈænsər/', 'noun'],
  language: ['язык', '/ˈlæŋɡwɪdʒ/', 'noun'],
  vocabulary: ['словарный запас, лексика', '/vəˈkæbjəleri/', 'noun'],
  memory: ['память', '/ˈmeməri/', 'noun'],
  attention: ['внимание', '/əˈtenʃn/', 'noun'],
  strength: ['сила, прочность', '/streŋkθ/', 'noun'],
  growth: ['рост, развитие', '/ɡroʊθ/', 'noun'],
  future: ['будущее', '/ˈfjuːtʃər/', 'noun'],
  history: ['история', '/ˈhɪstəri/', 'noun'],
  science: ['наука', '/ˈsaɪəns/', 'noun'],
  nature: ['природа', '/ˈneɪtʃər/', 'noun'],
  mountain: ['гора', '/ˈmaʊntən/', 'noun'],
  ocean: ['океан', '/ˈoʊʃn/', 'noun'],
  forest: ['лес', '/ˈfɔːrɪst/', 'noun'],
  river: ['река', '/ˈrɪvər/', 'noun'],
  island: ['остров', '/ˈaɪlənd/', 'noun'],
  weather: ['погода', '/ˈweðər/', 'noun'],
  morning: ['утро', '/ˈmɔːrnɪŋ/', 'noun'],
  evening: ['вечер', '/ˈiːvnɪŋ/', 'noun'],
  weekend: ['выходные', '/ˈwiːkend/', 'noun'],
  holiday: ['праздник, отпуск', '/ˈhɑːlədeɪ/', 'noun'],
  music: ['музыка', '/ˈmjuːzɪk/', 'noun'],
  movie: ['фильм, кино', '/ˈmuːvi/', 'noun'],
  picture: ['картина, изображение', '/ˈpɪktʃər/', 'noun'],
  story: ['история, рассказ', '/ˈstɔːri/', 'noun'],
  voice: ['голос', '/vɔɪs/', 'noun'],
  silence: ['тишина', '/ˈsaɪləns/', 'noun'],
  peace: ['мир, покой', '/piːs/', 'noun'],
  truth: ['правда, истина', '/truːθ/', 'noun'],
  trust: ['доверие, доверять', '/trʌst/', 'noun'],
  respect: ['уважение, уважать', '/rɪˈspekt/', 'noun'],
  support: ['поддержка, поддерживать', '/səˈpɔːrt/', 'noun'],
  inspire: ['вдохновлять', '/ɪnˈspaɪər/', 'verb'],
  motivate: ['мотивировать', '/ˈmoʊtɪveɪt/', 'verb'],
  encourage: ['поощрять, ободрять', '/ɪnˈkɜːrɪdʒ/', 'verb'],
  admire: ['восхищаться', '/ədˈmaɪər/', 'verb'],
  appreciate: ['ценить, быть признательным', '/əˈpriːʃieɪt/', 'verb'],
  hesitate: ['колебаться, сомневаться', '/ˈhezɪteɪt/', 'verb'],
  persuade: ['убеждать, уговаривать', '/pərˈsweɪd/', 'verb'],
  predict: ['предсказывать, прогнозировать', '/prɪˈdɪkt/', 'verb'],
  prevent: ['предотвращать', '/prɪˈvent/', 'verb'],
  protect: ['защищать', '/prəˈtekt/', 'verb'],
  require: ['требовать, нуждаться', '/rɪˈkwaɪər/', 'verb'],
  provide: ['предоставлять, обеспечивать', '/prəˈvaɪd/', 'verb'],
  consider: ['рассматривать, обдумывать', '/kənˈsɪdər/', 'verb'],
  suggest: ['предлагать, советовать', '/səˈdʒest/', 'verb'],
  essential: ['необходимый, важнейший', '/ɪˈsenʃl/', 'adj'],
  valuable: ['ценный', '/ˈvæljuəbl/', 'adj'],
  accurate: ['точный, достоверный', '/ˈækjərət/', 'adj'],
  efficient: ['эффективный, продуктивный', '/ɪˈfɪʃnt/', 'adj'],
  creative: ['креативный, творческий', '/kriˈeɪtɪv/', 'adj'],
  brilliant: ['блестящий, гениальный', '/ˈbrɪliənt/', 'adj'],
  genuine: ['подлинный, искренний', '/ˈdʒenjuɪn/', 'adj'],
  humble: ['скромный', '/ˈhʌmbl/', 'adj'],
  fierce: ['яростный, неистовый', '/fɪrs/', 'adj'],
  fragile: ['хрупкий', '/ˈfrædʒl/', 'adj'],
  ancient: ['древний', '/ˈeɪnʃənt/', 'adj'],
  vast: ['обширный, необъятный', '/væst/', 'adj'],
  urgent: ['срочный, неотложный', '/ˈɜːrdʒənt/', 'adj'],
  obvious: ['очевидный', '/ˈɑːbviəs/', 'adj'],
  rare: ['редкий', '/rer/', 'adj'],
  vital: ['жизненно важный', '/ˈvaɪtl/', 'adj'],
  prosperity: ['процветание', '/prɑːˈsperəti/', 'noun'],
  perseverance: ['настойчивость, упорство', '/ˌpɜːrsəˈvɪrəns/', 'noun'],
  gratitude: ['благодарность', '/ˈɡrætɪtuːd/', 'noun'],
  clarity: ['ясность, чёткость', '/ˈklærəti/', 'noun'],
  harmony: ['гармония', '/ˈhɑːrməni/', 'noun'],
  legacy: ['наследие', '/ˈleɡəsi/', 'noun'],
  horizon: ['горизонт', '/həˈraɪzn/', 'noun'],
  velocity: ['скорость', '/vəˈlɑːsəti/', 'noun'],
  threshold: ['порог, предел', '/ˈθreʃhoʊld/', 'noun'],
  catalyst: ['катализатор', '/ˈkætəlɪst/', 'noun'],
  enigma: ['загадка, тайна', '/ɪˈnɪɡmə/', 'noun'],
  zenith: ['зенит, пик расцвета', '/ˈziːnɪθ/', 'noun'],
};

const EN_TO_RU_MAP = new Map<string, DictEntry>();
const RU_TO_EN_MAP = new Map<string, DictEntry>();

// Populate from built-in CEFR decks
for (const deck of BUILTIN_CEFR_DECKS) {
  for (const card of deck.cards) {
    const key = card.term.trim().toLowerCase();
    EN_TO_RU_MAP.set(key, {
      translation: card.translation,
      phonetic: card.phonetic,
      partOfSpeech: card.partOfSpeech,
      example: card.example,
    });
    const firstRu = card.translation.split(',')[0].trim().toLowerCase();
    if (firstRu) {
      RU_TO_EN_MAP.set(firstRu, {
        translation: card.term,
        phonetic: card.phonetic,
        partOfSpeech: card.partOfSpeech,
        example: card.example,
      });
    }
  }
}

// Populate from extra dictionary
for (const [en, [ru, phonetic, partOfSpeech]] of Object.entries(EXTRA_WORDS)) {
  if (!EN_TO_RU_MAP.has(en)) {
    EN_TO_RU_MAP.set(en, { translation: ru, phonetic, partOfSpeech });
  }
  const firstRu = ru.split(',')[0].trim().toLowerCase();
  if (firstRu && !RU_TO_EN_MAP.has(firstRu)) {
    RU_TO_EN_MAP.set(firstRu, { translation: en, phonetic, partOfSpeech });
  }
}

const CYRILLIC_RE = /[а-яёА-ЯЁ]/;

export function lookupOfflineWord(rawWord: string): DictEntry | null {
  const clean = rawWord.trim().toLowerCase();
  if (!clean) return null;
  if (EN_TO_RU_MAP.has(clean)) return EN_TO_RU_MAP.get(clean)!;
  if (RU_TO_EN_MAP.has(clean)) return RU_TO_EN_MAP.get(clean)!;
  // Strip leading "to " or articles "a / an / the "
  const stripped = clean.replace(/^(to|a|an|the)\s+/i, '');
  if (EN_TO_RU_MAP.has(stripped)) return EN_TO_RU_MAP.get(stripped)!;
  return null;
}

export interface ParsedDraftCard {
  id: string;
  term: string;
  translation: string;
  phonetic?: string;
  partOfSpeech?: string;
  example?: string;
  needsAutoTranslate: boolean;
}

/**
 * Smartly parses a block of pasted text into cards.
 * Supports:
 * 1) Pairs with separators: "-", "—", "–", ":", "\t", "=", "|", ";"
 * 2) Raw stack of words WITHOUT translations (line-separated or comma-separated)
 */
export function parseSmartWordStack(rawText: string): ParsedDraftCard[] {
  if (!rawText.trim()) return [];

  let lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  // If user pasted a single comma-separated line without separators like "apple, river, resilient, lucid"
  if (lines.length === 1 && lines[0].includes(',') && !/[-—–:\t=|]/.test(lines[0])) {
    lines = lines[0]
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  const results: ParsedDraftCard[] = [];

  lines.forEach((line, idx) => {
    // Strip leading list bullets or numbers like "1. ", "1) ", "• ", "* "
    const cleaned = line.replace(/^(?:\d+[.)]\s*|[•*▪▸]\s*)/, '').trim();
    if (!cleaned) return;

    // Try explicit delimiters in priority order
    const delimiterMatch =
      cleaned.split(/\t+/) .length === 2 ? cleaned.split(/\t+/) :
      cleaned.split(/\s+[—–-]\s+/).length >= 2 ? [cleaned.split(/\s+[—–-]\s+/)[0], cleaned.split(/\s+[—–-]\s+/).slice(1).join(' - ')] :
      cleaned.split(/\s*[:=|;]\s*/).length >= 2 ? [cleaned.split(/\s*[:=|;]\s*/)[0], cleaned.split(/\s*[:=|;]\s+/).slice(1).join(', ')] :
      null;

    if (delimiterMatch && delimiterMatch[0]?.trim() && delimiterMatch[1]?.trim()) {
      let left = delimiterMatch[0].trim();
      let right = delimiterMatch[1].trim();

      // If left is Cyrillic and right is English, put English as term and Russian as translation
      if (CYRILLIC_RE.test(left) && !CYRILLIC_RE.test(right)) {
        [left, right] = [right, left];
      }

      const offline = lookupOfflineWord(left);
      results.push({
        id: `draft-${Date.now()}-${idx}`,
        term: left,
        translation: right,
        phonetic: offline?.phonetic,
        partOfSpeech: offline?.partOfSpeech,
        example: offline?.example,
        needsAutoTranslate: false,
      });
      return;
    }

    // Also check "englishWord русский перевод" separated by space when scripts switch!
    const scriptSwitchMatch = cleaned.match(/^([a-zA-Z][a-zA-Z\s'’-]*?)\s+([а-яёА-ЯЁ].*)$/);
    if (scriptSwitchMatch) {
      const term = scriptSwitchMatch[1].replace(/[-—–]+$/, '').trim();
      const translation = scriptSwitchMatch[2].replace(/^[-—–]+\s*/, '').trim();
      const offline = lookupOfflineWord(term);
      results.push({
        id: `draft-${Date.now()}-${idx}`,
        term,
        translation,
        phonetic: offline?.phonetic,
        partOfSpeech: offline?.partOfSpeech,
        example: offline?.example,
        needsAutoTranslate: false,
      });
      return;
    }

    // Raw word WITHOUT translation!
    const offline = lookupOfflineWord(cleaned);
    if (offline) {
      const isRussianInput = CYRILLIC_RE.test(cleaned);
      results.push({
        id: `draft-${Date.now()}-${idx}`,
        term: isRussianInput ? offline.translation : cleaned,
        translation: isRussianInput ? cleaned : offline.translation,
        phonetic: offline.phonetic,
        partOfSpeech: offline.partOfSpeech,
        example: offline.example,
        needsAutoTranslate: false,
      });
    } else {
      results.push({
        id: `draft-${Date.now()}-${idx}`,
        term: cleaned,
        translation: '',
        needsAutoTranslate: true,
      });
    }
  });

  return results;
}

/**
 * Fetches online translation + phonetic/example for words not in local dictionary.
 * Uses free CORS-friendly APIs (MyMemory + Free Dictionary API) with graceful fallback.
 */
export async function enrichSingleCardOnline(card: ParsedDraftCard): Promise<ParsedDraftCard> {
  const raw = card.term.trim();
  if (!raw) return card;

  const isRuInput = CYRILLIC_RE.test(raw);
  let term = raw;
  let translation = card.translation.trim();
  let phonetic = card.phonetic;
  let partOfSpeech = card.partOfSpeech;
  let example = card.example;

  // 1. Fetch translation if empty
  if (!translation) {
    try {
      const langPair = isRuInput ? 'ru|en' : 'en|ru';
      const res = await fetch(
        `https://api.mymemory.translated.net/get?q=${encodeURIComponent(raw)}&langpair=${langPair}`
      );
      if (res.ok) {
        const data = await res.json();
        const translated: string | undefined = data?.responseData?.translatedText;
        if (translated && translated.toLowerCase() !== raw.toLowerCase()) {
          if (isRuInput) {
            term = translated.toLowerCase();
            translation = raw;
          } else {
            translation = translated.toLowerCase();
          }
        }
      }
    } catch {
      // Ignore network issues gracefully
    }
  }

  // 2. Fetch IPA phonetic & context sentence for English single/two-word term
  if (!phonetic || !example) {
    try {
      const cleanEn = term.replace(/^(to|a|an|the)\s+/i, '').trim();
      if (/^[a-zA-Z\s-]+$/.test(cleanEn) && cleanEn.split(/\s+/).length <= 2) {
        const dictRes = await fetch(
          `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(cleanEn)}`
        );
        if (dictRes.ok) {
          const dictJson = await dictRes.json();
          const first = Array.isArray(dictJson) ? dictJson[0] : null;
          if (first) {
            if (!phonetic) {
              phonetic =
                first.phonetic ||
                first.phonetics?.find((p: { text?: string }) => p.text)?.text;
            }
            const meaning = first.meanings?.[0];
            if (meaning) {
              if (!partOfSpeech && meaning.partOfSpeech) {
                partOfSpeech = meaning.partOfSpeech;
              }
              if (!example) {
                const defWithEx = meaning.definitions?.find(
                  (d: { example?: string }) => d.example
                );
                if (defWithEx?.example) {
                  example = defWithEx.example;
                }
              }
            }
          }
        }
      }
    } catch {
      // Ignore dictionary lookup error
    }
  }

  return {
    ...card,
    term,
    translation,
    phonetic,
    partOfSpeech,
    example,
    needsAutoTranslate: !translation,
  };
}

export function finalizeCards(drafts: ParsedDraftCard[]): WordCard[] {
  return drafts
    .filter((d) => d.term.trim().length > 0)
    .map((d, i) => ({
      id: `card-${Date.now()}-${i}`,
      term: d.term.trim(),
      translation: d.translation.trim() || '— (добавьте перевод)',
      phonetic: d.phonetic?.trim() || undefined,
      partOfSpeech: d.partOfSpeech?.trim() || undefined,
      example: d.example?.trim() || undefined,
    }));
}
