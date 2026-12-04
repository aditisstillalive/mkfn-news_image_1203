// scenes.js — flat, diagram-style illustrations drawn with plain Canvas 2D calls.
// Every story picture on the poster is composed here from a few primitives (sky, ground, buildings,
// domes, columns, boats, drones, charts, flags...). No images are loaded: everything is vector code.
'use strict';

const PAL = {
  ink: '#1b2333', paper: '#f6f1e7', red: '#c8312b', navy: '#17233d', sky: '#bcd6e8', skyDusk: '#f1b17a',
  night: '#1d2a4a', sand: '#e9d2a3', grass: '#8fb573', hill: '#6f9a63', stone: '#e8e0cf', stoneDark: '#c9bda4',
  water: '#4f86b0', waterDeep: '#2f5f88', smoke: '#5a5a62', fire: '#f07a2a', gold: '#e2a83b', white: '#ffffff',
};

/** Scene drawing context: (x,y,w,h) box; px(f)/py(f) map 0..1 fractions into it. */
function box(ctx, x, y, w, h) {
  return { ctx, x, y, w, h, px: (f) => x + w * f, py: (f) => y + h * f };
}

function rect(b, fx, fy, fw, fh, color) {
  b.ctx.fillStyle = color;
  b.ctx.fillRect(b.px(fx), b.py(fy), b.w * fw, b.h * fh);
}

function poly(b, pts, color) {
  const c = b.ctx;
  c.fillStyle = color;
  c.beginPath();
  pts.forEach(([fx, fy], i) => (i ? c.lineTo(b.px(fx), b.py(fy)) : c.moveTo(b.px(fx), b.py(fy))));
  c.closePath();
  c.fill();
}

function circle(b, fx, fy, r, color) {
  b.ctx.fillStyle = color;
  b.ctx.beginPath();
  b.ctx.arc(b.px(fx), b.py(fy), r, 0, Math.PI * 2);
  b.ctx.fill();
}

function line(b, pts, color, width, dash) {
  const c = b.ctx;
  c.save();
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = 'round';
  if (dash) c.setLineDash(dash);
  c.beginPath();
  pts.forEach(([fx, fy], i) => (i ? c.lineTo(b.px(fx), b.py(fy)) : c.moveTo(b.px(fx), b.py(fy))));
  c.stroke();
  c.restore();
}

function sky(b, top, bottom) {
  const g = b.ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  b.ctx.fillStyle = g;
  b.ctx.fillRect(b.x, b.y, b.w, b.h);
}

function hills(b, base, color, seed = 1) {
  const pts = [[0, 1], [0, base]];
  for (let i = 0; i <= 8; i++) pts.push([i / 8, base - 0.12 * Math.abs(Math.sin(i * 1.7 + seed))]);
  pts.push([1, 1]);
  poly(b, pts, color);
}

/** Skyline of boxy buildings with lit windows, from fx0 to fx1, standing on fy (ground). */
function skyline(b, fx0, fx1, fy, color, lit, seed = 3) {
  let fx = fx0;
  let i = 0;
  while (fx < fx1) {
    const bw = 0.05 + 0.04 * Math.abs(Math.sin(seed + i * 2.3));
    const bh = 0.25 + 0.35 * Math.abs(Math.cos(seed * 1.3 + i * 1.1));
    rect(b, fx, fy - bh, Math.min(bw, fx1 - fx), bh, color);
    if (lit) {
      for (let wy = fy - bh + 0.05; wy < fy - 0.04; wy += 0.08)
        for (let wx = fx + 0.012; wx < fx + bw - 0.015; wx += 0.022)
          if ((Math.sin(wx * 91 + wy * 37 + seed) + 1) / 2 > 0.35) rect(b, wx, wy, 0.009, 0.035, lit);
    }
    fx += bw + 0.008;
    i++;
  }
}

/** Classical building: pediment + columns (parliament, court, embassy, opera). */
function columns(b, fx, fy, fw, fh, n, color, shade) {
  poly(b, [[fx - 0.02, fy], [fx + fw / 2, fy - fh * 0.22], [fx + fw + 0.02, fy]], color);
  rect(b, fx - 0.02, fy, fw + 0.04, fh * 0.06, shade);
  const cw = fw / (n * 2 - 1);
  for (let i = 0; i < n; i++) rect(b, fx + i * 2 * cw, fy + fh * 0.06, cw, fh * 0.64, color);
  rect(b, fx - 0.03, fy + fh * 0.7, fw + 0.06, fh * 0.08, shade);
}

/** Domed capitol. */
function dome(b, fx, fy, r, color, shade) {
  const c = b.ctx;
  rect(b, fx - 0.2, fy, 0.4, 0.2, color);
  rect(b, fx - 0.2, fy + 0.2, 0.4, 0.03, shade);
  for (let i = 0; i < 7; i++) rect(b, fx - 0.17 + i * 0.055, fy + 0.04, 0.02, 0.15, shade);
  rect(b, fx - 0.07, fy - 0.08, 0.14, 0.08, color);
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(b.px(fx), b.py(fy - 0.08), b.w * r, b.h * r * 1.6, 0, Math.PI, 0);
  c.fill();
  rect(b, fx - 0.006, fy - 0.08 - r * 1.6 - 0.07, 0.012, 0.07, shade);
}

