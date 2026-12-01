import type { Entity } from "../Entity.ts";

export interface BoundingVolume {
  intersects(other: this): boolean;
  resolveCollision(self: Entity, other: Entity): void;
  mask: number;
}