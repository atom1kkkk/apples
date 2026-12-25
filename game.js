"use strict";
// Яблука проти богомолів. Екран 360 пікселів заввишки, ширина - за формою екрана (560-800).

/* ───── екран і картинки ───── */
const H = 360, GY = 338;               // GY - лінія, на якій стоять ноги
let W = 640, rotated = false, scale = 1;
const cv = document.getElementById("game"), g = cv.getContext("2d", { alpha: false });
const IMG = {};
let WHITE;                             // білий силует усіх спрайтів - для спалаху від удару
const touchDevice = matchMedia("(pointer: coarse)").matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
let touchUI = touchDevice;

const C = { dark: "#2b1b17", cream: "#fff4d6", wood: "#965c30", woodL: "#c4844a", woodD: "#623820", yel: "#fff078", red: "#be2c28", redL: "#ec6050", redD: "#821820", wine: "#5e283c", wineL: "#8c465a", wineD: "#3c182c", green: "#60be46" };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const R = Math.round;

function resize() {
  const vw = innerWidth, vh = innerHeight, dpr = devicePixelRatio || 1;
  rotated = touchDevice && vh > vw * 1.1;           // телефон тримають вертикально - малюємо гру боком
  const w = rotated ? vh : vw, h = rotated ? vw : vh;
  W = clamp(R(H * w / h), 560, 800);
  let s = Math.min(w / W, h / H);
  const k = Math.floor(s * dpr);
  if (k >= 1 && k / (s * dpr) > .9) s = k / dpr;    // рівні пікселі, якщо майже влазить у ціле число
  scale = s;
  if (cv.width !== W) cv.width = W;
  cv.style.width = W * s + "px"; cv.style.height = H * s + "px";
  cv.style.transform = "translate(-50%,-50%)" + (rotated ? " rotate(90deg)" : "");
  g.imageSmoothingEnabled = false;
}

/** Спрайт: x - центр (для героя - центр обличчя), y - низ. */
function spr(name, x, y, flip, o) {
  const a = ATLAS[name], c = a[4] ?? a[2] / 2, im = o && o.white ? WHITE : IMG.sprites;
  if (o && o.alpha != null) g.globalAlpha = o.alpha;
  if (flip || (o && (o.down || o.rot))) {
    g.save(); g.translate(R(x), R(y));
    if (o && o.rot) { g.translate(0, -a[3] / 2); g.rotate(o.rot); g.translate(0, a[3] / 2); }
    g.scale(flip ? -1 : 1, 1);
    g.drawImage(im, a[0], a[1], a[2], a[3], -R(c), -a[3], a[2], a[3]); g.restore();
  } else g.drawImage(im, a[0], a[1], a[2], a[3], R(x - c), R(y - a[3]), a[2], a[3]);
  g.globalAlpha = 1;
}
function crop(name, sx, sy, w, h, x, y) { const a = ATLAS[name]; g.drawImage(IMG.sprites, a[0] + sx, a[1] + sy, w, h, R(x), R(y), w, h); }

/* ───── піксельний текст ───── */
const glyphs = {}; for (const k in FONT) glyphs[k] = FONT[k].split("/");
const textW = t => { let w = -1; for (const c of t) w += (glyphs[c] || glyphs["?"])[0].length + 1; return w; };
const textCache = new Map();
function text(t, x, y, col = C.cream, k = 2, align = 0, shadow = C.dark, outline = false) {
  t = String(t).toUpperCase();
  const key = t + col + k + shadow + outline;
  let im = textCache.get(key);
  if (!im) {
    if (textCache.size > 500) textCache.clear();
    const p = k * 3; im = document.createElement("canvas"); im.width = textW(t) * k + p * 2; im.height = 7 * k + p * 2;
    const q = im.getContext("2d");
    const put = (dx, dy, c) => {
      q.fillStyle = c; let cx = p + dx;
      for (const ch of t) {
        const G = glyphs[ch] || glyphs["?"];
        if (ch === "Й") q.fillRect(cx + k, p + dy - 2 * k, 3 * k, k);
        if (ch === "Ї") { q.fillRect(cx, p + dy - 2 * k, k, k); q.fillRect(cx + 2 * k, p + dy - 2 * k, k, k); }
        G.forEach((row, r) => { for (let i = 0; i < row.length; i++) if (row[i] === "1") q.fillRect(cx + i * k, p + dy + r * k, k, k); });
        cx += (G[0].length + 1) * k;
      }
    };
    if (outline) for (const dx of [-k, 0, k]) for (const dy of [-k, 0, k]) put(dx, dy, shadow);
    else if (shadow) put(k, k, shadow);
    put(0, 0, col); textCache.set(key, im);
  }
  g.drawImage(im, R(x - k * 3 - (align === 1 ? textW(t) * k / 2 : align === 2 ? textW(t) * k : 0)), R(y - k * 3));
}
function rect(x, y, w, h, c) { g.fillStyle = c; g.fillRect(R(x), R(y), R(w), R(h)); }
function panel(x, y, w, h, c = C.wood, l = C.woodL, d = C.woodD) {
  x = R(x); y = R(y); w = R(w); h = R(h);
  rect(x + 2, y, w - 4, h, C.dark); rect(x, y + 2, w, h - 4, C.dark); rect(x + 1, y + 1, w - 2, h - 2, C.dark);
  rect(x + 2, y + 2, w - 4, h - 4, c); rect(x + 2, y + 2, w - 4, 2, l); rect(x + 2, y + h - 4, w - 4, 2, d);
}
function bar(x, y, w, h, v, c, l, bg = "#462c28") {
  rect(x, y, w, h, C.dark); rect(x + 2, y + 2, w - 4, h - 4, bg);
  const q = R((w - 4) * clamp(v, 0, 1)); if (q > 0) { rect(x + 2, y + 2, q, h - 4, c); rect(x + 2, y + 2, q, 2, l); }
}
const HEART = ["..kkk...kkk..", ".krrrk.kRRRk.", "krrRRRkRRRRRk", "krRRRRRRRRRRk", "kRRRRRRRRRRDk", ".kRRRRRRRRDk.", "..kRRRRRRDk..", "...kRRRRDk...", "....kRRDk....", ".....kDk.....", "......k......"];
function heart(x, y, full, k = 1) {
  const P = full ? { k: C.dark, r: "#ff8c82", R: "#de2c34", D: "#961428" } : { k: C.dark, r: "#604c50", R: "#4c3a3e", D: "#3c2c32" };
  HEART.forEach((row, r) => { for (let i = 0; i < 13; i++) if (row[i] !== ".") rect(x + i * k, y + r * k, k, k, P[row[i]]); });
}
function shadow(x, y, w, a = .3) { g.fillStyle = `rgba(30,20,30,${a})`; g.beginPath(); g.ellipse(R(x), R(y), w / 2, 4, 0, 0, 7); g.fill(); }

