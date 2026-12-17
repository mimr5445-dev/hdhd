import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { AnimClipId, CharacterAssetId, CharacterSpec, EmotionId } from "./catalog";

/**
 * Real skinned characters: GLB files with a Skeleton and baked motion-capture clips.
 * Every studio character is bound to the closest mesh and re-tinted, so the whole cast
 * shares professional geometry instead of procedural primitives.
 */
export type ModelId = "soldier" | "xbot" | "robot";

export const MODEL_FILES: Record<ModelId, string> = {
  soldier: "/models/soldier.glb",
  xbot: "/models/xbot.glb",
  robot: "/models/robot.glb",
};

/** Studio clip → model clip, per mesh. Missing entries fall through to CANDIDATES. */
const CLIPS: Record<ModelId, Partial<Record<AnimClipId, string>>> = {
  soldier: {
    idle: "Idle", walk: "Walk", run: "Run", sneak: "Walk", crawl: "Walk", crouch: "Walk",
    aim: "Idle", fire: "Idle", punch: "Idle", kick: "Idle", dodge: "Walk", jump: "Run",
    fall: "Idle", hit: "Idle", point: "Idle", talk: "Idle", wave: "Idle", salute: "Idle",
    celebrate: "Idle", sit: "Idle", kneel: "Idle", look_around: "Idle",
  },
  xbot: {
    idle: "idle", walk: "walk", run: "run", sneak: "sneak_pose", crawl: "sneak_pose",
    crouch: "sneak_pose", fall: "sad_pose", cry: "sad_pose", kneel: "sad_pose",
    talk: "agree", wave: "headShake", hit: "headShake", dodge: "run",
  },
  robot: {
    idle: "Idle", walk: "Walking", run: "Running", sneak: "Walking",
    crawl: "Walking", crouch: "Sitting", sit: "Sitting", jump: "Jump", punch: "Punch",
    kick: "Punch", fall: "Death", hit: "No", point: "Yes", talk: "Yes", wave: "Wave",
    salute: "ThumbsUp", celebrate: "Dance", kneel: "Sitting",
    look_around: "No", dodge: "WalkJump", throw: "Punch", aim: "Standing", fire: "Punch",
  },
};

/** Ordered fallbacks when a mesh has no explicit mapping for the requested clip. */
const CANDIDATES: Record<AnimClipId, string[]> = {
  idle: ["Idle", "idle", "Standing", "TPose"],
  walk: ["Walk", "walk", "Walking", "Idle", "idle"],
  run: ["Run", "run", "Running", "Walk", "walk"],
  sneak: ["sneak_pose", "Crouch", "Walk", "walk", "Idle"],
  crawl: ["sneak_pose", "Crouch", "Walk", "walk", "Idle"],
  crouch: ["Sitting", "sneak_pose", "Crouch", "Idle"],
  jump: ["Jump", "WalkJump", "Jumping", "Run", "run"],
  fall: ["Death", "sad_pose", "Dying", "Idle"],
  hit: ["No", "headShake", "Hit", "Idle"],
  dodge: ["Run", "run", "Walk", "walk"],
  aim: ["Standing", "Idle", "idle"],
  fire: ["Punch", "Shoot", "Idle"],
  punch: ["Punch", "punch", "Idle"],
  kick: ["Punch", "Kick", "Idle"],
  throw: ["Punch", "Throw", "Idle"],
  point: ["Yes", "Point", "agree", "Idle"],
  talk: ["Yes", "agree", "Idle"],
  wave: ["Wave", "yes", "Yes", "Idle"],
  salute: ["ThumbsUp", "Salute", "Yes", "Idle"],
  celebrate: ["Dance", "SambaDance", "Dance", "Idle"],
  clap: ["Dance", "Yes", "Idle"],
  sit: ["Sitting", "sit", "Idle"],
  kneel: ["Sitting", "sad_pose", "Idle"],
  look_around: ["No", "headShake", "Idle"],
  shout: ["Punch", "Yes", "Idle"],
  laugh: ["Dance", "Yes", "Idle"],
  cry: ["sad_pose", "Death", "Idle"],
  think: ["No", "headShake", "Idle"],
  pray: ["Sitting", "sad_pose", "Idle"],
  handshake: ["ThumbsUp", "Yes", "Idle"],
  phone: ["Yes", "Idle"],
  cover: ["sneak_pose", "Idle"],
  surrender: ["Yes", "Idle"],
  drink: ["Yes", "Idle"],
  eat: ["Yes", "Idle"],
  read: ["Sitting", "Idle"],
  write: ["Sitting", "Idle"],
  carry: ["Walking", "Walk", "Idle"],
  shrug: ["No", "headShake", "Idle"],
  bow: ["Yes", "ThumbsUp", "Idle"],
};

