export const CLASSES = [
  { id: 'warrior', name: 'Воин', color: '#c07845', icon: '/img/classes/warrior.png' },
  { id: 'ranger', name: 'Рейнджер', color: '#7fa85a', icon: '/img/classes/ranger.png' },
  { id: 'witch', name: 'Ведьма', color: '#9a72c4', icon: '/img/classes/witch.png' },
  { id: 'sorceress', name: 'Чародейка', color: '#5aa8c4', icon: '/img/classes/sorceress.png' },
  { id: 'monk', name: 'Монах', color: '#c9b26a', icon: '/img/classes/monk.png' },
  { id: 'mercenary', name: 'Наёмник', color: '#98a0ad', icon: '/img/classes/mercenary.png' },
  { id: 'huntress', name: 'Охотница', color: '#c46c80', icon: '/img/classes/huntress.png' },
  { id: 'druid', name: 'Друид', color: '#7f9a72', icon: '/img/classes/druid.png' }
];

export const ACTS = [
  { id: 1, name: 'Акт I', region: 'Огам', color: '#7f8f6a' },
  { id: 2, name: 'Акт II', region: 'Вастири', color: '#b08a52' },
  { id: 3, name: 'Акт III', region: 'Утзаал', color: '#5f8f8a' },
  { id: 4, name: 'Акт IV', region: 'Нгамакануи', color: '#4a9a6a' },
  { id: 5, name: 'Акт V', region: 'Ориат', color: '#9a6a4a' },
  { id: 6, name: 'Акт VI', region: 'Сны (Азмери?)', color: '#6a5f8a' },
  { id: 7, name: 'Атлас', region: 'Эндгейм', color: '#8f5f6a' }
];

