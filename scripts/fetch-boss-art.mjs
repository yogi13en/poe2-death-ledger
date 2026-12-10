// Скачивает официальные изображения боссов с Path of Exile 2 Wiki
// в public/img/bosses. Запуск: node scripts/fetch-boss-art.mjs
//
// Арт принадлежит Grinding Gear Games. Используется в некоммерческом
// фанатском проекте со ссылкой на источник.

import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'public', 'img', 'bosses');

const SOURCE = 'https://www.poe2wiki.net/images/';

const ART = [
  ['count-geonor', '3/3a/Count_Geonor.png'],
  // Оригинал Jamanra отдаётся только через thumb-ссылку.
  ['jamanra-the-abomination', 'thumb/b/bd/JamanraAbomination.png/387px-JamanraAbomination.png'],
  ['doryani', 'd/d2/Doryani_portrait.png'],
  ['the-rust-king', 'b/b1/The_Rust_King.jpg'],
  ['the-devourer', '2/25/The_Devourer.jpg'],
  ['the-executioner', '8/8b/The_Executioner.jpg'],
  ['the-crowbell', '1/1d/The_Crowbell.jpg'],
  ['rathbreaker', '0/00/Rathbreaker.jpg'],
  ['balbala-the-traitor', '9/9e/Balbala%2C_the_Traitor.jpg'],
  ['zalmarath-the-colossus', 'f/f3/Zalmarath%2C_the_Colossus.jpg'],
  ['ignagduk-the-bog-witch', '7/7b/Ignagduk%2C_the_Bog_Witch.jpg'],
  ['blackjaw-the-remnant', 'f/fd/Blackjaw%2C_the_Remnant.jpg'],
  ['queen-of-filth', '9/9b/The_Queen_of_Filth.jpg'],
  ['mektul-the-forgemaster', '0/0f/Mektul%2C_the_Forgemaster.jpg'],
  // Мини-боссы актов I–III.
  ['the-bloated-miller', '4/47/The_Bloated_Miller.jpg'],
  ['beira-of-the-rotten-pack', 'd/d4/Beira_of_the_Rotten_Pack.jpg'],
  ['the-brambleghast', '2/26/The_Brambleghast.jpg'],
  ['the-rotten-druid', '9/94/The_Rotten_Druid.jpg'],
  ['the-king-in-the-mists', '3/3a/The_King_in_the_Mists.jpg'],
  ['lachlann-of-endless-lament', '4/46/Lachlann_of_Endless_Lament.jpg'],
  ['asinia-the-praetors-consort', 'c/c4/Asinia%2C_the_Praetor%27s_Consort.jpg'],
  ['draven-the-eternal-praetor', 'f/fc/Draven%2C_the_Eternal_Praetor.jpg'],
  ['candlemass-the-living-rite', '9/99/Candlemass%2C_the_Living_Rite.jpg'],
  ['kabala-constrictor-queen', 'a/aa/Kabala%2C_Constrictor_Queen.jpg'],
  ['rudja-the-dread-engineer', 'c/c8/Rudja%2C_the_Dread_Engineer.jpg'],
  ['azarian-the-forsaken-son', 'd/dd/Azarian%2C_the_Forsaken_Son.jpg'],
  ['ekbab-ancient-steed', '2/2b/Ekbab%2C_Ancient_Steed.jpg'],
  ['iktab-the-deathlord', '0/00/Iktab%2C_the_Deathlord.jpg'],
  ['tor-gul-the-defiler', 'd/db/Tor_Gul%2C_the_Defiler.jpg'],
  ['rootdredge', '6/69/Rootdredge.jpg'],
  ['mighty-silverfist', '2/2e/Mighty_Silverfist.jpg'],
  ['xyclucian-the-chimera', '7/7f/Xyclucian%2C_the_Chimera.jpg'],
  ['zicoatl-warden-of-the-core', '4/44/Zicoatl%2C_Warden_of_the_Core.jpg'],
  ['ketzuli-high-priest-of-the-sun', 'c/ce/Ketzuli%2C_High_Priest_of_the_Sun.jpg'],
  ['viper-napuatzi', '0/0a/Viper_Napuatzi.jpg']
];

function dimensions(buffer, ext) {
  if (ext === 'png') {
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  }

  let offset = 2;
  while (offset < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buffer[offset + 1];
    if (marker === 0xd8 || marker === 0xd9) {
      offset += 2;
      continue;
    }
    const length = buffer.readUInt16BE(offset + 2);
    const isFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (isFrame) {
      return { height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7) };
    }
    offset += 2 + length;
  }
  return { width: 0, height: 0 };
}

await mkdir(outDir, { recursive: true });

const attempts = 5;
const force = process.argv.includes('--force');

for (const [slug, relative] of ART) {
  const url = SOURCE + relative;
  const ext = relative.endsWith('.png') ? 'png' : 'jpg';
  const file = path.join(outDir, `${slug}.${ext}`);
  if (!force && existsSync(file) && statSync(file).size > 4096) {
    console.log(`${slug}.${ext} — уже есть, пропуск`);
    continue;
  }
  let response = null;
  let buffer = null;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    response = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; DeathLedger/1.0)' } });
    if (response.ok) {
      buffer = Buffer.from(await response.arrayBuffer());
      const signature = ext === 'png' ? '89504e47' : 'ffd8ff';
      if (buffer.subarray(0, ext === 'png' ? 4 : 3).toString('hex') === signature) break;
      buffer = null;
    }
    // Wiki иногда отвечает страницей проверки вместо картинки — повторяем.
    if (attempt < attempts) await new Promise((resolve) => setTimeout(resolve, 1200 * attempt));
  }
  if (!buffer) {
    throw new Error(`${slug}: не удалось скачать изображение (${response?.status} ${response?.headers.get('content-type')})`);
  }
  const { width, height } = dimensions(buffer, ext);
  await writeFile(file, buffer);
  console.log(`${slug}.${ext} — ${width}x${height}, ${Math.round(buffer.length / 1024)} KB`);
  await new Promise((resolve) => setTimeout(resolve, 250));
}
