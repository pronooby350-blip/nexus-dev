// A stand-in for the player of YouTube, for test-watch.mjs: it starts late, needs time after a jump, and its clock runs a little wrong, as on real devices.
(() => {
  const LEN = { aaaaaaaaaaa: 600, bbbbbbbbbbb: 300, ccccccccccc: 40 }, slow = 200 + Math.random() * 900, skew = 1 + (Math.random() - .5) * .004;
  class Player {
    constructor(el, o) {
      this.o = o; this.s = -1; this.at = 0; this.t = 0; this.r = 1; this.vol = 100; this.log = []; window.fakes = [...(window.fakes || []).filter(x => !x.dead), this];
      const f = document.createElement('iframe'); f.srcdoc = '<body style="margin:0;background:#123;color:#fff;font:40px sans-serif;display:grid;place-items:center;height:100vh"><b></b>'; el.replaceWith(f); this.f = f; this.i = setInterval(() => { const b = f.contentDocument?.querySelector('b'); if (b) b.textContent = `${this.id} ${this.getCurrentTime().toFixed(1)}`; if (this.s === 1 && this.getCurrentTime() >= this.getDuration()) this.go(0); }, 100); setTimeout(() => o.events.onReady({ target: this }), 300);
    }
    go(s) { if (s === this.s) return; this.at = this.getCurrentTime(); this.t = performance.now(); this.s = s; this.log.push(s); setTimeout(() => this.o.events.onStateChange({ data: s }), 5); }
    wait(ms, s) { clearTimeout(this.w); this.go(3); this.w = setTimeout(() => this.go(s), ms); }
    getCurrentTime() { return Math.min(this.getDuration() || 1e9, this.s === 1 ? this.at + (performance.now() - this.t) / 1000 * this.r * skew : this.at); }
    getDuration() { return LEN[this.id] || 0; } getPlayerState() { return this.s; } getPlaybackRate() { return this.r; } getVideoData() { return { isLive: false }; }
    setPlaybackRate(r) { this.at = this.getCurrentTime(); this.t = performance.now(); this.r = r; } setVolume(v) { this.vol = v; } mute() { this.m = true; } unMute() { this.m = false; }
    loadVideoById({ videoId, startSeconds }) { this.id = videoId; this.s = -1; this.at = startSeconds || 0; if (videoId === 'eeeeeeeeeee') return setTimeout(() => this.o.events.onError({ data: 150 }), 200); if (window.needTap) return this.go(5); this.wait(slow, 1); }
    playVideo() { if (this.s === 2 || (this.s === 5 && !window.needTap)) this.wait(60, 1); } pauseVideo() { clearTimeout(this.w); if (this.s === 1 || this.s === 3) this.go(2); } seekTo(x) { const was = this.s === 2 ? 2 : 1; this.log.push('seek ' + x.toFixed(1)); this.go(3); this.at = x; this.t = performance.now(); this.wait(slow, was); }
    stumble(ms) { this.wait(ms, 1); } tap() { this.s === 1 ? this.go(2) : this.wait(60, 1); } destroy() { this.dead = true; clearInterval(this.i); clearTimeout(this.w); this.f.remove(); }
  }
  window.YT = { Player }; setTimeout(() => window.onYouTubeIframeAPIReady?.(), 50);
})();
