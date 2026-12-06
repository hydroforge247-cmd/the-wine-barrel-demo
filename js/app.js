/* The Wine Barrel: one scroll loop, one loader that waits for everything. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = t => t * t * (3 - 2 * t);
const isPhone = matchMedia('(max-width: 1023px)').matches || matchMedia('(pointer: coarse)').matches;
const DPR = Math.min(window.devicePixelRatio || 1, 2);
const WA = '27797117059';

/* ---------------- loader: brand burnt into a barrel head ---------------- */
const tasks = [];
const track = p => { tasks.push(p.catch(() => {})); return p; };
let done = 0;
const lnum = $('#ldNum');

const burn = (() => {
  const cv = $('#ldHead'), ctx = cv.getContext('2d');
  let S, R, head, txt, order, ember, img, tW, tH, tX, tY, shown = 0, target = 0, smoke = [], last = performance.now(), alive = true;
  function size() {
    const css = Math.min(innerWidth * 0.86, innerHeight * 0.62, 560);
    cv.style.width = cv.style.height = css + 'px';
    S = Math.round(css * DPR); cv.width = cv.height = S; R = S * 0.47;
    paintHead(); buildText();
  }
  function hash(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
  function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  function paintHead() {
    head = document.createElement('canvas'); head.width = head.height = S; const g = head.getContext('2d'); const c = S / 2;
    // boards of the head: oak with grain running across
    const W = 260, H = 260, id = g.createImageData(W, H), d = id.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const board = Math.floor(y / (H / 5));
      const n = vnoise(x * 0.02 + board * 7, y * 0.35) * 0.6 + vnoise(x * 0.09, y * 1.2) * 0.4;
      const grain = Math.pow(Math.abs(Math.sin((y * 0.9 + n * 9 + board * 3) )), 6); // fine rings across the board
      const seam = Math.abs((y % (H / 5)) - 0.5) < 1 ? 1 : 0;
      let r = 168 - n * 38 - grain * 26, gg = 118 - n * 30 - grain * 20, b = 72 - n * 22 - grain * 14;
      if (seam) { r *= .45; gg *= .45; b *= .45; }
      const i = (y * W + x) * 4; d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
    }
    const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; tmp.getContext('2d').putImageData(id, 0, 0);
    g.save(); g.beginPath(); g.arc(c, c, R, 0, Math.PI * 2); g.clip();
    g.imageSmoothingQuality = 'high'; g.drawImage(tmp, c - R, c - R, R * 2, R * 2);
    // raking light from top-left, toasted edge, vignette
    let lg = g.createRadialGradient(c - R * .45, c - R * .55, R * .1, c, c, R * 1.25);
    lg.addColorStop(0, 'rgba(255,226,170,.34)'); lg.addColorStop(.55, 'rgba(255,200,140,0)'); lg.addColorStop(1, 'rgba(20,10,4,.55)');
    g.fillStyle = lg; g.fillRect(0, 0, S, S);
    const eg = g.createRadialGradient(c, c, R * .78, c, c, R); eg.addColorStop(0, 'rgba(40,20,8,0)'); eg.addColorStop(1, 'rgba(40,20,8,.6)');
    g.fillStyle = eg; g.fillRect(0, 0, S, S); g.restore();
    // chime: iron hoop rim with rivets
    g.lineWidth = R * 0.075; const ig = g.createLinearGradient(0, c - R, 0, c + R);
    ig.addColorStop(0, '#77706a'); ig.addColorStop(.45, '#34302c'); ig.addColorStop(1, '#151412');
    g.strokeStyle = ig; g.beginPath(); g.arc(c, c, R * 0.995, 0, Math.PI * 2); g.stroke();
    g.lineWidth = R * 0.012; g.strokeStyle = 'rgba(255,236,200,.22)'; g.beginPath(); g.arc(c, c, R * 0.958, Math.PI * 1.05, Math.PI * 1.75); g.stroke();
    for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2, x = c + Math.cos(a) * R * 0.995, y = c + Math.sin(a) * R * 0.995;
      const rg = g.createRadialGradient(x - R * .006, y - R * .006, 0, x, y, R * .018); rg.addColorStop(0, '#bdb5a8'); rg.addColorStop(1, '#2a2622');
      g.fillStyle = rg; g.beginPath(); g.arc(x, y, R * .016, 0, Math.PI * 2); g.fill(); }
    // film grain
    const gr = g.getImageData(0, 0, S, S), gd = gr.data;
    for (let i = 0; i < gd.length; i += 4) { if (!gd[i + 3]) continue; const n = (Math.random() - .5) * 14; gd[i] += n; gd[i + 1] += n; gd[i + 2] += n; }
    g.putImageData(gr, 0, 0);
  }
  function buildText() {
    tW = Math.round(R * 1.56); tH = Math.round(R * 0.9); tX = Math.round(S / 2 - tW / 2); tY = Math.round(S / 2 - tH / 2);
    const t = document.createElement('canvas'); t.width = tW; t.height = tH; const g = t.getContext('2d');
    g.fillStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `${Math.round(tH * 0.14)}px Marcellus, serif`; g.fillText('T H E', tW / 2, tH * 0.16);
    g.font = `${Math.round(tH * 0.27)}px Marcellus, serif`; g.fillText('WINE', tW / 2, tH * 0.42);
    g.fillText('BARREL', tW / 2, tH * 0.72);
    g.font = `${Math.round(tH * 0.1)}px Marcellus, serif`; g.fillText('✦  STEPHANOPARK  ✦'.replace(/✦/g, '·'), tW / 2, tH * 0.93);
    const a = g.getImageData(0, 0, tW, tH).data;
    order = new Float32Array(tW * tH); ember = new Uint8Array(tW * tH);
    for (let y = 0; y < tH; y++) for (let x = 0; x < tW; x++) {
      const i = y * tW + x, al = a[i * 4 + 3]; ember[i] = al;
      // burn spreads from the middle outwards, broken up by wood noise
      order[i] = al ? clamp(0.62 * Math.abs(x / tW - 0.5) * 2 * 0.8 + 0.25 * Math.abs(y / tH - .5) + 0.38 * vnoise(x * 0.045, y * 0.045), 0, 1) : 9;
    }
    img = ctx.createImageData(tW, tH);
  }
  function frame(now) {
    if (!alive) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    shown += (target - shown) * (1 - Math.exp(-dt * 3.2));
    if (target >= 1 && shown > 0.995) shown = 1;
    const p = shown * 1.08; // front position
    ctx.clearRect(0, 0, S, S); ctx.drawImage(head, 0, 0);
    // scorch halo under the brand
    ctx.save(); ctx.globalAlpha = 0.28 * shown; ctx.shadowColor = 'rgba(40,18,6,1)'; ctx.shadowBlur = R * 0.06;
    ctx.restore();
    const d = img.data;
    for (let i = 0, n = order.length; i < n; i++) {
      const al = ember[i]; if (!al) { d[i * 4 + 3] = 0; continue; }
      const o = order[i], k = i * 4;
      if (o < p - 0.06) { d[k] = 28; d[k + 1] = 14; d[k + 2] = 6; d[k + 3] = al; }              // charred
      else if (o < p) { const f = (o - (p - 0.06)) / 0.06;                                      // ember rim
        d[k] = 60 + 195 * f; d[k + 1] = 22 + 120 * f * f; d[k + 2] = 6 + 30 * f * f * f; d[k + 3] = al; }
      else if (o < p + 0.035) { d[k] = 90; d[k + 1] = 52; d[k + 2] = 24; d[k + 3] = al * 0.35 * (1 - (o - p) / 0.035); } // heat tint ahead
      else d[k + 3] = 0;
    }
    // draw brand through an offscreen so alpha composits over the wood
    const off = frame.off || (frame.off = document.createElement('canvas'));
    if (off.width !== tW || off.height !== tH) { off.width = tW; off.height = tH; }
    off.getContext('2d').putImageData(img, 0, 0);
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = .35; ctx.filter = 'blur(' + (R * 0.012) + 'px)';
    ctx.drawImage(off, tX, tY + R * 0.01); ctx.restore();
    ctx.drawImage(off, tX, tY);
    // ember glow + smoke wisps rising from the burning front
    if (shown < 0.999 && Math.random() < 0.5) {
      let tries = 0; while (tries++ < 40) { const i = (Math.random() * order.length) | 0; const o = order[i];
        if (o < p && o > p - 0.05) { smoke.push({ x: tX + (i % tW), y: tY + ((i / tW) | 0), r: R * (0.02 + Math.random() * 0.03), a: 0.22, vx: (Math.random() - .5) * R * 0.02 }); break; } }
    }
    for (let s = smoke.length - 1; s >= 0; s--) { const m = smoke[s]; m.y -= R * 0.11 * dt; m.x += m.vx * dt; m.r += R * 0.03 * dt; m.a -= dt * 0.12;
      if (m.a <= 0) { smoke.splice(s, 1); continue; }
      const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r); g.addColorStop(0, `rgba(225,215,200,${m.a})`); g.addColorStop(1, 'rgba(225,215,200,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill(); }
    lnum.textContent = Math.round(shown * 100);
    requestAnimationFrame(frame);
  }
  return {
    start() { size(); requestAnimationFrame(frame); addEventListener('resize', () => alive && size()); },
    resize() { if (alive) size(); },
    set(v) { target = Math.max(target, v); },
    get shown() { return shown; },
    stop() { alive = false; }
  };
})();

