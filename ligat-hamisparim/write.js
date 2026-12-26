/* ליגת המספרים — כתיבת ספרות בעט (Apple Pencil) או באצבע.
   חלק טהור (נבדק ב-node): מסלולי הספרות בקופסה 100×140 וציון לכתיבה (כיסוי, סדר וכיוון, דיוק).
   חלק DOM: קנבס עם pointer events, לחץ עט, התעלמות מכף היד, והדגמה מונפשת. */
(function (root) {
'use strict';
var W = 100, H = 140;

function arc(cx, cy, rx, ry, a0, a1) {
  var out = [], n = Math.max(6, Math.round(Math.abs(a1 - a0) / 8));
  for (var i = 0; i <= n; i++) { var a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; out.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); }
  return out;
}
function bez(p0, p1, p2, p3) {
  var out = [];
  for (var i = 0; i <= 14; i++) { var t = i / 14, u = 1 - t; out.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]); }
  return out;
}
// כל ספרה: רשימת משיכות, כל משיכה רשימת נקודות לפי סדר הכתיבה (כמו שמלמדים בבית ספר בריטי)
var DIGITS = {
  0: [arc(50, 70, 30, 56, -90, -450)],
  1: [[[50, 12], [50, 128]]],
  2: [arc(50, 40, 26, 28, 180, 400).concat([[22, 128], [80, 128]])],
  3: [arc(46, 40, 24, 26, 200, 450).concat(arc(46, 97, 28, 31, 270, 520))],
  4: [[[60, 12], [18, 92], [86, 92]], [[62, 48], [62, 128]]],
  5: [[[30, 12], [28, 60]].concat(arc(46, 92, 30, 34, 232, 500)), [[30, 12], [78, 12]]],
  6: [bez([70, 16], [34, 28], [20, 66], [20, 96]).concat(arc(48, 96, 28, 30, 180, -180))],
  7: [[[18, 12], [84, 12], [42, 128]]],
  8: [arc(50, 40, 22, 26, -30, -270).concat(arc(50, 98, 27, 30, -90, 270), arc(50, 40, 22, 26, 90, -30))],
  9: [arc(48, 42, 26, 28, -20, -380).concat([[73, 128]])]
};
function resample(line, step) {
  var out = [line[0].slice()], carry = 0;
  for (var i = 1; i < line.length; i++) {
    var a = line[i - 1], b = line[i], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * dy);
    if (!len) continue;
    var d = step - carry;
    while (d <= len) { out.push([a[0] + dx * d / len, a[1] + dy * d / len]); d += step; }
    carry = len - (d - step);
  }
  var last = line[line.length - 1], o = out[out.length - 1];
  if (Math.abs(last[0] - o[0]) + Math.abs(last[1] - o[1]) > 0.5) out.push(last.slice());
  return out;
}
var TCACHE = {};
function target(d) { return TCACHE[d] || (TCACHE[d] = DIGITS[d].map(function (s) { return resample(s, 3); })); }
function dist2(a, b) { var x = a[0] - b[0], y = a[1] - b[1]; return x * x + y * y; }
function bbox(strokes) {
  var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  strokes.forEach(function (s) { s.forEach(function (p) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }); });
  return [x0, y0, x1, y1];
}
// כתיבה מהזיכרון: מתאימים את גודל ומיקום הכתב לתבנית לפני הבדיקה
function fit(strokes, T) {
  var u = bbox(strokes), t = bbox(T), uw = u[2] - u[0], uh = u[3] - u[1], tw = t[2] - t[0], th = t[3] - t[1];
  var sy = uh > 8 ? Math.min(3, Math.max(0.4, th / uh)) : 1;
  var sx = uw > 12 && tw > 12 ? Math.min(3, Math.max(0.4, tw / uw)) : sy;
  var ucx = (u[0] + u[2]) / 2, ucy = (u[1] + u[3]) / 2, tcx = (t[0] + t[2]) / 2, tcy = (t[1] + t[3]) / 2;
  return strokes.map(function (s) { return s.map(function (p) { return [(p[0] - ucx) * sx + tcx, (p[1] - ucy) * sy + tcy]; }); });
}
function lineLen(s) { var n = 0; for (var i = 1; i < s.length; i++) n += Math.sqrt(dist2(s[i], s[i - 1])); return n; }
// מדידה מול תבנית אחת. cov = כמה מהמסלול כוסה (בכל סדר), ord = כמה כוסה כשהולכים לאורכו מההתחלה לסוף, acc = כמה מהדיו על המסלול.
function measure(T, U, tol) {
  var t2 = tol * tol, a2 = t2 * 1.3, K = 8, nT = 0, hit = 0, on = 0, ink = 0, ordHit = 0;
  T.forEach(function (ts) { ts.forEach(function (tp) { nT++; for (var i = 0; i < U.length; i++) for (var j = 0; j < U[i].length; j++) if (dist2(tp, U[i][j]) <= t2) { hit++; return; } }); });
  U.forEach(function (us) { us.forEach(function (up) { ink++; for (var i = 0; i < T.length; i++) for (var j = 0; j < T[i].length; j++) if (dist2(up, T[i][j]) <= a2) { on++; return; } }); });
  // הליכה לאורך כל משיכת-יעד: נקודת דיו נספרת אם היא ליד "המקום הבא" במסלול (חלון קדימה).
  // מי שסטה וחזר רחוק יותר ממשיך משם, והקטע שדילג עליו פשוט לא נספר. כך כיוון הפוך או כתב ראי לא צוברים כיסוי.
  T.forEach(function (ts) {
    var pos = 0, done = {}, r2 = t2 * 0.5;
    U.forEach(function (us) {
      us.forEach(function (up) {
        var lo = Math.max(0, pos - 2), hi = Math.min(ts.length - 1, pos + K), best = -1, bd = t2, j, dd;
        for (j = lo; j <= hi; j++) { dd = dist2(up, ts[j]); if (dd <= bd) { bd = dd; best = j; } }
        if (best >= 0) { for (var m = Math.min(pos, best); m <= best; m++) done[m] = 1; if (best > pos) pos = best; return; }
        bd = r2;
        for (j = hi + 1; j < ts.length; j++) { dd = dist2(up, ts[j]); if (dd <= bd) { bd = dd; best = j; } }
        if (best >= 0) { done[best] = 1; pos = best; }
      });
    });
    ordHit += Object.keys(done).length;
  });
  return { cov: hit / nT, ord: ordHit / nT, acc: ink ? on / ink : 0, ink: ink, nT: nT };
}
/* ציון לכתיבת ספרה. mode: 1 = קו עבה, 2 = מנוקד, 3 = מהזיכרון (מתאימים גודל ומיקום לתבנית).
   שני תנאים: (א) הכתב מכסה את המסלול בסדר הנכון ונשאר קרוב אליו; (ב) הספרה המבוקשת היא ההתאמה הטובה ביותר מבין 0–9.
   התנאי השני הוא שמונע מ-6 לעבור בתור 0, והוא מאפשר ספים סלחניים לכתב של ילד. */
