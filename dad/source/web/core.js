// Step rules shared by both builds. The Roblox copy (Core.lua) must match this file line for line in behavior.
export class Core {
  constructor(job, scale, cb) { this.job = job; this.steps = job.steps; this.scale = scale; this.cb = cb; this.i = -1; this.ctx = {}; this.done = {}; this.missed = []; this.notes = []; this.cook = null; this.waits = {}; this.spot = null; this.over = false; this.trace = []; }
  start() { this.goto(0); }
  applies(s) { if (s.when) for (const k in s.when) if (!s.when[k].includes(this.ctx[k])) return false; return !(s.needs && !this.done[s.needs]); }
  goto(i) {
    const S = this.steps;
    while (i < S.length) {
      if (!this.applies(S[i])) { i++; continue; }
      if (S[i].a.k === 'cook') { const a = S[i].a; this.cook = { t: 0, a, s: S[i] }; this.trace.push('cook' + S[i].n); this.cb.fx(S[i].fx, S[i]); this.cb.say(S[i].say); i++; continue; }
      break;
    }
    this.i = i;
    if (i >= S.length) { this.over = true; this.trace.push('end' + this.stars()); this.cb.finish(this.stars(), this.missed, this.notes); return; }
    if (S[i].spot !== this.spot) { this.spot = S[i].spot; this.cb.spot(this.spot); }
    for (const s of this.open()) if (s.pre && !s._pre) { s._pre = true; this.cb.fx(s.pre, s); }
    this.cb.step(S[i], this.open());
  }
  open() { // steps the player may do right now: skippable ones up to and including the next MUST, all at this spot
    const o = [], S = this.steps;
    for (let j = this.i; j >= 0 && j < S.length; j++) { const s = S[j]; if (!this.applies(s)) continue; if (s.a.k === 'cook' || s.spot !== this.spot) break; o.push(s); if (s.must) break; }
    return o;
  }
  miss(s) { this.missed.push(s); this.trace.push('miss' + s.n); this.cb.miss(s); }
  complete(s) {
    if (this.over || !this.open().includes(s)) return false;
    const j = this.steps.indexOf(s);
    for (let q = this.i; q < j; q++) { const x = this.steps[q]; if (this.applies(x) && !x.must) this.miss(x); }
    if (this.cook && s.must) { const c = this.cook, a = c.a; this.cook = null; const r = c.t < a.min ? 'early' : c.t > a.max ? 'late' : 'ok'; this.trace.push(r + c.s.n); if (r !== 'ok') { this.notes.push(a[r]); this.cb.note(a[r]); } else this.cb.note('Perfect timing.'); }
    if (s.a.k === 'choose') this.ctx[s.a.key] = s._pick;
    this.done[s.n] = true; this.trace.push('do' + s.n);
    this.cb.fx(s.fx, s); this.cb.did(s);
    this.goto(j + 1); return true;
  }
  skip() { const s = this.steps[this.i]; if (this.over || !s || s.must) return false; this.miss(s); this.goto(this.i + 1); return true; }
  tick(dt) {
    if (this.over) return;
    if (this.cook) this.cook.t += dt * this.scale;
    const s = this.steps[this.i];
    if (s && s.a.k === 'wait') { this.waits[s.n] = (this.waits[s.n] || 0) + dt; if (this.waits[s.n] >= s.a.real) this.complete(s); }
  }
  stars() { const bad = this.missed.length + this.notes.length; return bad === 0 ? 3 : bad <= 3 ? 2 : 1; }
}
