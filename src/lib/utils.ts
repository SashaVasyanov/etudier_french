import type { LearningLanguage, Word } from '../types';

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];

  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }

  return copy;
}

export function normalizeAnswer(value: string): string {
  return value.trim().toLocaleLowerCase();
}

function normalizeFrenchAnswerToken(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/[’`]/g, "'")
    .replace(/[‐‑‒–—]/g, '-')
    .replace(/\s*'\s*/g, "'")
    .replace(/[^\p{L}\p{N}\s'-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripFrenchLeadingArticle(value: string): string {
  return value
    .replace(/^(l'|le |la |les |un |une |des |du |de la |de l')/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getFrenchAnswerVariants(value: string): Set<string> {
  const normalized = normalizeFrenchAnswerToken(value);
  const withoutArticle = stripFrenchLeadingArticle(normalized);

  return new Set([normalized, withoutArticle].filter(Boolean));
}

export function isFrenchAnswerMatch(userAnswer: string, correctAnswer: string): boolean {
  const userVariants = getFrenchAnswerVariants(userAnswer);
  const correctVariants = getFrenchAnswerVariants(correctAnswer);

  return [...userVariants].some((variant) => correctVariants.has(variant));
}

function normalizeJapaneseAnswerToken(value: string): string {
  return value
    .normalize('NFKC')
    .replace(/[\u3000\s]+/g, ' ')
    .trim();
}

function katakanaToHiragana(value: string): string {
  return [...value]
    .map((char) => {
      const code = char.charCodeAt(0);
      return code >= 0x30a1 && code <= 0x30f6 ? String.fromCharCode(code - 0x60) : char;
    })
    .join('');
}

function normalizeJapaneseRomaji(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[āâ]/g, 'aa')
    .replace(/[īî]/g, 'ii')
    .replace(/[ūû]/g, 'uu')
    .replace(/[ēê]/g, 'ee')
    .replace(/[ōô]/g, 'ou')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z]/g, '');
}

function getJapaneseRomajiVariants(value: string): Set<string> {
  // Do not silently drop incorrect kana/kanji around an otherwise valid
  // romanized answer. Kana is checked separately by isAnswerMatch.
  if (!/^[a-z\u00c0-\u024f\s'’[\]-]+$/i.test(value.normalize('NFKC'))) {
    return new Set();
  }

  const normalized = normalizeJapaneseRomaji(value);

  if (!normalized) {
    return new Set();
  }

  // Both the learner's answer and the stored reading go through the same
  // canonical form: Hepburn/Kunrei spellings are unified (shi/si, chi/ti,
  // ji/zi, tsu/tu, cha/tya, shimbun/shinbun) and long vowels keep their
  // length (kou = koo = kō, but never ko).
  return new Set([canonicalizeJapaneseRomaji(normalized)]);
}

/** Expressions ending in the particle は (こんにちは, あるいは) are said with "wa". */
function getParticleWaVariant(kana: string | null): string | null {
  const hiragana = kana ? katakanaToHiragana(normalizeJapaneseAnswerToken(kana)) : '';
  return hiragana.length >= 3 && hiragana.endsWith('は') ? `${hiragana.slice(0, -1)}わ` : null;
}

function canonicalizeJapaneseRomaji(romaji: string): string {
  return romaji
    .replace(/wo/g, 'o')
    .replace(/cch/g, 'tch')
    .replace(/t?ch/g, (match) => (match.length > 2 ? 'tty' : 'ty'))
    .replace(/sh/g, 'sy')
    .replace(/j/g, 'zy')
    .replace(/(sy|ty|zy)i/g, (_match, consonant: string) => `${consonant[0]}i`)
    .replace(/tsu/g, 'tu')
    .replace(/fu/g, 'hu')
    .replace(/d(?=[iu])/g, 'z')
    .replace(/zyy/g, 'zy')
    .replace(/m(?=[bpm])/g, 'n')
    .replace(/ou|oo/g, 'O')
    .replace(/uu/g, 'U')
    .replace(/aa/g, 'A')
    .replace(/ii/g, 'I')
    .replace(/ee/g, 'E');
}

const JAPANESE_KANA_ROMAJI: Record<string, string> = {
  きゃ: 'kya', きゅ: 'kyu', きょ: 'kyo',
  ぎゃ: 'gya', ぎゅ: 'gyu', ぎょ: 'gyo',
  しゃ: 'sha', しゅ: 'shu', しょ: 'sho', しぇ: 'she',
  じゃ: 'ja', じゅ: 'ju', じょ: 'jo', じぇ: 'je',
  ちゃ: 'cha', ちゅ: 'chu', ちょ: 'cho', ちぇ: 'che',
  にゃ: 'nya', にゅ: 'nyu', にょ: 'nyo',
  ひゃ: 'hya', ひゅ: 'hyu', ひょ: 'hyo',
  びゃ: 'bya', びゅ: 'byu', びょ: 'byo',
  ぴゃ: 'pya', ぴゅ: 'pyu', ぴょ: 'pyo',
  みゃ: 'mya', みゅ: 'myu', みょ: 'myo',
  りゃ: 'rya', りゅ: 'ryu', りょ: 'ryo',
  ふぁ: 'fa', ふぃ: 'fi', ふぇ: 'fe', ふぉ: 'fo',
  てぃ: 'ti', でぃ: 'di', とぅ: 'tu', どぅ: 'du',
  うぃ: 'wi', うぇ: 'we', うぉ: 'wo', ゔぁ: 'va', ゔぃ: 'vi', ゔぇ: 've', ゔぉ: 'vo',
  あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o',
  か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko',
  が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go',
  さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so',
  ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo',
  た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to',
  だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do',
  な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no',
  は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho',
  ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo',
  ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po',
  ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo',
  や: 'ya', ゆ: 'yu', よ: 'yo',
  ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro',
  わ: 'wa', ゐ: 'wi', ゑ: 'we', を: 'wo', ん: 'n',
  ゔ: 'vu', ゕ: 'ka', ゖ: 'ke',
  ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o', ゃ: 'ya', ゅ: 'yu', ょ: 'yo',
};

function getGeminatedPrefix(syllable: string): string {
  if (syllable.startsWith('ch') || syllable.startsWith('ts')) {
    return 't';
  }

  if (syllable.startsWith('sh')) {
    return 's';
  }

  return /^[aeiou]/.test(syllable) ? '' : syllable.slice(0, 1);
}

function getLastRomajiVowel(value: string): string {
  return [...value].reverse().find((char) => /[aeiou]/.test(char)) ?? '';
}

export function kanaToRomaji(value: string): string {
  const kana = katakanaToHiragana(normalizeJapaneseAnswerToken(value));
  let result = '';
  let isGeminated = false;

  for (let index = 0; index < kana.length; index += 1) {
    const character = kana[index];

    if (character === 'っ') {
      isGeminated = true;
      continue;
    }

    if (character === 'ー') {
      result += getLastRomajiVowel(result);
      continue;
    }

    const pair = kana.slice(index, index + 2);
    const syllable = JAPANESE_KANA_ROMAJI[pair] ?? JAPANESE_KANA_ROMAJI[character];

    if (!syllable) {
      continue;
    }

    if (JAPANESE_KANA_ROMAJI[pair]) {
      index += 1;
    }

    result += `${isGeminated ? getGeminatedPrefix(syllable) : ''}${syllable}`;
    isGeminated = false;
  }

  return result;
}

function extractJapaneseReadingParts(word?: Word): { kana: string | null; romaji: string | null } {
  if (!word?.transcription) {
    return { kana: null, romaji: null };
  }

  const bracketContent = word.transcription.match(/\[([^\]]+)\]/)?.[1] ?? word.transcription;
  const parts = bracketContent.split(/[·・]/).map((part) => part.trim()).filter(Boolean);
  const kana = parts.find((part) => /[\u3040-\u30ff]/.test(part)) ?? null;
  const romaji = parts.find((part) => /[a-z]/i.test(part)) ?? null;

  return { kana, romaji };
}

// Some kanji have more than one common standalone reading. The speech engine
// can choose either one when it is asked to pronounce an isolated character,
// so those readings must be accepted in an audio exercise as well.
const JAPANESE_READING_ALIASES: Record<string, string[]> = {
  何: ['なん', 'nan'],
};

function getJapaneseAnswerVariants(correctAnswer: string, word?: Word): Set<string> {
  const { kana, romaji } = extractJapaneseReadingParts(word);
  const readingAliases = word ? JAPANESE_READING_ALIASES[word.original] ?? [] : [];
  const writingValues = [correctAnswer, word?.original, kana, ...readingAliases].filter((value): value is string => Boolean(value));
  const variants = writingValues.flatMap((value) => {
    const normalized = normalizeJapaneseAnswerToken(value);
    return [normalized, katakanaToHiragana(normalized)];
  });

  const particleWa = getParticleWaVariant(kana);
  const romajiValues = [romaji, kana ? kanaToRomaji(kana) : null, particleWa ? kanaToRomaji(particleWa) : null, ...readingAliases].filter(
    (value): value is string => Boolean(value),
  );

  return new Set([
    ...variants.filter(Boolean),
    ...romajiValues.flatMap((value) => [...getJapaneseRomajiVariants(value)]),
  ]);
}

export function isAnswerMatch(userAnswer: string, correctAnswer: string, language: LearningLanguage, word?: Word): boolean {
  if (language === 'french') {
    return isFrenchAnswerMatch(userAnswer, correctAnswer);
  }

  const normalizedUserAnswer = katakanaToHiragana(normalizeJapaneseAnswerToken(userAnswer));
  const answerVariants = getJapaneseAnswerVariants(correctAnswer, word);

  return answerVariants.has(normalizedUserAnswer) || [...getJapaneseRomajiVariants(userAnswer)].some((variant) => answerVariants.has(variant));
}

/** Reading check for a kana word given directly (katakana practice): romaji or kana. */
export function isKanaWordReadingMatch(userAnswer: string, kanaWord: string, romaji: string): boolean {
  return isAnswerMatch(userAnswer, kanaWord, 'japanese', { transcription: `[${kanaWord} · ${romaji}]`, original: kanaWord } as Word);
}

export function isJapaneseReadingMatch(userAnswer: string, correctAnswer: string, word?: Word): boolean {
  const normalizedUserAnswer = katakanaToHiragana(normalizeJapaneseAnswerToken(userAnswer));

  if (!normalizedUserAnswer || !/^[\u3040-\u309fー]+$/.test(normalizedUserAnswer)) {
    return false;
  }

  const { kana } = extractJapaneseReadingParts(word);
  const readingAliases = word ? JAPANESE_READING_ALIASES[word.original] ?? [] : [];
  const acceptedReadings = [correctAnswer, kana, ...readingAliases]
    .filter((value): value is string => typeof value === 'string' && /[\u3040-\u30ff]/.test(value))
    .map((value) => katakanaToHiragana(normalizeJapaneseAnswerToken(value)));

  return acceptedReadings.includes(normalizedUserAnswer);
}

function normalizeComparableText(value: string): string {
  return value
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, "'")
    .replace(/[^a-z\s'-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const TRANSCRIPTION_CHAR_MAP: Record<string, string> = {
  а: 'a',
  е: 'e',
  ё: 'eu',
  и: 'i',
  й: 'y',
  к: 'k',
  н: 'n',
  о: 'o',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'kh',
  ш: 'sh',
  щ: 'shch',
  э: 'e',
  ю: 'yu',
  я: 'ya',
  ж: 'zh',
  ч: 'ch',
  ь: '',
  ъ: '',
  А: 'A',
  Е: 'E',
  Ё: 'Eu',
  И: 'I',
  Й: 'Y',
  К: 'K',
  Н: 'N',
  О: 'O',
  С: 'S',
  Т: 'T',
  У: 'U',
  Ф: 'F',
  Х: 'Kh',
  Ш: 'Sh',
  Щ: 'Shch',
  Э: 'E',
  Ю: 'Yu',
  Я: 'Ya',
  Ж: 'Zh',
  Ч: 'Ch',
  Ь: '',
  Ъ: '',
  'œ': 'oe',
  'Œ': 'Oe',
  'æ': 'ae',
  'Æ': 'Ae',
  'ə': 'e',
  'ɛ': 'e',
  'ɜ': 'e',
  'ɐ': 'a',
  'ɑ': 'a',
  'ɔ': 'o',
  'ø': 'oe',
  'ɶ': 'oe',
  'ʊ': 'u',
  'ɪ': 'i',
  'ʏ': 'u',
  'ɥ': 'u',
  'ʁ': 'r',
  'ʀ': 'r',
  'ɾ': 'r',
  'ɹ': 'r',
  'ʃ': 'sh',
  'ɡ': 'g',
  'ʒ': 'zh',
  'ɲ': 'gn',
  'ŋ': 'ng',
  'ç': 's',
  'ð': 'd',
  'θ': 't',
  'ː': '',
  '̃': '',
};

// Nasal vowels must be resolved before the combining tilde is dropped,
// otherwise lapin [lapɛ̃] turns into "lape".
const FRENCH_NASAL_VOWELS: Array<[RegExp, string]> = [
  [/ɑ\u0303/g, 'an'],
  [/ɔ\u0303/g, 'on'],
  [/ɛ\u0303/g, 'en'],
  [/œ\u0303/g, 'un'],
];

export function normalizeTranscription(value: string): string {
  const withNasals = FRENCH_NASAL_VOWELS.reduce((text, [pattern, latin]) => text.replace(pattern, latin), value.normalize('NFD'));
  return [...withNasals]
    .map((char) => TRANSCRIPTION_CHAR_MAP[char] ?? char)
    .join('')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/уа/g, 'wa')
    .replace(/Уа/g, 'Wa')
    .replace(/уо/g, 'wo')
    .replace(/Уо/g, 'Wo')
    .replace(/ои/g, 'oi')
    .replace(/Ои/g, 'Oi')
    .replace(/yu/g, 'u')
    .replace(/eu(?=x\b)/g, 'eu')
    .replace(/[^A-Za-z[\]\s'.,;:!?()/-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTranscriptionBrackets(value: string): string {
  return value.trim().replace(/^\[/, '').replace(/\]$/, '').trim();
}

function hasUsefulFallbackTranscription(original: string, fallback: string): boolean {
  const normalizedFallback = normalizeComparableText(stripTranscriptionBrackets(fallback));
  const normalizedOriginal = normalizeComparableText(original);

  if (!normalizedFallback) {
    return false;
  }

  if (normalizedFallback === normalizedOriginal) {
    return false;
  }

  return true;
}

const FRENCH_TRANSCRIPTION_EXCEPTIONS: Record<string, string> = {
  'bonjour': 'bonzhur',
  'salut': 'saly',
  'merci': 'mersi',
  'oui': 'wi',
  'non': 'non',
  'beaucoup': 'boku',
  'eau': 'o',
  'oeil': 'oey',
  'yeux': 'yeu',
  'pain': 'pen',
  'femme': 'fam',
  'ville': 'vil',
  'travail': 'travay',
  'restaurant': 'restoran',
  'soeur': 'ser',
  'sœur': 'ser',
  'heure': 'er',
  'heures': 'er',
  'monsieur': 'mesye',
  'question': 'kestyon',
  'chercher': 'shershe',
  'fils': 'fis',
  'fille': 'fiy',
  'famille': 'famiy',
  'comment': 'koman',
  'ca': 'sa',
  'ça': 'sa',
  'plait': 'ple',
  'plaît': 'ple',
  'revoir': 'revwar',
  "au revoir": 'orvwar',
  "s'il vous plaît": 'sil vu ple',
  'ça va': 'sa va',
  'comment ça va': 'koman sa va',
  'je ne sais pas': 'zh ne se pa',
  'daccord': 'dakor',
  "d'accord": 'dakor',
  'il y a': 'il i a',
  'bus': 'bus',
};

const NORMALIZED_FRENCH_TRANSCRIPTION_EXCEPTIONS = Object.fromEntries(
  Object.entries(FRENCH_TRANSCRIPTION_EXCEPTIONS).map(([key, value]) => [normalizeComparableText(key), value]),
);

function getFrenchTranscriptionException(value: string): string | undefined {
  return NORMALIZED_FRENCH_TRANSCRIPTION_EXCEPTIONS[normalizeComparableText(value)];
}

function transliterateFrenchToken(token: string): string {
  const exact = getFrenchTranscriptionException(token);

  if (exact) {
    return exact;
  }

  let value = token
    .toLowerCase()
    .replace(/[’]/g, "'")
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae');

  value = value
    .replace(/\bh/g, '')
    .replace(/eux\b/g, 'eu')
    .replace(/eur\b/g, 'er')
    .replace(/eaux/g, 'o')
    .replace(/eau/g, 'o')
    .replace(/aux/g, 'o')
    .replace(/au/g, 'o')
    .replace(/oy/g, 'way')
    .replace(/oi/g, 'wa')
    .replace(/ou/g, 'u')
    .replace(/oeu/g, 'eu')
    .replace(/ph/g, 'f')
    .replace(/th/g, 't')
    .replace(/ch/g, 'sh')
    .replace(/gn/g, 'ny')
    .replace(/qu/g, 'k')
    .replace(/que\b/g, 'k')
    .replace(/gu(?=[ei])/g, 'g')
    .replace(/ge(?=[aou])/g, 'j')
    .replace(/g(?=[eiy])/g, 'j')
    .replace(/ç/g, 's')
    .replace(/c(?=[eiy])/g, 's')
    .replace(/c/g, 'k')
    .replace(/stion/g, 'styon')
    .replace(/tion/g, 'syon')
    .replace(/sion/g, 'zyon')
    .replace(/([aeou])ill/g, '$1y')
    .replace(/ill/g, 'il')
    .replace(/eill/g, 'ey')
    .replace(/ail\b/g, 'ay')
    .replace(/eil\b/g, 'ey')
    .replace(/euil\b/g, 'euy')
    .replace(/(ein|aim|ain|eim)(?=[b-df-hj-np-tv-z]|$)/g, 'en')
    .replace(/(in|im|yn|ym)(?=[b-df-hj-np-tv-z]|$)/g, 'en')
    .replace(/(on|om)(?=[b-df-hj-np-tv-z]|$)/g, 'on')
    .replace(/(an|am|en|em)(?=[b-df-hj-np-tv-z]|$)/g, 'an')
    .replace(/(un|um)(?=[b-df-hj-np-tv-z]|$)/g, 'en')
    .replace(/eu/g, 'eu')
    .replace(/ai/g, 'e')
    .replace(/ei/g, 'e')
    .replace(/ien/g, 'yen')
    .replace(/ein/g, 'en')
    .replace(/oin/g, 'wan')
    .replace(/ui/g, 'ui')
    .replace(/er\b/g, 'e')
    .replace(/ez\b/g, 'e')
    .replace(/et\b/g, 'e')
    .replace(/ment\b/g, 'man')
    .replace(/ure\b/g, 'yur')
    .replace(/j/g, 'zh')
    .replace(/y(?=[aeiou])/g, 'i');

  value = value
    .replace(/e\b/g, '')
    .replace(/es\b/g, '')
    .replace(/[dptxz]\b/g, '')
    .replace(/t\b/g, '')
    .replace(/ss/g, 's')
    .replace(/mm/g, 'm')
    .replace(/nn/g, 'n')
    .replace(/tt/g, 't')
    .replace(/rr/g, 'r')
    .replace(/aa/g, 'a')
    .replace(/ee/g, 'e')
    .replace(/ii/g, 'i')
    .replace(/oo/g, 'o')
    .replace(/uu/g, 'u');

  return value;
}

export function deriveFrenchLatinTranscription(original: string, fallback = ''): string {
  const cleanedFallback = normalizeTranscription(fallback);
  const source = original.trim();

  if (!source) {
    return cleanedFallback;
  }

  const exact = getFrenchTranscriptionException(source);

  if (exact) {
    return `[${exact}]`;
  }

  if (hasUsefulFallbackTranscription(source, cleanedFallback)) {
    return `[${stripTranscriptionBrackets(cleanedFallback)}]`;
  }

  const parts = source
    .replace(/[’]/g, "'")
    .split(/(\s+|-|')/)
    .map((part) => {
      if (!part || /^\s+$/.test(part) || part === '-' || part === "'") {
        return part;
      }

      return transliterateFrenchToken(part);
    })
    .join('')
    .replace(/'/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return `[${parts || cleanedFallback.replace(/^\[|\]$/g, '')}]`;
}

export function percentage(value: number, total: number): number {
  if (total === 0) {
    return 0;
  }

  return Math.round((value / total) * 100);
}

// The study day may start after midnight (like Anki's 4:00), so a lesson at
// 00:30 still counts for the evening before. Set from the saved preference.
export const MAX_DAY_START_HOUR = 6;
let dayStartHour = 0;

export function setDayStartHour(hour: number): void {
  dayStartHour = Number.isInteger(hour) && hour >= 0 && hour <= MAX_DAY_START_HOUR ? hour : 0;
}

export function getDayStartHour(): number {
  return dayStartHour;
}

/**
 * Wall-clock based, so a daylight-saving change does not skip or repeat a day:
 * before the chosen hour the calendar day before is still «today».
 */
function getStudyDayDate(now: Date): Date {
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (now.getHours() < dayStartHour) day.setDate(day.getDate() - 1);
  return day;
}

export function getTodayDateKey(now = new Date()): string {
  const studyDay = getStudyDayDate(now);
  const year = studyDay.getFullYear();
  const month = String(studyDay.getMonth() + 1).padStart(2, '0');
  const day = String(studyDay.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

/** The date key `days` calendar days from `dateKey` (no time zone involved). */
export function shiftDateKey(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(year, month - 1, day + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function formatRussianPercent(value: number): string {
  return `${value}%`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function isReviewDue(date: string | null, now = new Date()): boolean {
  if (!date) {
    return false;
  }

  return new Date(date).getTime() <= now.getTime();
}

/** When the study day containing `date` began (midnight or the chosen hour). */
export function startOfDay(date = new Date()): Date {
  const next = getStudyDayDate(date);
  next.setHours(dayStartHour, 0, 0, 0);
  return next;
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function formatShortDateLabel(dateKey: string): string {
  const date = new Date(`${dateKey}T00:00:00`);

  return new Intl.DateTimeFormat('ru-RU', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(date);
}

export function formatLongDateLabel(dateKey: string): string {
  const date = new Date(`${dateKey}T00:00:00`);

  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatDateTimeLabel(dateIso: string): string {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(dateIso));
}

export function formatDurationLabel(totalSeconds: number): string {
  if (totalSeconds <= 0) {
    return '0 мин';
  }

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.max(1, Math.round((totalSeconds % 3600) / 60));

  if (hours === 0) {
    return `${minutes} мин`;
  }

  return `${hours} ч ${minutes} мин`;
}

/** Russian plural form for a count: pluralRu(2, ['слово', 'слова', 'слов']) → 'слова'. */
export function pluralRu(count: number, [one, few, many]: readonly [string, string, string]): string {
  const n = Math.abs(Math.trunc(count)) % 100;
  const last = n % 10;
  if (n >= 11 && n <= 14) return many;
  if (last === 1) return one;
  if (last >= 2 && last <= 4) return few;
  return many;
}

/** «3 слова», «11 слов», «21 урок». */
export function countRu(count: number, forms: readonly [string, string, string]): string {
  return `${count} ${pluralRu(count, forms)}`;
}

export const RU_WORDS = ['слово', 'слова', 'слов'] as const;
export const RU_DAYS = ['день', 'дня', 'дней'] as const;
export const RU_LESSONS = ['урок', 'урока', 'уроков'] as const;
export const RU_ANSWERS = ['ответ', 'ответа', 'ответов'] as const;
export const RU_MISTAKES = ['ошибка', 'ошибки', 'ошибок'] as const;
export const RU_MODULES = ['модуль', 'модуля', 'модулей'] as const;
export const RU_PACKS = ['пак', 'пака', 'паков'] as const;
export const RU_MINUTES = ['минута', 'минуты', 'минут'] as const;
export const RU_TASKS = ['задание', 'задания', 'заданий'] as const;
export const RU_NEW_WORDS = ['новое слово', 'новых слова', 'новых слов'] as const;
export const RU_REVIEWS = ['повторение', 'повторения', 'повторений'] as const;


/** Edit distance with transpositions (optimal string alignment). */
export function editDistance(left: string, right: string): number {
  const a = [...left];
  const b = [...right];
  const rows = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, rows[i - 2][j - 2] + 1);
      rows[i][j] = best;
    }
  }
  return rows[a.length][b.length];
}

/**
 * A French answer off by one letter (a typo, a missing or swapped letter) in
 * a word of five letters or more: accepted as «почти верно». Short words are
 * not forgiven — one letter changes them into another word.
 */
export function isFrenchNearMiss(userAnswer: string, correctAnswer: string): boolean {
  const userVariants = [...getFrenchAnswerVariants(userAnswer)];
  const correctVariants = [...getFrenchAnswerVariants(correctAnswer)];
  return correctVariants.some((correct) =>
    [...correct.replace(/[\s'-]/g, '')].length >= 5 &&
    userVariants.some((user) => user.length > 0 && editDistance(user, correct) === 1),
  );
}

export interface DiffSegment {
  text: string;
  /** same — matches; changed — differs from the other answer. */
  kind: 'same' | 'changed';
}

/**
 * Letter-by-letter comparison of a typed answer with the correct one, for
 * showing what exactly was wrong. Case is ignored, accents are not: a
 * missing accent is shown as a difference to learn.
 */
export function diffAnswer(userAnswer: string, correctAnswer: string): { user: DiffSegment[]; correct: DiffSegment[] } {
  const a = [...userAnswer.trim()];
  const b = [...correctAnswer.trim()];
  const same = (x: string, y: string) => x.toLocaleLowerCase() === y.toLocaleLowerCase();
  // Longest common subsequence table.
  const lcs = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      lcs[i][j] = same(a[i], b[j]) ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }
  const userMarks: boolean[] = [];
  const correctMarks: boolean[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (same(a[i], b[j])) {
      userMarks.push(false);
      correctMarks.push(false);
      i += 1;
      j += 1;
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
      userMarks.push(true);
      i += 1;
    } else {
      correctMarks.push(true);
      j += 1;
    }
  }
  while (i < a.length) { userMarks.push(true); i += 1; }
  while (j < b.length) { correctMarks.push(true); j += 1; }
  const group = (chars: string[], marks: boolean[]): DiffSegment[] => {
    const segments: DiffSegment[] = [];
    chars.forEach((char, index) => {
      const kind = marks[index] ? 'changed' : 'same';
      const last = segments[segments.length - 1];
      if (last && last.kind === kind) last.text += char;
      else segments.push({ text: char, kind });
    });
    return segments;
  };
  return { user: group(a, userMarks), correct: group(b, correctMarks) };
}

const ROMAJI_SPELLINGS: Array<[RegExp, string, string]> = [
  [/cch/g, 'tch', 'cch'],
  [/sy(?=[auo])/g, 'sh', 'sy'], [/ty(?=[auo])/g, 'ch', 'ty'], [/(?:zy|jy)(?=[auo])/g, 'j', 'zy'],
  [/si/g, 'shi', 'si'], [/ti/g, 'chi', 'ti'], [/tu/g, 'tsu', 'tu'], [/zi|di/g, 'ji', 'di'], [/du/g, 'zu', 'du'],
  [/(?<![sc])hu/g, 'fu', 'hu'], [/m(?=[bp])/g, 'n', 'mb'],
];

/**
 * What to compare a mistaken Japanese answer with, letter by letter: romaji
 * with romaji, kana with kana. Other accepted spellings (si, tu, ō) are first
 * brought to the one shown, so that only real mistakes are marked.
 */
export function getJapaneseAnswerComparison(userAnswer: string, kana: string | null, romaji: string | null): { typed: string; expected: string; script: 'romaji' | 'kana' } | null {
  const value = userAnswer.normalize('NFKC').trim();
  if (romaji && /^[a-z\u00c0-\u024f\s'’-]+$/i.test(value)) {
    const expected = normalizeJapaneseRomaji(romaji);
    const typed = ROMAJI_SPELLINGS.reduce(
      // パーティー is «paatii»: a spelling the answer itself has is left alone.
      (text, [pattern, replacement, spelling]) => (expected.includes(spelling) ? text : text.replace(pattern, replacement)),
      normalizeJapaneseRomaji(value),
    );
    return typed && typed !== expected ? { typed, expected, script: 'romaji' } : null;
  }
  const typed = katakanaToHiragana(value.replace(/\s+/g, ''));
  if (kana && /^[\u3041-\u3096ー]+$/.test(typed)) {
    const expected = katakanaToHiragana(kana);
    return typed !== expected ? { typed, expected, script: 'kana' } : null;
  }
  return null;
}

/** The word without a leading French article, as written (for display). */
export function stripFrenchArticleForDisplay(value: string): string {
  return value.replace(/^(l['’]\s*|le\s+|la\s+|les\s+|un\s+|une\s+|des\s+|du\s+|de la\s+|de l['’]\s*)/i, '').trim();
}

/** Text for search: lower case, no accents, ё → е, œ → oe, single spaces. */
export function normalizeSearchText(value: string): string {
  return value
    .toLocaleLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ё/g, 'е')
    .replace(/[’`]/g, "'")
    .replace(/\s+/g, ' ');
}