function flag(b, fx, fy, stripes, vertical = false, fw = 0.11, fh = 0.13) {
  line(b, [[fx, fy], [fx, fy + fh * 2.2]], '#555', 1.5);
  if (stripes.nordic) {
    // Nordic cross: field colour, then a cross shifted towards the hoist
    const [field, cross] = stripes.nordic;
    rect(b, fx, fy, fw, fh, field);
    rect(b, fx + fw * 0.3, fy, fw * 0.13, fh, cross);
    rect(b, fx, fy + fh * 0.43, fw, fh * 0.14, cross);
    return;
  }
  const n = stripes.length;
  stripes.forEach((col, i) =>
    vertical ? rect(b, fx + (fw / n) * i, fy, fw / n + 0.001, fh, col) : rect(b, fx, fy + (fh / n) * i, fw, fh / n + 0.001, col));
}

function drone(b, fx, fy, s, color) {
  poly(b, [[fx, fy], [fx + s, fy - s * 0.35], [fx + s * 0.7, fy], [fx + s, fy + s * 0.35]], color);
}

function smoke(b, fx, fy, s, color = PAL.smoke) {
  for (let i = 0; i < 5; i++) circle(b, fx + Math.sin(i * 1.9) * 0.02, fy - i * s * 0.9, s * b.h * (0.45 + i * 0.12), color);
}

function fire(b, fx, fy, s) {
  poly(b, [[fx - s, fy], [fx, fy - s * 2.2], [fx + s, fy]], PAL.fire);
  poly(b, [[fx - s * 0.5, fy], [fx, fy - s * 1.2], [fx + s * 0.5, fy]], PAL.gold);
}

function waves(b, fy, color, amp = 0.02) {
  const c = b.ctx;
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(b.px(0), b.py(1));
  for (let i = 0; i <= 40; i++) c.lineTo(b.px(i / 40), b.py(fy + Math.sin(i * 1.3) * amp));
  c.lineTo(b.px(1), b.py(1));
  c.fill();
}

function boat(b, fx, fy, fw, hull, deck) {
  poly(b, [[fx, fy], [fx + fw, fy], [fx + fw * 0.9, fy + 0.07], [fx + fw * 0.08, fy + 0.07]], hull);
  if (deck) rect(b, fx + fw * 0.3, fy - 0.07, fw * 0.4, 0.07, deck);
}

function person(b, fx, fy, s, color) {
  circle(b, fx, fy - s * 1.6, b.h * s * 0.32, color);
  poly(b, [[fx - s * 0.35, fy], [fx - s * 0.3, fy - s * 1.25], [fx + s * 0.3, fy - s * 1.25], [fx + s * 0.35, fy]], color);
}

function bars(b, values, fx, fy, fw, fh, color, last) {
  const max = Math.max(...values);
  const bw = fw / values.length;
  values.forEach((v, i) => rect(b, fx + i * bw + bw * 0.12, fy - (v / max) * fh, bw * 0.76, (v / max) * fh, i === values.length - 1 && last ? last : color));
}

function label(b, text, fx, fy, size, color, align = 'left', weight = '700') {
  const c = b.ctx;
  c.font = `${weight} ${size}px "Liberation Sans Narrow", "DejaVu Sans Condensed", sans-serif`;
  c.fillStyle = color;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillText(text, b.px(fx), b.py(fy));
  c.textAlign = 'left';
}