/* ───── керування ───── */
const KEYS = { ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", ArrowUp: "jump", KeyW: "jump", Space: "jump", KeyX: "hit", KeyJ: "hit", Enter: "hit", KeyC: "throw", KeyK: "throw", KeyE: "heal", KeyL: "heal" };
const held = {}, tapped = {}, fingers = new Map();
let ui = [];                                          // кнопки меню поточного кадру: {x,y,w,h,fn}
addEventListener("keydown", e => {
  Sound.start();
  const k = KEYS[e.code]; if (k || e.code === "KeyP" || e.code === "Escape") e.preventDefault();
  if (e.repeat) return;
  touchUI = false;
  if (e.code === "KeyM") Sound.toggle();
  if (e.code === "KeyP" || e.code === "Escape") togglePause();
  if (k) { held[k] = true; tapped[k] = true; }
  if (e.code === "Space" || e.code === "Enter") { const m = ui.find(b => b.main); if (m) { tapped.jump = tapped.hit = false; m.fn(); } }
});
addEventListener("keyup", e => { const k = KEYS[e.code]; if (k) held[k] = false; });
function toGame(e) {
  const b = cv.getBoundingClientRect(), u = (e.clientX - b.left) / b.width, v = (e.clientY - b.top) / b.height;
  return rotated ? [v * W, (1 - u) * H] : [u * W, v * H];
}
function pads() {
  if (!touchUI || paused || !(S.mode === "day" || S.mode === "fight")) return [];
  const p = [{ id: "l", x: 50, y: 302, r: 36 }, { id: "r", x: 134, y: 302, r: 36 }, { id: "hit", x: W - 56, y: 294, r: 42 }, { id: "jump", x: W - 146, y: 310, r: 34 }];
  if (S.mode === "fight") { p.push({ id: "throw", x: W - 50, y: 196, r: 34 }); if (hero.hp < 5 && S.stock >= HEAL) p.push({ id: "heal", x: W - 136, y: 228, r: 27 }); }
  return p;
}
function finger(e, down) {
  const [x, y] = toGame(e), p = pads().map(b => [Math.hypot(b.x - x, b.y - y) / b.r, b.id]).sort((a, b) => a[0] - b[0])[0];
  const id = p && p[0] < 1.45 ? p[1] : null, old = fingers.get(e.pointerId);
  if (down || (old !== undefined && old !== id)) { if (id && id !== old) tapped[id] = true; fingers.set(e.pointerId, id); }
  for (const k of ["l", "r", "hit", "jump", "throw", "heal"]) held[k] = false;
  for (const v of fingers.values()) if (v) held[v] = true;
}
let downUI = null;
cv.addEventListener("pointerdown", e => {
  e.preventDefault(); Sound.start(); cv.focus({ preventScroll: true });
  if (e.pointerType !== "mouse") touchUI = true;
  const [x, y] = toGame(e); downUI = ui.find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) || null;
  if (!downUI && touchUI) finger(e, true);
  else if (!downUI && (S.mode === "day" || S.mode === "fight") && !paused) tapped[e.button === 2 ? "throw" : "hit"] = true;
});
cv.addEventListener("pointermove", e => { if (fingers.has(e.pointerId)) finger(e, false); });
function lift(e) {
  if (fingers.has(e.pointerId)) { fingers.delete(e.pointerId); for (const k of ["l", "r", "hit", "jump", "throw", "heal"]) held[k] = false; for (const v of fingers.values()) if (v) held[v] = true; }
}
cv.addEventListener("pointerup", e => {
  lift(e); if (!downUI) return;
  const [x, y] = toGame(e), b = downUI; downUI = null;
  if (x >= b.x - 8 && x <= b.x + b.w + 8 && y >= b.y - 8 && y <= b.y + b.h + 8) { Sound.play("ui"); b.fn(); }
});
cv.addEventListener("pointercancel", lift);
cv.addEventListener("contextmenu", e => e.preventDefault());
document.addEventListener("touchmove", e => { if (e.target === cv) e.preventDefault(); }, { passive: false });
function button(t, x, y, w, h, fn, o = {}) {
  panel(x, y, w, h, ...(o.red ? [C.red, C.redL, C.redD] : [])); text(t, x + w / 2, y + h / 2 - 7, C.cream, 2, 1);
  ui.push({ x, y, w, h, fn, main: o.main });
}

