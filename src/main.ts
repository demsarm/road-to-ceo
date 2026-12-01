import { RenderState } from "./RenderState.ts";
import { updateBuffers } from "./systems/BufferUpdateSystem.ts";
import { prepareRendering } from "./systems/PrepareRenderSystem.ts";
import { render } from "./systems/RenderSystem.ts";
import { computeTransforms } from "./systems/TransformSystem.ts";
import { animate as animateScene, playAnimation } from "./systems/AnimationSystem.ts";
import { createBuffers } from "./systems/BufferInitSystem.ts";
import { GLTFParser } from "./parsers/GLTFParser.ts";
import { Camera } from "./components/Camera.ts";
import { computeSkins } from "./systems/SkinningSystem.ts";
import { KeyframeAnimations } from "./components/KeyframeAnimation.ts";
import { Transform } from "./components/Transform.ts";
import { quat, vec3 } from "gl-matrix";
import { InputSystem } from "./systems/InputSystem.ts";
import { Player } from "./components/Player.ts";
import { Mesh } from "./components/Mesh.ts";
import { Trigger } from "./components/Trigger.ts";
import { AABB } from "./components/AABB.ts";
import { computeMeshAABB } from "./Utils.ts";


// ------ Create sample scene ------ //

const gltfParser = new GLTFParser();

const gltfContent = await fetch("data/thing.gltf").then((r) => r.text());
gltfParser.setJson(gltfContent, 'data/');
const scene = await gltfParser.parseScene(0);
if (!scene) {
    throw Error("Could not get GLTF scene!");
}
// console.log(scene);
const player = scene.getEntityByName('Player');
if (player) {
    // playAnimation(scene, player, 'dance');
}

const bounds = scene.getEntityByName("PlayerBounds");
const obstacleDespawnTrigger = scene.getEntityByName("ObstacleDespawn_tri");


// ------ Initalize GPU/Rendering specific interfaces ------ //

if (!navigator.gpu) {
    throw Error("WebGPU not supported in this browser!");
}
const gpuAdapter = await navigator.gpu.requestAdapter();
if (!gpuAdapter) {
    throw Error("Could not get WebGPU adapter!");
}
const gpuDevice = await gpuAdapter.requestDevice();
gpuDevice.addEventListener('uncapturederror', (e) => console.error(e.error.message));
gpuDevice.lost.then((v) => {
    console.error(`GPU device lost: ${v.message} (${v.reason})`);
});

const canvas = document.querySelector('canvas');
if (!canvas) {
    throw Error("Could not find a canvas!");
}
const renderState = new RenderState(gpuDevice, canvas);


// ------ Create and write all buffers ------ //

createBuffers(renderState, scene);


// ------ Prepare pipelines ------ //

await prepareRendering(renderState, scene);


// ------ Events ------ //

function resize() {
    if (!canvas) {
        return;
    }
    let width = canvas.clientWidth;
    let height = canvas.clientHeight;
    if (width === 0 || height === 0) {
        width = 1;
        height = 1;
    }

    let aspect = width / height;

    // Update the camera
    const cameraEntities = scene?.getEntitiesByComponent(Camera) ?? [];
    for (const cameraEntity of cameraEntities) {
        const camera = cameraEntity.getComponent(Camera)!;
        camera.aspect = aspect;
    }
    // Update the rendering textures
    renderState.updateRenderTextureSizes(width, height);
}

window.addEventListener('resize', (_) => resize());
resize();


// ------ Start game loop ------ //

InputSystem.init();
player?.addComponent(new Player(player))

const boundsMesh = bounds?.getComponent(Mesh);
if (boundsMesh) boundsMesh.visible = false;

const obstacleDespawnTriggerMesh = obstacleDespawnTrigger?.getComponent(Mesh)
if (obstacleDespawnTriggerMesh) {
  obstacleDespawnTriggerMesh.visible = false;
  const {min, max} = computeMeshAABB(obstacleDespawnTriggerMesh) ?? { min: vec3.fromValues(0, 0, 0), max: vec3.fromValues(0, 0, 0) };
  const obsDespTrig = new Trigger(new AABB(min, max), () => console.log("bleh"));
  obstacleDespawnTrigger!!.addComponent(obsDespTrig)
}

let lastTime = performance.now();
function update(timestamp: number) {
    if (!scene) {
        return;
    }

    const dt = Math.min((timestamp - lastTime) / 1000, 10);
    lastTime = timestamp;



    player?.getComponent(Player)?.update(dt);

    animateScene(scene, dt);
    computeTransforms(scene);
    computeSkins(scene);
    updateBuffers(renderState, scene);

    render(renderState, scene);

    requestAnimationFrame(update);
}

requestAnimationFrame(update);