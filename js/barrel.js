/* Barrel to light: an oak barrel is knocked loose, its staves open into the hall's barrel-stave chandelier, and it lights up. */
import * as THREE from './three.module.min.js';

export function createBarrel(canvas, { isPhone, dpr, themeListeners, night }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(dpr, isPhone ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);

  // studio environment: a dark cellar with warm strip lights, so iron and oak have something to reflect
  const pm = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.BoxGeometry(12, 12, 12), new THREE.MeshBasicMaterial({ color: 0x0d0a07, side: THREE.BackSide })));
  const strip = (w, h, x, y, z, ry, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.rotation.y = ry; envScene.add(m); return m; };
  strip(1.2, 6, -5.5, 1, 1, Math.PI / 2, new THREE.Color(6, 4.4, 2.9));
  strip(1.0, 6, 5.5, 0, -1, -Math.PI / 2, new THREE.Color(1.8, 1.7, 1.6));
  strip(8, 1.2, 0, 5.5, 0, 0, new THREE.Color(3, 2.4, 1.8)).rotation.x = Math.PI / 2;
  scene.environment = pm.fromScene(envScene, 0.04).texture; pm.dispose();

  // ---------- procedural textures (CPU, once) ----------
  const hsh = (x, y) => { let k = (x * 374761393 + y * 668265263) | 0; k = (k ^ (k >>> 13)) * 1274126177; return ((k ^ (k >>> 16)) >>> 0) / 4294967295; };
  const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hsh(xi, yi), b = hsh(xi + 1, yi), c = hsh(xi, yi + 1), d = hsh(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const canvasTex = (W, H, px, srgb) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), id = g.createImageData(W, H), d = id.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, o = px(x, y); d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; d[i + 3] = 255; }
    g.putImageData(id, 0, 0); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  // quarter-sawn oak: grain lines along the stave, fine fibres, silver ray flecks
  const oakPx = (x, y) => {
    const wob = vn(x * 0.012, y * 0.0035) * 16 + vn(x * 0.05, y * 0.02) * 2.2;
    const ring = Math.pow(Math.abs(Math.sin((x + wob) * 0.5)), 3);
    const fib = vn(x * 0.9, y * 0.015);
    const rv = vn(x * 0.3, y * 0.07), ray = rv > 0.8 ? (rv - 0.8) * 2.4 : 0;
    const v = 0.8 + vn(x * 0.025, y * 0.0018) * 0.26 - ring * 0.24 - fib * 0.09 + ray * 0.42;
    return [152 * v, 108 * v, 76 * v];
  };
  const oakMap = canvasTex(256, 1024, oakPx, true);
  const oakBump = canvasTex(256, 1024, (x, y) => { const c = oakPx(x, y)[0]; return [c, c, c]; }, false);
  const ironBump = canvasTex(256, 64, (x, y) => { const v = 128 + (vn(x * 0.11, y * 0.3) - 0.5) * 120 + (hsh(x, y) - 0.5) * 30; return [v, v, v]; }, false);

  const oak = new THREE.MeshStandardMaterial({ map: oakMap, bumpMap: oakBump, bumpScale: 1.4, vertexColors: true, roughness: 0.6, metalness: 0, envMapIntensity: 0.6, side: THREE.DoubleSide });
  const iron = new THREE.MeshStandardMaterial({ color: 0x2c2825, roughness: 0.46, metalness: 0.8, envMapIntensity: 1.2, bumpMap: ironBump, bumpScale: 2.2, side: THREE.DoubleSide });
  const rivetM = new THREE.MeshStandardMaterial({ color: 0x5b544c, roughness: 0.32, metalness: 0.9, envMapIntensity: 1.4 });

  // ---------- staves ----------
  const N = 16, U = 4, V = 32, H = 2.1, R0 = 0.8, B = 0.16, TH = 0.06;
  const rb = v => R0 + B * Math.sin(Math.PI * v);                         // closed barrel: bulged
  const rc = v => 1.32 + (0.15 - 1.32) * v + 0.28 * Math.sin(Math.PI * v); // open chandelier: a bell hung from a small hub
  const yb = v => (v - 0.5) * H;
  const yc = v => (v - 0.5) * H * 0.9 + 0.1;

  // one stave = 6 separate grids (outside, inside, 2 edges, 2 ends) so its edges stay crisp; the outside is a touch narrower: a bevel that reads as a seam
  function staveGeo(tone, uo) {
    const P = [], C = [], UV = [], I = [];
    const grid = (nu, nv, f, col) => { const base = P.length / 3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [u, v, w] = f(i / nu, j / nv); P.push(u, v, w); C.push(col[0] * tone[0], col[1] * tone[1], col[2] * tone[2]); UV.push(uo + (u + 1) * 0.16, v * 0.9 + uo * 0.3); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; I.push(a, b, d, a, d, c); } };
    grid(U, V, (a, b) => [(a * 2 - 1) * 0.965, b, 1], [1, 1, 1]);
    grid(U, V, (a, b) => [a * 2 - 1, b, 0], [.36, .2, .12]);            // toasted inside
    grid(1, V, (a, b) => [-1 + (a ? 0.035 : 0), b, a], [.5, .38, .27]);
    grid(1, V, (a, b) => [1 - (a ? 0.035 : 0), b, a], [.5, .38, .27]);
    grid(U, 1, (a, b) => [a * 2 - 1, 0, b], [.62, .47, .33]);
    grid(U, 1, (a, b) => [a * 2 - 1, 1, b], [.62, .47, .33]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(P.length), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I);
    return { g, params: new Float32Array(P) };
  }
  const group = new THREE.Group(); scene.add(group);
  const staves = [];
  for (let i = 0; i < N; i++) {
    const k = hsh(i, 5), tone = [0.86 + k * 0.24, 0.84 + k * 0.22 + hsh(i, 6) * 0.04, 0.82 + k * 0.2];
    const s = staveGeo(tone, hsh(i, 9) * 0.6); const m = new THREE.Mesh(s.g, oak); group.add(m);
    staves.push({ m, ...s, th: i / N * Math.PI * 2, lean: (hsh(i, 11) - 0.5) });
  }

  // ---------- hoops: flat forged bands with rivets ----------
  const bandGeo = new THREE.CylinderGeometry(1, 1, 0.085, 120, 1, true);
  const rivetGeo = new THREE.SphereGeometry(0.014, 8, 6);
  const RIV = 12;
  const hoopV = [0.075, 0.27, 0.73, 0.925];
  const hoops = hoopV.map(() => { const h = new THREE.Group(), band = new THREE.Mesh(bandGeo, iron); h.add(band);
    const rv = []; for (let k = 0; k < RIV; k++) { const r = new THREE.Mesh(rivetGeo, rivetM); h.add(r); rv.push(r); }
    group.add(h); return { h, band, rv }; });
  const setHoop = (o, r, y, opacity) => { o.h.position.y = y; o.band.scale.set(r, 1, r);
    o.rv.forEach((m, k) => { const a = k / RIV * Math.PI * 2 + 0.13; m.position.set(Math.sin(a) * (r + 0.004), 0, Math.cos(a) * (r + 0.004)); });
    o.h.visible = opacity > 0.01; };

  // heads: the bottom one drops away, the top one shrinks into the hub
  const headGeo = new THREE.CylinderGeometry(1, 1, 0.05, 72);
  const headM = new THREE.MeshStandardMaterial({ map: oakMap, bumpMap: oakBump, bumpScale: 1, color: 0xcbb59a, roughness: 0.62, envMapIntensity: 0.5, transparent: true });
  const headTop = new THREE.Mesh(headGeo, headM), headBot = new THREE.Mesh(headGeo, headM.clone());
  group.add(headTop, headBot);
  const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.08, 40), iron); group.add(hubCap);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 8), iron); group.add(rod);

  // ---------- the light: Edison bulbs on cords inside, fairy lights wound on the rings ----------
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,236,200,1)'); r.addColorStop(.18, 'rgba(255,190,110,.55)'); r.addColorStop(.5, 'rgba(255,150,70,.14)'); r.addColorStop(1, 'rgba(255,140,60,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const lightG = new THREE.Group(); group.add(lightG);
  const bulbM = new THREE.MeshStandardMaterial({ color: 0x1a120a, emissive: new THREE.Color(1, .66, .3), emissiveIntensity: 0, roughness: .2 });
  const cordM = new THREE.MeshStandardMaterial({ color: 0x15110d, roughness: .7 });
  const bulbs = [[0, -0.78, 0], [0.4, -0.5, 0.12], [-0.33, -0.62, 0.26], [-0.12, -0.42, -0.4], [0.24, -0.7, -0.3]].map(([x, y, z]) => {
    const b = new THREE.Group(); b.position.set(x, 0, z);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, -y, 5), cordM); cord.position.y = y / 2; b.add(cord);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 18, 14), bulbM); bulb.scale.y = 1.35; bulb.position.y = y - 0.05; b.add(bulb);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 10), rivetM); cap.position.y = y + 0.02; b.add(cap);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    sp.position.y = y - 0.05; sp.scale.setScalar(0.95); b.add(sp);
    lightG.add(b); return { b, sp };
  });
  const bigGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
  bigGlow.scale.setScalar(3.1); lightG.add(bigGlow);
  const glow = new THREE.PointLight(0xffb066, 0, 6, 1.4); lightG.add(glow);

  const FL = 34; // fairy lights per ring, on the bottom rim and the middle ring
  const fairyPos = new Float32Array(FL * 2 * 3), fairyCol = new Float32Array(FL * 2 * 3);
  const fairyGeo = new THREE.BufferGeometry(); fairyGeo.setAttribute('position', new THREE.BufferAttribute(fairyPos, 3)); fairyGeo.setAttribute('color', new THREE.BufferAttribute(fairyCol, 3));
  const fairy = new THREE.Points(fairyGeo, new THREE.PointsMaterial({ size: 0.2, map: glowTex, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, sizeAttenuation: true }));
  group.add(fairy);

  // floor: a soft contact shadow
  const sh = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const r = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    r.addColorStop(0, 'rgba(0,0,0,.6)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: sh, transparent: true, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -H / 2 - 0.02; scene.add(floor);

  const hemi = new THREE.HemisphereLight(0xffe2bd, 0x1a120c, 0.5); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffd7a8, 2.6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xcfd8ff, 0.9); rim.position.set(3, 1.5, -3); scene.add(rim);

  let target = 0, t = 0, rotY = 0.3, vel = 0, dirty = true, visible = true, nightK = night ? 1 : 0, last = performance.now(), lit = 0;
  const e3 = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const cl = (v, a, b) => Math.min(b, Math.max(a, v));
  const seg = (x, a, b) => cl((x - a) / (b - a), 0, 1);
  const mix = (a, b, k) => a + (b - a) * k;
  const fit = { c: 8, o: 8 };

  function pose(now) {
    const A = e3(seg(t, 0.03, 0.24));   // hoops driven loose, staves breathe out
    const O = e3(seg(t, 0.2, 0.72));    // staves splay into the chandelier
    const Lg = seg(t, 0.55, 0.88);       // it lights up
    lit = e3(Lg);
    for (let i = 0; i < N; i++) {
      const s = staves[i], ti = e3(cl(O * 1.3 - (i / N) * 0.3, 0, 1)); // a wave around the barrel
      const pos = s.g.attributes.position.array, pr = s.params;
      const loose = A * (1 - ti);
      for (let k = 0; k < pr.length; k += 3) {
        const u = pr[k], v = pr[k + 1], w = pr[k + 2];
        const rB = rb(v) + loose * (0.05 * (1 - Math.sin(Math.PI * v)) + 0.025 + s.lean * 0.02 * (v - 0.5));
        const rC = rc(v), r = mix(rB, rC, ti), y = mix(yb(v), yc(v), ti);
        const half = (rb(v) * Math.PI / N) * (0.985 - 0.62 * ti - 0.02 * loose) / r;
        const rr = r - (1 - w) * TH, a = s.th + u * half + loose * s.lean * 0.012;
        pos[k] = Math.sin(a) * rr; pos[k + 1] = y; pos[k + 2] = Math.cos(a) * rr;
      }
      s.g.attributes.position.needsUpdate = true; s.g.computeVertexNormals();
    }
    // hoops: knocked toward the ends, then ride the opening staves to rim, rings and hub
    const knock = [-0.05, -0.1, 0.1, 0.05], dest = [0.035, 0.4, 0.74, 0.975];
    hoops.forEach((o, k) => {
      const vK = hoopV[k] + knock[k] * A, v = mix(vK, dest[k], O);
      const r = mix(rb(v) + A * 0.06 * (1 - Math.sin(Math.PI * v)) + 0.032 * A, rc(v), O) + 0.006;
      setHoop(o, r, mix(yb(v), yc(v), O), 1);
    });
    // bottom head drops to the floor and goes; top head becomes the hub
    const tb = seg(t, 0.05, 0.2), fall = tb * tb;
    headBot.position.y = yb(0.04) - fall * 0.95; headBot.rotation.z = fall * 0.25; headBot.scale.set(rb(0.04) - .035, 1, rb(0.04) - .035);
    headBot.material.opacity = 1 - seg(t, 0.17, 0.24); headBot.visible = headBot.material.opacity > 0.01;
    const hr = mix(rb(0.96) - .035, 0.17, O); headTop.scale.set(hr, 1, hr); headTop.position.y = mix(yb(0.96), yc(0.985), O);
    const hubY = headTop.position.y;
    hubCap.visible = O > 0.6; hubCap.position.y = hubY + 0.05; hubCap.scale.setScalar(0.6 + 0.4 * seg(O, 0.6, 1));
    rod.visible = O > 0.5; rod.scale.y = 4; rod.position.y = hubY + 2 + (1 - seg(O, 0.5, 0.9)) * 3.5;
    // light
    lightG.position.y = hubY; lightG.visible = Lg > 0;
    bulbs.forEach((b, k) => { const on = e3(seg(Lg, k * 0.12, k * 0.12 + 0.4)); b.b.scale.setScalar(0.001 + on); b.sp.material.opacity = on; });
    bulbM.emissiveIntensity = lit * (3 + nightK * 2.5);
    bigGlow.position.y = -0.55; bigGlow.material.opacity = lit * (0.7 + nightK * 0.25); renderer.toneMappingExposure = 1.1 + lit * 0.22;
    glow.position.y = -0.55; glow.intensity = lit * (16 + nightK * 10);
    const tw = now / 1000;
    for (let ring = 0; ring < 2; ring++) {
      const o = hoops[ring], r = o.band.scale.x + 0.03, y = o.h.position.y;
      for (let k = 0; k < FL; k++) { const j = ring * FL + k, a = k / FL * Math.PI * 2 + ring * 0.09;
        fairyPos[j * 3] = Math.sin(a) * r; fairyPos[j * 3 + 1] = y + Math.sin(a * 3 + ring) * 0.02; fairyPos[j * 3 + 2] = Math.cos(a) * r;
        const on = cl(Lg * 2.2 - (k / FL) * 1.1 - ring * 0.25, 0, 1);                   // runs on around the ring
        const f = on * (0.75 + 0.25 * Math.sin(tw * (1.3 + hsh(j, 3) * 2.2) + j * 1.7)) * (1.5 + nightK * 0.5);
        fairyCol[j * 3] = f; fairyCol[j * 3 + 1] = f * 0.78; fairyCol[j * 3 + 2] = f * 0.45; }
    }
    fairyGeo.attributes.position.needsUpdate = fairyGeo.attributes.color.needsUpdate = true; fairy.visible = Lg > 0;
    key.intensity = mix(2.6, 1.1, lit) - nightK * 0.9; hemi.intensity = 0.5 - nightK * 0.15;
    key.position.set(mix(-3, -2, A), mix(3.5, 4.5, O), 4);
    floor.material.opacity = 1 - O * 0.8;
    group.rotation.y = rotY + A * 0.35 + O * Math.PI * 0.55;
    group.position.y = O * 0.42;
    // camera: close and level on the barrel, then down and back to look up under the light
    const cy = mix(0.32, -0.95, O), ly = mix(0.02, 0.7, O), d = mix(fit.c, fit.o, O) * mix(0.92, 1, A);
    camera.position.set(0, cy, d); camera.lookAt(0, ly, 0);
  }

  function resize() { const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return; renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height; camera.updateProjectionMatrix(); const tn = Math.tan(camera.fov * Math.PI / 360);
    fit.c = Math.max(1.3 / tn, 1.05 / (tn * camera.aspect)) + 1.0;   // closed barrel
    fit.o = Math.max(1.25 / tn, 1.55 / (tn * camera.aspect)) + 1.5;  // open chandelier with its fairy lights
    dirty = true; }
  new ResizeObserver(resize).observe(canvas); resize();
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { rootMargin: '150px' }).observe(canvas);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); document.documentElement.classList.add('no3d'); });
  canvas.addEventListener('webglcontextrestored', () => { document.documentElement.classList.remove('no3d'); dirty = true; });

  // drag to turn (only on the object; vertical swipes still scroll the page)
  let dragging = false, lx = 0, lastMove = 0;
  canvas.addEventListener('pointerdown', e => { dragging = true; lx = e.clientX; vel = 0; lastMove = performance.now(); });
  addEventListener('pointermove', e => { if (!dragging) return; const dx = e.clientX - lx; lx = e.clientX; rotY += dx * 0.008; const now = performance.now(); vel = dx * 0.008 / Math.max(8, now - lastMove) * 1000; lastMove = now; dirty = true; }, { passive: true });
  addEventListener('pointerup', () => { dragging = false; });
  addEventListener('pointercancel', () => { dragging = false; vel = 0; });
  themeListeners.push(th => { nightK = th === 'night' ? 1 : 0; dirty = true; });

  pose(performance.now());
  const ready = (renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve(renderer.compile(scene, camera))).then(() => { renderer.render(scene, camera); });

  let lastTw = 0;
  return {
    ready,
    get lit() { return lit; },
    setProgress(p) { if (Math.abs(p - target) > 1e-4) { target = p; dirty = true; } },
    tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!visible || document.hidden) return;
      let moving = false;
      if (Math.abs(target - t) > 1e-4) { t += (target - t) * (1 - Math.exp(-dt * 6)); moving = true; } else t = target;
      if (!dragging && Math.abs(vel) > 0.01) { rotY += vel * dt; vel *= Math.exp(-dt * 3.5); moving = true; }
      if (lit > 0.01 && now - lastTw > 40) { lastTw = now; moving = true; } // fairy lights twinkle (~25 fps)
      if (moving || dirty) { pose(now); renderer.render(scene, camera); dirty = false; }
    }
  };
}
