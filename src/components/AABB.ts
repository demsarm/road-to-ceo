import type { vec3 } from "gl-matrix";
import type { BoundingVolume } from "./BoundingVolume.ts";
import type { Entity } from "../Entity.ts";
import { Transform } from "./Transform.ts";

export class AABB implements BoundingVolume {
  constructor (protected min: vec3, protected max: vec3, public mask: number = 0xffffffff) {}

  public intersects(other: AABB) {
    if (!(other.mask & other.mask)) return false;
      return this.min[0] < other.max[0] && this.max[0] > other.min[0]
          && this.min[1] < other.max[1] && this.max[1] > other.min[1]
          && this.min[2] < other.max[2] && this.max[2] > other.min[2];
  }

  public resolveCollision(self: Entity, other: Entity) {
    const selfAABB = self.getComponent(AABB);
    const otherAABB = other.getComponent(AABB);
    const otherTransform = other.getComponent(Transform);

    if (!selfAABB || !otherAABB || !otherTransform || !(selfAABB.mask & otherAABB.mask)) return;

    let minOverlap = Infinity;
    let minAxis = 0;
    for (let i = 0; i < 3; i++) {
      const overlap = Math.min(otherAABB.max[i], selfAABB.max[i]) - Math.max(otherAABB.min[i], selfAABB.min[i]);
      if (overlap <= 0) {
        return false;
      }
      if (overlap < minOverlap) {
        minOverlap = overlap;
        minAxis = i;
      }
    }

    const centerA = (otherAABB.min[minAxis] + otherAABB.max[minAxis]) / 2;
    const centerB = (selfAABB.min[minAxis] + selfAABB.max[minAxis]) / 2;
    const direction = centerA < centerB ? -1 : 1;

    otherTransform.location[minAxis] += direction * minOverlap;

    return true;
  }
}