function imgReady(src) {
  return new Promise(res => { const im = new Image(); im.decoding = 'async'; im.src = src;
    const fin = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => res(im));
    if (im.complete && im.naturalWidth) fin(); else { im.onload = fin; im.onerror = () => res(im); } });
}
const withCap = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms))]);

/* ---------------- scroll glide for in-page links ---------------- */
let glide = null;
function glideTo(y) {
  const from = scrollY, dist = y - from, t0 = performance.now(), dur = clamp(Math.abs(dist) / 2600, .7, 1.1) * 1000;
  if (glide) glide.stop = true; const g = glide = { stop: false };
  const cancel = () => { g.stop = true; };
  addEventListener('wheel', cancel, { once: true, passive: true }); addEventListener('touchstart', cancel, { once: true, passive: true }); addEventListener('keydown', cancel, { once: true });
  (function step(now) { if (g.stop) return; const k = clamp((now - t0) / dur, 0, 1), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    window.scrollTo({ top: from + dist * e, behavior: 'instant' }); if (k < 1) requestAnimationFrame(step); })(t0);
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return; const id = a.getAttribute('href'); const t = id === '#top' ? document.body : $(id); if (!t) return;
  e.preventDefault(); closeMenu();
  const hd = parseFloat(getComputedStyle(root).getPropertyValue('--hd')) || 64;
  const pinned = id === '#hall' || id === '#photos', anchor = pinned ? t : (t.querySelector('.script') || t);
  const y = id === '#top' ? 0 : anchor.getBoundingClientRect().top + scrollY - (pinned ? 0 : hd + 24);
  glideTo(y); history.replaceState(null, '', id);
  setTimeout(() => { const f = id === '#top' ? $('#h1') : t.querySelector('h2'); if (f) { f.tabIndex = -1; f.focus({ preventScroll: true }); } }, 900);
});

/* ---------------- phone menu: hinged wine-list card ---------------- */
const menuBtn = $('#menuBtn');
function closeMenu() { if (!root.classList.contains('wb-menuopen')) return; root.classList.remove('wb-menuopen'); menuBtn.setAttribute('aria-expanded', 'false'); }
menuBtn.addEventListener('click', () => { const open = !root.classList.contains('wb-menuopen'); root.classList.toggle('wb-menuopen', open); menuBtn.setAttribute('aria-expanded', String(open)); });
addEventListener('keydown', e => { if (e.key === 'Escape') { closeMenu(); } });
document.addEventListener('pointerdown', e => { if (root.classList.contains('wb-menuopen') && !e.target.closest('#menuCard,#menuBtn')) closeMenu(); });

