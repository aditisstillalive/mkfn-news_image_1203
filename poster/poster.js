// poster.js — lays out one day's news as a single 1024x1024 front page on a canvas.
// Reads window.DAY (data.js) and draws: masthead, UTC timeline, day-in-numbers strip, region tabs with counts,
// three illustrated hero stories, twelve illustrated story cards, a pinned world map, the "also" list,
// and the DATE CHECK box. Every block is measured from the data; nothing is a bitmap.
'use strict';

const W = 1024;
const H = 1024;
const M = 8; // outer margin
const SERIF = '"C059", "DejaVu Serif", serif';
const NARROW = '"Liberation Sans Narrow", "DejaVu Sans Condensed", sans-serif';
const SANS = '"Liberation Sans", "DejaVu Sans", sans-serif';

const REGIONS = {
  EUROPE: { name: 'Europe', color: '#2b5fa8' },
  MIDEAST: { name: 'Middle East', color: '#b5651d' },
  AFRICA: { name: 'Africa', color: '#2f8a57' },
  ASIA: { name: 'Asia-Pacific', color: '#b23a48' },
  AMERICAS: { name: 'Americas', color: '#6a4c9c' },
  GLOBAL: { name: 'Global / science', color: '#1f7f8f' },
};
const CONF = {
  CONFIRMED: { color: '#2e7d4f', note: '2+ outlets' },
  OFFICIAL: { color: '#1f3c78', note: 'official statement' },
  REPORTED: { color: '#b7791f', note: '1 outlet' },
};

const cv = document.getElementById('page');
const ctx = cv.getContext('2d');

// ---------- text helpers ----------
function font(weight, size, family) {
  ctx.font = `${weight} ${size}px ${family}`;
}
function text(s, x, y, color, align = 'left', base = 'alphabetic') {
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = base;
  ctx.fillText(s, x, y);
}
function wrap(s, maxW) {
  const words = s.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width <= maxW || !cur) cur = t;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}
/** Wraps `s` into at most `maxLines` lines, shrinking the font from `size` down to `min` until it fits. */
function fitBlock(s, maxW, maxLines, weight, size, min, family) {
  for (let sz = size; sz >= min; sz -= 0.5) {
    font(weight, sz, family);
    const lines = wrap(s, maxW);
    if (lines.length <= maxLines) return { lines, size: sz };
  }
  font(weight, min, family);
  return { lines: wrap(s, maxW).slice(0, maxLines), size: min };
}
function drawBlock(blk, x, y, lead, color, weight, family) {
  font(weight, blk.size, family);
  blk.lines.forEach((l, i) => text(l, x, y + i * blk.size * lead, color));
  return y + blk.lines.length * blk.size * lead;
}
/** Draws mixed runs [[text,color,weight],...] on one line, returns end x. */
function runs(parts, x, y, size, family) {
  for (const [s, color, weight] of parts) {
    font(weight || '400', size, family);
    text(s, x, y, color);
    x += ctx.measureText(s).width;
  }
  return x;
}
function pill(label, x, y, color, size = 9, align = 'right') {
  font('700', size, SANS);
  const w = ctx.measureText(label).width + 10;
  const x0 = align === 'right' ? x - w : x;
  ctx.fillStyle = color;
  roundRect(x0, y - size - 2, w, size + 6, 7);
  ctx.fill();
  text(label, x0 + 5, y + 1, '#fff');
  return w;
}
function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function numDisc(n, x, y, r = 10, color = '#c8312b') {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  font('700', r * 1.1, SANS);
  text(String(n), x, y + 0.5, '#fff', 'center', 'middle');
}

