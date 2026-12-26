import * as THREE from 'three';
import { Core } from './core.js';
import DATA from '../../data/jobs.json';
const V = THREE.Vector3, D2R = Math.PI / 180, $ = q => document.querySelector(q);
const BLUE = 0x3b9dff, GOLD = 0xffc23b;
const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.xr.enabled = true; renderer.xr.setFoveation(1);
$('#view').appendChild(renderer.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(72, 1, .03, 40), rig = new THREE.Group(); rig.add(cam); scene.add(rig);
scene.add(new THREE.HemisphereLight(0xffffff, 0x9a8f80, 2.1)); const sun = new THREE.DirectionalLight(0xfff3e0, 1.7); sun.position.set(2, 4, 3); scene.add(sun);
const mats = {}, geos = {}, texs = {};
function mat(c, m) { return mats[c + m] ||= m === 'neon' ? new THREE.MeshBasicMaterial({ color: c }) : new THREE.MeshStandardMaterial({ color: c, roughness: m === 'metal' ? .42 : m === 'glass' ? .15 : .75, metalness: m === 'metal' ? .35 : 0, transparent: m === 'glass', opacity: m === 'glass' ? .82 : 1 }); }
function labelMat(t, c, bg, w, h) {
  const k = [t, c, bg, (w / h).toFixed(1)].join(); if (texs[k]) return texs[k];
  const H = 96, W = Math.max(96, Math.round(H * w / h)), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, W, H); } g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; let f = 76; do { g.font = `800 ${f}px system-ui,Arial`; f -= 2; } while (g.measureText(t).width > W * .92 && f > 8); g.fillText(t, W / 2, H / 2 + 3);
  const x = new THREE.CanvasTexture(cv); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return texs[k] = new THREE.MeshBasicMaterial({ map: x, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
}
function part(q) {
  let g, m;
  if (q.s === 'label') { g = new THREE.PlaneGeometry(q.d[0], q.d[1]); m = labelMat(q.t, q.c, q.bg, q.d[0], q.d[1]); }
  else if (q.s === 'box') { g = geos.b ||= new THREE.BoxGeometry(1, 1, 1); m = mat(q.c, q.m); }
  else if (q.s === 'cyl') { g = geos.c ||= new THREE.CylinderGeometry(.5, .5, 1, 24); m = mat(q.c, q.m); }
  else { g = geos.s ||= new THREE.SphereGeometry(.5, 20, 14); m = mat(q.c, q.m); }
  const x = new THREE.Mesh(g, m); x.position.fromArray(q.p); if (q.r) x.rotation.set(...q.r.map(a => a * D2R));
  if (q.s === 'cyl') x.scale.set(q.d[0], q.d[1], q.d[0]); else if (q.s !== 'label') x.scale.fromArray(q.d); return x;
}
let world, objs = {}, zones = {}, core = null, job = null, held = null, hot = null, tweens = [], timers = [], clockNow = 0, buttons = [], yAdj = 0;
const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
function buildJob(j) {
  if (world) scene.remove(world); world = new THREE.Group(); scene.add(world); objs = {}; zones = {}; tweens = []; timers = []; held = null; hot = null; scene.background = new THREE.Color(j.sky);
  for (const o of j.objects) { const g = new THREE.Group(); g.position.fromArray(o.p); if (o.r) g.rotation.set(...o.r.map(a => a * D2R)); o.parts.forEach(q => g.add(part(q))); g.visible = !o.hide; objs[o.id] = { g, o, home: null }; }
  for (const o of j.objects) (o.parent ? objs[o.parent].g : world).add(objs[o.id].g);
  world.updateMatrixWorld(true);
  for (const id in objs) { const e = objs[id]; if (!e.o.name) continue; const b = new THREE.Box3(); e.g.children.forEach(c => { if (c.isMesh) { c.geometry.computeBoundingBox(); b.union(c.geometry.boundingBox.clone().applyMatrix4(c.matrix)); } }); const s = b.getSize(new V()).addScalar(.05), p = new THREE.Mesh(geos.b, proxyMat); s.x = Math.max(s.x, .1); s.y = Math.max(s.y, .1); s.z = Math.max(s.z, .1); p.scale.copy(s); b.getCenter(p.position); p.userData.id = id; e.g.add(p); e.proxy = p; e.top = b.max.y; }
  for (const z of j.zones) { const m = new THREE.Mesh(geos.s ||= new THREE.SphereGeometry(.5, 20, 14), new THREE.MeshBasicMaterial({ color: BLUE, transparent: true, opacity: .28, depthWrite: false })); m.scale.setScalar(z.rad * 1.5); m.position.fromArray(z.p); m.visible = false; m.userData.zone = z.id; (z.parent ? objs[z.parent].g : world).add(m); zones[z.id] = { m, z }; }
}
// effects
const later = (d, f) => timers.push({ t: clockNow + d, f });
function doFx(list) { for (const f of list || []) f.d ? later(f.d, () => one(f)) : one(f); }
function one(f) {
  const e = objs[f.o]; if ('show' in f) e.g.visible = f.show;
  if (f.p || f.r) { if (held && held.id === f.o) held = null; const q0 = e.g.quaternion.clone(), p0 = e.g.position.clone(), q1 = f.r ? new THREE.Quaternion().setFromEuler(new THREE.Euler(...f.r.map(a => a * D2R))) : null, p1 = f.p ? new V(...f.p) : null, r0 = e.rot || e.o.r || [0, 0, 0], r1 = f.r; if (r1) e.rot = r1; tweens = tweens.filter(t => t.e !== e); tweens.push({ e, t: 0, q0, q1, p0, p1, r0, r1 }); }
}
// markers
function marker(c) { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true }); const a = new THREE.Mesh(new THREE.ConeGeometry(.035, .08, 16), m); a.rotation.x = Math.PI; g.add(a); g.renderOrder = 9; a.renderOrder = 9; g.visible = false; scene.add(g); return g; }
const marks = [marker(BLUE), marker(GOLD), marker(GOLD), marker(GOLD), marker(GOLD)];
// VR panel
const pcv = document.createElement('canvas'); pcv.width = 1200; pcv.height = 620; const ptex = new THREE.CanvasTexture(pcv); ptex.colorSpace = THREE.SRGBColorSpace;
const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.2, .62), new THREE.MeshBasicMaterial({ map: ptex, transparent: true })); panel.visible = false; scene.add(panel);
const ui = { title: '', tag: '', dad: '', extra: '', bar: null, note: '' };
function wrap(g, t, x, y, w, lh, max) { const a = t.split(' '); let l = '', n = 0; for (const k of a) { if (g.measureText(l + k).width > w && l) { g.fillText(l, x, y); y += lh; l = ''; if (++n >= max) return y; } l += k + ' '; } g.fillText(l, x, y); return y + lh; }
let uiKey = '';
function drawUI() {
  const k = JSON.stringify(ui); if (k === uiKey) return; uiKey = k;
  $('#tag').textContent = ui.tag; $('#tag').className = ui.tag === 'MUST DO' ? 'must' : ui.tag ? 'skip' : ''; $('#title').textContent = ui.title; $('#dad').textContent = ui.note || ui.dad; $('#dad').className = ui.note ? 'note' : ''; $('#extra').textContent = ui.extra; $('#barw').style.display = ui.bar ? 'block' : 'none'; if (ui.bar) { $('#bar').style.width = Math.min(100, ui.bar.v * 100) + '%'; $('#bart').textContent = ui.bar.t; }
  const g = pcv.getContext('2d'); g.clearRect(0, 0, 1200, 620); g.fillStyle = '#fffdf6'; g.beginPath(); g.roundRect(4, 4, 1192, 612, 36); g.fill(); g.lineWidth = 8; g.strokeStyle = ui.note ? '#e0672a' : '#1f3a5f'; g.stroke(); g.textBaseline = 'top'; g.textAlign = 'left';
  let y = 34; if (ui.tag) { g.fillStyle = ui.tag === 'MUST DO' ? '#1c6fc4' : '#a86f00'; g.font = '800 40px system-ui,Arial'; g.fillText(ui.tag, 44, y); y += 46; } g.fillStyle = '#16202c'; g.font = '800 64px system-ui,Arial'; y = wrap(g, ui.title, 44, y, 1110, 72, 2) + 10; g.fillStyle = ui.note ? '#b3450f' : '#33475c'; g.font = '500 54px system-ui,Arial'; const d = ui.note || ui.dad; y = wrap(g, d ? 'Dad: ' + d : '', 44, y, 1110, 64, 4) + 8; if (ui.extra) { g.fillStyle = '#7a5a10'; g.font = '500 36px system-ui,Arial'; wrap(g, ui.extra, 44, Math.max(y, 480), 1110, 42, 1); }
  if (ui.bar) { g.fillStyle = '#dfe5ec'; g.fillRect(44, 560, 1112, 34); g.fillStyle = '#2f8f4e'; g.fillRect(44, 560, 1112 * Math.min(1, ui.bar.v), 34); g.fillStyle = '#16202c'; g.font = '700 30px system-ui,Arial'; g.fillText(ui.bar.t, 54, 563); } ptex.needsUpdate = true;
}
function setButtons(list) { // [{t, f, gold}]
  buttons.forEach(b => scene.remove(b.m)); buttons = []; const h = $('#btns'); h.innerHTML = ''; const n = list.length, w = Math.min(.42, 1.6 / n);
  list.forEach((b, i) => { const e = document.createElement('button'); e.textContent = b.t; if (b.gold) e.className = 'gold'; e.onclick = b.f; h.appendChild(e); const m = new THREE.Mesh(geos.b ||= new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: b.gold ? 0xb07a00 : 0x1f5fa8 })); m.scale.set(w - .03, .13, .03); const l = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), labelMat(b.t, '#ffffff', null, w - .05, .1)); l.scale.set(.94, .8, 1); l.position.z = .52; m.add(l); m.userData.btn = b; scene.add(m); m.visible = false; buttons.push({ m, b, x: (i - (n - 1) / 2) * w }); });
  placePanel();
}
let panelAt = null; const eye = new V(), tmp = new V(), tmp2 = new V();
function placePanel() { if (!panelAt) return; panel.position.copy(panelAt.p); panel.lookAt(panelAt.e); buttons.forEach(b => { b.m.position.set(b.x, -.41, .02).applyQuaternion(panel.quaternion).add(panel.position); b.m.quaternion.copy(panel.quaternion); }); }
// moving between work spots
const fade = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 8), new THREE.MeshBasicMaterial({ color: 0, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false })); fade.renderOrder = 99; cam.add(fade); let fadeT = 0;
let look = { yaw: 0, pitch: 0 }, spotNow = null;
function goSpot(s) { spotNow = s; const dx = s.look[0] - s.p[0], dz = s.look[2] - s.p[2], yaw = Math.atan2(-dx, -dz); fadeT = 1; look.yaw = yaw; const dist = Math.hypot(dx, dz); look.pitch = Math.atan2(s.look[1] - 1.6, dist);
  if (renderer.xr.isPresenting) { const f = new V(0, 0, -1).applyQuaternion(cam.quaternion), hy = Math.atan2(-f.x, -f.z); rig.rotation.y = yaw - hy; const o = new V(cam.position.x, 0, cam.position.z).applyAxisAngle(new V(0, 1, 0), rig.rotation.y); rig.position.set(s.p[0] - o.x, yAdj, s.p[2] - o.z); } else { rig.position.set(s.p[0], 0, s.p[2]); rig.rotation.set(0, 0, 0); cam.position.set(0, 1.6, 0); }
  panelAt = { p: new V(...s.panel), e: new V(s.p[0], 1.6, s.p[2]) }; placePanel(); }