// ---- scene kinds: each draws a full picture in its box; `p` carries story-specific parameters ----
const SCENES = {
  /** Night strike on a city: drones inbound, fire and smoke over buildings. */
  strikeCity(b, p) {
    if (p.day) {
      sky(b, '#9fc3de', '#dfe9ef');
      circle(b, 0.88, 0.18, 9, '#fff4c4');
      skyline(b, 0.0, 1.0, 0.92, '#8592a6', '#c9d4e0', 5);
    } else {
      sky(b, PAL.night, '#3c4c78');
      circle(b, 0.85, 0.2, 9, '#f4e3b0');
      skyline(b, 0.0, 1.0, 0.92, '#2a3556', '#f6d27a', 5);
    }
    if (p.columns) columns(b, 0.3, 0.45, 0.32, 0.6, 5, PAL.stone, PAL.stoneDark);
    if (p.mall) {
      // a wide, low shopping centre with a glass front and a sign band
      rect(b, 0.3, 0.56, 0.52, 0.36, '#e6e1d6');
      for (let i = 0; i < 10; i++) rect(b, 0.32 + i * 0.05, 0.68, 0.038, 0.2, '#7fa6c4');
      rect(b, 0.3, 0.56, 0.52, 0.08, '#2f4a6d');
      label(b, p.mall, 0.56, 0.6, Math.max(9, b.h * 0.07), '#ffffff', 'center');
    }
    rect(b, 0, 0.92, 1, 0.08, p.day ? '#6f7784' : '#20283f');
    const fx = p.mall ? 0.75 : 0.7;
    smoke(b, fx, p.mall ? 0.38 : 0.45, 0.09);
    fire(b, fx, p.mall ? 0.56 : 0.62, 0.05);
    smoke(b, 0.18, 0.5, 0.07);
    fire(b, 0.18, 0.66, 0.04);
    for (let i = 0; i < (p.drones ?? 5); i++) drone(b, 0.08 + i * 0.13, 0.14 + (i % 3) * 0.07, 0.05, '#d9dde8');
    line(b, [[0.02, 0.1], [0.4, 0.2]], '#ffffff66', 1, [3, 3]);
  },
  /** Train on a bridge between two flags (state visits, diplomacy by rail). */
  train(b, p) {
    sky(b, '#cfe3ef', '#eef4f0');
    hills(b, 0.55, '#a7c39a', 2);
    hills(b, 0.65, PAL.hill, 4);
    rect(b, 0, 0.78, 1, 0.04, '#59616e');
    for (let i = 0; i < 10; i++) line(b, [[i * 0.1, 0.82], [i * 0.1 + 0.05, 0.95]], '#59616e', 2);
    for (let i = 0; i < 3; i++) {
      rect(b, 0.08 + i * 0.28, 0.56, 0.26, 0.2, '#2f5d3a');
      rect(b, 0.08 + i * 0.28, 0.58, 0.26, 0.03, PAL.gold);
      for (let k = 0; k < 4; k++) rect(b, 0.1 + i * 0.28 + k * 0.06, 0.63, 0.04, 0.05, '#d9e6ef');
    }
    if (p.flagA) flag(b, 0.17, 0.08, p.flagA, p.verticalA);
    if (p.flagB) flag(b, 0.84, 0.08, p.flagB, p.verticalB);
    line(b, [[0.2, 0.2], [0.75, 0.2]], PAL.ink, 1.5, [4, 3]);
    poly(b, [[0.75, 0.16], [0.8, 0.2], [0.75, 0.24]], PAL.ink);
  },
  /** Bar chart of rising values with a highlighted last bar (climate records, prices). */
  risingBars(b, p) {
    sky(b, PAL.navy, '#22325a');
    if (p.labelled) {
      // honest two-or-more-bar diagram: real values on a zero-based axis with a threshold line
      const vals = p.labelled;
      const top = p.max;
      const fy = (v) => 0.86 - (v / top) * 0.7;
      const bw = 0.16;
      vals.forEach(([v, name, valText], i) => {
        const fx = 0.12 + i * 0.24;
        rect(b, fx, fy(v), bw, 0.86 - fy(v), i === vals.length - 1 ? PAL.red : PAL.gold);
        label(b, valText, fx + bw / 2, fy(v) - 0.07, 13, '#ffffff', 'center');
        label(b, name, fx + bw / 2, 0.93, 10, '#cfd6e4', 'center', '400');
      });
      if (p.threshold) {
        line(b, [[0.06, fy(p.threshold[0])], [0.7, fy(p.threshold[0])]], '#ffffffcc', 1.2, [4, 3]);
        label(b, p.threshold[1], 0.72, fy(p.threshold[0]), 11, '#ffffff', 'left', '700');
      }
      if (p.thermo) {
        rect(b, 0.8, 0.1, 0.05, 0.62, '#e8e8e8');
        circle(b, 0.825, 0.76, 10, PAL.red);
        rect(b, 0.811, 0.24, 0.028, 0.52, PAL.red);
      }
      return;
    }
    const v = p.values ?? [3, 4, 4, 5, 5, 6, 7, 7, 8, 9, 10, 12];
    line(b, [[0.06, 0.32], [0.94, 0.32]], '#ffffff88', 1, [4, 4]);
    bars(b, v, 0.06, 0.9, 0.88, 0.62, PAL.gold, PAL.red);
    if (p.thermo) {
      rect(b, 0.88, 0.1, 0.035, 0.6, '#e8e8e8');
      circle(b, 0.897, 0.74, 8, PAL.red);
      rect(b, 0.888, 0.3, 0.018, 0.44, PAL.red);
    }
    if (p.note) label(b, p.note, 0.08, 0.2, 12, '#ffffff', 'left');
  },
  /** Court building with gavel (verdicts, rulings). */
  court(b, p) {
    sky(b, '#dfe6ee', '#f3efe6');
    columns(b, 0.18, 0.32, 0.5, 0.75, 6, PAL.stone, PAL.stoneDark);
    rect(b, 0, 0.9, 1, 0.1, '#cfc4ad');
    const c = b.ctx;
    c.save();
    c.translate(b.px(0.82), b.py(0.48));
    c.rotate(-0.6);
    c.fillStyle = '#7a4a26';
    c.fillRect(-3, -2, 6, b.h * 0.42);
    c.fillRect(-b.w * 0.07, -b.h * 0.1, b.w * 0.14, b.h * 0.16);
    c.restore();
    rect(b, 0.74, 0.84, 0.18, 0.05, '#7a4a26');
    if (p.flag) flag(b, 0.04, 0.06, p.flag, p.vertical);
  },
  /** Small boat at sea, overcrowded (migration, shipwreck). */
  boatSea(b, p) {
    sky(b, '#f6c58f', '#f9e3c4');
    circle(b, 0.78, 0.38, 14, '#fbe7a6');
    waves(b, 0.55, PAL.water, 0.015);
    waves(b, 0.7, PAL.waterDeep, 0.02);
    boat(b, 0.15, 0.52, 0.6, p.hull ?? '#c0392b', null);
    for (let i = 0; i < 12; i++) circle(b, 0.2 + i * 0.045, 0.49, 3.2, i % 3 ? '#3b2a20' : '#7a5236');
    if (p.debris) for (let i = 0; i < 6; i++) rect(b, 0.08 + i * 0.15, 0.78 + (i % 2) * 0.06, 0.05, 0.015, '#d07c38');
  },
  /** Missile streak at night over towers (interceptions, debris). */
  missileNight(b, p) {
    sky(b, '#141d38', '#2d3c66');
    for (let i = 0; i < 18; i++) circle(b, (i * 0.137) % 1, ((i * 0.31) % 0.4) + 0.03, 1, '#ffffffaa');
    skyline(b, 0.05, 0.95, 0.95, '#27325a', '#f6d27a', 9);
    line(b, [[0.05, 0.05], [0.6, 0.35]], '#f7b267', 2.5);
    circle(b, 0.6, 0.35, 7, '#ffd58a');
    smoke(b, 0.62, 0.5, 0.06, '#6b6b78');
    fire(b, 0.62, 0.62, 0.035);
  },
  /** Tents under rain clouds and floodwater (camps, displacement, floods). */
  tentsRain(b, p) {
    sky(b, '#7d8898', '#b5bcc6');
    for (let i = 0; i < 4; i++) circle(b, 0.15 + i * 0.24, 0.16, 18, '#5d6675');
    for (let i = 0; i < 26; i++) line(b, [[(i * 0.039) % 1, 0.25 + (i % 4) * 0.05], [((i * 0.039) % 1) - 0.02, 0.33 + (i % 4) * 0.05]], '#dfe8f2', 1.2);
    for (let i = 0; i < 5; i++) poly(b, [[0.04 + i * 0.19, 0.82], [0.12 + i * 0.19, 0.55], [0.2 + i * 0.19, 0.82]], i % 2 ? '#e9e3d4' : '#d8cdb5');
    waves(b, 0.82, '#7393ad', 0.01);
  },
  /** Armoured vehicle with troops and flags (deployments, security operations). */
  troops(b, p) {
    sky(b, '#d7e6ee', '#f2ede0');
    hills(b, 0.6, '#9dbb83', 1);
    rect(b, 0, 0.82, 1, 0.18, '#b49a6a');
    rect(b, 0.32, 0.6, 0.4, 0.16, '#55633f');
    rect(b, 0.42, 0.5, 0.18, 0.1, '#4a5736');
    rect(b, 0.6, 0.53, 0.22, 0.03, '#4a5736');
    for (let i = 0; i < 5; i++) circle(b, 0.36 + i * 0.08, 0.8, 7, '#2d3324');
    for (let i = 0; i < 3; i++) person(b, 0.1 + i * 0.07, 0.86, 0.12, '#3d4a2c');
    if (p.flagA) flag(b, 0.17, 0.06, p.flagA, p.verticalA);
    if (p.flagB) flag(b, 0.84, 0.06, p.flagB, p.verticalB);
  },
  /** Space probe passing a planet (missions, launches, flybys). */
  space(b, p) {
    sky(b, '#05091a', '#111a3a');
    for (let i = 0; i < 40; i++) circle(b, (i * 0.173) % 1, (i * 0.419) % 1, i % 5 ? 0.8 : 1.5, '#ffffffcc');
    const c = b.ctx;
    const g = c.createRadialGradient(b.px(0.15), b.py(1.0), 5, b.px(0.15), b.py(1.1), b.h * 0.8);
    g.addColorStop(0, '#5fa8e0');
    g.addColorStop(1, '#1a4f8a');
    c.fillStyle = g;
    c.beginPath();
    c.arc(b.px(0.15), b.py(1.15), b.h * 0.75, 0, Math.PI * 2);
    c.fill();
    line(b, [[0.1, 0.25], [0.95, 0.85]], '#ffffff55', 1, [3, 4]);
    rect(b, 0.56, 0.42, 0.08, 0.1, '#d9d9d9');
    rect(b, 0.4, 0.45, 0.15, 0.04, '#3d6fb6');
    rect(b, 0.65, 0.45, 0.15, 0.04, '#3d6fb6');
    if (p.rocket) {
      poly(b, [[0.82, 0.15], [0.85, 0.05], [0.88, 0.15]], '#eeeeee');
      rect(b, 0.82, 0.15, 0.06, 0.2, '#eeeeee');
      fire(b, 0.85, 0.42, 0.03);
    }
  },
  /** Capitol dome with ballot / vote board (legislatures, elections). */
  capitol(b, p) {
    sky(b, p.night ? '#203058' : '#cfe0ec', p.night ? '#45558a' : '#f3efe6');
    dome(b, 0.4, 0.5, 0.12, PAL.white, '#c7cdd6');
    rect(b, 0, 0.73, 1, 0.27, '#a8b98f');
    if (p.chip) {
      rect(b, 0.7, 0.3, 0.2, 0.34, '#1c2b22');
      rect(b, 0.73, 0.35, 0.14, 0.24, '#76c043');
      for (let i = 0; i < 5; i++) line(b, [[0.7, 0.33 + i * 0.06], [0.67, 0.33 + i * 0.06]], '#bbb', 1.5);
    }
    if (p.ballot) {
      rect(b, 0.72, 0.5, 0.18, 0.22, '#2b4b7a');
      rect(b, 0.76, 0.42, 0.1, 0.1, PAL.white);
    }
    if (p.flag) flag(b, 0.06, 0.08, p.flag, p.vertical);
  },
  /** Ships and naval vessels on a strait (blockades, naval patrols). */
  naval(b, p) {
    sky(b, '#cbdbe6', '#eef1ef');
    hills(b, 0.55, '#c4b89a', 6);
    waves(b, 0.58, PAL.water, 0.008);
    boat(b, 0.08, 0.6, 0.38, '#5c6670', '#7d8790');
    rect(b, 0.25, 0.46, 0.02, 0.07, '#7d8790');
    boat(b, 0.55, 0.7, 0.35, '#8e2b2b', '#cdbfa6');
    if (p.plane) {
      poly(b, [[0.5, 0.18], [0.7, 0.2], [0.5, 0.22]], '#46505c');
      poly(b, [[0.58, 0.2], [0.62, 0.1], [0.64, 0.2]], '#46505c');
    }
    if (p.flag) flag(b, 0.04, 0.06, p.flag, p.vertical);
  },
  /** Market chart line falling or rising over a trading screen. */
  market(b, p) {
    sky(b, '#101826', '#1a2638');
    for (let i = 1; i < 5; i++) line(b, [[0.04, i * 0.2], [0.96, i * 0.2]], '#ffffff1a', 1);
    const up = p.up ?? false;
    const pts = [];
    for (let i = 0; i <= 12; i++) pts.push([0.05 + i * 0.075, 0.5 + (up ? -1 : 1) * (i / 12) * 0.25 + Math.sin(i * 2.1) * 0.06]);
    line(b, pts, up ? '#3ccf7a' : '#ef4d4d', 2.5);
    const [lx, ly] = pts[pts.length - 1];
    poly(b, up ? [[lx - 0.03, ly + 0.02], [lx, ly - 0.06], [lx + 0.03, ly + 0.02]] : [[lx - 0.03, ly - 0.02], [lx, ly + 0.06], [lx + 0.03, ly - 0.02]], up ? '#3ccf7a' : '#ef4d4d');
    if (p.note) label(b, p.note, 0.96, 0.14, 12, '#ffffffdd', 'right');
  },
  /** Houses on a hillside with floodwater or landslide (disasters). */
  flood(b, p) {
    sky(b, '#9aa9b8', '#cfd6dc');
    hills(b, 0.45, '#6e8f6a', 3);
    for (let i = 0; i < 6; i++) {
      rect(b, 0.06 + i * 0.16, 0.55, 0.1, 0.12, '#e8dfcf');
      poly(b, [[0.05 + i * 0.16, 0.55], [0.11 + i * 0.16, 0.47], [0.17 + i * 0.16, 0.55]], '#a0473a');
    }
    waves(b, 0.64, '#8a7a5c', 0.012);
    if (p.flag) flag(b, 0.86, 0.06, p.flag, p.vertical);
  },
  /** Church / temple with smoke (attacks on religious sites, religion news). */
  church(b, p) {
    sky(b, '#cfe0ec', '#f3e8d6');
    rect(b, 0, 0.82, 1, 0.18, PAL.sand);
    rect(b, 0.35, 0.42, 0.3, 0.4, '#efe6d4');
    poly(b, [[0.33, 0.42], [0.5, 0.26], [0.67, 0.42]], '#b88a5a');
    rect(b, 0.47, 0.1, 0.06, 0.18, '#efe6d4');
    rect(b, 0.495, 0.02, 0.01, 0.08, PAL.ink);
    rect(b, 0.48, 0.04, 0.04, 0.012, PAL.ink);
    rect(b, 0.46, 0.62, 0.08, 0.2, '#6c4a2c');
    if (p.smoke) {
      smoke(b, 0.2, 0.5, 0.07);
      fire(b, 0.2, 0.7, 0.04);
    }
  },
  /** Earthquake: seismograph trace over cracked ground. */
  quake(b, p) {
    sky(b, '#f2ece0', '#efe6d6');
    const pts = [];
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      const amp = Math.exp(-Math.pow((t - 0.45) * 5, 2)) * 0.28 + 0.01;
      pts.push([0.03 + t * 0.94, 0.38 + Math.sin(i * 2.7) * amp]);
    }
    line(b, pts, PAL.red, 1.8);
    rect(b, 0, 0.72, 1, 0.28, '#b99a6b');
    line(b, [[0.3, 0.72], [0.36, 0.82], [0.32, 0.9], [0.4, 1]], '#5a4630', 2);
    for (let i = 0; i < 4; i++) {
      rect(b, 0.55 + i * 0.1, 0.6, 0.07, 0.12, '#e1d6c0');
      poly(b, [[0.54 + i * 0.1, 0.6], [0.585 + i * 0.1, 0.53], [0.63 + i * 0.1, 0.6]], '#8b5a45');
    }
    if (p.mag) label(b, p.mag, 0.05, 0.12, 14, PAL.red);
  },
  /** Hospital / health: cross + virus particles or pills. */
  health(b, p) {
    sky(b, '#e6f0f2', '#f6f3ea');
    rect(b, 0.2, 0.35, 0.45, 0.5, PAL.white);
    rect(b, 0.38, 0.42, 0.09, 0.25, PAL.red);
    rect(b, 0.32, 0.5, 0.21, 0.09, PAL.red);
    rect(b, 0, 0.85, 1, 0.15, '#c9d3c2');
    for (let i = 0; i < 4; i++) {
      const cx = 0.72 + (i % 2) * 0.12;
      const cy = 0.3 + Math.floor(i / 2) * 0.28;
      circle(b, cx, cy, 8, p.virus ? '#5e9a6e' : '#e8a33d');
      if (p.virus) for (let k = 0; k < 8; k++) circle(b, cx + Math.cos(k) * 0.035, cy + Math.sin(k) * 0.07, 2, '#3f6f4d');
    }
  },
  /** Factory / industry with chimneys and a price tag (economy, trade, energy). */
  industry(b, p) {
    sky(b, '#d9e2e8', '#f2ede2');
    rect(b, 0, 0.82, 1, 0.18, '#a9a08c');
    rect(b, 0.1, 0.5, 0.5, 0.32, '#8c96a3');
    for (let i = 0; i < 4; i++) poly(b, [[0.1 + i * 0.125, 0.5], [0.1 + i * 0.125, 0.4], [0.225 + i * 0.125, 0.5]], '#6f7987');
    rect(b, 0.5, 0.18, 0.05, 0.32, '#6f7987');
    smoke(b, 0.53, 0.14, 0.04, '#b9bcc2');
    if (p.barrel) {
      rect(b, 0.7, 0.5, 0.14, 0.32, '#2b2b2b');
      rect(b, 0.7, 0.58, 0.14, 0.03, '#888');
      rect(b, 0.7, 0.72, 0.14, 0.03, '#888');
    }
    if (p.flag) flag(b, 0.82, 0.06, p.flag, p.vertical);
  },
  /** Stadium pitch with ball and scoreboard (sport). */
  sport(b, p) {
    sky(b, '#1f3a5a', '#2e5276');
    rect(b, 0, 0.45, 1, 0.55, '#3f8f4a');
    for (let i = 0; i < 6; i++) rect(b, i / 6, 0.45, 1 / 12, 0.55, '#4a9a55');
    line(b, [[0.5, 0.45], [0.5, 1]], '#ffffffaa', 1.5);
    b.ctx.strokeStyle = '#ffffffaa';
    b.ctx.beginPath();
    b.ctx.ellipse(b.px(0.5), b.py(0.72), b.w * 0.1, b.h * 0.12, 0, 0, Math.PI * 2);
    b.ctx.stroke();
    circle(b, 0.7, 0.8, 6, PAL.white);
    for (let i = 0; i < 6; i++) circle(b, 0.1 + i * 0.16, 0.2, 5, '#fff5c0');
    if (p.score) label(b, p.score, 0.5, 0.33, 14, PAL.white, 'center');
  },
  /** A passenger airliner, seen side-on, flying in over a coastline (travel, returns, aviation). */
  aircraft(b, p) {
    sky(b, '#a9cde6', '#e5f0f5');
    waves(b, 0.7, PAL.water, 0.006);
    poly(b, [[0.6, 0.72], [0.75, 0.58], [0.9, 0.62], [1, 0.72]], '#b9a77f');
    // dashed flight path from the left edge
    for (let i = 0; i < 5; i++) line(b, [[0.02 + i * 0.05, 0.52 - i * 0.012], [0.045 + i * 0.05, 0.515 - i * 0.012]], '#ffffff', 2);
    const x = 0.3, y = 0.42, L = 0.5, r = 0.07; // fuselage: left end x, centre line y, length L, half-height r
    poly(b, [[x + 0.02, y - r * 0.9], [x + 0.11, y - r * 3.2], [x + 0.17, y - r * 3.2], [x + 0.16, y - r]], '#2b5fa8'); // tail fin
    poly(b, [[x + 0.22, y + r * 0.2], [x + 0.36, y + r * 0.2], [x + 0.2, y + r * 3.6], [x + 0.13, y + r * 3.6]], '#9aa4b2'); // wing
    rect(b, x + 0.2, y + r * 1.6, 0.075, r * 1.1, '#5f6b7a'); // engine
    poly(b, [[x, y - r * 0.5], [x + 0.03, y - r], [x + L - 0.06, y - r], [x + L, y + r * 0.1], [x + L - 0.04, y + r], [x + 0.04, y + r]], '#f4f6f8');
    rect(b, x + 0.04, y + r * 0.25, L - 0.09, r * 0.35, '#2b5fa8'); // cheatline
    for (let i = 0; i < 11; i++) rect(b, x + 0.08 + i * 0.03, y - r * 0.45, 0.012, r * 0.45, '#3b4a5e'); // windows
    poly(b, [[x + L - 0.055, y - r * 0.55], [x + L - 0.02, y - r * 0.55], [x + L - 0.012, y - r * 0.1], [x + L - 0.055, y - r * 0.1]], '#3b4a5e'); // cockpit
    if (p.flag) flag(b, 0.84, 0.06, p.flag, p.vertical);
  },
  /** Fire burning through forest or buildings (wildfires, blazes). */
  blaze(b, p) {
    sky(b, '#f2a65a', '#f6d7a4');
    for (let i = 0; i < 10; i++) poly(b, [[i * 0.1, 0.85], [i * 0.1 + 0.05, 0.5], [i * 0.1 + 0.1, 0.85]], '#2f4a2c');
    for (let i = 0; i < 4; i++) {
      smoke(b, 0.15 + i * 0.22, 0.4, 0.06, '#6c625c');
      fire(b, 0.15 + i * 0.22, 0.75, 0.05);
    }
    rect(b, 0, 0.85, 1, 0.15, '#5b4a3a');
  },
  /** Handshake / summit table with two flags (talks, deals, treaties). */
  summit(b, p) {
    sky(b, '#e9e4d8', '#f6f1e7');
    rect(b, 0.1, 0.62, 0.8, 0.08, '#6b4b33');
    rect(b, 0.14, 0.7, 0.03, 0.22, '#6b4b33');
    rect(b, 0.83, 0.7, 0.03, 0.22, '#6b4b33');
    person(b, 0.3, 0.62, 0.22, '#2c3a52');
    person(b, 0.7, 0.62, 0.22, '#5a3a2c');
    line(b, [[0.36, 0.48], [0.5, 0.45], [0.64, 0.48]], '#c79c7a', 4);
    if (p.flagA) flag(b, 0.17, 0.05, p.flagA, p.verticalA);
    if (p.flagB) flag(b, 0.85, 0.05, p.flagB, p.verticalB);
  },
  /** Parliament seat hemicycle: p.groups = [[seats, color], ...], with a dashed majority line (coalition maths). */
  hemicycle(b, p) {
    sky(b, '#eef1f4', '#f6f1e7');
    const groups = p.groups ?? [[60, '#2b5fa8'], [60, '#b9b9b9']];
    const total = groups.reduce((a, [n]) => a + n, 0);
    const cx = b.px(p.cx ?? 0.5);
    const cy = b.py(0.9);
    const r0 = b.h * 0.25;
    const r1 = b.h * 0.78;
    // seat pitch from the half-annulus area, so any house size (120 or 850) packs without overlap
    const pitch = Math.sqrt(((Math.PI / 2) * (r1 * r1 - r0 * r0)) / total);
    const rows = p.rows ?? Math.max(2, Math.round((r1 - r0) / pitch) + 1);
    // seats per row proportional to radius, filled left to right by angle across rows
    const radii = Array.from({ length: rows }, (_, i) => r0 + ((r1 - r0) * i) / (rows - 1));
    const sum = radii.reduce((a, r) => a + r, 0);
    const per = radii.map((r) => Math.round((total * r) / sum));
    per[rows - 1] += total - per.reduce((a, n) => a + n, 0);
    const seats = [];
    radii.forEach((r, i) => {
      for (let k = 0; k < per[i]; k++) seats.push({ r, a: Math.PI - (Math.PI * (k + 0.5)) / per[i] });
    });
    seats.sort((s, t) => t.a - s.a);
    const colors = groups.flatMap(([n, c]) => Array(n).fill(c));
    const dot = Math.max(1.1, Math.min(b.h * 0.032, pitch * 0.4));
    seats.forEach((s, i) => {
      b.ctx.fillStyle = colors[i] ?? '#ccc';
      b.ctx.beginPath();
      b.ctx.arc(cx + Math.cos(s.a) * s.r, cy - Math.sin(s.a) * s.r, dot, 0, Math.PI * 2);
      b.ctx.fill();
    });
    b.ctx.save();
    b.ctx.strokeStyle = PAL.red;
    b.ctx.setLineDash([3, 2]);
    b.ctx.lineWidth = 1.5;
    b.ctx.beginPath();
    b.ctx.moveTo(cx, cy + 2);
    b.ctx.lineTo(cx, cy - r1 - 8);
    b.ctx.stroke();
    b.ctx.restore();
    if (p.note) label(b, p.note, (p.cx ?? 0.5) + 0.02, 0.08, 11, PAL.red);
    if (p.legend) p.legend.forEach(([t, col], i) => {
      circle(b, 0.04, 0.7 + i * 0.14, 4, col);
      label(b, t, 0.065, 0.7 + i * 0.14, 11, PAL.ink);
    });
    if (p.flag) flag(b, 0.86, 0.06, p.flag, p.vertical);
  },
  /** A bill signed into law: document, signature line and pen, with pipeline / pylon behind (laws, decrees). */
  signing(b, p) {
    sky(b, '#dde7ef', '#f3eee3');
    if (p.pylon) {
      line(b, [[0.08, 0.85], [0.14, 0.15], [0.2, 0.85]], '#6d7480', 2);
      line(b, [[0.06, 0.3], [0.22, 0.3]], '#6d7480', 2);
      line(b, [[0.14, 0.3], [0.5, 0.2], [0.9, 0.3]], '#6d7480', 1);
      rect(b, 0.72, 0.7, 0.28, 0.06, '#8c96a3');
    }
    rect(b, 0, 0.82, 1, 0.18, '#7a5236');
    poly(b, [[0.32, 0.88], [0.36, 0.12], [0.7, 0.14], [0.68, 0.9]], PAL.white);
    for (let i = 0; i < 6; i++) line(b, [[0.39, 0.24 + i * 0.08], [0.64, 0.25 + i * 0.08]], '#b9c0ca', 1.5);
    line(b, [[0.4, 0.78], [0.46, 0.72], [0.5, 0.78], [0.56, 0.7], [0.62, 0.76]], '#1d3a8a', 1.8);
    line(b, [[0.6, 0.72], [0.86, 0.4]], PAL.ink, 4);
    if (p.flag) flag(b, 0.86, 0.06, p.flag, p.vertical);
  },
  /** A walled compound flying a pale-blue UN-style flag, with a drone overhead (strikes on aid sites). */
  droneCompound(b, p) {
    sky(b, '#e9d9b8', '#f3e8d2');
    rect(b, 0, 0.78, 1, 0.22, '#d3b783');
    rect(b, 0.18, 0.5, 0.56, 0.3, '#efe4cc');
    rect(b, 0.18, 0.5, 0.56, 0.04, '#c9b48a');
    for (let i = 0; i < 4; i++) rect(b, 0.24 + i * 0.13, 0.6, 0.06, 0.08, '#6f7f91');
    flag(b, 0.78, 0.2, ['#5b92e5'], false, 0.12, 0.12);
    drone(b, 0.25, 0.18, 0.12, '#3a3f4a');
    line(b, [[0.32, 0.24], [0.45, 0.48]], '#c8312b', 1.5, [3, 3]);
    smoke(b, 0.48, 0.42, 0.05, '#8a8580');
  },
  /** A passport with a red refusal stamp (visas, borders, travel rules). */
  passport(b, p) {
    sky(b, '#dfe6ee', '#f3eee3');
    rect(b, 0, 0.84, 1, 0.16, '#b9ad94');
    const c = b.ctx;
    c.save();
    c.translate(b.px(0.42), b.py(0.5));
    c.rotate(-0.12);
    c.fillStyle = p.cover ?? '#7a1f2b';
    c.fillRect(-b.w * 0.16, -b.h * 0.36, b.w * 0.32, b.h * 0.72);
    c.strokeStyle = '#e2c27a';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(0, -b.h * 0.05, b.h * 0.12, 0, Math.PI * 2);
    c.stroke();
    c.restore();
    c.save();
    c.translate(b.px(0.66), b.py(0.46));
    c.rotate(0.25);
    c.strokeStyle = PAL.red;
    c.lineWidth = 3;
    c.strokeRect(-b.w * 0.15, -b.h * 0.13, b.w * 0.3, b.h * 0.26);
    c.fillStyle = PAL.red;
    c.font = `700 ${Math.round(b.h * 0.15)}px "Liberation Sans Narrow", sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(p.stamp ?? 'RESTRICTED', 0, 0);
    c.restore();
    if (p.stars) for (let i = 0; i < 12; i++) circle(b, 0.9 + Math.cos((i / 12) * Math.PI * 2) * 0.05, 0.18 + Math.sin((i / 12) * Math.PI * 2) * 0.1, 1.6, '#f2c14e');
  },
  /** Chip and code (tech, AI, cyber). */
  tech(b, p) {
    sky(b, '#0f1d2c', '#183049');
    for (let i = 0; i < 12; i++) line(b, [[0.05 + i * 0.08, 0.1], [0.05 + i * 0.08, 0.9]], '#2f6f8f33', 1);
    rect(b, 0.32, 0.25, 0.36, 0.5, '#21313f');
    rect(b, 0.37, 0.32, 0.26, 0.36, '#3ea67a');
    for (let i = 0; i < 6; i++) {
      line(b, [[0.32, 0.3 + i * 0.08], [0.24, 0.3 + i * 0.08]], '#c9d2da', 1.5);
      line(b, [[0.68, 0.3 + i * 0.08], [0.76, 0.3 + i * 0.08]], '#c9d2da', 1.5);
    }
    if (p.note) label(b, p.note, 0.5, 0.5, 13, '#0c1b12', 'center');
  },
};

window.SCENES = SCENES;
window.PAL = PAL;
window.sceneBox = box;
