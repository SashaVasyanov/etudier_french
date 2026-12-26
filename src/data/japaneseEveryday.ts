import type { JlptLevel, Word } from '../types';
import { kanaToRomaji } from '../lib/utils';

/*
 * Everyday words neither the subtitle-based core list nor the N5 list had:
 * greetings, «мы», «думать», «помогать», «мечта»… Written for étudier.
 */
export interface EverydaySeed {
  id: string;
  original: string;
  translation: string;
  /** Hiragana; romaji is spelled from it. */
  reading: string;
  example_original: string;
  example_reading: string;
  example_translation: string;
  part_of_speech: string;
  jlpt: JlptLevel;
  /** The drawing shown until the word has a picture (see lib/wordImages). */
  illustrationType?: string;
}

export function everyday({ reading, jlpt, ...seed }: EverydaySeed): Word {
  // Words that end in the particle は (こんにちは, または, 実は) are said «wa».
  const spoken = ['interjection', 'conjunction', 'adverb'].includes(seed.part_of_speech) && seed.original.endsWith('は') ? reading.replace(/は$/, 'わ') : reading;
  return {
    ...seed,
    transcription: `[${reading} · ${kanaToRomaji(spoken)}]`,
    level: 'A1',
    jlpt,
    tags: [jlpt, 'базовое'],
    language: 'japanese',
    audio_original: '',
    packIds: [],
    source: 'core',
  };
}

