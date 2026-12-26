/* ליגת המספרים — תכנית הלימודים: מסלולים, שלבים, מיומנויות ותוכן. היעד: Y4 בריטי.
   מיומנות: id, tr (מסלול), sg (שלב), he (שם), en (המונח באנגלית), g (מחולל ב-engine.js), p (פרמטרים),
   stat (נתון בכרטיס השחקן), n (שאלות באימון), soon (ייבנה בבנייה 2/3 — נספר בציון, עדיין נעול). */
(function (root) {
'use strict';

// קפטן לכל לוח כפל: "הלוח של מסי" = לוח ה-10, "42 לחלק ברונאלדו" = 42 ÷ 7
var captains = {
  1:  { en: 'Thibaut Courtois', he: 'קורטואה', team: 'realmadrid' },
  2:  { en: 'Dani Carvajal', he: 'קרבחאל', team: 'realmadrid' },
  3:  { en: 'Éder Militão', he: 'מיליטאו', team: 'realmadrid' },
  4:  { en: 'Virgil van Dijk', he: 'ואן דייק', team: 'liverpool' },
  5:  { en: 'Jude Bellingham', he: 'בלינגהאם', team: 'realmadrid' },
  6:  { en: 'Gavi', he: 'גאבי', team: 'barcelona' },
  7:  { en: 'Cristiano Ronaldo', he: 'רונאלדו', team: 'alnassr' },
  8:  { en: 'Pedri', he: 'פדרי', team: 'barcelona' },
  9:  { en: 'Erling Haaland', he: 'הולאנד', team: 'mancity' },
  10: { en: 'Lionel Messi', he: 'מסי', team: 'intermiami' },
  11: { en: 'Mohamed Salah', he: 'סלאח', team: 'liverpool' },
  12: { en: 'Trent Alexander-Arnold', he: 'טרנט', team: 'realmadrid' }
};

var tracks = {
  math:  { he: 'חשבון', en: 'Maths', icon: '🧮' },
  eng:   { he: 'אנגלית', en: 'English', icon: '🔤' },
  write: { he: 'כתיבה', en: 'Handwriting', icon: '✍️' }
};

var stages = {
  math: [
    { he: 'מגרש השכונה', y: 'Y1–Y2', icon: '🏘️', about: 'חיבור, חיסור, כפולות וחצאים' },
    { he: 'האקדמיה', y: 'Y2', icon: '🎒', about: 'כפל כקבוצות, לוחות 2, 5, 10, וחילוק בידיים' },
    { he: 'קבוצת הנוער', y: 'Y3', icon: '🧢', about: 'לוחות 3, 4, 8 וחילוק, נקודות בליגה' },
    { he: 'הקבוצה הבוגרת', y: 'Y4', icon: '🏟️', about: 'לוחות 6, 7, 9, 11, 12, שארית, גורמים' },
    { he: 'ליגת האלופים', y: 'Y4', icon: '⭐', about: 'מספרים גדולים, שברים, זמן, כסף, המגרש' },
    { he: 'הגמר', y: 'Y4', icon: '🏆', about: 'מבחן לוח הכפל הבריטי' }
  ],
  eng: [
    { he: 'אותיות וצלילים', y: 'Phonics', icon: '🔡', about: 'באיזו אות מתחילה המילה' },
    { he: 'מילים קצרות', y: 'Phonics', icon: '🥅', about: 'kit, net, cup — קוראים כמו שכותבים' },
    { he: 'צירופי צלילים', y: 'Phonics', icon: '🎧', about: 'sh, ch, ee, oa, igh' },
    { he: 'אוצר מילים', y: 'Y1–Y2', icon: '🗣️', about: 'מספרים, מילות חשבון, מגרש, גוף, פעלים' },
    { he: 'משפטים', y: 'Y2–Y3', icon: '💬', about: 'Messi passes the ball' },
    { he: 'קריאה', y: 'Y3', icon: '📰', about: 'דו״חות משחק ושאלות הבנה' },
    { he: 'כתיב Y3/4', y: 'Y4', icon: '📝', about: '100 המילים של Y3/4' }
  ],
  write: [
    { he: 'ספרות', y: 'Y1', icon: '🔢', about: 'כותבים 0–9 בעט' },
    { he: 'אותיות', y: 'Y1–Y2', icon: '🔠', about: 'אותיות באנגלית' }
  ]
};

function M(id, sg, he, en, g, p, stat, extra) {
  var s = { id: 'm.' + id, tr: 'math', sg: sg, he: he, en: en, g: g, p: p || {}, stat: stat };
  if (extra) for (var k in extra) s[k] = extra[k];
  return s;
}
function E(id, sg, he, en, g, p, extra) {
  var s = { id: 'e.' + id, tr: 'eng', sg: sg, he: he, en: en, g: g, p: p || {}, stat: 'eng' };
  if (extra) for (var k in extra) s[k] = extra[k];
  return s;
}
function T(n) { return M('t' + n, n === 2 || n === 5 || n === 10 ? 2 : n === 3 || n === 4 || n === 8 ? 3 : 4, 'הלוח של ' + captains[n].he + ' · ' + n, n + ' times table', 'table', { t: n }, 'mul', { lesson: 'table' }); }
function Dv(n) { return M('d' + n, n === 2 || n === 5 || n === 10 ? 2 : n === 3 || n === 4 || n === 8 ? 3 : 4, 'לחלק ב' + captains[n].he + ' · ' + n, 'divide by ' + n, 'divt', { t: n }, 'div', { lesson: 'divt' }); }
function soonM(id, he, stat, sg) { return M(id, sg || 5, he, '', null, null, stat, { soon: true }); }
function soonE(id, sg, he) { return E(id, sg, he, '', null, null, { soon: true }); }

var skills = [
  /* ---- חשבון 1: מגרש השכונה ---- */
  M('bonds10', 1, 'חברים של 10', 'number bonds to 10', 'bonds', { n: 10 }, 'add', { lesson: 'bonds' }),
  M('add20', 1, 'חיבור עד 20', 'add within 20', 'add', { max: 20 }, 'add', { lesson: 'add' }),
  M('sub20', 1, 'חיסור עד 20', 'subtract within 20', 'sub', { max: 20 }, 'sub', { lesson: 'sub' }),
  M('tens', 1, 'עשרות ויחידות', 'tens and ones', 'tens', {}, 'add', { lesson: 'tens' }),
  M('add100', 1, 'חיבור עד 100', 'add within 100', 'add', { max: 99 }, 'add', { lesson: 'add' }),
  M('sub100', 1, 'חיסור עד 100', 'subtract within 100', 'sub', { max: 99 }, 'sub', { lesson: 'sub' }),
  M('double', 1, 'כפולות', 'doubles', 'double', {}, 'mul', { lesson: 'double' }),
  M('half', 1, 'חצאים (מחצית!)', 'halves', 'half', {}, 'div', { lesson: 'half' }),
  M('skip', 1, 'קפיצות של 2, 5, 10', 'count in 2s, 5s and 10s', 'skip', { steps: [2, 5, 10] }, 'mul', { lesson: 'skip' }),
  /* ---- חשבון 2: האקדמיה ---- */
  M('groups', 2, 'כפל: קבוצות שוות', 'equal groups', 'groups', {}, 'mul', { lesson: 'groups' }),
  M('share', 2, 'חילוק בידיים: מחלקים כדורים', 'share equally', 'share', {}, 'div', { lesson: 'share', n: 4 }),
  T(10),
  M('jump', 2, 'חילוק בקפיצות: כמה קבוצות?', 'groups of', 'jump', { steps: [2, 5, 10] }, 'div', { lesson: 'jump', n: 4 }),
  T(5), T(2),
  M('fam1', 2, 'משפחות עובדות: 2, 5, 10', 'fact families', 'family', { ts: [2, 5, 10] }, 'div', { lesson: 'family' }),
  Dv(10), Dv(5), Dv(2),
  /* ---- חשבון 3: קבוצת הנוער ---- */
  T(3), Dv(3), T(4), Dv(4), T(8), Dv(8),
  M('points', 3, 'נקודות בליגה', 'league points', 'points', {}, 'mul', { lesson: 'points' }),
  M('add1000', 3, 'חיבור עד 1,000', 'add 3-digit numbers', 'add1000', {}, 'add', { lesson: 'add1000' }),
  M('sub1000', 3, 'חיסור עד 1,000', 'subtract 3-digit numbers', 'sub1000', {}, 'sub', { lesson: 'add1000' }),
  M('mix3', 3, 'כפל וחילוק מעורב', 'multiply and divide', 'mixmd', { ts: [2, 3, 4, 5, 8, 10] }, 'div', { lesson: 'divt' }),
  /* ---- חשבון 4: הקבוצה הבוגרת ---- */
  T(6), Dv(6), T(7), Dv(7), T(9), Dv(9), T(11), Dv(11), T(12), Dv(12),
  M('zero1', 4, 'כפל ב-0 וב-1', 'multiply by 0 and 1', 'zero1', {}, 'mul', { lesson: 'zero1' }),
  M('three', 4, 'שלושה מספרים', 'multiply three numbers', 'three', {}, 'mul', { lesson: 'three' }),
  M('factors', 4, 'זוגות גורמים', 'factor pairs', 'factors', {}, 'mul', { lesson: 'factors' }),
  M('rem', 4, 'חילוק עם שארית (הספסל)', 'remainders', 'rem', {}, 'div', { lesson: 'rem' }),
  M('mix4', 4, 'כל לוח הכפל והחילוק', 'all times tables', 'mixmd', { ts: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] }, 'div', { lesson: 'divt' }),
  /* ---- חשבון 5–6: בבנייה 2 ו-3 ---- */
  soonM('pv', 'מספרים עד 10,000 ועיגול', 'add'), soonM('neg', 'מספרים שליליים: הפרש שערים', 'sub'),
  soonM('coladd', 'חיבור במאונך', 'add'), soonM('colsub', 'חיסור במאונך', 'sub'),
  soonM('colmul', 'כפל במאונך', 'mul'), soonM('frac', 'שברים', 'div'), soonM('dec', 'מספרים עשרוניים', 'div'),
  soonM('money', 'כסף', 'add'), soonM('time', 'זמן ודקות משחק', 'sub'), soonM('area', 'שטח והיקף המגרש', 'mul'),
  soonM('coord', 'קואורדינטות על המגרש', 'add'), soonM('stats', 'טבלת הליגה וגרפים', 'sub'),
  soonM('mtc', 'מבחן לוח הכפל: 25 שאלות', 'mul', 6), soonM('mtcd', 'מבחן החילוק', 'div', 6),

  /* ---- אנגלית 1: אותיות וצלילים ---- */
  E('upper', 1, 'אות גדולה ואות קטנה', 'capital letters', 'upper', {}, { lesson: 'upper' }),
  E('first1', 1, 'צליל פותח: s a t p i n m d', 'first sounds', 'first', { set: 'satpinmd' }, { lesson: 'first' }),
  E('first2', 1, 'צליל פותח: g o c k e u r h b f l', 'first sounds', 'first', { set: 'gockeurhbfl' }, { lesson: 'first' }),
  E('first3', 1, 'צליל פותח: j v w y z q', 'first sounds', 'first', { set: 'jvwyzq' }, { lesson: 'first' }),
  /* ---- אנגלית 2: מילים קצרות ---- */
  E('hear1', 2, 'שומעים ובוחרים: a, i', 'listen and choose', 'hearword', { list: 'cvcA' }, { lesson: 'hear' }),
  E('read1', 2, 'קוראים ובוחרים: a, i', 'read and choose', 'readpic', { list: 'cvcA' }, { lesson: 'read' }),
  E('build1', 2, 'בונים מילה: a, i', 'build the word', 'build', { list: 'cvcA' }, { lesson: 'build' }),
  E('hear2', 2, 'שומעים ובוחרים: e, o, u', 'listen and choose', 'hearword', { list: 'cvcB' }, { lesson: 'hear' }),
  E('read2', 2, 'קוראים ובוחרים: e, o, u', 'read and choose', 'readpic', { list: 'cvcB' }, { lesson: 'read' }),
  E('build2', 2, 'בונים מילה: e, o, u', 'build the word', 'build', { list: 'cvcB' }, { lesson: 'build' }),
  /* ---- אנגלית 3: צירופי צלילים ---- */
  E('dg1', 3, 'sh · ch · th · ck', 'sh, ch, th, ck', 'phon', { list: 'dg1', gs: ['sh', 'ch', 'th', 'ck'] }, { lesson: 'phon' }),
  E('dg2', 3, 'll · ss · ng · nk', 'll, ss, ng, nk', 'phon', { list: 'dg2', gs: ['ll', 'ss', 'ng', 'nk'] }, { lesson: 'phon' }),
  E('dg3', 3, 'ee · oa · oo · ai', 'ee, oa, oo, ai', 'phon', { list: 'dg3', gs: ['ee', 'oa', 'oo', 'ai'] }, { lesson: 'phon' }),
  E('dg4', 3, 'ar · or · igh · e קסומה', 'ar, or, igh, magic e', 'phon', { list: 'dg4', gs: ['ar', 'or', 'igh', 'ai'] }, { lesson: 'phon' }),
  /* ---- אנגלית 4: אוצר מילים ---- */
  E('num1', 4, 'מספרים במילים: 1–12', 'numbers to twelve', 'numword', { lo: 1, hi: 12 }, { lesson: 'numword' }),
  E('mathw', 4, 'מילות חשבון: add, times, divide', 'maths words', 'mathw', {}, { lesson: 'mathw' }),
  E('num2', 4, 'מספרים במילים: 13–100', 'numbers to one hundred', 'numword', { lo: 13, hi: 100 }, { lesson: 'numword' }),
  E('colour', 4, 'צבעי המדים', 'colours', 'colour', {}, { lesson: 'vocab' }),
  E('gear', 4, 'הציוד', 'football kit', 'vocab', { list: 'gear' }, { lesson: 'vocab' }),
  E('pitch', 4, 'המגרש', 'the pitch', 'pitch', {}, { lesson: 'pitch' }),
  E('body', 4, 'הגוף', 'the body', 'vocab', { list: 'body' }, { lesson: 'vocab' }),
  E('action', 4, 'פעלים', 'action words', 'vocab', { list: 'action' }, { lesson: 'vocab' }),
  /* ---- אנגלית 5–7: בבנייה 2 ---- */
  soonE('sent1', 5, 'סדר המילים במשפט'), soonE('sent2', 5, 'he / she + s'), soonE('sent3', 5, 'שידור חי: is running'),
  soonE('sent4', 5, 'דו״ח משחק: זמן עבר'), soonE('sent5', 5, 'faster, the fastest'),
  soonE('readr', 6, 'דו״חות משחק'), soonE('readq', 6, 'שאלות הבנה'),
  soonE('sp1', 7, 'מילות Y3/4 א׳'), soonE('sp2', 7, 'מילות Y3/4 ב׳'), soonE('sp3', 7, 'תחיליות וסיומות'), soonE('sp4', 7, 'won / one: הומופונים')
];

/* ---- כתיבה: ספרות לפי משפחות תנועה (קווים ישרים ← עיגולים ← מעורב) ---- */
var digitOrder = [1, 7, 4, 0, 6, 9, 8, 2, 3, 5];
digitOrder.forEach(function (d) {
  skills.push({ id: 'w.' + d, tr: 'write', sg: 1, he: 'הספרה ' + d, en: 'number ' + d, g: 'write', p: { d: d }, stat: 'wri' });
});
skills.push({ id: 'w.low', tr: 'write', sg: 2, he: 'אותיות קטנות', en: '', g: null, p: {}, stat: 'wri', soon: true });
skills.push({ id: 'w.cap', tr: 'write', sg: 2, he: 'אותיות גדולות', en: '', g: null, p: {}, stat: 'wri', soon: true });

// מה מניחים שיהב כבר יודע (לפי עמליה, 25.12.2026): חיבור וחיסור עד 100; מכיר אותיות, עוד לא קורא
var assumed = ['m.bonds10', 'm.add20', 'm.sub20', 'm.tens', 'm.add100', 'm.sub100', 'e.upper'];

/* ---- תוכן אנגלית: [מילה, תרגום, תמונה, צירוף-צלילים (אופציונלי)] ---- */
function W(rows) { return rows.map(function (r) { return { w: r[0], he: r[1], pic: r[2], g: r[3] || '' }; }); }
var words = {
  // צליל פותח: מילה אחת או יותר לכל אות
  alpha: W([
    ['apple', 'תפוח', '🍎'], ['ant', 'נמלה', '🐜'], ['ball', 'כדור', '⚽'], ['bus', 'אוטובוס', '🚌'], ['cat', 'חתול', '🐱'], ['cup', 'גביע', '🏆'],
    ['dog', 'כלב', '🐶'], ['duck', 'ברווז', '🦆'], ['egg', 'ביצה', '🥚'], ['elephant', 'פיל', '🐘'], ['fish', 'דג', '🐟'], ['flag', 'דגל', '🚩'],
    ['goal', 'שער', '🥅'], ['gloves', 'כפפות', '🧤'], ['hat', 'כובע', '🎩'], ['hand', 'יד', '✋'], ['insect', 'חרק', '🐛'], ['igloo', 'איגלו', '🧊'],
    ['jet', 'מטוס', '✈️'], ['juice', 'מיץ', '🧃'], ['kit', 'מדים', '👕'], ['king', 'מלך', '👑'], ['leg', 'רגל', '🦵'], ['lion', 'אריה', '🦁'],
    ['moon', 'ירח', '🌙'], ['medal', 'מדליה', '🏅'], ['nose', 'אף', '👃'], ['nut', 'אגוז', '🥜'], ['orange', 'תפוז', '🍊'], ['octopus', 'תמנון', '🐙'],
    ['pen', 'עט', '🖊️'], ['pig', 'חזיר', '🐷'], ['queen', 'מלכה', '👸'], ['run', 'לרוץ', '🏃'], ['rain', 'גשם', '🌧️'], ['sun', 'שמש', '☀️'],
    ['sock', 'גרב', '🧦'], ['ten', 'עשר', '🔟'], ['tree', 'עץ', '🌳'], ['umbrella', 'מטרייה', '☂️'], ['up', 'למעלה', '⬆️'], ['van', 'טנדר', '🚐'],
    ['violin', 'כינור', '🎻'], ['water', 'מים', '💧'], ['web', 'קורי עכביש', '🕸️'], ['yellow', 'צהוב', '🟨'], ['yo-yo', 'יו-יו', '🪀'], ['zebra', 'זברה', '🦓'], ['zip', 'רוכסן', '🤐']
  ]),
  // מילים של 3 אותיות — a, i
  cvcA: W([
    ['kit', 'מדים', '👕'], ['win', 'לנצח', '🥇'], ['fan', 'אוהד', '🙌'], ['hat', 'כובע', '🎩'], ['bag', 'תיק', '🎒'], ['map', 'מפה', '🗺️'],
    ['cat', 'חתול', '🐱'], ['van', 'טנדר', '🚐'], ['sit', 'לשבת', '🪑'], ['hit', 'מכה', '👊'], ['big', 'גדול', '🐘'], ['six', 'שש', '6️⃣'],
    ['lip', 'שפה', '👄'], ['zip', 'רוכסן', '🤐'], ['dad', 'אבא', '👨'], ['tap', 'ברז', '🚰'], ['pin', 'נעץ', '📌'], ['pig', 'חזיר', '🐷'],
    ['bat', 'עטלף', '🦇'], ['can', 'פחית', '🥫'], ['bin', 'פח', '🗑️']
  ]),
  // מילים של 3 אותיות — e, o, u
  cvcB: W([
    ['net', 'רשת', '🥅'], ['leg', 'רגל', '🦵'], ['red', 'אדום', '🟥'], ['ten', 'עשר', '🔟'], ['pen', 'עט', '🖊️'], ['wet', 'רטוב', '💧'],
    ['bed', 'מיטה', '🛏️'], ['jet', 'מטוס', '✈️'], ['web', 'קורי עכביש', '🕸️'], ['yes', 'כן', '✅'], ['hen', 'תרנגולת', '🐔'], ['hot', 'חם', '🔥'],
    ['dog', 'כלב', '🐶'], ['box', 'קופסה', '📦'], ['fox', 'שועל', '🦊'], ['cup', 'גביע', '🏆'], ['run', 'לרוץ', '🏃'], ['bus', 'אוטובוס', '🚌'],
    ['sun', 'שמש', '☀️'], ['hug', 'חיבוק', '🤗'], ['mum', 'אמא', '👩'], ['nut', 'אגוז', '🥜'], ['mug', 'ספל', '☕'], ['bug', 'חרק', '🐛']
  ]),
  dg1: W([
    ['shot', 'בעיטה לשער', '🎯', 'sh'], ['ship', 'ספינה', '🚢', 'sh'], ['shop', 'חנות', '🛒', 'sh'], ['fish', 'דג', '🐟', 'sh'], ['cash', 'כסף', '💵', 'sh'], ['shell', 'צדף', '🐚', 'sh'],
    ['chip', 'צ׳יפס', '🍟', 'ch'], ['chick', 'אפרוח', '🐥', 'ch'], ['lunch', 'ארוחת צהריים', '🥪', 'ch'], ['cheese', 'גבינה', '🧀', 'ch'],
    ['bath', 'אמבטיה', '🛁', 'th'], ['three', 'שלוש', '3️⃣', 'th'], ['teeth', 'שיניים', '🦷', 'th'], ['maths', 'חשבון', '🧮', 'th'],
    ['kick', 'בעיטה', '🦶', 'ck'], ['sock', 'גרב', '🧦', 'ck'], ['duck', 'ברווז', '🦆', 'ck'], ['rock', 'סלע', '🪨', 'ck'], ['lock', 'מנעול', '🔒', 'ck'], ['back', 'אחורה', '🔙', 'ck']
  ]),
  dg2: W([
    ['ball', 'כדור', '⚽', 'll'], ['tall', 'גבוה', '🦒', 'll'], ['bell', 'פעמון', '🔔', 'll'], ['hill', 'גבעה', '⛰️', 'll'], ['doll', 'בובה', '🪆', 'll'],
    ['pass', 'מסירה', '🤝', 'ss'], ['kiss', 'נשיקה', '💋', 'ss'], ['miss', 'להחטיא', '❌', 'ss'], ['grass', 'דשא', '🌱', 'ss'],
    ['ring', 'טבעת', '💍', 'ng'], ['king', 'מלך', '👑', 'ng'], ['sing', 'לשיר', '🎤', 'ng'], ['song', 'שיר', '🎵', 'ng'], ['bang', 'בום', '💥', 'ng'],
    ['link', 'קישור', '🔗', 'nk'], ['bank', 'בנק', '🏦', 'nk'], ['wink', 'קריצה', '😉', 'nk'], ['drink', 'לשתות', '🥤', 'nk']
  ]),
  dg3: W([
    ['feet', 'כפות רגליים', '👣', 'ee'], ['green', 'ירוק', '🟩', 'ee'], ['tree', 'עץ', '🌳', 'ee'], ['bee', 'דבורה', '🐝', 'ee'], ['sheep', 'כבשה', '🐑', 'ee'], ['week', 'שבוע', '📅', 'ee'],
    ['goal', 'שער', '🥅', 'oa'], ['coach', 'מאמן', '🧑‍🏫', 'oa'], ['boat', 'סירה', '⛵', 'oa'], ['road', 'כביש', '🛣️', 'oa'], ['soap', 'סבון', '🧼', 'oa'], ['coat', 'מעיל', '🧥', 'oa'],
    ['boot', 'נעל', '🥾', 'oo'], ['moon', 'ירח', '🌙', 'oo'], ['food', 'אוכל', '🍔', 'oo'], ['pool', 'בריכה', '🏊', 'oo'], ['zoo', 'גן חיות', '🦁', 'oo'],
    ['rain', 'גשם', '🌧️', 'ai'], ['train', 'רכבת', '🚆', 'ai'], ['snail', 'חילזון', '🐌', 'ai'], ['paint', 'צבע', '🎨', 'ai'], ['chain', 'שרשרת', '⛓️', 'ai']
  ]),
  dg4: W([
    ['card', 'כרטיס', '🟨', 'ar'], ['star', 'כוכב', '⭐', 'ar'], ['car', 'מכונית', '🚗', 'ar'], ['arm', 'זרוע', '💪', 'ar'], ['park', 'פארק', '🏞️', 'ar'], ['shark', 'כריש', '🦈', 'ar'],
    ['corn', 'תירס', '🌽', 'or'], ['fork', 'מזלג', '🍴', 'or'], ['horse', 'סוס', '🐴', 'or'], ['storm', 'סערה', '⛈️', 'or'], ['sport', 'ספורט', '🏅', 'or'],
    ['light', 'אור', '💡', 'igh'], ['night', 'לילה', '🌃', 'igh'], ['right', 'ימינה', '➡️', 'igh'], ['fight', 'קרב', '🥊', 'igh'],
    ['game', 'משחק', '🎮'], ['save', 'הצלה', '🧤'], ['cake', 'עוגה', '🍰'], ['time', 'זמן', '⏱️'], ['five', 'חמש', '5️⃣'], ['nine', 'תשע', '9️⃣'],
    ['bike', 'אופניים', '🚲'], ['kite', 'עפיפון', '🪁'], ['home', 'בית', '🏠'], ['nose', 'אף', '👃'], ['bone', 'עצם', '🦴']
  ]),
  gear: W([
    ['ball', 'כדור', '⚽'], ['goal', 'שער', '🥅'], ['boots', 'נעלי כדורגל', '👟'], ['shirt', 'חולצה', '👕'], ['shorts', 'מכנסיים קצרים', '🩳'], ['socks', 'גרביים', '🧦'],
    ['gloves', 'כפפות', '🧤'], ['trophy', 'גביע', '🏆'], ['medal', 'מדליה', '🏅'], ['flag', 'דגל', '🚩'], ['stadium', 'אצטדיון', '🏟️'], ['yellow card', 'כרטיס צהוב', '🟨'],
    ['red card', 'כרטיס אדום', '🟥'], ['clock', 'שעון', '⏱️'], ['ticket', 'כרטיס כניסה', '🎟️'], ['water', 'מים', '💧'], ['grass', 'דשא', '🌱'], ['bus', 'אוטובוס', '🚌']
  ]),
  body: W([
    ['head', 'ראש', '🗣️'], ['hand', 'יד', '✋'], ['foot', 'כף רגל', '🦶'], ['leg', 'רגל', '🦵'], ['arm', 'זרוע', '💪'], ['eye', 'עין', '👁️'],
    ['ear', 'אוזן', '👂'], ['nose', 'אף', '👃'], ['mouth', 'פה', '👄'], ['tooth', 'שן', '🦷'], ['finger', 'אצבע', '☝️'], ['heart', 'לב', '❤️']
  ]),
  action: W([
    ['run', 'לרוץ', '🏃'], ['walk', 'ללכת', '🚶'], ['jump', 'לקפוץ', '🤸'], ['kick', 'לבעוט', '🦶'], ['throw', 'לזרוק', '🤾'], ['win', 'לנצח', '🥇'],
    ['lose', 'להפסיד', '😞'], ['clap', 'למחוא כפיים', '👏'], ['shout', 'לצעוק', '📣'], ['drink', 'לשתות', '🥤'], ['eat', 'לאכול', '🍽️'], ['sleep', 'לישון', '😴'],
    ['swim', 'לשחות', '🏊'], ['read', 'לקרוא', '📖'], ['write', 'לכתוב', '✍️'], ['sing', 'לשיר', '🎤']
  ])
};

var colours = [
  ['red', 'אדום', '#e5383b'], ['blue', 'כחול', '#2f6fed'], ['green', 'ירוק', '#2fbf4f'], ['yellow', 'צהוב', '#ffd23f'], ['white', 'לבן', '#ffffff'],
  ['black', 'שחור', '#15171a'], ['orange', 'כתום', '#ff8c1a'], ['pink', 'ורוד', '#ff7ab8'], ['purple', 'סגול', '#8b4fe0'], ['grey', 'אפור', '#8d99a6']
].map(function (r) { return { w: r[0], he: r[1], col: r[2] }; });

// מילות חשבון לבית ספר בריטי: מילה ← סימן
var mathWords = [
  ['add', '+', 'לחבר'], ['plus', '+', 'ועוד'], ['take away', '−', 'פחות'], ['subtract', '−', 'לחסר'], ['minus', '−', 'מינוס'],
  ['times', '×', 'כפול'], ['multiply', '×', 'לכפול'], ['groups of', '×', 'קבוצות של'], ['divide', '÷', 'לחלק'], ['divided by', '÷', 'חלקי'],
  ['share', '÷', 'לחלק שווה'], ['equals', '=', 'שווה']
].map(function (r) { return { w: r[0], sym: r[1], he: r[2] }; });

// אזורי המגרש (לנגיעה) ושחקנים לפי תפקיד
var pitch = [
  { id: 'goal', w: 'goal', he: 'שער' }, { id: 'corner', w: 'corner', he: 'קרן' }, { id: 'circle', w: 'centre circle', he: 'עיגול האמצע' },
  { id: 'box', w: 'penalty area', he: 'רחבת העונשין' }, { id: 'spot', w: 'penalty spot', he: 'נקודת הפנדל' }, { id: 'half', w: 'halfway line', he: 'קו האמצע' },
  { id: 'gk', w: 'goalkeeper', he: 'שוער' }, { id: 'df', w: 'defender', he: 'מגן' }, { id: 'mf', w: 'midfielder', he: 'קשר' }, { id: 'st', w: 'striker', he: 'חלוץ' }
];

root.CURRICULUM = { captains: captains, tracks: tracks, stages: stages, skills: skills, assumed: assumed, digitOrder: digitOrder, words: words, colours: colours, mathWords: mathWords, pitch: pitch };
})(typeof window !== 'undefined' ? window : globalThis);