/* ---------------- day / night: pour the red ---------------- */
const themeBtn = $('#themeBtn');
function syncThemeBtn() { const n = root.dataset.theme === 'night'; themeBtn.setAttribute('aria-pressed', String(n));
  themeBtn.setAttribute('aria-label', n ? 'Switch to the afternoon look' : 'Switch to the red wine evening look');
  $('meta[name=theme-color]').content = n ? '#0f1913' : '#f6f1e6'; }
syncThemeBtn();
const themeListeners = [];
function applyTheme(t) { root.dataset.theme = t; try { localStorage.setItem('wb-theme', t); } catch (e) {} syncThemeBtn(); themeListeners.forEach(f => f(t)); }
/* the glass in the button really fills (red wine) or drains to a sip of pale wine */
const glassFx = (() => {
  const wine = $('#glWine'), men = $('#glMen'), stream = $('#glPour'), ico = $('.glass-ico');
  let lvl = root.dataset.theme === 'night' ? 1 : 0, from = lvl, to = lvl, t0 = 0, dur = 1, run = false;
  const mixc = (a, b, k) => '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join('');
  function paint(now, l, slosh) {
    const y = 19.6 - l * 11.2, pts = [];
    for (let x = 0; x <= 32; x += 4) pts.push(x + ' ' + (y + slosh * Math.sin(x * 0.42 + now / 85) + slosh * 0.5 * Math.sin(x * 0.9 - now / 60)).toFixed(2));
    wine.setAttribute('d', 'M' + pts.join('L') + 'V40H0Z'); men.setAttribute('d', 'M' + pts.join('L'));
    ico.style.setProperty('--wine-a', mixc([242, 222, 160], [168, 44, 66], l)); ico.style.setProperty('--wine-b', mixc([214, 182, 100], [74, 13, 26], l));
    return y;
  }
  function draw(now) {
    const k = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - k, 3), l = from + (to - from) * e;
    const y = paint(now, l, (1 - k) * 1.3 * (to > from ? 1 : 0.7));
    const pouring = to > from && k < 0.8;
    stream.style.opacity = pouring ? 1 : 0; stream.setAttribute('d', `M16 -3V${y.toFixed(1)}`); stream.style.strokeDasharray = pouring ? 'none' : '0 40';
    lvl = l; if (k < 1) requestAnimationFrame(draw); else run = false;
  }
  paint(0, lvl, 0);
  return { go(n, ms) { from = lvl; to = n ? 1 : 0; t0 = performance.now(); dur = ms; if (!run) { run = true; requestAnimationFrame(draw); } } };
})();

/* the page: red wine pours UP over the screen into the evening look, and drains back DOWN into the afternoon */
const pourFx = (() => {
  const cv = $('#pour'), ctx = cv.getContext('2d'); let W = 0, H = 0, bubbles = [], pops = [];
  function size() { const s = Math.min(DPR, isPhone ? 1 : 1.25); W = innerWidth; H = innerHeight; cv.width = Math.round(W * s); cv.height = Math.round(H * s); ctx.setTransform(s, 0, 0, s, 0, 0); }
  const wave = (x, t, a) => a * (Math.sin(x * 0.011 + t * 3.1) * 0.55 + Math.sin(x * 0.026 - t * 4.4) * 0.3 + Math.sin(x * 0.063 + t * 7.3) * 0.15);
  const drips = (x, ph) => 46 * Math.pow(Math.max(0, Math.sin(x * 0.021 + ph)), 3) + 30 * Math.pow(Math.max(0, Math.sin(x * 0.047 + ph * 1.7)), 5) + 14 * Math.pow(Math.max(0, Math.sin(x * 0.11 + ph * 2.3)), 6);
  const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  function fillBody(topF, botF, anchor, fade) {
    ctx.beginPath(); ctx.moveTo(-10, topF(-10));
    for (let x = 0; x <= W + 20; x += 8) ctx.lineTo(x, topF(x));
    for (let x = W + 20; x >= -10; x -= 6) ctx.lineTo(x, botF(x));
    ctx.closePath();
    const g = ctx.createLinearGradient(0, anchor, 0, anchor + H * 0.9);
    g.addColorStop(0, '#a5293f'); g.addColorStop(0.05, '#701528'); g.addColorStop(0.45, '#430b18'); g.addColorStop(1, '#27060e');
    ctx.fillStyle = g; ctx.fill();
    if (fade) { // soft trailing edge of the wine
      ctx.beginPath(); for (let x = -10; x <= W + 20; x += 14) ctx.lineTo(x, botF(x)); for (let x = W + 20; x >= -10; x -= 14) ctx.lineTo(x, botF(x) + fade); ctx.closePath();
      const f = ctx.createLinearGradient(0, botF(W / 2), 0, botF(W / 2) + fade); f.addColorStop(0, 'rgba(39,6,14,1)'); f.addColorStop(1, 'rgba(39,6,14,0)'); ctx.fillStyle = f; ctx.fill(); }
  }
  function meniscus(topF) {
    ctx.beginPath(); for (let x = -10; x <= W + 20; x += 10) ctx.lineTo(x, topF(x));
    ctx.strokeStyle = 'rgba(255,120,140,.18)'; ctx.lineWidth = 12; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,226,214,.9)'; ctx.lineWidth = 2; ctx.stroke();
  }
  function stepBubbles(dt, topF, lo, hi, rate) {
    for (let n = rate * dt; n > 0; n--) if (Math.random() < n) bubbles.push({ x: Math.random() * W, y: lo + Math.random() * Math.max(0, hi - lo), r: 1.5 + Math.random() * (isPhone ? 4 : 5.5), v: 120 + Math.random() * 260, w: Math.random() * 6 });
    ctx.lineWidth = 1;
    for (let i = bubbles.length - 1; i >= 0; i--) { const b = bubbles[i]; b.y -= b.v * dt; b.x += Math.sin(b.y * 0.05 + b.w) * 0.4;
      const s = topF(b.x); if (b.y - b.r < s) { if (s > -20 && s < H + 20) pops.push({ x: b.x, y: s, r: b.r, a: 1 }); bubbles.splice(i, 1); continue; }
      if (b.y > hi + 40) continue;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.283); ctx.fillStyle = 'rgba(190,40,70,.28)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,190,200,.55)'; ctx.stroke();
      ctx.beginPath(); ctx.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.3, 0, 6.283); ctx.fillStyle = 'rgba(255,240,236,.85)'; ctx.fill(); }
    for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; p.a -= dt * 4; p.r += dt * 40; if (p.a <= 0) { pops.splice(i, 1); continue; }
      ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * 0.35, 0, 0, 6.283); ctx.strokeStyle = `rgba(255,226,214,${p.a * 0.7})`; ctx.stroke(); }
  }
  function phase(ms, fn) { return new Promise(res => { const t0 = performance.now(); let lt = t0;
    (function f(now) { const k = clamp((now - t0) / ms, 0, 1), dt = Math.min(0.05, (now - lt) / 1000); lt = now; ctx.clearRect(0, 0, W, H); fn(k, now / 1000, dt); if (k < 1) requestAnimationFrame(f); else res(); })(t0); }); }
  return {
    async run(toNight, swap) {
      size(); bubbles = []; pops = []; cv.classList.add('go');
      if (toNight) {
        // 1. wine rises from the bottom and covers the page, bubbling
        await phase(980, (k, t, dt) => { const s = H + 30 - (H + 100) * ease(k), top = x => s + wave(x, t, 12 + 10 * (1 - k));
          fillBody(top, () => H + 20, s, 0); stepBubbles(dt, top, Math.max(s, 0), H, 70); meniscus(top); });
        swap();
        // 2. the wine keeps rising and its tail clears, leaving the evening page behind it
        await phase(900, (k, t, dt) => { const b = H + 20 - (H + 200) * ease(k), bot = x => b + wave(x, t + 3, 16);
          fillBody(() => -40, bot, -40, 110); stepBubbles(dt, () => -60, 0, Math.max(0, b), 40 * (1 - k)); });
      } else {
        // 1. the wine pours down over the page from the top, in drips
        const ph = Math.random() * 6;
        await phase(820, (k, t, dt) => { const base = -90 + (H + 160) * ease(k), bot = x => base + drips(x, ph + k * 0.6);
          fillBody(() => -20, bot, -20, 0); });
        swap();
        // 2. it drains down and the afternoon appears above the falling surface
        await phase(1000, (k, t, dt) => { const s = -40 + (H + 90) * ease(k), top = x => s + wave(x, t, 10 + 8 * (1 - k));
          fillBody(top, () => H + 20, s, 0); stepBubbles(dt, top, Math.max(0, s), H, 45); meniscus(top); });
      }
      ctx.clearRect(0, 0, W, H); cv.classList.remove('go');
    }
  };
})();

