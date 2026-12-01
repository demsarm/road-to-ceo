import type { Entity } from "../Entity.ts";
import type { BoundingVolume } from "./BoundingVolume.ts";
import type { ComponentConstructor } from "../Utils.ts";

export class Collider<T extends BoundingVolume> {
  public constructor(private volume: T, private parent: Entity) { }

  public checkCollisions(other: Entity) {
    const volumeConstructor = this.volume.constructor as ComponentConstructor<T>;
    const otherVolume = other.getComponent(volumeConstructor);

    if (!otherVolume) return;

    if (this.volume.intersects(otherVolume)) {
      this.volume.resolveCollision(this.parent, other)
    }
  }
}