export const LOCATIONS = [
  // Акт I
  { name: 'Берег реки', act: 1, level: 2, weight: 3 },
  { name: 'Клирфелл', act: 1, level: 4, weight: 4 },
  { name: 'Красная долина', act: 1, level: 12, weight: 5 },
  { name: 'Грязевая нора', act: 1, level: 6, weight: 3 },
  { name: 'Грелвуд', act: 1, level: 8, weight: 4 },
  { name: 'Мрачная чаща', act: 1, level: 9, weight: 3 },
  { name: 'Охотничьи угодья', act: 1, level: 10, weight: 3 },
  { name: 'Фрейторн', act: 1, level: 11, weight: 2 },
  { name: 'Кладбище Вечных', act: 1, level: 13, weight: 4 },
  { name: 'Фермы Огама', act: 1, level: 14, weight: 3 },
  { name: 'Деревня Огам', act: 1, level: 16, weight: 4 },
  { name: 'Поместье Огам', act: 1, level: 19, weight: 6 },
  // Акт II
  { name: 'Окрестности Вастири', act: 2, level: 24, weight: 5 },
  { name: 'Карьер Мавдуна', act: 2, level: 22, weight: 3 },
  { name: 'Шахта Мавдуна', act: 2, level: 23, weight: 3 },
  { name: 'Проход Предателя', act: 2, level: 23, weight: 3 },
  { name: 'Врата Халани', act: 2, level: 26, weight: 4 },
  { name: 'Испытание Сехем', act: 2, level: 28, weight: 3 },
  { name: 'Грот Титанов', act: 2, level: 27, weight: 3 },
  { name: 'Кет', act: 2, level: 25, weight: 3 },
  { name: 'Затерянный город', act: 2, level: 26, weight: 3 },
  { name: 'Костяные ямы', act: 2, level: 27, weight: 3 },
  { name: 'Шпили Дешара', act: 2, level: 28, weight: 3 },
  { name: 'Авангард «Дредноут»', act: 2, level: 30, weight: 6 },
  // Акт III
  { name: 'Песчаное болото', act: 3, level: 32, weight: 4 },
  { name: 'Руины джунглей', act: 3, level: 33, weight: 4 },
  { name: 'Азакское болото', act: 3, level: 33, weight: 4 },
  { name: 'Химерные топи', act: 3, level: 34, weight: 3 },
  { name: 'Утзаал', act: 3, level: 34, weight: 4 },
  { name: 'Машинариум Джикуани', act: 3, level: 35, weight: 5 },
  { name: 'Святилище Джикуани', act: 3, level: 35, weight: 3 },
  { name: 'Расплавленный свод', act: 3, level: 36, weight: 4 },
  { name: 'Вершина Скверны', act: 3, level: 37, weight: 5 },
  { name: 'Храм Топека', act: 3, level: 38, weight: 3 },
  { name: 'Чёрные покои', act: 3, level: 40, weight: 6 },
  // Акт IV — Нгамакануи (каруйский архипелаг)
  { name: 'Остров Родичей', act: 4, level: 43, weight: 4 },
  { name: 'Вулканические пустоты', act: 4, level: 44, weight: 4 },
  { name: 'Конец пути', act: 4, level: 46, weight: 4 },
  { name: 'Остров Вакапану', act: 4, level: 45, weight: 3 },
  { name: 'Поющие пещеры', act: 4, level: 47, weight: 4 },
  { name: 'Чертоги мёртвых', act: 4, level: 48, weight: 3 },
  { name: 'Одиночная камера', act: 4, level: 48, weight: 3 },
  { name: 'Остров Шрайков', act: 4, level: 49, weight: 3 },
  { name: 'Арастас', act: 4, level: 50, weight: 4 },
  { name: 'Раскопки', act: 4, level: 51, weight: 4 },
  { name: 'Сердце племени', act: 4, level: 52, weight: 6 },
  // Акт V — Ориат
  { name: 'Гавань Ориата', act: 5, level: 54, weight: 4 },
  { name: 'Трущобы Теополиса', act: 5, level: 54, weight: 5 },
  { name: 'Цистерны', act: 5, level: 55, weight: 4 },
  { name: 'Логово Наслаждений', act: 5, level: 59, weight: 3 },
  { name: 'Площадь Патронов', act: 5, level: 55, weight: 3 },
  { name: 'Великая Арена', act: 5, level: 56, weight: 3 },
  { name: 'Вечный Пантеон', act: 5, level: 56, weight: 3 },
  { name: 'Священные Гробницы', act: 5, level: 56, weight: 3 },
  { name: 'Гнилой Склеп', act: 5, level: 58, weight: 3 },
  { name: 'Сады Сесилии', act: 5, level: 57, weight: 3 },
  { name: 'Павшие Поместья', act: 5, level: 57, weight: 3 },
  { name: 'Поместье Верховного Храмовника', act: 5, level: 58, weight: 4 },
  { name: 'Гарнизонное Поместье', act: 5, level: 58, weight: 3 },
  { name: 'Укрытие', act: 5, level: 60, weight: 3 },
  { name: 'Подземелье', act: 5, level: 58, weight: 3 },
  { name: 'Колыбель Девяти', act: 5, level: 59, weight: 4 },
  { name: 'Зал Процессии', act: 5, level: 59, weight: 4 },
  { name: 'Благородные Террасы', act: 5, level: 60, weight: 4 },
  { name: 'Площадь Спасителя', act: 5, level: 60, weight: 6 },
  { name: 'Сумеречная Башня', act: 5, level: 60, weight: 3 },
  { name: 'Каменоломня Рабов', act: 5, level: 55, weight: 3 },
  { name: 'Еретический Храм', act: 5, level: 60, weight: 3 },
  // Акт VI — Сны (название акта в источниках не подтверждено: Azmeri?)
  { name: 'Всё, что осталось', act: 6, level: 64, weight: 4 },
  { name: 'Искажённые Просторы', act: 6, level: 61, weight: 4 },
  { name: 'Сон Асалы', act: 6, level: 61, weight: 5 },
  { name: 'Сон Дориани', act: 6, level: 61, weight: 5 },
  { name: 'Сон Тавакаи', act: 6, level: 61, weight: 5 },
  { name: 'Сон Орианы', act: 6, level: 63, weight: 5 },
  { name: 'Владения Зверя', act: 6, level: 64, weight: 4 },
  { name: 'Нексус Кошмара', act: 6, level: 64, weight: 6 },
  { name: 'Убежище Зиккурата', act: 6, level: 65, weight: 3 },
  // Атлас / эндгейм
  { name: 'Пылающий монолит', act: 7, level: 70, weight: 5 },
  { name: 'Испытание Хаоса', act: 7, level: 68, weight: 4 },
  { name: 'Испытание Сехем — эндгейм', act: 7, level: 68, weight: 4 },
  { name: 'Атлас: Поместье Грейвблад', act: 7, level: 72, weight: 3 },
  { name: 'Атлас: Искажённый домен', act: 7, level: 74, weight: 3 },
  { name: 'Атлас: Затонувшая цитадель', act: 7, level: 73, weight: 2 }
];

export const CAUSE_TYPES = {
  boss: {
    id: 'boss',
    label: 'Босс',
    color: '#c0564e',
    description: 'Смерть от босса или его механики'
  },
  rare: {
    id: 'rare',
    label: 'Редкий монстр',
    color: '#c59a4a',
    description: 'Смерть от редкого противника и его модификаторов'
  },
  monster: {
    id: 'monster',
    label: 'Монстр',
    color: '#8f9a7a',
    description: 'Смерть от обычных противников'
  },
  environment: {
    id: 'environment',
    label: 'Окружение',
    color: '#6f8f9a',
    description: 'Ловушки, лужи, обвалы и погодные эффекты'
  },
  mechanic: {
    id: 'mechanic',
    label: 'Механика',
    color: '#9a72c4',
    description: 'Ритуалы, кристаллы, проклятия и прочие механики'
  }
};

