// @ts-nocheck
const PIECE = 1 << 16;
/**
 * A list of numbers that grows in typed pieces. A plain array of a few million numbers takes eight or
 * more bytes for each and is copied whole every time it outgrows itself, which phones have no room for.
 */
export class Grower {
  length = 0;
  pieces = [];
  last = null;
  constructor(make) {
    this.make = make;
  }
  push(...values) {
    for (let i = 0; i < values.length; i++) {
      const at = this.length++ & (PIECE - 1);
      if (!at) {
        this.pieces.push((this.last = new this.make(PIECE)));
      }
      this.last[at] = values[i];
    }
  }
  at(i) {
    return this.pieces[i >>> 16][i & (PIECE - 1)];
  }
  /** Everything in one array. The list is empty afterwards. */
  done() {
    const all = new this.make(this.length);
    for (let i = 0; i < this.pieces.length; i++) {
      const at = i * PIECE;
      all.set(this.length - at < PIECE ? this.pieces[i].subarray(0, this.length - at) : this.pieces[i], at);
      this.pieces[i] = null;
    }
    this.pieces = [];
    this.last = null;
    this.length = 0;
    return all;
  }
}
