"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Box,
  Camera,
  Download,
  Film,
  Home,
  Maximize2,
  MousePointer2,
  Move,
  Pause,
  Play,
  Plus,
  RotateCw,
  Save,
  Settings,
  SlidersHorizontal,
  Smartphone,
  Sun,
  Trash2,
  User,
  X,
} from "lucide-react";
import {
  PhoneViewport,
  type ViewportEntity,
  type ViewportEnv,
  type ViewportTool,
} from "@/components/rws/PhoneViewport";

type Screen = "home" | "scene" | "assets" | "character" | "environment" | "settings";
type Sheet = "none" | "timeline" | "camera" | "properties";

type TrackItem = { id: string; kind: string; targetId: string; payload: string; start: number; duration: number };

type RwsProject = {
  schema: "rws.project.v1";
  code: string;
  title: string;
  fps: 30 | 60;
  duration: number;
  environmentAsset: string;
  settings: {
    renderer: string;
    abi: string;
    shadowMap: number;
    textureCompression: string;
    gpuSkinning: boolean;
  };
  camera: { preset: string; fov: number };
  entities: ViewportEntity[];
  tracks: TrackItem[];
};

type AssetRow = {
  assetId: string;
  type: string;
  displayName: string;
  sourcePath: string;
  bones: number;
  triangles: number;
  clipsJson: string;
  licenseNote: string;
};

type SavedProjectRow = { code: string; title: string; payload: RwsProject; updatedAt: string };

const DEFAULT_PROJECT: RwsProject = {
  schema: "rws.project.v1",
  code: "prj.stage1_demo",
  title: "مشروع المرحلة الأولى",
  fps: 60,
  duration: 15,
  environmentAsset: "asset.environment.default_stage",
  settings: { renderer: "vulkan", abi: "arm64-v8a", shadowMap: 1024, textureCompression: "ASTC", gpuSkinning: true },
  camera: { preset: "establishing", fov: 45 },
  entities: [
    { id: "ent_01", label: "كيان 01", type: "character", assetId: "asset.character.rig_cc0_01", position: [0, 0, 0], rotationY: 0, scale: 1, state: "Walk" },
  ],
  tracks: [
    { id: "t1", kind: "animation", targetId: "ent_01", payload: "Idle", start: 0, duration: 4 },
    { id: "t2", kind: "animation", targetId: "ent_01", payload: "Walk", start: 4, duration: 6 },
    { id: "t3", kind: "animation", targetId: "ent_01", payload: "Run", start: 10, duration: 5 },
    { id: "c1", kind: "camera", targetId: "main", payload: "establishing", start: 0, duration: 7 },
    { id: "c2", kind: "camera", targetId: "main", payload: "closeup", start: 7, duration: 8 },
  ],
};

const CAM_PRESETS = [
  ["establishing", "تأسيسية"],
  ["closeup", "قريبة"],
  ["low_angle", "منخفضة"],
  ["over_shoulder", "خلف الكتف"],
  ["top_down", "علوية"],
];

const STATES = ["Idle", "Walk", "Run", "Jump", "Wave", "Dance", "Sitting"];

