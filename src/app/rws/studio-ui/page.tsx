import { MobileStudioPrototype } from "@/components/rws/MobileStudioPrototype";
import { getRwsOverview } from "@/lib/rws-db";
import "../rws.css";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "RWS Studio UI — نموذج واجهة الهاتف (9 شاشات)",
  description: "نموذج تفاعلي لواجهة الهاتف بـ 9 شاشات وأدراج سفلية بدون نوافذ عائمة، يصدّر مشاريع rws.project.v1.",
};

export default async function RwsStudioUiPage() {
  const data = await getRwsOverview();
  const projects = data.projects.map((p) => {
    let payload: Record<string, unknown> = {};
    try {
      payload = JSON.parse(p.payloadJson) as Record<string, unknown>;
    } catch {
      payload = {};
    }
    return {
      code: p.code,
      title: p.title,
      payload: payload as never,
      updatedAt: p.updatedAt.toISOString(),
    };
  });
  return <MobileStudioPrototype initialAssets={data.assets} initialProjects={projects} />;
}
