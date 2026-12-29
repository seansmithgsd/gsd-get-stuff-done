'use strict';
// GSD cartridge collection. One file, no libraries, shared by play.gsdconsultantsllc.com and gsdconsultantsllc.com/showcase.
//   GSDCarts.icon(id, px)          -> promise of a small picture of a cartridge (for the game bar)
//   GSDCarts.mount(el, options)    -> a display case inside el
//   GSDCarts.open(options)         -> the display case full screen
// options: onPick(id) runs once the cartridge is seated; current: id already playing; sound(): true to allow the click
(function () {
  const GAMES = [
    { id: 'village', name: 'Village', line: 'Build it, staff it with AI', col: [18, 92, 62] },
    { id: 'puzzle', name: 'Puzzle', line: 'Match, clear, recruit', col: [22, 58, 140] },
    { id: 'super', name: 'Super', line: 'Run and jump in a tie', col: [134, 20, 38] },
    { id: 'swallow', name: 'Swallow', line: 'You are the sinkhole', col: [76, 34, 128] },
    { id: 'zroute', name: 'Z Route', line: 'Hold the lane', col: [150, 74, 12] },
    { id: 'rpg', name: 'Legend', line: 'Four crystals, one quest', col: [12, 92, 108] },
  ];
  const PLAT = '#e9e5dd', GOLD = '#e9b657', TW = 480, TH = 576;   // texture: 480 px per cartridge width
  const base = document.currentScript ? document.currentScript.src.replace(/[^/]*$/, '') : '/';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ------------------------------------------------------------ emblems, drawn in a 200 x 200 box around 0,0
  const E = {
    village(p) { p.moveTo(-88, 8); p.quadraticCurveTo(-40, -22, 0, -78); p.quadraticCurveTo(40, -22, 88, 8); p.lineTo(74, 22); p.lineTo(60, 14); p.lineTo(60, 76); p.lineTo(20, 76); p.lineTo(20, 34); p.arc(0, 34, 20, 0, Math.PI, true); p.lineTo(-20, 76); p.lineTo(-60, 76); p.lineTo(-60, 14); p.lineTo(-74, 22); p.closePath(); p.rect(-3, -104, 6, 30); p.moveTo(3, -104); p.lineTo(36, -94); p.lineTo(3, -84); p.closePath(); },
    puzzle(p) { const r = (x, y) => p.roundRect(x, y, 74, 74, 14); r(-82, -82); r(8, -82); r(-82, 8); p.moveTo(45, 0); p.lineTo(92, 45); p.lineTo(45, 92); p.lineTo(-2, 45); p.closePath(); },
    super(p) { p.moveTo(-34, -94); p.lineTo(34, -94); p.lineTo(20, -52); p.lineTo(-20, -52); p.closePath(); p.moveTo(-18, -42); p.lineTo(18, -42); p.lineTo(46, 58); p.lineTo(0, 100); p.lineTo(-46, 58); p.closePath(); },
    swallow(p) { p.arc(0, 0, 94, 0, 7); p.moveTo(74, 8); p.arc(0, 8, 74, 0, 7, true); p.moveTo(60, 16); p.arc(0, 16, 60, 0, 7); p.moveTo(40, 26); p.arc(0, 26, 40, 0, 7, true); },
    zroute(p) { p.moveTo(0, -102); p.lineTo(30, -56); p.lineTo(7, -62); p.lineTo(7, 92); p.lineTo(-7, 92); p.lineTo(-7, -62); p.lineTo(-30, -56); p.closePath(); p.moveTo(-92, 26); p.quadraticCurveTo(-60, -44, 0, -44); p.quadraticCurveTo(60, -44, 92, 26); p.quadraticCurveTo(54, -20, 0, -22); p.quadraticCurveTo(-54, -20, -92, 26); p.closePath(); p.moveTo(-26, 100); p.lineTo(0, 74); p.lineTo(26, 100); p.lineTo(0, 90); p.closePath(); },
    rpg(p) { const d = (x, y, w, h) => { p.moveTo(x, y - h); p.lineTo(x + w, y); p.lineTo(x, y + h); p.lineTo(x - w, y); p.closePath(); }; d(0, -52, 26, 46); d(0, 52, 26, 46); d(-62, 0, 26, 46); d(62, 0, 26, 46); },
  };
  let fonts = null;
  function loadFonts() {
    if (fonts) return fonts;
    const one = (n, f, d) => { if ([...document.fonts].some(x => x.family.replace(/["']/g, '') === n)) return document.fonts.load('40px "' + n + '"'); const F = new FontFace(n, `url(${base}fonts/${f})`, d); document.fonts.add(F); return F.load(); };
    return fonts = Promise.race([Promise.all([one('Bodoni Moda', 'bodoni-moda-latin-opsz-normal.woff2', { weight: '400 900' }), one('Jost', 'jost-latin-400-normal.woff2', { weight: '400' })]).catch(() => 0), new Promise(r => setTimeout(r, 2500))]);
  }
  // body outline, counter-clockwise, y up: a rounded slab with a narrower contact tongue at the bottom
  function outline() {
    const P = [], arc = (cx, cy, r, a, b, n) => { for (let k = 0; k <= n; k++) { const t = (a + (b - a) * k / n) * Math.PI / 180; P.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); } };
    arc(.36, -.565, .035, -90, 0, 4); P.push([.395, -.43]); arc(.455, -.385, .045, -90, 0, 6); arc(.44, .54, .06, 0, 90, 8); arc(-.44, .54, .06, 90, 180, 8); arc(-.455, -.385, .045, 180, 270, 6); P.push([-.395, -.43]); arc(-.36, -.565, .035, 180, 270, 4);
    return P;
  }
  // colour + relief (R height, G metal, B gloss) for one front face
  function art(g) {
    const mk = () => { const c = document.createElement('canvas'); c.width = TW; c.height = TH; return c; }, C = mk(), M = mk(), c = C.getContext('2d'), m = M.getContext('2d'), rgb = (k, a) => `rgba(${g.col.map(v => Math.min(255, Math.round(v * k))).join()},${a === undefined ? 1 : a})`;
    const hm = (h, metal, gloss) => `rgb(${h},${metal},${gloss})`;
    c.fillStyle = '#141517'; c.fillRect(0, 0, TW, TH); m.fillStyle = hm(128, 0, 235); m.fillRect(0, 0, TW, TH);
    // grip lines either side of the maker's mark
    for (let k = 0; k < 5; k++) for (const x of [36, 326]) { m.fillStyle = hm(84, 0, 200); m.fillRect(x, 27 + k * 10, 118, 5); m.fillStyle = hm(104, 0, 200); m.fillRect(x, 26 + k * 10, 118, 1); m.fillRect(x, 32 + k * 10, 118, 1); }
    // enamel label in a metal frame, with a watch-dial sunburst under the glaze
    const X = 34, Y = 94, W = 412, HH = 352, R = 20;
    c.fillStyle = PLAT; m.fillStyle = hm(150, 255, 215); for (const q of [c, m]) { q.beginPath(); q.roundRect(X, Y, W, HH, R); q.fill(); }
    m.strokeStyle = hm(136, 255, 215); m.lineWidth = 2; m.stroke();
    const gr = c.createRadialGradient(240, 262, 10, 240, 270, 290); gr.addColorStop(0, rgb(1.5)); gr.addColorStop(.5, rgb(.95)); gr.addColorStop(1, rgb(.4));
    c.fillStyle = gr; m.fillStyle = hm(112, 0, 250); for (const q of [c, m]) { q.beginPath(); q.roundRect(X + 6, Y + 6, W - 12, HH - 12, R - 5); q.fill(); }
    for (const [q, on, off] of [[c, rgb(1.9, .16), 'rgba(0,0,0,.13)'], [m, 'rgba(126,0,250,.5)', 'rgba(100,0,250,.5)']]) { q.save(); q.beginPath(); q.roundRect(X + 6, Y + 6, W - 12, HH - 12, R - 5); q.clip(); q.translate(240, 268); for (let k = 0; k < 180; k++) { q.rotate(Math.PI / 90); q.fillStyle = k % 2 ? on : off; q.beginPath(); q.moveTo(0, 0); q.lineTo(340, -4); q.lineTo(340, 4); q.fill(); } q.restore(); }
    // emblem and name: raised metal, stepped edges give it a bevel
    const path = new Path2D(); E[g.id](path);
    c.save(); m.save(); for (const q of [c, m]) { q.translate(240, 268); q.scale(1.34, 1.34); q.lineJoin = 'round'; }
    c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 16; c.shadowOffsetY = 7; c.fillStyle = PLAT; c.fill(path, 'nonzero'); c.shadowColor = 'transparent';
    m.fillStyle = hm(134, 255, 225); m.fill(path); m.save(); m.clip(path); m.fillStyle = hm(214, 255, 225); m.fillRect(-130, -130, 260, 260); for (let k = 6; k >= 0; k--) { m.strokeStyle = hm(136 + k * 11, 255, 225); m.lineWidth = 2 + k * 2.6; m.globalCompositeOperation = 'darken'; m.stroke(path); } m.restore();
    c.restore(); m.restore();
    const text = (s, y, font, fillC, h) => { for (const q of [c, m]) { q.font = font; q.textAlign = 'center'; q.textBaseline = 'alphabetic'; } c.fillStyle = fillC; c.fillText(s, 240, y); m.fillStyle = hm(h, 255, 225); m.fillText(s, 240, y); };
    text('GSD', 66, '600 44px "Bodoni Moda",Georgia,serif', PLAT, 172);
    // gold contacts
    for (let k = 0; k < 13; k++) { const x = 66 + k * 27; c.fillStyle = GOLD; c.beginPath(); c.roundRect(x, 512, 19, 50, 4); c.fill(); m.fillStyle = hm(156, 255, 225); m.beginPath(); m.roundRect(x, 512, 19, 50, 4); m.fill(); }
    return [C, M];
  }
  // the same cartridge as a plain picture, for browsers without WebGL
  function flat(g, px) {
    const [C] = art(g), k = px / TW * 1, c = document.createElement('canvas'); c.width = Math.ceil(px); c.height = Math.ceil(px * 1.2);
    const x = c.getContext('2d'); x.scale(px, px); x.translate(.5, .6); x.beginPath(); outline().forEach(([a, b], i) => i ? x.lineTo(a, -b) : x.moveTo(a, -b)); x.closePath(); x.clip(); x.drawImage(C, -.5, -.6, 1, 1.2);
    const s = x.createLinearGradient(-.5, -.6, .5, .6); s.addColorStop(0, 'rgba(255,255,255,.20)'); s.addColorStop(.42, 'rgba(255,255,255,.03)'); s.addColorStop(.43, 'rgba(255,255,255,0)'); x.fillStyle = s; x.fillRect(-.5, -.6, 1, 1.2); return c;
  }

  // ------------------------------------------------------------ renderer
  const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n;
uniform mat3 r; uniform vec3 at; uniform vec2 v; uniform float flip; uniform float floorY;
out vec3 N; out vec3 P; out vec2 uv; out vec3 L; out float below;
void main(){ L=n; N=r*n; P=r*p; uv=vec2(p.x+.5,(.6-p.y)/1.2); float k=4.2/(4.2-P.z); vec2 s=at.xy+vec2(P.x,-P.y)*at.z*k;
  below=0.; if(flip>.5){ s.y=2.*floorY-s.y; below=(s.y-floorY)/at.z; }
  gl_Position=vec4(s.x/v.x*2.-1.,1.-s.y/v.y*2.,-P.z*.5,1.); }`;
  const FS = `#version 300 es
precision highp float; precision highp sampler2DArray;
in vec3 N; in vec3 P; in vec2 uv; in vec3 L; in float below; out vec4 o;
uniform sampler2DArray ca, ma; uniform float id, flip, alpha, glow; uniform mat3 r; uniform vec2 l;
float box(float x,float c,float w,float s){ return smoothstep(c-w-s,c-w,x)-smoothstep(c+w,c+w+s,x); }
// the studio: one long overhead light, two upright strips that follow the pointer, a dim floor
vec3 env(vec3 d, float q){ float s=mix(.55,.05,q); float a=atan(d.x,max(d.z,.05)+.35); float lx=(l.x-.5)*1.7;
  float c=.05+.12*smoothstep(-.6,1.,d.y)+.20*box(a,lx-.1,.55,.7)*smoothstep(-.9,.6,d.y);
  c+=1.55*box(a,lx-.62,.10,s)*smoothstep(-.75,.1,d.y); c+=.80*box(a,lx+.78,.06,s)*smoothstep(-.6,.2,d.y);
  c+=1.15*box(d.y,.70+(.5-l.y)*.35,.10,s*.8)*smoothstep(1.5,.2,abs(a)); c+=.10*box(d.y,-.55,.12,.3);
  return c*mix(vec3(.90,.95,1.),vec3(1.,.965,.91),clamp(c,0.,1.)); }
void main(){ vec3 col=vec3(.020,.022,.025); vec3 n=L; float metal=0., q=.92;
  float face=smoothstep(.93,.995,L.z);
  if(L.z>.5){ vec3 t=vec3(uv,id); col=pow(texture(ca,t).rgb,vec3(2.2)); vec3 m=texture(ma,t).rgb; metal=m.g; q=m.b;
    vec2 e=vec2(1.6/480.,1.6/576.); float hx=texture(ma,vec3(uv+vec2(e.x,0.),id)).r-texture(ma,vec3(uv-vec2(e.x,0.),id)).r; float hy=texture(ma,vec3(uv+vec2(0.,e.y),id)).r-texture(ma,vec3(uv-vec2(0.,e.y),id)).r;
    n=normalize(n+vec3(-hx,hy,0.)*face*mix(1.5,3.4,metal)); }
  else if(L.z<-.5){ float w=box(uv.y,.40,.20,.004)*box(uv.x,.5,.34,.004); col=mix(col,vec3(.02),w); }
  vec3 w=normalize(r*n), V=normalize(vec3(-P.xy*vec2(3.0,1.8)+vec2(P.y*.9,0.),3.2)), R=reflect(-V,w); float f=pow(1.-max(dot(w,V),0.),5.);
  float dif=.32+.68*max(dot(w,normalize(vec3((l.x-.5)*1.6,.75-l.y*.4,1.))),0.);
  vec3 spec=env(R,q);
  vec3 lac=col*dif*1.25+min(spec,vec3(1.1))*(.060+.9*f), met=col*(spec*1.30+.30*dif+.10*smoothstep(-.4,.6,w.y));
  vec3 c=mix(lac,met,metal); c+=col*glow*.35; c=c/(1.+c*.42); c=pow(c,vec3(1./2.2));
  float a=alpha; if(flip>.5) a*=.26*(1.-smoothstep(0.,.20,below));
  o=vec4(c*a,a); }`;
  function mesh() {
    const O = outline(), n = O.length, D = .085, B = .03, V = [], I = [], nor = O.map((p, i) => { const a = O[(i + n - 1) % n], b = O[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], q = Math.hypot(dx, dy) || 1; return [dy / q, -dx / q]; });
    const ring = (ins, z, nx, nz) => { const s = V.length / 6; O.forEach((p, i) => V.push(p[0] - nor[i][0] * ins, p[1] - nor[i][1] * ins, z, nor[i][0] * nx, nor[i][1] * nx, nz)); return s; };
    const join = (a, b) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; I.push(a + i, b + i, b + j, a + i, b + j, a + j); } };
    const cap = (s, z, nz) => { const c = V.length / 6; V.push(0, 0, z, 0, 0, nz); for (let i = 0; i < n; i++) I.push(c, s + i, s + (i + 1) % n); };
    const rs = []; cap(rs[0] = ring(B, D, 0, 1), D, 1);
    for (let k = 0; k <= 5; k++) { const t = k / 5 * Math.PI / 2; rs.push(ring(B * (1 - Math.sin(t)), D - B * (1 - Math.cos(t)), Math.sin(t), Math.cos(t))); }
    for (let k = 5; k >= 0; k--) { const t = k / 5 * Math.PI / 2; rs.push(ring(B * (1 - Math.sin(t)), -D + B * (1 - Math.cos(t)), Math.sin(t), -Math.cos(t))); }
    for (let k = 1; k < rs.length; k++) join(rs[k - 1], rs[k]);
    cap(rs[rs.length - 1], -D, -1);
    return { v: new Float32Array(V), i: new Uint16Array(I) };
  }
  function renderer(cv, anySpeed) {
    const gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: !!anySpeed, failIfMajorPerformanceCaveat: !anySpeed });
    if (!gl) return null;
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    const U = {}; for (const k of ['r', 'at', 'v', 'flip', 'floorY', 'ca', 'ma', 'id', 'alpha', 'l', 'glow']) U[k] = gl.getUniformLocation(pr, k);
    const M = mesh(); gl.bindVertexArray(gl.createVertexArray()); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, M.v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, M.i, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    const A = GAMES.map(art), an = gl.getExtension('EXT_texture_filter_anisotropic');
    [0, 1].forEach(k => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture()); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 9, gl.RGBA8, TW, TH, GAMES.length); A.forEach((a, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, TW, TH, 1, gl.RGBA, gl.UNSIGNED_BYTE, a[k])); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (an) gl.texParameterf(gl.TEXTURE_2D_ARRAY, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); });
    gl.uniform1i(U.ca, 0); gl.uniform1i(U.ma, 1); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    return {
      gl,
      frame(w, h, light) { gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform2f(U.v, w, h); gl.uniform2f(U.l, light[0], light[1]); },
      // yaw/pitch/roll in radians, x/y centre and s width in CSS pixels
      cart(i, x, y, s, yaw, pitch, roll, alpha, floorY, glow) {
        const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch), cz = Math.cos(roll || 0), sz = Math.sin(roll || 0);
        const m = [cy * cz, sx * sy * cz + cx * sz, -cx * sy * cz + sx * sz, -cy * sz, -sx * sy * sz + cx * cz, cx * sy * sz + sx * cz, sy, -sx * cy, cx * cy];
        gl.uniformMatrix3fv(U.r, false, m); gl.uniform3f(U.at, x, y, s); gl.uniform1f(U.id, i); gl.uniform1f(U.alpha, alpha); gl.uniform1f(U.glow, glow || 0);
        if (floorY != null) { gl.uniform1f(U.flip, 1); gl.uniform1f(U.floorY, floorY); gl.drawElements(gl.TRIANGLES, M.i.length, gl.UNSIGNED_SHORT, 0); gl.clear(gl.DEPTH_BUFFER_BIT); }
        gl.uniform1f(U.flip, 0); gl.drawElements(gl.TRIANGLES, M.i.length, gl.UNSIGNED_SHORT, 0); gl.clear(gl.DEPTH_BUFFER_BIT);
      },
      end() { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
    };
  }

  // ------------------------------------------------------------ small pictures for the game bar (one short-lived renderer makes them all)
  let icons = null;
  function icon(id, px) {
    icons = icons || loadFonts().then(() => {
      const out = {}, s = 132, w = Math.round(s * 1.16), h = Math.round(s * 1.36);
      try { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const r = renderer(cv, true); if (!r) throw 0; GAMES.forEach((g, i) => { r.frame(w, h, [.34, .30]); r.cart(i, w / 2, h / 2, s, -.30, .10, 0, 1, null, .25); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(cv, 0, 0); out[g.id] = c.toDataURL(); }); r.end(); }
      catch (e) { GAMES.forEach(g => { out[g.id] = flat(g, s).toDataURL(); }); }
      return out;
    });
    return icons.then(o => { const im = new Image(); im.src = o[id]; im.alt = ''; if (px) im.style.height = px + 'px'; im.draggable = false; return im; });
  }

  // ------------------------------------------------------------ the display case
  const CSS = `
.gc{position:relative;width:100%;height:100%;overflow:hidden;color:#FBF8F5;font-family:'Jost','Helvetica Neue',Arial,sans-serif;font-weight:400;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
.gc canvas.gc3{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1}
.gc .gcb{position:absolute;z-index:3;background:none;border:0;padding:0;margin:0;color:inherit;font:inherit;cursor:pointer;touch-action:manipulation}
.gc .gcb:focus-visible{outline:1px solid #FBF8F5;outline-offset:6px;border-radius:6px}
.gc .gcb span{position:absolute;left:-34%;right:-34%;top:calc(100% + var(--gap));text-align:center;line-height:1.2;transition:opacity 300ms}
.gc .gcb b{display:block;font-family:'Bodoni Moda','Times New Roman',serif;font-weight:500;font-size:var(--fs)}
.gc .gcb small{display:block;margin-top:.25em;font-size:var(--ss);color:#A9A8A4}
.gc .gcb img{position:absolute;left:50%;top:50%;width:100%;transform:translate(-50%,-50%);transition:transform 260ms cubic-bezier(.2,.8,.2,1)}
.gc .gcb:hover img{transform:translate(-50%,-56%) scale(1.04)}
.gc.busy .gcb{pointer-events:none}.gc.busy .gcb span{opacity:0}
.gc .deck{position:absolute;z-index:2;left:50%;bottom:0;width:min(560px,86%);height:var(--dk);transform:translateX(-50%);background:linear-gradient(#24272a,#0d0e0f 34%,#08090a);border-radius:14px 14px 0 0;box-shadow:inset 0 1px 0 rgba(255,255,255,.28),inset 0 -30px 40px #000,0 -20px 60px rgba(0,0,0,.5)}
.gc .deck::before{content:'';position:absolute;left:50%;top:0;width:calc(var(--cw)*1.16);height:7px;transform:translate(-50%,-3px);background:#000;border-radius:4px;box-shadow:0 1px 0 rgba(255,255,255,.22)}
.gc .deck i{position:absolute;left:50%;top:44%;width:calc(var(--cw)*.9);height:2px;transform:translateX(-50%) scaleX(.12);border-radius:2px;background:#55585b;transition:transform 420ms cubic-bezier(.2,.8,.2,1),background 200ms,box-shadow 300ms}
.gc.on .deck i{transform:translateX(-50%) scaleX(1);background:rgb(var(--lit));box-shadow:0 0 18px 3px rgba(var(--lit),.8)}
.gcfull{position:fixed;inset:0;z-index:60;background:radial-gradient(90% 60% at 50% 30%,#212427 0,#121314 55%,#08090a 100%);opacity:0;transition:opacity 260ms ease}
.gcfull.in{opacity:1}
.gcfull .gctop{position:absolute;z-index:4;top:0;left:0;right:0;display:flex;justify-content:space-between;align-items:center;padding:calc(env(safe-area-inset-top,0px) + 14px) 18px 0;color:#FBF8F5}
.gcfull .gctop h2{margin:0;font-family:'Bodoni Moda','Times New Roman',serif;font-weight:500;font-size:clamp(20px,2.6vw,30px)}
.gcfull .gctop button{background:none;border:1px solid rgba(251,248,245,.55);border-radius:2px;color:#FBF8F5;font:400 15px 'Jost',Arial,sans-serif;padding:8px 16px;cursor:pointer}
.gcfull .gctop button:hover{background:#FBF8F5;color:#101112}
@media (prefers-reduced-motion:reduce){.gc *,.gcfull{transition:none!important}}`;
  let styled = false;
  function style() { if (styled) return; styled = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
  let AC = null;
  function click() {   // a soft two-part "seat" sound
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); const t = AC.currentTime;
      [[0, 150, 60, .5, .07], [.055, 90, 42, .7, .12]].forEach(([d, a, b, v, len]) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(a, t + d); o.frequency.exponentialRampToValueAtTime(b, t + d + len); g.gain.setValueAtTime(v * .35, t + d); g.gain.exponentialRampToValueAtTime(.001, t + d + len); o.connect(g).connect(AC.destination); o.start(t + d); o.stop(t + d + len + .02); });
      const n = AC.createBuffer(1, 900, AC.sampleRate), D = n.getChannelData(0); for (let i = 0; i < 900; i++) D[i] = (Math.random() * 2 - 1) * (1 - i / 900) ** 3; const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = n; g.gain.value = .12; s.connect(g).connect(AC.destination); s.start(t + .05);
    } catch (e) {}
  }
  const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x), mix = (a, b, t) => a + (b - a) * t;

  function mount(el, opt) {
    opt = opt || {}; style();
    const root = document.createElement('div'); root.className = 'gc'; el.appendChild(root);
    const cv = document.createElement('canvas'); cv.className = 'gc3'; root.appendChild(cv);
    const deck = document.createElement('div'); deck.className = 'deck'; deck.innerHTML = '<i></i>'; root.appendChild(deck);
    const C = GAMES.map((g, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'gcb'; b.setAttribute('aria-label', 'Play ' + g.name + ': ' + g.line); b.innerHTML = `<span><b>${g.name}</b><small>${opt.current === g.id ? 'Playing now' : g.line}</small></span>`; root.appendChild(b);
      const c = { g, i, b, x: 0, y: 0, up: 0, yaw: 0, pit: 0, hot: 0, tx: 0, ty: 0 };
      b.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') hot = c; }); b.addEventListener('pointerleave', () => { if (hot === c) hot = null; });
      b.addEventListener('focus', () => { if (b.matches(':focus-visible')) { hot = c; c.tx = 0; c.ty = 0; } }); b.addEventListener('blur', () => { if (hot === c) hot = null; });
      b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); c.tx = (e.clientX - r.left) / r.width - .5; c.ty = (e.clientY - r.top) / r.height - .5; });
      b.addEventListener('click', () => pick(c)); return c;
    });
    let R = null, hot = null, going = null, w = 0, h = 0, s = 100, dk = 70, floor = [], L = [.36, .3], T = [.36, .3], moved = -1e9, dead = false, raf = 0, seen = true, born = 0, plain = false;
    function layout() {
      w = root.clientWidth; h = root.clientHeight; if (!w || !h) return;
      const top = opt.top || 0, cols = w >= 860 || h < 430 ? 6 : w >= 560 || h < 600 ? 3 : 2, rows = 6 / cols; dk = Math.round(Math.min(84, Math.max(46, h * .10)));
      const fs = cols === 6 && w < 860 ? 14 : Math.max(16, Math.min(27, w / cols * .115)), ss = Math.max(12.5, fs * .58), lab = h < 430 ? fs * 1.6 : fs * 1.3 + ss * 3.1;
      const ch = (h - top - dk - 24) / rows, cw = Math.min(w * .96, 1500) / cols; s = Math.max(40, Math.min(cw * .76, (ch - lab - 26) / 1.32));
      const x0 = (w - cw * cols) / 2; floor = [];
      C.forEach((c, i) => { const q = i % cols, r = Math.floor(i / cols), rowH = s * 1.2 + 14 + lab, y0 = top + ch * r + (ch - rowH) / 2; c.x = x0 + cw * (q + .5); c.y = y0 + s * .6; c.fl = y0 + s * 1.2 + 5; Object.assign(c.b.style, { left: c.x - s / 2 + 'px', top: y0 + 'px', width: s + 'px', height: s * 1.2 + 'px' }); c.b.querySelector('small').hidden = h < 430; });
      root.style.setProperty('--fs', fs + 'px'); root.style.setProperty('--ss', ss + 'px'); root.style.setProperty('--gap', '22px'); root.style.setProperty('--dk', dk + 'px'); root.style.setProperty('--cw', Math.min(s * 1.25, 230) + 'px');
      const d = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(w * d); cv.height = Math.round(h * d);
    }
    function done(c) { if (opt.onPick) opt.onPick(c.g.id); if (!opt.keep) return; setTimeout(() => { going = null; root.classList.remove('busy', 'on'); }, 900); }
    function pick(c) {
      if (going) return; root.style.setProperty('--lit', c.g.col.map(v => Math.min(255, Math.round(v * 1.7 + 40))).join());
      if (plain || calm) { root.classList.add('on'); if (!opt.sound || opt.sound()) click(); going = { c, t: performance.now(), hit: true }; return setTimeout(() => done(c), 200); }
      going = { c, t: performance.now(), hit: false, up: c.up, yaw: c.yaw, pit: c.pit }; root.classList.add('busy');
    }
    function frame(t) {
      raf = requestAnimationFrame(frame); if (!seen || document.hidden || !R || !w) return;
      if (!born) born = t;
      if (t - moved > 2200 && !calm) T = [.5 + .40 * Math.sin(t / 2600), .32 + .10 * Math.sin(t / 3700)];
      L[0] += (T[0] - L[0]) * .06; L[1] += (T[1] - L[1]) * .06;
      R.frame(w, h, L);
      const S2 = Math.min(s * 1.25, 230), slot = h - dk;
      C.forEach((c, i) => {
        if (going && going.c === c && !calm) return;
        const e = calm ? 1 : ease((t - born - i * 70) / 620), on = hot === c && !going ? 1 : 0, dim = going ? 1 - ease((t - going.t) / 320) * .8 : 1;
        c.hot += (on - c.hot) * .14; const by = calm ? -.16 : -.10 - (L[0] - .5) * .55 + .04 * Math.sin(t / 1900 + i);
        c.yaw += (mix(by, c.tx * 1.05, on) - c.yaw) * .13; c.pit += (mix(.03, c.ty * -.62, on) - c.pit) * .13;
        const lift = c.hot * s * .085; R.cart(i, c.x, c.y - lift + (1 - e) * 46, s * (1 + c.hot * .07), c.yaw, c.pit, 0, e * dim, c.fl + lift * .9, c.hot * .5);
      });
      if (going && !calm) {   // lift, one full turn over the slot, then down until it clicks
        const c = going.c, q = (t - going.t) / 1000, a = ease(q / .62), dn = Math.max(0, Math.min(1, (q - .72) / .24)), sc = mix(s * 1.07, S2, a);
        const hover = slot - S2 * .80, seat = slot + S2 * .02, x = mix(c.x, w / 2, a), y = mix(c.y - s * .085, hover, a) - Math.sin(a * Math.PI) * h * .06, yy = dn > 0 ? mix(hover, seat, dn * dn) : y;
        const jolt = going.hit ? Math.sin((q - .96) * 60) * 3 * Math.exp(-(q - .96) * 16) : 0;
        R.cart(c.i, x, yy + jolt, sc, mix(going.yaw, 0, a) + a * Math.PI * 2, mix(going.pit, 0, a), 0, 1, null, .3 + (going.hit ? 1.1 * Math.exp(-(q - .96) * 3) : 0));
        if (q >= .96 && !going.hit) { going.hit = true; root.classList.add('on'); if (!opt.sound || opt.sound()) click(); if (navigator.vibrate) try { navigator.vibrate(18); } catch (e) {} setTimeout(() => { if (!dead) done(c); }, 420); }
      }
    }
    const mv = e => { const r = root.getBoundingClientRect(); T = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; moved = performance.now(); };
    root.addEventListener('pointermove', mv, { passive: true });
    const ro = new ResizeObserver(layout); ro.observe(root); let io = null;
    if (window.IntersectionObserver) { io = new IntersectionObserver(es => { seen = es[0].isIntersecting; if (!seen) born = 0; }); io.observe(root); }
    function noGL() { plain = true; R = null; cv.style.display = 'none'; C.forEach(c => { if (!c.b.querySelector('img')) c.b.appendChild(flat(c.g, 400).toDataURL ? Object.assign(new Image(), { src: flat(c.g, 400).toDataURL(), alt: '', draggable: false }) : ''); }); }
    loadFonts().then(() => {
      if (dead) return; layout();
      try { R = renderer(cv, /[?&]gl=1/.test(location.search)); } catch (e) { R = null; }
      if (!R) { cv.style.display = 'none'; noGL(); return; }
      cv.addEventListener('webglcontextlost', () => { if (!dead) noGL(); }); raf = requestAnimationFrame(frame);
    });
    return { root, close() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); if (io) io.disconnect(); if (R) R.end(); root.remove(); } };
  }

  let full = null;
  function open(opt) {
    if (full) return; opt = Object.assign({}, opt); style();
    const o = document.createElement('div'); o.className = 'gcfull'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'The collection'); o.innerHTML = '<div class="gctop"><h2>The collection</h2><button type="button">Close</button></div>'; document.body.appendChild(o);
    const was = document.activeElement, pick = opt.onPick, h = document.createElement('div'); h.style.cssText = 'position:absolute;inset:0'; o.insertBefore(h, o.firstChild);
    const shut = () => { if (!full) return; full = null; o.classList.remove('in'); removeEventListener('keydown', key); setTimeout(() => { m.close(); o.remove(); }, 280); if (was && was.focus) was.focus({ preventScroll: true }); };
    const key = e => { if (e.key === 'Escape') shut(); e.stopPropagation(); };
    opt.top = 62; opt.onPick = id => { if (pick) pick(id); shut(); };
    const m = mount(h, opt); full = { close: shut }; o.querySelector('.gctop button').addEventListener('click', shut); addEventListener('keydown', key, true);
    requestAnimationFrame(() => requestAnimationFrame(() => o.classList.add('in'))); setTimeout(() => o.classList.add('in'), 60);
    return full;
  }
  window.GSDCarts = { games: GAMES, icon, mount, open };
})();