let pouring = false;
themeBtn.addEventListener('click', async () => {
  if (pouring) return; pouring = true;
  const next = root.dataset.theme === 'night' ? 'day' : 'night';
  glassFx.go(next === 'night', 900);
  await new Promise(r => setTimeout(r, 260));
  await pourFx.run(next === 'night', () => { root.classList.add('pouring'); applyTheme(next); void document.body.offsetWidth;
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('pouring'))); });
  pouring = false;
});

/* ---------------- WebGL helpers ---------------- */
function glProgram(gl, vs, fs) {
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0); gl.useProgram(p);
  const U = {}; return { p, u: n => U[n] || (U[n] = gl.getUniformLocation(p, n)) };
}
function precisionHeader(gl) {
  const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  return (hp && hp.precision > 0 ? 'precision highp float;\n' : 'precision mediump float;\n');
}
const HASH = `
float h12(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);
 return mix(mix(h12(i),h12(i+vec2(1,0)),u.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),u.x),u.y);}`;
function texFrom(gl, src, unit) {
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); return t;
}

/* ---------------- hero: the hall breathes (only the chiffon moves) ---------------- */
const hero = (() => {
  const cv = $('#heroGL'); let gl, P, iw, ih, vis = true, ptr = { x: .5, y: .3, s: 0, tx: .5, ty: .3 }, night = root.dataset.theme === 'night' ? 1 : 0, nightT = night, ok = false;
  const FS = `
uniform sampler2D T,M;uniform vec2 R,I;uniform float t,N;uniform vec3 Pt;varying vec2 v;` + HASH + `
void main(){
 vec2 s=R/I;float k=max(s.x,s.y);vec2 sz=I*k;vec2 off=(R-sz)*vec2(.5,.3);
 vec2 uv=(gl_FragCoord.xy*vec2(1,-1)+vec2(0,R.y)-off)/sz; // image uv, top-left origin
 float m=texture2D(M,uv).r;
 float tt=mod(t,600.);
 vec2 q=uv*vec2(2.2,5.)+vec2(tt*.035,-tt*.012);
 float w=vn(q)+.5*vn(q*2.1+7.3)-.75;
 vec2 d=vec2(w*.0016,w*.0042+(vn(uv*3.+tt*.05)-.5)*.0022);
 vec2 pv=uv-Pt.xy;float pf=Pt.z*exp(-dot(pv,pv)*9.);
 d+=normalize(pv+1e-4)*pf*.006+vec2(0,-pf*.004);
 vec4 c=texture2D(T,uv+d*m);
 vec3 col=c.rgb;
 float l=dot(col,vec3(.299,.587,.114));
 vec3 eve=col*vec3(.5,.4,.32);
 float hot=smoothstep(.78,.98,l);
 float tw=.85+.15*vn(uv*90.+tt*.7);
 eve+=vec3(1.,.72,.38)*hot*.9*tw;
 eve+=vec3(.25,.12,.04)*smoothstep(.5,.0,length((uv-vec2(.5,.35))*vec2(1.,1.4)))*.25;
 vec3 day=pow(col,vec3(.9))*1.07;
 col=mix(day,eve,N);
 gl_FragColor=vec4(col,1.);
}`;
  function mask(im) { // chiffon = bright, unsaturated, upper part of the photo; drawn small so it is soft
    const w = 160, h = Math.round(160 * im.naturalHeight / im.naturalWidth), c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.drawImage(im, 0, 0, w, h); const id = g.getImageData(0, 0, w, h), d = id.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, r = d[i] / 255, gg = d[i + 1] / 255, b = d[i + 2] / 255;
      const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), sat = mx ? (mx - mn) / mx : 0, l = .299 * r + .587 * gg + .114 * b;
      let m = smooth(clamp((l - .42) / .3, 0, 1)) * smooth(clamp((.32 - sat) / .2, 0, 1)) * smooth(clamp((.6 - y / h) / .12, 0, 1));
      d[i] = d[i + 1] = d[i + 2] = m * 255; d[i + 3] = 255; }
    g.putImageData(id, 0, 0); g.filter = 'blur(2px)'; g.drawImage(c, 0, 0); return c;
  }
  async function init() {
    const im = await imgReady($('#heroImg').currentSrc || $('#heroImg').src);
    gl = cv.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' }); if (!gl) return;
    P = glProgram(gl, 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0,1);}', precisionHeader(gl) + FS);
    texFrom(gl, im, 0); texFrom(gl, mask(im), 1); gl.uniform1i(P.u('T'), 0); gl.uniform1i(P.u('M'), 1);
    iw = im.naturalWidth; ih = im.naturalHeight; resize(); new ResizeObserver(resize).observe(cv);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ok = false; root.classList.remove('gl-hero'); });
    new IntersectionObserver(es => { vis = es[0].isIntersecting; }).observe(cv);
    const sec = $('.hero');
    sec.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); const k = Math.max(r.width / iw, r.height / ih);
      ptr.tx = (e.clientX - r.left - (r.width - iw * k) * .5) / (iw * k); ptr.ty = (e.clientY - r.top - (r.height - ih * k) * .3) / (ih * k); ptr.s = 1; }, { passive: true });
    themeListeners.push(t => { night = t === 'night' ? 1 : 0; });
    draw(performance.now()); ok = true; root.classList.add('gl-hero');
  }
  function resize() { if (!gl) return; const r = cv.getBoundingClientRect(), d = Math.min(DPR, isPhone ? 1.5 : 1.75);
    const w = Math.round(r.width * d), h = Math.round(r.height * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); } }
  let lastT = performance.now();
  function draw(now) {
    const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
    ptr.x += (ptr.tx - ptr.x) * (1 - Math.exp(-dt * 4)); ptr.y += (ptr.ty - ptr.y) * (1 - Math.exp(-dt * 4)); ptr.s *= Math.exp(-dt * 0.9);
    nightT += (night - nightT) * (1 - Math.exp(-dt * 3));
    gl.uniform2f(P.u('R'), cv.width, cv.height); gl.uniform2f(P.u('I'), iw, ih); gl.uniform1f(P.u('t'), now / 1000); gl.uniform1f(P.u('N'), nightT);
    gl.uniform3f(P.u('Pt'), ptr.x, ptr.y, ptr.s); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  return { init, tick(now) { if (ok && vis && !document.hidden) draw(now); }, get ok() { return ok; }, off() { ok = false; root.classList.remove('gl-hero'); } };
})();