// sound
let ac; function beep(f, d = .12, v = .12, ty = 'sine') { try { ac ||= new (window.AudioContext || webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(); o.type = ty; o.frequency.value = f; g.gain.setValueAtTime(v, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + d); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + d); } catch (e) { } }
let noteT = 0; function note(t, sec = 4.5) { ui.note = t; noteT = clockNow + sec; }
const cb = {
  fx: doFx, say: t => { ui.dad = t; }, note: t => note(t), spot: n => { drop(); goSpot(job.spots[n]); }, did: s => { beep(660); later(.09, () => beep(880)); buzz(.5, 60); },
  miss: s => { if (s.miss) note(s.miss + '.'); beep(170, .25, .15, 'square'); buzz(1, 220); doFx(s.missFx); },
  step: (s, open) => { ui.title = s.t; ui.tag = s.must ? 'MUST DO' : 'CAN SKIP'; ui.dad = s.say; const x = open.slice(1).map(q => q.t); ui.extra = x.length ? 'Or go on to: ' + x[x.length - 1] : ''; ui.bar = null; prog = {};
    if (s.a.k === 'choose') setButtons(s.a.opts.map(o => ({ t: o.t, f: () => { s._pick = o.id; core.complete(s); } }))); else setButtons(s.must ? [] : [{ t: 'Skip this step', gold: true, f: () => core.skip() }]); },
  finish: (st, missed, notes) => { drop(); ui.tag = ''; ui.title = '★'.repeat(st) + '☆'.repeat(3 - st) + '  ' + job.title + ': done!'; ui.dad = st === 3 ? "That's how it's done. I'd let you do mine." : st === 2 ? "Solid work. Couple things to clean up." : "Well, it's done. Let's go again."; ui.note = ''; const l = missed.map(m => m.t).concat(notes); ui.extra = l.length ? 'Missed: ' + l.slice(0, 4).join('; ') + (l.length > 4 ? '; and ' + (l.length - 4) + ' more' : '') : 'Nothing missed.'; ui.bar = null; setButtons([{ t: 'Do it again', f: () => startJob(job) }, { t: 'Pick a job', f: menu }]); }
};
let prog = {};
function startJob(j) { j.steps.forEach(s => { delete s._pre; delete s._pick; }); job = j; yAdj = yAdj || 0; buildJob(j); core = new Core(j, DATA.timeScale, cb); core.start(); note(DATA.maker, 5); }
function menu() { core = null; held = null; buildJob(DATA.jobs[0]); job = DATA.jobs[0]; goSpot(job.spots.stove); ui.tag = ''; ui.title = 'How To Do Stuff: Dad-splanations'; ui.dad = 'Pick a job. ' + DATA.maker; ui.note = ''; ui.extra = 'Demo build'; ui.bar = null; setButtons(DATA.jobs.map(j => ({ t: j.title, f: () => startJob(j) }))); }
// ---------------- interaction
const ray = new THREE.Raycaster(), ptr = { x: 0, y: 0, down: false, sx: 0, sy: 0, look: false, moved: 0 };
const opens = () => core && !core.over ? core.open() : [];
const stepFor = id => opens().find(s => s.a.o === id);
function targets() { const t = buttons.filter(b => b.m.visible).map(b => b.m); if (!held) for (const s of opens()) { const e = objs[s.a.o]; if (e && e.g.visible) t.push(e.proxy); } else t.push(zones[held.s.a.to].m); return t; }
function hit(rc) { const h = rc.intersectObjects(targets(), false)[0]; if (!h) return null; const u = h.object.userData; return u.btn ? { btn: u.btn } : u.zone ? { zone: u.zone } : { id: u.id }; }
function pick(s, hand) { const e = objs[s.a.o], g = e.g; held = { id: s.a.o, s, hand, par: g.parent, p: g.position.clone(), q: g.quaternion.clone(), t: 0 }; scene.attach(g); if (hand) { hand.ctl.updateWorldMatrix(true, false); held.rel = hand.ctl.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(g.getWorldQuaternion(new THREE.Quaternion())); } zones[s.a.to].m.visible = true; beep(440, .06); }
function home(h) { h.par.attach(objs[h.id].g); objs[h.id].g.position.copy(h.p); objs[h.id].g.quaternion.copy(h.q); }
function drop() { if (!held) return; const h = held; held = null; zones[h.s.a.to].m.visible = false; home(h); }
function landed() { const h = held; held = null; zones[h.s.a.to].m.visible = false; const e = objs[h.id], keep = !h.s.a.back && h.s.a.k === 'place'; if (keep) { const w = zones[h.s.a.to].m.getWorldPosition(new V()); h.par.attach(e.g); e.g.quaternion.copy(h.q); e.g.position.copy(h.par.worldToLocal(w)); } else home(h); core.complete(h.s); }
function press(h, hand) { // a click, trigger or grip on something
  if (!h) return; if (h.btn) { h.btn.f(); return; } if (h.zone) { if (held && held.s.a.k === 'place') landed(); else if (held) held.pouring = true; return; }
  const s = stepFor(h.id); if (!s) return; const k = s.a.k;
  if (k === 'tap') core.complete(s); else if (k === 'place' || k === 'pour') pick(s, hand); else if (k === 'pump' && !hand) { prog[s.n] = (prog[s.n] || 0) + 1; beep(300 + 40 * prog[s.n], .05); wig(s); bump(s, prog[s.n] / s.a.n); }
  else hot = { s, hand, last: hand ? hand.ctl.quaternion.clone() : null, pos: hand ? hand.ctl.position.clone() : null, x: ptr.x };
}
function bump(s, v) { ui.bar = { v, t: Math.min(100, Math.round(v * 100)) + '%' }; if (v >= 1) { hot = null; ui.bar = null; core.complete(s); } }
function wig(s) { const g = objs[s.a.o].g; g.position.y += .008; later(.08, () => { g.position.y -= .008; }); }
function turnBy(s, deg) { const a = s.a, g = objs[a.o].g; if (a.k === 'turn') { const d = deg * a.dir; if (d <= 0) return; prog[s.n] = (prog[s.n] || 0) + d; g.rotateOnAxis(new V(0, 1, 0), d * a.dir * D2R); bump(s, prog[s.n] / a.deg); } else { const e = objs[a.o]; e.val = Math.max(0, Math.min(a.max, (e.val || 0) - deg / 27)); g.rotation.z = -e.val * 27 * D2R; ui.bar = { v: e.val / a.max, t: 'Knob at ' + e.val.toFixed(1) }; } }
function release() { if (held && held.pouring) held.pouring = false; if (!hot) return; const { s } = hot; hot = null; if (s.a.k === 'dial') { const v = objs[s.a.o].val || 0; if (Math.abs(v - s.a.v) <= s.a.tol) { doFx(s.okFx); core.complete(s); } else if (v > s.a.v) { doFx(s.highFx); note(s.high || ''); core.trace.push('high' + s.n); } else note(s.low || ''); } }
// flat screen
const el = renderer.domElement;
function setPtr(e) { const r = el.getBoundingClientRect(); ptr.x = (e.clientX - r.left) / r.width * 2 - 1; ptr.y = -((e.clientY - r.top) / r.height * 2 - 1); }
el.addEventListener('contextmenu', e => e.preventDefault());
el.addEventListener('pointerdown', e => { setPtr(e); el.setPointerCapture(e.pointerId); ptr.sx = e.clientX; ptr.sy = e.clientY; ptr.down = true; ray.setFromCamera(ptr, cam); const h = e.button === 2 ? null : hit(ray); if (h) press(h, null); else ptr.look = true; });
el.addEventListener('pointermove', e => { const ox = ptr.x; setPtr(e); if (ptr.look) { look.yaw += (e.clientX - ptr.sx) * .004; look.pitch = Math.max(-1.3, Math.min(1.3, look.pitch + (e.clientY - ptr.sy) * .004)); ptr.sx = e.clientX; ptr.sy = e.clientY; } else if (hot && !hot.hand && hot.s.a.k === 'dial') turnBy(hot.s, -(ptr.x - ox) * 340); });
el.addEventListener('pointerup', () => { ptr.down = ptr.look = false; release(); });
// VR hands
const hands = [0, 1].map(i => { const ctl = renderer.xr.getController(i); rig.add(ctl); const hnd = new THREE.Group(), gm = new THREE.MeshStandardMaterial({ color: 0x2f6fd0, roughness: .8 }); const palm = new THREE.Mesh(new THREE.BoxGeometry(.075, .03, .1), gm); palm.position.z = .03; hnd.add(palm); for (let f = 0; f < 4; f++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.015, .018, .06), gm); m.position.set(-.028 + f * .0187, 0, -.045); hnd.add(m); } ctl.add(hnd); const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V(0, 0, -.08), new V(0, 0, -2.5)]), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55 })); ctl.add(line); const H = { ctl, src: null, line }; ctl.addEventListener('connected', e => H.src = e.data); ctl.addEventListener('disconnected', () => H.src = null);
  const dn = () => { if (held && held.hand === H) return; const h = handHit(H); if (h) press(h, H); }, up = () => { if (held && held.hand === H) { const h = handHit(H); if (held.s.a.k === 'place' && h && h.zone) landed(); else drop(); } if (hot && hot.hand === H) release(); }; for (const a of ['select', 'squeeze']) { ctl.addEventListener(a + 'start', dn); ctl.addEventListener(a + 'end', up); } return H; });
