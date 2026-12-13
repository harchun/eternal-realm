export class AnimationController {
  constructor() {
    this.active = null;
  }

  setCharacter(controller) {
    this.active = controller ?? null;
  }

  play(state) {
    this.active?.play(state);
  }

  update(delta) {
    this.active?.update(delta);
  }
}