/* ---------------- background: condensation on the glass ---------------- */
const legs = (() => {
  const cv = $('#legs'); let gl, P, ok = false, night = root.dataset.theme === 'night' ? 1 : 0, nt = night, still = false;
  const FS = `
uniform vec2 R;uniform float t,N;varying vec2 v;` + HASH + `
// one bead of water on glass: dark refracting rim, a bright specular spot top-left, a caustic crescent at the bottom, a soft contact shadow
void bead(vec2 d,float r,float k,inout float dk,inout float lt){
 vec2 q=d/max(r,.001);float l=length(q);
 if(l<1.3&&k>.001){
  float body=smoothstep(1.,.88,l);
  float ring=body*smoothstep(.5,1.,l);
  float spec=smoothstep(.3,.04,length(q-vec2(-.3,-.36)));
  float caus=body*smoothstep(.4,.95,l)*smoothstep(.05,.7,q.y);
  float sh=smoothstep(1.2,.95,length(q-vec2(.1,.18)))*(1.-body);
  dk+=(ring*.6+body*.1+sh*.22)*k;lt+=(spec*.95+caus*.5)*body*k;
 }
}
void main(){
 vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);float S=clamp(R.x/1100.,.45,.85);
 float tt=mod(t,1000.);float dk=0.,lt=0.,wipe=0.;
 // drops that slip down in little jerks, wiping a clear track and leaving tiny beads behind
 float CW=58.*S,ci=floor(p.x/CW),hc=h12(vec2(ci,7.));
 if(hc>.42){
  float ph=tt*(.022+.03*h12(vec2(ci,3.)))+hc*10.,pass=floor(ph),st=fract(ph)*11.;
  float Y=(floor(st)+smoothstep(0.,.45,fract(st)))/11.;
  float cy=Y*(R.y+140.*S)-70.*S;
  float cx=(ci+.5+(h12(vec2(ci,pass))-.5)*.45)*CW;
  float wx=cx+(vn(vec2(ci*5.,p.y*.018))-.5)*7.*S;
  float rd=(6.+4.5*h12(vec2(ci,pass+.5)))*S;
  vec2 d=p-vec2(wx,cy);d.y*=d.y<0.?.72:1.05;
  bead(d,rd,1.,dk,lt);
  float tl=(110.+170.*hc)*S,above=step(p.y,cy-rd*.6)*smoothstep(cy-tl,cy-tl*.35,p.y);
  wipe=above*smoothstep(rd*1.25,rd*.55,abs(p.x-wx));
  float tc=floor(p.y/(10.*S)),th=h12(vec2(ci*13.+tc,pass));
  if(th>.5)bead(p-vec2(wx+(th-.75)*rd*.9,(tc+.5)*10.*S),(1.1+2.2*(th-.5))*S,above,dk,lt);
 }
 // condensation: beads that slowly form and vanish, two sizes
 for(int L=0;L<2;L++){
  float fl=float(L),C=(L==0?34.:13.)*S;vec2 id=floor(p/C);
  vec2 hh=vec2(h12(id+fl*31.),h12(id+fl*57.+3.));
  float life=fract(tt*(.01+.018*hh.y)+hh.x*7.);
  float on=step(L==0?.5:.55,hh.x*.7+hh.y*.3);
  float r=C*(L==0?(.1+.17*hh.y):(.1+.15*hh.x))*smoothstep(0.,.3,life);
  vec2 cc=id*C+mix(vec2(r+1.),vec2(C-r-1.),hh.yx);
  bead(p-cc,r,on*(1.-wipe)*smoothstep(1.,.92,life),dk,lt);
 }
 vec3 shc=mix(vec3(.3,.33,.26),vec3(.0,.02,.01),N);
 vec3 lc=mix(vec3(1.,.99,.95),vec3(1.,.76,.74),N);
 float a=clamp(dk,0.,1.)*mix(.22,.46,N);
 gl_FragColor=vec4(shc*a+lc*clamp(lt,0.,1.5)*mix(.36,.2,N),a);
}`;
  function init() {
    gl = cv.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true }); if (!gl) return;
    try { P = glProgram(gl, 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0,1);}', precisionHeader(gl) + FS); } catch (e) { console.warn(e); return; }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    resize(); addEventListener('resize', resize); themeListeners.push(t => { night = t === 'night' ? 1 : 0; });
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ok = false; });
    ok = true; draw(performance.now());
  }
  function resize() { const s = isPhone ? .6 : .75; const w = Math.round(innerWidth * s), h = Math.round(Math.max(innerHeight, document.documentElement.clientHeight) * s * 1.0);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); } }
  let lt = performance.now(), acc = 0;
  function draw(now) { const dt = Math.min(.1, (now - lt) / 1000); lt = now; nt += (night - nt) * (1 - Math.exp(-dt * 3));
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(P.u('R'), cv.width, cv.height); gl.uniform1f(P.u('t'), now / 1000); gl.uniform1f(P.u('N'), nt); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  return { init, tick(now, heroCovers) { if (!ok || document.hidden || heroCovers) return; acc++; if (still && acc % 30) return; if (acc % 2 && isPhone) return; draw(now); }, set still(v) { still = v; } };
})();

