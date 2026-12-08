// Скачивает официальные изображения боссов с Path of Exile 2 Wiki
// в public/img/bosses. Запуск: node scripts/fetch-boss-art.mjs
//
// Арт принадлежит Grinding Gear Games. Используется в некоммерческом
// фанатском проекте со ссылкой на источник.

import { mkdir, writeFile } from 'node:fs/promises';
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
  ['mektul-the-forgemaster', '0/0f/Mektul%2C_the_Forgemaster.jpg']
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

for (const [slug, relative] of ART) {
  const url = SOURCE + relative;
  const response = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; DeathLedger/1.0)' } });
  if (!response.ok) {
    throw new Error(`${slug}: HTTP ${response.status} for ${url}`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  const ext = relative.endsWith('.png') ? 'png' : 'jpg';
  const signature = ext === 'png' ? '89504e47' : 'ffd8ff';
  if (buffer.subarray(0, ext === 'png' ? 4 : 3).toString('hex') !== signature) {
    throw new Error(`${slug}: ожидалось изображение, пришёл ${response.headers.get('content-type')}`);
  }
  const { width, height } = dimensions(buffer, ext);
  const file = path.join(outDir, `${slug}.${ext}`);
  await writeFile(file, buffer);
  console.log(`${slug}.${ext} — ${width}x${height}, ${Math.round(buffer.length / 1024)} KB`);
}
