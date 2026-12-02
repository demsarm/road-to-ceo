import type { Component } from "../Component.ts";
import type { Entity } from "../Entity.ts";
import { InputSystem } from "../systems/InputSystem.ts";
import { computeMeshAABB, clamp } from "../Utils.ts";
import { Mesh } from "./Mesh.ts";
import type { Platform } from "./Platform.ts";
import { Transform } from "./Transform.ts";

export const AUTO_FORWARD_SPEED = 3;

export class Player implements Component {
  private transform: Transform;
  private cameraTransform: Transform;
  private meshBounds: NonNullable<ReturnType<typeof computeMeshAABB>>;
  private platforms: Platform[];
  private sideSpeed = 10;
  private depthSpeed = AUTO_FORWARD_SPEED;
  private readonly forwardSpeed = AUTO_FORWARD_SPEED;
  private readonly minimumForwardSpeed = 0.5;
  private readonly nearestCameraDistance = 6;
  private readonly farthestCameraDistance = 10;
  private groundY: number;
  private verticalVelocity = 0;
  private isGrounded = true;
  private readonly jumpSpeed = 8;
  private readonly gravity = 24;

  public constructor(parent: Entity, platforms: Platform[], cameraTransform: Transform) {
    const transform = parent.getComponent(Transform)
    if (!transform) throw new Error("How the fuck does player not have a transform");
    this.transform = transform;
    this.cameraTransform = cameraTransform;
    this.platforms = platforms;

    const mesh = parent.getComponent(Mesh);
    if (!mesh) throw new Error("Player mesh is missing.");
    const bounds = computeMeshAABB(mesh);
    if (!bounds) throw new Error("Player mesh has no vertex positions.");
    this.meshBounds = bounds;

    const location = transform.location;
    location[1] = -bounds.min[1] * transform.scale[1];
    transform.location = location;
    this.groundY = location[1];
  }

  public jump() {
    if (!this.isGrounded) return;

    this.verticalVelocity = this.jumpSpeed;
    this.isGrounded = false;
  }

  public update(dt: number) {
    const moveDir = [
      +InputSystem.isKeyDown("d") - +InputSystem.isKeyDown("a"),
      +InputSystem.isKeyDown("s") - +InputSystem.isKeyDown("w")
    ];
    const loc = this.transform.location;
    loc[0] += moveDir[0] * dt * this.sideSpeed;
    const forwardSpeed = Math.max(
      this.minimumForwardSpeed,
      this.forwardSpeed - moveDir[1] * this.depthSpeed
    );
    loc[2] -= forwardSpeed * dt;
    const cameraZ = this.cameraTransform.location[2];
    loc[2] = clamp(
      loc[2],
      cameraZ - this.farthestCameraDistance,
      cameraZ - this.nearestCameraDistance
    );

    if (this.isGrounded) {
      this.jump();
    }

    if (!this.isGrounded) {
      const previousBottom = loc[1] + this.meshBounds.min[1] * this.transform.scale[1];
      this.verticalVelocity -= this.gravity * dt;
      loc[1] += this.verticalVelocity * dt;
      const nextBottom = loc[1] + this.meshBounds.min[1] * this.transform.scale[1];
      const platformTop = this.findPlatformLanding(previousBottom, nextBottom);

      if (platformTop !== null) {
        loc[1] = platformTop - this.meshBounds.min[1] * this.transform.scale[1];
        this.verticalVelocity = this.jumpSpeed;
      } else if (loc[1] <= this.groundY) {
        loc[1] = this.groundY;
        this.verticalVelocity = 0;
        this.isGrounded = true;
      }
    }

    loc[0] = clamp(loc[0], -3, 3);
    this.transform.location = loc;
  }

  private findPlatformLanding(previousBottom: number, nextBottom: number): number | null {
    if (this.verticalVelocity >= 0) return null;

    const location = this.transform.location;
    const scale = this.transform.scale;
    const minX = location[0] + Math.min(
      this.meshBounds.min[0] * scale[0],
      this.meshBounds.max[0] * scale[0]
    );
    const maxX = location[0] + Math.max(
      this.meshBounds.min[0] * scale[0],
      this.meshBounds.max[0] * scale[0]
    );
    const minZ = location[2] + Math.min(
      this.meshBounds.min[2] * scale[2],
      this.meshBounds.max[2] * scale[2]
    );
    const maxZ = location[2] + Math.max(
      this.meshBounds.min[2] * scale[2],
      this.meshBounds.max[2] * scale[2]
    );

    let landingTop: number | null = null;
    for (const platform of this.platforms) {
      const bounds = platform.getWorldBounds();
      const overlaps = maxX > bounds.minX && minX < bounds.maxX
        && maxZ > bounds.minZ && minZ < bounds.maxZ;
      const crossesTop = previousBottom >= bounds.topY && nextBottom <= bounds.topY;

      if (overlaps && crossesTop && (landingTop === null || bounds.topY > landingTop)) {
        landingTop = bounds.topY;
      }
    }

    return landingTop;
  }
}