export function MobileStudioPrototype({
  initialAssets,
  initialProjects,
}: {
  initialAssets: AssetRow[];
  initialProjects: SavedProjectRow[];
}) {
  const [framed, setFramed] = useState(true);
  const [screen, setScreen] = useState<Screen>("scene");
  const [sheet, setSheet] = useState<Sheet>("none");
  const [projects, setProjects] = useState<SavedProjectRow[]>(initialProjects);
  const [project, setProject] = useState<RwsProject>(() => {
    const first = initialProjects[0]?.payload;
    return first && first.schema === "rws.project.v1" ? { ...DEFAULT_PROJECT, ...first } : DEFAULT_PROJECT;
  });
  const [selectedId, setSelectedId] = useState<string | null>("ent_01");
  const [tool, setTool] = useState<ViewportTool>("select");
  const [playing, setPlaying] = useState(true);
  const [playhead, setPlayhead] = useState(4.5);
  const [assetTab, setAssetTab] = useState<"character" | "environment" | "audio">("character");
  const [env, setEnv] = useState<ViewportEnv>({
    skyColor: "#0c0f16",
    sunIntensity: 2.5,
    sunAngle: 0.85,
    fogDensity: 0.018,
    showGrid: true,
  });
  const [toast, setToast] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const say = (m: string) => {
    setToast(m);
    window.setTimeout(() => setToast((cur) => (cur === m ? null : cur)), 2200);
  };

  // On real narrow screens force full-bleed phone frame
  useEffect(() => {
    const check = () => {
      if (window.innerWidth < 520) setFramed(false);
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Advance playhead gently while playing
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setPlayhead((t) => {
        const next = t + 0.1;
        return next >= project.duration ? 0 : +next.toFixed(1);
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [playing, project.duration]);

  const assetSources = useMemo(() => {
    const map: Record<string, string> = {};
    for (const a of initialAssets) map[a.assetId] = a.sourcePath;
    return map;
  }, [initialAssets]);

  const selectedEntity = useMemo(
    () => project.entities.find((e) => e.id === selectedId) ?? project.entities[0] ?? null,
    [project.entities, selectedId],
  );

  function updateEntity(id: string, patch: Partial<ViewportEntity>) {
    setProject((prev) => ({
      ...prev,
      entities: prev.entities.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
  }

  function addAssetToScene(asset: AssetRow) {
    if (asset.type === "environment") {
      setProject((p) => ({ ...p, environmentAsset: asset.assetId }));
      setEnv((e) =>
        asset.assetId.includes("dusk")
          ? { ...e, skyColor: "#241914", sunIntensity: 3.1, sunAngle: 0.25, fogDensity: 0.025 }
          : { ...e, skyColor: "#0c0f16", sunIntensity: 2.5, sunAngle: 0.85, fogDensity: 0.018 },
      );
      setScreen("scene");
      say(`تم تعيين البيئة: ${asset.displayName}`);
      return;
    }
    if (asset.type === "audio") {
      setProject((p) => ({
        ...p,
        tracks: [...p.tracks, { id: `a_${Date.now().toString(36)}`, kind: "audio", targetId: "master", payload: asset.assetId, start: playhead, duration: 5 }],
      }));
      say(`أُضيف الصوت إلى الخط الزمني عند ${playhead}ث`);
      return;
    }
    const id = `ent_${Date.now().toString(36)}`;
    const idx = project.entities.length;
    const ent: ViewportEntity = {
      id,
      label: `${asset.displayName.slice(0, 18)}`,
      type: asset.type,
      assetId: asset.assetId,
      position: [(idx % 3 - 1) * 1.8, 0, -Math.floor(idx / 3) * 1.8],
      rotationY: 0,
      scale: 1,
      state: "Idle",
    };
    setProject((p) => ({ ...p, entities: [...p.entities, ent] }));
    setSelectedId(id);
    setScreen("scene");
    setSheet("properties");
    say(`أُضيف الكيان إلى المشهد`);
  }

  async function saveProject() {
    setSaving(true);
    try {
      const res = await fetch("/api/rws/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: project.code, title: project.title, payload: project }),
      });
      const j = (await res.json()) as { ok?: boolean; error?: string };
      if (!j.ok) throw new Error(j.error ?? "تعذّر الحفظ");
      const list = (await (await fetch("/api/rws/projects")).json()) as { projects?: SavedProjectRow[] };
      setProjects(list.projects ?? []);
      say("حُفظ المشروع (rws.project.v1) ✓");
    } catch (e) {
      say(e instanceof Error ? e.message : "فشل الحفظ");
    } finally {
      setSaving(false);
    }
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(project, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${project.code}.rws.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    say("تم تنزيل ملف المشروع .rws.json");
  }

  const show3d = screen === "scene" || screen === "character" || screen === "environment";

  return (
    <div className="rws-phone-wrap" dir="rtl">
      <div className={`rws-phone-frame ${framed ? "framed" : ""}`}>
        {/* Compact Top Bar */}
        <header className="z-20 flex h-12 shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#0d1016]/95 px-3">
          <div className="flex items-center gap-2 min-w-0">
            <Link href="/" className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 text-[#c7c3bc]">
              <ArrowRight size={15} />
            </Link>
            <div className="min-w-0 leading-tight">
              <div className="rws-latin truncate text-[11px] font-bold text-[#f28b44]">RWS STUDIO UI</div>
              <div className="truncate text-[10px] text-[#8e929b]">{project.title}</div>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void saveProject()}
              disabled={saving}
              className="flex cursor-pointer items-center gap-1 rounded-lg bg-[#f28b44] px-2.5 py-1.5 text-[11px] font-bold text-[#170b04]"
            >
              <Save size={12} /> {saving ? "..." : "حفظ"}
            </button>
            <button
              type="button"
              onClick={() => setFramed(!framed)}
              title="تبديل إطار الهاتف"
              className="hidden h-8 w-8 cursor-pointer place-items-center rounded-lg border border-white/10 text-[#a6a49f] sm:grid"
            >
              {framed ? <Maximize2 size={14} /> : <Smartphone size={14} />}
            </button>
          </div>
        </header>

        {/* Main Full-Screen Content Area */}
        <div className="relative flex-1 overflow-hidden">
          {show3d ? (
            <PhoneViewport
              entities={project.entities}
              assetSources={assetSources}
              selectedId={selectedEntity?.id ?? null}
              tool={screen === "scene" ? tool : "select"}
              env={env}
              cameraPreset={screen === "character" ? "closeup" : project.camera.preset}
              fov={project.camera.fov}
              playing={playing}
              onSelect={(id) => {
                setSelectedId(id);
                if (id && screen === "scene") setSheet("properties");
              }}
              onUpdateEntity={updateEntity}
            />
          ) : null}

          {/* Honest Prototype Label inside 3D view */}
          {show3d ? (
            <div className="pointer-events-none absolute inset-x-3 top-2.5 z-10 flex items-center justify-between gap-2">
              <span className="rounded-full border border-white/15 bg-black/65 px-2.5 py-1 text-[9.5px] text-[#d5d1c8] backdrop-blur">
                معاينة واجهة الهاتف · Vulkan SurfaceView في أندرويد
              </span>
              <span className="rws-mono rounded-full border border-[#6ec9b8]/40 bg-black/65 px-2 py-1 text-[9.5px] text-[#8ee0d0]">
                {playhead.toFixed(1)}s
              </span>
            </div>
          ) : null}

          {/* Screen 2: SCENE overlay touch controls (no floating desktop windows!) */}
          {screen === "scene" ? (
            <>
              <div className="absolute right-2.5 top-12 z-10 flex flex-col gap-1.5">
                {([
                  ["select", MousePointer2, "تحديد"],
                  ["move_xz", Move, "تحريك XZ"],
                  ["move_y", ArrowRight, "ارتفاع Y"],
                  ["rotate", RotateCw, "تدوير"],
                ] as const).map(([id, Icon, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTool(id)}
                    className={`flex h-10 w-10 cursor-pointer flex-col items-center justify-center rounded-xl border text-[8px] backdrop-blur ${
                      tool === id
                        ? "border-[#f28b44] bg-[#f28b44] text-[#170b04] font-bold"
                        : "border-white/15 bg-[#0d1016]/80 text-[#d4d0c8]"
                    }`}
                  >
                    <Icon size={15} className={id === "move_y" ? "-rotate-90" : ""} />
                    <span>{label.split(" ")[0]}</span>
                  </button>
                ))}
              </div>

              <div className="absolute left-2.5 top-12 z-10 flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => setScreen("environment")}
                  className="flex h-10 cursor-pointer items-center gap-1 rounded-xl border border-white/15 bg-[#0d1016]/80 px-2.5 text-[10.5px] text-[#d4d0c8] backdrop-blur"
                >
                  <Sun size={14} className="text-[#f28b44]" /> البيئة
                </button>
              </div>

              {/* Bottom Sheet Launcher Pills (Screens 6, 7, 8) */}
              <div className="absolute inset-x-3 bottom-3 z-10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSheet(sheet === "timeline" ? "none" : "timeline")}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-2 text-[11.5px] font-medium backdrop-blur ${
                      sheet === "timeline" ? "border-[#f28b44] bg-[#f28b44] text-[#170b04]" : "border-white/15 bg-[#12151c]/90 text-white"
                    }`}
                  >
                    <Film size={13} /> الخط الزمني
                  </button>
                  <button
                    type="button"
                    onClick={() => setSheet(sheet === "camera" ? "none" : "camera")}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-2 text-[11.5px] font-medium backdrop-blur ${
                      sheet === "camera" ? "border-[#f28b44] bg-[#f28b44] text-[#170b04]" : "border-white/15 bg-[#12151c]/90 text-white"
                    }`}
                  >
                    <Camera size={13} /> الكاميرا
                  </button>
                  <button
                    type="button"
                    onClick={() => setSheet(sheet === "properties" ? "none" : "properties")}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-2 text-[11.5px] font-medium backdrop-blur ${
                      sheet === "properties" ? "border-[#f28b44] bg-[#f28b44] text-[#170b04]" : "border-white/15 bg-[#12151c]/90 text-white"
                    }`}
                  >
                    <SlidersHorizontal size={13} /> الخصائص
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setPlaying(!playing)}
                  aria-label={playing ? "إيقاف" : "تشغيل"}
                  className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full bg-[#6ec9b8] text-[#071613]"
                >
                  {playing ? <Pause size={16} /> : <Play size={16} />}
                </button>
              </div>
            </>
          ) : null}

          {/* Screen 4: CHARACTER Animation Controller */}
          {screen === "character" ? (
            <div className="absolute inset-x-0 bottom-0 z-10 rounded-t-2xl border-t border-white/15 bg-[#12151c]/95 p-4 backdrop-blur">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-[14.5px] font-bold">الشخصية وآلة الحالات (FSM)</h2>
                  <p className="text-[11px] text-[#a6a49f]">
                    {selectedEntity ? `${selectedEntity.label} · ${selectedEntity.assetId}` : "أضف شخصية من شاشة الأصول"}
                  </p>
                </div>
                <button type="button" onClick={() => setScreen("scene")} className="text-[11.5px] text-[#f28b44] cursor-pointer">
                  المشهد ←
                </button>
              </div>
              {selectedEntity ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {STATES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        updateEntity(selectedEntity.id, { state: st });
                        setPlaying(true);
                        say(`انتقال الحالة إلى ${st} (Crossfade 0.25s)`);
                      }}
                      className={`rws-mono cursor-pointer rounded-lg border px-3 py-2 text-[11.5px] ${
                        selectedEntity.state === st
                          ? "border-[#f28b44] bg-[#f28b44]/20 text-[#ffb47c]"
                          : "border-white/12 bg-[#0a0c10] text-[#c7c3bc]"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Screen 5: ENVIRONMENT */}
          {screen === "environment" ? (
            <div className="absolute inset-x-0 bottom-0 z-10 rounded-t-2xl border-t border-white/15 bg-[#12151c]/95 p-4 space-y-3 backdrop-blur">
              <div className="flex items-center justify-between">
                <h2 className="text-[14.5px] font-bold">البيئة والإضاءة</h2>
                <button type="button" onClick={() => setScreen("scene")} className="text-[11.5px] text-[#f28b44] cursor-pointer">
                  تم
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  ["ليلي استوديو", "#0c0f16"],
                  ["غروب دافئ", "#2a1b14"],
                  ["فجر بارد", "#14202c"],
                  ["ضباب رمادي", "#1d2024"],
                ].map(([label, hex]) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setEnv({ ...env, skyColor: hex })}
                    className={`cursor-pointer rounded-lg border px-3 py-1.5 text-[11.5px] ${
                      env.skyColor === hex ? "border-[#f28b44] bg-[#f28b44]/15 text-white" : "border-white/12 text-[#a6a49f]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <label className="block text-[11.5px] text-[#a6a49f]">
                شدة الشمس ({env.sunIntensity.toFixed(1)})
                <input
                  type="range"
                  min={0.5}
                  max={4.5}
                  step={0.1}
                  value={env.sunIntensity}
                  onChange={(e) => setEnv({ ...env, sunIntensity: +e.target.value })}
                  className="mt-1 w-full accent-[#f28b44]"
                />
              </label>
              <label className="block text-[11.5px] text-[#a6a49f]">
                كثافة الضباب ({env.fogDensity.toFixed(3)})
                <input
                  type="range"
                  min={0}
                  max={0.06}
                  step={0.002}
                  value={env.fogDensity}
                  onChange={(e) => setEnv({ ...env, fogDensity: +e.target.value })}
                  className="mt-1 w-full accent-[#f28b44]"
                />
              </label>
              <label className="flex items-center gap-2 text-[12px] text-[#d4d0c8]">
                <input
                  type="checkbox"
                  checked={env.showGrid}
                  onChange={(e) => setEnv({ ...env, showGrid: e.target.checked })}
                  className="accent-[#f28b44]"
                />
                إظهار شبكة الأرضية
              </label>
            </div>
          ) : null}

          {/* Screen 1: HOME */}
          {screen === "home" ? (
            <div className="h-full overflow-y-auto p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">الرئيسية — مشاريعك</h2>
                <button
                  type="button"
                  onClick={() => {
                    const fresh: RwsProject = {
                      ...DEFAULT_PROJECT,
                      code: `prj.${Date.now().toString(36)}`,
                      title: `مشروع جديد ${projects.length + 1}`,
                    };
                    setProject(fresh);
                    setSelectedId(fresh.entities[0]?.id ?? null);
                    setScreen("scene");
                    say("تم إنشاء مشروع جديد");
                  }}
                  className="flex cursor-pointer items-center gap-1 rounded-lg bg-[#f28b44] px-3 py-1.5 text-[12px] font-bold text-[#170b04]"
                >
                  <Plus size={14} /> مشروع جديد
                </button>
              </div>
              <div className="space-y-2">
                {projects.map((row) => (
                  <button
                    key={row.code}
                    type="button"
                    onClick={() => {
                      setProject({ ...DEFAULT_PROJECT, ...row.payload });
                      setSelectedId(row.payload.entities?.[0]?.id ?? null);
                      setScreen("scene");
                      say(`فُتح المشروع: ${row.title}`);
                    }}
                    className={`block w-full cursor-pointer rounded-xl border p-3.5 text-right ${
                      project.code === row.code ? "border-[#f28b44]/60 bg-[#f28b44]/10" : "border-white/10 bg-[#12151c]"
                    }`}
                  >
                    <div className="text-[14px] font-bold">{row.title}</div>
                    <div className="rws-mono mt-1 text-[10.5px] text-[#8e929b]">
                      {row.code} · {row.payload.entities?.length ?? 0} كيانات · {row.payload.duration ?? 15}s
                    </div>
                  </button>
                ))}
              </div>
              <button type="button" onClick={exportJson} className="rws-btn-ghost w-full text-[12.5px]">
                <Download size={14} /> تصدير المشروع الحالي (.rws.json)
              </button>
            </div>
          ) : null}

          {/* Screen 3: ASSETS */}
          {screen === "assets" ? (
            <div className="h-full overflow-y-auto p-4 space-y-3">
              <h2 className="text-lg font-bold">مكتبة الأصول (محايدة)</h2>
              <div className="grid grid-cols-3 gap-1.5">
                {([
                  ["character", "الشخصيات"],
                  ["environment", "البيئات"],
                  ["audio", "الأصوات"],
                ] as const).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setAssetTab(id)}
                    className={`cursor-pointer rounded-lg border py-2 text-[12px] font-medium ${
                      assetTab === id ? "border-[#f28b44] bg-[#f28b44]/15 text-[#ffb47c]" : "border-white/10 bg-[#12151c] text-[#a6a49f]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="space-y-2">
                {initialAssets
                  .filter((a) => a.type === assetTab)
                  .map((a) => (
                    <div key={a.assetId} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#12151c] p-3">
                      <div className="min-w-0">
                        <div className="truncate text-[13.5px] font-bold">{a.displayName}</div>
                        <div className="rws-mono truncate text-[10px] text-[#7c8089]">{a.assetId}</div>
                        {a.bones > 0 ? (
                          <div className="rws-mono text-[10px] text-[#8ee0d0]">{a.bones} عظمة · {a.triangles.toLocaleString("en-US")} مثلث</div>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={() => addAssetToScene(a)}
                        className="shrink-0 cursor-pointer rounded-lg bg-[#f28b44] px-3 py-1.5 text-[11.5px] font-bold text-[#170b04]"
                      >
                        إضافة
                      </button>
                    </div>
                  ))}
              </div>
              <Link href="/rws/inspector" className="rws-btn-ghost w-full text-[12px]">
                + فحص واستيراد ملف GLB جديد
              </Link>
            </div>
          ) : null}

          {/* Screen 9: SETTINGS */}
          {screen === "settings" ? (
            <div className="h-full overflow-y-auto p-4 space-y-3">
              <h2 className="text-lg font-bold">إعدادات المشروع والمحرك</h2>
              <label className="block text-[12px] text-[#a6a49f]">
                اسم المشروع
                <input
                  value={project.title}
                  onChange={(e) => setProject({ ...project, title: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#12151c] px-3 py-2 text-[13px] text-white outline-none focus:border-[#f28b44]"
                />
              </label>
              <div className="grid grid-cols-2 gap-2 text-[12px]">
                <div className="rounded-xl border border-white/10 bg-[#12151c] p-3">
                  <div className="text-[#8e929b]">مسار الرسم</div>
                  <div className="rws-mono mt-1 font-bold text-[#ffb47c]">Vulkan 1.1+</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#12151c] p-3">
                  <div className="text-[#8e929b]">المعمارية</div>
                  <div className="rws-mono mt-1 font-bold text-[#8ee0d0]">arm64-v8a</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#12151c] p-3">
                  <div className="text-[#8e929b]">ضغط الخامات</div>
                  <div className="rws-mono mt-1 font-bold">ASTC / ETC2</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#12151c] p-3">
                  <div className="text-[#8e929b]">معدل الإطارات</div>
                  <select
                    value={project.fps}
                    onChange={(e) => setProject({ ...project, fps: Number(e.target.value) as 30 | 60 })}
                    className="rws-mono mt-1 w-full rounded bg-[#0a0c10] px-2 py-1 text-white"
                  >
                    <option value={30}>30 FPS</option>
                    <option value={60}>60 FPS</option>
                  </select>
                </div>
              </div>
              <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#12151c] p-3 text-[13px]">
                <span>GPU Skinning (SSBO 128 عظمة)</span>
                <input
                  type="checkbox"
                  checked={project.settings.gpuSkinning}
                  onChange={(e) => setProject({ ...project, settings: { ...project.settings, gpuSkinning: e.target.checked } })}
                  className="accent-[#f28b44]"
                />
              </label>
              <button type="button" onClick={exportJson} className="rws-btn-primary w-full text-[13px]">
                <Download size={15} /> تنزيل ملف المشروع (rws.project.v1)
              </button>
            </div>
          ) : null}
        </div>

        {/* Contextual Bottom Sheets (Screens 6, 7, 8 — NO floating desktop windows!) */}
        {sheet !== "none" ? (
          <>
            <div className="rws-sheet-backdrop" onClick={() => setSheet("none")} />
            <div className="rws-bottom-sheet">
              <div className="rws-sheet-handle" />
              <div className="flex items-center justify-between border-b border-white/10 px-4 pb-2.5">
                <h3 className="text-[14px] font-bold">
                  {sheet === "timeline" ? "الخط الزمني" : sheet === "camera" ? "الكاميرا" : "خصائص الكيان"}
                </h3>
                <button type="button" onClick={() => setSheet("none")} className="cursor-pointer rounded-md p-1 text-[#a6a49f]">
                  <X size={16} />
                </button>
              </div>
              <div className="overflow-y-auto p-4 space-y-3">
                {sheet === "timeline" ? (
                  <>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setPlaying(!playing)}
                        className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full bg-[#f28b44] text-[#170b04]"
                      >
                        {playing ? <Pause size={15} /> : <Play size={15} />}
                      </button>
                      <input
                        type="range"
                        min={0}
                        max={project.duration}
                        step={0.1}
                        value={playhead}
                        dir="ltr"
                        onChange={(e) => { setPlaying(false); setPlayhead(+e.target.value); }}
                        className="w-full accent-[#f28b44]"
                      />
                      <span className="rws-mono text-[11px] text-[#ffb47c]">
                        {playhead.toFixed(1)}/{project.duration}s
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {["animation", "camera", "audio"].map((kind) => (
                        <div key={kind} className="flex items-center gap-2">
                          <span className="w-12 text-[10px] text-[#8e929b]">
                            {kind === "animation" ? "حركة" : kind === "camera" ? "كاميرا" : "صوت"}
                          </span>
                          <div className="relative h-6 flex-1 overflow-hidden rounded bg-[#090b0f] border border-white/10" dir="ltr">
                            {project.tracks
                              .filter((t) => t.kind === kind)
                              .map((t) => (
                                <button
                                  key={t.id}
                                  type="button"
                                  onClick={() => {
                                    setPlayhead(t.start);
                                    if (kind === "animation" && selectedEntity) updateEntity(selectedEntity.id, { state: t.payload });
                                    if (kind === "camera") setProject((p) => ({ ...p, camera: { ...p.camera, preset: t.payload } }));
                                  }}
                                  style={{
                                    left: `${(t.start / project.duration) * 100}%`,
                                    width: `${(t.duration / project.duration) * 100}%`,
                                    background: kind === "animation" ? "#f28b44" : kind === "camera" ? "#5aa9e6" : "#6ec9b8",
                                  }}
                                  className="rws-mono absolute top-0.5 h-5 cursor-pointer truncate rounded px-1 text-[9px] font-bold text-[#0c0e12]"
                                >
                                  {t.payload}
                                </button>
                              ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                ) : null}

                {sheet === "camera" ? (
                  <>
                    <p className="text-[11.5px] text-[#a6a49f]">
                      لمس مباشر: اسحب بإصبعين للتدوير، اقرص للتكبير/التصغير، أو اختر وضعاً سينمائياً:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {CAM_PRESETS.map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setProject((p) => ({ ...p, camera: { ...p.camera, preset: id } }))}
                          className={`cursor-pointer rounded-lg border px-3 py-2 text-[12px] ${
                            project.camera.preset === id ? "border-[#f28b44] bg-[#f28b44]/20 text-[#ffb47c]" : "border-white/12 text-[#c7c3bc]"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <label className="block text-[12px] text-[#a6a49f]">
                      مجال الرؤية FOV (<span className="rws-mono">{project.camera.fov}°</span>)
                      <input
                        type="range"
                        min={20}
                        max={85}
                        value={project.camera.fov}
                        onChange={(e) => setProject((p) => ({ ...p, camera: { ...p.camera, fov: +e.target.value } }))}
                        className="mt-1 w-full accent-[#f28b44]"
                      />
                    </label>
                  </>
                ) : null}

                {sheet === "properties" ? (
                  selectedEntity ? (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <input
                          value={selectedEntity.label}
                          onChange={(e) => updateEntity(selectedEntity.id, { label: e.target.value })}
                          className="w-full rounded-lg border border-white/15 bg-[#090b0f] px-3 py-1.5 text-[13px] font-bold text-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setProject((p) => ({ ...p, entities: p.entities.filter((e) => e.id !== selectedEntity.id) }));
                            setSelectedId(null);
                            setSheet("none");
                          }}
                          className="cursor-pointer rounded-lg border border-[#e26d5a]/40 p-2 text-[#f4a89a]"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <div className="rws-mono text-[10px] text-[#7c8089]">{selectedEntity.assetId}</div>
                      {(["X", "Y", "Z"] as const).map((axis, idx) => (
                        <label key={axis} className="block text-[11.5px] text-[#a6a49f]">
                          الموضع {axis} (<span className="rws-mono">{selectedEntity.position[idx].toFixed(2)}</span>)
                          <input
                            type="range"
                            min={idx === 1 ? 0 : -8}
                            max={idx === 1 ? 5 : 8}
                            step={0.1}
                            value={selectedEntity.position[idx]}
                            onChange={(e) => {
                              const pos: [number, number, number] = [...selectedEntity.position];
                              pos[idx] = +e.target.value;
                              updateEntity(selectedEntity.id, { position: pos });
                            }}
                            className="mt-0.5 w-full accent-[#6ec9b8]"
                          />
                        </label>
                      ))}
                      <label className="block text-[11.5px] text-[#a6a49f]">
                        المقياس (<span className="rws-mono">{selectedEntity.scale.toFixed(2)}x</span>)
                        <input
                          type="range"
                          min={0.3}
                          max={2.5}
                          step={0.05}
                          value={selectedEntity.scale}
                          onChange={(e) => updateEntity(selectedEntity.id, { scale: +e.target.value })}
                          className="mt-0.5 w-full accent-[#f28b44]"
                        />
                      </label>
                    </>
                  ) : (
                    <p className="text-[12.5px] text-[#8e929b]">المس أي كيان في المشهد لتعديل خصائصه.</p>
                  )
                ) : null}
              </div>
            </div>
          </>
        ) : null}

        {/* Toast */}
        {toast ? (
          <div className="pointer-events-none absolute inset-x-4 bottom-[72px] z-40 rounded-full border border-[#6ec9b8]/45 bg-[#0d1016]/95 px-4 py-2 text-center text-[11.5px] text-[#8ee0d0] shadow-lg">
            {toast}
          </div>
        ) : null}

        {/* Native-Style 5-Tab Bottom Navigation Bar */}
        <nav className="z-20 grid h-[60px] shrink-0 grid-cols-5 border-t border-white/10 bg-[#0d1016] px-1">
          {([
            ["home", Home, "الرئيسية"],
            ["scene", Film, "المشهد"],
            ["assets", Box, "الأصول"],
            ["character", User, "الشخصية"],
            ["settings", Settings, "الإعدادات"],
          ] as const).map(([id, Icon, label]) => {
            const active = screen === id || (id === "scene" && screen === "environment");
            return (
              <button
                key={id}
                type="button"
                onClick={() => { setScreen(id); setSheet("none"); }}
                className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] ${
                  active ? "text-[#f28b44] font-bold" : "text-[#73767e]"
                }`}
              >
                <Icon size={18} strokeWidth={active ? 2.2 : 1.7} />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
