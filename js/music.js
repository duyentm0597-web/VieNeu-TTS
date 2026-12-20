// Nhạc nền không lời kiểu quán cà phê châu Âu (valse 3/4), tạo bằng Web Audio, không cần file nhạc
const PROG = [ // hợp âm: [bass, chord notes] (MIDI)
  [50, [62, 66, 69]], [45, [61, 64, 69]], [50, [62, 66, 69]], [57, [61, 64, 67]],
  [55, [62, 67, 71]], [50, [62, 66, 69]], [52, [64, 67, 71]], [45, [61, 64, 67]],
];
const SCALE = [62, 64, 66, 67, 69, 71, 73, 74, 76, 78];
const f = m => 440 * Math.pow(2, (m - 69) / 12);

export const Music = {
  on: false, ctx: null, timer: null, beat: 0, next: 0, mel: 4,
  start() {
    let pref = true; try { pref = localStorage.getItem('bepau_music') !== '0'; } catch (e) { }
    if (pref) this.play();
  },
  toggle() { this.on ? this.stop() : this.play(); try { localStorage.setItem('bepau_music', this.on ? '1' : '0'); } catch (e) { } },
  play() {
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      this.ctx = new C();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.16;
      const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
      this.master.connect(lp); lp.connect(this.ctx.destination);
    }
    this.ctx.resume(); this.on = true;
    const resume = () => this.ctx && this.on && this.ctx.resume();
    addEventListener('pointerdown', resume, { once: true });
    this.next = this.ctx.currentTime + 0.1;
    clearInterval(this.timer); this.timer = setInterval(() => this.sched(), 100);
  },
  stop() { this.on = false; clearInterval(this.timer); },
  note(freq, t, dur, vol, type) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  },
  sched() {
    const bpm = 132, sp = 60 / bpm;
    while (this.next < this.ctx.currentTime + 0.4) {
      const t = this.next, bar = Math.floor(this.beat / 3) % PROG.length, b = this.beat % 3;
      const [bass, ch] = PROG[bar];
      if (b === 0) this.note(f(bass - 12), t, sp * 1.6, 0.5, 'triangle');
      else ch.forEach(n => this.note(f(n), t, sp * 0.6, 0.12, 'triangle'));
      // giai điệu kiểu accordion
      if (b === 0 || Math.random() < 0.45) {
        this.mel = Math.max(0, Math.min(SCALE.length - 1, this.mel + [-2, -1, -1, 0, 1, 1, 2][(Math.random() * 7) | 0]));
        let n = SCALE[this.mel]; if (b === 0 && !ch.includes(n % 12 + 60) && !ch.includes(n % 12 + 72)) n = ch[(Math.random() * 3) | 0] + 12;
        const d = b === 0 ? sp * 1.8 : sp * 0.9;
        this.note(f(n), t, d, 0.16, 'square');
        this.note(f(n) * 1.004, t, d, 0.1, 'sawtooth');
      }
      this.beat++; this.next += sp;
    }
  },
};
