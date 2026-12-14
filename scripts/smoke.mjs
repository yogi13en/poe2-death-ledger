const BASE = process.env.BASE_URL || 'http://localhost:3000';

let cookie = '';
let failures = 0;

function check(name, condition, extra = '') {
  if (condition) {
    console.log(`✓ ${name}`);
  } else {
    failures += 1;
    console.log(`✗ ${name}${extra ? ` — ${extra}` : ''}`);
  }
}

async function call(path, options = {}) {
  const headers = { Accept: 'application/json', ...(options.headers || {}) };
  if (options.body) headers['Content-Type'] = 'application/json';
  if (cookie) headers.Cookie = cookie;
  const response = await fetch(`${BASE}${path}`, {
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const setCookie = response.headers.get('set-cookie');
  if (setCookie) cookie = setCookie.split(';')[0];
  const text = await response.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: response.status, data, headers: response.headers };
}

const suffix = Date.now().toString(36).slice(-6);
const username = `Exile_${suffix}`;
const email = `exile_${suffix}@example.com`;
const password = 'Wraeclast_77';
const characterName = `Smoke_${suffix}`;

console.log(`\nSmoke test against ${BASE}\n`);

const health = await call('/api/health');
check('health', health.status === 200 && health.data.ok);

const meta = await call('/api/meta');
check('meta: classes', meta.data.classes.length === 8);
check('meta: causes', meta.data.causes.length === 5);
check('meta: locations', meta.data.locations.length > 30);

const statsBefore = await call('/api/stats');
check('stats: total is number', Number.isFinite(statsBefore.data.total));
check('stats: timeline 14', statsBefore.data.timeline.length === 14);
check('stats: byCause 5', statsBefore.data.byCause.length === 5);

const ladderBefore = await call('/api/ladder');
check(
  'ladder: sorted by level',
  Array.isArray(ladderBefore.data.items) &&
    ladderBefore.data.items.every((item, index, list) => index === 0 || list[index - 1].level >= item.level)
);
check('ladder: owners count', Number.isFinite(ladderBefore.data.owners));

const bosses = await call('/api/bosses');
check('bosses: list', bosses.data.bosses.length >= 10);
check('bosses: damage types present', bosses.data.bosses.every((boss) => Array.isArray(boss.damageTypes) && boss.damageTypes.length > 0));
check(
  'bosses: acts I-IV have no invented weaknesses',
  bosses.data.bosses
    .filter((boss) => boss.act <= 4)
    .every((boss) => !boss.vulnerabilities.length && !(boss.resistances || []).length)
);
check(
  'bosses: resistance values valid',
  bosses.data.bosses.every((boss) =>
    (boss.resistances || []).every((res) => Number.isInteger(res.value) && res.value >= -100 && res.value <= 100)
  )
);
check(
  'bosses: vulnerabilities labelled',
  bosses.data.bosses.every((boss) =>
    boss.vulnerabilities.every((vuln) => Boolean(vuln.element && vuln.label && vuln.bonus))
  )
);
check(
  'bosses: acts V-VI datamined',
  bosses.data.bosses.filter((boss) => boss.act >= 5).length >= 20 &&
    bosses.data.bosses.some((boss) => boss.act >= 5 && (boss.resistances || []).length)
);
check(
  'bosses: acts I-VI covered',
  [1, 2, 3, 4, 5, 6].every((act) => bosses.data.bosses.some((boss) => boss.act === act))
);
check('bosses: mini-bosses present', bosses.data.bosses.some((boss) => boss.kind === 'Мини-босс'));
check(
  'bosses: complete dossiers',
  bosses.data.bosses.every((boss) => boss.phases?.length && boss.phases.every((phase) => phase.attacks?.length))
);

const page = await call('/api/deaths?limit=6&page=1');
check(
  'deaths: page',
  Array.isArray(page.data.items) &&
    page.data.items.length === Math.min(6, page.data.total) &&
    page.data.pages === Math.max(1, Math.ceil(page.data.total / 6))
);
check('deaths: presented', !page.data.items.length || Boolean(page.data.items[0].className && page.data.items[0].causeLabel));

const poeGuest = await call('/api/auth/poe');
check('poe: auth required', poeGuest.status === 401);

const register = await call('/api/auth/register', {
  method: 'POST',
  body: { username, email, password }
});
check('register', register.status === 201, JSON.stringify(register.data));
check('register: cookie', Boolean(cookie));
check('register: user', register.data.user?.username === username);

const me = await call('/api/auth/me');
check('me', me.data.user?.username === username);

const poeEmpty = await call('/api/auth/poe');
check('poe: empty state', poeEmpty.status === 200 && poeEmpty.data.account === null);
check('poe: pending list present', Array.isArray(poeEmpty.data.pending));
const poeBad = await call('/api/auth/poe', { method: 'POST', body: { account: 'not-an-account' } });
check('poe: invalid account rejected', poeBad.status === 400);
const poeDeathMissing = await call('/api/auth/poe/deaths', {
  method: 'POST',
  body: { id: 'poe_missing', action: 'dismiss' }
});
check('poe: missing pending death rejected', poeDeathMissing.status === 404);
const poeRemoveUnlinked = await call('/api/auth/poe/characters', {
  method: 'POST',
  body: { name: 'Someone', league: 'Standard' }
});
check('poe: remove without linked account rejected', poeRemoveUnlinked.status === 400);

const duplicate = await call('/api/auth/register', {
  method: 'POST',
  body: { username, email: `other_${suffix}@example.com`, password }
});
check('register: duplicate rejected', duplicate.status === 409);

const report = await call('/api/deaths', {
  method: 'POST',
  body: {
    character: characterName,
    class: 'witch',
    level: 42,
    location: 'Поместье Огам',
    causeType: 'boss',
    cause: 'Кровавая луна',
    killer: 'Граф Геонор',
    note: 'Проверка летописи'
  }
});
check('report death', report.status === 201, JSON.stringify(report.data));
check('report: act derived', report.data.death?.act === 1);
check('report: reported flag', report.data.death?.reported === true);
check('report: owner linked', report.data.death?.owner === username);

const ladderAfter = await call('/api/ladder');
const ladderEntry = ladderAfter.data.items.find((item) => item.character === characterName);
check('ladder: character in ladder', Boolean(ladderEntry));
check('ladder: owner linked', ladderEntry?.owner === username);
check(
  'ladder: still sorted',
  ladderAfter.data.items.every((item, index, list) => index === 0 || list[index - 1].level >= item.level)
);

const mine = await call('/api/me/deaths');
check('my deaths', mine.data.deaths.length === 1 && mine.data.deaths[0].character === characterName);

const statsAfter = await call('/api/stats');
check('stats increased', statsAfter.data.total === statsBefore.data.total + 1);

const filtered = await call(`/api/deaths?q=${encodeURIComponent(characterName)}`);
check('search finds report', filtered.data.total === 1);
check('search: owner field', filtered.data.items[0]?.owner === username);

const byOwner = await call(`/api/deaths?q=${encodeURIComponent(username)}`);
check('search finds owner', byOwner.data.total === 1);

const invalid = await call('/api/deaths', {
  method: 'POST',
  body: {
    character: 'X',
    class: 'nope',
    level: 999,
    location: 'Nowhere',
    causeType: 'boss',
    cause: '',
    killer: ''
  }
});
check('report: invalid rejected', invalid.status === 400);

const logout = await call('/api/auth/logout', { method: 'POST', body: {} });
check('logout', logout.status === 200);
const meAfter = await call('/api/auth/me');
check('me after logout', meAfter.data.user === null);

const login = await call('/api/auth/login', {
  method: 'POST',
  body: { identifier: username, password }
});
check('login', login.status === 200 && login.data.user.username === username);

const bonuses = await call('/api/bonuses');
check('bonuses list', bonuses.status === 200 && bonuses.data.total === 33 && bonuses.data.groups.length === 5);
const bonusToggle = await call('/api/auth/bonuses', { method: 'POST', body: { id: 'beira', done: true } });
check('bonus toggle', bonusToggle.status === 200 && bonusToggle.data.done.includes('beira'));
const bonusState = await call('/api/auth/bonuses');
check('bonus persisted', bonusState.data.done.includes('beira'));
const badBonus = await call('/api/auth/bonuses', { method: 'POST', body: { id: 'nope' } });
check('bonus invalid rejected', badBonus.status === 400);
const bonusReset = await call('/api/auth/bonuses', { method: 'POST', body: { action: 'reset' } });
check('bonus reset', bonusReset.status === 200 && bonusReset.data.done.length === 0);

const badLogin = await call('/api/auth/login', {
  method: 'POST',
  body: { identifier: username, password: 'wrong-password' }
});
check('login: wrong password rejected', badLogin.status === 401);

const boss = await call(`/api/bosses/${encodeURIComponent('count-geonor')}`);
check('boss detail', boss.status === 200 && boss.data.boss.slug === 'count-geonor');

console.log(`\n${failures === 0 ? 'ALL CHECKS PASSED' : `${failures} CHECK(S) FAILED`}\n`);
process.exit(failures === 0 ? 0 : 1);
