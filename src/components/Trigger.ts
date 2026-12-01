import type { Entity } from "../Entity.ts";
import type { BoundingVolume } from "./BoundingVolume.ts";
import type { ComponentConstructor } from "../Utils.ts";

export class Trigger<T extends BoundingVolume> {
  public constructor(private volume: T, private callback: (other: Entity) => any) { }

  public checkCollisions(other: Entity) {
    const volumeCtor = this.volume.constructor as ComponentConstructor<T>;
    const otherVolume = other.getComponent(volumeCtor);

    if (!otherVolume) return;

    if (this.volume.intersects(otherVolume)) {
      this.callback(other)
    }
  }
}