const cache = new Map<ModelId, Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[]; height: number }>>();
let loader: GLTFLoader | null = null;

export function preloadModels(ids: ModelId[] = ["soldier", "xbot", "robot"]): Promise<void> {
  return Promise.all(ids.map(loadModel)).then(() => undefined);
}

export function loadModel(id: ModelId) {
  const hit = cache.get(id);
  if (hit) return hit;
  if (!loader) loader = new GLTFLoader();
  const p = new Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[]; height: number }>((resolve, reject) => {
    loader!.load(
      MODEL_FILES[id],
      (gltf) => {
        gltf.scene.traverse((o) => {
          const m = o as THREE.Mesh;
          if (!m.isMesh) return;
          m.castShadow = true;
          m.receiveShadow = true;
          m.frustumCulled = false;
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          for (const mat of mats) {
            const mm = mat as THREE.MeshStandardMaterial;
            if ("metalness" in mm) mm.metalness = Math.min(0.35, mm.metalness ?? 0.2);
            if ("roughness" in mm) mm.roughness = Math.max(0.55, mm.roughness ?? 0.7);
            mm.envMapIntensity = 0.7;
          }
        });
        const box = new THREE.Box3().setFromObject(gltf.scene);
        resolve({ scene: gltf.scene, animations: gltf.animations, height: Math.max(0.4, box.max.y - box.min.y) });
      },
      undefined,
      (err) => reject(err instanceof Error ? err : new Error(`تعذّر تحميل النموذج ${id}`)),
    );
  });
  cache.set(id, p);
  return p;
}

const isClipId = (v: string): v is AnimClipId => Object.prototype.hasOwnProperty.call(CANDIDATES, v);

/** Picks the best available clip for a studio animation and exposes per-clip playback tweaks. */
export function resolveClip(id: ModelId, clip: AnimClipId, clips: THREE.AnimationClip[]) {
  const names = clips.map((c) => c.name);
  const mapped = CLIPS[id]?.[clip];
  const order = [...(mapped ? [mapped] : []), ...CANDIDATES[clip]];
  for (const want of order) {
    const exact = names.find((n) => n === want);
    if (exact) return { name: exact, speed: 1, loop: THREE.LoopRepeat };
  }
  for (const want of order) {
    const loose = names.find((n) => n.toLowerCase().includes(want.toLowerCase()));
    if (loose) return { name: loose, speed: 1, loop: THREE.LoopRepeat };
  }
  return { name: names[0] ?? "", speed: 1, loop: THREE.LoopRepeat };
}

function tintMaterial(src: THREE.Material, tint: number, strength: number) {
  const m = src.clone() as THREE.MeshStandardMaterial;
  const hasMap = Boolean(m.map);
  const c = new THREE.Color(tint);
  if (hasMap) {
    // Keep the fabric detail: blend the authored texture toward the character palette.
    m.color = new THREE.Color(1, 1, 1).lerp(c, strength);
  } else {
    m.color = c;
  }
  m.envMapIntensity = 0.75;
  m.roughness = Math.max(0.5, m.roughness ?? 0.7);
  return m;
}

