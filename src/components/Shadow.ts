import { vec3, vec4 } from "gl-matrix";
import type { Component } from "../Component.ts";
import { Entity } from "../Entity.ts";
import { BasicMaterial } from "../data/Material.ts";
import { Primitive } from "../data/Primitive.ts";
import { Mesh } from "./Mesh.ts";
import { Transform, TransformType } from "./Transform.ts";

export class Shadow implements Component {
    readonly entity: Entity;
    private transform: Transform;

    private constructor(
        private playerTransform: Transform,
        texture: ImageBitmap
    ) {
        this.entity = new Entity();
        this.entity.name = "PlayerShadow";

        this.transform = new Transform(TransformType.Free);
        this.transform.location = vec3.fromValues(
            playerTransform.location[0],
            0.02,
            playerTransform.location[2]
        );
        this.transform.scale = vec3.fromValues(
            Math.abs(playerTransform.scale[0]),
            1,
            Math.abs(playerTransform.scale[2])
        );
        this.entity.addComponent(this.transform);

        const mesh = new Mesh();
        mesh.addPrimitive(new Primitive(
            new Float32Array([
                -1, 0, -1, 0, 1, 0, 0, 0, 1, 0, 0,
                -1, 0,  1, 0, 1, 0, 0, 1, 1, 0, 0,
                 1, 0,  1, 0, 1, 0, 1, 1, 1, 0, 0,
                 1, 0, -1, 0, 1, 0, 1, 0, 1, 0, 0,
            ]),
            new Uint16Array([0, 1, 2, 0, 2, 3]),
            new BasicMaterial(texture, vec4.fromValues(0.15, 0.15, 0.15, 1))
        ));
        this.entity.addComponent(mesh);
        this.entity.addComponent(this);
    }

    static async create(playerTransform: Transform) {
        const canvas = document.createElement("canvas");
        canvas.width = 1;
        canvas.height = 1;
        const context = canvas.getContext("2d");
        if (!context) {
            throw new Error("Could not create the player shadow texture.");
        }

        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, 1, 1);
        return new Shadow(playerTransform, await createImageBitmap(canvas));
    }

    update() {
        const playerLocation = this.playerTransform.location;
        const shadowLocation = this.transform.location;
        shadowLocation[0] = playerLocation[0];
        shadowLocation[2] = playerLocation[2];
        this.transform.location = shadowLocation;
    }
}
