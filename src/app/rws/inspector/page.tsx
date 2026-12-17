import { GlbInspector } from "@/components/rws/GlbInspector";
import { RwsShell } from "@/components/rws/RwsShell";
import { getRwsOverview } from "@/lib/rws-db";
import "../rws.css";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "فاحص أصول GLB — RWS Engine",
};

export default async function RwsInspectorPage() {
  const data = await getRwsOverview();
  return (
    <RwsShell>
      <GlbInspector initialAssets={data.assets} />
    </RwsShell>
  );
}
