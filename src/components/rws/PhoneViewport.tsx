"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";

export type ViewportEntity = {
  id: string;
  label: string;
  type: string;
  assetId: string;
  position: [number, number, number];
  rotationY: number;
  scale: number;
  state?: string;
};

export type ViewportTool = "select" | "move_xz" | "move_y" | "rotate";

export type ViewportEnv = {
  skyColor: string;
  sunIntensity: number;
  sunAngle: number;
  fogDensity: number;
  showGrid: boolean;
};

const gltfCache = new Map<string, Promise<GLTF>>();
const loader = new GLTFLoader();

function loadGlb(url: string) {
  let p = gltfCache.get(url);
  if (!p) {
    p = loader.loadAsync(url).catch((e) => {
      gltfCache.delete(url);
      throw e;
    });
    gltfCache.set(url, p);
  }
  return p;
}

function matchClip(clips: THREE.AnimationClip[], desired: string): THREE.AnimationClip | null {
  if (!clips.length) return null;
  const want = desired.toLowerCase();
  const exact = clips.find((c) => c.name.toLowerCase() === want);
  if (exact) return exact;
  const loose = clips.find((c) => c.name.toLowerCase().includes(want));
  if (loose) return loose;
  const idle = clips.find((c) => c.name.toLowerCase().includes("idle"));
  return idle ?? clips[0];
}

/**
 * Mobile touch-first 3D preview for the RWS Studio UI prototype.
 * In the native Android app, this entire view is replaced by RwsVulkanSurfaceView (C++20 Vulkan, no WebView).
 * Gestures:
 *  - 1 finger / primary pointer: tap to select entity, drag to move/rotate according to active tool
 *  - 2 fingers pinch (or wheel): zoom camera
 *  - 2 fingers drag (or drag empty space in select mode): orbit camera
 */
