"use client";

import { useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Plus, ScanSearch, Trash2, Upload } from "lucide-react";

type AssetRow = {
  assetId: string;
  type: string;
  displayName: string;
  sourcePath: string;
  fileBytes: number;
  bones: number;
  triangles: number;
  clipsJson: string;
  manifestJson: string;
  licenseNote: string;
};

type GlbReport = {
  valid: boolean;
  error?: string;
  file?: string;
  bytes?: number;
  binBytes?: number;
  version?: number;
  generator?: string;
  meshes?: number;
  triangles?: number;
  skins?: number;
  joints?: number;
  materials?: number;
  textures?: number;
  animations?: string[];
  warnings?: string[];
  suggestedManifest?: Record<string, unknown>;
};

const TYPE_AR: Record<string, string> = {
  character: "شخصية",
  environment: "بيئة",
  vehicle: "آلية",
  object: "عنصر",
  animation: "حركة",
  audio: "صوت",
  texture: "خامة",
  material: "مادة",
};

export function GlbInspector({ initialAssets }: { initialAssets: AssetRow[] }) {
  const [assets, setAssets] = useState(initialAssets);
  const [report, setReport] = useState<GlbReport | null>(null);
  const [sourcePath, setSourcePath] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [assetId, setAssetId] = useState("");
  const [assetType, setAssetType] = useState("character");
  const [licenseNote, setLicenseNote] = useState("CC0-1.0");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  function hydrateForm(rep: GlbReport, src: string) {
    setReport(rep);
    if (!rep.valid || !rep.suggestedManifest) return;
    const m = rep.suggestedManifest;
    setAssetId(String(m.id ?? ""));
    setAssetType(String(m.type ?? "character"));
    setDisplayName(String(m.displayName ?? rep.file ?? ""));
    setSourcePath(src || String(m.source ?? ""));
    setLicenseNote(rep.file === "robot.glb" ? "CC0-1.0 / MIT" : "تحقق من ترخيص المصدر قبل النشر");
  }

  async function inspectBundled(name: string) {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/rws/inspect-glb", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bundled: name }),
      });
      const j = (await res.json()) as { report?: GlbReport; sourcePath?: string; error?: string };
      if (j.report) hydrateForm(j.report, j.sourcePath ?? `/models/${name}`);
      else setReport({ valid: false, error: j.error ?? "فشل الفحص." });
    } catch {
      setReport({ valid: false, error: "تعذّر الاتصال بالخادم." });
    } finally {
      setBusy(false);
    }
  }

  async function inspectUpload(file: File) {
    setBusy(true);
    setMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/rws/inspect-glb", { method: "POST", body: fd });
      const j = (await res.json()) as { report?: GlbReport; error?: string };
      if (j.report) hydrateForm(j.report, `content/${j.report.joints ? "characters" : "objects"}/${file.name}`);
      else setReport({ valid: false, error: j.error ?? "فشل الفحص." });
    } catch {
      setReport({ valid: false, error: "تعذّر الاتصال بالخادم." });
    } finally {
      setBusy(false);
    }
  }

  async function registerAsset() {
    if (!report?.valid) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/rws/assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assetId,
          type: assetType,
          displayName,
          sourcePath,
          licenseNote,
          fileBytes: report.bytes ?? 0,
          bones: report.joints ?? 0,
          triangles: report.triangles ?? 0,
          clips: report.animations ?? [],
        }),
      });
      const j = (await res.json()) as { ok?: boolean; error?: string };
      if (!j.ok) throw new Error(j.error ?? "رفض التسجيل.");
      const list = (await (await fetch("/api/rws/assets")).json()) as { assets?: AssetRow[] };
      setAssets(list.assets ?? []);
      setMsg(`تم تسجيل الأصل ${assetId} في كتالوج PostgreSQL وأصبح متاحاً فوراً في واجهة الهاتف.`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "فشل التسجيل.");
    } finally {
      setBusy(false);
    }
  }

  async function removeAsset(id: string) {
    await fetch(`/api/rws/assets?assetId=${encodeURIComponent(id)}`, { method: "DELETE" });
    setAssets((prev) => prev.filter((a) => a.assetId !== id));
  }

  return (
    <div className="space-y-6">
      <header className="rws-card p-6">
        <div className="rws-mono text-[11px] text-[#f28b44]">IMPORT PIPELINE · ASSET INSPECTOR & VALIDATOR</div>
        <h1 className="mt-1 text-2xl font-bold">فاحص ومُدقّق أصول GLB</h1>
        <p className="mt-2 max-w-3xl text-[13.5px] leading-7 text-[#a6a49f]">
          يقرأ ترويسة ملف glTF 2.0 الثنائي فعلياً، يتحقق من عدد العظام (ميزانية 128 عظمة لـ GPU Skinning)، المثلثات،
          الخامات، ومقاطع الحركة، ثم يولّد <span className="rws-mono">manifest.rws.json</span> محايداً ويُسجّله في الكتالوج.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={() => fileRef.current?.click()} className="rws-btn-primary">
            <Upload size={15} /> رفع ملف .glb من الهاتف
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".glb,model/gltf-binary"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void inspectUpload(f);
              e.target.value = "";
            }}
          />
          {["robot.glb", "soldier.glb", "xbot.glb"].map((name) => (
            <button key={name} type="button" disabled={busy} onClick={() => void inspectBundled(name)} className="rws-btn-ghost rws-mono text-[12px]">
              <ScanSearch size={14} /> فحص {name}
            </button>
          ))}
        </div>
      </header>

      {report ? (
        <section className="rws-card p-5">
          {!report.valid ? (
            <div className="flex items-center gap-2 text-[#f4a89a]">
              <AlertTriangle size={18} />
              <span>{report.error}</span>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[#8ee0d0]">
                  <CheckCircle2 size={18} />
                  <span className="rws-mono font-bold">{report.file}</span>
                  <span className="rws-pill rws-pill-mint rws-mono">glTF v{report.version} VALID</span>
                </div>
                <span className="rws-mono text-[11.5px] text-[#a6a49f]">
                  {((report.bytes ?? 0) / 1024).toFixed(0)} KB · {report.generator}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-6">
                {[
                  ["العظام", report.joints ?? 0],
                  ["الهياكل", report.skins ?? 0],
                  ["المثلثات", (report.triangles ?? 0).toLocaleString("en-US")],
                  ["المجسمات", report.meshes ?? 0],
                  ["الخامات", report.textures ?? 0],
                  ["الحركات", (report.animations ?? []).length],
                ].map(([label, val]) => (
                  <div key={String(label)} className="rws-card-soft p-3 text-center">
                    <div className="rws-mono text-lg font-bold text-white">{val}</div>
                    <div className="text-[11px] text-[#a6a49f]">{label}</div>
                  </div>
                ))}
              </div>

              {(report.warnings ?? []).length > 0 ? (
                <div className="rounded-xl border border-[#f28b44]/40 bg-[#f28b44]/10 p-3 text-[12.5px] text-[#ffd4b5]">
                  {(report.warnings ?? []).map((w) => (
                    <div key={w}>⚠ {w}</div>
                  ))}
                </div>
              ) : null}

              <div>
                <div className="mb-1.5 text-[12px] text-[#a6a49f]">مقاطع الحركة المكتشفة داخل الملف:</div>
                <div className="flex flex-wrap gap-1.5">
                  {(report.animations ?? []).map((clip) => (
                    <span key={clip} className="rws-pill rws-mono text-[11px] text-white">
                      {clip}
                    </span>
                  ))}
                  {!(report.animations ?? []).length ? (
                    <span className="text-[12px] text-[#73767e]">لا توجد مقاطع حركة (مجسم ثابت).</span>
                  ) : null}
                </div>
              </div>

              <div className="grid gap-3 border-t border-white/10 pt-4 md:grid-cols-2">
                <label className="text-[12px] text-[#a6a49f]">
                  معرّف الأصل (Asset ID)
                  <input
                    value={assetId}
                    onChange={(e) => setAssetId(e.target.value)}
                    dir="ltr"
                    className="rws-mono mt-1 w-full rounded-lg border border-white/15 bg-[#090b0f] px-3 py-2 text-[12.5px] text-white outline-none focus:border-[#f28b44]"
                  />
                </label>
                <label className="text-[12px] text-[#a6a49f]">
                  الاسم المعروض
                  <input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#090b0f] px-3 py-2 text-[13px] text-white outline-none focus:border-[#f28b44]"
                  />
                </label>
                <label className="text-[12px] text-[#a6a49f]">
                  نوع الأصل (التصنيف المحايد)
                  <select
                    value={assetType}
                    onChange={(e) => setAssetType(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#090b0f] px-3 py-2 text-[13px] text-white outline-none focus:border-[#f28b44]"
                  >
                    {Object.entries(TYPE_AR).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v} ({k})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-[12px] text-[#a6a49f]">
                  الترخيص والمصدر
                  <input
                    value={licenseNote}
                    onChange={(e) => setLicenseNote(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#090b0f] px-3 py-2 text-[13px] text-white outline-none focus:border-[#f28b44]"
                  />
                </label>
              </div>

              <button type="button" disabled={busy} onClick={() => void registerAsset()} className="rws-btn-primary">
                <Plus size={15} /> تسجيل الأصل في كتالوج المحرك
              </button>
              {msg ? <p className="text-[13px] text-[#8ee0d0]">{msg}</p> : null}
            </div>
          )}
        </section>
      ) : null}

      <section>
        <h2 className="mb-3 text-lg font-bold">كتالوج الأصول المسجّلة ({assets.length})</h2>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {assets.map((a) => {
            let clips: string[] = [];
            try {
              clips = JSON.parse(a.clipsJson) as string[];
            } catch {
              clips = [];
            }
            return (
              <article key={a.assetId} className="rws-card flex flex-col gap-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rws-pill rws-pill-accent text-[10px]">{TYPE_AR[a.type] ?? a.type}</span>
                    <h3 className="mt-1.5 text-[14.5px] font-bold">{a.displayName}</h3>
                    <div className="rws-mono text-[10.5px] text-[#7c8089]">{a.assetId}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void removeAsset(a.assetId)}
                    aria-label="حذف"
                    className="cursor-pointer rounded-md border border-white/10 p-1.5 text-[#f4a89a] hover:bg-white/5"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
                {a.bones > 0 || a.triangles > 0 ? (
                  <div className="rws-mono text-[11px] text-[#8ee0d0]">
                    {a.bones} bones · {a.triangles.toLocaleString("en-US")} tris · {clips.length} clips
                  </div>
                ) : null}
                <div className="text-[11px] text-[#a6a49f]">الترخيص: {a.licenseNote}</div>
                <details className="mt-auto">
                  <summary className="rws-mono cursor-pointer text-[10.5px] text-[#f28b44]">manifest.rws.json</summary>
                  <pre className="rws-code-pre mt-2 max-h-40 text-[10px]">{a.manifestJson}</pre>
                </details>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