// ---------- blocks ----------
function masthead(d, y, h) {
  ctx.fillStyle = '#121c33';
  ctx.fillRect(0, y, W, h);
  ctx.fillStyle = '#c8312b';
  ctx.fillRect(0, y + h - 3, W, 3);
  font('700', 11, SANS);
  text(d.kicker, M + 6, y + 17, '#f2c14e');
  font('700', 50, SERIF);
  text(d.date, M + 4, y + 63, '#ffffff');
  const dateW = ctx.measureText(d.date).width;
  // meta line, top right
  font('700', 10.5, SANS);
  text(d.meta, W - M - 6, y + 17, '#ffffff', 'right');
  // UTC proof box, right of the date
  const bw = W - M - 6 - (M + dateW + 18);
  const bx = W - M - 6 - Math.min(bw, 230);
  ctx.strokeStyle = '#f2c14e';
  ctx.lineWidth = 1.5;
  roundRect(bx, y + 26, W - M - 6 - bx, 42, 4);
  ctx.stroke();
  font('700', 10, SANS);
  text('DAY COVERED (UTC)', bx + 8, y + 40, '#f2c14e');
  font('700', 12, SANS);
  text(d.window, bx + 8, y + 59, '#ffffff');
  font('700', 13.5, SANS);
  let x = M + 6;
  d.sub.forEach((s, i) => {
    if (i) {
      text('·', x + 4, y + h - 12, '#f2c14e');
      x += 14;
    }
    text(s, x, y + h - 12, '#e9edf5');
    x += ctx.measureText(s).width + 2;
  });
}

function timeline(d, y, h) {
  ctx.fillStyle = '#ebe4d3';
  ctx.fillRect(0, y, W, h);
  const x0 = 92;
  const x1 = W - 18;
  font('700', 10, SANS);
  text('THURSDAY', M + 6, y + 15, '#121c33');
  text('IN UTC', M + 6, y + 27, '#c8312b');
  const ay = y + Math.round(h * 0.46);
  ctx.fillStyle = '#121c33';
  ctx.fillRect(x0, ay - 1, x1 - x0, 2);
  for (let hr = 0; hr <= 24; hr += 3) {
    const x = x0 + ((x1 - x0) * hr) / 24;
    ctx.fillRect(x - 0.5, ay - 3, 1, 6);
    font('700', 7.5, SANS);
    text(String(hr).padStart(2, '0'), x, ay + 9.5, '#7a7464', 'center');
  }
  // events alternate above and below the axis; each label is a leader from its dot
  d.timeline.forEach((ev, i) => {
    const [hh, mm] = ev.t.split(':').map(Number);
    const x = x0 + ((x1 - x0) * (hh + mm / 60)) / 24;
    const above = i % 2 === 0;
    ctx.fillStyle = '#c8312b';
    ctx.fillRect(x - 0.5, above ? ay - 9 : ay, 1, 9);
    ctx.beginPath();
    ctx.arc(x, ay, 3.5, 0, Math.PI * 2);
    ctx.fill();
    const stamp = `${ev.show ?? ev.t} `;
    font('700', 10, NARROW);
    const lw = ctx.measureText(stamp).width;
    font('400', 10, NARROW);
    const tw = lw + ctx.measureText(ev.text).width;
    const lx = Math.min(Math.max(x - 4, x0 - 30), x1 - tw);
    runs([[stamp, '#c8312b', '700'], [ev.text, '#121c33', '400']], lx, above ? ay - 11 : ay + 22.5, 10, NARROW);
  });
}

function numbers(d, y, h) {
  ctx.fillStyle = '#17233d';
  ctx.fillRect(0, y, W, h);
  font('700', 10, SANS);
  text('THE DAY IN', M + 6, y + 17, '#f2c14e');
  text('NUMBERS', M + 6, y + 30, '#f2c14e');
  const x0 = 92;
  const cw = (W - x0 - M) / d.numbers.length;
  d.numbers.forEach((n, i) => {
    const x = x0 + i * cw;
    ctx.fillStyle = '#ffffff33';
    ctx.fillRect(x, y + 6, 1, h - 12);
    font('700', 21, SERIF);
    text(n.big, x + 8, y + 23, '#ffffff');
    // the caption must fit its cell: shrink it rather than let it run into the next one
    let size = 9.5;
    font('400', size, NARROW);
    while (ctx.measureText(n.small).width > cw - 12 && size > 7.5) font('400', (size -= 0.25), NARROW);
    text(n.small, x + 8, y + h - 6, '#cfd6e4');
  });
}

