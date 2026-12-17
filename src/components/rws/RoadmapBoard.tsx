"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Circle, Terminal } from "lucide-react";

type Milestone = {
  stageNo: number;
  code: string;
  title: string;
  summary: string;
  gateCriteria: string;
  status: string;
  progressPct: number;
};

type Task = {
  stageNo: number;
  code: string;
  subsystem: string;
  title: string;
  done: boolean;
  verifiedNote: string;
};

export function RoadmapBoard({
  initialMilestones,
  initialTasks,
  verification,
}: {
  initialMilestones: Milestone[];
  initialTasks: Task[];
  verification: Record<string, unknown> | null;
}) {
  const [milestones, setMilestones] = useState(initialMilestones);
  const [tasks, setTasks] = useState(initialTasks);
  const [busyCode, setBusyCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const doneCount = tasks.filter((t) => t.done).length;
  const overall = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;

  async function toggle(task: Task) {
    setBusyCode(task.code);
    setError(null);
    try {
      const res = await fetch("/api/rws/tasks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: task.code, done: !task.done }),
      });
      const j = (await res.json()) as {
        ok?: boolean;
        milestones?: Milestone[];
        tasks?: Task[];
        error?: string;
      };
      if (!j.ok || !j.milestones || !j.tasks) throw new Error(j.error ?? "تعذّر التحديث.");
      setMilestones(j.milestones);
      setTasks(j.tasks);
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطأ في الاتصال.");
    } finally {
      setBusyCode(null);
    }
  }

  return (
    <div className="space-y-6">
      <header className="rws-card p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="rws-mono text-[11px] text-[#f28b44]">STRICT 8-STAGE EXECUTION ORDER</div>
            <h1 className="mt-1 text-2xl font-bold">خارطة المراحل الثمانية وبوابات القبول</h1>
            <p className="mt-2 max-w-3xl text-[13.5px] leading-7 text-[#a6a49f]">
              كل مهمة محفوظة في PostgreSQL. لا تتجاوز مرحلة إلى التي تليها قبل تحقق بوابة القبول على هاتف حقيقي.
              التقدم الحالي يعكس ما تم التحقق منه فعلياً فقط (بدون مبالغة).
            </p>
          </div>
          <div className="text-left">
            <div className="rws-mono text-4xl font-bold text-[#f28b44]">{overall}%</div>
            <div className="text-[12px] text-[#a6a49f]">
              {doneCount} من {tasks.length} مهمة
            </div>
          </div>
        </div>
        <div className="rws-progress-track mt-4">
          <div className="rws-progress-fill" style={{ width: `${overall}%` }} />
        </div>
        {error ? <p className="mt-3 text-[12.5px] text-[#f4a89a]">{error}</p> : null}
      </header>

      {verification ? (
        <details className="rws-card p-4">
          <summary className="flex cursor-pointer items-center gap-2 text-[13.5px] font-bold text-[#8ee0d0]">
            <Terminal size={16} />
            <span>سجل التحقق الأصلي على خادم Linux (g++20 + Vulkan + spirv-val + ctest)</span>
          </summary>
          <pre className="rws-code-pre mt-3 max-h-[340px]">
            {JSON.stringify(verification, null, 2)}
          </pre>
        </details>
      ) : null}

      <div className="space-y-4">
        {milestones.map((m) => {
          const list = tasks.filter((t) => t.stageNo === m.stageNo);
          const pillCls =
            m.status === "done"
              ? "rws-pill-mint"
              : m.status === "in_progress"
                ? "rws-pill-accent"
                : "";
          const statusAr =
            m.status === "done" ? "مكتملة" : m.status === "in_progress" ? "قيد التنفيذ" : "بانتظار البوابة";
          return (
            <section key={m.code} className="rws-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="rws-mono grid h-9 w-9 place-items-center rounded-lg bg-[#f28b44]/15 text-[14px] font-bold text-[#ffb47c]">
                    {m.stageNo}
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-[16.5px] font-bold">{m.title}</h2>
                      <span className={`rws-pill ${pillCls}`}>{statusAr}</span>
                    </div>
                    <p className="mt-0.5 text-[13px] text-[#a6a49f]">{m.summary}</p>
                  </div>
                </div>
                <span className="rws-mono text-[15px] font-bold text-white">{m.progressPct}%</span>
              </div>

              <div className="rws-progress-track mt-3">
                <div className="rws-progress-fill" style={{ width: `${m.progressPct}%` }} />
              </div>

              <div className="mt-3 rounded-lg border border-white/10 bg-[#0d1016] px-3 py-2 text-[12px] text-[#c7c3bc]">
                <strong className="text-[#8ee0d0]">بوابة القبول: </strong>
                {m.gateCriteria}
              </div>

              <div className="mt-3 grid gap-2 md:grid-cols-2">
                {list.map((t) => (
                  <button
                    key={t.code}
                    type="button"
                    disabled={busyCode === t.code}
                    onClick={() => void toggle(t)}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-right transition ${
                      t.done
                        ? "border-[#6ec9b8]/35 bg-[#6ec9b8]/[0.07]"
                        : "border-white/10 bg-[#0d1016] hover:border-[#f28b44]/40"
                    }`}
                  >
                    {t.done ? (
                      <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#6ec9b8]" />
                    ) : (
                      <Circle size={18} className="mt-0.5 shrink-0 text-[#73767e]" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="rws-mono text-[10px] text-[#f28b44]">{t.code}</span>
                        <span className="rws-mono text-[10px] text-[#73767e]">{t.subsystem}</span>
                      </div>
                      <div className={`mt-0.5 text-[13px] leading-6 ${t.done ? "text-white" : "text-[#d0ccc4]"}`}>
                        {t.title}
                      </div>
                      {t.verifiedNote ? (
                        <div className="mt-1 text-[11px] text-[#8ee0d0]/90">{t.verifiedNote}</div>
                      ) : null}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <div className="rws-card flex flex-wrap items-center justify-between gap-3 p-4 text-[13px]">
        <span className="text-[#a6a49f]">بعد كل إنجاز فعلي على الهاتف، سجّل بصمته في السجل المقدس.</span>
        <Link href="/ledger" className="rws-btn-ghost min-h-[36px] px-4 py-1 text-[12.5px]">
          فتح السجل المقدس ←
        </Link>
      </div>
    </div>
  );
}
