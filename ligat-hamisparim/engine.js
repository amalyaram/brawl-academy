/* ליגת המספרים — המנוע. לוגיקה טהורה בלי DOM (נבדקת ב-node: tests/logic.test.js):
   מחוללי שאלות לכל מיומנות, מעקב שליטה (כוכבים), חזרה מרווחת, מעקב לכל עובדת כפל/חילוק, בניית אימון יומי, כרטיס שחקן. */
(function (root) {
'use strict';
var C = root.CURRICULUM, D = root.FOOTBALL_DATA;
// חוק הפרסים של יהב (במיליונים): חיבור 5, חיסור 10, אנגלית 15, כפל 30, חילוק 50, טעות 2. סיום אימון 50 + חפיסה.
var REWARD = { add: 5, sub: 10, eng: 15, wri: 15, mul: 30, div: 50, miss: 2, finish: 50, pack: 100 };
var BY = {};
C.skills.forEach(function (s, i) { s.i = i; BY[s.id] = s; });

function rnd(n) { return Math.floor(Math.random() * n); }
function ri(a, b) { return a + rnd(b - a + 1); }
function pick(a) { return a[rnd(a.length)]; }
function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

var ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
var TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
function words(n) {
  if (n < 0) return 'minus ' + words(-n);
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
  if (n < 1000) { var r = n % 100; return ONES[Math.floor(n / 100)] + ' hundred' + (r ? ' and ' + words(r) : ''); }
  return String(n);
}
var OPW = { '+': 'plus', '−': 'take away', '×': 'times', '÷': 'divided by' };
function eqSay(a, op, b, res) { return words(a) + ' ' + OPW[op] + ' ' + words(b) + ' equals ' + words(res); }
function mkey(a, b) { return 'm' + Math.min(a, b) + 'x' + Math.max(a, b); }
function dkey(p, d) { return 'd' + p + '/' + d; }
function cap(n) { return C.captains[n]; }

function roster(teamId) {
  var out = [];
  for (var i = 0; i < D.players.length; i++) {
    var p = D.players[i], num = 0;
    if (p[2] === teamId && p[3] > 0) num = p[3];
    else if (p[4] === teamId && p[5] > 0) num = p[5];
    if (num) out.push({ en: p[0], he: p[1], num: num, team: teamId });
  }
  return out;
}
function fmt(m) {
  if (m >= 1000) { var b = m / 1000; return (Math.round(b * 10) / 10).toString().replace(/\.0$/, '') + ' מיליארד'; }
  return m + ' מיליון';
}

/* ---------- שמירה ---------- */
function newState() {
  return { v: 2, name: 'יהב', nameEn: 'Yahav', coins: 0, club: 'realmadrid', speech: true, voice: '', mathLang: 'mix', len: 'normal',
    album: {}, trophies: {}, skills: {}, facts: {}, ink: {}, kit: '', days: {}, seen: {}, unlockAll: false,
    stats: { matches: 0, correct: 0, wrong: 0, earned: 0 } };
}
/* ---------- בחירת קול להקראה ----------
   קודם הקול שנבחר בפינת ההורים. אחרת: הקול האיכותי ביותר בשפה (Premium, Enhanced), ובאנגלית עדיף בריטי.
   קולות ה"בדיחה" של אפל (Grandpa, Rocko, Whisper...) נשמעים מוזר ועמום, ולכן לא נבחרים אף פעם. */
var VOICE_BAD = /^(Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley|Albert|Bad News|Good News|Bahh|Bells|Boing|Bubbles|Cellos|Wobble|Fred|Jester|Junior|Kathy|Organ|Ralph|Superstar|Trinoids|Whisper|Zarvox)\b/i;
var VOICE_PREF = ['Serena', 'Kate', 'Martha', 'Stephanie', 'Google UK English Female', 'Arthur', 'Oliver', 'Daniel', 'Google UK English Male'];
function voiceScore(v, lang) {
  var l = String(v.lang || '').replace('_', '-').toLowerCase(), want = lang.toLowerCase(), name = String(v.name || ''), id = name + ' ' + String(v.voiceURI || '');
  if (l.slice(0, 2) !== want.slice(0, 2)) return -1;
  if (VOICE_BAD.test(name) || /eloquence|novelty/i.test(id)) return -1;
  var s = l === want ? 100 : 0;
  if (/premium/i.test(id)) s += 40; else if (/enhanced/i.test(id)) s += 30; else if (/siri|natural|neural/i.test(id)) s += 20;
  for (var i = 0; i < VOICE_PREF.length; i++) if (name.indexOf(VOICE_PREF[i]) === 0) { s += 15 - i; break; }
  return s;
}
function pickVoice(list, lang, chosen) {
  var best = null, bs = -1, i, s;
  if (chosen) for (i = 0; i < list.length; i++) if (list[i].name === chosen && voiceScore(list[i], lang) >= 0) return list[i];
  for (i = 0; i < list.length; i++) { s = voiceScore(list[i], lang); if (s > bs) { bs = s; best = list[i]; } }
  return best;
}
function sk(S, id) { return S.skills[id] || (S.skills[id] = { st: 0, streak: 0, n: 0, ok: 0, hist: '', rev: 0, slip: 0, due: 0 }); }
function st(S, id) { return S.skills[id] ? S.skills[id].st : 0; }
function applyAssumed(S) {
  C.assumed.forEach(function (id) { var r = sk(S, id); if (r.st < 2) { r.st = 2; r.assumed = true; r.due = 0; } });
  return S;
}
// גרסה 1 (חידון אקראי) ← גרסה 2: שומרים שם, מטבעות, אלבום, גביעים, סטטיסטיקה והקבוצה האחרונה
function migrate(old) {
  var S = newState();
  if (old) {
    if (old.name) S.name = old.name;
    S.coins = old.coins || 0; S.album = old.album || {}; S.trophies = old.trophies || {};
    if (old.speech === false) S.speech = false;
    S.voice = old.voice || '';
    if (old.stats) ['matches', 'correct', 'wrong', 'earned'].forEach(function (k) { S.stats[k] = old.stats[k] || 0; });
    if (old.last && old.last.team && D.teams[old.last.team]) S.club = old.last.team;
  }
  return applyAssumed(S);
}

/* ---------- עזרי מחוללים ---------- */
function twoPlayers(ros, sumMax, sub, minBig) {
  if (!ros || ros.length < 2) return null;
  for (var i = 0; i < 60; i++) {
    var a = pick(ros), b = pick(ros);
    if (a === b || a.num === b.num) continue;
    if (sub) { if (a.num < b.num) { var t = a; a = b; b = t; } if (a.num <= sumMax && a.num >= minBig) return [a, b]; }
    else if (a.num + b.num <= sumMax && a.num + b.num >= minBig) return [a, b];
  }
  return null;
}
function addSteps(a, b) {
  var s = a + b;
  if (s <= 20 || (a < 10 && b < 10)) { var big = Math.max(a, b), sm = Math.min(a, b); return ['מתחילים מהגדול: ' + big, 'סופרים עוד ' + sm + ' קדימה', a + ' + ' + b + ' = ' + s]; }
  var ta = Math.floor(a / 10) * 10, tb = Math.floor(b / 10) * 10;
  return ['עשרות: ' + ta + ' + ' + tb + ' = ' + (ta + tb), 'יחידות: ' + (a - ta) + ' + ' + (b - tb) + ' = ' + (a - ta + b - tb), 'ביחד: ' + (ta + tb) + ' + ' + (a - ta + b - tb) + ' = ' + s];
}
function subSteps(a, b) {
  if (a <= 20 || b < 10) return ['מתחילים מ-' + a, 'סופרים ' + b + ' אחורה', a + ' − ' + b + ' = ' + (a - b)];
  var tb = Math.floor(b / 10) * 10, ob = b - tb;
  return ['קודם מורידים עשרות: ' + a + ' − ' + tb + ' = ' + (a - tb), ob ? 'אחר כך יחידות: ' + (a - tb) + ' − ' + ob + ' = ' + (a - b) : 'אין יחידות להוריד', a + ' − ' + b + ' = ' + (a - b)];
}
function skipList(t, k) { var o = []; for (var i = 1; i <= k; i++) o.push(t * i); return o.join(', '); }
// בוחר מכפיל 1..12 לפי מה שיהב עוד לא שולט בו (קופסה נמוכה = סיכוי גבוה), בלי לחזור על האחרונות
function pickK(S, keyOf, ctx, max) {
  var W = [4, 6, 3, 2, 1], pool = [], avoid = (ctx && ctx.avoid) || [];
  for (var k = 1; k <= (max || 12); k++) {
    var key = keyOf(k); if (avoid.indexOf(key) >= 0) continue;
    var b = S && S.facts[key] ? S.facts[key].b : 0;
    for (var w = 0; w < W[b]; w++) pool.push(k);
  }
  return pool.length ? pick(pool) : ri(1, max || 12);
}
function mulQ(a, b, t) {
  var c = cap(t), other = a === t ? b : a;
  return { kind: 'num', text: a + ' × ' + b, answer: a * b, he: 'הלוח של ' + c.he, en: a + ' times ' + b, cap: t, fact: mkey(a, b),
    hint: { t: 'skip', step: t, k: other }, steps: [other + ' פעמים ' + t, 'סופרים בקפיצות של ' + t + ': ' + skipList(t, other), a + ' × ' + b + ' = ' + (a * b)],
    eq: a + ' × ' + b + ' = ' + (a * b), say: eqSay(a, '×', b, a * b), table: { row: t, col: other } };
}
function divQ(p, t) {
  var c = cap(t), k = p / t;
  return { kind: 'num', text: p + ' ÷ ' + t, answer: k, he: p + ' לחלק ב' + c.he, en: p + ' divided by ' + t, cap: t, fact: dkey(p, t),
    hint: { t: 'inv', d: t, p: p }, steps: ['חילוק זה ההפך של כפל: כמה פעמים ' + t + ' נכנס ב-' + p + '?', 'סופרים בלוח של ' + c.he + ': ' + skipList(t, k), k + ' קפיצות, אז ' + p + ' ÷ ' + t + ' = ' + k],
    eq: p + ' ÷ ' + t + ' = ' + k, say: eqSay(p, '÷', t, k), table: { row: t } };
}
function others(list, item, n, key) {
  var seen = {}, out = []; seen[item[key]] = 1;
  shuffle(list).forEach(function (x) { if (out.length < n && !seen[x[key]]) { seen[x[key]] = 1; out.push(x); } });
  return out;
}
function similar(list, item, n) {
  function score(a, b) { var s = 0; for (var i = 0; i < Math.min(a.length, b.length); i++) if (a[i] === b[i]) s += 2; if (a.length === b.length) s++; return s + Math.random(); }
  return list.filter(function (x) { return x.w !== item.w; }).map(function (x) { return [score(x.w, item.w), x]; })
    .sort(function (a, b) { return b[0] - a[0]; }).slice(0, n).map(function (x) { return x[1]; });
}
function choice(o, correct, wrong, map) {
  var all = shuffle([correct].concat(wrong));
  o.kind = 'choice'; o.opts = all.map(map); o.answer = all.indexOf(correct);
  return o;
}
var CONF = ['bdpq', 'nmhu', 'iljt', 'ceo', 'vwy', 'sz', 'fk', 'gjq', 'rx', 'ae'];
var SAME = { c: 'kqs', k: 'cq', q: 'kc', s: 'cz', z: 's', g: 'j', j: 'g' }; // אותיות שנשמעות דומה — לא מסיחים הוגנים
function letterOpts(L, n, pool) {
  var out = [], ban = SAME[L] || '';
  var conf = CONF.filter(function (g) { return g.indexOf(L) >= 0; }).join('');
  var cand = shuffle(conf.split('')).concat(shuffle((pool || 'abcdefghijklmnopqrstuvwxyz').split(''))).concat(shuffle('abcdefghijklmnoprstuvwyz'.split('')));
  for (var i = 0; i < cand.length && out.length < n; i++) if (cand[i] !== L && out.indexOf(cand[i]) < 0 && ban.indexOf(cand[i]) < 0) out.push(cand[i]);
  return out;
}

/* ---------- מחוללי שאלות ---------- */
var G = {
  bonds: function (p) {
    var n = p.n, a = ri(1, n - 1);
    return { kind: 'num', text: a + ' + ? = ' + n, answer: n - a, he: 'כמה חסר ל-' + n + '?', en: 'How many more to make ' + n + '?',
      hint: { t: 'frame', a: a, n: n }, steps: ['יש ' + a + '. כמה עוד צריך כדי להגיע ל-' + n + '?', 'סופרים מ-' + a + ' עד ' + n, a + ' + ' + (n - a) + ' = ' + n],
      eq: a + ' + ' + (n - a) + ' = ' + n, say: eqSay(a, '+', n - a, n) };
  },
  add: function (p, ctx) {
    var pl = twoPlayers(ctx.roster, p.max, false, p.max > 20 ? 21 : 6), a, b;
    if (pl) { a = pl[0].num; b = pl[1].num; } else { a = ri(2, p.max - 3); b = ri(1, p.max - a); }
    return { kind: 'num', text: a + ' + ' + b, answer: a + b, he: pl ? pl[0].he + ' ועוד ' + pl[1].he : 'חיבור', en: a + ' plus ' + b, players: pl,
      hint: a + b <= 20 ? { t: 'balls', a: a, b: b, op: '+' } : { t: 'text', he: addSteps(a, b)[0] }, steps: addSteps(a, b), eq: a + ' + ' + b + ' = ' + (a + b), say: eqSay(a, '+', b, a + b) };
  },
  sub: function (p, ctx) {
    var pl = twoPlayers(ctx.roster, p.max, true, p.max > 20 ? 21 : 5), a, b;
    if (pl) { a = pl[0].num; b = pl[1].num; } else { a = ri(5, p.max); b = ri(1, a - 1); }
    return { kind: 'num', text: a + ' − ' + b, answer: a - b, he: pl ? pl[0].he + ' פחות ' + pl[1].he : 'חיסור', en: a + (a <= 20 ? ' take away ' : ' subtract ') + b, players: pl,
      hint: a <= 20 ? { t: 'balls', a: a, b: b, op: '−' } : { t: 'text', he: subSteps(a, b)[0] }, steps: subSteps(a, b), eq: a + ' − ' + b + ' = ' + (a - b), say: eqSay(a, '−', b, a - b) };
  },
  tens: function () {
    var t = ri(1, 9), o = ri(1, 9), n = t * 10 + o, askTens = Math.random() < 0.5;
    return { kind: 'num', text: askTens ? n + ' = ? + ' + o : n + ' = ' + (t * 10) + ' + ?', answer: askTens ? t * 10 : o, he: 'מפרקים את ' + n + ' לעשרות ויחידות', en: n + ' is ' + t + ' tens and ' + o + ' ones',
      hint: { t: 'text', he: t + ' עשרות ו-' + o + ' יחידות' }, steps: ['ב-' + n + ' יש ' + t + ' עשרות = ' + (t * 10), 'ועוד ' + o + ' יחידות', n + ' = ' + (t * 10) + ' + ' + o], eq: n + ' = ' + (t * 10) + ' + ' + o, say: words(n) + ' is ' + words(t * 10) + ' plus ' + words(o) };
  },
  double: function () {
    var n = ri(1, 12);
    return { kind: 'num', text: n + ' + ' + n, answer: 2 * n, he: 'כפול ' + n + ': פעמיים אותו מספר', en: 'Double ' + n, fact: mkey(2, n),
      hint: { t: 'array', r: 2, c: n }, steps: ['כפול = פעמיים אותו דבר', n + ' ועוד ' + n, n + ' + ' + n + ' = ' + (2 * n)], eq: 'כפול ' + n + ' = ' + (2 * n), say: 'double ' + words(n) + ' is ' + words(2 * n) };
  },
  half: function () {
    var k = ri(1, 12), n = 2 * k;
    return { kind: 'num', text: n + ' ÷ 2', answer: k, he: 'חצי של ' + n + '. מחצית!', en: 'Half of ' + n, fact: dkey(n, 2), cap: 2,
      hint: { t: 'halves', n: n }, steps: ['חצי = מחלקים לשני חלקים שווים', 'איזה מספר ועוד עצמו נותן ' + n + '?', k + ' + ' + k + ' = ' + n + ', אז חצי של ' + n + ' הוא ' + k], eq: 'חצי של ' + n + ' = ' + k, say: 'half of ' + words(n) + ' is ' + words(k) };
  },
  skip: function (p) {
    var s = pick(p.steps), start = ri(0, 7), miss = ri(1, 4), seq = [];
    for (var i = 0; i < 5; i++) seq.push((start + i) * s);
    var ans = seq[miss], shown = seq.map(function (x, j) { return j === miss ? '?' : x; });
    return { kind: 'num', text: shown.join(', '), answer: ans, he: 'קפיצות של ' + s + '. איזה מספר חסר?', en: 'Count in ' + s + 's. Which number is missing?',
      hint: { t: 'text', he: 'כל פעם מוסיפים ' + s }, steps: ['כל מספר גדול ב-' + s + ' מהקודם', seq[miss - 1] + ' + ' + s + ' = ' + ans, seq.join(', ')], eq: seq.join(', '), say: seq.map(words).join(', ') };
  },
  groups: function () {
    var r = ri(2, 5), c = pick([2, 3, 4, 5, 5, 10]);
    return { kind: 'num', text: r + ' × ' + c, answer: r * c, he: r + ' שקים, ' + c + ' כדורים בכל שק. כמה כדורים?', en: r + ' bags with ' + c + ' balls in each. How many balls?', fact: mkey(r, c),
      vis: { t: 'array', r: r, c: c }, hint: { t: 'skip', step: c, k: r }, steps: [r + ' קבוצות של ' + c, 'סופרים בקפיצות של ' + c + ': ' + skipList(c, r), r + ' × ' + c + ' = ' + (r * c)], eq: r + ' × ' + c + ' = ' + (r * c), say: words(r) + ' groups of ' + words(c) + ' is ' + words(r * c) };
  },
  table: function (p, ctx) {
    var t = p.t, k = pickK(ctx.S, function (x) { return mkey(x, t); }, ctx, p.max);
    return Math.random() < 0.5 ? mulQ(k, t, t) : mulQ(t, k, t);
  },
  share: function (p, ctx) {
    var d = ri(2, 5), k = ri(2, d <= 3 ? 6 : 5), total = d * k;
    var pls = ctx.roster && ctx.roster.length >= d ? shuffle(ctx.roster).slice(0, d) : null;
    var opts = shuffle([k, k + 1, k > 2 ? k - 1 : k + 2, d === k ? k + 3 : d].filter(function (x, i, a) { return a.indexOf(x) === i; }));
    return { kind: 'share', total: total, d: d, text: total + ' ÷ ' + d, answer: k, opts: opts, players: pls, fact: dkey(total, d),
      he: total + ' כדורים מתחלקים שווה בין ' + d + ' שחקנים. כמה כל אחד מקבל?', en: total + ' balls are shared equally between ' + d + ' players. How many does each player get?',
      hint: { t: 'text', he: 'ספור את הכדורים של שחקן אחד' },
      steps: ['נותנים כדור לכל שחקן, סיבוב אחרי סיבוב', 'אחרי ' + k + ' סיבובים נגמרו הכדורים', total + ' ÷ ' + d + ' = ' + k], eq: total + ' ÷ ' + d + ' = ' + k, say: eqSay(total, '÷', d, k) };
  },
  jump: function (p) {
    var s = pick(p.steps), k = ri(2, s === 2 ? 10 : 8), total = s * k;
    var opts = shuffle([k, k + 1, k - 1, k + 2].filter(function (x) { return x > 0; }));
    return { kind: 'jump', total: total, step: s, text: total + ' ÷ ' + s, answer: k, opts: opts, fact: dkey(total, s), cap: s,
      he: total + ' ילדים מתחלקים לקבוצות של ' + s + '. כמה קבוצות?', en: total + ' children get into groups of ' + s + '. How many groups?',
      hint: { t: 'text', he: 'ספור את הקשתות הירוקות, אחת-אחת' },
      steps: ['קופצים בקפיצות של ' + s + ' עד ' + total, skipList(s, k), k + ' קפיצות, אז ' + total + ' ÷ ' + s + ' = ' + k], eq: total + ' ÷ ' + s + ' = ' + k, say: eqSay(total, '÷', s, k) };
  },
  family: function (p) {
    var t = pick(p.ts), k = ri(2, 10), pr = t * k, form = rnd(4), q;
    if (form === 0) q = { text: k + ' × ' + t + ' = ?', answer: pr, fact: mkey(k, t) };
    else if (form === 1) q = { text: '? × ' + t + ' = ' + pr, answer: k, fact: dkey(pr, t) };
    else if (form === 2) q = { text: pr + ' ÷ ' + t + ' = ?', answer: k, fact: dkey(pr, t) };
    else q = { text: pr + ' ÷ ' + k + ' = ?', answer: t, fact: k <= 12 ? dkey(pr, k) : '' };
    q.kind = 'num'; q.raw = true; q.he = 'משפחה אחת: ' + k + ', ' + t + ', ' + pr + '. מי חסר?'; q.en = 'One fact family: ' + k + ', ' + t + ' and ' + pr;
    q.vis = { t: 'tri', a: k, b: t, p: pr };
    q.hint = { t: 'text', he: 'התשובה היא אחד משלושת המספרים במשולש' };
    q.steps = [k + ' × ' + t + ' = ' + pr, pr + ' ÷ ' + t + ' = ' + k, pr + ' ÷ ' + k + ' = ' + t];
    q.eq = q.text.replace('?', q.answer); q.say = form === 0 ? eqSay(k, '×', t, pr) : form === 3 ? eqSay(pr, '÷', k, t) : eqSay(pr, '÷', t, k);
    return q;
  },
  divt: function (p, ctx) {
    var t = p.t, k = pickK(ctx.S, function (x) { return dkey(x * t, t); }, ctx, p.max);
    return divQ(k * t, t);
  },
  points: function () {
    var ids = Object.keys(D.teams), id = pick(ids), w = ri(1, 8), d = ri(0, 5);
    return { kind: 'num', text: w + ' × 3 + ' + d, answer: 3 * w + d, team: id, he: D.teams[id].name + ': ' + w + ' ניצחונות ו-' + d + ' תיקו. כמה נקודות? (ניצחון = 3, תיקו = 1)',
      en: w + ' wins and ' + d + ' draws. How many points? (win = 3, draw = 1)', table: { row: 3, col: w },
      hint: { t: 'text', he: 'קודם הניצחונות: ' + w + ' × 3' }, steps: ['ניצחונות: ' + w + ' × 3 = ' + (3 * w), 'תיקו: ' + d + ' × 1 = ' + d, 'ביחד: ' + (3 * w) + ' + ' + d + ' = ' + (3 * w + d)], eq: w + ' × 3 + ' + d + ' = ' + (3 * w + d), say: words(3 * w + d) + ' points' };
  },
  add1000: function () {
    var a = ri(11, 79) * 10 + pick([0, 0, 5, ri(1, 9)]), b = pick([ri(1, 9) * 100, ri(1, 9) * 10, ri(11, 19) * 10, ri(12, 98)]);
    if (a + b > 999) b = ri(1, 9) * 10;
    return { kind: 'num', text: a + ' + ' + b, answer: a + b, he: 'ביציע ' + a + ' אוהדים. נכנסו עוד ' + b + '. כמה עכשיו?', en: 'There are ' + a + ' fans in the stand. ' + b + ' more come in. How many now?',
      hint: { t: 'text', he: 'מפרקים את ' + b + ' למאות, עשרות ויחידות ומוסיפים בחלקים' }, steps: big3(a, b, 1), eq: a + ' + ' + b + ' = ' + (a + b), say: eqSay(a, '+', b, a + b) };
  },
  sub1000: function () {
    var a = ri(21, 99) * 10 + pick([0, 0, 5, ri(1, 9)]), b = pick([ri(1, 2) * 100, ri(1, 9) * 10, ri(11, 19) * 10, ri(12, 98)]);
    if (b >= a) b = ri(1, 9) * 10;
    return { kind: 'num', text: a + ' − ' + b, answer: a - b, he: 'ביציע ' + a + ' אוהדים. ' + b + ' הלכו הביתה. כמה נשארו?', en: 'There are ' + a + ' fans in the stand. ' + b + ' go home. How many are left?',
      hint: { t: 'text', he: 'מפרקים את ' + b + ' למאות, עשרות ויחידות ומורידים בחלקים' }, steps: big3(a, b, -1), eq: a + ' − ' + b + ' = ' + (a - b), say: eqSay(a, '−', b, a - b) };
  },
  zero1: function () {
    var n = ri(2, 12), f = rnd(6), o;
    if (f === 0) o = [n + ' × 0', 0, 'כל מספר כפול 0 הוא 0: אפס קבוצות = כלום'];
    else if (f === 1) o = ['0 × ' + n, 0, 'כל מספר כפול 0 הוא 0'];
    else if (f === 2) o = [n + ' × 1', n, 'כפול 1 = פעם אחת. המספר לא משתנה'];
    else if (f === 3) o = ['1 × ' + n, n, 'קבוצה אחת של ' + n + ' היא ' + n];
    else if (f === 4) o = [n + ' ÷ 1', n, 'לחלק ב-1: הכול נשאר בקבוצה אחת'];
    else o = [n + ' ÷ ' + n, 1, 'מספר לחלק בעצמו = 1. ' + n + ' כדורים ל-' + n + ' שחקנים: אחד לכל אחד'];
    return { kind: 'num', text: o[0], answer: o[1], he: 'הכללים של 0 ושל 1', en: 'The rules of 0 and 1', hint: { t: 'text', he: o[2] }, steps: [o[2], o[0] + ' = ' + o[1]], eq: o[0] + ' = ' + o[1], say: 'the answer is ' + words(o[1]) };
  },
  three: function () {
    var a = ri(2, 5), b = ri(2, 5), c = pick([2, 2, 3, 4, 5, 10]);
    return { kind: 'num', text: a + ' × ' + b + ' × ' + c, answer: a * b * c, he: 'שלושה מספרים: מכפילים שניים, ואז את השלישי', en: 'Multiply three numbers', table: { row: a, col: b },
      hint: { t: 'text', he: 'קודם ' + a + ' × ' + b }, steps: [a + ' × ' + b + ' = ' + (a * b), (a * b) + ' × ' + c + ' = ' + (a * b * c)], eq: a + ' × ' + b + ' × ' + c + ' = ' + (a * b * c), say: 'the answer is ' + words(a * b * c) };
  },
  factors: function () {
    var pr = pick([12, 16, 18, 20, 24, 28, 30, 32, 36, 40, 42, 48, 56, 60, 72]), pairs = [];
    for (var a = 2; a * a <= pr; a++) if (pr % a === 0 && pr / a <= 12) pairs.push([a, pr / a]);
    var good = pick(pairs), bad = [], guard = 0;
    while (bad.length < 3 && guard++ < 200) {
      var x = ri(2, 9), y = ri(2, 12);
      if (x * y !== pr && Math.abs(x * y - pr) <= 12 && !bad.some(function (b) { return b[0] * b[1] === x * y; })) bad.push([x, y]);
    }
    var q = choice({ he: 'איזה זוג גורמים נותן ' + pr + '?', en: 'Which is a factor pair of ' + pr + '?', big: String(pr), bigType: 'num', optType: 'text' }, good, bad, function (pp) { return { t: pp[0] + ' × ' + pp[1] }; });
    q.hint = { t: 'text', he: 'בודקים כל זוג בלוח הכפל' }; q.steps = [good[0] + ' × ' + good[1] + ' = ' + pr, 'גורמים = מספרים שמכפילים כדי לקבל את ' + pr];
    q.eq = good[0] + ' × ' + good[1] + ' = ' + pr; q.say = eqSay(good[0], '×', good[1], pr); q.table = {};
    return q;
  },
  rem: function () {
    var d = pick([2, 3, 4, 5, 5, 10, 6, 7, 8, 9]), k = ri(2, 9), r = ri(1, d - 1), n = d * k + r;
    return { kind: 'rem', text: n + ' ÷ ' + d, answer: [k, r], cap: d, he: n + ' ילדים, קבוצות של ' + d + '. כמה קבוצות מלאות, וכמה נשארים על הספסל?',
      en: n + ' children, teams of ' + d + '. How many full teams, and how many are left over?', table: { row: d },
      hint: { t: 'text', he: 'מה המספר הכי גדול בלוח של ' + d + ' שלא עובר את ' + n + '?' },
      steps: ['בלוח של ' + d + ': ' + skipList(d, k) + ' (הבא כבר ' + (d * (k + 1)) + ', יותר מדי)', k + ' קבוצות מלאות = ' + (d * k) + ' ילדים', 'על הספסל: ' + n + ' − ' + (d * k) + ' = ' + r],
      eq: n + ' ÷ ' + d + ' = ' + k + ' שארית ' + r, say: words(n) + ' divided by ' + words(d) + ' equals ' + words(k) + ' remainder ' + words(r) };
  },
  mixmd: function (p, ctx) {
    var t = pick(p.ts);
    return Math.random() < 0.5 ? G.table({ t: t }, ctx) : G.divt({ t: t }, ctx);
  },

  /* ----- אנגלית ----- */
  upper: function () {
    var L = pick('abdefghjmnqrty'.split('')), up = Math.random() < 0.6; // אותיות שהגדולה והקטנה שלהן נראות שונה
    var q = choice({ he: up ? 'מצא את האות הקטנה' : 'מצא את האות הגדולה', en: up ? 'Find the small letter' : 'Find the capital letter', big: up ? L.toUpperCase() : L, bigType: 'word', optType: 'letter' },
      L, letterOpts(L, 3), function (c) { return { t: up ? c : c.toUpperCase() }; });
    q.hint = { t: 'text', he: 'אותה אות, בגודל אחר' }; q.steps = [L.toUpperCase() + ' = ' + L]; q.eq = L.toUpperCase() + ' ' + L; q.sayAfter = L;
    return q;
  },
  first: function (p) {
    var pool = C.words.alpha.filter(function (x) { return p.set.indexOf(x.w[0]) >= 0; }), it = pick(pool), L = it.w[0];
    var q = choice({ he: 'באיזו אות מתחילה המילה?', en: 'Which letter does it start with?', big: it.pic, bigType: 'pic', optType: 'letter', say: it.w, word: it },
      L, letterOpts(L, 3, p.set), function (c) { return { t: c }; });
    q.hint = { t: 'say', he: 'הקשב שוב לצליל הראשון' }; q.steps = [it.w + ' מתחילה ב-' + L]; q.eq = it.w; q.reveal = it;
    return q;
  },
  hearword: function (p) {
    var list = C.words[p.list], it = pick(list);
    var q = choice({ he: 'איזו מילה שמעת?', en: 'Which word did you hear?', big: '🔊', bigType: 'ear', optType: 'word', say: it.w, word: it },
      it, similar(list, it, 3), function (x) { return { t: x.w }; });
    q.hint = { t: 'say', he: 'הקשב שוב, לאט. מה הצליל הראשון?' }; q.steps = ['המילה: ' + it.w + ' = ' + it.he]; q.eq = it.w; q.reveal = it;
    return q;
  },
  readpic: function (p) {
    var list = C.words[p.list], it = pick(list);
    var q = choice({ he: 'קרא את המילה ובחר תמונה', en: 'Read the word and choose the picture', big: it.w, bigType: 'word', optType: 'pic', word: it },
      it, others(list, it, 3, 'pic'), function (x) { return { pic: x.pic }; });
    q.hint = { t: 'say', he: 'הקשב למילה' }; q.steps = [it.w + ' = ' + it.he + ' ' + it.pic]; q.eq = it.w; q.reveal = it; q.sayAfter = it.w;
    return q;
  },
  build: function (p) {
    var list = C.words[p.list], it = pick(list), letters = it.w.split('');
    var extra = letterOpts(letters[1], 4).filter(function (c) { return letters.indexOf(c) < 0; }).slice(0, 2);
    return { kind: 'build', word: it, answer: it.w, tiles: shuffle(letters.concat(extra)), he: 'בנה את המילה מהאותיות', en: 'Build the word', big: it.pic, bigType: 'pic', say: it.w,
      steps: [it.w + ' = ' + it.he], eq: it.w, reveal: it };
  },
  phon: function (p) {
    var list = C.words[p.list], withG = list.filter(function (x) { return x.g; }), f = Math.random();
    if (f < 0.4 && withG.length) {
      var it = pick(withG), at = it.w.indexOf(it.g);
      var q = choice({ he: 'איזה צליל חסר?', en: 'Which sound is missing?', big: it.pic, bigType: 'mask', mask: [it.w.slice(0, at), it.g.length, it.w.slice(at + it.g.length)], optType: 'word', say: it.w, word: it },
        it.g, p.gs.filter(function (g) { return g !== it.g; }).slice(0, 3), function (g) { return { t: g }; });
      q.hint = { t: 'say', he: 'הקשב שוב למילה' }; q.steps = [it.w + ' = ' + it.he, 'הצליל: ' + it.g]; q.eq = it.w; q.reveal = it;
      return q;
    }
    return f < 0.7 ? G.hearword(p) : G.readpic(p);
  },
  numword: function (p) {
    var pool = [], i;
    for (i = p.lo; i <= Math.min(p.hi, 20); i++) pool.push(i);
    if (p.hi > 20) { for (i = 30; i <= 100; i += 10) pool.push(i); for (i = 0; i < 6; i++) pool.push(ri(21, 99)); }
    var n = pick(pool), f = rnd(3), w = words(n);
    function near() { var o = []; shuffle(pool).forEach(function (x) { if (x !== n && o.indexOf(x) < 0 && o.length < 3) o.push(x); }); return o; }
    var q;
    if (f === 0) q = { kind: 'num', big: w, bigType: 'word', answer: n, he: 'כתוב את המספר בספרות', en: 'Write the number', say: w };
    else if (f === 1) q = choice({ he: 'איך כותבים את המספר במילים?', en: 'Choose the number word', big: String(n), bigType: 'num', optType: 'word', sayAfter: w }, n, near(), function (x) { return { t: words(x) }; });
    else q = choice({ he: 'איזה מספר שמעת?', en: 'Which number did you hear?', big: '🔊', bigType: 'ear', optType: 'word', say: w }, n, near(), function (x) { return { t: String(x) }; });
    q.hint = { t: 'say', he: 'הקשב שוב למספר' }; q.steps = [n + ' = ' + w]; q.eq = n + ' = ' + w;
    return q;
  },
  colour: function () {
    var it = pick(C.colours), wrong = others(C.colours, it, 3, 'w'), q;
    if (Math.random() < 0.5) q = choice({ he: 'איזה צבע החולצה?', en: 'What colour is the shirt?', big: it.col, bigType: 'jersey', optType: 'word', sayAfter: it.w }, it, wrong, function (x) { return { t: x.w }; });
    else q = choice({ he: 'בחר את החולצה בצבע הנכון', en: 'Choose the ' + it.w + ' shirt', big: it.w, bigType: 'word', optType: 'jersey', say: it.w }, it, wrong, function (x) { return { col: x.col }; });
    q.hint = { t: 'say', he: 'הקשב לשם הצבע' }; q.steps = [it.w + ' = ' + it.he]; q.eq = it.w; q.reveal = { w: it.w, he: it.he, pic: '👕' };
    return q;
  },
  mathw: function () {
    var f = rnd(3), q;
    if (f === 0) {
      var it = pick(C.mathWords), syms = ['+', '−', '×', '÷', '='].filter(function (s) { return s !== it.sym; });
      q = choice({ he: 'איזה סימן מתאים למילה?', en: 'Which sign matches the word?', big: it.w, bigType: 'word', optType: 'letter', say: it.w }, it.sym, shuffle(syms).slice(0, 3), function (s) { return { t: s }; });
      q.steps = [it.w + ' = ' + it.he + ' (' + it.sym + ')']; q.eq = it.w + ' ' + it.sym; q.reveal = { w: it.w, he: it.he, pic: it.sym };
    } else {
      var b = ri(2, 5), k = ri(2, 5), a = b * k, op = pick(['+', '−', '×', '÷']);
      var ph = { '+': pick(['plus', 'add']), '−': pick(['take away', 'minus']), '×': 'times', '÷': 'divided by' }[op];
      var res = op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : k;
      if (f === 1) {
        q = choice({ he: 'איזה תרגיל שמעת?', en: words(a) + ' ' + ph + ' ' + words(b), big: words(a) + ' ' + ph + ' ' + words(b), bigType: 'sent', optType: 'word', say: words(a) + ' ' + ph + ' ' + words(b) },
          op, ['+', '−', '×', '÷'].filter(function (s) { return s !== op; }), function (s) { return { t: a + ' ' + s + ' ' + b }; });
      } else {
        q = { kind: 'num', big: 'What is ' + words(a) + ' ' + ph + ' ' + words(b) + '?', bigType: 'sent', answer: res, he: 'קרא את השאלה באנגלית וענה', en: 'Read the question and answer', say: 'What is ' + words(a) + ' ' + ph + ' ' + words(b) + '?' };
      }
      q.steps = [ph + ' = ' + op, a + ' ' + op + ' ' + b + ' = ' + res]; q.eq = a + ' ' + op + ' ' + b + ' = ' + res;
    }
    q.hint = { t: 'say', he: 'הקשב שוב' };
    return q;
  },
  vocab: function (p) {
    var list = C.words[p.list], it = pick(list), q;
    if (Math.random() < 0.5) q = choice({ he: 'בחר את התמונה המתאימה', en: 'Choose the picture', big: it.w, bigType: 'word', optType: 'pic', say: it.w, word: it }, it, others(list, it, 3, 'pic'), function (x) { return { pic: x.pic }; });
    else q = choice({ he: 'איך אומרים את זה באנגלית?', en: 'What is this in English?', big: it.pic, bigType: 'pic', optType: 'word', word: it, sayAfter: it.w }, it, others(list, it, 3, 'w'), function (x) { return { t: x.w }; });
    q.hint = { t: 'say', he: 'הקשב למילה' }; q.steps = [it.w + ' = ' + it.he + ' ' + it.pic]; q.eq = it.w; q.reveal = it;
    return q;
  },
  pitch: function () {
    var it = pick(C.pitch), person = ['gk', 'df', 'mf', 'st'].indexOf(it.id) >= 0;
    return { kind: 'tap', answer: it.id, big: it.w, bigType: 'word', he: 'גע במקום הנכון במגרש', en: person ? 'Tap the ' + it.w : 'Where is the ' + it.w + '?', say: person ? 'Tap the ' + it.w : 'Where is the ' + it.w + '?',
      hint: { t: 'text', he: it.w + ' = ' + it.he }, steps: [it.w + ' = ' + it.he], eq: it.w, reveal: { w: it.w, he: it.he, pic: '🏟️' } };
  },
  write: function (p, ctx, s) {
    var lvl = ctx.S ? st(ctx.S, s.id) : 0;
    return { kind: 'write', digit: p.d, mode: Math.min(3, lvl + 1), he: 'כתוב את הספרה ' + p.d, en: 'Write the number ' + p.d, answer: p.d, steps: [], eq: String(p.d), say: words(p.d) };
  }
};
function big3(a, b, sign) {
  var h = Math.floor(b / 100) * 100, t = Math.floor((b - h) / 10) * 10, o = b - h - t, cur = a, out = [], sym = sign > 0 ? ' + ' : ' − ';
  [h, t, o].forEach(function (x) { if (x) { out.push(cur + sym + x + ' = ' + (cur + sign * x)); cur += sign * x; } });
  return out;
}

function gen(id, ctx) {
  var s = BY[id], q = G[s.g](s.p, ctx || {}, s);
  q.skill = id; q.stat = s.stat; q.reward = REWARD[s.stat];
  return q;
}
// נגיעה במגרש: מה שנמצא בתוך האזור הנכון נחשב גם הוא (השוער ונקודת הפנדל בתוך הרחבה, מרכז המגרש על קו האמצע ובתוך העיגול)
var TAP_ALSO = { box: ['spot', 'gk'], half: ['halfc'], circle: ['halfc'] };
function check(q, input) {
  if (q.kind === 'rem') return Number(input[0]) === q.answer[0] && Number(input[1]) === q.answer[1];
  if (q.kind === 'tap') return input === q.answer || (TAP_ALSO[q.answer] || []).indexOf(input) >= 0;
  if (q.kind === 'build') return input === q.answer;
  if (input === '' || input == null) return false;
  return Number(input) === q.answer;
}

/* ---------- שליטה ---------- */
// res: { first: נכון בניסיון ראשון, aided: לוח הכפל היה פתוח }
function record(S, q, res, day) {
  var r = sk(S, q.skill), ev = { star: 0, green: false }, was = r.st;
  r.n++; if (res.first) { r.ok++; r.streak++; } else r.streak = 0;
  r.hist = (r.hist + (res.first ? '1' : '0')).slice(-10);
  if (r.st < 2) {
    if (res.first && r.st < 1) r.st = 1;
    var ones = r.hist.split('1').length - 1;
    if (r.streak >= 5 || (r.hist.length >= 8 && ones >= Math.ceil(r.hist.length * 0.8))) { r.st = 2; r.rev = 0; r.slip = 0; r.revDay = day; r.due = day + 1; }
  } else if (res.first) {
    r.slip = 0;
    if (r.revDay !== day) { r.rev++; r.revDay = day; r.due = day + [1, 3, 7, 14][Math.min(r.rev, 3)]; delete r.assumed; if (r.rev >= 2) r.st = 3; }
  } else {
    r.slip++; r.due = day; r.revDay = day; // תשובה נכונה מאוחר יותר באותו יום לא נחשבת "זכר אחרי כמה ימים"
    if (r.slip >= 2) { r.st = 1; r.streak = 0; r.hist = ''; r.slip = 0; r.rev = 0; delete r.assumed; }
  }
  if (r.st > was) ev.star = r.st;
  if (q.fact) {
    var f = S.facts[q.fact] || (S.facts[q.fact] = { b: 0, due: 0, n: 0 }), wasB = f.b;
    f.n++;
    if (!res.first) f.b = 1;
    else if (res.aided) f.b = Math.max(f.b, 2);
    else { var nb = Math.min(4, Math.max(f.b, 1) + 1); if (nb === 4 && f.pd === day) nb = 3; if (nb > f.b) f.pd = day; f.b = nb; }
    f.due = day + [0, 0, 1, 2, 5][f.b];
    ev.green = f.b === 4 && wasB < 4;
  }
  var dd = S.days[day] || (S.days[day] = { q: 0, ok: 0 });
  dd.q++; if (res.first) dd.ok++;
  return ev;
}
// כתיבה: עוברים מדרגה (1 עבה ← 2 מנוקד ← 3 מהזיכרון)
function recordWrite(S, d, mode, day) {
  var r = sk(S, 'w.' + d), up = false;
  r.n++; r.ok++;
  if (mode > r.st) { r.st = Math.min(3, mode); up = true; }
  var dd = S.days[day] || (S.days[day] = { q: 0, ok: 0 }); dd.q++; dd.ok++;
  return up;
}
function trackSkills(tr) { return C.skills.filter(function (s) { return s.tr === tr; }); }
function current(S, tr) {
  var list = trackSkills(tr);
  for (var i = 0; i < list.length; i++) if (!list[i].soon && st(S, list[i].id) < (tr === 'write' ? 3 : 2)) return list[i].id;
  return null;
}
function isOpen(S, id) {
  var s = BY[id]; if (!s || s.soon) return false;
  if (S.unlockAll || s.tr === 'write' || st(S, id) > 0) return true;
  var cur = current(S, s.tr);
  return !cur || s.i <= BY[cur].i;
}
function dueSkills(S, day, n) {
  var all = C.skills.filter(function (s) { return !s.soon && s.tr !== 'write' && s.g !== 'share' && s.g !== 'jump' && st(S, s.id) >= 2; });
  var due = shuffle(all.filter(function (s) { return (S.skills[s.id].due || 0) <= day; })).sort(function (a, b) { return (S.skills[a.id].due || 0) - (S.skills[b.id].due || 0); });
  var rest = shuffle(all.filter(function (s) { return due.indexOf(s) < 0; }));
  var out = [], per = {};
  var list = due.concat(rest), cap = Math.max(1, n - 1); // לא הכול מאותו מסלול, אלא אם אין ברירה
  list.forEach(function (s) { if (out.length < n && (per[s.tr] || 0) < cap) { per[s.tr] = (per[s.tr] || 0) + 1; out.push(s.id); } });
  list.forEach(function (s) { if (out.length < n && out.indexOf(s.id) < 0) out.push(s.id); });
  return out;
}
// אימון יומי: חימום (חזרה) ← חשבון (המיומנות הבאה) ← אנגלית ← ספרה אחת בעט
function daily(S, day) {
  var items = [], short = S.len === 'short';
  dueSkills(S, day, short ? 2 : 3).forEach(function (id) { items.push({ s: id, ph: 'warm' }); });
  ['math', 'eng'].forEach(function (tr) {
    var cur = current(S, tr);
    if (!cur) { dueSkills(S, day, 3).forEach(function (id) { if (BY[id].tr === tr) items.push({ s: id, ph: 'warm' }); }); return; }
    var n = BY[cur].n || (tr === 'math' ? 6 : 5); if (short) n = Math.max(3, n - 2);
    for (var i = 0; i < n; i++) items.push({ s: cur, ph: tr });
  });
  var w = current(S, 'write');
  if (w) items.push({ s: w, ph: 'write' });
  return items;
}
function skillSession(S, id) {
  var s = BY[id], n = s.tr === 'write' ? 1 : (s.n || 8), items = [];
  for (var i = 0; i < n; i++) items.push({ s: id, ph: 'skill' });
  return items;
}
// משחק ידידות: חזרה מעורבת על כל מה שכבר נפתח במסלול
function friendly(S, tr, n) {
  var pool = trackSkills(tr).filter(function (s) { return !s.soon && s.g !== 'share' && s.g !== 'jump' && st(S, s.id) >= 1; }), items = [];
  if (!pool.length) return items;
  for (var i = 0; i < n; i++) items.push({ s: pick(pool).id, ph: 'review' });
  return items;
}

/* ---------- כרטיס שחקן ---------- */
function factProg(S, kind) {
  var sum = 0, n = 0;
  for (var a = 1; a <= 12; a++) for (var b = 1; b <= 12; b++) {
    if (kind === 'm' && a > b) continue;
    var key = kind === 'm' ? mkey(a, b) : dkey(a * b, a);
    sum += (S.facts[key] ? S.facts[key].b : 0) / 4; n++;
  }
  return sum / n;
}
function card(S) {
  var acc = {}, out = {}, tot = 0;
  C.skills.forEach(function (s) { var a = acc[s.stat] || (acc[s.stat] = { sum: 0, n: 0 }); a.n++; a.sum += Math.min(3, st(S, s.id)) / 3; });
  ['add', 'sub', 'mul', 'div', 'eng', 'wri'].forEach(function (k) {
    var p = acc[k] ? acc[k].sum / acc[k].n : 0;
    if (k === 'mul') p = 0.5 * p + 0.5 * factProg(S, 'm');
    if (k === 'div') p = 0.5 * p + 0.5 * factProg(S, 'd');
    out[k] = Math.round(40 + 59 * p); tot += out[k];
  });
  out.ovr = Math.round(tot / 6);
  return out;
}
function stageProgress(S, tr) {
  return C.stages[tr].map(function (sg, i) {
    var list = C.skills.filter(function (s) { return s.tr === tr && s.sg === i + 1; });
    return { he: sg.he, y: sg.y, total: list.length, done: list.filter(function (s) { return st(S, s.id) >= 2; }).length, soon: list.length > 0 && list.every(function (s) { return s.soon; }) };
  });
}
function factBox(S, row, col, div) { var f = S.facts[div ? dkey(row * col, row) : mkey(row, col)]; return f ? f.b : 0; }
function weakFacts(S) {
  return Object.keys(S.facts).filter(function (k) { return S.facts[k].b === 1; }).map(function (k) {
    return k[0] === 'm' ? k.slice(1).replace('x', ' × ') : k.slice(1).replace('/', ' ÷ ');
  });
}
function streak(S, day) { var n = 0; for (var d = S.days[day] ? day : day - 1; S.days[d]; d--) n++; return n; }

root.Engine = { REWARD: REWARD, skill: function (id) { return BY[id]; }, roster: roster, fmt: fmt, words: words, mkey: mkey, dkey: dkey,
  newState: newState, migrate: migrate, applyAssumed: applyAssumed, gen: gen, check: check, record: record, recordWrite: recordWrite, st: st,
  current: current, isOpen: isOpen, daily: daily, skillSession: skillSession, friendly: friendly, dueSkills: dueSkills, trackSkills: trackSkills,
  card: card, stageProgress: stageProgress, factBox: factBox, weakFacts: weakFacts, streak: streak, voiceScore: voiceScore, pickVoice: pickVoice, shuffle: shuffle, pick: pick, rnd: rnd };
})(typeof window !== 'undefined' ? window : globalThis);
