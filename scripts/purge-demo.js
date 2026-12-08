import { getDb, purgeDemoDeaths } from '../src/store.js';

const before = getDb().deaths.length;
const removed = purgeDemoDeaths();

console.log(`✦ Удалено демо-записей: ${removed}`);
console.log(`  осталось записей: ${before - removed}`);