function score(d, strokes, mode) {
  var U0 = strokes.filter(function (s) { return s.length > 1; }).map(function (s) { return resample(s, 2); }), total = 0;
  U0.forEach(function (s) { total += lineLen(s); });
  if (total < 16) return { ok: false, why: 'empty', cov: 0, ord: 0, acc: 0, stars: 0 };
  U0 = U0.filter(function (s) { return lineLen(s) >= 10 || total < 30; }); // נגיעה קצרה בטעות (כף יד, נקודה) לא נחשבת
  var tol = [0, 14, 12, 15][mode], need = mode === 3 ? [0.66, 0.66] : [0.74, 0.7];
  var ub = bbox(U0), wide = (ub[2] - ub[0]) > 0.36 * (ub[3] - ub[1]);
  function total2(S) { var n = 0; S.forEach(function (x) { n += lineLen(x); }); return n; }
  function forDigit(k, U) {
    var T = target(k), F = mode === 3 ? fit(U, T) : U, m = measure(T, F, tol);
    // תבנית דקה (הספרה 1) מתאימה כמעט לכל כתב צר וגבוה. לכן 1 הוא רק קו אחד צר: לא רחב ולא ארוך בהרבה מהתבנית.
    if (mode === 3) { var tb = bbox(T); if (tb[2] - tb[0] <= 12 && (wide || total2(F) > 1.4 * total2(T))) m.ord = m.acc = 0; }
    return m;
  }
  function sim(m) { return m.ord * m.acc; }
  var m = forDigit(d, U0), why = null, like = -1;
  if (m.ink * 2 > m.nT * 3 * 2.2) why = 'messy'; // הרבה יותר דיו מאורך הספרה = קשקוש
  else if (m.ord < need[0]) {
    // כיוון הפוך: כל משיכה מהסוף להתחלה (ואולי גם המשיכות בסדר הפוך)
    var back = U0.map(function (s) { return s.slice().reverse(); }), rev = forDigit(d, back), rev2 = forDigit(d, back.slice().reverse());
    if (rev2.ord > rev.ord) rev = rev2;
    why = rev.ord >= need[0] && rev.ord > m.ord + 0.15 ? 'dir' : m.cov < need[0] ? 'cover' : m.acc < need[1] ? 'messy' : 'cover';
  } else if (m.acc < need[1]) why = 'messy';
  if (!why || why === 'cover' || why === 'messy') {
    var best = sim(m) + (why ? 0.15 : 0.04);
    for (var k = 0; k <= 9; k++) if (k !== d) { var o = forDigit(k, U0), so = sim(o); if (so > best && o.ord >= need[0] && o.acc >= need[1]) { best = so; like = k; } }
    if (like >= 0) why = 'other';
  }
  var q = Math.min(m.ord, m.acc);
  return { ok: !why, why: why, like: like, cov: m.cov, ord: m.ord, acc: m.acc, stars: why ? 0 : q > 0.93 ? 3 : q > 0.84 ? 2 : 1 };
}
function pathD(line) { return line.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' '); }
function guide(d, mode) {
  var s = '<svg class="wguide" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"><line x1="6" y1="128" x2="94" y2="128" stroke="rgba(255,255,255,.18)" stroke-width="1"/><line x1="6" y1="12" x2="94" y2="12" stroke="rgba(255,255,255,.1)" stroke-width="1" stroke-dasharray="3 4"/>';
  if (mode < 3) {
    DIGITS[d].forEach(function (st) {
      s += mode === 1 ? '<path d="' + pathD(st) + '" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>'
        : '<path d="' + pathD(st) + '" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="3" stroke-linecap="round" stroke-dasharray="0.5 7"/>';
    });
    target(d).forEach(function (ts, si) {
      [0.18, 0.55].forEach(function (f) {
        var i = Math.max(1, Math.floor(ts.length * f)), a = ts[i - 1], b = ts[Math.min(ts.length - 1, i + 1)], ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
        if (ts.length > 8) s += '<path d="M-4 -3.5 L4 0 L-4 3.5 Z" fill="#ffd23f" transform="translate(' + ts[i][0].toFixed(1) + ' ' + ts[i][1].toFixed(1) + ') rotate(' + ang.toFixed(0) + ')"/>';
      });
      s += '<circle cx="' + ts[0][0] + '" cy="' + ts[0][1] + '" r="6" fill="#5ee36d" stroke="#063" stroke-width="1.5"/><text x="' + ts[0][0] + '" y="' + (ts[0][1] + 3) + '" text-anchor="middle" font-size="8" font-weight="bold" fill="#063">' + (si + 1) + '</text>';
    });
  }
  return s + '</svg>';
}
// שומרים את הכתב של יהב בקטן (להדפסה על החולצה)
function compact(strokes) {
  return strokes.filter(function (s) { return s.length > 1; }).map(function (s) {
    var r = resample(s, 5), o = [];
    r.forEach(function (p) { o.push(Math.round(p[0]), Math.round(p[1])); });
    return o;
  });
}
// מיישר את הכתב לקופסה (גובה מלא, ממורכז) כדי שייראה טוב על החולצה
function normalize(strokes) {
  var u = bbox(strokes), uh = Math.max(u[3] - u[1], 1), uw = Math.max(u[2] - u[0], 1), k = Math.min(116 / uh, 76 / uw);
  var cx = (u[0] + u[2]) / 2, cy = (u[1] + u[3]) / 2;
  return strokes.map(function (s) { return s.map(function (p) { return [(p[0] - cx) * k + 50, (p[1] - cy) * k + 70]; }); });
}
function inkSvg(ink, x, y, h, color) {
  var k = h / H, s = '';
  (ink || []).forEach(function (st) {
    var pts = []; for (var i = 0; i < st.length; i += 2) pts.push((x + st[i] * k).toFixed(1) + ',' + (y + st[i + 1] * k).toFixed(1));
    s += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + color + '" stroke-width="' + (9 * k).toFixed(1) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  });
  return s;
}

