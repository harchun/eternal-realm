/**
 * Fixed-step simulation clock for stable gameplay updates across refresh rates.
 * Rendering remains frame-driven; simulation callbacks receive a constant delta.
 */
export class FixedStepLoop {
  constructor({ update, render = () => {}, step = 1 / 60, maxFrameDelta = 0.25, maxSteps = 5, now = () => performance.now(), requestFrame = cb => requestAnimationFrame(cb), cancelFrame = id => cancelAnimationFrame(id) }) {
    if (typeof update !== "function") throw new TypeError("FixedStepLoop requires an update callback");
    if (!(step > 0) || !(maxFrameDelta >= step) || !Number.isInteger(maxSteps) || maxSteps < 1) throw new RangeError("Invalid fixed-step configuration");
    this.update = update; this.render = render; this.step = step; this.maxFrameDelta = maxFrameDelta;
    this.maxSteps = maxSteps; this.now = now; this.requestFrame = requestFrame; this.cancelFrame = cancelFrame;
    this.accumulator = 0; this.lastTime = null; this.frameId = null; this.running = false;
    this.droppedTime = 0; this.totalSteps = 0; this._frame = this._frame.bind(this);
  }
  start() {
    if (this.running) return false;
    this.running = true; this.lastTime = null; this.frameId = this.requestFrame(this._frame); return true;
  }
  stop() {
    if (!this.running) return false;
    this.running = false;
    if (this.frameId !== null) this.cancelFrame(this.frameId);
    this.frameId = null; this.lastTime = null; this.accumulator = 0; return true;
  }
  resetClock() { this.lastTime = null; this.accumulator = 0; }
  advance(timestamp) {
    if (!Number.isFinite(timestamp)) throw new TypeError("timestamp must be finite");
    if (this.lastTime === null) { this.lastTime = timestamp; this.render(0); return { steps: 0, alpha: 0, delta: 0 }; }
    const rawDelta = Math.max(0, (timestamp - this.lastTime) / 1000);
    this.lastTime = timestamp;
    const delta = Math.min(rawDelta, this.maxFrameDelta);
    this.droppedTime += rawDelta - delta;
    this.accumulator += delta;
    let steps = 0;
    while (this.accumulator + this.step * 1e-9 >= this.step && steps < this.maxSteps) {
      this.update(this.step); this.accumulator = Math.max(0, this.accumulator - this.step); steps++; this.totalSteps++;
    }
    if (this.accumulator >= this.step) {
      const retained = this.accumulator % this.step;
      this.droppedTime += this.accumulator - retained;
      this.accumulator = retained;
    }
    const alpha = this.accumulator / this.step;
    this.render(alpha);
    return { steps, alpha, delta };
  }
  _frame(timestamp) {
    if (!this.running) return;
    this.advance(Number.isFinite(timestamp) ? timestamp : this.now());
    if (this.running) this.frameId = this.requestFrame(this._frame);
  }
}