/* ───── стан гри ───── */
const DAY = 105, CAP = 8, HEAL = 6, WORLD = 1440, DEPOT = 400, TREES = [520, 750, 980, 1210];
const SPOTS = [[.20, .31], [.37, .17], [.54, .10], [.68, .22], [.80, .34], [.11, .45], [.29, .48], [.46, .33], [.59, .40], [.74, .52], [.88, .47], [.40, .55]];
const S = { mode: "load", t: 0 };                     // t - час у поточному режимі
let hero, trees, apples, foes, shots, fx, bits, cam = 0, shake = 0, paused = false, hint = null, banner = null, boss = null, clock = 0, best = 0, target = 0;
try { best = +localStorage.getItem("apples_best") || 0; } catch (e) {}
function readTarget() { const m = /^#beat-(\d{2,7})$/.exec(location.hash); if (m) target = +m[1]; } // виклик друга з посилання
readTarget(); addEventListener("hashchange", readTarget);

function reset() {
  hero = { x: 300, y: 0, vy: 0, vx: 0, dir: 1, basket: [], combo: 0, act: null, at: 0, cool: 0, inv: 0, hp: 5, step: 0 };
  trees = TREES.map((x, i) => ({ x, i, ap: SPOTS.map(() => ({ kind: kind(i), grow: 1 })) }));
  apples = []; foes = []; shots = []; fx = []; bits = []; boss = null; cam = 0; shake = 0; hint = banner = null;
  Object.assign(S, { pts: 0, stock: 0, caught: 0, missed: 0, ko: 0, stolen: 0, maxCombo: 0, day: 0, spawn: 1, thief: 26, wave: 0, fightT: 0, seenThief: false, poured: false, newBest: false });
}
const kind = i => { const r = Math.random(), gold = .04 + .04 * i; return r < gold ? "gold" : r < gold + .12 ? "rot" : "red"; }; // що далі дерево, то більше золотих
function go(mode) { S.mode = mode; S.t = 0; for (const k in tapped) tapped[k] = false; }
function togglePause(v) {
  if (S.mode !== "day" && S.mode !== "fight") return;
  paused = v ?? !paused; Sound.pause(paused);
  for (const k in held) held[k] = false; fingers.clear();
}
document.addEventListener("visibilitychange", () => { if (document.hidden) { togglePause(true); Sound.pause(true); } else if (!paused) Sound.pause(false); });
addEventListener("blur", () => togglePause(true));

const pop = (t, x, y, col = C.yel, k = 2) => fx.push({ t, x, y, col, k, life: 1 });
function burst(x, y, n, cols, sp = 90) { for (let i = 0; i < n; i++) bits.push({ x, y, vx: rnd(-sp, sp), vy: rnd(-sp * 1.4, 0), life: rnd(.3, .7), c: pick(cols), s: Math.random() < .4 ? 3 : 2 }); }
const say = (t, time = 2.4, red = false) => { banner = { t, time, red }; };

/* ───── розмови ───── */
let talk = null;
function startTalk(lines, then) { talk = { lines, i: 0, then }; go("talk"); }
function nextTalk() { if (!talk || S.t < .25) return; Sound.play("ui"); S.t = 0; if (++talk.i >= talk.lines.length) { const f = talk.then; talk = null; f(); } }
function startGame() {
  reset(); Sound.music("day");
  startTalk([
    { who: "hero", name: "Герой", t: ["Яблука вже сипляться!", "Треба встигнути всі зловити."] },
    { who: "hero", name: "Герой", t: ["Повний кошик несу до ящиків.", "І гляди, щоб богомоли не вкрали!"] }
  ], () => { go("day"); hint = { t: "Лови яблука кошиком", until: () => S.caught >= 3 }; });
}
function endDay() {
  const left = hero.basket.reduce((a, k) => a + (k === "gold" ? 5 : k === "red" ? 1 : 0), 0);
  S.stock += left; hero.basket = []; hero.vx = 0; hero.act = null; S.stock0 = S.stock; S.pts0 = S.pts; S.ko0 = S.ko; hint = banner = null;
  startTalk([
    { who: "hero", name: "Герой", t: ["Сонце сідає. Яблук у ящиках: " + S.stock + ".", "Щось шелестить у кущах..."] },
    { who: "boss", name: "Афанасій", t: ["Х-х-ха! Дякую за врожай!", "Богомоли, забирайте все!"] },
    { who: "hero", name: "Герой", t: ["Ще чого! Яблуками їх, яблуками!"] }
  ], startFight);
}
function startFight() {
  hero = Object.assign(hero, { x: W * .3, y: 0, vy: 0, vx: 0, dir: 1, act: null, at: 0, inv: 1, hp: 5, basket: [] });
  apples = []; foes = []; shots = []; fx = []; bits = []; boss = null; cam = 0;
  S.stock = Math.max(S.stock0, 10); S.pts = S.pts0; S.ko = S.ko0; S.wave = 0; S.fightT = 0; S.gap = 1.2; S.queue = [];
  Sound.music("fight"); go("fight");
  hint = { t: touchUI ? "Бий палицею, кидай яблука" : "X - удар, C - кинути яблуко, E - лікування", until: () => S.t > 8 };
}

/* ───── герой ───── */
function act(name, time) { hero.act = name; hero.at = time; }
function moveHero(dt, min, max, speed) {
  const h = hero; h.cool -= dt; h.inv -= dt; h.at -= dt;
  if (h.act && h.at <= 0) { if (h.act === "fight") { act("swing", .16); swingHit(); } else h.act = null; }
  let v = 0;
  if (h.act !== "pour" && h.act !== "hurt") { v = (held.r ? 1 : 0) - (held.l ? 1 : 0); if (v) h.dir = v; }
  const slow = h.act === "fight" || h.act === "swing" ? .45 : 1;
  h.vx += (v * speed * slow - h.vx) * Math.min(1, dt * (h.act === "hurt" ? 3 : 14));
  h.x = clamp(h.x + h.vx * dt, min, max); h.step += Math.abs(h.vx) * dt / 17;
  if (tapped.jump && h.y === 0 && h.act !== "pour" && h.act !== "hurt") { h.vy = 335; Sound.play("jump"); }
  if (h.vy || h.y > 0) { h.vy -= 920 * dt; h.y += h.vy * dt; if (h.y <= 0) { h.y = 0; h.vy = 0; burst(h.x, GY, 4, ["#d8b070", "#b98a50"], 40); } }
  if (tapped.hit && h.cool <= 0 && !["pour", "hurt", "fight", "swing"].includes(h.act)) { act("fight", .1); h.cool = .42; Sound.play("swing"); }
}
function swingHit() {
  let any = false;
  for (const f of foes) {
    if (f.st === "ko") continue;
    const d = (f.x - hero.x) * hero.dir;
    if (d > -24 && d < 74 + f.hw && Math.abs(f.y || 0) < 90) { strike(f, 14, hero.dir); any = true; }
  }
  if (boss && boss.hit) { const d = (boss.x - hero.x) * hero.dir; if (d > -40 && d < 118) { hurtBoss(14, hero.x + hero.dir * 60, 280); any = true; } }
  if (any) { shake = Math.max(shake, 3); Sound.play("hit"); }
}
function heroPose() {
  const h = hero, f = S.mode === "fight", run = Math.abs(h.vx) > 25;
  if (h.act === "hurt") return "hurt"; if (h.act === "pour") return "pour";
  if (h.act === "fight" || h.act === "swing" || h.act === "throw") return h.act;
  if (S.mode === "won" || (boss && boss.st === "dead" && !run && !h.y)) return "win";
  if (h.y > 0) return f ? "jumpc" : h.basket.length ? "jumpb" : "run0";
  if (run) return (f ? "cr" : "run") + (Math.floor(h.step) % 6);
  return f ? "ready" : h.basket.length ? "full" : "stand";
}
function hurtHero(from) {
  const h = hero; if (h.inv > 0 || S.mode !== "fight") return;
  h.hp--; h.inv = 1.3; act("hurt", .4); h.vx = (h.x < from ? -1 : 1) * 260; shake = 7; Sound.play("hurt"); burst(h.x, GY - 60, 10, ["#fff", "#ec6050"], 120);
  if (h.hp <= 0) { go("lost"); h.act = "hurt"; h.at = 99; Sound.music(null); Sound.play("lose"); }
}

/* ───── день ───── */
const spot = (tr, k) => [tr.x + SPOTS[k][0] * 208 + 1, GY - 18 - 212 + SPOTS[k][1] * 212 + 19]; // центр x, низ y яблука
function updateDay(dt) {
  const h = hero, n = h.basket.length, p = S.day / DAY; S.day += dt;
  moveHero(dt, 24, WORLD - 24, 205 - n * 8);

  // яблука достигають і падають дедалі частіше
  S.spawn -= dt;
  if (S.spawn <= 0) {
    S.spawn = rnd(.8, 1.2) * (1.35 - .75 * p);
    const far = t => Math.abs(t.x + 104 - h.x), near = trees.slice().sort((a, b) => far(a) - far(b)), tr = Math.random() < .72 ? near[0] : near[1], ripe = tr.ap.map((a, k) => k).filter(k => tr.ap[k].grow >= 1);
    if (ripe.length) { const k = pick(ripe), a = tr.ap[k], [x, y] = spot(tr, k); apples.push({ x, y, vy: 0, kind: a.kind, st: "wob", t: .75 - .3 * p, gy: GY + rnd(-2, 8) }); a.grow = -rnd(4, 7) / 6; a.kind = kind(tr.i); }
  }
  for (const tr of trees) for (const a of tr.ap) if (a.grow < 1) a.grow = Math.min(1, a.grow + dt / 6);
  const rim = GY - 53 - h.y, bx = h.x + h.dir * 12;
  for (const a of apples) {
    a.t -= dt;
    if (a.st === "wob") { if (a.t <= 0) { a.st = "fall"; burst(a.x, a.y - 14, 3, ["#96c83c", "#60a032"], 30); } }
    else if (a.st === "fall") {
      a.vy += 430 * dt; const y0 = a.y; a.y += a.vy * dt;
      if (h.act !== "pour" && Math.abs(a.x - bx) < 27 && y0 - 6 <= rim + 8 && a.y >= rim - 2 && a.vy > 0 && !a.miss) catchApple(a);
      if (a.st === "fall" && a.y >= a.gy) {
        a.y = a.gy; S.missed++;
        if (a.kind === "rot" || Math.random() < .55) { a.st = "splat"; a.t = 1.6; Sound.play("splat"); burst(a.x, a.gy - 4, 7, a.kind === "rot" ? ["#7a522c", "#94703c"] : ["#de3c32", "#ffe4a0"], 70); }
        else { a.st = "lie"; a.t = 5; }
        if (a.kind !== "rot" && Math.abs(a.x - h.x) < 120) h.combo = 0;
      }
    } else if (a.st === "lie") {
      if (a.t <= 0) a.st = "gone";
      else if (Math.abs(a.x - h.x) < 26 && h.y < 8 && h.act !== "pour" && h.basket.length < CAP) { a.st = "gone"; h.basket.push(a.kind); S.pts += a.kind === "gold" ? 50 : 10; pop("+" + (a.kind === "gold" ? 50 : 10), a.x, GY - 40); Sound.play("catch"); }
    } else if (a.st === "splat" && a.t <= 0) a.st = "gone";
  }
  apples = apples.filter(a => a.st !== "gone");

  // пересипання в ящик
  if (n && h.y === 0 && Math.abs(h.x - DEPOT) < 62 && !h.act) { act("pour", .55); h.dir = h.x < DEPOT ? 1 : -1; h.pour = h.basket.slice(); Sound.play("pour"); }
  if (h.act === "pour" && h.pour && h.at < .22) {
    const a = h.pour.reduce((s, k) => s + (k === "gold" ? 5 : 1), 0); S.stock += a; S.pts += a * 5; h.pour = null; h.basket = []; S.poured = true;
    pop("+" + a, DEPOT, GY - 92, C.yel, 4); burst(DEPOT, GY - 60, 10, ["#de3c32", "#ffdc60"], 90);
  }

  // злодюжки
  S.thief -= dt;
  if (S.thief <= 0 && S.day < DAY - 6) { S.thief = 13 - 6 * p + rnd(0, 3); addThief(Math.random() < .75 ? WORLD + 40 : -50); if (p > .6 && Math.random() < .5) addThief(-90); }
  updateFoes(dt);
  cam += (clamp(h.x - W / 2 + h.dir * 46, 0, WORLD - W) - cam) * Math.min(1, dt * 5);
  if (n >= CAP && !(hint && hint.box)) hint = { t: "Кошик повний! Неси до ящика", box: true, until: () => !hero.basket.length };
  if (S.day >= DAY && h.act !== "pour" && h.y === 0) { for (const f of foes) if (f.carry && f.st !== "ko") f.x = -999; endDay(); }
}
function catchApple(a) {
  const h = hero;
  if (a.kind === "rot") { a.st = "gone"; h.combo = 0; const lost = h.basket.pop(); S.pts = Math.max(0, S.pts - 10); pop(lost ? "Гниле! -1" : "Фу, гниле!", h.x, GY - 150, "#c8a060"); Sound.play("rot"); burst(a.x, a.y, 8, ["#7a522c", "#94703c"], 80); return; }
  if (h.basket.length >= CAP) { a.miss = true; a.vy = -120; pop("Повний!", h.x, GY - 150, "#ff9a70"); Sound.play("full"); return; }
  a.st = "gone"; h.basket.push(a.kind); S.caught++; h.combo++; S.maxCombo = Math.max(S.maxCombo, h.combo);
  const m = 1 + Math.min(4, Math.floor(h.combo / 5)), v = (a.kind === "gold" ? 50 : 10) * m; S.pts += v;
  pop("+" + v, a.x, GY - 128, a.kind === "gold" ? "#ffd646" : C.yel, a.kind === "gold" ? 3 : 2); Sound.play(a.kind === "gold" ? "gold" : "catch", h.combo);
  if (h.combo % 5 === 0 && m > 1) say("Серія " + h.combo + "! Очки ×" + m, 1.4);
}

/* ───── богомоли ───── */
function addThief(x, speed = 1) { foes.push({ type: "thief", x, y: 0, dir: x < DEPOT ? 1 : -1, st: "run", t: 0, step: 0, hw: 22, h: 80, hp: 1, sp: rnd(88, 108) * speed, gy: GY + rnd(-6, 8), home: x }); }
function addBrown(x) { foes.push({ type: "brown", x, y: 0, dir: x < hero.x ? 1 : -1, st: "walk", t: 0, step: 0, hw: 24, h: 100, hp: 42, max: 42, sp: rnd(58, 76), gy: GY + rnd(-3, 7), flash: 0 }); }
function strike(f, dmg, dir) {
  f.hp -= dmg; f.flash = .12; burst(f.x, f.gy - 55, 6, ["#fff", "#ffec78"], 110);
  if (f.hp <= 0) {
    f.st = "ko"; f.vx = dir * 170; f.vy = 260; f.rot = 0; S.ko++; Sound.play("ko");
    const v = f.type === "thief" ? 30 : 80; S.pts += v; pop("+" + v, f.x, f.gy - 110);
    if (f.carry) { const c = f.carry; f.carry = 0; if (S.mode === "day") for (let i = 0; i < c; i++) apples.push({ x: clamp(f.x + rnd(-40, 40), 20, WORLD - 20), y: f.gy - 40, vy: -rnd(60, 160), kind: "red", st: "fall", t: 0, gy: GY + rnd(-2, 8), miss: true }); else { S.stock += c; pop("+" + c + " яблук", f.x, f.gy - 130, "#ff9a70"); } }
  } else if (f.type === "brown") { pop("-" + dmg, f.x + f.dir * 30, f.gy - 84); f.x += dir * 16; if (dmg >= 14 && f.st !== "slash") { f.st = "stun"; f.t = .28; } }
}
function updateFoes(dt) {
  const fight = S.mode === "fight", home = fight ? 78 : DEPOT;
  for (const f of foes) {
    f.t -= dt; f.flash -= dt;
    if (f.st === "ko") { f.x += f.vx * dt; f.vy -= 700 * dt; f.y += f.vy * dt; f.rot += dt * 9 * Math.sign(f.vx || 1); if (f.y < -160) f.dead = true; continue; }
    if (f.type === "thief") {
      if (f.st === "run") {
        f.dir = f.x < home ? 1 : -1; f.x += f.dir * f.sp * dt; f.step += dt * 7;
        if (Math.abs(f.x - home) < 16) { f.st = "grab"; f.t = .6; }
        if (!fight && !S.seenThief && f.x > cam - 10 && f.x < cam + W - 30) { S.seenThief = true; say("Крадуть яблука!", 2.6, true); hint = { t: touchUI ? "Бий злодюжок палицею" : "X - удар палицею", until: () => S.ko > 0 || !foes.length }; Sound.play("alarm"); }
      } else if (f.st === "grab") {
        if (f.t <= 0) { const c = Math.min(S.stock, fight ? 3 : 4); S.stock -= c; f.carry = c; f.st = "flee"; f.dir = fight ? 1 : f.home < 0 ? -1 : 1; if (c) { pop("-" + c, home, GY - 96, "#ff7050", 3); Sound.play("alarm"); S.stolen += c; } }
      } else { f.x += f.dir * f.sp * 1.25 * dt; f.step += dt * 9; if (f.x < -60 || f.x > (fight ? W : WORLD) + 60) f.dead = true; }
    } else {
      const d = hero.x - f.x;
      if (f.st === "walk") { f.dir = Math.sign(d) || 1; if (Math.abs(d) < 82) { f.st = "wind"; f.t = .6; Sound.play("warn"); } else if (!foes.some(o => o !== f && o.type === "brown" && o.st !== "ko" && Math.abs(o.x - hero.x) < Math.abs(d) && Math.abs(o.x - f.x) < 46 && Math.sign(o.x - f.x) === f.dir)) { f.x += f.dir * f.sp * dt; f.step += dt * 4; } }
      else if (f.st === "wind") { if (f.t <= 0) { f.st = "slash"; f.t = .24; f.x += f.dir * 14; Sound.play("swing"); if ((hero.x - f.x) * f.dir > -20 && (hero.x - f.x) * f.dir < 92 && hero.y < 34) hurtHero(f.x); } }
      else if (f.st === "slash") { if (f.t <= 0) { f.st = "rest"; f.t = .75; } }
      else if (f.t <= 0) f.st = "walk";
    }
  }
  foes = foes.filter(f => !f.dead);
}
function drawFoe(f) {
  const o = f.flash > 0 ? { white: true } : null, x = f.x - cam;
  if (f.st !== "ko") shadow(x, f.gy, f.type === "thief" ? 50 : 66);
  if (f.st === "ko") { spr(f.type === "thief" ? "thief0" : "brown0", x, f.gy - f.y, f.dir > 0, { rot: f.rot }); return; }
  if (f.type === "thief") { spr("thief" + ((f.carry ? 2 : 0) + (f.st === "grab" ? 1 : Math.floor(f.step) % 2)), x, f.gy, f.dir > 0, o); return; }
  const n = f.st === "wind" || f.st === "stun" ? "brown2" : f.st === "slash" ? "brown3" : "brown" + (f.st === "walk" ? Math.floor(f.step) % 2 : 0);
  spr(n, x + (f.st === "wind" ? rnd(-1, 1) : 0), f.gy, f.dir > 0, o);
  if (f.st === "wind") text("!", x, f.gy - 150, "#ff4632", 4, 1, "#fff", true);
  if (f.hp < f.max) bar(x - 22, f.gy - 128, 44, 7, f.hp / f.max, C.green, "#aaec78");
}

/* ───── вечір: хвилі та бос ───── */
const WAVES = [["thief", "brown", "thief"], ["brown", "thief", "brown", "thief", "brown"]];
function updateFight(dt) {
  const h = hero; S.fightT += dt; moveHero(dt, 22, W - 22, 200);
  const free = !h.act || h.act === "throw";
  if (tapped.throw && h.cool <= 0 && free) {
    if (S.stock > 0) { S.stock--; h.cool = .3; act("throw", .16); shots.push({ x: h.x + h.dir * 30, y: GY - 66 - h.y, vx: h.dir * 440, vy: -70, own: true, rot: 0 }); Sound.play("throw"); }
    else { pop("Яблук нема!", h.x, GY - 150, "#ff9a70"); h.cool = .3; Sound.play("full"); }
  }
  if (tapped.heal && h.hp < 5 && h.hp > 0 && S.stock >= HEAL) { S.stock -= HEAL; h.hp++; pop("+ здоров'я", h.x, GY - 150, "#ff8c82"); Sound.play("heal"); burst(h.x, GY - 70, 10, ["#ff8c82", "#de2c34"], 80); }

  for (const s of shots) {
    s.vy += 400 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.own) {
      const f = foes.find(f => f.st !== "ko" && Math.abs(f.x - s.x) < f.hw + 10 && s.y > f.gy - f.h - 12);
      if (f) { s.dead = true; strike(f, 10, Math.sign(s.vx)); Sound.play("hit"); burst(s.x, s.y, 6, ["#de3c32", "#ffe4a0"], 90); }
      else if (boss && boss.hit && Math.abs(boss.x - s.x) < 42 && s.y > GY - 200) { s.dead = true; hurtBoss(6, s.x, s.y); burst(s.x, s.y, 6, ["#de3c32", "#ffe4a0"], 90); }
    } else if (Math.abs(s.x - h.x) < 22 && s.y > GY - 104 - h.y && s.y < GY - h.y && h.inv <= 0) { s.dead = true; hurtHero(s.x); }
    if (s.y > GY + 2) { s.dead = true; burst(s.x, GY, 6, ["#de3c32", "#ffe4a0"], 70); Sound.play("splat"); }
    if (s.x < -20 || s.x > W + 20) s.dead = true;
  }
  shots = shots.filter(s => !s.dead);
  updateFoes(dt);
  if (S.mode !== "fight") return;

  // хвилі ворогів
  if (!boss) {
    S.gap -= dt;
    if (S.queue.length) { if (S.gap <= 0) { const t = S.queue.shift(); t === "thief" ? addThief(W + 40, 1.05) : addBrown(W + 40); S.gap = 1.9; } }
    else if (!foes.length && S.gap <= 0) {
      if (S.wave < WAVES.length) { S.queue = WAVES[S.wave].slice(); S.wave++; S.gap = 1; say("Хвиля " + S.wave, 1.8, true); Sound.play("alarm"); }
      else { boss = { x: W + 90, y: 0, dir: -1, hp: 460, max: 460, st: "enter", t: 0, flash: 0, hit: false, n: 0, calls: 0, step: 0 }; say("Афанасій!", 2.4, true); Sound.play("roar"); shake = 6; }
    }
  } else updateBoss(dt);
}
function hurtBoss(d, x, y) {
  const b = boss; if (b.st === "dead") return;
  if (b.st === "dizzy") d = R(d * 1.9);
  b.hp -= d; b.flash = .09; S.pts += d; pop("-" + d, x + rnd(-10, 10), y - 40, b.st === "dizzy" ? "#ffd646" : C.yel, b.st === "dizzy" ? 3 : 2); burst(x, y, 5, ["#fff", "#ffec78"], 100); Sound.play("hit");
  if (b.hp <= 0) { b.hp = 0; b.st = "dead"; b.t = 3.4; b.hit = false; b.y = 0; S.pts += 500; shake = 10; shots = []; Sound.music(null); Sound.play("slam"); for (const f of foes) if (f.st !== "ko") strike(f, 999, 1); }
}
function bossDo(st, t) { boss.st = st; boss.t = t; }
function updateBoss(dt) {
  const b = boss, h = hero, d = h.x - b.x; b.t -= dt; b.flash -= dt; b.step += dt;
  const rage = b.hp < b.max * .45, face = () => { b.dir = Math.sign(h.x - b.x) || -1; };
  switch (b.st) {
    case "enter": b.x -= 70 * dt; if (b.x < W - 110) { b.hit = true; bossDo("walk", 1); } break;
    case "walk": {
      face(); if (Math.abs(d) > 120) b.x += b.dir * (rage ? 74 : 56) * dt;
      if (b.calls < 2 && b.hp < b.max * (b.calls ? .33 : .66)) { b.calls++; bossDo("call", .9); say("До мене, злодюжки!", 1.8, true); Sound.play("roar"); addThief(W + 40, 1.1); addThief(W + 120, 1.1); break; }
      if (b.t <= 0) {
        b.n++;
        if (Math.abs(d) < 175 && b.n % 3 !== 0) { bossDo("wind", rage ? .62 : .8); Sound.play("warn"); }
        else if (b.n % 2) { bossDo("aim", .6); Sound.play("warn"); }
        else { bossDo("crouch", .45); Sound.play("warn"); }
      }
      break;
    }
    case "call": if (b.t <= 0) bossDo("walk", .8); break;
    case "wind": if (b.t <= 0) { bossDo("slash", .3); Sound.play("swing"); shake = 5; if (d * b.dir > -46 && d * b.dir < 168 && h.y < 40) hurtHero(b.x); } break;
    case "slash": if (b.t <= 0) bossDo("dizzy", rage ? 1.15 : 1.5); break;
    case "aim": if (b.t <= 0) {                        // кидає недогризки по дузі
        const N = rage ? 5 : 3; for (let i = 0; i < N; i++) { const T = 1 + i * .16, tx = clamp(h.x + (i - (N - 1) / 2) * 74, 20, W - 20), y0 = GY - 170; shots.push({ x: b.x, y: y0, vx: (tx - b.x) / T, vy: (GY - 20 - y0 - 200 * T * T) / T, rot: 0, mark: tx }); }
        Sound.play("throw"); bossDo("walk", rage ? 1.1 : 1.5); } break;
    case "crouch": if (b.t <= 0) { bossDo("up", .5); b.hit = false; Sound.play("jump"); } break;
    case "up": b.y += 780 * dt; if (b.t <= 0) { bossDo("hover", rage ? .85 : 1.1); b.tx = h.x; } break;
    case "hover": b.y = 420; if (b.t > .32) b.tx += clamp(h.x - b.tx, -230 * dt, 230 * dt); b.x = b.tx = clamp(b.tx, 60, W - 60); if (b.t <= 0) bossDo("down", 9); break;
    case "down": b.y -= 1300 * dt; if (b.y <= 0) { b.y = 0; b.hit = true; shake = 11; Sound.play("slam"); burst(b.x, GY, 22, ["#d8b070", "#b98a50", "#fff"], 190); if (Math.abs(h.x - b.x) < 62 || (Math.abs(h.x - b.x) < 128 && h.y < 12)) hurtHero(b.x); face(); bossDo("dizzy", rage ? 1.3 : 1.7); } break;
    case "dizzy": if (b.t <= 0) { face(); bossDo("walk", rage ? .7 : 1.1); } break;
    case "dead": if (Math.random() < dt * 16) bits.push({ x: rnd(20, W - 20), y: -10, vx: rnd(-10, 10), vy: rnd(60, 120), life: 3, c: "apple", s: 0 }); if (b.t <= 0) finish(); break;
  }
}
function drawBoss() {
  const b = boss, x = b.x, y = GY - b.y, fl = b.dir > 0, o = b.flash > 0 ? { white: true } : null;
  if (b.st === "wind" && Math.floor(b.t * 12) % 2) { g.globalAlpha = .5; rect(b.dir > 0 ? x - 30 : x - 168, GY - 4, 198, 12, "#ff3a28"); g.globalAlpha = 1; }
  if (b.st === "hover" || b.st === "down" || b.st === "up") {
    const near = b.st === "down" ? 1 : b.st === "hover" ? 1 - b.t : .3; shadow(x, GY, 60 + 100 * near, .25 + .35 * near);
    if (b.st === "hover" && b.t < .36) { g.globalAlpha = .45; rect(x - 128, GY - 3, 256, 9, "#ff3a28"); g.globalAlpha = 1; }
  } else shadow(x, GY, b.st === "dead" ? 170 : 130, .35);
  let n = "boss";
  if (b.st === "wind" || b.st === "aim" || b.st === "call") n = "boss_w"; else if (b.st === "slash") n = "boss_s"; else if (b.st === "dizzy") n = "boss_d"; else if (b.st === "up" || b.st === "hover" || b.st === "down") n = "boss_j"; else if (b.st === "dead") n = "boss_x";
  const walk = b.st === "walk" || b.st === "enter", dx = n === "boss_w" ? rnd(-1, 1) : walk ? Math.sin(b.step * 9) * 2 : n === "boss_d" ? Math.sin(b.step * 6) * 4 : 0;
  spr(n, x + dx + (n === "boss_s" ? b.dir * 40 : 0), y + (b.st === "crouch" ? 8 : 0) - (walk ? Math.abs(Math.sin(b.step * 9)) * 3 : 0), fl, o);
  if (b.st === "wind" || b.st === "aim" || b.st === "crouch") text("!", x, y - 262 + 20, "#ff4632", 4, 1, "#fff", true);
  if (b.st === "dizzy") text("Бий!", x, y - 246, C.yel, 2, 1, C.dark, true);
}
function finish() {
  const B = [["Набрано очок", S.pts], ["Врятовані яблука", S.stock * 10], ["Здоров'я", hero.hp * 100], ["За швидкість", Math.max(0, R((150 - S.fightT) * 5))]];
  S.lines = B; S.score = B.reduce((a, l) => a + l[1], 0); hero.act = null; done("won"); Sound.play("win");
}
function done(mode) {
  if (S.score > best) { best = S.score; S.newBest = true; try { localStorage.setItem("apples_best", best); } catch (e) {} }
  go(mode);
}

