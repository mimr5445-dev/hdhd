import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { rwsAssets } from "@/db/schema";
import { ensureRwsDb } from "@/lib/rws-db";

export const dynamic = "force-dynamic";

const ALLOWED_TYPES = new Set([
  "character",
  "environment",
  "vehicle",
  "object",
  "animation",
  "audio",
  "texture",
  "material",
]);

export async function GET() {
  await ensureRwsDb();
  const assets = await db
    .select()
    .from(rwsAssets)
    .orderBy(asc(rwsAssets.type), desc(rwsAssets.id));
  return Response.json({ ok: true, count: assets.length, assets });
}

export async function POST(request: Request) {
  await ensureRwsDb();
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return Response.json({ ok: false, error: "JSON غير صالح." }, { status: 400 });

  const str = (k: string) => (typeof body[k] === "string" ? (body[k] as string).trim() : "");
  const num = (k: string) => (typeof body[k] === "number" && Number.isFinite(body[k]) ? Math.max(0, Math.round(body[k] as number)) : 0);

  const assetId = str("assetId");
  const type = str("type");
  const displayName = str("displayName");
  const sourcePath = str("sourcePath");
  const licenseNote = str("licenseNote") || "غير محدد";

  if (!assetId || !/^[a-z0-9._-]{3,90}$/.test(assetId)) {
    return Response.json({ ok: false, error: "معرّف الأصل يجب أن يكون أحرفاً إنجليزية صغيرة وأرقاماً ونقاطاً." }, { status: 400 });
  }
  if (!ALLOWED_TYPES.has(type)) {
    return Response.json({ ok: false, error: "نوع الأصل غير مدعوم." }, { status: 400 });
  }
  if (!displayName || displayName.length > 120 || !sourcePath || sourcePath.length > 260) {
    return Response.json({ ok: false, error: "الاسم ومسار المصدر مطلوبان." }, { status: 400 });
  }

  const clips = Array.isArray(body.clips)
    ? (body.clips as unknown[]).filter((c): c is string => typeof c === "string").slice(0, 64)
    : [];

  const manifest =
    body.manifest && typeof body.manifest === "object"
      ? body.manifest
      : {
          schema: "rws.asset.v1",
          id: assetId,
          type,
          displayName,
          source: sourcePath,
          license: licenseNote,
          animations: clips,
        };

  const rows = await db
    .insert(rwsAssets)
    .values({
      assetId,
      type,
      displayName,
      sourcePath,
      fileBytes: num("fileBytes"),
      bones: num("bones"),
      triangles: num("triangles"),
      clipsJson: JSON.stringify(clips),
      manifestJson: JSON.stringify(manifest, null, 2),
      licenseNote: licenseNote.slice(0, 140),
    })
    .onConflictDoUpdate({
      target: rwsAssets.assetId,
      set: {
        type,
        displayName,
        sourcePath,
        fileBytes: num("fileBytes"),
        bones: num("bones"),
        triangles: num("triangles"),
        clipsJson: JSON.stringify(clips),
        manifestJson: JSON.stringify(manifest, null, 2),
        licenseNote: licenseNote.slice(0, 140),
      },
    })
    .returning();

  return Response.json({ ok: true, asset: rows[0] });
}

export async function DELETE(request: Request) {
  await ensureRwsDb();
  const id = new URL(request.url).searchParams.get("assetId")?.trim();
  if (!id) return Response.json({ ok: false, error: "assetId مفقود." }, { status: 400 });
  const deleted = await db
    .delete(rwsAssets)
    .where(eq(rwsAssets.assetId, id))
    .returning({ assetId: rwsAssets.assetId });
  if (!deleted.length) return Response.json({ ok: false, error: "الأصل غير موجود." }, { status: 404 });
  return Response.json({ ok: true });
}