/* ---------- קנבס ---------- */
function attach(cv, opts) {
  var ctx = cv.getContext('2d'), strokes = [], cur = null, pen = false, busy = false, raf = 0;
  var dpr = root.devicePixelRatio || 1, cw = cv.clientWidth || 300, ch = cv.clientHeight || 420;
  cv.width = cw * dpr; cv.height = ch * dpr;
  var kx = cv.width / W, ky = cv.height / H;
  function pt(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H, e.pointerType === 'pen' && e.pressure ? e.pressure : 0.5]; }
  function seg(a, b, color) {
    ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = (4.5 + 5 * (b[2] == null ? 0.5 : b[2])) * kx;
    ctx.beginPath(); ctx.moveTo(a[0] * kx, a[1] * ky); ctx.lineTo(b[0] * kx, b[1] * ky); ctx.stroke();
  }
  function redraw() { ctx.clearRect(0, 0, cv.width, cv.height); strokes.forEach(function (s) { for (var i = 1; i < s.length; i++) seg(s[i - 1], s[i], '#ffd23f'); }); }
  // עוקבים אחרי אצבע/עט אחד בלבד (pid). עט גובר על מגע: כף יד שנחה על המסך לפני העט נמחקת ולא נספרת.
  var pid = null;
  function down(e) {
    if (busy) return;
    if (e.pointerType === 'pen') {
      if (!pen) { pen = true; strokes = strokes.filter(function (s) { return !s.touch; }); redraw(); }
    } else if (pen && e.pointerType === 'touch') return; // כף היד על המסך
    else if (pid !== null) return; // אצבע שנייה בזמן כתיבה
    e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) { }
    pid = e.pointerId; cur = [pt(e)]; cur.touch = e.pointerType === 'touch'; strokes.push(cur);
    if (opts && opts.onInk) opts.onInk();
  }
  function move(e) {
    if (!cur || e.pointerId !== pid) return; e.preventDefault();
    var list = e.getCoalescedEvents ? e.getCoalescedEvents() : null; if (!list || !list.length) list = [e];
    list.forEach(function (x) { var p = pt(x), l = cur[cur.length - 1]; if (dist2(p, l) > 0.3) { seg(l, p, '#ffd23f'); cur.push(p); } });
  }
  function up(e) { if (e && e.pointerId !== pid) return; cur = null; pid = null; }
  cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move);
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });
  return {
    strokes: function () { return strokes.map(function (s) { return s.map(function (p) { return [p[0], p[1]]; }); }); },
    set: function (s) { strokes = s.map(function (st) { return st.map(function (p) { return [p[0], p[1], 0.5]; }); }); redraw(); },
    clear: function () { strokes = []; cur = null; pid = null; pen = false; redraw(); },
    // הדגמה: כדור מתגלגל לאורך המסלול ומשאיר קו ירוק
    demo: function (done) {
      if (busy) return; busy = true;
      var T = target(opts.digit), si = 0, i = 1;
      ctx.clearRect(0, 0, cv.width, cv.height);
      function step() {
        for (var n = 0; n < 2; n++) {
          if (si >= T.length) { busy = false; raf = setTimeout(function () { redraw(); if (done) done(); }, 700); return; }
          var ts = T[si];
          if (i >= ts.length) { si++; i = 1; continue; }
          seg(ts[i - 1].concat([0.6]), ts[i].concat([0.6]), '#5ee36d'); i++;
        }
        raf = root.requestAnimationFrame ? root.requestAnimationFrame(step) : setTimeout(step, 16);
      }
      step();
    },
    busy: function () { return busy; }
  };
}

root.Write = { W: W, H: H, DIGITS: DIGITS, target: target, score: score, guide: guide, compact: compact, normalize: normalize, inkSvg: inkSvg, attach: attach, resample: resample };
})(typeof window !== 'undefined' ? window : globalThis);