/* ───── малювання світу ───── */
function tile(im, sx, sy, h, y, off) {                // фон, що повторюється дзеркально без шва
  const w = 640; let k = Math.floor(off / w);
  for (let x = k * w - off; x < W; x += w, k++) {
    if (k & 1) { g.save(); g.translate(R(x) + w, 0); g.scale(-1, 1); g.drawImage(im, 0, sy, w, h, 0, y, w, h); g.restore(); } else g.drawImage(im, 0, sy, w, h, R(x), y, w, h);
  }
}
function drawDayWorld() {
  tile(IMG.day, 0, 0, 233, 0, cam * .45 + 90); tile(IMG.day, 0, 233, 127, 233, cam + 90);
  if (cam < 280) spr("house", 6 + 129 - cam, GY - 20);
  for (const tr of trees) {
    const x = tr.x - cam; if (x < -215 || x > W + 10) continue;
    shadow(x + 104, GY - 19, 150, .28); spr("tree", x + 104, GY - 18);
    tr.ap.forEach((a, k) => { if (a.grow < .15) return; const [ax, ay] = spot(tr, k), s = ATLAS["ap_" + a.kind], q = a.grow >= 1 ? 1 : .4 + .5 * a.grow; if (q === 1) spr("ap_" + a.kind, ax - cam, ay); else g.drawImage(IMG.sprites, s[0], s[1], s[2], s[3], R(ax - cam - s[2] * q / 2), R(ay - s[3]), R(s[2] * q), R(s[3] * q)); });
  }
  drawCrates(DEPOT - cam, S.stock, [[0, 0], [-78, 0], [78, 0], [-39, 1], [39, 1], [0, 2]], 20);
}
function drawCrates(x, stock, pos, cap) {
  const n = Math.min(pos.length, Math.floor(stock / cap) + 1);
  for (let i = 0; i < n; i++) { const f = stock - i * cap, [dx, r] = pos[i]; if (r && f <= 0) break; if (!r) shadow(x + dx, GY - 3, 80, .25); spr(f >= cap ? "crate2" : f > 0 ? "crate1" : "crate0", x + dx, GY - 4 - r * 51); }
}
function drawApples(front) {
  for (const a of apples) {
    const x = a.x - cam; if (x < -20 || x > W + 20) continue;
    const air = a.st === "wob" || a.st === "fall"; if (air !== front) continue;
    if (air) {
      const q = clamp((a.y - 90) / (a.gy - 90), 0, 1); shadow(x, a.gy, 9 + 14 * q, .18 + .3 * q);
      if (a.st === "fall" && a.vy > 60) { g.fillStyle = a.kind === "gold" ? "#fff6c8" : "rgba(255,255,255,.75)"; for (const [dx, l] of [[-7, 9], [0, 15], [7, 9]]) g.fillRect(R(x + dx), R(a.y - 24 - l), 1, l); }
      spr("ap_" + a.kind, x + (a.st === "wob" ? Math.sin(a.t * 60) * 2 : 0), a.y);
    } else if (a.st === "lie") { if (a.t > 1.4 || Math.floor(a.t * 9) % 2) spr("ap_" + a.kind, x, a.gy); }
    else { const c = a.kind === "rot" ? ["#7a522c", "#b89a60"] : ["#c42828", "#ffe4a0"]; g.globalAlpha = Math.min(1, a.t * 2); g.fillStyle = C.dark; g.beginPath(); g.ellipse(R(x), a.gy - 3, 13, 4, 0, 0, 7); g.fill(); g.fillStyle = c[0]; g.beginPath(); g.ellipse(R(x), a.gy - 4, 11, 3, 0, 0, 7); g.fill(); rect(x - 4, a.gy - 5, 8, 2, c[1]); g.globalAlpha = 1; }
  }
}
function drawHero() {
  const h = hero, x = h.x - cam, y = GY - h.y, p = heroPose();
  shadow(x, GY, h.y ? 40 : 54);
  if (S.mode === "fight" && h.inv > 0 && h.act !== "hurt" && Math.floor(h.inv * 14) % 2) return;
  if (S.mode !== "fight" && h.basket.length && /^run|catch/.test(p)) h.basket.slice(-3).forEach((k, i, a) => crop("ap_" + k, 0, 0, ATLAS["ap_" + k][2], 13, x + h.dir * 12 - 8 + (i - (a.length - 1) / 2) * 11, y - 63 - (i % 2) * 2));
  spr(p, x, y, h.dir < 0);
}
function drawFx(dt) {
  for (const b of bits) { b.life -= dt; b.vy += (b.c === "apple" ? 40 : 330) * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.c === "apple") spr("ap_red", b.x, b.y); else rect(b.x - cam, b.y, b.s, b.s, b.c); }
  bits = bits.filter(b => b.life > 0 && b.y < H + 20);
  for (const f of fx) { f.life -= dt * 1.1; f.y -= 34 * dt; if (f.life < .3) g.globalAlpha = Math.max(0, f.life / .3); text(f.t, f.x - cam, f.y, f.col, f.k, 1, C.dark, true); g.globalAlpha = 1; }
  fx = fx.filter(f => f.life > 0);
}

