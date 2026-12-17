import { RoadmapBoard } from "@/components/rws/RoadmapBoard";
import { RwsShell } from "@/components/rws/RwsShell";
import { getRwsOverview } from "@/lib/rws-db";
import "../rws.css";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "خارطة المراحل الثمانية — RWS Engine",
};

export default async function RwsRoadmapPage() {
  const data = await getRwsOverview();
  return (
    <RwsShell>
      <RoadmapBoard
        initialMilestones={data.milestones}
        initialTasks={data.tasks}
        verification={data.verification}
      />
    </RwsShell>
  );
}
