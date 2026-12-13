export class AnimationController {
  constructor() {
    this.active = null;
    this.state = "idle";
  }

  setCharacter(controller) {
    this.active = controller ?? null;
    this.state = "idle";
  }

  play(state, playbackDuration = 0) {
    if (!this.active || !state || this.state === state) return false;
    const started = this.active.play(state, playbackDuration);
    if (started) this.state = state;
    return started;
  }

  duration(state) {
    return this.active?.duration?.(state) ?? 0;
  }

  update(delta) {
    this.active?.update(delta);
  }
}