function handHit(H) { H.ctl.updateWorldMatrix(true, false); H.ctl.getWorldPosition(tmp); let best = null, bd = .14; if (!held) for (const s of opens()) { const e = objs[s.a.o]; if (!e || !e.g.visible) continue; const b = new THREE.Box3().setFromObject(e.proxy), d = b.distanceToPoint(tmp); if (d < bd) { bd = d; best = { id: s.a.o }; } } if (best) return best; ray.ray.origin.copy(tmp); ray.ray.direction.set(0, 0, -1).applyQuaternion(H.ctl.getWorldQuaternion(new THREE.Quaternion())); return hit(ray); }
function buzz(a, ms) { hands.forEach(h => h.src?.gamepad?.hapticActuators?.[0]?.pulse?.(a, ms)); }
let snap = false;
function vrTick(dt) {
  for (const H of hands) { const gp = H.src?.gamepad; if (gp && H.src.handedness === 'right') { const x = gp.axes[2] || 0, y = gp.axes[3] || 0; if (Math.abs(y) > .6 && Math.abs(x) < .5) { yAdj = Math.max(-.6, Math.min(.8, yAdj - y * dt * .35)); rig.position.y = yAdj; } if (Math.abs(x) > .7 && !snap) { snap = true; const h = cam.getWorldPosition(new V()), a = -Math.sign(x) * Math.PI / 6; rig.position.sub(h).applyAxisAngle(new V(0, 1, 0), a).add(h); rig.position.y = yAdj; rig.rotation.y += a; } else if (Math.abs(x) < .3) snap = false; } }
  if (held?.hand) { const g = objs[held.id].g, H = held.hand; H.ctl.getWorldPosition(tmp); g.position.lerp(tmp, Math.min(1, dt * 14)); g.quaternion.copy(H.ctl.getWorldQuaternion(new THREE.Quaternion())).multiply(held.rel); const z = zones[held.s.a.to]; z.m.getWorldPosition(tmp2); const d = g.position.distanceTo(tmp2); if (held.s.a.k === 'place') { if (d < z.z.rad && held.t > .25) landed(); } else { const up = new V(0, 1, 0).applyQuaternion(g.quaternion); held.pouring = d < z.z.rad + .28 && up.y < .55; } }
  if (hot?.hand) { const q = hot.hand.ctl.quaternion, dq = hot.last.clone().invert().multiply(q), a = 2 * Math.atan2(dq.z, dq.w) / D2R, r = a > 180 ? a - 360 : a < -180 ? a + 360 : a; hot.last.copy(q); if (hot.s.a.k === 'pump') { const m = hot.hand.ctl.position.distanceTo(hot.pos); hot.pos.copy(hot.hand.ctl.position); if (m < .3) { prog[hot.s.n] = (prog[hot.s.n] || 0) + m / .3; bump(hot.s, prog[hot.s.n] / hot.s.a.n); } } else if (Math.abs(r) < 60) turnBy(hot.s, r * (hot.s.a.k === 'dial' ? 1.3 : 2.5)); }
}
function aim(dt) { // flat screen: turn toward the next thing when it is out of view
  if (!core || core.over || ptr.look) return; const s = held ? held.s : core.steps[core.i]; if (!s) return; let m = held ? zones[s.a.to].m : objs[s.a.o]?.g.visible ? objs[s.a.o].proxy : null; if (!m) return;
  m.getWorldPosition(tmp); const n = tmp2.copy(tmp).project(cam), lim = innerWidth < innerHeight ? .7 : .78; if (Math.abs(n.x) < lim && n.y < .45 && n.y > -.72 && n.z < 1) return;
  cam.getWorldPosition(tmp2); tmp.sub(tmp2); const wy = Math.atan2(-tmp.x, -tmp.z), wp = Math.atan2(tmp.y, Math.hypot(tmp.x, tmp.z)); let dy = wy - look.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); const k = Math.min(1, dt * 3); look.yaw += dy * k; look.pitch += (wp - look.pitch) * k;
}
function frame() {
  const dt = Math.min(.05, clk.getDelta()) * (window.dadSpeed || 1); clockNow += dt; const xr = renderer.xr.isPresenting;
  if (!xr) { aim(dt); cam.rotation.set(look.pitch, look.yaw, 0, 'YXZ'); }
  for (const t of timers.filter(t => t.t <= clockNow)) { timers.splice(timers.indexOf(t), 1); t.f(); }
  for (const t of [...tweens]) { t.t = Math.min(1, t.t + dt / .45); const k = t.t * t.t * (3 - 2 * t.t); if (t.p1) t.e.g.position.lerpVectors(t.p0, t.p1, k); if (t.r1) t.e.g.rotation.set(...t.r0.map((a, i) => (a + (t.r1[i] - a) * k) * D2R)); if (t.t >= 1) tweens.splice(tweens.indexOf(t), 1); }
  if (core) { core.tick(dt); const s = core.steps[core.i]; if (!core.over) { if (s?.a.k === 'wait') { const v = (core.waits[s.n] || 0) / s.a.real; ui.bar = { v, t: s.a.label }; } else if (core.cook && !hot) { const c = core.cook, m = Math.floor(c.t / 60), x = Math.floor(c.t % 60); ui.bar = { v: c.t / c.a.max, t: `Kitchen timer ${m}:${String(x).padStart(2, '0')}` }; } } }
  if (ui.note && clockNow > noteT) ui.note = '';
  if (xr) vrTick(dt); else { ray.setFromCamera(ptr, cam); if (held) { const g = objs[held.id].g, z = zones[held.s.a.to].m.getWorldPosition(tmp2), dist = z.distanceTo(cam.getWorldPosition(tmp)); g.position.lerp(ray.ray.at(Math.max(.5, dist - .12), tmp), Math.min(1, dt * 14)); if (held.pouring) g.rotation.z += (1.9 - g.rotation.z) * Math.min(1, dt * 6); } if (hot && hot.s.a.k === 'turn') turnBy(hot.s, hot.s.a.dir * dt * 240); }
  if (held) { held.t += dt; if (held.s.a.k === 'pour' && held.pouring) { const s = held.s; prog[s.n] = (prog[s.n] || 0) + dt; ui.bar = { v: prog[s.n] / s.a.sec, t: 'Pouring' }; if (prog[s.n] >= s.a.sec) { ui.bar = null; landed(); } } if (held) (zones[held.s.a.to].m.material.opacity = .22 + .14 * Math.sin(clockNow * 5)); }
  marks.forEach(m => m.visible = false); let g = 1; for (const s of opens()) { const m = s.must ? marks[0] : marks[g++]; if (!m) continue; let p; if (held && held.s === s) p = zones[s.a.to].m.getWorldPosition(tmp).add(tmp2.set(0, .16, 0)); else { const e = objs[s.a.o]; if (!e || !e.g.visible) continue; e.g.updateWorldMatrix(true, false); const b = new THREE.Box3().setFromObject(e.proxy); p = b.getCenter(tmp); p.y = b.max.y + .07; } m.position.copy(p); m.position.y += .02 * Math.sin(clockNow * 5); m.visible = true; }
  panel.visible = xr; buttons.forEach(b => b.m.visible = xr); if (fadeT > 0) { fadeT = Math.max(0, fadeT - dt * 2.2); fade.material.opacity = Math.min(1, fadeT * 1.4); } fade.visible = fadeT > 0; drawUI(); renderer.render(scene, cam);
}
const clk = new THREE.Clock(); function size() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h); cam.aspect = w / h; cam.fov = w < h ? 88 : 72; cam.updateProjectionMatrix(); } addEventListener('resize', size); size();
const vb = $('#vr'); if (navigator.xr) navigator.xr.isSessionSupported('immersive-vr').then(ok => { if (ok) { vb.disabled = false; vb.textContent = 'Enter VR'; } }); let ses = null;
vb.onclick = async () => { if (ses) return ses.end(); ses = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['bounded-floor'] }); ses.addEventListener('end', () => { ses = null; vb.textContent = 'Enter VR'; document.body.classList.remove('xr'); if (spotNow) goSpot(spotNow); }); await renderer.xr.setSession(ses); vb.textContent = 'Leave VR'; let n = 0; const t = setInterval(() => { if (++n > 3) { clearInterval(t); goSpot(spotNow); } }, 200); };
const jobQ = new URLSearchParams(location.search).get('job'); menu(); const jq = DATA.jobs.find(j => j.id === jobQ); if (jq) startJob(jq); renderer.setAnimationLoop(frame);
window.dad = { THREE, panelBtns: () => buttons, get core() { return core; }, get held() { return held; }, objs: () => objs, zones: () => zones, cam, ui, rig, hands, renderer, at(id, zone) { const p = (zone ? zones[id].m : objs[id].proxy).getWorldPosition(new V()).project(cam); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight, p.z]; } };
