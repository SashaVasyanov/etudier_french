/**
 * Builds public/data/phrases_ja.json for «Соберите фразу» in Japanese: example
 * sentences cut into tiles (a word or a particle each) and the parts that may
 * change places. Japanese word order is free before the predicate, so a phrase
 * is only used when every right order can be listed: one clause, one sentence.
 * One phrase per word, by word id: { e: which example, t: tiles, u: how many
 * tiles move together, f: the first part stays first }.
 *
 *   node scripts/build_japanese_phrases.mjs
 */
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import kuromoji from 'kuromoji';

const root = new URL('../', import.meta.url);
const context = JSON.parse(fs.readFileSync(new URL('public/data/word_context_ja.json', root), 'utf8'));
const OUTPUT = new URL('public/data/phrases_ja.json', root);

const toHiragana = (text) => text.replace(/[\u30a1-\u30f6]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0x60));
const hasKanji = (text) => /[\p{Script=Han}々]/u.test(text);
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Adverbs of degree stand right before an adjective (とても暑い); with a verb
// they may move (日本語が少し分かります = 少し日本語が分かります).
const DEGREE = new Set(['とても', 'もっと', '一番', 'すごく', '少し', 'ちょっと', 'かなり', '本当に', '大変', 'たいへん', 'だいぶ', '非常に', '最も', 'より']);
// Never the first half of a compound: 毎日|車, not 毎日車.
const TIME = /^([毎今昨明来先翌](日|朝|晩|夜|週|月|年|度)|一日中|時々|最近|昔|今)$/;
const INDEPENDENT = new Set(['名詞', '動詞', '形容詞', '副詞', '連体詞', '接続詞', '感動詞', '接頭詞']);

function isParticleTile(token) {
  return token.pos === '助詞' && ['格助詞', '係助詞', '連体化', '並立助詞', '副助詞', '副助詞／並立助詞／終助詞'].includes(token.pos_detail_1);
}

/** The sentence as clause parts (文節), or null when it is not one plain clause. */
function toParts(tokens) {
  const parts = [];
  let previous = null;
  for (const token of tokens) {
    const isMark = token.pos === '記号';
    const attaches =
      !INDEPENDENT.has(token.pos)
      || ['接尾', '非自立'].includes(token.pos_detail_1)
      || previous?.pos === '接頭詞'
      || (/^[朝昼晩夕]$/.test(previous?.surface_form ?? '') && /^(ご飯|御飯|ごはん)$/.test(token.surface_form))
      || (previous?.pos === '名詞' && token.pos === '名詞' && !TIME.test(previous.surface_form) && token.pos_detail_1 !== '代名詞' && previous.pos_detail_1 !== '副詞可能' && token.pos_detail_1 !== '副詞可能')
      || (previous?.pos === '名詞' && previous.pos_detail_1 === 'サ変接続' && ['する', '出来る', 'できる', 'くださる', '下さる'].includes(token.basic_form));
    if (parts.length === 0 || (!attaches && !isMark)) parts.push([]);
    parts[parts.length - 1].push(token);
    if (!isMark) previous = token;
  }
  return parts;
}

/** «modifier» goes right before the next part; «free» may move; null = not a plain clause. */
function roleOf(part, isLast, nextToken) {
  if (isLast) return 'predicate';
  const words = part.filter((token) => token.pos !== '記号');
  const head = words[0];
  const last = words[words.length - 1];
  if (head.pos === '連体詞') return 'modifier';
  if (head.pos === '感動詞' || head.pos === '接続詞') return 'opening';
  if (head.pos === '副詞') {
    if (words.length > 1 && last.pos !== '助詞') return null;
    const beforeQuality = nextToken?.pos === '形容詞' || nextToken?.pos === '副詞' || nextToken?.pos_detail_1 === '形容動詞語幹';
    if (DEGREE.has(head.surface_form) && beforeQuality) return 'modifier';
    // もう一度, もう一つ
    return head.surface_form === 'もう' && nextToken?.pos_detail_1 === '数' ? 'modifier' : 'free';
  }
  if (words.some((token) => token.pos === '動詞' && token.pos_detail_1 === '自立')) return null;
  if (words.some((token) => token.pos === '助詞' && token.pos_detail_1 === '接続助詞')) return null;
  if (last.pos === '形容詞') return words.length === 1 ? (last.conjugated_form === '基本形' || last.conjugated_form === '体言接続' ? 'modifier' : last.conjugated_form?.startsWith('連用') ? 'free' : null) : null;
  if (last.pos === '助動詞') return last.surface_form === 'な' ? 'modifier' : null;
  if (last.pos === '助詞') {
    if (last.surface_form === 'の') return 'modifier';
    if (last.pos_detail_1 === '並立助詞' || last.surface_form === 'や') return 'modifier';
    // «AとB»: a list, not «together with», when a noun part follows.
    if (last.surface_form === 'と') return 'list-or-free';
    return isParticleTile(last) ? 'free' : null;
  }
  // A bare noun of time or amount: 毎日, 今日, 三つ.
  if (last.pos === '名詞' && (words.every((token) => token.pos === '名詞'))) return 'free';
  return null;
}

function toTiles(part) {
  const tiles = [];
  let isParticle = false;
  for (const token of part.filter((item) => item.pos !== '記号')) {
    const particle = isParticleTile(token) && tiles.length > 0;
    const spoken = toHiragana(token.reading ?? token.surface_form);
    if (tiles.length === 0 || (particle && !isParticle)) tiles.push({ text: token.surface_form, spoken });
    else {
      tiles[tiles.length - 1].text += token.surface_form;
      tiles[tiles.length - 1].spoken += spoken;
    }
    isParticle = particle;
  }
  return tiles;
}

