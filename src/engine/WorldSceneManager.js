/** Owns named world groups without coupling scene switching to game rules. */
export class WorldSceneManager {
  constructor(scene) {
    if (!scene) throw new TypeError("A Three.js scene is required");
    this.scene = scene;
    this.regions = new Map();
    this.activeRegionId = null;
  }

  register(regionId, group, { active = false } = {}) {
    if (!regionId || !group) throw new TypeError("regionId and group are required");
    const previous = this.regions.get(regionId);
    if (previous && previous !== group && previous.parent === this.scene) this.scene.remove(previous);
    this.regions.set(regionId, group);
    if (group.parent !== this.scene) this.scene.add(group);
    if (active) this.setActive(regionId);
    else if (this.activeRegionId !== regionId) group.visible = false;
    return group;
  }

  setActive(regionId) {
    if (!this.regions.has(regionId)) throw new RangeError("Unknown world region: " + regionId);
    for (const [id, group] of this.regions) group.visible = id === regionId;
    this.activeRegionId = regionId;
    return this.regions.get(regionId);
  }

  get(regionId) {
    return this.regions.get(regionId) ?? null;
  }

  dispose(regionId) {
    const group = this.regions.get(regionId);
    if (!group) return false;
    if (group.parent === this.scene) this.scene.remove(group);
    this.regions.delete(regionId);
    if (this.activeRegionId === regionId) this.activeRegionId = null;
    return true;
  }
}