/* ---------------- photos: turning staves ---------------- */
const PHOTOS = [
  ['img/st-1.jpg', 'The hall: a heart of rose petals on the dance floor and the head table under fairy lights'],
  ['img/st-2.jpg', 'Round tables in ivory with burlap-and-lace runners and green glassware against the face-brick'],
  ['img/st-3.jpg', 'Long wooden tables under the chiffon ceiling'],
  ['img/st-4.jpg', 'Black and gold: charger plates, folded napkins and wrapped favours'],
  ['img/st-5.jpg', 'A eucalyptus wreath centrepiece with succulents and tea lights'],
  ['img/st-6.jpg', 'A pink runner, flowers in bottles and a framed print'],
  ['img/st-7.jpg', 'One of the oak wine barrels the venue is named for'],
  ['img/st-8.jpg', 'The couple’s table: oak-plank backdrop, fairy lights and a eucalyptus garland']
];
const staves = (() => {
  const wall = $('#staves'), cap = $('#phCap'), sec = $('#photos'); const N = PHOTOS.length; sec.style.setProperty('--n', N);
  const list = $('#phList'); PHOTOS.forEach(p => { const li = document.createElement('li'); li.textContent = p[1]; list.appendChild(li); });
  const dims = []; let M = 0, els = [], W = 0, H = 0, cur = -1, lastKey = '';
  function build() {
    M = innerWidth < 640 ? 7 : innerWidth < 1024 ? 9 : 12; wall.innerHTML = ''; els = [];
    for (let j = 0; j < M; j++) { const s = document.createElement('div'); s.className = 'stave'; const a = document.createElement('i'), b = document.createElement('i'); b.className = 'b';
      s.append(a, b); wall.appendChild(s); els.push({ s, a, b, fa: -1, fb: -1, ang: -1 }); }
    measure();
  }
  function measure() { const r = wall.getBoundingClientRect(); W = r.width; H = r.height; els.forEach(e => { e.fa = e.fb = -1; }); lastKey = ''; }
  function face(el, k, j) { const d = dims[k] || [4, 3]; const sc = Math.max(W / d[0], H / d[1]); const bw = d[0] * sc, bh = d[1] * sc;
    const sw = W / M; el.style.backgroundImage = `url("${PHOTOS[k][0]}")`; el.style.backgroundSize = `${bw}px ${bh}px`;
    el.style.backgroundPosition = `${-(j * sw) - (bw - W) / 2 + (j * 2 / M)}px ${-(bh - H) / 2}px`; }
  function set(p) { // p in [0, N-1]
    const S = 1.1; // wider stagger: the wave across the staves is easy to follow (round 3)
    els.forEach((e, j) => {
      const base = Math.floor(p), q = p - base; let a = clamp(q * (1 + S) - (j / Math.max(1, M - 1)) * S, 0, 1);
      a = a < .5 ? 4 * a * a * a : 1 - Math.pow(-2 * a + 2, 3) / 2;
      let h = Math.min(base + a, N - 1);
      const b = Math.floor(h); let fa, fb; if (b % 2 === 0) { fa = b; fb = Math.min(b + 1, N - 1); } else { fb = b; fa = Math.min(b + 1, N - 1); }
      if (fa !== e.fa) { face(e.a, fa, j); e.fa = fa; } if (fb !== e.fb) { face(e.b, fb, j); e.fb = fb; }
      const ang = h * 180; if (Math.abs(ang - e.ang) > .01) { e.s.style.transform = `rotateY(${ang}deg)`; e.s.style.setProperty('--sh', Math.abs(Math.sin(ang * Math.PI / 180)).toFixed(3)); e.ang = ang; }
    });
    const k = clamp(Math.round(p), 0, N - 1); if (k !== cur) { cur = k; cap.textContent = `${k + 1} / ${N} · ${PHOTOS[k][1]}`;
      ticks.forEach((t, i) => t.classList.toggle('on', i <= k)); prevB.disabled = k === 0; nextB.disabled = k === N - 1; }
    fill.style.setProperty('--pf', (p / (N - 1)).toFixed(4));
  }
  async function load() { await Promise.all(PHOTOS.map((p, i) => imgReady(p[0]).then(im => { dims[i] = [im.naturalWidth || 4, im.naturalHeight || 3]; }))); }
  // section height = (N-1)*26svh + 150svh: 25svh lead-in, 26svh per photo, the rest is the pinned screen
  const unit = () => sec.offsetHeight / ((N - 1) * 26 + 150);
  const yOf = i => sec.offsetTop + unit() * (25 + i * 26);
  function step(dir) { const i = clamp(tgt + dir, 0, N - 1); if (i !== tgt) glideTo(yOf(i)); }
  let tgt = 0, shown = 0, vel = 0, lastT = 0;
  const prevB = $('#phPrev'), nextB = $('#phNext'), fill = $('#phFill'), tk = $('#phTicks');
  const ticks = PHOTOS.map(() => { const i = document.createElement('i'); tk.appendChild(i); return i; });
  prevB.addEventListener('click', () => step(-1)); nextB.addEventListener('click', () => step(1));
  // swipe sideways on the wall to step
  let sx = 0, sy = 0, sw = false;
  wall.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; sw = true; });
  wall.addEventListener('pointerup', e => { if (!sw) return; sw = false; const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.3) step(dx < 0 ? 1 : -1); });
  wall.addEventListener('pointercancel', () => { sw = false; });
  return { build, measure, load,
    target(y) { tgt = clamp(Math.round((y - sec.offsetTop) / unit() / 26 - 25 / 26), 0, N - 1); },
    tick(now) { const dt = Math.min(0.05, (now - (lastT || now)) / 1000); lastT = now;
      // critically damped spring toward the photo the scroll points at (about a second per flip, round 3: slower so the turn can be enjoyed)
      const w = 4.5, a = w * w * (tgt - shown) - 2 * w * vel; vel += a * dt; shown += vel * dt;
      if (Math.abs(tgt - shown) < 0.002 && Math.abs(vel) < 0.01) { shown = tgt; vel = 0; }
      set(clamp(shown, 0, N - 1)); } };
})();

