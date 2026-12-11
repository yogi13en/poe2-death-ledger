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
  { id: 5, name: 'Атлас', region: 'Эндгейм', color: '#8f5f6a' }
];

export const LOCATIONS = [
  // Act I
  { name: 'The Riverbank', act: 1, level: 2, weight: 3 },
  { name: 'Clearfell', act: 1, level: 4, weight: 4 },
  { name: 'The Red Vale', act: 1, level: 12, weight: 5 },
  { name: 'The Mud Burrow', act: 1, level: 6, weight: 3 },
  { name: 'The Grelwood', act: 1, level: 8, weight: 4 },
  { name: 'The Grim Tangle', act: 1, level: 9, weight: 3 },
  { name: 'The Hunting Grounds', act: 1, level: 10, weight: 3 },
  { name: 'Freythorn', act: 1, level: 11, weight: 2 },
  { name: 'Cemetery of the Eternals', act: 1, level: 13, weight: 4 },
  { name: 'Ogham Farmlands', act: 1, level: 14, weight: 3 },
  { name: 'Ogham Village', act: 1, level: 16, weight: 4 },
  { name: 'Ogham Manor', act: 1, level: 19, weight: 6 },
  // Act II
  { name: 'Vastiri Outskirts', act: 2, level: 24, weight: 5 },
  { name: 'Mawdun Quarry', act: 2, level: 22, weight: 3 },
  { name: 'Mawdun Mine', act: 2, level: 23, weight: 3 },
  { name: "Traitor's Passage", act: 2, level: 23, weight: 3 },
  { name: 'The Halani Gates', act: 2, level: 26, weight: 4 },
  { name: 'Trial of the Sekhemas', act: 2, level: 28, weight: 3 },
  { name: 'The Titan Grotto', act: 2, level: 27, weight: 3 },
  { name: 'Keth', act: 2, level: 25, weight: 3 },
  { name: 'The Lost City', act: 2, level: 26, weight: 3 },
  { name: 'The Bone Pits', act: 2, level: 27, weight: 3 },
  { name: 'The Spires of Deshar', act: 2, level: 28, weight: 3 },
  { name: 'Dreadnought Vanguard', act: 2, level: 30, weight: 6 },
  // Act III
  { name: 'Sandswept Marsh', act: 3, level: 32, weight: 4 },
  { name: 'Jungle Ruins', act: 3, level: 33, weight: 4 },
  { name: 'The Azak Bog', act: 3, level: 33, weight: 4 },
  { name: 'Chimeral Wetlands', act: 3, level: 34, weight: 3 },
  { name: 'Utzaal', act: 3, level: 34, weight: 4 },
  { name: "Jiquani's Machinarium", act: 3, level: 35, weight: 5 },
  { name: "Jiquani's Sanctum", act: 3, level: 35, weight: 3 },
  { name: 'The Molten Vault', act: 3, level: 36, weight: 4 },
  { name: 'Apex of Filth', act: 3, level: 37, weight: 5 },
  { name: 'Temple of Topec', act: 3, level: 38, weight: 3 },
  { name: 'The Black Chambers', act: 3, level: 40, weight: 6 },
  // Act IV — Ngamakanui (Karui archipelago)
  { name: 'Isle of Kin', act: 4, level: 43, weight: 4 },
  { name: 'Volcanic Warrens', act: 4, level: 44, weight: 4 },
  { name: "Journey's End", act: 4, level: 46, weight: 4 },
  { name: 'Whakapanu Island', act: 4, level: 45, weight: 3 },
  { name: 'Singing Caverns', act: 4, level: 47, weight: 4 },
  { name: 'Halls of the Dead', act: 4, level: 48, weight: 3 },
  { name: 'Solitary Confinement', act: 4, level: 48, weight: 3 },
  { name: 'Shrike Island', act: 4, level: 49, weight: 3 },
  { name: 'Arastas', act: 4, level: 50, weight: 4 },
  { name: 'The Excavation', act: 4, level: 51, weight: 4 },
  { name: 'Heart of the Tribe', act: 4, level: 52, weight: 6 },
  // Atlas / endgame
  { name: 'The Burning Monolith', act: 5, level: 70, weight: 5 },
  { name: 'Trial of Chaos', act: 5, level: 68, weight: 4 },
  { name: 'Trial of the Sekhemas — Endgame', act: 5, level: 68, weight: 4 },
  { name: 'Atlas: Graveblood Manor', act: 5, level: 72, weight: 3 },
  { name: 'Atlas: Twisted Domain', act: 5, level: 74, weight: 3 },
  { name: 'Atlas: Sunken Citadel', act: 5, level: 73, weight: 2 }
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
  'Count Geonor': ['Волчий наскок', 'Кровавая луна', 'Морозное дыхание', 'Вой стаи'],
  'Jamanra, the Abomination': ['Песчаный разлом', 'Небесный гнев', 'Смерч', 'Казнь'],
  Doryani: ['Лазерная развёртка', 'Сетка молний', 'Крест молний', 'Перегрузка'],
  'The Rust King': ['Залп шипов', 'Пепельный рывок', 'Волна расплава', 'Круговой удар'],
  'The Devourer': ['Подземный рывок', 'Кислотный плевок', 'Удар телом'],
  'The Executioner': ['Крюк', 'Гильотинный замах', 'Огненный дождь', 'Цепной вихрь'],
  'The Crowbell': ['Удар колокола', 'Воронья стая', 'Разбег'],
  Rathbreaker: ['Разбег со щитом', 'Песчаный удар', 'Метание копья'],
  'Balbala, the Traitor': ['Отравленный кинжал', 'Дымовая завеса', 'Ядовитые капли'],
  'Zalmarath, the Colossus': ['Огненный топот', 'Огненный луч', 'Каменный дождь'],
  'Ignagduk, the Bog Witch': ['Копьё из топи', 'Телепорт-разрыв', 'Дуновение гнили'],
  'Blackjaw, the Remnant': ['Огненное дыхание', 'Разбег', 'Вентиляция'],
  'Queen of Filth': ['Кислотный залп', 'Поглощение', 'Удар по площади'],
  'Mektul, the Forgemaster': ['Удар молота', 'Лавовые гейзеры', 'Двойной молот']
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
