// Клип сцены: сжатые кадры лежат одним файлом, WebCodecs достает нужный по номеру.
// Ключевой кадр каждые 8, поэтому назад крутится так же легко, как вперед.
const CAP = 26, hex = s => Uint8Array.from(s.match(/../g), b => parseInt(b, 16));
export const canDecode = 'VideoDecoder' in window && 'createImageBitmap' in window;

export class Clip {
  constructor(root, name, onframe) {
    Object.assign(this, { root, name, onframe, cache: new Map(), want: 0, busy: false, failed: false, n: 0 });
    this.stills = [];
  }
  get waits() { return this.stills.some(s => s && !s.ok && !s.bad) && !this.cache.size; } // легкий кадр еще в пути
  drop() { if (this.loading && !this.data && this.ab) { this.ab.abort(); this.loading = null; } } // сцена осталась далеко: не занимаем сеть
  async load() {
    if (this.loading) return this.loading;
    const ab = this.ab = new AbortController(), signal = ab.signal;
    return this.loading = (async () => {
      const u = `${this.root}public/film/${this.name}`;
      const [m, b] = await Promise.all([fetch(u + '.json', { signal }).then(r => r.json()), fetch(u + '.bin', { signal }).then(r => r.arrayBuffer())]);
      let o = 0; this.off = m.sizes.map(s => (o += s) - s);
      this.meta = m; this.data = b; this.n = m.sizes.length; this.pump();
    })().catch(() => { if (signal.aborted) return; this.failed = true; this.still(1); this.loading = null; });
  }
  still(i) { // запасные кадры: начало, середина, конец
    if (this.stills[i]) return;
    const im = this.stills[i] = new Image();
    im.onload = () => { im.ok = true; this.onframe(); };
    im.onerror = () => { im.bad = true; this.onframe(); }; im.fetchPriority = 'high';
    im.src = `${this.root}public/film/${this.name}-${'abc'[i]}.webp`;
  }
  config() { const m = this.meta; return { codec: m.codec, description: hex(m.desc), codedWidth: m.w, codedHeight: m.h, hardwareAcceleration: this.soft ? 'prefer-software' : 'no-preference', optimizeForLatency: true, colorSpace: { primaries: 'bt709', transfer: 'bt709', matrix: 'bt709', fullRange: false } }; }
  open() {
    if (this.dec && this.dec.state === 'configured') return;
    this.dec = new VideoDecoder({
      output: f => {
        const i = f.timestamp;
        if (this.closed) return f.close();
        createImageBitmap(f).then(b => { f.close(); const old = this.cache.get(i); if (old) old.close(); this.cache.set(i, b); this.trim(); this.onframe(); }, () => f.close());
      },
      error: () => { if (this.soft) this.failed = true; this.soft = true; this.busy = false; this.dec = null; if (this.failed) [0, 1, 2].forEach(i => this.still(i)); else this.pump(); }
    });
    this.dec.configure(this.config());
  }
  trim() {
    while (this.cache.size > CAP) {
      let far = -1, d = -1;
      for (const k of this.cache.keys()) { const q = Math.abs(k - this.want); if (q > d) { d = q; far = k; } }
      this.cache.get(far).close(); this.cache.delete(far);
    }
  }
  seek(i, dir = 1) { this.want = Math.max(0, Math.min(i, (this.n || 1) - 1)); this.dir = dir; this.pump(); }
  async pump() {
    if (!canDecode || !this.data || this.busy || this.failed || this.closed) return;
    const K = this.meta.keys, G = i => { let g = 0; while (g + 1 < K.length && K[g + 1] <= i) g++; return g; };
    const full = g => { for (let i = K[g], e = K[g + 1] ?? this.n; i < e; i++) if (!this.cache.has(i)) return false; return true; };
    const g0 = G(this.want), g = [g0, g0 + this.dir, g0 - this.dir].find(g => g >= 0 && g < K.length && !full(g));
    if (g === undefined) return;
    this.busy = true;
    try {
      this.open(); const s = this.meta.sizes;
      for (let i = K[g], e = K[g + 1] ?? this.n; i < e; i++) this.dec.decode(new EncodedVideoChunk({ type: i === K[g] ? 'key' : 'delta', timestamp: i, data: new Uint8Array(this.data, this.off[i], s[i]) }));
      await this.dec.flush(); await new Promise(r => setTimeout(r));
    } catch (e) { this.dec = null; if (e.name !== 'AbortError' && ++this.errs > 4) { this.failed = true; [0, 1, 2].forEach(i => this.still(i)); } }
    this.busy = false; this.pump();
  }
  errs = 0;
  get(q) { // ближайший готовый кадр; пока клип едет, стоит запасной
    let best = null, d = 1e9; const w = q * ((this.n || 1) - 1);
    for (const [k, b] of this.cache) { const e = Math.abs(k - w); if (e < d) { d = e; best = b; } }
    if (best) return best;
    const o = q < .33 ? [0, 1, 2] : q < .67 ? [1, 0, 2] : [2, 1, 0];
    return o.map(i => this.stills[i]).find(s => s && s.ok) || null;
  }
  exact(q) { return this.cache.has(Math.round(q * (this.n - 1))); }
  rest() { // сцена далеко: держим только ближайший кадр
    if (this.dec) { try { this.dec.close(); } catch {} this.dec = null; }
    if (this.busy) return;
    for (const [k, b] of this.cache) if (Math.abs(k - this.want) > 0 && this.cache.size > 1) { b.close(); this.cache.delete(k); }
  }
}
