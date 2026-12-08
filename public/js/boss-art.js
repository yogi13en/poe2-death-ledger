// Официальные изображения боссов из Path of Exile 2 Wiki.
// Арт принадлежит Grinding Gear Games; проект некоммерческий.
// Если для нового босса картинки нет, карточка откатывается к сиггилю.

const ART = {
  'count-geonor': 'count-geonor.png',
  'jamanra-the-abomination': 'jamanra-the-abomination.png',
  doryani: 'doryani.png',
  'the-rust-king': 'the-rust-king.jpg',
  'the-devourer': 'the-devourer.jpg',
  'the-executioner': 'the-executioner.jpg',
  'the-crowbell': 'the-crowbell.jpg',
  rathbreaker: 'rathbreaker.jpg',
  'balbala-the-traitor': 'balbala-the-traitor.jpg',
  'zalmarath-the-colossus': 'zalmarath-the-colossus.jpg',
  'ignagduk-the-bog-witch': 'ignagduk-the-bog-witch.jpg',
  'blackjaw-the-remnant': 'blackjaw-the-remnant.jpg',
  'queen-of-filth': 'queen-of-filth.jpg',
  'mektul-the-forgemaster': 'mektul-the-forgemaster.jpg'
};

export const ART_CREDIT = 'Изображения: Path of Exile 2 Wiki · Grinding Gear Games';

export function bossArt(slug) {
  const file = ART[slug];
  return file ? `/img/bosses/${file}` : null;
}
