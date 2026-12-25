// Sound of the voice rooms. This runs beside the page, so a busy page does not make voices stutter. See src/lib/voice.ts.
const RATE = 24000, SIZE = 1440;
// The microphone, at 24000 samples a second and in pieces of 60 ms.
registerProcessor('ear', class extends AudioWorkletProcessor {
  constructor() { super(); this.out = new Float32Array(SIZE); this.n = 0; this.sum = 0; this.w = 0; }
  process([input]) {
    const x = input[0]; if (!x) return true; const step = sampleRate / RATE;
    for (let i = 0; i < x.length; i++) {
      let left = 1; for (;;) { const need = step - this.w; if (left < need - 1e-9) { this.sum += x[i] * left; this.w += left; break; } this.sum += x[i] * need; left -= need; this.out[this.n++] = this.sum / step; this.sum = this.w = 0; if (this.n === SIZE) { this.port.postMessage(this.out, [this.out.buffer]); this.out = new Float32Array(SIZE); this.n = 0; } if (left < 1e-9) break; }
    }
    return true;
  }
});
// The voice of one person. It waits for two pieces before it starts, so a late one leaves no hole.
registerProcessor('mouth', class extends AudioWorkletProcessor {
  constructor() { super(); this.q = []; this.has = 0; this.pos = 0; this.on = false; this.wait = 0; this.last = 0; this.level = 0; this.port.onmessage = e => { if (!e.data) { this.end = true; return; } this.q.push(e.data); this.has += e.data.length; while (this.has > SIZE * 8) { this.has -= this.q.shift().length; this.pos = 0; } }; }
  process(_, [out]) {
    if (this.end) return false; const o = out[0], step = RATE / sampleRate;
    if (!this.on && this.has) { this.wait += o.length / sampleRate; if (this.has >= SIZE * 2 || this.wait > .15) { this.on = true; this.wait = 0; } }
    for (let i = 0; i < o.length; i++) {
      if (this.on) {
        while (this.q.length && this.pos >= this.q[0].length) { this.pos -= this.q[0].length; this.has -= this.q.shift().length; }
        if (this.q.length) { const a = this.q[0], k = Math.floor(this.pos), f = this.pos - k, b = k + 1 < a.length ? a[k + 1] : this.q[1] ? this.q[1][0] : a[k]; this.last = a[k] * (1 - f) + b * f; this.pos += step; this.level = Math.min(1, this.level + .01); o[i] = this.last * this.level; continue; }
        this.on = false; this.pos = this.level = 0;
      }
      this.last *= .99; o[i] = this.last;
    }
    for (let c = 1; c < out.length; c++) out[c].set(o); return true;
  }
});
