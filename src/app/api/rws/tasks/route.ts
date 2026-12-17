import { eq } from "drizzle-orm";
import { db } from "@/db";
import { rwsTasks } from "@/db/schema";
import { ensureRwsDb, getRwsOverview, recomputeMilestoneProgress } from "@/lib/rws-db";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
  await ensureRwsDb();
  const body = (await request.json().catch(() => null)) as {
    code?: unknown;
    done?: unknown;
    verifiedNote?: unknown;
  } | null;

  if (!body || typeof body.code !== "string" || typeof body.done !== "boolean") {
    return Response.json({ ok: false, error: "مطلوب code وdone." }, { status: 400 });
  }

  const update: { done: boolean; verifiedNote?: string } = { done: body.done };
  if (typeof body.verifiedNote === "string") {
    update.verifiedNote = body.verifiedNote.trim().slice(0, 300);
  }

  const updated = await db
    .update(rwsTasks)
    .set(update)
    .where(eq(rwsTasks.code, body.code.trim()))
    .returning({ code: rwsTasks.code });

  if (!updated.length) {
    return Response.json({ ok: false, error: "المهمة غير موجودة." }, { status: 404 });
  }

  await recomputeMilestoneProgress();
  const overview = await getRwsOverview();
  return Response.json({ ok: true, milestones: overview.milestones, tasks: overview.tasks, counts: overview.counts });
}