/* ---------------- wine list ---------------- */
$$('.wl').forEach(li => {
  const btn = li.querySelector('.wl-row'), ph = li.querySelector('.wl-photo');
  ph.style.backgroundImage = `url("${li.dataset.img}")`; ph.setAttribute('role', 'img'); ph.setAttribute('aria-label', li.dataset.alt);
  btn.addEventListener('click', () => { const open = !li.classList.contains('open');
    $$('.wl.open').forEach(o => { if (o !== li) { o.classList.remove('open'); o.querySelector('.wl-row').setAttribute('aria-expanded', 'false'); } });
    li.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); });
});

/* ---------------- label your celebration ---------------- */
(() => {
  const f = $('#labelForm'), lab = $('#label'), send = $('#labelSend');
  const fmt = new Intl.DateTimeFormat('en-ZA', { day: 'numeric', month: 'long', year: 'numeric' });
  function upd(e) {
    const ev = f.ev.value, name = f.name.value.trim().replace(/\s+/g, ' ').slice(0, 40), g = clamp(parseInt(f.guests.value, 10) || 0, 1, 400);
    const d = f.date.value ? new Date(f.date.value + 'T12:00:00') : null, where = f.querySelector('[name=where]:checked').value;
    const ex = $$('[name=extra]:checked', f).map(x => x.value);
    if ($('#lbEv').textContent !== ev) { $('#lbEv').textContent = ev; lab.classList.remove('ink'); void lab.offsetWidth; lab.classList.add('ink'); }
    $('#lbFor').textContent = name ? `the ${name} reserve` : 'for a celebration of your own';
    $('#lbVin').textContent = d && !isNaN(d) ? fmt.format(d) : 'date to choose';
    $('#lbG').textContent = g;
    $('#lbW').textContent = where + (ex.length ? ' · ask about ' + ex.join(' & ') : '');
    const msg = `Hi Denise, ${name ? `this is ${name}. ` : ''}I'd like to ask about The Wine Barrel for a ${ev.toLowerCase()}` +
      `${d && !isNaN(d) ? ` on ${fmt.format(d)}` : ' (date still open)'} for about ${g} guests, ${where.toLowerCase()}.` +
      `${ex.length ? ` Please also tell me about ${ex.join(' and ')}.` : ''} Could you send me availability and a quote?`;
    send.href = `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;
  }
  f.addEventListener('input', upd); f.addEventListener('change', upd); f.addEventListener('submit', e => e.preventDefault());
  $$('.stepper button', f).forEach(b => b.addEventListener('click', () => { f.guests.value = clamp((parseInt(f.guests.value, 10) || 0) + +b.dataset.d, 1, 400); upd(); }));
  upd();
})();

/* ---------------- one scroll loop ---------------- */
const shine = $('#hoopShine'), navLinks = $$('.nav a'), steps = $$('.hall-steps li');
const secs = ['hall', 'events', 'photos', 'plan', 'visit'].map(id => $('#' + id));
let geo = {}, barrel = null;
function measure() {
  const y = scrollY, vh = document.documentElement.clientHeight;
  geo = { vh, max: document.documentElement.scrollHeight - vh, secs: secs.map(s => { const r = s.getBoundingClientRect(); return { top: r.top + y, h: r.height }; }),
    heroH: $('.hero').offsetHeight };
  staves.measure();
}
let lastY = -1, lastSpy = -1, lastLit = '';
const hallSec = $('#hall');
function loop(now) {
  const y = scrollY;
  hero.tick(now); legs.tick(now, y < geo.heroH * 0.85);
  if (barrel) { barrel.tick(now); const l = barrel.lit.toFixed(3); if (l !== lastLit) { lastLit = l; hallSec.style.setProperty('--lit', l); } }
  const Pg = geo.secs[2]; if (Pg && y > Pg.top - geo.vh && y < Pg.top + Pg.h) staves.tick(now);
  if (y !== lastY) {
    lastY = y; const vh = geo.vh;
    shine.style.transform = `scaleX(${geo.max > 0 ? clamp(y / geo.max, 0, 1) : 0})`;
    // hall: barrel opens over the pinned stage
    const H = geo.secs[0]; const hp = clamp((y - H.top) / (H.h - vh), 0, 1);
    if (barrel) barrel.setProgress(hp);
    const st = hp < .2 ? 0 : hp < .62 ? 1 : 2; steps.forEach((li, i) => li.classList.toggle('on', i === st));
    staves.target(y);
    // scroll spy
    let k = -1; geo.secs.forEach((s, i) => { if (y + vh * .4 >= s.top) k = i; });
    if (k !== lastSpy) { lastSpy = k; navLinks.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }
  }
  requestAnimationFrame(loop);
}

/* ---------------- boot ---------------- */
async function boot() {
  burn.start(); // starts with a fallback font; repainted once Marcellus is in
  document.fonts && document.fonts.load('40px Marcellus').then(() => burn.resize());
  const fontP = track(withCap(document.fonts ? document.fonts.ready : Promise.resolve(), 4000));
  const imgs = [...new Set([...$$('img').map(i => i.currentSrc || i.src), ...PHOTOS.map(p => p[0]), ...$$('.wl').map(l => l.dataset.img)])];
  imgs.forEach(s => track(withCap(imgReady(s), 8000)));
  track(staves.load());
  track(withCap(hero.init(), 9000));
  const b3 = track(withCap(import('./barrel.js').then(m => m.createBarrel($('#barrel3d'), { isPhone, dpr: DPR, themeListeners, night: root.dataset.theme === 'night' }))
    .then(b => { barrel = b; return b.ready; }).catch(e => { console.warn('3D off', e); root.classList.add('no3d'); }), 20000));
  const total = tasks.length;
  tasks.forEach(p => p.then(() => { done++; burn.set(done / total * 0.97); }));
  const minShow = new Promise(r => setTimeout(r, 1900));
  await Promise.race([Promise.all([Promise.all(tasks), minShow]), new Promise(r => setTimeout(r, 60000))]);
  legs.init();
  burn.set(1);
  await new Promise(r => { const w = () => burn.shown >= 1 ? r() : setTimeout(w, 50); w(); });
  await new Promise(r => setTimeout(r, 350));
  staves.build(); measure();
  requestAnimationFrame(loop);
  await fallHead();
  setTimeout(() => { root.classList.add('wb-done'); burn.stop(); tierProbe(); }, 600);
}
/* the head is a heavy oak lid hinged on its bottom edge: it tips back slowly, then fast, lands, bounces twice and settles */
function fallHead() {
  const st = $('.ld-stage'), ld = $('#loader'), r = st.getBoundingClientRect(), lr = ld.getBoundingClientRect();
  const sh = document.createElement('i'), du = document.createElement('i'); sh.className = 'ld-shadow'; du.className = 'ld-dust';
  [sh, du].forEach(e => { e.style.left = (r.left - lr.left) + 'px'; e.style.width = r.width + 'px'; e.style.top = (r.bottom - lr.top) + 'px'; e.style.right = 'auto'; e.style.bottom = 'auto'; ld.appendChild(e); });
  sh.style.height = (r.height * 0.5) + 'px'; sh.style.marginTop = -(r.height * 0.06) + 'px'; du.style.height = (r.height * 0.3) + 'px'; du.style.marginTop = -(r.height * 0.24) + 'px';
  // rigid lid pivoting on its edge: th'' = k sin(th); restitution on landing
  const K = 30, E = 0.34, dt = 1 / 240, fr = [], hits = [];
  let th = 0.012, w = 0.4, t = 0, n = 0;
  while (t < 4) {
    w += K * Math.sin(th) * dt; th += w * dt; t += dt;
    if (th >= Math.PI / 2) { th = Math.PI / 2; if (w < 0.9) w = 0; else { hits.push({ t, v: w }); w = -w * E; } }
    if (n++ % 4 === 0) fr.push([t, th]);
    if (hits.length && w === 0) break;
  }
  const T = t, v0 = hits.length ? hits[0].v : 1;
  const shake = s => hits.reduce((a, h) => s > h.t ? a + 5 * (h.v / v0) * Math.exp(-(s - h.t) * 28) * Math.sin((s - h.t) * 70) : a, 0);
  const kf = fr.map(([s, a]) => ({ offset: s / T, transform: `translateY(${shake(s).toFixed(2)}px) rotateX(${(a * 180 / Math.PI).toFixed(2)}deg)` }));
  kf[kf.length - 1].offset = 1;
  st.animate(kf, { duration: T * 1000, easing: 'linear', fill: 'forwards' });
  sh.animate(fr.map(([s, a]) => ({ offset: Math.min(1, s / T), transform: `scaleY(${(0.12 + 0.88 * Math.sin(a)).toFixed(3)})`, opacity: (0.35 + 0.65 * Math.sin(a)).toFixed(3) })), { duration: T * 1000, easing: 'linear', fill: 'forwards' });
  const t1 = (hits.length ? hits[0].t : T) * 1000;
  setTimeout(() => { du.classList.add('go'); root.classList.add('wb-out'); root.classList.remove('wb-loading'); }, t1);
  setTimeout(() => root.classList.add('wb-in'), t1 + 220);
  return new Promise(res => setTimeout(() => { st.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, fill: 'forwards' }); sh.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, fill: 'forwards' }); res(); }, T * 1000 + 120));
}
function tierProbe() { // after everything is decoded, so good phones are not rated slow
  let n = 0; const t0 = performance.now(); (function f(t) { n++; if (t - t0 < 1200) requestAnimationFrame(f); else {
    const fps = n / ((t - t0) / 1000), mem = navigator.deviceMemory || 4, slow = fps < 40 || mem <= 2 || (navigator.connection && navigator.connection.saveData);
    root.dataset.tier = slow ? 'low' : fps < 55 ? 'mid' : 'high'; if (slow) { legs.still = true; hero.off(); } } })(t0);
}
let rT; addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(() => { const m = innerWidth < 640 ? 7 : innerWidth < 1024 ? 9 : 12; if ($$('.stave').length !== m) staves.build(); measure(); lastY = -1; }, 120); });
addEventListener('load', () => { measure(); lastY = -1; });
new ResizeObserver(() => { measure(); lastY = -1; }).observe(document.body);
boot();
