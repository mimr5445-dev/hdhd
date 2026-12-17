"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Copy, Download, FileCode2, Search } from "lucide-react";

type RepoEntry = {
  path: string;
  section: string;
  size: number;
  binary: boolean;
  lines: number;
  verifiedTag: string | null;
};

const SECTION_ORDER = ["root", "engine", "android-app", "shaders", "tests", "tools", "content", "third_party", ".github"];

export function RepoExplorer() {
  const params = useSearchParams();
  const initialFile = params.get("file") ?? "CONSTITUTION.md";

  const [files, setFiles] = useState<RepoEntry[]>([]);
  const [section, setSection] = useState("الكل");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(initialFile);
  const [content, setContent] = useState("");
  const [loadingFile, setLoadingFile] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/rws/files")
      .then((r) => r.json())
      .then((j: { files?: RepoEntry[] }) => {
        const list = j.files ?? [];
        setFiles(list);
        if (list.length && !list.some((f) => f.path === initialFile)) {
          setSelected(list[0].path);
        }
      })
      .catch(() => setFiles([]));
  }, [initialFile]);

  useEffect(() => {
    if (!selected) return;
    setLoadingFile(true);
    fetch(`/api/rws/files?path=${encodeURIComponent(selected)}`)
      .then((r) => r.json())
      .then((j: { ok?: boolean; content?: string; error?: string }) => {
        setContent(j.ok ? (j.content ?? "") : `// Error: ${j.error ?? "not found"}`);
      })
      .catch(() => setContent("// تعذّر قراءة الملف."))
      .finally(() => setLoadingFile(false));
  }, [selected]);

  const sections = useMemo(() => {
    const present = Array.from(new Set(files.map((f) => f.section)));
    return present.sort((a, b) => {
      const ia = SECTION_ORDER.indexOf(a);
      const ib = SECTION_ORDER.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  }, [files]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return files.filter(
      (f) => (section === "الكل" || f.section === section) && (!q || f.path.toLowerCase().includes(q)),
    );
  }, [files, section, query]);

  const activeMeta = files.find((f) => f.path === selected);

  async function copyContent() {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="space-y-4">
      <div className="rws-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="rws-mono text-[11px] text-[#f28b44]">RWS-ENGINE / NATIVE REPOSITORY</div>
            <h1 className="mt-1 text-2xl font-bold">مستعرض مستودع المحرك الأصلي</h1>
            <p className="mt-2 max-w-3xl text-[13.5px] leading-7 text-[#a6a49f]">
              {files.length} ملفاً فعلياً جاهزة للرفع على GitHub. تشمل 16 نظاماً في <span className="rws-mono">engine/</span>،
              ومشروع Kotlin/Compose/JNI في <span className="rws-mono">android-app/</span>، وشيدرات GLSL + ثنائيات{" "}
              <span className="rws-mono">.spv</span> المُدقّقة، واختبارات C++20، وملف{" "}
              <span className="rws-mono">build-rws-android.yml</span>.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href="/releases/RWS-ENGINE.zip" download="RWS-ENGINE.zip" className="rws-btn-primary">
              <Download size={15} /> تحميل ZIP الكامل
            </a>
            <a href="/releases/RWS-ENGINE.zip.sha256" download className="rws-btn-ghost text-[12px]">
              SHA-256
            </a>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSection("الكل")}
          className={`rws-pill cursor-pointer ${section === "الكل" ? "rws-pill-accent" : "bg-transparent"}`}
        >
          الكل ({files.length})
        </button>
        {sections.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSection(s)}
            className={`rws-pill rws-mono cursor-pointer ${section === s ? "rws-pill-accent" : "bg-transparent"}`}
          >
            {s} ({files.filter((f) => f.section === s).length})
          </button>
        ))}
        <label className="ms-auto flex min-w-[200px] items-center gap-2 rounded-lg border border-white/15 bg-[#12151c] px-3 py-1.5 text-[12.5px]">
          <Search size={14} className="text-[#73767e]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="بحث عن ملف..."
            className="w-full bg-transparent text-white outline-none placeholder:text-[#73767e]"
          />
        </label>
      </div>

      <div className="grid gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
        <aside className="rws-card max-h-[68vh] space-y-1 overflow-y-auto p-2.5">
          {filtered.map((f) => {
            const active = f.path === selected;
            return (
              <button
                key={f.path}
                type="button"
                onClick={() => setSelected(f.path)}
                dir="ltr"
                className={`block w-full cursor-pointer rounded-lg border px-2.5 py-2 text-left transition ${
                  active
                    ? "border-[#f28b44]/60 bg-[#f28b44]/12 text-white"
                    : "border-transparent bg-[#0d1016] text-[#c0bdb6] hover:border-white/15"
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <FileCode2 size={13} className="shrink-0 text-[#f28b44]" />
                  <span className="rws-mono truncate text-[11px] font-semibold">{f.path}</span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2 text-[9.5px] text-[#7c8089]">
                  <span className="rws-mono">
                    {f.binary ? `${f.size} B (binary)` : `${f.lines} lines · ${(f.size / 1024).toFixed(1)} KB`}
                  </span>
                  {f.verifiedTag ? (
                    <span className="rws-mono rounded bg-[#6ec9b8]/15 px-1.5 py-0.5 text-[8.5px] text-[#8ee0d0]">
                      {f.verifiedTag}
                    </span>
                  ) : null}
                </div>
              </button>
            );
          })}
          {!filtered.length ? <p className="p-4 text-center text-[12.5px] text-[#73767e]">لا توجد ملفات مطابقة.</p> : null}
        </aside>

        <section className="rws-card flex min-w-0 flex-col p-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div dir="ltr" className="min-w-0">
              <div className="rws-mono truncate text-[13px] font-bold text-[#ffb47c]">{selected}</div>
              {activeMeta ? (
                <div className="rws-mono mt-0.5 text-[10.5px] text-[#7c8089]">
                  {activeMeta.binary ? `${activeMeta.size} bytes` : `${activeMeta.lines} lines`}
                  {activeMeta.verifiedTag ? ` · ${activeMeta.verifiedTag}` : ""}
                </div>
              ) : null}
            </div>
            <button type="button" onClick={() => void copyContent()} className="rws-btn-ghost min-h-[34px] px-3 py-1 text-[12px]">
              {copied ? <Check size={14} className="text-[#6ec9b8]" /> : <Copy size={14} />}
              <span>{copied ? "تم النسخ" : "نسخ الملف"}</span>
            </button>
          </div>
          <pre className="rws-code-pre mt-3 max-h-[62vh] flex-1">
            {loadingFile ? "// Loading..." : content}
          </pre>
        </section>
      </div>
    </div>
  );
}
