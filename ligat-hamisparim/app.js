/* ליגת המספרים — מסכים וממשק. התוכן ב-curriculum.js, הלוגיקה ב-engine.js, הקנבס ב-write.js. */
(function (root) {
'use strict';
if (typeof document === 'undefined') return;
var D = root.FOOTBALL_DATA, C = root.CURRICULUM, E = root.Engine, Wr = root.Write;
var KEY = 'ligat-hamisparim-v2', OLD = 'ligat-hamisparim-v1', REWARD = E.REWARD;
var S, V = { screen: 'home' }, M = null, pad = null; // S = שמור, V = תצוגה, M = האימון הנוכחי
var STAT = { add: 'חיבור', sub: 'חיסור', mul: 'כפל', div: 'חילוק', eng: 'אנגלית', wri: 'כתיבה' };
var PHASE = { warm: '🔥 חימום', math: '🧮 חשבון', eng: '🔤 אנגלית', write: '✍️ כתיבה', skill: '🎯 אימון', review: '🤝 משחק ידידות' };

function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
// תרגילים בתוך משפט בעברית נשארים משמאל לימין (30 ÷ 10 = 3 ולא 3 = 10 ÷ 30)
function bidi(s) { return esc(s).replace(/((?:\d+|\?)(?:\s*[+×÷−=]\s*(?:\d+|\?))+)/g, '<span class="ltri">$1</span>'); }
function eqHtml(s) { return /[\u0590-\u05FF]/.test(s) ? '<span dir="rtl">' + bidi(s) + '</span>' : esc(s); }
function today() { if (V.day) return V.day; var d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); }
function deepMerge(a, b) { for (var k in b) { if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue; if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) a[k] = deepMerge(a[k] && typeof a[k] === 'object' ? a[k] : {}, b[k]); else a[k] = b[k]; } return a; }
function load() {
  var raw = null, old = null;
  try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { }
  if (raw && raw.v === 2) return deepMerge(E.newState(), raw);
  try { old = JSON.parse(localStorage.getItem(OLD)); } catch (e) { }
  return E.migrate(old); // גרסה 1 נשארת בזיכרון, לא נמחקת
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }

/* ----- הקראה: אנגלית בריטית + עברית ----- */
var voices = [];
function loadVoices() { try { voices = speechSynthesis.getVoices() || []; } catch (e) { voices = []; } }
function utter(text, lang, opts) {
  opts = opts || {};
  root.__said = (root.__said || []).concat([text]).slice(-20);
  if (!(S.speech || opts.force) || !('speechSynthesis' in root)) return;
  try {
    if (!opts.queue) speechSynthesis.cancel();
    if (!voices.length) loadVoices();
    var u = new SpeechSynthesisUtterance(text), v = null;
    u.lang = lang; u.rate = opts.rate || 0.9; u.pitch = 1; // גובה קול טבעי: קול מלאכותי "מתלהב" נשמע מוזר
    v = E.pickVoice(voices, lang, lang === 'en-GB' ? S.voice : '');
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch (e) { }
}
function speak(text, opts) { utter(text, 'en-GB', opts); }
function speakHe(text, opts) { utter(text, 'he-IL', opts); }
// שבחים אישיים אחרי תשובה נכונה: נאמרים באנגלית בריטית ומוצגים עם תרגום. {n} = השם באנגלית, {h} = השם בעברית.
var PRAISE = [['Well done, {n}!', 'כל הכבוד, {h}!'], ['{n}, you\'re a champion!', '{h}, אתה אלוף!'], ['Brilliant, {n}!', 'מבריק, {h}!'], ['{n}, you\'re a star!', '{h}, אתה כוכב!'],
  ['Great goal, {n}!', 'איזה גול, {h}!'], ['Fantastic, {n}!', 'פנטסטי, {h}!'], ['{n}, you\'re the best!', '{h}, אתה הכי טוב!'], ['Well played, {n}!', 'שיחקת אותה, {h}!']];
function nameEn() { var n = String(S.nameEn || '').trim(); return n || (/^[A-Za-z][A-Za-z '-]*$/.test(S.name) ? S.name : ''); }
function praise() {
  var p = E.pick(PRAISE), n = nameEn();
  return { en: n ? p[0].replace('{n}', n) : p[0].replace('{n}, y', 'Y').replace(', {n}', ''), he: p[1].replace('{h}', S.name) };
}
function speakGoal(p) { speak(p.en, { rate: 0.95 }); }
if ('speechSynthesis' in root) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }

/* ----- רכיבים ----- */
function team(id) { return D.teams[id] || D.teams.realmadrid; }
var SHIRT = 'M30 8 L42 4 Q50 14 58 4 L70 8 L92 24 L82 40 L72 34 L72 94 L28 94 L28 34 L18 40 L8 24 Z';
function shirt(c1, inner, cls) { return '<svg class="jersey ' + (cls || '') + '" viewBox="0 0 100 100" aria-hidden="true"><path d="' + SHIRT + '" fill="' + c1 + '" stroke="rgba(0,0,0,.4)" stroke-width="3" stroke-linejoin="round"/>' + inner + '</svg>'; }
function jersey(teamId, num, cls) {
  var t = team(teamId), txt = String(num), fs = txt.length > 4 ? 20 : txt.length > 2 ? 28 : 38;
  return shirt(t.c1, '<text x="50" y="70" text-anchor="middle" font-size="' + fs + '" fill="' + t.c2 + '" font-weight="bold">' + esc(txt) + '</text>', cls);
}
// החולצה של יהב: המספר בכתב ידו (אם כתב), אחרת ⚽
function myJersey(cls, kit) {
  var t = team(S.club), k = kit == null ? S.kit : kit, ds = String(k).split('').filter(function (d) { return S.ink[d]; });
  if (!ds.length) return jersey(S.club, '⚽', cls);
  var h = 40, w = h * Wr.W / Wr.H, x0 = 50 - (ds.length * w) / 2, inner = '';
  ds.forEach(function (d, i) { inner += Wr.inkSvg(S.ink[d], x0 + i * w, 38, h, t.c2); });
  return shirt(t.c1, inner, cls);
}
function pcard(p) { return '<div class="pcard">' + jersey(p.team, p.num) + '<div class="he">' + esc(p.he) + '</div><div class="en">' + esc(p.en) + '</div></div>'; }
function coinsPill() { return '<span class="pill">🪙 <b>' + E.fmt(S.coins) + '</b></span>'; }
function topbar(back, title) {
  return '<div class="topbar">' + (back ? '<button class="small gray" data-a="' + back + '">◀ חזרה</button>' : '<span></span>') + (title ? '<h2>' + title + '</h2>' : '') + coinsPill() + '</div>';
}
function balls(n, cls) { var o = ''; for (var i = 0; i < n; i++) o += '<i' + (cls ? ' class="' + cls + '"' : '') + '>⚽</i>'; return o; }
function stars(n) { return '<span class="stars">' + '⭐'.repeat(n) + '<span class="off">' + '☆'.repeat(3 - n) + '</span></span>'; }
function chips(list, hi) { return '<div class="chips">' + list.map(function (x) { return '<span class="chip' + (x === hi ? ' hi' : '') + '">' + x + '</span>'; }).join('') + '</div>'; }
function multiples(t, n) { var o = []; for (var i = 1; i <= n; i++) o.push(t * i); return o; }
function tri(a, b, p) {
  return '<svg class="tri" viewBox="0 0 200 150" aria-hidden="true"><path d="M100 10 L190 140 L10 140 Z" fill="rgba(0,0,0,.28)" stroke="#ffd23f" stroke-width="4" stroke-linejoin="round"/>' +
    '<text x="100" y="62" text-anchor="middle" font-size="34" fill="#ffd23f">' + p + '</text><text x="52" y="128" text-anchor="middle" font-size="30" fill="#fff">' + a + '</text><text x="148" y="128" text-anchor="middle" font-size="30" fill="#fff">' + b + '</text>' +
    '<text x="100" y="128" text-anchor="middle" font-size="24" fill="#bfe0c9">×</text></svg>';
}
function arrayVis(r, c, bag) { var o = '<div class="arr">'; for (var i = 0; i < r; i++) o += '<div class="' + (bag ? 'bag' : '') + '">' + balls(c) + '</div>'; return o + '</div>'; }
function albumCount(id) { return (S.album[id] || []).length; }
function totalStickers() { var n = 0; for (var k in S.album) n += S.album[k].length; return n; }
function stickerHtml(p, have, isNew) {
  return '<div class="sticker' + (have ? '' : ' locked') + (isNew ? ' new' : '') + '"' + (have ? '' : ' data-a="howGet"') + '>' + jersey(p.team, have ? p.num : '?', 'sm') + '<div>' + (have ? esc(p.he) : '???') + '</div><div class="en">' + (have ? esc(p.en) : '') + '</div></div>';
}
function capOf(n) { return C.captains[n]; }
function terms(list) { return '<div class="terms">' + list.map(function (t) { return '<button class="term" data-a="sayWord" data-v="' + esc(t[0]) + '"><b>' + esc(t[0]) + '</b> 🔊<span>' + esc(t[1]) + '</span></button>'; }).join('') + '</div>'; }

/* ----- תדריכי המאמן: הסבר קצר בפעם הראשונה של כל מיומנות, עם המילה באנגלית ----- */
var LESSONS = {
  bonds: function () { return { title: '🤝 חברים של 10', say: 'חברים של 10 הם שני מספרים שביחד נותנים 10. למשל, 7 ועוד 3.', terms: [['make ten', 'להשלים ל-10']],
    html: '<div class="ex-row">' + balls(7) + balls(3, 'alt') + '</div><div class="ex-res">7 + 3 = 10</div>' }; },
  add: function () { return { title: '➕ חיבור', say: 'מתחילים מהמספר הגדול, וסופרים קדימה. 5 ועוד 7: מתחילים מ-7. 8, 9, 10, 11, 12.', terms: [['plus', 'ועוד'], ['add', 'לחבר']],
    html: '<div class="ex-row">' + balls(7) + '<b class="ex-op">+</b>' + balls(5, 'alt') + '</div><p>מתחילים מהגדול: <b>7</b> ← 8, 9, 10, 11, <b>12</b></p><div class="ex-res">5 + 7 = 12</div>' }; },
  sub: function () { return { title: '➖ חיסור', say: '12 פחות 5. סופרים אחורה מ-12: 11, 10, 9, 8, 7. נשארו 7.', terms: [['take away', 'פחות'], ['subtract', 'לחסר']],
    html: '<div class="ex-row">' + balls(7) + balls(5, 'out') + '</div><p>סופרים אחורה מ-<b>12</b>: 11, 10, 9, 8, <b>7</b></p><div class="ex-res">12 − 5 = 7</div>' }; },
  tens: function () { return { title: '🔟 עשרות ויחידות', say: 'כל מספר בנוי מעשרות ויחידות. 34 זה 3 עשרות ו-4 יחידות. 30 ועוד 4.', terms: [['tens', 'עשרות'], ['ones', 'יחידות']],
    html: '<div class="ex-res">34 = 30 + 4</div><p>3 עשרות ו-4 יחידות</p>' }; },
  double: function () { return { title: '✌️ כפולות', say: 'כפול זה פעמיים אותו מספר. כפול 6 זה 6 ועוד 6, שווה 12.', terms: [['double', 'כפול 2']],
    html: arrayVis(2, 6) + '<div class="ex-res">6 + 6 = 12</div>' }; },
  half: function () { return { title: '⏱️ חצי: המחצית!', say: 'משחק כדורגל מתחלק לשתי מחציות שוות. חצי זה לחלק לשני חלקים שווים. חצי של 12 זה 6, כי 6 ועוד 6 זה 12. וזה כבר חילוק!', terms: [['half', 'חצי'], ['half-time', 'מחצית']],
    html: '<div class="arr"><div class="bag">' + balls(6) + '</div><div class="bag">' + balls(6) + '</div></div><div class="ex-res">12 ÷ 2 = 6</div><p>שני חלקים שווים. זה כבר <b>חילוק</b>!</p>' }; },
  skip: function () { return { title: '🦘 קפיצות', say: 'סופרים בקפיצות. בקפיצות של 5: 5, 10, 15, 20. כל פעם מוסיפים 5.', terms: [['count in fives', 'לספור בחמישיות']], html: chips([5, 10, 15, 20, 25]) + '<p>כל פעם מוסיפים <b>5</b></p>' }; },
  groups: function () { return { title: '✖️ כפל = קבוצות שוות', say: '3 שקים, ובכל שק 4 כדורים. 4, 8, 12. 3 כפול 4 שווה 12.', terms: [['groups of', 'קבוצות של'], ['times', 'כפול']],
    html: arrayVis(3, 4, true) + '<p>3 שקים של 4:</p>' + chips([4, 8, 12], 12) + '<div class="ex-res">3 × 4 = 12</div>' }; },
  table: function (sk) { var t = sk.p.t, c = capOf(t); return { title: 'הלוח של ' + c.he, say: 'זה ' + c.he + ', מספר ' + t + '. הלוח של ' + c.he + ' הוא קפיצות של ' + t + '. ' + multiples(t, 4).join(', ') + '. 3 כפול ' + c.he + ' שווה ' + (3 * t) + '.', terms: [['times', 'כפול'], [t + ' times table', 'הלוח של ' + t]],
    html: '<div class="center">' + jersey(c.team, t, 'lg') + '</div><p>' + esc(c.he) + ' לובש <b>' + t + '</b>. הלוח שלו = קפיצות של ' + t + '</p>' + chips(multiples(t, 12)) + '<div class="ex-res">3 × ' + t + ' = ' + (3 * t) + '</div>' }; },
  share: function () { return { title: '➗ חילוק בידיים', say: 'מחלקים כדורים בין השחקנים. נותנים כדור לכל שחקן, סיבוב אחרי סיבוב, עד שנגמרים הכדורים. כולם מקבלים אותו דבר. זה חילוק! גע בשחקן כדי לתת לו כדור.', terms: [['share equally', 'לחלק שווה'], ['divide', 'לחלק']],
    html: '<div class="ex-row">' + balls(6) + '</div><p>6 כדורים, 3 שחקנים. כדור לכל אחד, ועוד סיבוב…</p><div class="arr"><div class="bag">' + balls(2) + '</div><div class="bag">' + balls(2) + '</div><div class="bag">' + balls(2) + '</div></div><div class="ex-res">6 ÷ 3 = 2</div>' }; },
  jump: function () { return { title: '🦘 כמה קבוצות?', say: '20 ילדים רוצים לשחק חמש על חמש. כמה קבוצות? קופצים בקפיצות של 5 עד 20: 5, 10, 15, 20. ארבע קפיצות, ארבע קבוצות.', terms: [['groups of', 'קבוצות של'], ['how many', 'כמה']],
    html: chips([5, 10, 15, 20], 20) + '<p>4 קפיצות של 5 = 4 קבוצות</p><div class="ex-res">20 ÷ 5 = 4</div>' }; },
  family: function () { return { title: '👨‍👩‍👦 משפחת עובדות', say: 'שלושה מספרים שהם משפחה: 3, 10 ו-30. מי שיודע ש-3 כפול 10 זה 30, כבר יודע ש-30 לחלק ב-10 זה 3. כפל וחילוק הם אותה משפחה!', terms: [['fact family', 'משפחת עובדות']],
    html: tri(3, 10, 30) + '<div class="fam">3 × 10 = 30<br>10 × 3 = 30<br>30 ÷ 10 = 3<br>30 ÷ 3 = 10</div><p>יודע אחד? יודע את כולם.</p>' }; },
  divt: function (sk) { var t = sk.p.t || 10, c = capOf(t), p = 3 * t; return { title: 'לחלק ב' + c.he, say: p + ' לחלק ב' + c.he + '. ' + c.he + ' הוא ' + t + '. שואלים: כמה פעמים ' + t + ' נכנס ב-' + p + '? סופרים בלוח של ' + c.he + ': ' + multiples(t, 3).join(', ') + '. שלוש קפיצות. אז ' + p + ' לחלק ב' + c.he + ' שווה 3.', terms: [['divided by', 'חלקי'], ['divide', 'לחלק']],
    html: '<div class="math">' + p + ' ÷ <span class="capj">' + jersey(c.team, t, 'xs') + '</span> = <span class="q">?</span></div><p>כמה פעמים <b>' + t + '</b> נכנס ב-<b>' + p + '</b>?</p>' + chips(multiples(t, 3), p) + '<p>3 קפיצות בלוח של ' + esc(c.he) + '</p><div class="ex-res">' + p + ' ÷ ' + t + ' = 3</div><p class="muted">בדיקה: <span class="ltri">3 × ' + t + ' = ' + p + '</span> ✔ · לוח הכפל תמיד פתוח 📐</p>' }; },
  points: function () { return { title: '🏅 נקודות בליגה', say: 'בליגה, ניצחון שווה 3 נקודות, תיקו שווה נקודה אחת, והפסד אפס. 4 ניצחונות ו-2 תיקו: 4 כפול 3 זה 12, ועוד 2, שווה 14 נקודות.', terms: [['win', 'ניצחון'], ['draw', 'תיקו'], ['points', 'נקודות']],
    html: '<p>ניצחון = <b>3</b> · תיקו = <b>1</b> · הפסד = <b>0</b></p><div class="ex-res">4 × 3 + 2 = 14</div>' }; },
  add1000: function () { return { title: '🏟️ מספרים של אצטדיון', say: 'מספרים גדולים מפרקים לחלקים. 340 ועוד 125: קודם מוסיפים 100, אחר כך 20, ואז 5.', terms: [['hundreds', 'מאות'], ['fans', 'אוהדים']],
    html: '<div class="fam">340 + 100 = 440<br>440 + 20 = 460<br>460 + 5 = 465</div>' }; },
  zero1: function () { return { title: '0️⃣ הכללים של 0 ושל 1', say: 'כל מספר כפול אפס שווה אפס. כל מספר כפול אחת נשאר אותו דבר.', terms: [['zero', 'אפס'], ['one', 'אחת']], html: '<div class="fam">7 × 0 = 0<br>7 × 1 = 7<br>7 ÷ 1 = 7<br>7 ÷ 7 = 1</div>' }; },
  three: function () { return { title: '✖️ שלושה מספרים', say: 'מכפילים שניים, ואת התוצאה מכפילים בשלישי. 2 כפול 3 זה 6. 6 כפול 4 זה 24.', terms: [['multiply', 'לכפול']], html: '<div class="ex-res">2 × 3 × 4</div><div class="fam">2 × 3 = 6<br>6 × 4 = 24</div>' }; },
  factors: function () { return { title: '🧩 זוגות גורמים', say: 'גורמים הם מספרים שמכפילים כדי לקבל מספר. ל-24 יש כמה זוגות: 3 כפול 8, 4 כפול 6, 2 כפול 12.', terms: [['factor', 'גורם'], ['factor pair', 'זוג גורמים']], html: '<div class="ex-res">24</div><div class="fam">3 × 8<br>4 × 6<br>2 × 12</div>' }; },
  rem: function () { return { title: '🪑 שארית = הספסל', say: '23 ילדים, קבוצות של 5. 4 קבוצות מלאות זה 20 ילדים. נשארו 3 בלי קבוצה. הם יושבים על הספסל. זאת השארית.', terms: [['remainder', 'שארית'], ['left over', 'נשאר']],
    html: '<div class="arr">' + [0, 1, 2, 3].map(function () { return '<div class="bag">' + balls(5) + '</div>'; }).join('') + '<div class="bag bench">' + balls(3) + ' 🪑</div></div><div class="ex-res sm"><span dir="rtl"><span class="ltri">23 ÷ 5 = 4</span> שארית 3</span></div>' }; },
  upper: function () { return { title: '🔠 גדולה וקטנה', say: 'לכל אות באנגלית יש אות גדולה ואות קטנה. מצא את הזוג.', terms: [['capital letter', 'אות גדולה']], html: '<div class="bigword">G g</div>' }; },
  first: function () { return { title: '👂 הצליל הראשון', say: 'מקשיבים למילה, ושומעים באיזה צליל היא מתחילה. המילה ball מתחילה בצליל בּ, באות b.', terms: [['ball', 'כדור'], ['goal', 'שער']], html: '<div class="bigpic">⚽</div><div class="bigword"><span class="hl">b</span>all</div>' }; },
  hear: function () { return { title: '🔊 שומעים ובוחרים', say: 'מקשיבים למילה ובוחרים איך היא נכתבת. כל אות היא צליל. אפשר ללחוץ על הרמקול ולשמוע שוב.', terms: [['kit', 'מדים'], ['net', 'רשת']], html: '<div class="bigword">k · i · t</div><p>כל אות = צליל</p>' }; },
  read: function () { return { title: '📖 קוראים לבד', say: 'עכשיו קוראים לבד. אומרים את הצליל של כל אות, ומחברים. ואז בוחרים את התמונה.', terms: [['cup', 'גביע']], html: '<div class="bigword">c · u · p</div><div class="bigpic">🏆</div>' }; },
  build: function () { return { title: '🧱 בונים מילה', say: 'שומעים את המילה, ולוחצים על האותיות לפי הסדר. מהצליל הראשון עד האחרון.', terms: [['win', 'לנצח']], html: '<div class="bigpic">🥇</div><div class="bigword">w · i · n</div>' }; },
  phon: function (sk) { var g = sk.p.gs[0], w = C.words[sk.p.list].filter(function (x) { return x.g === g; })[0]; return { title: '🎧 שתי אותיות, צליל אחד', say: 'לפעמים שתי אותיות ביחד עושות צליל אחד. הקשב.', terms: sk.p.gs.slice(0, 3).map(function (x) { var it = C.words[sk.p.list].filter(function (y) { return y.g === x; })[0]; return it ? [it.w, it.he] : [x, x]; }),
    html: '<div class="bigpic">' + w.pic + '</div><div class="bigword">' + esc(w.w).replace(g, '<span class="hl">' + g + '</span>') + '</div><p class="ltr">' + sk.p.gs.join(' · ') + '</p>' }; },
  numword: function () { return { title: '🔢 מספרים במילים', say: 'בבית הספר כותבים מספרים גם במילים. seven זה 7.', terms: [['seven', '7'], ['ten', '10']], html: '<div class="bigword">seven = 7</div>' }; },
  mathw: function () { return { title: '🧮 מילים של חשבון', say: 'אלה המילים של שיעור חשבון באנגלית. plus זה ועוד. take away זה פחות. times זה כפול. divided by זה לחלק.', terms: [['plus', '+'], ['take away', '−'], ['times', '×'], ['divided by', '÷'], ['equals', '=']], html: '' }; },
  vocab: function () { return { title: '🗣️ מילים חדשות', say: 'לומדים מילים חדשות. מקשיבים, מסתכלים על התמונה, ובוחרים.', terms: [['ball', 'כדור'], ['boots', 'נעלי כדורגל']], html: '<div class="bigpic">⚽ 👟</div>' }; },
  pitch: function () { return { title: '🏟️ המגרש', say: 'זה המגרש. תשמע מילה באנגלית, ותיגע במקום הנכון על המגרש.', terms: [['goal', 'שער'], ['corner', 'קרן'], ['striker', 'חלוץ']], html: pitchSvg(true) }; },
  write: function () { return { title: '✍️ כותבים ספרות', say: 'כותבים עם העט. מתחילים מהנקודה הירוקה, והולכים עם החצים. אפשר ללחוץ על הדגמה ולראות את הכדור מראה את הדרך.', terms: [['number', 'מספר']], html: '<div class="wpad mini">' + Wr.guide(7, 1) + '</div><p>מתחילים מהנקודה ה<b style="color:var(--green)">ירוקה</b>, לפי החצים</p>' }; }
};
function lessonKey(sk) { var base = sk.lesson || (sk.tr === 'write' ? 'write' : ''); return base ? base + (sk.g === 'table' || sk.g === 'divt' ? sk.p.t : '') : ''; }
function lessonOf(sk) { var base = sk.lesson || 'write'; return LESSONS[base](sk); }
function renderLesson() {
  var sk = E.skill(M.q.skill), L = lessonOf(sk);
  return '<div class="fb"><div class="box ex"><div class="coach">🧑‍🏫 תדריך המאמן</div><h2 class="gold">' + L.title + '</h2>' + L.html + (L.terms && L.terms.length ? '<p class="muted small">ככה אומרים באנגלית:</p>' + terms(L.terms) : '') +
    '<div class="row center-row"><button class="small gray" data-a="sayLesson">🔊 שוב</button>' + (sk.tr === 'math' ? '<button class="small p" data-a="openTable">📐 לוח כפל</button>' : '') + '</div>' +
    '<button class="big g" data-a="closeLesson">הבנתי, קדימה! ⚽</button></div></div>';
}

/* ----- לוח הכפל: תמיד זמין, נצבע לפי מה שיהב יודע ----- */
function renderTable(overlay) {
  var T = V.table || {}, r = T.row || 0, c = T.col || 0, div = !!T.div, i, j;
  var h = '<div class="seg tabseg"><button class="' + (div ? '' : 'on') + '" data-a="tableMode" data-v="m">✖️ כפל</button><button class="' + (div ? 'on' : '') + '" data-a="tableMode" data-v="d">➗ חילוק</button></div><div class="mt"><table><tr><th>' + (div ? '÷' : '×') + '</th>';
  for (j = 1; j <= 12; j++) h += '<th class="' + (j === c ? 'hc' : '') + '">' + j + '</th>';
  h += '</tr>';
  for (i = 1; i <= 12; i++) {
    h += '<tr><th class="' + (i === r ? 'hr' : '') + '">' + i + '</th>';
    for (j = 1; j <= 12; j++) {
      var cls = 'b' + E.factBox(S, i, j, div) + ((i === r && j === c && !T.hint) ? ' hit' : (i === r || j === c) ? ' hl' : '');
      h += '<td class="' + cls + '" data-a="cell" data-v="' + i + ',' + j + '">' + (i * j) + '</td>';
    }
    h += '</tr>';
  }
  h += '</table></div>';
  var cap;
  if (T.hint && r && c) cap = '<p class="center">מצא את המפגש של שורה <b>' + r + '</b> ועמודה <b>' + c + '</b></p>';
  else if (T.hint && r) cap = '<p class="center">חפש את המספר בשורה של <b>' + esc(capOf(r).he) + ' (' + r + ')</b>. באיזו עמודה הוא?</p>';
  else if (r && c) cap = '<div class="ex-res">' + (div ? (r * c) + ' ÷ ' + r + ' = ' + c : r + ' × ' + c + ' = ' + (r * c)) + '</div><p class="center muted">השורה של ' + esc(capOf(r).he) + '</p>';
  else cap = '<p class="center muted">גע במספר ותשמע את התרגיל. שורה × עמודה.</p>';
  cap += '<div class="legend"><span class="chip b0">עוד לא</span><span class="chip b1">לומד</span><span class="chip b2">בדרך</span><span class="chip b4">שולט!</span></div>';
  if (overlay) return '<div class="fb"><div class="box wide"><h2 class="gold">📐 לוח הכפל</h2>' + h + cap + '<button class="big g" data-a="closeTable">חזרה לשאלה ▶</button></div></div>';
  return h + cap;
}

/* ----- המגרש (לאנגלית): אזורים ושחקנים שאפשר לגעת בהם ----- */
function pitchSvg(demo) {
  var t = team(S.club), z = function (id, shape) { return shape.replace('/>', ' class="zone" data-a="zone" data-v="' + id + '"/>'); };
  var s = '<svg class="pitch" viewBox="0 0 320 200" role="img" aria-label="football pitch"><rect x="0" y="0" width="320" height="200" rx="10" fill="#2d8a45"/>';
  for (var i = 0; i < 5; i++) s += '<rect x="' + (10 + i * 60) + '" y="10" width="30" height="180" fill="rgba(255,255,255,.05)"/>';
  s += '<g fill="none" stroke="#fff" stroke-width="2"><rect x="10" y="10" width="300" height="180"/><line x1="160" y1="10" x2="160" y2="190"/><circle cx="160" cy="100" r="28"/><rect x="10" y="50" width="48" height="100"/><rect x="262" y="50" width="48" height="100"/><rect x="10" y="78" width="18" height="44"/><rect x="292" y="78" width="18" height="44"/>' +
    '<path d="M10 18 A8 8 0 0 0 18 10 M302 10 A8 8 0 0 0 310 18 M310 182 A8 8 0 0 0 302 190 M18 190 A8 8 0 0 0 10 182"/><rect x="2" y="86" width="8" height="28" stroke-width="3"/><rect x="310" y="86" width="8" height="28" stroke-width="3"/></g>' +
    '<circle cx="42" cy="100" r="2.5" fill="#fff"/><circle cx="278" cy="100" r="2.5" fill="#fff"/><circle cx="160" cy="100" r="2.5" fill="#fff"/>';
  if (!demo) {
    s += z('half', '<rect x="150" y="10" width="20" height="180" fill="transparent"/>') + z('box', '<rect x="10" y="50" width="48" height="100" fill="transparent"/>') + z('box', '<rect x="262" y="50" width="48" height="100" fill="transparent"/>') +
      z('circle', '<circle cx="160" cy="100" r="28" fill="transparent"/>') + z('halfc', '<rect x="151" y="72" width="18" height="56" fill="transparent"/>') + z('spot', '<circle cx="42" cy="100" r="12" fill="transparent"/>') + z('spot', '<circle cx="278" cy="100" r="13" fill="transparent"/>') +
      z('goal', '<rect x="0" y="76" width="16" height="48" fill="transparent"/>') + z('goal', '<rect x="304" y="76" width="16" height="48" fill="transparent"/>');
    [[10, 10], [310, 10], [310, 190], [10, 190]].forEach(function (p) { s += z('corner', '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="17" fill="transparent"/>'); });
  }
  [['gk', 26, 100], ['df', 84, 62], ['df', 84, 138], ['mf', 124, 46], ['mf', 124, 154], ['st', 222, 100]].forEach(function (p) {
    s += '<circle cx="' + p[1] + '" cy="' + p[2] + '" r="9" fill="' + (p[0] === 'gk' ? '#ffd23f' : t.c1) + '" stroke="#111" stroke-width="2"' + (demo ? '' : ' class="zone" data-a="zone" data-v="' + p[0] + '"') + '/>';
  });
  return s + '</svg>';
}

/* ----- כרטיס השחקן ----- */
function futCard() {
  var c = E.card(S), t = team(S.club);
  return '<div class="fut"><div class="fut-top"><div class="fut-ovr"><b>' + c.ovr + '</b><span>' + t.flag + '</span></div>' + myJersey('lg') + '</div><div class="fut-name">' + esc(S.name) + '</div>' +
    '<div class="fut-stats">' + ['add', 'sub', 'mul', 'div', 'eng', 'wri'].map(function (k) { return '<div><b>' + c[k] + '</b>' + STAT[k] + '</div>'; }).join('') + '</div></div>';
}
function trackSummary(tr) {
  var cur = E.current(S, tr), list = E.trackSkills(tr).filter(function (s) { return !s.soon; });
  var done = list.filter(function (s) { return E.st(S, s.id) >= (tr === 'write' ? 3 : 2); }).length;
  return { cur: cur ? E.skill(cur) : null, done: done, total: list.length };
}

/* ----- מסכים ----- */
var screens = {
  home: function () {
    var day = today(), sm = trackSummary('math'), se = trackSummary('eng'), sw = trackSummary('write'), stk = E.streak(S, day), dd = S.days[day];
    var plan = [sm.cur && sm.cur.he, se.cur && se.cur.he, sw.cur && sw.cur.he].filter(Boolean);
    return '<div class="topbar"><span class="pill">🔥 <b>' + stk + '</b> ' + (stk === 1 ? 'יום' : 'ימים') + '</span><h1>ליגת המספרים</h1>' + coinsPill() + '</div>' + futCard() +
      '<button class="big y cta" data-a="daily"><span>⚽ ' + (dd ? 'עוד אימון' : 'האימון של היום') + '</span><small>' + plan.map(esc).join(' · ') + '</small></button>' +
      '<div class="grid3 tracks">' + ['math', 'eng', 'write'].map(function (tr) {
        var s = { math: sm, eng: se, write: sw }[tr], T = C.tracks[tr];
        return '<button class="tile" data-a="goTrack" data-v="' + tr + '"><span class="ic">' + T.icon + '</span><span class="nm">' + T.he + '</span><span class="bar"><i style="width:' + Math.round(s.done / s.total * 100) + '%"></i></span><span class="sub ltri">' + s.done + ' / ' + s.total + '</span></button>';
      }).join('') + '</div>' +
      '<div class="grid2">' +
      '<button class="tile row-tile" data-a="openTable"><span class="ic">📐</span><span class="nm">לוח הכפל</span></button>' +
      '<button class="tile row-tile" data-a="goAlbum"><span class="ic">📒</span><span class="nm">אלבום <small>' + totalStickers() + '</small></span></button>' +
      '<button class="tile row-tile" data-a="goComp"><span class="ic">' + team(S.club).flag + '</span><span class="nm">המועדון שלי</span></button>' +
      '<button class="tile row-tile" data-a="goStats"><span class="ic">🏆</span><span class="nm">גביעים <small>' + Object.keys(S.trophies).length + '</small></span></button></div>' +
      '<div class="center foot"><button class="small gray" data-a="goParents">👨‍👩‍👦 פינת ההורים</button></div>';
  },
  track: function () {
    var tr = V.track || 'math', T = C.tracks[tr], cur = E.current(S, tr), h = topbar('goHome', T.icon + ' ' + T.he);
    if (tr === 'write') h += writeHome();
    C.stages[tr].forEach(function (sg, i) {
      var list = C.skills.filter(function (s) { return s.tr === tr && s.sg === i + 1; });
      if (!list.length || (tr === 'write' && i === 0)) return;
      var soon = list.every(function (s) { return s.soon; }), done = list.filter(function (s) { return E.st(S, s.id) >= 2; }).length;
      h += '<div class="card stage' + (soon ? ' soon' : '') + '"><div class="stage-h"><span class="ic">' + sg.icon + '</span><div class="grow"><h3>' + (i + 1) + '. ' + esc(sg.he) + ' <span class="ytag">' + sg.y + '</span></h3><p class="muted">' + esc(sg.about) + '</p></div><span class="cnt">' + (soon ? 'בקרוב' : done + '/' + list.length) + '</span></div>';
      if (!soon) h += '<div class="skills">' + list.map(function (s) {
        var open = E.isOpen(S, s.id), n = E.st(S, s.id);
        return '<button class="skill' + (s.id === cur ? ' cur' : '') + (open ? '' : ' locked') + '" data-a="playSkill" data-v="' + s.id + '"' + (open ? '' : ' disabled') + '><span class="nm">' + esc(s.he) + '</span>' + (s.soon ? '<span class="lock">בקרוב</span>' : open ? stars(Math.min(3, n)) : '<span class="lock">🔒</span>') + (s.id === cur ? '<span class="next">▶ הבא</span>' : '') + '</button>';
      }).join('') + '</div>';
      else h += '<p class="muted small">' + list.map(function (s) { return esc(s.he); }).join(' · ') + '</p>';
      h += '</div>';
    });
    if (tr !== 'write' && E.friendly(S, tr, 1).length) h += '<button class="big p" data-a="friendly" data-v="' + tr + '">🤝 משחק ידידות (חזרה)</button>';
    return h;
  },
  play: function () {
    var q = M.q, it = M.items[M.i], sk = E.skill(q.skill), n = M.items.length;
    var head = '<div class="topbar"><button class="small gray" data-a="quit" aria-label="יציאה">✖</button><span class="pill">' + PHASE[it.ph] + ' · <span class="ltri"><b>' + (M.i + 1) + '</b>/' + n + '</span></span>' + coinsPill() + '</div><div class="progress"><i style="width:' + Math.round(M.i / n * 100) + '%"></i></div>';
    var over = M.fb ? renderFeedback() : V.lesson ? renderLesson() : '';
    if (V.table && V.table.open) over = renderTable(true);
    return head + renderQuestion(q, sk) + over;
  },
  end: function () {
    var t = team(S.club), a = M.cardAfter, b = M.cardBefore, tot = M.goals + M.misses, pack = M.pack || [];
    var ups = ['add', 'sub', 'mul', 'div', 'eng', 'wri'].filter(function (k) { return a[k] > b[k]; });
    return '<div class="topbar"><span></span><h2>סיום האימון!</h2>' + coinsPill() + '</div>' +
      '<div class="card center">' + myJersey('lg') + '<h2>' + (M.misses === 0 ? '🏅 אימון מושלם!' : M.goals >= tot * 0.7 ? '🔥 אימון מעולה!' : '💪 כל הכבוד על המאמץ!') + '</h2><p>' + M.goals + ' גולים מתוך ' + tot + '</p>' +
      '<div class="reward">🪙 הרווחת ' + E.fmt(M.earned) + ' <span class="muted small">(כולל בונוס ' + REWARD.finish + ')</span></div>' +
      '<div class="ovr-up"><span>הכרטיס שלך</span><b>' + b.ovr + '</b>' + (a.ovr > b.ovr ? '<span class="arrow">➜</span><b class="up">' + a.ovr + '</b>' : '') + '</div>' +
      (ups.length ? '<p class="green">' + ups.map(function (k) { return STAT[k] + ' ' + b[k] + ' ← ' + a[k]; }).join(' · ') + '</p>' : '<p class="muted small">הכרטיס עולה כשעונים נכון בניסיון ראשון</p>') +
      (M.newTrophy ? '<div class="badge ultra">🏆 האלבום של ' + esc(t.name) + ' הושלם! גביע חדש!</div>' : '') + '</div>' +
      '<div class="card"><h3 class="center gold">🎴 חפיסת מדבקות: ' + esc(t.name) + '</h3>' + (pack.length ? '<div class="stickers">' + pack.map(function (p) { return stickerHtml(p, true, true); }).join('') + '</div>' : '<p class="center muted">כל המדבקות של הקבוצה כבר אצלך! קיבלת 20 מיליון במקום. אפשר לבחור מועדון אחר.</p>') + '</div>' +
      '<button class="big y" data-a="daily">🔁 עוד אימון</button><div class="grid2 gap-top"><button class="gray" data-a="goHome">🏠 בית</button><button class="p" data-a="goAlbumTeam" data-v="' + S.club + '">📒 לאלבום</button></div>';
  },
  table: function () {
    return topbar('goHome', '📐 לוח הכפל') + '<div class="card pad-s">' + renderTable(false) + '</div>' +
      '<div class="card flat"><p class="muted">💡 חילוק זה ההפך של כפל: כדי לפתור <b class="ltri">24 ÷ 8</b>, מחפשים את 24 בשורה של פדרי (8) ורואים באיזו עמודה הוא. 3!</p><p class="muted">הלוח נצבע ירוק כשעונים נכון, בלי עזרה, ביומיים שונים.</p></div>';
  },
  comp: function () {
    return topbar('goHome', 'המועדון שלי') + '<p class="center">בוחרים ליגה ואז קבוצה. אחרי כל אימון מקבלים <b>3 שחקנים</b> של הקבוצה שבחרת.</p><div class="grid2">' + D.competitions.map(function (c) {
      return '<button class="tile" data-a="pickComp" data-v="' + c.id + '"><span class="ic">' + c.icon + '</span><span class="nm">' + esc(c.name) + '</span><span class="sub">' + c.teams.length + ' קבוצות</span></button>';
    }).join('') + '</div>';
  },
  team: function () {
    var c = D.competitions.filter(function (x) { return x.id === V.comp; })[0] || D.competitions[0];
    return topbar('goComp', c.icon + ' ' + esc(c.name)) + '<p class="center">גע בקבוצה כדי לראות את השחקנים שלה ולאסוף אותם.</p><div class="grid3">' + c.teams.map(function (id) {
      var t = team(id), n = E.roster(id).length;
      return '<button class="tile' + (S.trophies[id] ? ' done' : '') + (id === S.club ? ' mine' : '') + '" data-a="pickTeam" data-v="' + id + '">' + jersey(id, S.trophies[id] ? '🏆' : t.flag, 'sm') + '<span class="nm sm">' + esc(t.name) + '</span><span class="cnt ltri">' + albumCount(id) + '/' + n + '</span></button>';
    }).join('') + '</div>';
  },
  album: function () {
    return topbar('goHome', '📒 אלבום') + '<p class="center muted">כל אימון = חפיסה חינם של המועדון שלך. חפיסה נוספת עולה ' + E.fmt(REWARD.pack) + '.</p><div class="grid3">' + Object.keys(D.teams).map(function (id) {
      var t = team(id), n = E.roster(id).length;
      return '<button class="tile' + (S.trophies[id] ? ' done' : '') + '" data-a="goAlbumTeam" data-v="' + id + '">' + jersey(id, albumCount(id) + '/' + n, 'sm') + '<span class="nm sm">' + esc(t.name) + '</span></button>';
    }).join('') + '</div>';
  },
  albumTeam: function () {
    var id = V.team, t = team(id), r = E.roster(id).sort(function (a, b) { return a.num - b.num; }), have = S.album[id] || [], full = have.length >= r.length, mine = id === S.club, rich = S.coins >= REWARD.pack;
    // איך משיגים שחקנים: תמיד כתוב למעלה, עם כפתור אחד ברור
    var how = full ? '<div class="card center"><span class="badge">🏆 אלבום מלא! כל השחקנים אצלך</span></div>' :
      '<div class="card how' + (V.howPulse ? ' pulse' : '') + '" id="how"><h3 class="gold">🎁 איך משיגים שחקנים?</h3>' +
      (mine ? '<p>מסיימים אימון ומקבלים <b>3 שחקנים</b> של ' + esc(t.name) + ' במתנה.</p><button class="big y" data-a="daily">⚽ להתאמן ולקבל 3 שחקנים</button>'
        : '<p>קודם בוחרים את ' + esc(t.name) + ' כמועדון שלך. אחרי כל אימון תקבל <b>3 שחקנים</b> שלה.</p><button class="big g" data-a="setClub" data-v="' + id + '">👕 אני רוצה את ' + esc(t.name) + '</button>') +
      '<p class="muted small gap-top">או קונים חפיסה של 3 שחקנים במטבעות:</p><button class="y" data-a="buyPack" data-v="' + id + '"' + (rich ? '' : ' disabled') + '>🎴 לקנות 3 שחקנים · ' + E.fmt(REWARD.pack) + '</button>' +
      (rich ? '' : '<p class="muted small">יש לך ' + E.fmt(S.coins) + '. חסר עוד ' + E.fmt(REWARD.pack - S.coins) + '. מתאמנים ומרוויחים!</p>') + '</div>';
    return topbar(V.albumBack === 'team' ? 'backTeam' : 'goAlbum', t.flag + ' ' + esc(t.name)) + how +
      '<div class="row sp"><span class="pill">שחקנים <span class="ltri"><b>' + have.length + '</b>/' + r.length + '</span></span>' + (mine ? '<span class="pill green">✔ המועדון שלי</span>' : '') + '</div>' +
      '<div class="stickers gap-top">' + r.map(function (p) { return stickerHtml(p, have.indexOf(p.en) >= 0, (V.newStickers || []).indexOf(p.en) >= 0); }).join('') + '</div>';
  },
  stats: function () {
    var ids = Object.keys(S.trophies);
    return topbar('goHome', '🏆 חדר הגביעים') + '<div class="card center"><div class="trophies">' + (ids.length ? '🏆'.repeat(Math.min(ids.length, 8)) : '🥅') + '</div><p>' + ids.length + ' אלבומים הושלמו · ' + S.stats.matches + ' אימונים · ' + S.stats.correct + ' גולים</p><p class="muted">סה״כ הרווחת ' + E.fmt(S.stats.earned) + ' 🪙</p></div>' +
      (ids.length ? '<div class="card flat">' + ids.map(function (id) { return '<div class="line">' + team(id).flag + ' ' + esc(team(id).name) + ' 🏆</div>'; }).join('') + '</div>' : '<p class="center muted">משלימים אלבום של קבוצה ומקבלים גביע.</p>');
  },
  parents: function () {
    if (!V.gateOk) return topbar('goHome', '👨‍👩‍👦 פינת ההורים') + '<div class="card center"><p>רק להורים. כמה זה <b class="ltri">7 × 8</b>?</p><input type="text" id="gateIn" inputmode="numeric" maxlength="3" autocomplete="off"><div class="gap-top"><button class="y" data-a="gate">כניסה</button></div>' + (V.gateBad ? '<p class="red">לא בדיוק. נסו שוב.</p>' : '') + '</div>';
    var day = today(), c = E.card(S), wq = 0, wok = 0, wd = 0, weak = E.weakFacts(S), i;
    for (i = 0; i < 7; i++) if (S.days[day - i]) { wd++; wq += S.days[day - i].q; wok += S.days[day - i].ok; }
    var opts = voices.filter(function (v) { return E.voiceScore(v, 'en-GB') >= 0; }).sort(function (a, b) { return E.voiceScore(b, 'en-GB') - E.voiceScore(a, 'en-GB'); });
    var prog = ['math', 'eng', 'write'].map(function (tr) {
      return '<h3>' + C.tracks[tr].icon + ' ' + C.tracks[tr].he + '</h3>' + E.stageProgress(S, tr).filter(function (p) { return p.total; }).map(function (p) {
        return '<div class="prow"><span class="grow">' + esc(p.he) + ' <span class="ytag">' + p.y + '</span></span><span class="bar"><i style="width:' + Math.round(p.done / p.total * 100) + '%"></i></span><span class="num">' + (p.soon ? 'בקרוב' : p.done + '/' + p.total) + '</span></div>';
      }).join('');
    }).join('');
    function seg(act, cur, items) { return '<div class="seg">' + items.map(function (x) { return '<button class="' + (cur === x[0] ? 'on' : '') + '" data-a="' + act + '" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>'; }
    return topbar('goHome', '👨‍👩‍👦 פינת ההורים') +
      '<div class="card"><h3 class="gold">השבוע</h3><p>' + wd + ' ימי אימון · ' + wq + ' שאלות · ' + (wq ? Math.round(wok / wq * 100) : 0) + '% נכון בניסיון ראשון · ציון כרטיס ' + c.ovr + '</p>' +
      '<p class="muted small">הבא בתור: ' + ['math', 'eng', 'write'].map(function (tr) { var k = E.current(S, tr); return k ? esc(E.skill(k).he) : 'הושלם'; }).join(' · ') + '</p></div>' +
      '<div class="card"><h3 class="gold">הדרך ל-Y4</h3>' + prog + '<p class="muted small">⭐ התחיל · ⭐⭐ שולט (5 נכונות ברצף) · ⭐⭐⭐ זוכר גם אחרי כמה ימים. "בקרוב" = ייבנה בשלב הבא של האפליקציה.</p></div>' +
      '<div class="card"><h3 class="gold">עובדות שכדאי לחזק</h3>' + (weak.length ? '<div class="chips ltr">' + weak.slice(0, 24).map(function (w) { return '<span class="chip b1">' + w + '</span>'; }).join('') + '</div>' : '<p class="muted">אין כרגע. עובדה נכנסת לכאן אחרי טעות, ויוצאת אחרי תשובה נכונה.</p>') + '</div>' +
      '<div class="card"><h3 class="gold">הגדרות</h3>' +
      '<label class="set"><span>שם</span><input type="text" id="nameIn" value="' + esc(S.name) + '" maxlength="14"></label>' +
      '<label class="set"><span>השם באנגלית (לשבחים בקול)</span><input type="text" id="nameEnIn" dir="ltr" value="' + esc(S.nameEn || '') + '" maxlength="14" autocapitalize="words" autocomplete="off"></label>' +
      '<div class="set"><span>שפת שאלות החשבון</span>' + seg('setLang', S.mathLang, [['he', 'עברית'], ['mix', 'עברית + English'], ['en', 'English']]) + '</div>' +
      '<div class="set"><span>אורך האימון היומי</span>' + seg('setLen', S.len, [['short', 'קצר'], ['normal', 'רגיל']]) + '</div>' +
      '<label class="set"><span>🔊 הקראה</span><span class="toggle ' + (S.speech ? 'on' : '') + '" data-a="toggleSpeech"></span></label>' +
      '<label class="set"><span>קול אנגלי</span><select id="voiceSel"><option value="">אוטומטי (בריטי)</option>' + opts.map(function (v) { return '<option value="' + esc(v.name) + '"' + (S.voice === v.name ? ' selected' : '') + '>' + esc(v.name) + ' (' + esc(v.lang) + ')</option>'; }).join('') + '</select></label>' +
      '<div class="row wrap"><button class="small gray" data-a="testVoice">🔊 בדיקה באנגלית</button><button class="small gray" data-a="testHe">🔊 בדיקה בעברית</button></div>' +
      '<label class="set"><span>לפתוח את כל המיומנויות</span><span class="toggle ' + (S.unlockAll ? 'on' : '') + '" data-a="toggleUnlock"></span></label>' +
      '<label class="set"><span>🎓 תדריכי המאמן</span><button class="small gray" data-a="resetSeen">להראות שוב</button></label>' +
      '<p class="muted small">הקול מגיע מהאייפד עצמו. לקול בריטי צלול יותר: הגדרות ← נגישות ← תוכן מדובר ← קולות ← אנגלית ← אנגלית (בריטניה) ← Serena או Kate ← להוריד את הגרסה המשופרת (Enhanced). אחר כך לבחור אותו כאן ב"קול אנגלי" וללחוץ "בדיקה באנגלית".</p></div>' +
      '<div class="card flat"><h3>חוק הפרסים של יהב</h3><p class="muted small">חיבור 5 · חיסור 10 · אנגלית 15 · כתיבה 15 · כפל 30 · חילוק 50 (במיליונים). בניסיון שני חצי. אחרי פתרון משותף 2. סיום אימון: +50 וחפיסת מדבקות.</p></div>' +
      '<div class="card"><h3 class="gold">💾 גיבוי ההתקדמות</h3><p class="muted small">ההתקדמות נשמרת רק במכשיר ובכתובת האלה. כדי לעבור מכשיר או כתובת: "הצג גיבוי", להעתיק את הטקסט, להדביק אותו כאן במכשיר השני וללחוץ "שחזר".</p>' +
      '<textarea id="bkText" rows="3" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="backup"></textarea>' +
      '<div class="row wrap"><button class="small gray" data-a="bkShow">📋 הצג גיבוי</button><button class="small gray" data-a="bkLoad">♻️ שחזר מהטקסט</button></div><p class="small" id="bkMsg">' + esc(V.bkMsg || '') + '</p></div>' +
      '<div class="center"><button class="small r" data-a="resetAsk">🗑 איפוס כל ההתקדמות</button></div>' +
      (V.resetAsk ? '<div class="card danger"><p class="center">לאפס את כל המטבעות, האלבום, הכוכבים והכתיבה של ' + esc(S.name) + '? אין דרך חזרה.</p><div class="grid2"><button class="r" data-a="resetYes">כן, לאפס</button><button class="gray" data-a="resetNo">לא</button></div></div>' : '');
  }
};
function writeHome() {
  var inked = Object.keys(S.ink).sort();
  var h = '<div class="card"><h3 class="gold center">✍️ כותבים ספרות בעט</h3><p class="muted center small">כל ספרה שלוש פעמים: על הקו ← על הנקודות ← מהזיכרון</p><div class="digits">' + C.digitOrder.map(function (d) {
    var n = E.st(S, 'w.' + d);
    return '<button class="dtile" data-a="playSkill" data-v="w.' + d + '"><svg viewBox="0 0 100 140" aria-hidden="true">' + (S.ink[d] ? Wr.inkSvg(S.ink[d], 0, 0, 140, '#ffd23f') : '<text x="50" y="100" text-anchor="middle" font-size="96" fill="rgba(255,255,255,.25)">' + d + '</text>') + '</svg>' + stars(n) + '</button>';
  }).join('') + '</div></div>';
  h += '<div class="card center"><h3 class="gold">👕 המספר שלי על החולצה</h3>' + myJersey('lg');
  if (inked.length) h += '<p class="muted small">בחר עד שתי ספרות שכתבת:</p><div class="row wrap center-row">' + inked.map(function (d) { return '<button class="small y" data-a="kitAdd" data-v="' + d + '">' + d + '</button>'; }).join('') + '<button class="small gray" data-a="kitClear">נקה</button></div>';
  else h += '<p class="muted small">כתוב ספרה, והיא תודפס על החולצה שלך בכתב ידך.</p>';
  return h + '</div>';
}

/* ----- שאלה ----- */
function mathHtml(q) {
  var t = q.text; if (!t) return '';
  var tok = t.split(' '), out = esc(t);
  if (q.cap && !q.raw && tok.length === 3 && (tok[1] === '×' || tok[1] === '÷')) {
    var idx = tok[1] === '÷' ? 2 : (Number(tok[2]) === q.cap ? 2 : 0);
    if (Number(tok[idx]) === q.cap) { tok[idx] = '<span class="capj">' + jersey(capOf(q.cap).team, q.cap, 'xs') + '</span>'; out = tok.join(' '); }
  }
  return '<div class="math' + (t.length > 11 ? ' long' : '') + '">' + out + (/\?/.test(t) ? '' : ' = <span class="q">?</span>') + '</div>' + (q.cap ? '<p class="capline">' + esc(capOf(q.cap).he) + ' = ' + q.cap + '</p>' : '');
}
function promptHtml(q, sk) {
  var he = '<p class="qhe">' + bidi(q.he) + '</p>', en = q.en && q.bigType !== 'sent' ? '<p class="qen" data-a="sayEn">' + esc(q.en) + ' <span class="mini">🔊</span></p>' : '';
  if (sk.tr === 'math') return S.mathLang === 'he' ? he : S.mathLang === 'en' ? en.replace('"qen"', '"qen main"') + he.replace('"qhe"', '"qhe sub"') : he + en;
  return he + en;
}
function bigHtml(q) {
  var b = q.big, spk = q.say ? '<button class="spk" data-a="speak" aria-label="לשמוע שוב">🔊</button>' : '';
  if (!q.bigType) return '';
  if (q.bigType === 'ear') return '<div class="bigrow"><button class="ear" data-a="speak" aria-label="לשמוע שוב">🔊</button></div>';
  if (q.bigType === 'pic') return '<div class="bigrow"><div class="bigpic">' + b + '</div>' + spk + '</div>';
  if (q.bigType === 'jersey') return '<div class="bigrow">' + shirt(b, '', 'lg') + '</div>';
  if (q.bigType === 'mask') return '<div class="bigrow"><div class="bigpic">' + b + '</div>' + spk + '</div><div class="bigword">' + esc(q.mask[0]) + '<span class="blank" style="width:' + (q.mask[1] * 0.62) + 'em"></span>' + esc(q.mask[2]) + '</div>';
  if (q.bigType === 'sent') return '<div class="bigrow"><div class="bigsent">' + esc(b) + '</div>' + spk + '</div>';
  return '<div class="bigrow"><div class="bigword' + (q.bigType === 'num' ? ' num' : '') + '">' + esc(b) + '</div>' + spk + '</div>';
}
function visHtml(v) { return !v ? '' : v.t === 'array' ? arrayVis(v.r, v.c, true) : v.t === 'tri' ? tri(v.a, v.b, v.p) : ''; }
function hintHtml(q) {
  var h = q.hint, o = '';
  if (!h) return '';
  if (h.t === 'frame') o = '<div class="ex-row">' + balls(h.a) + balls(h.n - h.a, 'ghost') + '</div><p>כמה ריקים?</p>';
  else if (h.t === 'balls') o = h.op === '+' ? '<div class="ex-row">' + balls(h.a) + '<b class="ex-op">+</b>' + balls(h.b, 'alt') + '</div>' : '<div class="ex-row">' + balls(h.a - h.b) + balls(h.b, 'out') + '</div>';
  else if (h.t === 'array') o = arrayVis(h.r, h.c);
  else if (h.t === 'halves') o = '<div class="arr"><div class="bag">' + balls(h.n / 2) + '</div><div class="bag">' + balls(h.n / 2) + '</div></div>';
  else if (h.t === 'skip') o = '<p>' + h.k + ' קפיצות של ' + h.step + ':</p>' + chips(multiples(h.step, Math.max(1, h.k - 1)).concat(['?']), '?');
  else if (h.t === 'inv') o = '<p>חשוב כפל: <b class="ltri">? × ' + h.d + ' = ' + h.p + '</b></p>' + chips(multiples(h.d, Math.max(h.p / h.d, 5)), h.p) + '<p>כמה קפיצות עד ' + h.p + '?</p>';
  else o = '<p>' + bidi(h.he) + '</p>';
  return '<div class="hint"><b>🥅 קורה! עוד ניסיון</b>' + o + '</div>';
}
function keypad() {
  return '<div class="keypad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (d) { return '<button data-a="key" data-v="' + d + '">' + d + '</button>'; }).join('') + '<button class="del" data-a="key" data-v="del" aria-label="מחק">⌫</button><button data-a="key" data-v="0">0</button><button class="ok" data-a="submit" aria-label="אישור">✔</button></div>';
}
function optsHtml(list) { return '<div class="copts num">' + list.map(function (x) { return '<button class="copt' + (M.wrongOpts.indexOf(x) >= 0 ? ' off' : '') + '" data-a="pick" data-v="' + x + '"' + (M.wrongOpts.indexOf(x) >= 0 ? ' disabled' : '') + '><span class="t">' + x + '</span></button>'; }).join('') + '</div>'; }
function shareHtml(q) {
  var m = M.manip, t = team(S.club);
  var h = '<div class="pile">' + (m.left ? balls(m.left) : '<span class="muted">הכדורים חולקו!</span>') + '</div><div class="sharers">';
  for (var i = 0; i < q.d; i++) {
    var p = q.players ? q.players[i] : null;
    h += '<button class="sharer" data-a="give" data-v="' + i + '">' + shirt(p ? team(p.team).c1 : t.c1, '', 'sm') + '<span class="nm">' + (p ? esc(p.he.split(' ').pop()) : 'שחקן ' + (i + 1)) + '</span><span class="got">' + balls(m.given[i]) + '</span></button>';
  }
  h += '</div>';
  if (m.left) h += (m.msg ? '<p class="center orange">' + m.msg + '</p>' : '<p class="center muted">גע בשחקן כדי לתת לו כדור</p>') + '<button class="full gray" data-a="round">⚽ סיבוב שלם: כדור לכל אחד</button>';
  else h += '<p class="center qhe">כמה כדורים קיבל כל שחקן?</p>' + optsHtml(q.opts);
  return h;
}
function jumpHtml(q) {
  var m = M.manip, k = q.total / q.step, x = function (i) { return 18 + i * (284 / k); }, s = '<svg class="nline" viewBox="0 0 320 96" aria-hidden="true"><line x1="10" y1="62" x2="310" y2="62" stroke="#fff" stroke-width="3" stroke-linecap="round"/>';
  for (var i = 0; i <= k; i++) s += '<line x1="' + x(i) + '" y1="55" x2="' + x(i) + '" y2="69" stroke="#fff" stroke-width="2"/><text x="' + x(i) + '" y="88" text-anchor="middle" font-size="' + (k > 8 ? 11 : 13) + '" fill="' + (i * q.step === q.total ? '#ffd23f' : '#bfe0c9') + '">' + (i * q.step) + '</text>';
  for (i = 1; i <= m.pos; i++) s += '<path d="M' + x(i - 1) + ' 54 Q' + ((x(i - 1) + x(i)) / 2) + ' 14 ' + x(i) + ' 54" fill="none" stroke="#5ee36d" stroke-width="3" stroke-linecap="round"/>';
  s += '<text x="' + x(m.pos) + '" y="52" text-anchor="middle" font-size="20">⚽</text></svg>';
  var done = m.pos >= k;
  return s + (done ? '<p class="center qhe">הגעת ל-' + q.total + '! כמה קפיצות עשית?</p>' + optsHtml(q.opts) : '<button class="big g" data-a="hop">🦘 קפיצה של ' + q.step + '</button>');
}
function buildHtml(q) {
  var w = q.answer, slots = '';
  for (var i = 0; i < w.length; i++) slots += '<span class="slot' + (i < M.built.length ? ' full' : i === M.built.length ? ' cur' : '') + '">' + (i < M.built.length ? esc(w[i]) : '') + '</span>';
  return '<div class="slots">' + slots + '</div><div class="tiles">' + q.tiles.map(function (c, i) {
    var used = M.built.indexOf(i) >= 0;
    return '<button class="tilebtn' + (used ? ' used' : '') + (M.bad === i ? ' bad' : '') + '" data-a="tile" data-v="' + i + '"' + (used ? ' disabled' : '') + '>' + esc(c) + '</button>';
  }).join('') + '</div>';
}
function writeHtml(q) {
  var mode = ['', 'עבור על הקו העבה', 'עבור על הנקודות', 'כתוב מהזיכרון'][q.mode];
  return '<p class="center muted">שלב ' + q.mode + ' מתוך 3: ' + mode + '</p><div class="wpad" id="wpad">' + Wr.guide(q.digit, q.mode) + '<canvas id="wcv"></canvas></div>' +
    '<p class="center wmsg" id="wmsg">' + (M.wmsg || (q.mode < 3 ? 'מתחילים מהנקודה הירוקה' : 'כתוב את הספרה ' + q.digit + ' בגדול')) + '</p>' +
    '<div class="row center-row"><button class="small gray" data-a="wDemo">▶ הדגמה</button><button class="small gray" data-a="wClear">🧽 נקה</button><button class="g" data-a="wCheck">✔ בדוק</button></div>' +
    (M.wfail >= 3 ? '<div class="center gap-top"><button class="small gray" data-a="wSkip">לדלג בינתיים ▶</button></div>' : '');
}
function renderQuestion(q, sk) {
  var math = sk.tr === 'math', body = '';
  var tools = '<span class="row tools"><button class="small gray" data-a="help" aria-label="הסבר">❓</button>' + (math ? '<button class="small p" data-a="openTable" aria-label="לוח הכפל">📐</button>' : '') + '</span>';
  var head = '<div class="row sp"><span class="badge s-' + sk.stat + '">' + esc(sk.he) + ' · ' + q.reward + 'M</span>' + tools + '</div>';
  if (q.kind === 'write') return '<div class="card qcard">' + head + '<p class="qhe">' + esc(q.he) + '</p>' + writeHtml(q) + '</div>';
  body += promptHtml(q, sk);
  if (q.players && q.kind === 'num') body += '<div class="players">' + pcard(q.players[0]) + '<span class="op">' + (q.text.indexOf('+') > 0 ? '+' : '−') + '</span>' + pcard(q.players[1]) + '</div>';
  body += bigHtml(q) + visHtml(q.vis) + mathHtml(q);
  if (M.hint) body += hintHtml(q);
  if (q.kind === 'num') body += '<div class="answerbox" id="ans">' + (M.input || '&nbsp;') + '</div>' + keypad();
  else if (q.kind === 'rem') body += '<div class="rembox"><button class="rb' + (M.focus === 0 ? ' on' : '') + '" data-a="focus" data-v="0"><small>קבוצות מלאות</small><b id="ans0">' + (M.input || '&nbsp;') + '</b></button><button class="rb' + (M.focus === 1 ? ' on' : '') + '" data-a="focus" data-v="1"><small>🪑 על הספסל</small><b id="ans1">' + (M.in2 || '&nbsp;') + '</b></button></div>' + keypad();
  else if (q.kind === 'choice') body += '<div class="copts ' + q.optType + '">' + q.opts.map(function (o, i) {
    var off = M.wrongOpts.indexOf(i) >= 0;
    return '<button class="copt' + (off ? ' off' : '') + '" data-a="pick" data-v="' + i + '"' + (off ? ' disabled' : '') + '>' + (o.pic ? '<span class="pic">' + o.pic + '</span>' : o.col ? shirt(o.col, '', '') : '<span class="t">' + esc(o.t) + '</span>') + '</button>';
  }).join('') + '</div>';
  else if (q.kind === 'share') body += shareHtml(q);
  else if (q.kind === 'jump') body += jumpHtml(q);
  else if (q.kind === 'build') body += buildHtml(q);
  else if (q.kind === 'tap') body += pitchSvg(false);
  return '<div class="card qcard">' + head + body + '</div>';
}
function renderFeedback() {
  var f = M.fb, q = M.q, sk = E.skill(q.skill), last = M.i + 1 >= M.items.length, rv = q.reveal;
  var reveal = rv ? '<div class="reveal"><span class="pic">' + rv.pic + '</span><b>' + esc(rv.w) + '</b><span>' + esc(rv.he) + '</span></div>' : '';
  var pr = f.praise ? '<p class="praise"><b class="ltri">' + esc(f.praise.en) + '</b><span>' + esc(f.praise.he) + '</span></p>' : '';
  var btn = '<button class="big ' + (f.ok ? 'g' : 'o') + '" data-a="next">' + (last ? '🏁 לסיום' : f.ok ? 'הבא ▶' : 'הבנתי ▶') + '</button>';
  if (f.write) return '<div class="fb good"><div class="box"><div class="big">' + '⭐'.repeat(f.stars) + '</div><h2>כתבת ' + q.digit + '!</h2>' + pr + myJersey('lg', String(q.digit)) + '<p class="muted">הספרה שלך על החולצה</p>' + (f.up ? '<p class="green">עלית מדרגה: ' + ['', 'על הקו ✔', 'על הנקודות ✔', 'מהזיכרון ✔'][q.mode] + '</p>' : '') + '<div class="reward">+' + E.fmt(f.reward) + ' 🪙</div>' + btn + '</div></div>';
  if (f.ok) return '<div class="fb good"><div class="box"><div class="big">' + (f.first ? '⚽ גול!' : '🎯 גול בניסיון שני!') + '</div>' + pr + (reveal || '<div class="ans">' + eqHtml(q.eq) + '</div>') +
    (sk.tr === 'math' && S.mathLang !== 'he' && q.say ? '<p class="qen" data-a="sayEq">' + esc(q.say) + ' <span class="mini">🔊</span></p>' : '') +
    '<div class="reward">+' + E.fmt(f.reward) + ' 🪙</div>' + (f.ev.star >= 2 ? '<div class="badge ultra">' + '⭐'.repeat(f.ev.star) + ' ' + (f.ev.star === 2 ? 'שלטת ב' : 'זוכר מצוין את ') + esc(sk.he) + '!</div>' : '') + (f.ev.green ? '<p class="green">🟩 עוד משבצת ירוקה בלוח הכפל!</p>' : '') + btn + '</div></div>';
  return '<div class="fb bad"><div class="box"><div class="coach">🧑‍🏫 בוא נראה יחד</div>' + reveal + '<ol class="steps">' + q.steps.map(function (s) { return '<li>' + bidi(s) + '</li>'; }).join('') + '</ol>' + (reveal ? '' : '<div class="ans">' + eqHtml(q.eq) + '</div>') +
    '<p class="muted small">השאלה תחזור עוד מעט, ואז תדע.</p><div class="reward small">+' + E.fmt(f.reward) + ' 🪙 על המאמץ</div>' + btn + '</div></div>';
}

/* ----- מהלך האימון ----- */
function render() {
  if (pad && M && !M.fb) { try { M.ink = pad.strokes(); } catch (e) { } }
  pad = null;
  var fn = screens[V.screen] || screens.home, key = V.screen + (M ? ':' + M.i : '') + (V.track || '');
  document.getElementById('app').innerHTML = fn();
  if (V.screen === 'play' && M && M.q.kind === 'write' && !M.fb && !V.lesson) {
    var cv = document.getElementById('wcv');
    if (cv) { pad = Wr.attach(cv, { digit: M.q.digit }); if (M.ink && M.ink.length) pad.set(M.ink); }
  }
  if (key !== V.key) { V.key = key; root.scrollTo(0, 0); }
}
function pay(n) { S.coins += n; S.stats.earned += n; if (M) M.earned += n; }
function live() { return M && !M.fb && !V.lesson && !(V.table && V.table.open); }
function startSession(items, mode, track) {
  if (!items.length) return;
  M = { items: items, n0: items.length, i: 0, mode: mode, track: track, earned: 0, goals: 0, misses: 0, recent: [], roster: E.roster(S.club), cardBefore: E.card(S) };
  loadItem(); V.screen = 'play'; render(); afterShow();
}
function loadItem() {
  var it = M.items[M.i];
  // באימון היומי: מי ששלט במיומנות באמצע האימון ממשיך מיד למיומנות הבאה במסלול
  if ((it.ph === 'math' || it.ph === 'eng') && !it.re && E.st(S, it.s) >= 2) { var nx = E.current(S, it.ph); if (nx) it.s = nx; }
  var sk = E.skill(it.s), key = lessonKey(sk);
  M.q = it.q || E.gen(it.s, { S: S, roster: M.roster, avoid: M.recent });
  M.tries = 0; M.input = ''; M.in2 = ''; M.focus = 0; M.fb = null; M.hint = false; M.wrongOpts = []; M.usedTable = false; M.built = []; M.bad = -1; M.badN = 0; M.wmsg = ''; M.wfail = 0; M.ink = null;
  M.manip = M.q.kind === 'share' ? { given: new Array(M.q.d).fill(0), left: M.q.total, msg: '' } : M.q.kind === 'jump' ? { pos: 0 } : null;
  V.table = null; V.lesson = key && !S.seen[key] && (sk.tr === 'write' || E.st(S, sk.id) < 2) ? key : null; // לא מסבירים מה שכבר יודעים
}
function afterShow() {
  var q = M.q, sk = E.skill(q.skill);
  if (V.lesson) speakHe(lessonOf(sk).say);
  else if (sk.tr === 'eng' && q.say) speak(q.say);
  else if (sk.tr === 'math' && S.mathLang === 'en' && q.en) speak(q.en);
}
function answer(input) {
  var q = M.q;
  if (E.check(q, input)) return goal();
  M.tries++;
  if (q.kind === 'choice' || q.kind === 'share' || q.kind === 'jump') M.wrongOpts.push(input);
  if (M.tries >= 2) return solution();
  M.hint = true; M.input = ''; M.in2 = ''; M.focus = 0;
  render();
  if (E.skill(q.skill).tr === 'eng' && (q.say || q.sayAfter)) speak(q.say || q.sayAfter, { rate: 0.6 }); // רמז: שומעים שוב, לאט
}
function goal() {
  var q = M.q, re = !!M.items[M.i].re, first = M.tries === 0 && !re, reward = first ? q.reward : Math.ceil(q.reward / 2), sk = E.skill(q.skill);
  // שאלה שחזרה אחרי פתרון משותף היא תיקון: חצי פרס, ולא נספרת כהצלחה בניסיון ראשון (לא לכוכבים ולא ללוח)
  var ev = re ? { star: 0, green: false } : E.record(S, q, { first: first, aided: M.usedTable }, today());
  pay(reward); M.goals++; S.stats.correct++;
  if (q.fact) { M.recent.push(q.fact); if (M.recent.length > 3) M.recent.shift(); }
  if (M.tries >= 2) requeue();
  M.fb = { ok: true, reward: reward, first: first, ev: ev, praise: praise() };
  save(); render(); speakGoal(M.fb.praise);
  if (sk.tr === 'eng') { var w = q.sayAfter || (q.reveal && q.reveal.w) || ''; if (w) speak(w, { queue: true }); }
  else if (S.mathLang !== 'he' && q.say) speak(q.say, { queue: true });
}
function requeue() { var it = M.items[M.i]; if (!it.re) M.items.splice(Math.min(M.i + 3, M.items.length), 0, { s: it.s, ph: it.ph, re: true, q: M.q }); }
function solution() {
  var q = M.q;
  if (!M.items[M.i].re) E.record(S, q, { first: false }, today());
  pay(REWARD.miss); M.misses++; S.stats.wrong++; requeue();
  M.fb = { ok: false, reward: REWARD.miss };
  save(); render();
  if (E.skill(q.skill).tr === 'eng') { var w = (q.reveal && q.reveal.w) || q.say || q.sayAfter; if (w) speak(w); }
}
function endSession() {
  if (M.n0 < 3) { var tr = M.track || E.skill(M.items[0].s).tr; save(); M = null; V.track = tr; V.screen = 'track'; render(); return; }
  pay(REWARD.finish); S.stats.matches++;
  M.pack = openPack(S.club, 3);
  if (!M.pack.length) pay(20);
  M.newTrophy = checkTrophy(S.club); M.cardAfter = E.card(S);
  save(); V.screen = 'end'; V.table = null; V.lesson = null; render(); confetti();
}
function openPack(id, n) {
  var have = S.album[id] = S.album[id] || [];
  var got = E.shuffle(E.roster(id).filter(function (p) { return have.indexOf(p.en) < 0; })).slice(0, n);
  got.forEach(function (p) { have.push(p.en); });
  return got;
}
function checkTrophy(id) {
  if (S.trophies[id]) return false;
  if (albumCount(id) >= E.roster(id).length) { S.trophies[id] = true; return true; }
  return false;
}
function confetti() {
  var em = ['⚽', '🏆', '🪙', '⭐', '🎉', '🥅'];
  for (var i = 0; i < 24; i++) {
    var s = document.createElement('span'); s.className = 'confetti'; s.textContent = E.pick(em);
    s.style.left = E.rnd(100) + 'vw'; s.style.animationDelay = (Math.random() * 1.2) + 's';
    document.body.appendChild(s); setTimeout(function (el) { el.remove(); }, 4000, s);
  }
}
function tableHint() {
  var q = M && M.q; if (!q || !q.table) return {};
  return { row: q.table.row && q.table.row <= 12 ? q.table.row : 0, col: q.table.col && q.table.col <= 12 ? q.table.col : 0 };
}
function setMsg(t) { M.wmsg = t; var el = document.getElementById('wmsg'); if (el) el.textContent = t; }

/* ----- פעולות ----- */
var A = {
  goHome: function () { M = null; V.screen = 'home'; V.resetAsk = false; V.gateOk = false; V.gateBad = false; V.table = null; V.lesson = null; render(); },
  daily: function () { startSession(E.daily(S, today()), 'daily', null); },
  goTrack: function (v) { V.track = v; V.screen = 'track'; render(); },
  playSkill: function (v) { if (E.isOpen(S, v)) startSession(E.skillSession(S, v), 'skill', E.skill(v).tr); },
  friendly: function (v) { startSession(E.friendly(S, v, 8), 'review', v); },
  quit: function () { var tr = M && M.track; M = null; V.lesson = null; V.table = null; if (tr) { V.track = tr; V.screen = 'track'; } else V.screen = 'home'; render(); },
  help: function () { if (!M || M.fb) return; var sk = E.skill(M.q.skill); V.lesson = lessonKey(sk) || 'x'; render(); speakHe(lessonOf(sk).say); },
  sayLesson: function () { if (M) speakHe(lessonOf(E.skill(M.q.skill)).say); },
  closeLesson: function () { if (V.lesson) { S.seen[V.lesson] = true; save(); } V.lesson = null; render(); if (M && V.screen === 'play') afterShow(); },
  sayWord: function (v) { speak(v, { force: true }); },
  sayEn: function () { if (M && M.q.en) speak(M.q.en, { force: true }); },
  sayEq: function () { if (M && M.q.say) speak(M.q.say, { force: true }); },
  speak: function () { if (M && M.q.say) speak(M.q.say, { force: true }); },
  openTable: function () {
    if (V.screen === 'play' && M) { var h = tableHint(); if (V.lesson) { S.seen[V.lesson] = true; V.lesson = null; } V.table = { open: true, row: h.row, col: h.col, hint: !!h.row, div: M.q.text && M.q.text.indexOf('÷') > 0 && !h.col }; if (M.q.fact) M.usedTable = true; render(); }
    else { V.table = {}; V.screen = 'table'; render(); }
  },
  closeTable: function () { V.table = null; render(); },
  tableMode: function (v) { V.table = V.table || {}; V.table.div = v === 'd'; render(); },
  cell: function (v) {
    var p = v.split(',').map(Number), T = V.table || {}, div = !!T.div, r = p[0], c = p[1];
    V.table = { open: !!T.open, row: r, col: c, div: div }; render();
    var he = div ? (r * c) + ' חלקי ' + r + ' שווה ' + c : r + ' כפול ' + c + ' שווה ' + (r * c);
    var en = div ? E.words(r * c) + ' divided by ' + E.words(r) + ' equals ' + E.words(c) : E.words(r) + ' times ' + E.words(c) + ' equals ' + E.words(r * c);
    if (S.mathLang === 'en') speak(en); else { speakHe(he); if (S.mathLang === 'mix') speak(en, { queue: true }); }
  },
  key: function (v) {
    if (!live() || (M.q.kind !== 'num' && M.q.kind !== 'rem')) return;
    var f = M.q.kind === 'rem' && M.focus === 1 ? 'in2' : 'input';
    if (v === 'del') M[f] = M[f].slice(0, -1); else if (M[f].length < 4) M[f] += v;
    var el = document.getElementById(M.q.kind === 'rem' ? 'ans' + M.focus : 'ans'); if (el) el.innerHTML = M[f] || '&nbsp;';
  },
  focus: function (v) { if (live()) { M.focus = +v; render(); } },
  submit: function () {
    if (!live()) return;
    if (M.q.kind === 'num') { if (M.input !== '') answer(M.input); }
    else if (M.q.kind === 'rem') { if (M.input === '') { if (M.focus !== 0) { M.focus = 0; render(); } return; } if (M.in2 === '') { M.focus = 1; render(); return; } answer([M.input, M.in2]); }
  },
  pick: function (v) { if (live() && M.wrongOpts.indexOf(Number(v)) < 0 && (M.q.kind === 'choice' || ((M.q.kind === 'share' && !M.manip.left) || (M.q.kind === 'jump' && M.manip.pos * M.q.step >= M.q.total)))) answer(Number(v)); },
  zone: function (v) { if (live() && M.q.kind === 'tap') answer(v); },
  give: function (v) {
    if (!live() || M.q.kind !== 'share' || !M.manip.left) return;
    var m = M.manip, i = +v, min = Math.min.apply(null, m.given);
    if (m.given[i] > min) m.msg = 'רגע! קודם נותנים לכולם. שיהיה הוגן ⚖️'; else { m.given[i]++; m.left--; m.msg = ''; }
    render();
  },
  round: function () {
    if (!live() || M.q.kind !== 'share' || !M.manip.left) return;
    var m = M.manip, mx = Math.max.apply(null, m.given), mn = Math.min.apply(null, m.given), goalN = mn === mx ? mx + 1 : mx; // קודם משלימים למי שחסר, אחרת כדור לכל אחד
    for (var i = 0; i < M.q.d; i++) while (m.given[i] < goalN && m.left > 0) { m.given[i]++; m.left--; }
    m.msg = ''; render();
  },
  hop: function () { if (live() && M.q.kind === 'jump' && M.manip.pos * M.q.step < M.q.total) { M.manip.pos++; render(); } },
  tile: function (v) {
    if (!live() || M.q.kind !== 'build') return;
    var i = +v, q = M.q, want = q.answer[M.built.length];
    if (q.tiles[i] === want) { M.built.push(i); M.bad = -1; M.badN = 0; if (M.built.length >= q.answer.length) return goal(); render(); return; }
    M.tries++; M.bad = i; M.badN++;
    if (M.badN >= 2) { for (var k = 0; k < q.tiles.length; k++) if (q.tiles[k] === want && M.built.indexOf(k) < 0) { M.built.push(k); break; } M.bad = -1; M.badN = 0; if (M.built.length >= q.answer.length) return goal(); }
    render(); speak(q.say, { rate: 0.6 });
  },
  wDemo: function () { if (pad && !pad.busy()) pad.demo(); },
  wClear: function () { if (pad) pad.clear(); M.ink = null; setMsg('מתחילים מהנקודה הירוקה'); },
  wCheck: function () {
    if (!live() || M.q.kind !== 'write' || !pad || pad.busy()) return;
    var q = M.q, strokes = pad.strokes(), r = Wr.score(q.digit, strokes, q.mode);
    if (!r.ok) {
      M.wfail++;
      setMsg({ empty: 'קודם כותבים את הספרה ✍️', cover: 'כמעט! עבור על כל הספרה, עד הסוף', dir: 'הכיוון הפוך. מתחילים מהנקודה הירוקה, עם החצים. לחץ על הדגמה', messy: 'נסה שוב, לאט, קרוב לקו', other: 'זה נראה יותר כמו ' + r.like + '. כותבים ' + q.digit + ', כמו בהדגמה' }[r.why]);
      if (M.wfail === 3) render();
      if ((r.why === 'dir' || r.why === 'other') && q.mode === 3) { pad.clear(); pad.demo(); }
      return;
    }
    S.ink[q.digit] = Wr.compact(Wr.normalize(strokes));
    var up = E.recordWrite(S, q.digit, q.mode, today());
    pay(q.reward); M.goals++; S.stats.correct++;
    M.fb = { ok: true, write: true, stars: r.stars, reward: q.reward, up: up, praise: praise() };
    save(); render(); speakGoal(M.fb.praise); speak(q.say, { queue: true });
  },
  wSkip: function () { if (M && M.q.kind === 'write') { M.fb = { ok: false }; A.next(); } },
  kitAdd: function (v) { S.kit = (String(S.kit || '') + v).slice(-2); save(); render(); },
  kitClear: function () { S.kit = ''; save(); render(); },
  next: function () {
    if (!M || !M.fb) return;
    M.i++;
    if (M.i >= M.items.length) return endSession();
    loadItem(); tNext = Date.now(); render(); afterShow();
  },
  goComp: function () { V.screen = 'comp'; render(); },
  pickComp: function (v) { V.comp = v; V.screen = 'team'; render(); },
  pickTeam: function (v) { V.team = v; V.newStickers = []; V.albumBack = 'team'; V.howPulse = false; V.screen = 'albumTeam'; render(); },
  backTeam: function () { V.screen = 'team'; render(); },
  // נגיעה בשחקן נעול: מקפיצים את ההסבר איך משיגים אותו
  howGet: function () { V.howPulse = true; render(); V.howPulse = false; var el = document.getElementById('how'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); },
  setClub: function (v) { if (D.teams[v]) { S.club = v; save(); render(); } },
  goAlbum: function () { V.screen = 'album'; V.newStickers = []; render(); },
  goAlbumTeam: function (v) { V.albumBack = 'album'; V.team = v; V.newStickers = M && M.pack && S.club === v ? M.pack.map(function (p) { return p.en; }) : []; V.screen = 'albumTeam'; render(); },
  buyPack: function (v) { if (S.coins < REWARD.pack) return; S.coins -= REWARD.pack; var got = openPack(v, 3); V.newStickers = got.map(function (p) { return p.en; }); var tro = checkTrophy(v); save(); render(); if (tro) confetti(); },
  goStats: function () { V.screen = 'stats'; render(); },
  goParents: function () { V.screen = 'parents'; V.gateBad = false; V.bkMsg = ''; render(); },
  gate: function () { var el = document.getElementById('gateIn'); V.gateOk = !!el && el.value.trim() === '56'; V.gateBad = !V.gateOk; render(); },
  setLang: function (v) { S.mathLang = v; save(); render(); },
  setLen: function (v) { S.len = v; save(); render(); },
  toggleSpeech: function () { S.speech = !S.speech; save(); render(); },
  toggleUnlock: function () { S.unlockAll = !S.unlockAll; save(); render(); },
  testVoice: function () { speak(praise().en + ' Thirty divided by ten equals three.', { force: true }); },
  testHe: function () { speakHe('30 לחלק במסי שווה 3', { force: true }); },
  bkShow: function () {
    var el = document.getElementById('bkText'), m = document.getElementById('bkMsg'); if (!el) return;
    el.value = JSON.stringify(S); el.focus(); el.select();
    var ok = false; try { ok = document.execCommand('copy'); } catch (e) { }
    if (m) m.textContent = ok ? 'הגיבוי הועתק. אפשר להדביק אותו בהודעה לעצמך.' : 'סמנו את כל הטקסט והעתיקו אותו.';
  },
  bkLoad: function () {
    var el = document.getElementById('bkText'), o = null;
    try { o = JSON.parse(el.value); } catch (e) { }
    if (!o || o.v !== 2 || typeof o.skills !== 'object' || typeof o.coins !== 'number') { V.bkMsg = 'זה לא טקסט גיבוי תקין. לא שונה דבר.'; render(); return; }
    S = deepMerge(E.newState(), o); save(); V.bkMsg = 'שוחזר ✔ ' + S.name + ', ' + S.coins + ' מיליון'; render();
  },
  resetSeen: function () { S.seen = {}; save(); render(); },
  resetAsk: function () { V.resetAsk = true; render(); },
  resetNo: function () { V.resetAsk = false; render(); },
  resetYes: function () { try { localStorage.removeItem(KEY); localStorage.removeItem(OLD); } catch (e) { } S = E.migrate(null); V = { screen: 'home', day: V.day }; M = null; render(); }
};

var tNext = 0;
document.addEventListener('click', function (e) {
  var el = e.target.closest('[data-a]'); if (!el || el.disabled) return;
  if (e.isTrusted && Date.now() - tNext < 350) return; // לחיצה כפולה על "הבא" לא עונה בטעות על השאלה הבאה
  var a = el.getAttribute('data-a');
  if (A[a]) A[a](el.getAttribute('data-v'), el);
});
document.addEventListener('change', function (e) {
  if (e.target.id === 'nameIn') { S.name = e.target.value.trim() || 'יהב'; save(); }
  if (e.target.id === 'nameEnIn') { S.nameEn = e.target.value.replace(/[^A-Za-z '-]/g, '').trim(); save(); }
  if (e.target.id === 'voiceSel') { S.voice = e.target.value; save(); }
});
document.addEventListener('keydown', function (e) {
  if (e.target && e.target.tagName === 'INPUT') { if (e.key === 'Enter' && e.target.id === 'gateIn') A.gate(); return; }
  if (!M || V.screen !== 'play') return;
  if (V.table && V.table.open) { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); A.closeTable(); } return; }
  if (V.lesson) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); A.closeLesson(); } return; }
  if (M.fb) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); A.next(); } return; }
  var q = M.q;
  if (q.kind === 'num' || q.kind === 'rem') {
    if (/^[0-9]$/.test(e.key)) A.key(e.key); else if (e.key === 'Backspace') A.key('del'); else if (e.key === 'Enter') A.submit(); else if (e.key === 'Tab' && q.kind === 'rem') { e.preventDefault(); A.focus(M.focus ? 0 : 1); }
  } else if (q.kind === 'choice' && /^[1-4]$/.test(e.key)) A.pick(+e.key - 1);
});

function start(snap) {
  S = load();
  if (snap && snap.S && snap.S.v === 2) { S = deepMerge(E.newState(), snap.S); V = snap.V || V; M = snap.M || null; }
  if (M && (!M.items || !M.q)) M = null;
  if (!M && (V.screen === 'play' || V.screen === 'end')) V.screen = 'home';
  save(); render();
}
try { if (root.claude && root.claude.hot && root.claude.hot.snapshot) root.claude.hot.snapshot(function () { return { S: S, V: V, M: M }; }); } catch (e) { }
if (root.claude && root.claude.hot && root.claude.hot.ready) root.claude.hot.ready(start); else start((root.claude && root.claude.hot && root.claude.hot.data) || null);
root.App = { actions: A, state: function () { return { S: S, V: V, M: M }; }, render: render, save: save,
  setDay: function (d) { V.day = d; }, ink: function (strokes) { if (pad) pad.set(strokes); }, said: function () { return root.__said || []; } };
})(typeof window !== 'undefined' ? window : globalThis);
