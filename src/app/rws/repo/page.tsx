import { Suspense } from "react";
import { RepoExplorer } from "@/components/rws/RepoExplorer";
import { RwsShell } from "@/components/rws/RwsShell";
import "../rws.css";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "مستودع RWS-ENGINE — تصفح الكود الأصلي",
};

export default function RwsRepoPage() {
  return (
    <RwsShell>
      <Suspense fallback={<div className="rws-card p-6 text-center text-sm text-[#a6a49f]">جارٍ تحميل فهرس المستودع...</div>}>
        <RepoExplorer />
      </Suspense>
    </RwsShell>
  );
}
