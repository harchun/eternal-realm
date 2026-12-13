export class AnimationController {
  constructor() {
    this.active = null;
    this.state = "idle";
  }

  setCharacter(controller) {
    this.active = controller ?? null;
    this.state = "idle";
  }

  play(state) {
    if (!this.active || !state || this.state === state) return;
    this.active.play(state);
    this.state = state;
  }

  update(delta) {
    this.active?.update(delta);
  }
}
