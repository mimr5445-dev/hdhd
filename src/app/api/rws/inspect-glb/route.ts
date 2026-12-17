import fs from "node:fs";
import path from "node:path";
import { inspectGlbBuffer } from "@/lib/glb-inspect";

export const dynamic = "force-dynamic";

const BUNDLED = new Set(["robot.glb", "soldier.glb", "xbot.glb"]);
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

export async function POST(request: Request) {
  const ct = request.headers.get("content-type") ?? "";
  try {
    if (ct.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");
      if (!(file instanceof File)) {
        return Response.json({ ok: false, error: "لم يُرفق ملف GLB." }, { status: 400 });
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        return Response.json({ ok: false, error: "الحد الأقصى للفحص هو 25 ميجابايت." }, { status: 413 });
      }
      const bytes = new Uint8Array(await file.arrayBuffer());
      const report = inspectGlbBuffer(bytes, file.name || "upload.glb");
      return Response.json({ ok: report.valid, report }, { status: report.valid ? 200 : 422 });
    }

    const body = (await request.json().catch(() => null)) as { bundled?: unknown } | null;
    const bundled = typeof body?.bundled === "string" ? body.bundled.trim() : "";
    if (!BUNDLED.has(bundled)) {
      return Response.json({ ok: false, error: "اختر نموذجاً مدمجاً صالحاً أو ارفع ملف .glb." }, { status: 400 });
    }
    const full = path.join(process.cwd(), "public", "models", bundled);
    if (!fs.existsSync(full)) {
      return Response.json({ ok: false, error: "الملف غير موجود على الخادم." }, { status: 404 });
    }
    const bytes = new Uint8Array(fs.readFileSync(full));
    const report = inspectGlbBuffer(bytes, bundled);
    return Response.json({ ok: report.valid, report, sourcePath: `/models/${bundled}` });
  } catch (e) {
    return Response.json(
      { ok: false, error: e instanceof Error ? e.message : "تعذّر فحص الملف." },
      { status: 500 },
    );
  }
}