/** Reading of every tile, cut out of the reading of the whole sentence. */
function readTiles(tiles, reading) {
  const pattern = tiles
    // The analyser's reading first; where the written reading differs (昨日 きのう), whatever fits.
    .map(({ text: tile, spoken }) => `(${escape(spoken)}|${tile.split(/([\p{Script=Han}々]+)/u).filter(Boolean).map((piece) => (hasKanji(piece) ? '[\\u3041-\\u3096ー]+?' : escape(toHiragana(piece)))).join('')})`)
    .join('');
  const match = new RegExp(`^${pattern}$`).exec(toHiragana(reading).replace(/[、。！？!?・\s]/g, ''));
  return match ? match.slice(1) : null;
}

const tokenizer = await new Promise((resolve, reject) => {
  kuromoji.builder({ dicPath: fileURLToPath(new URL('node_modules/kuromoji/dict/', root)) })
    .build((error, built) => (error ? reject(error) : resolve(built)));
});

/** The sentence as tiles with their readings and movable parts, or null. */
function toPhrase({ original, reading, form }) {
  if (!reading || original.length > 28) return null;
  // The analyser takes kana そうじ (уборка) for そう.
  if (original.includes('そうじ')) return null;
  if (/[「」『』（）()0-9０-９A-Za-zＡ-Ｚａ-ｚ]/.test(original) || /[。！？!?].+/.test(original)) return null;
  const parts = toParts(tokenizer.tokenize(original));
  const next = (index) => parts[index + 1]?.find((token) => token.pos !== '記号');
  const roles = parts.map((part, index) => roleOf(part, index === parts.length - 1, next(index)));
  if (roles.includes(null)) return null;
  for (const [index, role] of roles.entries()) {
    if (role === 'list-or-free') roles[index] = next(index)?.pos === '名詞' && index + 1 < parts.length - 1 ? 'modifier' : 'free';
  }
  if (roles.some((role, index) => role === 'opening' && index > 0)) return null;
  // 私が好きな町, 髪が長い人: a clause inside the sentence; its parts cannot move freely.
  const describes = (part) => part.some((token) => token.pos === '形容詞' || token.pos_detail_1 === '形容動詞語幹');
  for (let index = 1; index < parts.length; index += 1) {
    if (roles[index] !== 'modifier' || !describes(parts[index])) continue;
    let before = index - 1;
    while (before > 0 && roles[before] === 'modifier' && !describes(parts[before]) && parts[before][0].pos === '副詞') before -= 1;
    const last = parts[before].filter((token) => token.pos !== '記号').pop();
    if (last?.surface_form === 'が') return null;
  }
  const predicate = parts[parts.length - 1].find((token) => token.pos !== '記号');
  if (!predicate || !['動詞', '形容詞', '名詞', '接頭詞', '副詞'].includes(predicate.pos)) return null;

  const tileGroups = parts.map(toTiles);
  const pieces = tileGroups.flat();
  const tiles = pieces.map((piece) => piece.text);
  if (tiles.length < 3 || tiles.length > 8) return null;
  // A particle glued to the noun after it: the sentence was cut wrongly.
  if (tiles.some((tile) => /^[のをがにへ]./u.test(tile) && hasKanji(tile) || /^のこと/.test(tile))) return null;
  // The studied word stays whole: 昼御飯, not 昼 and 御飯.
  const joined = tiles.join('');
  const start = joined.indexOf(form.replace(/[、。]/g, ''));
  if (start < 0) return null;
  let position = 0;
  for (const tile of tiles.slice(0, -1)) {
    position += tile.length;
    if (position > start && position < start + form.length) return null;
  }
  const readings = readTiles(pieces, reading);
  if (!readings) return null;
  // A kanji is read with one to four kana: anything else means a wrong cut.
  if (tiles.some((tile, index) => {
    const kanji = tile.match(/[\p{Script=Han}々]/gu)?.length ?? 0;
    const spoken = readings[index].length - ([...tile].length - kanji);
    return kanji > 0 && (spoken < kanji * 0.9 || spoken > kanji * 4);
  })) return null;
  // Parts with their modifiers move together.
  const units = [];
  let open = false;
  for (const [index, role] of roles.entries()) {
    if (open) units[units.length - 1] += tileGroups[index].length;
    else units.push(tileGroups[index].length);
    open = role === 'modifier';
  }
  const fixed = roles[0] === 'opening' ? 1 : 0;
  if (units.length - 1 - fixed > 4) return null;
  return {
    t: tiles.map((tile, index) => (readings[index] !== tile ? [tile, readings[index]] : tile)),
    u: units,
    ...(fixed ? { f: 1 } : {}),
  };
}

const phrases = {};
let words = 0;
for (const [id, { examples }] of Object.entries(context)) {
  words += 1;
  const found = examples.map((example, e) => ({ e, phrase: toPhrase(example) })).filter((item) => item.phrase);
  // Four to six tiles make a puzzle; three are too easy, eight too long.
  const cost = ({ e, phrase }) => Math.max(0, 4 - phrase.t.length) * 2 + Math.max(0, phrase.t.length - 6) * 2 + e * 0.5;
  found.sort((left, right) => cost(left) - cost(right));
  if (found[0]) phrases[id] = { e: found[0].e, ...found[0].phrase };
}
fs.writeFileSync(OUTPUT, JSON.stringify(phrases));
console.log(`phrases for ${Object.keys(phrases).length} of ${words} words, ${Math.round(fs.statSync(OUTPUT).size / 1024)} KB`);
