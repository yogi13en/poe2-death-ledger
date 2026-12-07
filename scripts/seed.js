import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSeedDatabase } from '../src/seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, '..', 'data');
const dbFile = path.join(dataDir, 'db.json');

fs.mkdirSync(dataDir, { recursive: true });

if (fs.existsSync(dbFile)) {
  const backup = path.join(dataDir, `db.backup-${Date.now()}.json`);
  fs.copyFileSync(dbFile, backup);
  console.log(`✦ Старая база сохранена: ${backup}`);
}

const db = createSeedDatabase();
fs.writeFileSync(dbFile, JSON.stringify(db));
console.log(`✦ Новая летопись создана: ${dbFile}`);
console.log(`  записей: ${db.deaths.length}`);