/* ───── написи й меню ───── */
function hudCommon() {
  text(S.pts, W / 2 + 14, 13, C.cream, 3, 1, C.dark, true);
  if (target) text("Ціль " + target, W / 2 + 14, 40, S.pts >= target ? "#aaec78" : "#ffdc9a", 1, 1, C.dark, true);
  panel(W - 34, 8, 26, 26); rect(W - 26, 15, 4, 12, C.cream); rect(W - 19, 15, 4, 12, C.cream);
  ui.push({ x: W - 46, y: 0, w: 46, h: 46, fn: () => togglePause(true) });
}
function hudDay() {
  const n = hero.basket.length, t = "Кошик " + n + "/" + CAP, w = textW(t.toUpperCase()) * 2 + 38;
  panel(8, 8, w, 26, ...(n >= CAP ? [C.red, C.redL, C.redD] : [])); spr("ap_red", 22, 30); text(t, 36, 14);
  const u = "Ящик " + S.stock; panel(14 + w, 8, textW(u.toUpperCase()) * 2 + 16, 26); text(u, 22 + w, 14);
  panel(W - 128, 8, 88, 26); bar(W - 121, 14, 74, 14, S.day / DAY, "#ffbe3c", "#ffe68c");
  hudCommon();
  for (const f of foes) if (f.st === "run" || f.st === "grab" || (f.st === "flee" && f.carry)) { const x = f.x - cam; if (x < -20 || x > W + 20) { const l = x < 0; panel(l ? 6 : W - 34, 196, 28, 34, C.red, C.redL, C.redD); text(l ? "←" : "→", l ? 20 : W - 20, 206, C.cream, 2, 1); break; } }
  if (hint && hint.box) { const x = DEPOT - cam; if (x < 0) { panel(6, 150, 40, 34); text("←", 26, 160, C.yel, 2, 1); } else text("↓", x, GY - 128 + Math.sin(clock * 8) * 4, C.yel, 3, 1, C.dark, true); }
}
function hudFight() {
  panel(8, 8, 100, 26, C.wine, C.wineL, C.wineD); for (let i = 0; i < 5; i++) heart(16 + i * 17, 15, i < hero.hp);
  const t = String(S.stock); panel(114, 8, textW(t) * 2 + 40, 26, C.wine, C.wineL, C.wineD); spr("ap_red", 128, 30); text(t, 142, 14, S.stock ? C.cream : "#ff9a70");
  hudCommon();
  if (boss && boss.st !== "enter") { const w = Math.min(300, W - 260); panel(W / 2 - w / 2 + 14, 50, w, 24, C.wine, C.wineL, C.wineD); bar(W / 2 - w / 2 + 22, 56, w - 16, 12, boss.hp / boss.max, C.green, "#aaec78"); }
}
function drawPads() {
  for (const b of pads()) {
    const on = held[b.id]; g.globalAlpha = on ? .85 : .5; g.fillStyle = b.id === "hit" ? "#c8322c" : b.id === "heal" ? "#7a2038" : "#281e28"; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill();
    g.globalAlpha = .9; g.strokeStyle = "#fff"; g.lineWidth = 2; g.stroke(); g.fillStyle = "#fff"; const { x, y } = b; g.beginPath();
    if (b.id === "l") { g.moveTo(x - 13, y); g.lineTo(x + 8, y - 15); g.lineTo(x + 8, y + 15); g.fill(); }
    if (b.id === "r") { g.moveTo(x + 13, y); g.lineTo(x - 8, y - 15); g.lineTo(x - 8, y + 15); g.fill(); }
    if (b.id === "jump") { g.moveTo(x, y - 13); g.lineTo(x - 15, y + 8); g.lineTo(x + 15, y + 8); g.fill(); }
    if (b.id === "throw") spr("ap_red", x, y + 10);
    if (b.id === "heal") { heart(x - 6, y - 12, true); text(HEAL, x, y + 4, C.cream, 1, 1); }
    if (b.id === "hit") { g.save(); g.translate(x, y); g.rotate(-.8); g.fillStyle = "#fff"; g.fillRect(-20, -3, 16, 6); g.fillRect(-6, -5, 26, 10); g.restore(); }
    g.globalAlpha = 1;
  }
}
function drawHint() {
  if (banner) { const w = textW(banner.t.toUpperCase()) * 2 + 34, y = S.mode === "fight" ? 84 : 48; panel(W / 2 - w / 2, y, w, 32, ...(banner.red ? [C.red, C.redL, C.redD] : [])); text(banner.t, W / 2, y + 9, C.cream, 2, 1); return; }
  if (hint) { if (hint.until()) { hint = null; return; } const w = textW(hint.t.toUpperCase()) * 2 + 28, y = S.mode === "fight" ? 84 : 48; g.globalAlpha = .82; rect(W / 2 - w / 2, y, w, 28, C.dark); g.globalAlpha = 1; text(hint.t, W / 2, y + 7, C.yel, 2, 1); }
}
function drawTalk() {
  const l = talk.lines[talk.i], b = l.who === "boss"; panel(10, 8, W - 20, 102, "#fff0d0", "#fffcec", "#debe8c");
  panel(17, 14, 92, 90, b ? "#a03c50" : "#7ebedc", b ? "#c85a64" : "#aadcf0", b ? "#64203c" : "#5a96be");
  if (b) crop("boss", 28, 0, 88, 86, 19, 16); else { const a = ATLAS.portrait_s, o = (a[2] - 88) / 2 | 0; crop("portrait_s", o, 0, 88, 86, 19, 16); }
  text(l.name, 122, 22, "#ba3c28", 2, 0, null);
  const shown = Math.floor(S.t * 48); let n = 0;
  l.t.forEach((s, i) => { text(s.slice(0, Math.max(0, shown - n)), 122, 50 + i * 24, "#402820", 2, 0, null); n += s.length; });
  if (Math.floor(clock * 2.5) % 2) { g.fillStyle = "#ba3c28"; for (let k = 0; k < 7; k++) g.fillRect(W - 40 + k, 88 + k, 14 - 2 * k, 1); }
  ui.push({ x: 0, y: 0, w: W, h: H, fn: nextTalk, main: true });
}
function dim(a) { g.globalAlpha = a; rect(0, 0, W, H, "#1d1418"); g.globalAlpha = 1; }
function soundButton(x, y) { button(Sound.on ? "Звук: так" : "Звук: ні", x, y, 136, 34, () => Sound.toggle()); }
function drawTitle() {
  drawDayWorld(); shadow(W * .27, GY, 54); spr("stand", W * .27, GY);
  spr("thief" + (Math.floor(clock * 2) % 2), W - 60, GY + 2);
  g.globalAlpha = .28; rect(0, 0, W, H, "#1d1418"); g.globalAlpha = 1;
  const y = 40 + Math.sin(clock * 1.6) * 2, k = W < 600 ? 6 : 7; text("Яблука", W / 2, y, "#ff5a46", k, 1, C.dark, true); text("проти богомолів", W / 2, y + k * 7 + 16, "#c8f078", k > 6 ? 4 : 3, 1, C.dark, true);
  if (target) { const t = "Виклик! Побий рахунок " + target, w = textW(t.toUpperCase()) * 2 + 32; panel(W / 2 - w / 2, 152, w, 32, C.red, C.redL, C.redD); text(t, W / 2, 161, C.cream, 2, 1); }
  else if (best) text("Рекорд " + best, W / 2, 160, C.yel, 2, 1, C.dark, true);
  button("Грати", W / 2 - 90, 190, 180, 48, startGame, { red: true, main: true }); soundButton(W / 2 - 68, 248);
  const keys = touchUI ? "Кнопки з'являться на екрані" : "← → рух    Пробіл - стрибок    X - удар"; const w = textW(keys.toUpperCase()) * 2 + 24; g.globalAlpha = .82; rect(W / 2 - w / 2, 334, w, 24, C.dark); g.globalAlpha = 1; text(keys, W / 2, 339, C.cream, 2, 1);
}
const RANKS = [[0, "Садовий початківець"], [1500, "Ловець яблук"], [2600, "Господар саду"], [3800, "Яблучний барон"], [5200, "Гроза богомолів"]];
function drawEnd() {
  const won = S.mode === "won"; dim(Math.min(.62, S.t)); if (S.t < .5) return;
  const w = 420, x = W / 2 - w / 2; panel(x, 26, w, 304, "#fff0d0", "#fffcec", "#debe8c");
  text(won ? "Перемога!" : "Афанасій переміг...", W / 2, 42, won ? "#3c8c28" : "#ba3c28", won ? 4 : 3, 1, null);
  let y = 84;
  if (won) { S.lines.forEach((l, i) => { if (S.t > .7 + i * .35) { text(l[0], x + 26, y + i * 20, "#6e4632", 2, 0, null); text("+" + l[1], x + w - 26, y + i * 20, "#402820", 2, 2, null); } }); y += 86; }
  else { text("Зловлено яблук: " + S.caught, W / 2, y + 4, "#6e4632", 2, 1, null); text("Прогнано богомолів: " + S.ko, W / 2, y + 28, "#6e4632", 2, 1, null); y += 58; }
  if (S.t < (won ? 2.1 : .6)) return;
  text(S.score, W / 2, y + 2, "#ba3c28", 5, 1, null); y += 46;
  const rank = RANKS.filter(r => S.score >= r[0]).pop()[1], beat = target && S.score > target;
  text(target ? (beat ? "Виклик виконано!" : "До цілі ще " + (target - S.score + 1)) : S.newBest ? "Новий рекорд!" : rank, W / 2, y, beat || S.newBest ? "#3c8c28" : "#6e4632", 2, 1, null);
  const by = 236;
  button("Кинути виклик", x + 22, by, 196, 38, share, { red: true }); button("Ще раз", x + 232, by, 166, 38, startGame, { main: won && S.t > 2.8 });
  if (!won) button("Повторити бій", x + 22, by + 46, 196, 36, startFight, { main: S.t > 1.6 });
  button("Меню", x + (won ? 127 : 232), by + 46, 166, 36, () => { reset(); Sound.music("day"); go("title"); });
}