function regionTabs(d, y, h) {
  const all = [...d.heroes, ...d.cards, ...d.also];
  const counts = {};
  all.forEach((s) => (counts[s.region] = (counts[s.region] || 0) + 1));
  const keys = Object.keys(REGIONS);
  font('700', 10, SANS);
  text(`${all.length} STORIES BY REGION`, M + 4, y + h - 5, '#121c33');
  const x0 = 150;
  const tw = (W - x0 - M) / keys.length;
  keys.forEach((k, i) => {
    const x = x0 + i * tw;
    ctx.fillStyle = REGIONS[k].color;
    roundRect(x + 1, y + 1, tw - 2, h - 2, 3);
    ctx.fill();
    font('700', 10.5, SANS);
    text(`${REGIONS[k].name.toUpperCase()}  ${counts[k] || 0}`, x + tw / 2, y + h - 5, '#fff', 'center');
  });
}

function tagLine(s, x, y, size) {
  const r = REGIONS[s.region];
  return runs([[s.tags, r.color, '700']], x, y, size, SANS);
}

function sceneBadge(label, x, y, w, h) {
  font('700', 11, SANS);
  const bw = ctx.measureText(label).width + 12;
  ctx.fillStyle = '#c8312b';
  ctx.fillRect(x + w - bw, y + h - 19, bw, 19);
  text(label, x + w - bw + 6, y + h - 5, '#fff');
}

function drawScene(s, x, y, w, h) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const fn = window.SCENES[s.scene];
  if (fn) fn(window.sceneBox(ctx, x, y, w, h), s.p || {});
  ctx.restore();
  if (s.badge) sceneBadge(s.badge, x, y, w, h);
  numDisc(s.n, x + 14, y + 14, 10);
}

function card(s, x, y, w, h, hero) {
  ctx.fillStyle = '#fffdf8';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#d8cfbd';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.fillStyle = REGIONS[s.region].color;
  ctx.fillRect(x, y, w, 3);
  const sh = hero ? 102 : 70;
  drawScene(s, x + 1, y + 3, w - 2, sh);
  const pad = hero ? 9 : 6;
  const tw = w - pad * 2;
  let ty = y + 3 + sh + (hero ? 15 : 12);
  const tagEnd = tagLine(s, x + pad, ty, hero ? 10 : 8.5);
  if (hero) sourceLine(s, x + w - pad + 2, ty, tw - (tagEnd - x - pad) - 8, true);
  ty += hero ? 5 : 3;
  const head = fitBlock(s.head, tw, hero ? 2 : 3, '700', hero ? 19 : 13, hero ? 15 : 11, SERIF);
  ty = drawBlock(head, x + pad, ty + head.size, 1.08, '#111827', '700', SERIF) - head.size + 4;
  const fact = fitBlock(s.fact, tw, hero ? 2 : 3, '400', hero ? 12 : 9.8, hero ? 10.5 : 8.8, NARROW);
  ty = drawBlock(fact, x + pad, ty + fact.size + 2, 1.18, '#333a46', '400', NARROW);
  if (hero && s.why) {
    const why = fitBlock('WHY IT MATTERS ' + s.why, tw, 2, '400', 10.5, 9.5, NARROW);
    font('400', why.size, NARROW);
    why.lines.forEach((l, i) => {
      const yy = ty + 3 + why.size + i * why.size * 1.18;
      if (i === 0 && l.startsWith('WHY IT MATTERS')) {
        runs([['WHY IT MATTERS', '#c8312b', '700'], [l.slice(14), '#333a46', '400']], x + pad, yy, why.size, NARROW);
      } else text(l, x + pad, yy, '#333a46');
    });
  }
  // small cards: source line + confidence badge pinned to the bottom of the card
  if (!hero) sourceLine(s, x + w - pad + 2, y + h - 7, tw, false, x + pad);
}