export function PhoneViewport({
  entities,
  assetSources,
  selectedId,
  tool,
  env,
  cameraPreset,
  fov,
  playing,
  onSelect,
  onUpdateEntity,
}: {
  entities: ViewportEntity[];
  assetSources: Record<string, string>;
  selectedId: string | null;
  tool: ViewportTool;
  env: ViewportEnv;
  cameraPreset: string;
  fov: number;
  playing: boolean;
  onSelect: (id: string | null) => void;
  onUpdateEntity: (id: string, patch: Partial<ViewportEntity>) => void;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ entities, assetSources, selectedId, tool, env, playing, onSelect, onUpdateEntity });
  propsRef.current = { entities, assetSources, selectedId, tool, env, playing, onSelect, onUpdateEntity };

  const rigRef = useRef({ target: new THREE.Vector3(0, 0.9, 0), yaw: 0.6, pitch: 0.35, distance: 6.2 });
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  useEffect(() => {
    const rig = rigRef.current;
    if (cameraPreset === "establishing") { rig.yaw = 0.65; rig.pitch = 0.38; rig.distance = 8.5; rig.target.set(0, 0.9, 0); }
    else if (cameraPreset === "closeup") { rig.yaw = 0.2; rig.pitch = 0.1; rig.distance = 2.9; rig.target.set(0, 1.15, 0); }
    else if (cameraPreset === "low_angle") { rig.yaw = 0.45; rig.pitch = -0.02; rig.distance = 4.6; rig.target.set(0, 0.85, 0); }
    else if (cameraPreset === "over_shoulder") { rig.yaw = -0.6; rig.pitch = 0.14; rig.distance = 3.4; rig.target.set(0, 1.1, 0); }
    else if (cameraPreset === "top_down") { rig.yaw = 0.0; rig.pitch = 1.32; rig.distance = 10.5; rig.target.set(0, 0, 0); }
  }, [cameraPreset]);

  useEffect(() => {
    if (cameraRef.current) {
      cameraRef.current.fov = fov;
      cameraRef.current.updateProjectionMatrix();
    }
  }, [fov]);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 160);
    cameraRef.current = camera;

    const hemi = new THREE.HemisphereLight(0xcfdaf0, 0x252832, 1.3);
    const sun = new THREE.DirectionalLight(0xffe9cf, 2.4);
    sun.position.set(4, 8, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    scene.add(hemi, sun);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(28, 64),
      new THREE.MeshStandardMaterial({ color: 0x161922, roughness: 0.78, metalness: 0.12 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const grid = new THREE.GridHelper(28, 28, 0x3b4254, 0x222633);
    grid.position.y = 0.006;
    scene.add(grid);

    const stageRing = new THREE.Mesh(
      new THREE.RingGeometry(2.2, 2.26, 72),
      new THREE.MeshBasicMaterial({ color: 0xf28b44, side: THREE.DoubleSide, transparent: true, opacity: 0.45 }),
    );
    stageRing.rotation.x = -Math.PI / 2;
    stageRing.position.y = 0.01;
    scene.add(stageRing);

    const selRing = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.76, 40),
      new THREE.MeshBasicMaterial({ color: 0x6ec9b8, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }),
    );
    selRing.rotation.x = -Math.PI / 2;
    selRing.position.y = 0.025;
    selRing.visible = false;
    scene.add(selRing);

    type NodeRec = {
      root: THREE.Group;
      assetKey: string;
      mixer: THREE.AnimationMixer | null;
      clips: THREE.AnimationClip[];
      activeState: string;
      action: THREE.AnimationAction | null;
    };
    const nodes = new Map<string, NodeRec>();

    const syncEntities = () => {
      const { entities: list, assetSources: srcs } = propsRef.current;
      const alive = new Set(list.map((e) => e.id));
      for (const [id, rec] of nodes) {
        if (!alive.has(id)) {
          scene.remove(rec.root);
          nodes.delete(id);
        }
      }
      for (const ent of list) {
        const src = srcs[ent.assetId] ?? "";
        const assetKey = `${ent.type}:${ent.assetId}:${src}`;
        let rec = nodes.get(ent.id);
        if (!rec || rec.assetKey !== assetKey) {
          if (rec) scene.remove(rec.root);
          const root = new THREE.Group();
          root.userData.entityId = ent.id;
          // Lightweight proxy while GLB loads (or for non-GLB entities)
          const proxy = new THREE.Mesh(
            new THREE.CapsuleGeometry(0.32, 1.0, 6, 12),
            new THREE.MeshStandardMaterial({
              color: ent.type === "character" ? 0xf28b44 : 0x6ec9b8,
              roughness: 0.5,
              metalness: 0.25,
            }),
          );
          proxy.position.y = 0.82;
          proxy.castShadow = true;
          root.add(proxy);
          scene.add(root);
          rec = { root, assetKey, mixer: null, clips: [], activeState: "", action: null };
          nodes.set(ent.id, rec);

          if (src.endsWith(".glb")) {
            const captured = rec;
            loadGlb(src)
              .then((gltf) => {
                if (nodes.get(ent.id) !== captured) return;
                captured.root.remove(proxy);
                const model = cloneSkinned(gltf.scene);
                model.traverse((o) => {
                  const m = o as THREE.Mesh;
                  if (m.isMesh) {
                    m.castShadow = true;
                    m.receiveShadow = true;
                    m.frustumCulled = false;
                  }
                });
                model.updateMatrixWorld(true);
                model.traverse((o) => {
                  const sm = o as THREE.SkinnedMesh;
                  if (sm.isSkinnedMesh) sm.skeleton.update();
                });
                const box = new THREE.Box3().setFromObject(model, true);
                const h = Math.max(0.2, box.max.y - box.min.y);
                model.scale.multiplyScalar(1.8 / h);
                model.updateMatrixWorld(true);
                model.traverse((o) => {
                  const sm = o as THREE.SkinnedMesh;
                  if (sm.isSkinnedMesh) sm.skeleton.update();
                });
                const norm = new THREE.Box3().setFromObject(model, true);
                model.position.y -= norm.min.y;
                captured.root.add(model);
                captured.mixer = new THREE.AnimationMixer(model);
                captured.clips = gltf.animations;
              })
              .catch(() => {
                /* keep proxy cleanly */
              });
          }
        }
        rec.root.position.set(ent.position[0], ent.position[1], ent.position[2]);
        rec.root.rotation.y = ent.rotationY;
        rec.root.scale.setScalar(ent.scale);

        const desired = ent.state ?? "Idle";
        if (rec.mixer && rec.activeState !== desired) {
          const clip = matchClip(rec.clips, desired);
          if (clip) {
            const next = rec.mixer.clipAction(clip);
            next.reset().setEffectiveWeight(1).play();
            if (rec.action && rec.action !== next) next.crossFadeFrom(rec.action, 0.25, false);
            rec.action = next;
          }
          rec.activeState = desired;
        }
      }
    };

    const resize = () => {
      const r = host.getBoundingClientRect();
      const w = Math.max(1, r.width);
      const h = Math.max(1, r.height);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    // Multi-touch & pointer gestures
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const pointers = new Map<number, { x: number; y: number }>();
    let dragMode: "none" | "orbit" | "entity" = "none";
    let downPos = { x: 0, y: 0 };
    let moved = false;
    let lastPinch = 0;
    let lastMid = { x: 0, y: 0 };

    const pickAt = (clientX: number, clientY: number): string | null => {
      const r = canvas.getBoundingClientRect();
      ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const targets = Array.from(nodes.values()).map((n) => n.root);
      const hits = raycaster.intersectObjects(targets, true);
      if (!hits.length) return null;
      let cur: THREE.Object3D | null = hits[0].object;
      while (cur) {
        if (typeof cur.userData?.entityId === "string") return cur.userData.entityId as string;
        cur = cur.parent;
      }
      return null;
    };

    const onDown = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      moved = false;
      downPos = { x: e.clientX, y: e.clientY };
      if (pointers.size === 2) {
        const [a, b] = Array.from(pointers.values());
        lastPinch = Math.hypot(a.x - b.x, a.y - b.y);
        lastMid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        dragMode = "orbit";
      } else if (pointers.size === 1) {
        const { tool: activeTool, selectedId: sel } = propsRef.current;
        const hit = pickAt(e.clientX, e.clientY);
        if (activeTool !== "select" && sel && (hit === sel || !hit)) {
          dragMode = "entity";
        } else {
          dragMode = "orbit";
        }
      }
    };

    const onMove = (e: PointerEvent) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 5) moved = true;

      if (pointers.size === 2) {
        const [a, b] = Array.from(pointers.values());
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (lastPinch > 8 && dist > 8) {
          rigRef.current.distance = THREE.MathUtils.clamp(rigRef.current.distance / (dist / lastPinch), 1.6, 28);
        }
        const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        rigRef.current.yaw -= (mid.x - lastMid.x) * 0.008;
        rigRef.current.pitch = THREE.MathUtils.clamp(rigRef.current.pitch + (mid.y - lastMid.y) * 0.008, -0.15, 1.38);
        lastPinch = dist;
        lastMid = mid;
        return;
      }

      if (dragMode === "entity" && propsRef.current.selectedId) {
        const ent = propsRef.current.entities.find((x) => x.id === propsRef.current.selectedId);
        if (!ent) return;
        const activeTool = propsRef.current.tool;
        if (activeTool === "rotate") {
          propsRef.current.onUpdateEntity(ent.id, { rotationY: +(ent.rotationY + dx * 0.015).toFixed(3) });
        } else if (activeTool === "move_y") {
          propsRef.current.onUpdateEntity(ent.id, {
            position: [ent.position[0], +THREE.MathUtils.clamp(ent.position[1] - dy * 0.02, 0, 8).toFixed(2), ent.position[2]],
          });
        } else if (activeTool === "move_xz") {
          const r = canvas.getBoundingClientRect();
          ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
          raycaster.setFromCamera(ndc, camera);
          const pt = new THREE.Vector3();
          if (raycaster.ray.intersectPlane(groundPlane, pt)) {
            propsRef.current.onUpdateEntity(ent.id, {
              position: [+THREE.MathUtils.clamp(pt.x, -12, 12).toFixed(2), ent.position[1], +THREE.MathUtils.clamp(pt.z, -12, 12).toFixed(2)],
            });
          }
        }
      } else if (dragMode === "orbit" && pointers.size === 1) {
        rigRef.current.yaw -= dx * 0.008;
        rigRef.current.pitch = THREE.MathUtils.clamp(rigRef.current.pitch + dy * 0.008, -0.15, 1.38);
      }
    };

    const onUp = (e: PointerEvent) => {
      const wasSingle = pointers.size === 1;
      pointers.delete(e.pointerId);
      if (wasSingle && !moved) {
        propsRef.current.onSelect(pickAt(e.clientX, e.clientY));
      }
      if (pointers.size === 0) dragMode = "none";
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      rigRef.current.distance = THREE.MathUtils.clamp(rigRef.current.distance * (1 + e.deltaY * 0.001), 1.6, 28);
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });

    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      syncEntities();
      const { env: e, selectedId: sel, playing: isPlaying } = propsRef.current;
      scene.background = new THREE.Color(e.skyColor);
      scene.fog = new THREE.FogExp2(e.skyColor, e.fogDensity);
      sun.intensity = e.sunIntensity;
      sun.position.set(Math.cos(e.sunAngle) * 7, 7.5, Math.sin(e.sunAngle) * 7);
      grid.visible = e.showGrid;

      if (isPlaying) {
        for (const rec of nodes.values()) rec.mixer?.update(dt);
      }

      const selRec = sel ? nodes.get(sel) : null;
      selRing.visible = Boolean(selRec);
      if (selRec) selRing.position.set(selRec.root.position.x, 0.025, selRec.root.position.z);

      const rig = rigRef.current;
      const cp = Math.cos(rig.pitch);
      camera.position.set(
        rig.target.x + Math.sin(rig.yaw) * cp * rig.distance,
        rig.target.y + Math.sin(rig.pitch) * rig.distance,
        rig.target.z + Math.cos(rig.yaw) * cp * rig.distance,
      );
      camera.lookAt(rig.target);
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("wheel", onWheel);
      renderer.dispose();
    };
  }, []);

  return (
    <div ref={hostRef} className="relative h-full w-full touch-none bg-[#0a0c10]">
      <canvas ref={canvasRef} className="block h-full w-full" aria-label="معاينة المشهد ثلاثي الأبعاد" />
    </div>
  );
}
