import { vec3, vec4 } from "gl-matrix";
import type { Component } from "../Component.ts";
import type { Entity } from "../Entity.ts";
import { BasicMaterial } from "../data/Material.ts";
import { Primitive } from "../data/Primitive.ts";
import { computeMeshAABB } from "../Utils.ts";
import { Mesh } from "./Mesh.ts";
import { Transform } from "./Transform.ts";

export class Platform implements Component {
    private transform: Transform;
    private localBounds: NonNullable<ReturnType<typeof computeMeshAABB>>;

    constructor(entity: Entity) {
        const transform = entity.getComponent(Transform);
        if (!transform) {
            throw new Error(`Platform ${entity.name ?? ""} has no transform.`);
        }
        this.transform = transform;

        const sourceMesh = entity.getComponent(Mesh);
        if (!sourceMesh) {
            throw new Error(`Platform ${entity.name ?? ""} has no mesh.`);
        }

        const bounds = computeMeshAABB(sourceMesh);
        if (!bounds) {
            throw new Error(`Platform ${entity.name ?? ""} has no vertex positions.`);
        }
        this.localBounds = bounds;

        transform.scale = vec3.fromValues(
            transform.scale[0],
            transform.scale[1] * 0.2,
            transform.scale[2]
        );
        const location = transform.location;
        location[1] = -bounds.min[1] * transform.scale[1];
        transform.location = location;

        const coloredMesh = new Mesh(sourceMesh.visible);
        for (const primitives of sourceMesh.primitives.values()) {
            for (const primitive of primitives) {
                if (!(primitive.material instanceof BasicMaterial)) {
                    coloredMesh.addPrimitive(primitive);
                    continue;
                }

                const material = new BasicMaterial(
                    primitive.material.baseTexture,
                    vec4.fromValues(1, 0.25, 1, 1)
                );
                coloredMesh.addPrimitive(new Primitive(
                    primitive.vertices,
                    primitive.indices,
                    material,
                    primitive.skinVertices
                ));
            }
        }
        entity.addComponent(coloredMesh);
    }

    getWorldBounds() {
        const location = this.transform.location;
        const scale = this.transform.scale;
        const min = this.localBounds.min;
        const max = this.localBounds.max;

        const minX = Math.min(min[0] * scale[0], max[0] * scale[0]);
        const maxX = Math.max(min[0] * scale[0], max[0] * scale[0]);
        const minY = Math.min(min[1] * scale[1], max[1] * scale[1]);
        const maxY = Math.max(min[1] * scale[1], max[1] * scale[1]);
        const minZ = Math.min(min[2] * scale[2], max[2] * scale[2]);
        const maxZ = Math.max(min[2] * scale[2], max[2] * scale[2]);

        return {
            minX: location[0] + minX,
            maxX: location[0] + maxX,
            topY: location[1] + maxY,
            minZ: location[2] + minZ,
            maxZ: location[2] + maxZ
        };
    }
}