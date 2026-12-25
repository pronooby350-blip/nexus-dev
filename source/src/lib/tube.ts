import { clock } from './ticks';
// One YouTube player that follows a shared clock. It is the official player of YouTube, and each person has their own, so nothing is copied or sent on.
export interface Plan { k: string; v: string; play: boolean; at: number; t: number }
// len: seconds, 0 while unknown. self: this person paused it. stuck: the browser wants a tap first. gap: seconds behind the clock.
export interface View { len: number; self: boolean; stuck: boolean; err: number; live: boolean; gap: number }
// The code of YouTube listens in the window where its player is, so each window loads its own.
const apis = new WeakMap<Window, Promise<any>>();
const load = (win: Window) => { const had = apis.get(win); if (had) return had; const p = new Promise<any>((ok, no) => { const w = win as any, document = win.document; if (w.YT?.Player) return ok(w.YT); const s = document.createElement('script'), was = w.onYouTubeIframeAPIReady; w.onYouTubeIframeAPIReady = () => { was?.(); ok(w.YT); }; s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { s.remove(); apis.delete(win); no(new Error('blocked')); }; document.head.append(s); }); apis.set(win, p); return p; };
export const placeAt = (p: Plan, now: number) => p.at + (p.play ? Math.max(0, now - p.t) / 1000 : 0);
const FRESH: View = { len: 0, self: false, stuck: false, err: 0, live: false, gap: 0 };
export class Tube {
  private p: any = null; private plan: Plan | null = null; private item = ''; private gone = false; private stop = () => { }; private view = FRESH; private told = '';
  private seekAt = 0; private jumps = 0; private lag = .4; private oursAt = 0; private triedAt = 0; private since = 0; private gaps: number[] = []; private level = .6; private quiet = false; private heard = -1; private held = false;
  // now: the time of the server. end: the video is over, or cannot be shown here.
  constructor(box: HTMLElement, private now: () => number, private on: (v: View) => void, private end: (k: string, bad?: boolean) => void) {
    const document = box.ownerDocument, el = document.createElement('div'); box.replaceChildren(el);
    load(document.defaultView!).then(YT => { if (this.gone) return; const p = new YT.Player(el, { host: 'https://www.youtube-nocookie.com', width: '100%', height: '100%', playerVars: { autoplay: 1, playsinline: 1, rel: 0, disablekb: 1, iv_load_policy: 3, controls: document.fullscreenEnabled ? 0 : 1, origin: location.origin }, events: { onReady: () => { if (this.gone) return; this.p = p; const f = box.querySelector('iframe'); if (f) f.title = 'YouTube video'; this.stop = clock(200, () => this.tick()); this.tick(); }, onStateChange: (e: any) => this.state(e.data), onError: (e: any) => this.fail(+e.data || 5) } }); }, () => this.fail(-1));
  }
  set(plan: Plan) { this.plan = plan; this.tick(); }
  volume(v: number) { this.level = v; this.loud(); }
  // Goes on with the others after this person paused it for themselves.
  back() { this.show({ self: false }); this.triedAt = 0; this.p?.playVideo(); this.tick(); }
  close() { this.gone = true; this.stop(); try { this.p?.destroy(); } catch { /* it never started */ } this.p = null; }
  private show(o: Partial<View>) { const v = { ...this.view, ...o }; if (JSON.stringify(v) === JSON.stringify(this.view)) return; this.view = v; if (!this.gone) this.on(v); }
  private loud() { const n = this.quiet ? 0 : Math.round(this.level * 100); if (!this.p || n === this.heard) return; this.heard = n; this.p.setVolume(n); if (this.level) this.p.unMute(); else this.p.mute(); }
  private fail(err: number) { if (this.gone) return; this.show({ err }); const k = this.item; if (err > 0) setTimeout(() => { if (!this.gone && this.item === k) this.over(k, true); }, 5000); }
  private over(k: string, bad = false) { if (this.told === k) return; this.told = k; this.end(k, bad); setTimeout(() => { if (this.told === k) this.told = ''; }, 4000); }
  private pause() { this.oursAt = performance.now(); this.p.pauseVideo(); }
  private seek(s: number) { this.oursAt = performance.now(); this.seekAt = performance.now(); this.gaps = []; this.rate(1); this.p.seekTo(Math.max(0, s), true); }
  private rate(r: number) { if (this.p.getPlaybackRate() !== r) this.p.setPlaybackRate(r); }
  private state(s: number) {
    const p = this.plan; if (!this.p || !p) return; if (s === 0 && p.play && this.item === p.k) this.over(p.k);
    if (s === 1) { this.gaps = []; this.show({ stuck: false, ...(p.play && { self: false }) }); }
    // A pause that did not come from here: this person pressed the video.
    if (s === 2 && p.play && this.now() > p.t + 700 && performance.now() - this.oursAt > 1500 && !(this.view.len && placeAt(p, this.now()) > this.view.len - 2)) this.show({ self: true }); this.tick();
  }
  private tick() {
    const p = this.plan, y = this.p, at = performance.now(); if (!p || !y || this.gone) return; const now = this.now(), want = placeAt(p, now), early = p.play && now < p.t;
    if (p.k !== this.item) { this.item = p.k; this.since = this.oursAt = this.seekAt = at; this.gaps = []; this.quiet = early || !p.play; this.show(FRESH); this.loud(); y.loadVideoById({ videoId: p.v, startSeconds: Math.max(0, want) }); return; }
    if (this.view.err) return; const st = y.getPlayerState(), cur = y.getCurrentTime() || 0, len = y.getDuration() || 0; if (st === 1 && len) { let live = false; try { live = !!y.getVideoData?.().isLive; } catch { /* not told */ } this.show({ len, live }); }
    this.quiet = early || !p.play; this.loud();
    if (early || !p.play) { this.held = true; this.since = at; if (st === 1) this.pause(); else if (st === 2 && !this.view.live && Math.abs(cur - p.at) > .3 && at - this.seekAt > 1500) this.seek(p.at); return; }
    if (len && !this.view.live && want > len + 1.5) return this.over(p.k);
    // A fresh pause: wait a moment, the message that this person pressed it may be on its way.
    if (st === 2 && !this.held && at - this.since < 500) return;
    if (st !== 1) { if (st !== 3 && st !== 0 && !this.view.self) { if (at - this.triedAt > 1000) { this.triedAt = at; y.playVideo(); } if (at - this.since > 3500) this.show({ stuck: true }); } if (st === 0 && len && want < len - 2 && at - this.seekAt > 2000) this.seek(want + this.lag); return; }
    this.since = at; this.held = false; if (this.view.live) return;
    // A little behind or ahead: play a bit faster or slower until it fits, which nobody notices much. Far off: jump. How long a jump takes is learned from the last one.
    this.gaps.push(want - cur); if (this.gaps.length < 3) return; const last = this.gaps = this.gaps.slice(-3), gap = [...last].sort((a, b) => a - b)[1], off = Math.abs(gap); this.show({ gap: Math.round(gap * 10) / 10 });
    if (off > 1.2) { if (at - this.seekAt < 2500) return; if (at - this.jumps < 12000) this.lag = Math.min(4, Math.max(0, this.lag + gap * .7)); this.jumps = at; this.seek(want + this.lag); return; }
    const r = y.getPlaybackRate(); if (r === 1 ? off > .15 : off > .05 && r > 1 === gap > 0) this.rate(gap > 0 ? 1.25 : .75); else this.rate(1);
  }
}
