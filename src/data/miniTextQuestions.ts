/**
 * Questions on the short texts. They are asked in Russian, so that they check
 * the understanding of the text and not of the question; the wrong options
 * come from the same situation (often from the same text).
 */
export interface MiniTextQuestion {
  question: string;
  /** The first one is right; they are shuffled when shown. */
  options: readonly [string, string, string];
  /** The sentence of the text (from 0) with the answer. */
  sentence: number;
}

export const MINI_TEXT_QUESTIONS: Readonly<Record<string, readonly MiniTextQuestion[]>> = {
  'fr-ma-journee': [
    { question: 'Во сколько герой встаёт?', options: ['В семь', 'В шесть', 'В восемь'], sentence: 0 },
    { question: 'Как он добирается до работы?', options: ['На автобусе', 'На машине', 'Пешком'], sentence: 2 },
    { question: 'Что он делает вечером?', options: ['Читает дома', 'Пьёт кофе с друзьями', 'Смотрит фильм'], sentence: 3 },
  ],
  'fr-au-cafe': [
    { question: 'Что заказал посетитель?', options: ['Чай', 'Кофе', 'Стакан молока'], sentence: 0 },
    { question: 'С чем он его пьёт?', options: ['С молоком', 'С сахаром', 'С молоком и сахаром'], sentence: 2 },
    { question: 'Сколько стоит заказ?', options: ['Три евро', 'Два евро', 'Тринадцать евро'], sentence: 3 },
  ],
  'fr-ma-famille': [
    { question: 'Кем работает мама?', options: ['Учительницей', 'Врачом', 'Продавщицей'], sentence: 1 },
    { question: 'Сколько лет брату?', options: ['Десять', 'Двенадцать', 'Шесть'], sentence: 2 },
    { question: 'Где семья собирается по воскресеньям?', options: ['У бабушки', 'В ресторане', 'У брата'], sentence: 3 },
  ],
  'fr-le-temps': [
    { question: 'Какая погода сегодня?', options: ['Солнечно и жарко', 'Идёт дождь', 'Холодно и ветрено'], sentence: 1 },
    { question: 'Что будет завтра?', options: ['Дождь', 'Снег', 'Такая же погода'], sentence: 2 },
    { question: 'Что герой возьмёт с собой?', options: ['Зонт', 'Пальто', 'Солнечные очки'], sentence: 3 },
  ],
  'fr-au-marche': [
    { question: 'Когда герой ходит на рынок?', options: ['По субботам', 'По воскресеньям', 'Каждый день'], sentence: 0 },
    { question: 'Чего нет в списке его покупок?', options: ['Хлеба', 'Сыра', 'Помидоров'], sentence: 1 },
    { question: 'Как он платит?', options: ['Картой', 'Наличными', 'Телефоном'], sentence: 3 },
  ],
  'fr-voyage-paris': [
    { question: 'На чём они едут в Париж?', options: ['На поезде', 'На самолёте', 'На машине'], sentence: 0 },
    { question: 'Что они там посещают?', options: ['Музей и Эйфелеву башню', 'Театр и рынок', 'Парк и замок'], sentence: 1 },
    { question: 'Где они ужинают?', options: ['В маленьком ресторане', 'В гостинице', 'У друзей'], sentence: 2 },
  ],
  'fr-mon-ami': [
    { question: 'С кем живёт Поль?', options: ['С женой', 'С родителями', 'Один'], sentence: 1 },
    { question: 'Что он любит?', options: ['Футбол и музыку', 'Кино и книги', 'Теннис и танцы'], sentence: 2 },
    { question: 'Как друзья поддерживают связь?', options: ['Часто говорят по телефону', 'Пишут письма', 'Видятся каждый день'], sentence: 3 },
  ],
  'fr-appartement': [
    { question: 'Какая у героя квартира?', options: ['Маленькая', 'Большая', 'Новая'], sentence: 0 },
    { question: 'Какой комнаты нет в описании?', options: ['Гостиной', 'Кухни', 'Спальни'], sentence: 1 },
    { question: 'Что видно из окна?', options: ['Сад', 'Улицу', 'Реку'], sentence: 2 },
  ],
  'fr-week-end': [
    { question: 'Что верно про выходные героя?', options: ['Он не работает', 'Он рано встаёт', 'Он ужинает в ресторане'], sentence: 0 },
    { question: 'Чем он занят днём?', options: ['Катается на велосипеде', 'Спит', 'Гуляет с друзьями по городу'], sentence: 2 },
    { question: 'Для кого он готовит ужин?', options: ['Для друзей', 'Для родителей', 'Только для себя'], sentence: 3 },
  ],
  'fr-chez-le-medecin': [
    { question: 'Что болит у героя?', options: ['Голова', 'Живот', 'Горло'], sentence: 0 },
    { question: 'Что советует врач?', options: ['Лежать в постели', 'Больше гулять', 'Сходить в аптеку'], sentence: 1 },
    { question: 'Чего герой ждёт завтра?', options: ['Ему станет лучше', 'Он снова пойдёт к врачу', 'Он выйдет на работу'], sentence: 3 },
  ],
  'fr-a-l-ecole': [
    { question: 'Что сестра не любит?', options: ['Спорт', 'Музыку', 'Школу'], sentence: 1 },
    { question: 'С кем она обедает?', options: ['С подругами', 'С братом', 'С мамой'], sentence: 2 },
    { question: 'Что она делает после школы?', options: ['Уроки', 'Спорт', 'Ужин'], sentence: 3 },
  ],
  'fr-une-lettre': [
    { question: 'Кто написал это письмо?', options: ['Софи', 'Мари', 'Мама Мари'], sentence: 3 },
    { question: 'Какая у неё погода?', options: ['Холодно', 'Тепло', 'Идёт дождь'], sentence: 1 },
    { question: 'Что она ищет?', options: ['Работу в банке', 'Новую квартиру', 'Подругу'], sentence: 2 },
  ],
  'ja-watashi-no-ichinichi': [
    { question: 'Во сколько герой встаёт?', options: ['В семь', 'В шесть', 'В девять'], sentence: 0 },
    { question: 'Что он ест на завтрак?', options: ['Хлеб', 'Рис', 'Яйца'], sentence: 1 },
    { question: 'Как он едет на работу?', options: ['На электричке', 'На машине', 'На автобусе'], sentence: 2 },
  ],
  'ja-resutoran': [
    { question: 'С кем герой ходил в ресторан?', options: ['С другом', 'С семьёй', 'Один'], sentence: 0 },
    { question: 'Что он заказал?', options: ['Суши', 'Рамэн', 'Рыбу с рисом'], sentence: 1 },
    { question: 'Хочет ли он пойти туда ещё раз?', options: ['Да, хочет', 'Нет, было невкусно', 'Нет, слишком дорого'], sentence: 3 },
  ],
  'ja-kazoku': [
    { question: 'Сколько человек в семье?', options: ['Четыре', 'Три', 'Пять'], sentence: 0 },
    { question: 'Кто в семье врач?', options: ['Мама', 'Отец', 'Младший брат'], sentence: 1 },
    { question: 'Что они делают по выходным?', options: ['Гуляют в парке', 'Ходят в ресторан', 'Смотрят фильмы'], sentence: 3 },
  ],
  'ja-tenki': [
    { question: 'Какое сегодня небо?', options: ['Голубое', 'Серое', 'В облаках'], sentence: 1 },
    { question: 'Что говорят о завтрашней погоде?', options: ['Будет дождь', 'Будет жарко', 'Пойдёт снег'], sentence: 2 },
    { question: 'Что герой возьмёт с собой?', options: ['Зонт', 'Шапку', 'Воду'], sentence: 3 },
  ],
  'ja-kaimono': [
    { question: 'Когда герой ходил в универмаг?', options: ['В воскресенье', 'В субботу', 'Вчера'], sentence: 0 },
    { question: 'Что он хотел купить?', options: ['Туфли', 'Шляпу', 'Зонт'], sentence: 1 },
    { question: 'Что он говорит о белых туфлях?', options: ['Дороговаты, но очень понравились', 'Дешёвые, но не понравились', 'Оказались малы'], sentence: 3 },
  ],
  'ja-eki-de': [
    { question: 'Что ищет прохожий?', options: ['Станцию', 'Банк', 'Гостиницу'], sentence: 0 },
    { question: 'Как сначала нужно идти?', options: ['Прямо', 'Налево', 'Через мост'], sentence: 1 },
    { question: 'Что нужно сделать у банка?', options: ['Повернуть направо', 'Повернуть налево', 'Перейти дорогу'], sentence: 2 },
  ],
  'ja-shuumatsu': [
    { question: 'Во что герой играл в субботу утром?', options: ['В теннис', 'В футбол', 'В бейсбол'], sentence: 0 },
    { question: 'Чем он занимался днём?', options: ['Убирал комнату', 'Готовил обед', 'Спал'], sentence: 1 },
    { question: 'Кому он написал письмо?', options: ['Другу', 'Маме', 'Учителю'], sentence: 2 },
  ],
  'ja-nihongo': [
    { question: 'Как часто герой учит японский?', options: ['Каждый день', 'По выходным', 'Раз в неделю'], sentence: 0 },
    { question: 'Что ему пока даётся трудно?', options: ['Кандзи', 'Хирагана', 'Катакана'], sentence: 2 },
    { question: 'Что он хочет сделать в следующем году?', options: ['Съездить в Японию', 'Сдать экзамен', 'Найти работу'], sentence: 3 },
  ],
};