/** 0 — a whole word of the entry, 1 — the start of one, 2 — inside the word
 *  or translation, 3 — only in the example or tags; null — no match. */
export function getSearchRank(entry: { primary: string; secondary: string }, query: string): number | null {
  const at = entry.primary.indexOf(query);
  if (at >= 0) {
    const before = at === 0 ? ' ' : entry.primary[at - 1];
    const after = entry.primary[at + query.length] ?? ' ';
    const wordStart = /[\s|'(-]/.test(before);
    if (wordStart && /[\s|,')-]/.test(after)) return 0;
    return wordStart ? 1 : 2;
  }
  return entry.secondary.includes(query) ? 3 : null;
}

// Some generated examples carry a note about usage instead of a translation
// («Такую фразу используют…»). They are fine on a word card but not where the
// learner has to match or read the sentence by its meaning.
const EXPLANATORY_TRANSLATION = /^(Эту фразу используют|Такую фразу используют|Такую конструкцию используют|Эту модель используют|Это выражение используют|Это устойчивое выражение|Выражение «|Предлог «|Определитель «|Местоимение «|Союз «|Наречие «|Значение слова «|Так говорят, когда)/;

/** The example sentence comes with a real translation of itself. */
export function hasTranslatedExample(example: { example_original: string; example_translation: string }): boolean {
  const translation = example.example_translation.trim();
  return Boolean(example.example_original.trim() && translation) && !EXPLANATORY_TRANSLATION.test(translation);
}

/**
 * A word copied from elsewhere: «bonjour — привет», «bonjour\tпривет», a
 * word and its translation on two lines, or just the word. Surrounding
 * quotes and a trailing full stop are dropped.
 */
export function parseClipboardWord(text: string): { original: string; translation: string } | null {
  const clean = (value: string) => value.trim().replace(/^[«"“'„]+|[»"”']+$/g, '').replace(/[.;,]+$/, '').trim();
  const lines = text.replace(/\r/g, '').split('\n').map((line) => line.trim()).filter(Boolean);
  if (lines.length === 0) return null;
  const first = lines[0];
  const separator = /\t|\s+[—–=-]\s+|\s*:\s+/.exec(first);
  let original = first;
  let translation = '';
  if (separator) {
    original = first.slice(0, separator.index);
    translation = first.slice(separator.index + separator[0].length);
  } else if (lines.length > 1) {
    translation = lines[1];
  }
  original = clean(original).slice(0, 240);
  translation = clean(translation).slice(0, 400);
  return original ? { original, translation } : null;
}

/** A sentence as heard: case, punctuation and apostrophe style do not matter. */
export function normalizeDictation(value: string): string {
  return value
    .normalize('NFC')
    .toLocaleLowerCase('fr')
    .replace(/[’`´]/g, "'")
    .replace(/[«»"“”.,!?;:…()—–]/g, ' ')
    .replace(/\s*'\s*/g, "'")
    .replace(/\s*-\s*/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Dictation check: «exact» when the words match, «near» for a slip that does
 * not change what was heard (a missing accent, one or two letters in a long
 * sentence), «wrong» otherwise.
 */
export function checkDictation(userAnswer: string, correctAnswer: string): 'exact' | 'near' | 'wrong' {
  const user = normalizeDictation(userAnswer);
  const correct = normalizeDictation(correctAnswer);
  if (!user) return 'wrong';
  if (user === correct) return 'exact';
  const bare = (value: string) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '');
  if (bare(user) === bare(correct)) return 'near';
  const allowed = correct.length >= 24 ? 2 : correct.length >= 10 ? 1 : 0;
  return editDistance(user, correct) <= allowed ? 'near' : 'wrong';
}
