import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { rwsProjects } from "@/db/schema";
import { ensureRwsDb } from "@/lib/rws-db";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureRwsDb();
  const rows = await db.select().from(rwsProjects).orderBy(desc(rwsProjects.updatedAt)).limit(60);
  const projects = rows.map((r) => {
    let payload: Record<string, unknown> = {};
    try {
      payload = JSON.parse(r.payloadJson) as Record<string, unknown>;
    } catch {
      payload = {};
    }
    return {
      id: r.id,
      code: r.code,
      title: r.title,
      payload,
      updatedAt: r.updatedAt.toISOString(),
    };
  });
  return Response.json({ ok: true, count: projects.length, projects });
}

export async function POST(request: Request) {
  await ensureRwsDb();
  const raw = await request.text();
  if (raw.length > 200_000) {
    return Response.json({ ok: false, error: "حجم المشروع يتجاوز 200 كيلوبايت." }, { status: 413 });
  }
  let body: { code?: unknown; title?: unknown; payload?: unknown };
  try {
    body = JSON.parse(raw) as { code?: unknown; title?: unknown; payload?: unknown };
  } catch {
    return Response.json({ ok: false, error: "JSON غير صالح." }, { status: 400 });
  }

  const payload = body.payload as Record<string, unknown> | undefined;
  if (!payload || typeof payload !== "object" || payload.schema !== "rws.project.v1") {
    return Response.json({ ok: false, error: "يجب أن يحمل المشروع schema: rws.project.v1." }, { status: 422 });
  }
  if (!Array.isArray(payload.entities)) {
    return Response.json({ ok: false, error: "حقل entities يجب أن يكون مصفوفة." }, { status: 422 });
  }

  const title =
    typeof body.title === "string" && body.title.trim()
      ? body.title.trim().slice(0, 100)
      : typeof payload.title === "string" && payload.title.trim()
        ? payload.title.trim().slice(0, 100)
        : "مشروع جديد";
  const code =
    typeof body.code === "string" && /^[a-z0-9._-]{3,80}$/.test(body.code.trim())
      ? body.code.trim()
      : `prj.${Date.now().toString(36)}`;

  const normalized = { ...payload, code, title };
  const rows = await db
    .insert(rwsProjects)
    .values({
      code,
      title,
      payloadJson: JSON.stringify(normalized, null, 2),
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: rwsProjects.code,
      set: {
        title,
        payloadJson: JSON.stringify(normalized, null, 2),
        updatedAt: new Date(),
      },
    })
    .returning();

  return Response.json({
    ok: true,
    project: {
      id: rows[0].id,
      code: rows[0].code,
      title: rows[0].title,
      payload: normalized,
      updatedAt: rows[0].updatedAt.toISOString(),
    },
  });
}

export async function DELETE(request: Request) {
  await ensureRwsDb();
  const code = new URL(request.url).searchParams.get("code")?.trim();
  if (!code) return Response.json({ ok: false, error: "code مفقود." }, { status: 400 });
  const deleted = await db
    .delete(rwsProjects)
    .where(eq(rwsProjects.code, code))
    .returning({ code: rwsProjects.code });
  if (!deleted.length) return Response.json({ ok: false, error: "المشروع غير موجود." }, { status: 404 });
  return Response.json({ ok: true });
}
