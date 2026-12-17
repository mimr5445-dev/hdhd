import { getRwsOverview } from "@/lib/rws-db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getRwsOverview();
    return Response.json({ ok: true, ...data });
  } catch (e) {
    return Response.json(
      { ok: false, error: e instanceof Error ? e.message : "Database error" },
      { status: 500 },
    );
  }
}
