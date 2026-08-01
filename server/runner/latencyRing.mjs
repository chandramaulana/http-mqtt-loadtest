/**
 * Fixed-capacity latency window backed by a preallocated Float64Array.
 *
 * Replaces the previous `array.push()` + `array.shift()` pattern: `shift()` is
 * O(n) and ran on every single sample, so its cost scaled with both message
 * rate and window size — precisely the hot path a load generator cannot afford
 * to spend time in. A ring buffer makes recording O(1) and allocation-free.
 */
export class LatencyRing {
  constructor(capacity = 500) {
    this.capacity = capacity;
    this._buf = new Float64Array(capacity);
    this._len = 0;
    this._head = 0;
    // Scratch buffer reused across percentile() calls so the per-tick sort
    // doesn't allocate a fresh array each time.
    this._scratch = new Float64Array(capacity);
  }

  push(value) {
    if (typeof value !== "number" || !Number.isFinite(value)) return;
    this._buf[this._head] = value;
    this._head = (this._head + 1) % this.capacity;
    if (this._len < this.capacity) this._len++;
  }

  get length() {
    return this._len;
  }

  /**
   * p50/p95/p99 over the current window. Uses nearest-rank on a sorted copy;
   * the window is bounded (≤ capacity), so this stays cheap even at high rates.
   */
  percentiles() {
    if (this._len === 0) return { p50: 0, p95: 0, p99: 0 };

    const view = this._scratch.subarray(0, this._len);
    view.set(this._buf.subarray(0, this._len));
    view.sort();

    const pick = (p) => view[Math.min(this._len - 1, Math.floor(p * this._len))];
    return { p50: pick(0.5), p95: pick(0.95), p99: pick(0.99) };
  }
}