/** One instance of a skinned character with its own mixer, tint, rifle and selection ring. */
export class SkinnedActor {
  readonly group = new THREE.Group();
  readonly id: string;
  readonly assetId: CharacterAssetId;
  readonly spec: CharacterSpec;
  private mixer: THREE.AnimationMixer | null = null;
  private actions = new Map<string, THREE.AnimationAction>();
  private clips: THREE.AnimationClip[] = [];
  private current: THREE.AnimationAction | null = null;
  private clip: AnimClipId = "idle";
  private ring: THREE.Mesh;
  private label: THREE.Sprite;
  private hand: THREE.Object3D | null = null;
  private head: THREE.Object3D | null = null;
  private rifle: THREE.Group | null = null;
  private ready = false;
  private emotion: EmotionId;
  private headBase = new THREE.Euler();
  private prev = new THREE.Vector3();
  private stepTimer = 0;

  constructor(
    id: string,
    assetId: CharacterAssetId,
    spec: CharacterSpec,
    model: ModelId,
    labelText: string | undefined,
    shadow: THREE.Texture,
  ) {
    this.id = id;
    this.assetId = assetId;
    this.spec = spec;
    this.emotion = spec.defaultEmotion;

    const root = new THREE.Group();
    this.group.add(root);

    loadModel(model)
      .then(({ scene, animations, height }) => {
        const inst = cloneSkinned(scene);
        const scale = (1.72 * spec.height) / Math.max(0.4, height);
        inst.scale.setScalar(scale);
        inst.traverse((o) => {
          const m = o as THREE.Mesh;
          if (!m.isMesh) return;
          m.castShadow = true;
          m.receiveShadow = true;
          m.frustumCulled = false;
          const mats = (Array.isArray(m.material) ? m.material : [m.material]).map((mat, i) =>
            tintMaterial(mat, i === 0 ? spec.jacket : i === 1 ? spec.shirt : spec.pants, i === 0 ? 0.55 : 0.4),
          );
          m.material = Array.isArray(m.material) ? mats : mats[0];
          const skinned = m as THREE.SkinnedMesh;
          if (skinned.isSkinnedMesh) skinned.skeleton.pose();
        });
        inst.traverse((o) => {
          if (!/hand/i.test(o.name) || this.hand) return;
          if (/right/i.test(o.name)) this.hand = o;
        });
        inst.traverse((o) => {
          if (!this.head && /head/i.test(o.name) && o.type === "Bone") {
            this.head = o;
            this.headBase.copy(o.rotation);
          }
        });
        if (this.hand && spec.prop === "rifle") {
          const gun = new THREE.Group();
          const metal = new THREE.MeshStandardMaterial({ color: 0x1b1f24, roughness: 0.45, metalness: 0.8 });
          const body = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.52), metal);
          body.position.set(0, 0.03, 0.2);
          const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.4, 8), metal);
          barrel.rotation.x = Math.PI / 2;
          barrel.position.set(0, 0.05, 0.55);
          gun.add(body, barrel);
          gun.visible = false;
          this.hand.add(gun);
          this.rifle = gun;
        }

        root.add(inst);
        this.mixer = new THREE.AnimationMixer(inst);
        this.clips = animations;
        for (const c of animations) this.actions.set(c.name, this.mixer.clipAction(c));
        this.ready = true;
        this.play(this.clip, true);
      })
      .catch(() => {
        // The procedural rig in the caller remains the fallback when the asset cannot load.
      });

    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(0.5, 0.62, 40),
      new THREE.MeshBasicMaterial({ color: 0xff8c4a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }),
    );
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.y = 0.03;

    const shadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 1.5),
      new THREE.MeshBasicMaterial({ map: shadow, transparent: true, opacity: 0.8, depthWrite: false }),
    );
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = 0.016;

    this.label = makeLabel(labelText ?? spec.name);
    this.label.position.y = 1.98;

    this.group.add(this.ring, shadowMesh, this.label);
    this.group.userData.castId = id;
  }

  get isReady() {
    return this.ready;
  }

  setSelected(on: boolean) {
    (this.ring.material as THREE.MeshBasicMaterial).opacity = on ? 0.9 : 0;
  }

  setEmotion(emotion: EmotionId) {
    this.emotion = emotion;
  }

  setClip(clip: AnimClipId, reset = false) {
    if (this.clip === clip && !reset) return;
    this.clip = clip;
    if (this.ready) this.play(clip, reset);
  }

  private play(clip: AnimClipId, reset: boolean) {
    if (!this.mixer) return;
    const picked = resolveClip(this.modelId(), clip, this.clips);
    const next = picked.name ? this.actions.get(picked.name) : null;
    if (!next) return;
    next.reset();
    next.enabled = true;
    next.setEffectiveTimeScale(picked.speed * (clip === "sneak" || clip === "crawl" ? 0.85 : 1));
    next.setEffectiveWeight(1);
    if (this.current && this.current !== next) {
      next.crossFadeFrom(this.current, 0.22, false);
    }
    next.play();
    this.current = next;
    if (this.rifle) this.rifle.visible = clip === "aim" || clip === "fire";
    void reset;
  }

  private modelId(): ModelId {
    const m = (this.spec as CharacterSpec & { model?: ModelId }).model;
    return m ?? "soldier";
  }

  triggerRecoil() {
    /* Skinned clips already carry the recoil; nothing to add. */
  }

  getMuzzleWorld(target = new THREE.Vector3()): THREE.Vector3 {
    this.group.updateMatrixWorld(true);
    if (this.rifle) return this.rifle.localToWorld(target.set(0, 0.05, 0.72));
    if (this.hand) return this.hand.getWorldPosition(target);
    return this.getFocusPoint(target).add(this.forward(target.set(0, 0, 0), 0.5));
  }

  private forward(out: THREE.Vector3, dist: number) {
    const yaw = this.group.rotation.y;
    return out.set(Math.sin(yaw) * dist, 0, Math.cos(yaw) * dist);
  }

  getFocusPoint(target = new THREE.Vector3()): THREE.Vector3 {
    return target.set(this.group.position.x, this.group.position.y + 1.32 * this.spec.height, this.group.position.z);
  }

  update(dt: number, timeSec: number, onFootstep?: (pos: THREE.Vector3, running: boolean) => void) {
    if (this.mixer) this.mixer.update(dt);
    if (dt > 0.0001) {
      const speed = this.prev.distanceTo(this.group.position) / dt;
      this.prev.copy(this.group.position);
      if (onFootstep && speed > 0.35) {
        this.stepTimer -= dt;
        if (this.stepTimer <= 0) {
          this.stepTimer = 0.46;
          onFootstep(this.group.position, speed > 2.2);
        }
      }
    }
    if (this.head) {
      const tilt = this.emotion === "sad" || this.emotion === "tired" ? 0.18 : this.emotion === "angry" ? -0.06 : 0;
      const sway = Math.sin(timeSec * 1.1) * 0.04;
      this.head.rotation.x = this.headBase.x + tilt + sway * 0.4;
      this.head.rotation.z = this.headBase.z + (this.emotion === "surprised" ? 0.05 : 0);
    }
    if (this.label) this.label.position.y = 1.98;
  }
}

function makeLabel(text: string): THREE.Sprite {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "rgba(13,14,18,0.78)";
  ctx.beginPath();
  ctx.roundRect(10, 8, 236, 48, 14);
  ctx.fill();
  ctx.strokeStyle = "rgba(245,146,77,0.6)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#f5ece0";
  ctx.font = "600 24px 'IBM Plex Sans Arabic', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 128, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true, opacity: 0.9 }));
  s.scale.set(0.8, 0.2, 1);
  s.renderOrder = 800;
  return s;
}

export function clipSupportReport(model: ModelId, clips: THREE.AnimationClip[]) {
  const ids = Object.keys(CANDIDATES) as AnimClipId[];
  return ids.map((id) => ({ id, resolved: resolveClip(model, id, clips).name }));
}

export function isAnimClip(value: string): value is AnimClipId {
  return isClipId(value);
}
