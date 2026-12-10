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
  'mektul-the-forgemaster': 'mektul-the-forgemaster.jpg',
  'the-bloated-miller': 'the-bloated-miller.jpg',
  'beira-of-the-rotten-pack': 'beira-of-the-rotten-pack.jpg',
  'the-brambleghast': 'the-brambleghast.jpg',
  'the-rotten-druid': 'the-rotten-druid.jpg',
  'the-king-in-the-mists': 'the-king-in-the-mists.jpg',
  'lachlann-of-endless-lament': 'lachlann-of-endless-lament.jpg',
  'asinia-the-praetors-consort': 'asinia-the-praetors-consort.jpg',
  'draven-the-eternal-praetor': 'draven-the-eternal-praetor.jpg',
  'candlemass-the-living-rite': 'candlemass-the-living-rite.jpg',
  'kabala-constrictor-queen': 'kabala-constrictor-queen.jpg',
  'rudja-the-dread-engineer': 'rudja-the-dread-engineer.jpg',
  'azarian-the-forsaken-son': 'azarian-the-forsaken-son.jpg',
  'ekbab-ancient-steed': 'ekbab-ancient-steed.jpg',
  'iktab-the-deathlord': 'iktab-the-deathlord.jpg',
  'tor-gul-the-defiler': 'tor-gul-the-defiler.jpg',
  rootdredge: 'rootdredge.jpg',
  'mighty-silverfist': 'mighty-silverfist.jpg',
  'xyclucian-the-chimera': 'xyclucian-the-chimera.jpg',
  'zicoatl-warden-of-the-core': 'zicoatl-warden-of-the-core.jpg',
  'ketzuli-high-priest-of-the-sun': 'ketzuli-high-priest-of-the-sun.jpg',
  'viper-napuatzi': 'viper-napuatzi.jpg'
};

export const ART_CREDIT = 'Изображения: Path of Exile 2 Wiki · Grinding Gear Games';

export function bossArt(slug) {
  const file = ART[slug];
  return file ? `/img/bosses/${file}` : null;
}