/**
 * The named sources and the confidence badge. The badge is right-aligned at `right`; the outlets go either to the
 * badge's left (hero: right-aligned beside it) or from `left` (cards). Whole outlet names are dropped from the end
 * until the line fits `room`, never cutting a name in half.
 */
function sourceLine(s, right, by, room, hero, left) {
  const conf = CONF[s.conf];
  const pw = pill(s.conf, right, by, conf.color, hero ? 9 : 7.5);
  const outlets = s.src.toUpperCase().split(' · ');
  const fits = () => ctx.measureText(outlets.join(' · ')).width <= room - pw - 4;
  // shrink the type a little first; only then drop whole outlet names from the end
  let size = hero ? 9 : 7.8;
  const min = hero ? 8 : 6.8;
  font('700', size, NARROW);
  while (!fits() && size > min) font('700', (size -= 0.2), NARROW);
  while (outlets.length > 1 && !fits()) outlets.pop();
  // a CONFIRMED badge claims 2+ outlets, so the card must show at least two: fail the build otherwise
  if (s.conf === 'CONFIRMED' && outlets.length < 2) throw new Error(`#${s.n}: CONFIRMED card shows <2 outlets`);
  (window.SOURCE_AUDIT ||= []).push(`#${s.n} ${outlets.length}/${s.src.split(' · ').length}`);
  if (hero) text(outlets.join(' · '), right - pw - 5, by, '#6b6255', 'right');
  else text(outlets.join(' · '), left, by, '#6b6255');
}

