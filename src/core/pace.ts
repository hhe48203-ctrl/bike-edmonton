// @ts-nocheck
const paceList = [
  [1, 1],
  [0.87, 1],
  [0.75, 1],
  [0.75, 0.87],
  [0.75, 0.75],
];
const paceNumber = 2;
const paceNumber2 = 24;
const paceNumber3 = 90;
const paceNumber4 = 0.6;
const paceNumber5 = 0.13;
const paceNumber6 = 0.03;
const paceNumber7 = 0.2;
const rest = 8;
const paceNumber8 = 36;
class Pace {
  size = 0;
  fixed = 0;
  get share() {
    return this.fixed || paceList[this.size][0];
  }
  get shown() {
    return this.fixed ? 1 : paceList[this.size][1];
  }
  beats = 1;
  beat = 1000 / 60;
  gaps = new Float64Array(paceNumber3);
  cards = new Float64Array(paceNumber3);
  pages = new Float64Array(paceNumber3);
  n = 0;
  rest = rest;
  raw = new Float64Array(60);
  r = 0;
  asks = new Float64Array(60);
  order = new Float64Array(paceNumber3);
  failed = -1;
  tries = 2;
  home = -1;
  patience = 2;
  good = 0;
  bad = 0;
  asked(e) {
    if (e <= 2 || e > 60 || ((this.raw[this.r++] = e), this.r < this.raw.length)) {
      return;
    }
    this.r = 0;
    this.asks.set(this.raw);
    this.asks.sort();
    const ask = this.asks[15];
    if (Math.abs(ask - this.beat) < this.beat * 0.06 || (ask > this.beat && this.asks[2] < this.beat * 1.1)) {
      return;
    }
    const cool = this.cool && this.size >= paceNumber && this.asks[2] > 29;
    if (cool) {
      this.failed = -1;
    }
    this.beat = Math.min(ask, cool ? 1000 / 29 : 1000 / 58);
    this.beats = this.usual();
    this.n = 0;
  }
  pairs = false;
  cool = false;
  calm = false;
  due(e, t = false) {
    return e > (t ? this.beats / 2 - 0.5 : this.beats - 0.5) * this.beat;
  }
  keep(fixed) {
    this.fixed = fixed;
  }
  /** Half as many pictures a second, for the battery and for a phone that gets hot. */
  rests(calm) {
    this.calm = calm;
    this.beats = this.usual();
    this.home = -1;
    this.forget();
  }
  forget() {
    this.n = 0;
    this.rest = rest;
  }
  jumped() {
    const { shown } = this;
    this.forget();
    this.failed = this.home = -1;
    this.tries = 2;
    this.good = this.bad = 0;
    this.beats = this.usual();
    this.size = Math.min(this.size, paceNumber);
    return this.shown !== shown;
  }
  judge(e, t, n = false) {
    if (e.gap > 250 || this.fixed) {
      this.forget();
      return false;
    }
    if (this.rest > 0) {
      this.rest--;
      return false;
    }
    this.gaps[this.n] = e.gap;
    this.cards[this.n] = e.card;
    this.pages[this.n] = e.page;
    const y = ++this.n;
    const beats = this.beats * this.beat;
    let a = 0;
    for (let i = 0; i < y; i++) {
      if (this.gaps[i] > beats + this.beat * 0.5) {
        a++;
      }
    }
    a /= y;
    if (y < (t || this.home >= 0 || a > 0.5 ? paceNumber2 : this.beats * this.beat > 20 ? 45 : paceNumber3)) {
      return false;
    }
    this.n = 0;
    const o = a > paceNumber6 && a * y > 1.5;
    const s = this.at(this.cards, y, 0.75);
    const c = this.at(this.pages, y, 0.75);
    const l = s > 0;
    const u = c < beats * 0.7 && (!l || s > beats * 0.6);
    if (this.home >= 0) {
      const home = this.home;
      this.home = -1;
      if (a > paceNumber5 && this.longer()) {
        this.good = 0;
        this.patience = Math.min(40, this.patience * 2);
        return this.go(home);
      }
      this.patience = 2;
    }
    if (o && u) {
      this.good = 0;
      if (a < (t ? paceNumber5 : 0.5) && ++this.bad < 2) {
        return false;
      }
      this.bad = 0;
      const e = t ? paceList.length - 1 : Math.max(this.size, paceNumber);
      if (!n && this.size < e) {
        this.failed = Math.max(this.failed, this.size);
        return this.go(Math.min(e, this.size + (a > 0.5 ? 2 : 1)));
      }
      if (a < paceNumber7 || !this.longer()) {
        return false;
      }
      this.failed = -1;
      return t && !n && this.go(Math.min(this.size, paceNumber));
    }
    if (a > paceNumber7) {
      this.good = 0;
      if ((t || ++this.bad > 1) && this.longer()) {
        this.bad = 0;
        this.failed = -1;
      }
      return false;
    }
    this.bad = 0;
    if (a > 0.02) {
      this.good = 0;
      return false;
    }
    this.good++;
    const beats2 = this.pairs ? this.beats >> 1 : this.beats - 1;
    const beats3 = beats2 * this.beat;
    return beats2 && c < beats3 * 0.7 && !(this.cool && beats3 < (this.calm ? 30 : 11))
      ? (beats3 < 15
          ? s > 0 && s < beats3 * 0.6 && this.good > 1
          : t
            ? this.tries > 0 && this.good > 1
            : this.good >= this.patience) &&
          ((this.good = 0),
          (this.beats = beats2),
          (this.rest = rest),
          (this.home = this.size),
          n || beats3 < 15
            ? false
            : t
              ? (this.tries--, l && s < beats3 * paceNumber4 ? false : this.go(paceList.length - 1))
              : this.go(Math.max(this.size, paceNumber)))
      : t && !n && this.size > 0 && this.size - 1 > this.failed && this.good > 1
        ? ((this.good = 0), this.go(this.size - 1))
        : false;
  }
  longer() {
    const beats = this.pairs ? this.beats * 2 : this.beats + 1;
    if (beats * this.beat > paceNumber8) {
      return false;
    }
    this.beats = beats;
    this.rest = rest;
    return true;
  }
  usual() {
    return Math.max(1, this.cool ? Math.ceil((this.calm ? 30 : 15) / this.beat) : Math.floor(17.5 / this.beat));
  }
  go(size) {
    return size !== this.size && ((this.size = size), (this.rest = rest), true);
  }
  at(x, y, z) {
    const order = this.order;
    order.set(x.subarray(0, y));
    order.fill(Infinity, y);
    order.sort();
    return order[Math.floor(z * y)];
  }
}
export const pace = new Pace();
