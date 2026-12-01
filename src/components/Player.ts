import type { Component } from "../Component.ts";
import type { Entity } from "../Entity.ts";
import { InputSystem } from "../systems/InputSystem.ts";
import { Transform } from "./Transform.ts";
import { clamp } from "../Utils.ts"

export class Player implements Component {
  private transform: Transform;
  private speed: number = 10;
  public constructor(private parent: Entity) {
    const transform = this.parent.getComponent(Transform)
    if (!transform) throw new Error("How the fuck does player not have a transform");
    this.transform = transform;
  }

  public update(dt: number) {
    const moveDir = [+InputSystem.isKeyDown("d") - +InputSystem.isKeyDown("a"), +InputSystem.isKeyDown("s") - +InputSystem.isKeyDown("w")];
    const loc = this.transform.location;
    loc[0] += moveDir[0] * dt * this.speed;
    loc[2] += moveDir[1] * dt * this.speed;

    loc[0] = clamp(loc[0], -3, 3);
    loc[2] = clamp(loc[2], -3, 3);
    this.transform.location = loc;
  }
}