export const JAPANESE_EVERYDAY_WORDS: Word[] = [
  everyday({"id":"ja-d-001","original":"こんにちは","translation":"здравствуйте, добрый день","reading":"こんにちは","example_original":"こんにちは、田中さん。","example_reading":"こんにちは、たなかさん。","example_translation":"Здравствуйте, Танака-сан.","part_of_speech":"interjection","jlpt":"N5"}),
  everyday({"id":"ja-d-002","original":"おはようございます","translation":"доброе утро","reading":"おはようございます","example_original":"先生、おはようございます。","example_reading":"せんせい、おはようございます。","example_translation":"Доброе утро, учитель.","part_of_speech":"interjection","jlpt":"N5"}),
  everyday({"id":"ja-d-003","original":"こんばんは","translation":"добрый вечер","reading":"こんばんは","example_original":"こんばんは、山田さん。","example_reading":"こんばんは、やまださん。","example_translation":"Добрый вечер, Ямада-сан.","part_of_speech":"interjection","jlpt":"N5"}),
  everyday({"id":"ja-d-004","original":"おやすみなさい","translation":"спокойной ночи","reading":"おやすみなさい","example_original":"もう寝ます。おやすみなさい。","example_reading":"もうねます。おやすみなさい。","example_translation":"Я уже ложусь. Спокойной ночи.","part_of_speech":"interjection","jlpt":"N5"}),
  everyday({"id":"ja-d-005","original":"はじめまして","translation":"приятно познакомиться","reading":"はじめまして","example_original":"はじめまして、田中です。","example_reading":"はじめまして、たなかです。","example_translation":"Приятно познакомиться, я Танака.","part_of_speech":"interjection","jlpt":"N5"}),
  everyday({"id":"ja-d-006","original":"すみません","translation":"извините, простите","reading":"すみません","example_original":"すみません、駅はどこですか。","example_reading":"すみません、えきはどこですか。","example_translation":"Извините, где станция?","part_of_speech":"interjection","jlpt":"N5"}),
  everyday({"id":"ja-d-007","original":"ごめんなさい","translation":"прости(те) меня","reading":"ごめんなさい","example_original":"ごめんなさい、忘れました。","example_reading":"ごめんなさい、わすれました。","example_translation":"Простите, я забыл.","part_of_speech":"interjection","jlpt":"N5"}),
  everyday({"id":"ja-d-008","original":"お願いします","translation":"пожалуйста (просьба)","reading":"おねがいします","example_original":"お水をお願いします。","example_reading":"おみずをおねがいします。","example_translation":"Воды, пожалуйста.","part_of_speech":"interjection","jlpt":"N5"}),
  everyday({"id":"ja-d-009","original":"いただきます","translation":"приступим к еде (говорят перед едой)","reading":"いただきます","example_original":"みんなで「いただきます」と言います。","example_reading":"みんなで「いただきます」といいます。","example_translation":"Все вместе говорят «итадакимас».","part_of_speech":"interjection","jlpt":"N5"}),
  everyday({"id":"ja-d-010","original":"ごちそうさまでした","translation":"спасибо за еду (говорят после еды)","reading":"ごちそうさまでした","example_original":"ごちそうさまでした。おいしかったです。","example_reading":"ごちそうさまでした。おいしかったです。","example_translation":"Спасибо за еду. Было вкусно.","part_of_speech":"interjection","jlpt":"N5"}),
  everyday({"id":"ja-d-011","original":"さようなら","translation":"до свидания, прощай","reading":"さようなら","example_original":"先生、さようなら。","example_reading":"せんせい、さようなら。","example_translation":"До свидания, учитель.","part_of_speech":"interjection","jlpt":"N5"}),
  everyday({"id":"ja-d-012","original":"思う","translation":"думать, считать","reading":"おもう","example_original":"明日は雨だと思います。","example_reading":"あしたはあめだとおもいます。","example_translation":"Думаю, завтра будет дождь.","part_of_speech":"verb","jlpt":"N4"}),
  everyday({"id":"ja-d-013","original":"日本語","translation":"японский язык","reading":"にほんご","example_original":"私は日本語を勉強します。","example_reading":"わたしはにほんごをべんきょうします。","example_translation":"Я учу японский.","part_of_speech":"noun","jlpt":"N5"}),
  everyday({"id":"ja-d-014","original":"私たち","translation":"мы","reading":"わたしたち","example_original":"私たちは友達です。","example_reading":"わたしたちはともだちです。","example_translation":"Мы друзья.","part_of_speech":"pronoun","jlpt":"N5"}),
  everyday({"id":"ja-d-015","original":"彼","translation":"он; парень (бойфренд)","reading":"かれ","example_original":"彼は先生です。","example_reading":"かれはせんせいです。","example_translation":"Он учитель.","part_of_speech":"pronoun","jlpt":"N4"}),
  everyday({"id":"ja-d-016","original":"心配","translation":"беспокойство, тревога","reading":"しんぱい","example_original":"心配しないでください。","example_reading":"しんぱいしないでください。","example_translation":"Не беспокойтесь.","part_of_speech":"noun","jlpt":"N4"}),
  everyday({"id":"ja-d-017","original":"料理","translation":"блюдо; приготовление еды","reading":"りょうり","example_original":"母の料理はおいしいです。","example_reading":"ははのりょうりはおいしいです。","example_translation":"Мамина еда вкусная.","part_of_speech":"noun","jlpt":"N5"}),
  everyday({"id":"ja-d-018","original":"練習","translation":"упражнение, тренировка","reading":"れんしゅう","example_original":"毎日ピアノの練習をします。","example_reading":"まいにちぴあののれんしゅうをします。","example_translation":"Я каждый день упражняюсь на пианино.","part_of_speech":"noun","jlpt":"N5"}),
  everyday({"id":"ja-d-019","original":"夢","translation":"сон; мечта","reading":"ゆめ","example_original":"昨日怖い夢を見ました。","example_reading":"きのうこわいゆめをみました。","example_translation":"Вчера мне приснился страшный сон.","part_of_speech":"noun","jlpt":"N4"}),
  everyday({"id":"ja-d-020","original":"心","translation":"сердце, душа","reading":"こころ","example_original":"彼女は心が優しいです。","example_reading":"かのじょはこころがやさしいです。","example_translation":"У неё доброе сердце.","part_of_speech":"noun","jlpt":"N4"}),
  everyday({"id":"ja-d-021","original":"昔","translation":"давно, в старину","reading":"むかし","example_original":"昔、ここに学校がありました。","example_reading":"むかし、ここにがっこうがありました。","example_translation":"Раньше здесь была школа.","part_of_speech":"noun","jlpt":"N4"}),
  everyday({"id":"ja-d-022","original":"意味","translation":"значение, смысл","reading":"いみ","example_original":"このことばの意味は何ですか。","example_reading":"このことばのいみはなんですか。","example_translation":"Что значит это слово?","part_of_speech":"noun","jlpt":"N5"}),
  everyday({"id":"ja-d-023","original":"答え","translation":"ответ","reading":"こたえ","example_original":"答えは正しいです。","example_reading":"こたえはただしいです。","example_translation":"Ответ правильный.","part_of_speech":"noun","jlpt":"N4"}),
  everyday({"id":"ja-d-024","original":"変わる","translation":"меняться","reading":"かわる","example_original":"天気が変わりました。","example_reading":"てんきがかわりました。","example_translation":"Погода изменилась.","part_of_speech":"verb","jlpt":"N4"}),
  everyday({"id":"ja-d-025","original":"手伝う","translation":"помогать","reading":"てつだう","example_original":"母を手伝います。","example_reading":"ははをてつだいます。","example_translation":"Я помогаю маме.","part_of_speech":"verb","jlpt":"N4"}),
  everyday({"id":"ja-d-026","original":"信じる","translation":"верить","reading":"しんじる","example_original":"あなたを信じています。","example_reading":"あなたをしんじています。","example_translation":"Я верю тебе.","part_of_speech":"verb","jlpt":"N3"}),
  everyday({"id":"ja-d-027","original":"考える","translation":"думать, обдумывать","reading":"かんがえる","example_original":"よく考えてください。","example_reading":"よくかんがえてください。","example_translation":"Хорошо подумайте.","part_of_speech":"verb","jlpt":"N4"}),
  everyday({"id":"ja-d-028","original":"間違える","translation":"ошибаться","reading":"まちがえる","example_original":"電車を間違えました。","example_reading":"でんしゃをまちがえました。","example_translation":"Я сел не на тот поезд.","part_of_speech":"verb","jlpt":"N4"}),
  everyday({"id":"ja-d-029","original":"頑張る","translation":"стараться","reading":"がんばる","example_original":"試験を頑張ります。","example_reading":"しけんをがんばります。","example_translation":"Я постараюсь на экзамене.","part_of_speech":"verb","jlpt":"N3"}),
  everyday({"id":"ja-d-030","original":"笑う","translation":"смеяться, улыбаться","reading":"わらう","example_original":"子供が笑っています。","example_reading":"こどもがわらっています。","example_translation":"Ребёнок смеётся.","part_of_speech":"verb","jlpt":"N4"}),
  everyday({"id":"ja-d-031","original":"直す","translation":"чинить, исправлять","reading":"なおす","example_original":"父が時計を直しました。","example_reading":"ちちがとけいをなおしました。","example_translation":"Отец починил часы.","part_of_speech":"verb","jlpt":"N4"}),
  everyday({"id":"ja-d-032","original":"生きる","translation":"жить, быть живым","reading":"いきる","example_original":"魚は水の中で生きています。","example_reading":"さかなはみずのなかでいきています。","example_translation":"Рыбы живут в воде.","part_of_speech":"verb","jlpt":"N4"}),
  everyday({"id":"ja-d-033","original":"だから","translation":"поэтому","reading":"だから","example_original":"雨です。だから行きません。","example_reading":"あめです。だからいきません。","example_translation":"Идёт дождь. Поэтому я не пойду.","part_of_speech":"conjunction","jlpt":"N5"}),
  everyday({"id":"ja-d-034","original":"そして","translation":"и, затем","reading":"そして","example_original":"朝起きます。そして顔を洗います。","example_reading":"あさおきます。そしてかおをあらいます。","example_translation":"Утром я встаю. Затем умываюсь.","part_of_speech":"conjunction","jlpt":"N5"}),
  everyday({"id":"ja-d-035","original":"やっぱり","translation":"всё-таки; как и думал","reading":"やっぱり","example_original":"やっぱり雨が降りました。","example_reading":"やっぱりあめがふりました。","example_translation":"Как я и думал, пошёл дождь.","part_of_speech":"adverb","jlpt":"N3"}),
  everyday({"id":"ja-d-036","original":"ずっと","translation":"всё время; гораздо","reading":"ずっと","example_original":"昨日はずっと家にいました。","example_reading":"きのうはずっといえにいました。","example_translation":"Вчера я весь день был дома.","part_of_speech":"adverb","jlpt":"N4"}),
  everyday({"id":"ja-d-037","original":"本当に","translation":"действительно, правда","reading":"ほんとうに","example_original":"本当にありがとうございます。","example_reading":"ほんとうにありがとうございます。","example_translation":"Большое вам спасибо.","part_of_speech":"adverb","jlpt":"N5"}),
  everyday({"id":"ja-d-038","original":"すごい","translation":"потрясающий, удивительный","reading":"すごい","example_original":"すごい雨ですね。","example_reading":"すごいあめですね。","example_translation":"Ну и ливень!","part_of_speech":"adjective","jlpt":"N4"}),
  everyday({"id":"ja-d-039","original":"美しい","translation":"красивый, прекрасный","reading":"うつくしい","example_original":"京都の秋は美しいです。","example_reading":"きょうとのあきはうつくしいです。","example_translation":"Осень в Киото прекрасна.","part_of_speech":"adjective","jlpt":"N4"}),
];
