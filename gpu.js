'use strict';
// ---------------------------------------------------------------- GPU worker layer
// AI workers are drawn by the visitor's graphics card (WebGL2) in one batched call on a see-through canvas over the
// village. Depth stays right because whatever can stand in front of a worker (trees, rocks, buildings, piles, the fence)
// is also drawn there as an invisible cut-out that only writes depth. Labels, golems and arrows sit on a third canvas on top.
// No WebGL2 (or only software WebGL): gpuOn stays false and game.js draws cached worker sprites on the main canvas.
// Test switches: ?gpu=0 turns it off, ?gpu=1 forces it on.
let gpuOn = false, OVER = [];
const overlay = f => { if (gpuOn) OVER.push(f); else f(); };   // things that must stay above the workers
const GPU = (() => {
  const want = new URLSearchParams(location.search).get('gpu');
  const FL = 11, AT = 2048, PAD = 2;   // floats per sprite, atlas size, gap between sprites
  let gl = null, glc = null, topc = null, tried = false, prog, U = {}, vao, buf, tex;
  let slots = new Map(), ax = 0, ay = 0, arow = 0, gen = 0, dirty = false;
  let work = [], occ = [], data = new Float32Array(FL * 2048), nodes = null;
  const VS = `#version 300 es
layout(location=0) in vec4 a; layout(location=1) in vec3 b; layout(location=2) in vec4 uv;
uniform vec4 v; out vec2 t;
void main(){ vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); vec2 p = a.xy - v.xy; vec2 s = p + a.zw + q * b.xy;
  float d = clamp((p.y + b.z + 400.) / (v.w + 1000.), 0., 1.);
  gl_Position = vec4(s.x / v.z * 2. - 1., 1. - s.y / v.w * 2., 1. - 2. * d, 1.); t = mix(uv.xy, uv.zw, q); }`;
  const FS = `#version 300 es
precision mediump float; in vec2 t; uniform sampler2D s; uniform float cut; out vec4 o;
void main(){ o = texture(s, t); if (o.a < cut) discard; }`;
  function build() {
    const sh = (k, src) => { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); return s; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
    U = { v: gl.getUniformLocation(prog, 'v'), cut: gl.getUniformLocation(prog, 'cut') };
    vao = gl.createVertexArray(); gl.bindVertexArray(vao); buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    [0, 1, 2].forEach(i => { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); });
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 3, gl.RGBA8, AT, AT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    reset();
  }
  function reset() { slots = new Map(); ax = ay = arow = 0; gen++; nodes = null; }
  function init() {
    tried = true;
    if (want === '0') return;
    try {
      const mk = () => { const c = document.createElement('canvas'); c.className = 'maplayer'; mapC.parentNode.insertBefore(c, mapC.nextSibling); return c; };
      topc = mk(); glc = mk();   // inserted after the map, so the order is: map, workers, labels
      gl = glc.getContext('webgl2', { alpha: true, antialias: false, depth: true, premultipliedAlpha: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: want !== '1' });
      if (!gl) throw new Error('no webgl2');
      build(); gpuOn = true;
      glc.addEventListener('webglcontextlost', e => { e.preventDefault(); off(); });
      glc.addEventListener('webglcontextrestored', () => { try { build(); show(true); gpuOn = true; size(); } catch (e) { off(); } });
      size();
    } catch (e) { off(); }
  }
  function show(on) { for (const c of [glc, topc]) if (c) c.style.display = on ? '' : 'none'; }
  function off() { gpuOn = false; OVER = []; show(false); }
  function size() { if (!gpuOn || !cw) return; for (const c of [glc, topc]) { const w = Math.round(cw * DPR), h = Math.round(ch * DPR); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } } }
  // where a sprite canvas lives in the shared texture (uploaded the first time it is used); null = texture full
  function slot(c, key) {
    let s = slots.get(key); if (s) return s;
    const w = c.width, h = c.height;
    if (ax + w + PAD > AT) { ax = 0; ay += arow + PAD; arow = 0; }
    if (w > AT || ay + h + PAD > AT) return null;
    gl.texSubImage2D(gl.TEXTURE_2D, 0, ax, ay, gl.RGBA, gl.UNSIGNED_BYTE, c);
    s = [ax / AT, ay / AT, (ax + w) / AT, (ay + h) / AT];
    ax += w + PAD; arow = Math.max(arow, h); slots.set(key, s); dirty = true; return s;
  }
  // half-size copy of a big sprite: a cut-out doesn't need the full resolution
  const MASK = new Map();
  function mask(key, w, h, ox, oy, draw) {
    let c = MASK.get(key);
    if (!c) {
      if (MASK.size > 400) MASK.clear();
      c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h);
      const g = c.getContext('2d'), old = mx; mx = g; try { draw(ox, oy); } finally { mx = old; }
      MASK.set(key, c);
    }
    return c;
  }
  function put(n, q, uv) {
    if ((n + 1) * FL > data.length) { const d = new Float32Array(data.length * 2); d.set(data); data = d; }
    const o = n * FL;
    data[o] = q.x; data[o + 1] = q.y; data[o + 2] = q.dx; data[o + 3] = q.dy; data[o + 4] = q.w; data[o + 5] = q.h; data[o + 6] = q.z || 0;
    data[o + 7] = uv[0]; data[o + 8] = uv[1]; data[o + 9] = uv[2]; data[o + 10] = uv[3];
  }
  // the village's own trees, bushes and rocks never move: their cut-outs are only rebuilt when the ground layer is
  function nodeList(L) {
    if (nodes && nodes.L === L.ver) return nodes.list;
    const list = [];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const n = MAP.node[j * W + i]; if (!NODES.includes(n) || bAt(i, j) || pileAt(i, j)) continue;
      const s = nodeSpr(n, MAP.g[j * W + i], stageOf(i, j));
      list.push({ c: s.c, key: s.key, x: (i - j) * TW / 2, y: (i + j) * TH / 2, dx: -s.ox, dy: -s.oy, w: s.w, h: s.h, z: 0 });
    }
    nodes = { L: L.ver, list }; return list;
  }
  function flush(L, vw, vh) {
    const cx = camX - vw / 2, cy = camY - vh / 2;
    gl.viewport(0, 0, glc.width, glc.height); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (work.length) {
      gl.useProgram(prog); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bindTexture(gl.TEXTURE_2D, tex);
      let n = 0, nOcc = 0;
      for (let pass = 0; pass < 2; pass++) {   // a second pass only if the texture filled up: start it over with what is on screen now
        n = 0; let full = false;
        const run = (list, wx, wy) => { for (const q of list) { const X = q.x - wx, Y = q.y - wy; if (X < -260 || X > vw + 260 || Y < -60 || Y > vh + 320) continue; const uv = slot(q.c, q.key); if (!uv) { full = true; continue; } put(n++, q, uv); } };
        run(nodeList(L), cx, cy); run(occ, cx, cy); nOcc = n; run(work, cx, cy);
        if (!full) break; reset();
      }
      if (dirty) { gl.generateMipmap(gl.TEXTURE_2D); dirty = false; }
      gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, n * FL), gl.STREAM_DRAW);
      const at = first => { const o = first * FL * 4, st = FL * 4; gl.vertexAttribPointer(0, 4, gl.FLOAT, false, st, o); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, st, o + 16); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, st, o + 28); };
      gl.uniform4f(U.v, cx, cy, vw, vh);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      gl.colorMask(false, false, false, false); gl.disable(gl.BLEND); gl.uniform1f(U.cut, .5); at(0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nOcc);
      gl.colorMask(true, true, true, true); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(U.cut, .004); at(nOcc); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n - nOcc);
    }
    work = []; occ = [];
  }
  return {
    ready() { if (!tried && cw) init(); work = []; occ = []; return gpuOn; }, size, flush,
    // x, y are screen positions this frame; stored as world positions so the static cut-outs share one camera
    sprite(s, x, y, z) { work.push({ c: s.c, key: s.key, x: x + camX - cw / ZM / 2, y: y + camY - ch / ZM / 2, dx: -s.ox, dy: -s.oy + (z || 0), w: s.w, h: s.h, z: 0 }); },
    blocker(key, w, h, ox, oy, x, y, bias, draw) { if (gpuOn) occ.push({ c: mask(key, w, h, ox, oy, draw), key: 'm' + key, x: x + camX - cw / ZM / 2, y: y + camY - ch / ZM / 2, dx: -ox, dy: -oy, w, h, z: bias }); },
    top() { const g = topc.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, topc.width, topc.height); g.setTransform(DPR * ZM, 0, 0, DPR * ZM, 0, 0); return g; },
  };
})();