export const RARE_KILLERS = [
  'Grinning Butcher',
  'Ash Prophet',
  'Bone Tyrant',
  'Ember Hound',
  'Plague Matron',
  'Stormcaller',
  'Iron Revenant',
  'Pale Widow',
  'Cinder Knight',
  'Rotbound Archer',
  'Hollow Sentinel',
  'Bloodsoaked Fanatic',
  'Frostbound Stalker',
  'Vaal Construct',
  'Dune Reaver'
];

export const RARE_CAUSES = [
  'Кровотечение',
  'Огненный взрыв',
  'Отравленный клинок',
  'Цепная молния',
  'Залп скелетов-лучников',
  'Взрыв трупа',
  'Ледяная стрела',
  'Удар щитом',
  'Смертельный яд',
  'Проклятие уязвимости',
  'Модификатор «Свирепый»',
  'Модификатор «Осквернённый»'
];

export const ENVIRONMENT_CAUSES = [
  'Ядовитый туман',
  'Лавовая трещина',
  'Обвал породы',
  'Проклятая земля',
  'Холодная буря',
  'Кислотная лужа',
  'Пламя жаровни',
  'Шипы на полу',
  'Падение в пропасть'
];

export const MECHANIC_CAUSES = [
  'Ловушка с шипами',
  'Нестабильный кристалл',
  'Ритуал жертвоприношения',
  'Взрыв сущности',
  'Проклятие крови',
  'Песчаная буря',
  'Осквернённая кровь',
  'Перегрузка механизма'
];

export const BOSS_DEATH_CAUSES = {
  'Граф Геонор': ['Волчий наскок', 'Кровавая луна', 'Морозное дыхание', 'Вой стаи'],
  'Джаманра, Мерзость': ['Песчаный разлом', 'Небесный гнев', 'Смерч', 'Казнь'],
  Дориани: ['Лазерная развёртка', 'Сетка молний', 'Крест молний', 'Перегрузка'],
  'Ржавый Король': ['Залп шипов', 'Пепельный рывок', 'Волна расплава', 'Круговой удар'],
  Пожиратель: ['Подземный рывок', 'Кислотный плевок', 'Удар телом'],
  Палач: ['Крюк', 'Гильотинный замах', 'Огненный дождь', 'Цепной вихрь'],
  'Вороний Колокол': ['Удар колокола', 'Воронья стая', 'Разбег'],
  Ратбрейкер: ['Разбег со щитом', 'Песчаный удар', 'Метание копья'],
  'Балбала, Предательница': ['Отравленный кинжал', 'Дымовая завеса', 'Ядовитые капли'],
  'Залмарат, Колосс': ['Огненный топот', 'Огненный луч', 'Каменный дождь'],
  'Игнагдук, Болотная Ведьма': ['Копьё из топи', 'Телепорт-разрыв', 'Дуновение гнили'],
  'Блэкджо, Остаток': ['Огненное дыхание', 'Разбег', 'Вентиляция'],
  'Королева Гнили': ['Кислотный залп', 'Поглощение', 'Удар по площади'],
  'Мектул, Мастер Молота': ['Удар молота', 'Лавовые гейзеры', 'Двойной молот']
};

export const NAME_PREFIXES = [
  'Vael', 'Mor', 'Kae', 'Ash', 'Ser', 'Drav', 'Ily', 'Tor', 'Nyx', 'Ere',
  'Syl', 'Gar', 'Ort', 'Mal', 'Ryn', 'Ves', 'Thal', 'Cor', 'Ael', 'Bran',
  'Zar', 'Ish', 'Vel', 'Dorn', 'Fen', 'Lir', 'Yor', 'Sel', 'Ard', 'Cael'
];

export const NAME_SUFFIXES = [
  'thir', 'gan', 'wen', 'dor', 'mar', 'iel', 'ryn', 'vas', 'kar', 'thel',
  'mund', 'sara', 'vane', 'dris', 'loth', 'rian', 'gorn', 'asha', 'neth', 'ion'
];

export const NAME_TITLES = [
  'Пепельный', 'Безымянный', 'Последний', 'Забытый', 'Кровавый', 'Холодный',
  'Странник', 'Изгнанник', 'Наследник', 'Свидетель', 'Блудный', 'Упрямый'
];

export const DEATH_NOTES = [
  'Откат был на кулдауне.',
  'Закончились флаконы.',
  'Не заметил телеграф за эффектами.',
  'Решил нанести «последний» удар.',
  'Зажали в углу арены.',
  'Пропустил стак яда.',
  'Слишком долго стоял в луже.',
  'Пожертвовал сопротивлением ради урона.',
  'Лагающий кадр решил исход боя.',
  'Начал бой без чармов.',
  'Пошёл на босса на два уровня выше.',
  'Не снял кровотечение вовремя.'
];

export const ACT_LEVELS = {
  1: { min: 2, max: 21 },
  2: { min: 21, max: 33 },
  3: { min: 31, max: 46 },
  4: { min: 42, max: 52 },
  5: { min: 55, max: 90 }
};
