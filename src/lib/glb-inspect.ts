/** Pure TypeScript binary glTF 2.0 (.glb) container parser & Android mobile budget inspector. */

export type GlbReport =
  | {
      valid: false;
      error: string;
    }
  | {
      valid: true;
      file: string;
      bytes: number;
      binBytes: number;
      version: number;
      generator: string;
      meshes: number;
      triangles: number;
      skins: number;
      joints: number;
      materials: number;
      textures: number;
      animations: string[];
      warnings: string[];
      suggestedManifest: Record<string, unknown>;
    };

export function inspectGlbBuffer(buf: Uint8Array, fileName: string): GlbReport {
  if (buf.byteLength < 20) {
    return { valid: false, error: "الملف أصغر من ترويسة GLB القياسية (20 بايت)." };
  }
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const magic = view.getUint32(0, true);
  const version = view.getUint32(4, true);
  const total = view.getUint32(8, true);

  if (magic !== 0x46546c67) {
    return { valid: false, error: "ليس ملف GLB صالحاً (ترويسة glTF السحرية غير مطابقة)." };
  }
  if (version !== 2) {
    return { valid: false, error: `إصدار glTF غير مدعوم (${version})؛ المطلوب الإصدار 2.` };
  }
  if (total > buf.byteLength || total < 20) {
    return { valid: false, error: "الطول المعلن داخل حاوية GLB يتجاوز حجم الملف الفعلي." };
  }

  let offset = 12;
  let doc: Record<string, unknown> | null = null;
  let binBytes = 0;

  while (offset + 8 <= total) {
    const chunkLen = view.getUint32(offset, true);
    const chunkType = view.getUint32(offset + 4, true);
    offset += 8;
    if (offset + chunkLen > total) {
      return { valid: false, error: "قطعة بيانات (chunk) داخل GLB تتجاوز حدود الملف." };
    }
    if (chunkType === 0x4e4f534a && !doc) {
      try {
        const rawJson = new TextDecoder("utf-8").decode(buf.subarray(offset, offset + chunkLen));
        doc = JSON.parse(rawJson.replace(/[\0\s]+$/, "")) as Record<string, unknown>;
      } catch {
        return { valid: false, error: "تعذّر قراءة قطعة JSON داخل ملف GLB." };
      }
    } else if (chunkType === 0x004e4942) {
      binBytes = chunkLen;
    }
    offset += chunkLen;
  }

  if (!doc) {
    return { valid: false, error: "ملف GLB يفتقد قطعة JSON الإلزامية." };
  }

  const skins = Array.isArray(doc.skins) ? (doc.skins as { joints?: unknown[] }[]) : [];
  const joints = skins.reduce((sum, s) => sum + (Array.isArray(s.joints) ? s.joints.length : 0), 0);
  const accessors = Array.isArray(doc.accessors) ? (doc.accessors as { count?: number }[]) : [];
  const meshes = Array.isArray(doc.meshes)
    ? (doc.meshes as { primitives?: { indices?: number; attributes?: { POSITION?: number } }[] }[])
    : [];
  let triangles = 0;
  for (const m of meshes) {
    for (const p of m.primitives ?? []) {
      if (typeof p.indices === "number" && accessors[p.indices]?.count) {
        triangles += Math.floor((accessors[p.indices].count ?? 0) / 3);
      } else if (typeof p.attributes?.POSITION === "number" && accessors[p.attributes.POSITION]?.count) {
        triangles += Math.floor((accessors[p.attributes.POSITION].count ?? 0) / 3);
      }
    }
  }
  const animList = Array.isArray(doc.animations)
    ? (doc.animations as { name?: string }[]).map((a, i) => a.name || `clip_${i}`)
    : [];
  const materials = Array.isArray(doc.materials) ? doc.materials.length : 0;
  const textures = Array.isArray(doc.images) ? doc.images.length : 0;
  const assetMeta = (doc.asset ?? {}) as { generator?: string };

  const warnings: string[] = [];
  if (joints > 128) {
    warnings.push(`عدد العظام (${joints}) يتجاوز سعة مصفوفة GPU Skinning الافتراضية (128 عظمة).`);
  }
  if (triangles > 65000) {
    warnings.push(`عدد المثلثات (${triangles.toLocaleString("en-US")}) مرتفع لهواتف الفئة المتوسطة؛ يُنصح بإضافة LOD.`);
  }
  if (buf.byteLength > 25 * 1024 * 1024) {
    warnings.push("حجم الملف يتجاوز 25 ميجابايت؛ يُنصح بضغط الخامات إلى ASTC/ETC2.");
  }

  const slug = fileName
    .replace(/\.glb$/i, "")
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "") || "imported_asset";
  const guessedType = joints > 0 ? "character" : "object";
  const states: Record<string, string> = {};
  for (const clip of animList.slice(0, 12)) {
    const low = clip.toLowerCase();
    if (low.includes("idle") && !states.Idle) states.Idle = clip;
    else if (low.includes("walk") && !states.Walk) states.Walk = clip;
    else if (low.includes("run") && !states.Run) states.Run = clip;
    else if (low.includes("jump") && !states.Jump) states.Jump = clip;
    else if (low.includes("wave") && !states.Wave) states.Wave = clip;
  }

  return {
    valid: true,
    file: fileName,
    bytes: buf.byteLength,
    binBytes,
    version,
    generator: assetMeta.generator ?? "unknown",
    meshes: meshes.length,
    triangles,
    skins: skins.length,
    joints,
    materials,
    textures,
    animations: animList,
    warnings,
    suggestedManifest: {
      schema: "rws.asset.v1",
      id: `asset.${guessedType}.${slug}`,
      type: guessedType,
      displayName: fileName.replace(/\.glb$/i, ""),
      source: `${guessedType}s/${fileName}`,
      license: "REPLACE_WITH_VERIFIED_LICENSE",
      joints,
      triangles,
      animations: animList,
      states,
    },
  };
}