// ---------- map ----------
function project(lat, lon, x, y, w, h) {
  return [x + ((lon + 180) / 360) * w, y + ((78 - lat) / (78 + 56)) * h];
}
function worldMap(d, x, y, w, h) {
  ctx.fillStyle = '#dfeaf1';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#c9bfa8';
  for (const poly of window.LAND) {
    ctx.beginPath();
    poly.forEach(([lat, lon], i) => {
      const [px, py] = project(lat, lon, x, y, w, h);
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
  }
  const pinned = [...d.heroes, ...d.cards];
  for (const s of pinned) {
    if (s.lat == null) continue; // a global story has no single place
    const [px, py] = project(s.lat, s.lon, x, y, w, h);
    if (s.dx || s.dy) {
      // a pin nudged off a crowded spot keeps a leader to its true place
      ctx.strokeStyle = '#121c33';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + (s.dx || 0), py + (s.dy || 0));
      ctx.stroke();
      ctx.fillStyle = '#121c33';
      ctx.beginPath();
      ctx.arc(px, py, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    numDisc(s.n, px + (s.dx || 0), py + (s.dy || 0), 6.5, REGIONS[s.region].color);
  }
}

function alsoList(d, x, y, w, h) {
  font('700', 11, SANS);
  text('ALSO ON THURSDAY 3 DECEMBER', x, y + 11, '#c8312b');
  font('400', 9, SANS);
  text(`${d.also.length} more, numbered ${d.also[0].n}–${d.also[d.also.length - 1].n}`, x + w, y + 11, '#6b6255', 'right');
  ctx.fillStyle = '#c8312b';
  ctx.fillRect(x, y + 15, w, 1.5);
  const cols = 3;
  const rows = Math.ceil(d.also.length / cols);
  const cw = w / cols;
  const lh = (h - 22) / rows;
  d.also.forEach((s, i) => {
    const cx = x + Math.floor(i / rows) * cw;
    const cy = y + 22 + (i % rows) * lh + lh * 0.72;
    const color = REGIONS[s.region].color;
    let xx = runs([[`${s.n} `, '#9a8f7c', '700'], [s.place.toUpperCase() + ' ', color, '700']], cx, cy, 9.6, NARROW);
    font('400', 9.6, NARROW);
    let t = s.text;
    const room = cx + cw - 8 - xx - 0;
    font('700', 7.6, SANS);
    const sw = ctx.measureText(s.src.toUpperCase()).width + 4;
    font('400', 9.6, NARROW);
    while (ctx.measureText(t).width > room - sw && t.length > 6) t = t.slice(0, -2).trimEnd() + '…';
    text(t, xx, cy, '#1d2430');
    xx += ctx.measureText(t).width + 4;
    font('700', 7.6, SANS);
    text(s.src.toUpperCase(), xx, cy, '#8a8170');
  });
}

function dateCheck(d, y, h) {
  ctx.fillStyle = '#fbe3df';
  ctx.fillRect(M, y, W - 2 * M, h);
  ctx.strokeStyle = '#c8312b';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(M + 0.75, y + 0.75, W - 2 * M - 1.5, h - 1.5);
  // label on the left, the left-out stories wrapped into two lines on the right
  font('700', 11, SANS);
  text('DATE CHECK', M + 8, y + 13, '#c8312b');
  font('700', 8.5, SANS);
  text('NOT 3 DEC · LEFT OUT', M + 8, y + 25, '#c8312b');
  const x = M + 118;
  const blk = fitBlock(d.datecheck, W - M - 10 - x, 2, '400', 11, 9, NARROW);
  drawBlock(blk, x, y + 12, 1.12, '#3b1f1c', '400', NARROW);
}

function footer(d, y) {
  font('400', 9, SANS);
  text(d.footer, M + 2, y, '#5b5446');
  let x = W - M - 2;
  const keys = Object.keys(CONF).reverse();
  for (const k of keys) {
    font('400', 9, SANS);
    const note = ` ${CONF[k].note}`;
    x -= ctx.measureText(note).width;
    text(note, x, y, '#5b5446');
    font('700', 9, SANS);
    x -= ctx.measureText(k).width;
    text(k, x, y, CONF[k].color);
    x -= 10;
  }
}

// ---------- page ----------
function render(d) {
  ctx.fillStyle = '#f3eee3';
  ctx.fillRect(0, 0, W, H);
  const L = d.layout;
  masthead(d, 0, L.mast);
  let y = L.mast;
  timeline(d, y, L.timeline);
  y += L.timeline;
  numbers(d, y, L.numbers);
  y += L.numbers + 4;
  regionTabs(d, y, L.tabs);
  y += L.tabs + 4;
  const hw = (W - 2 * M - 2 * 6) / 3;
  d.heroes.forEach((s, i) => card(s, M + i * (hw + 6), y, hw, L.hero, true));
  y += L.hero + 5;
  const per = Math.ceil(d.cards.length / 2);
  const cw = (W - 2 * M - (per - 1) * 5) / per;
  d.cards.forEach((s, i) => {
    const row = Math.floor(i / per);
    const col = i % per;
    card(s, M + col * (cw + 5), y + row * (L.card + 5), cw, L.card, false);
  });
  y += 2 * (L.card + 5);
  const mapW = 206;
  ctx.fillStyle = '#fffdf8';
  ctx.fillRect(M, y, W - 2 * M, L.bottom);
  ctx.strokeStyle = '#d8cfbd';
  ctx.strokeRect(M + 0.5, y + 0.5, W - 2 * M - 1, L.bottom - 1);
  font('700', 11, SANS);
  text('WHERE IT HAPPENED', M + 6, y + 13, '#c8312b');
  font('400', 9, SANS);
  text(`pins 1–${d.heroes.length + d.cards.length}`, M + mapW, y + 13, '#6b6255', 'right');
  worldMap(d, M + 6, y + 18, mapW - 6, L.bottom - 24);
  alsoList(d, M + mapW + 12, y + 2, W - 2 * M - mapW - 20, L.bottom - 4);
  y += L.bottom + 4;
  dateCheck(d, y, L.datecheck);
  y += L.datecheck;
  footer(d, H - 4);
}

render(window.DAY);
document.body.dataset.ready = '1';