/* ───── виклик другові ───── */
const LINK = "https://atom1kkkk.github.io/apples/";   // адреса, за якою живе гра
function share() {
  const t = `Мій рахунок у грі «Яблука проти богомолів»: ${S.score}! Поб'єш? ${LINK}#beat-${S.score}`;
  const show = () => { document.getElementById("shareText").value = t; document.getElementById("share").classList.add("on"); document.getElementById("shareText").select(); };
  const copy = () => { try { navigator.clipboard.writeText(t).then(() => say("Скопійовано! Надішли другові", 2.6), show); } catch (e) { show(); } };
  if (touchDevice && navigator.share) navigator.share({ text: t }).catch(e => { if (e.name !== "AbortError") copy(); }); else copy();
}
document.getElementById("shareClose").onclick = () => document.getElementById("share").classList.remove("on");

/* ───── головний цикл ───── */
function update(dt) {
  S.t += dt; shake = Math.max(0, shake - dt * 26); if (banner && (banner.time -= dt) <= 0) banner = null;
  if (S.mode === "day") updateDay(dt);
  else if (S.mode === "fight") updateFight(dt);
  else if (S.mode === "lost") { hero.at = 9; if (S.score == null || S.t < dt * 1.5) { S.score = S.pts + S.stock * 2; S.newBest = false; done("lost"); S.t = dt * 2; } }
  for (const k in tapped) tapped[k] = false;
}
function draw(dt) {
  ui = []; g.save();
  if (shake > .5) g.translate(R(rnd(-shake, shake) * .6), R(rnd(-shake, shake) * .4));
  if (S.mode === "title") drawTitle();
  else if (S.mode === "day" || (S.mode === "talk" && !S.fightT && S.day < DAY)) {
    drawDayWorld(); drawApples(false); foes.forEach(drawFoe); drawHero(); drawApples(true); drawFx(dt);
    const p = S.day / DAY; if (p > .6) { g.globalAlpha = (p - .6) * .6; rect(0, 0, W, H, "#ff7828"); g.globalAlpha = 1; }
    if (S.mode === "day") { hudDay(); drawHint(); }
  } else if (S.mode !== "load") {
    tile(IMG.dusk, 0, 0, H, 0, 0); cam = 0; drawCrates(50, S.stock, [[0, 0], [62, 0], [31, 1]], 24);
    if (S.mode === "talk") hero.x = W * .3, hero.dir = 1;
    if (boss) drawBoss(); foes.forEach(drawFoe); drawHero();
    for (const s of shots) { if (s.mark) { g.globalAlpha = .5; g.strokeStyle = "#ff3a28"; g.lineWidth = 2; g.beginPath(); g.ellipse(R(s.mark), GY + 1, 15, 4, 0, 0, 7); g.stroke(); g.globalAlpha = 1; } s.rot += dt * 11; spr(s.own ? "ap_red" : "ap_rot", s.x, s.y + 9, false, { rot: s.rot }); }
    drawFx(dt); if (S.mode === "fight") { hudFight(); drawHint(); }
  }
  g.restore();
  if (S.mode === "talk") drawTalk();
  drawPads();
  if (S.mode === "won" || S.mode === "lost") { drawEnd(); if (banner) drawHint(); }
  if (paused) {
    ui = []; dim(.6); text("Пауза", W / 2, 78, C.cream, 5, 1); button("Грати далі", W / 2 - 100, 140, 200, 44, () => togglePause(false), { red: true, main: true }); soundButton(W / 2 - 68, 194); button("У меню", W / 2 - 68, 238, 136, 34, () => { paused = false; Sound.pause(false); reset(); go("title"); });
  }
}
let last = 0, acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; clock += dt;
  if (!paused) { acc += dt; while (acc >= 1 / 60) { update(1 / 60); acc -= 1 / 60; } }
  draw(paused ? 0 : dt);
}
function load(name) { return new Promise((ok, no) => { const i = new Image(); i.onload = () => { IMG[name] = i; ok(); }; i.onerror = no; i.src = name + ".png"; }); }
addEventListener("resize", resize); resize();
rect(0, 0, W, H, "#1d1418"); text("Завантаження...", W / 2, 170, C.cream, 2, 1);
Promise.all(["sprites", "day", "dusk"].map(load)).then(() => {
  WHITE = document.createElement("canvas"); WHITE.width = IMG.sprites.width; WHITE.height = IMG.sprites.height;
  const q = WHITE.getContext("2d"); q.drawImage(IMG.sprites, 0, 0); q.globalCompositeOperation = "source-in"; q.fillStyle = "#fff"; q.fillRect(0, 0, WHITE.width, WHITE.height);
  reset(); go("title"); Sound.music("day"); requestAnimationFrame(frame);
}, () => { rect(0, 0, W, H, "#1d1418"); text("Не вдалося завантажити. Онови сторінку", W / 2, 170, C.cream, 2, 1); });
