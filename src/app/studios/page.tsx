import fs from "node:fs";
import path from "node:path";
import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, GraduationCap, Heart, Landmark, Map as MapIcon, Sparkles, Swords, Zap } from "lucide-react";
import { LIBRARY_COUNTS, MOTION_VERSION } from "@/motion/catalog";
import { STUDIO_PRESETS } from "@/motion/presets";
import { STUDIO_ORDER, STUDIOS, type StudioId } from "@/motion/studios";
import "../hub.css";

export const metadata = {
  title: "Rakan Studios — أرشيف معاينة الويب (خط الأساس 11%)",
  description: "نموذج المعاينة السابق على الويب — محفوظ للمرجعية فقط وليس محرك أندرويد النهائي.",
};

const ICONS: Record<StudioId, typeof Swords> = {
  battle: Swords,
  action: Zap,
  story: Heart,
  strategy: MapIcon,
  explainer: GraduationCap,
  history: Landmark,
  free: Sparkles,
};

const STATS: [number, string][] = [
  [LIBRARY_COUNTS.characters, "شخصية"],
  [LIBRARY_COUNTS.vehicles, "آلية وطائرة"],
  [LIBRARY_COUNTS.environments, "بيئة"],
  [LIBRARY_COUNTS.props, "جسمًا"],
  [LIBRARY_COUNTS.animations, "حركة"],
  [LIBRARY_COUNTS.cameras, "كاميرا"],
  [LIBRARY_COUNTS.music, "مسارًا صوتيًا"],
  [STUDIO_PRESETS.length, "مشهدًا جاهزًا"],
];

export default function StudiosArchiveHub() {
  const hasCover = (id: string) => fs.existsSync(path.join(process.cwd(), "public", "hub", `${id}.jpg`));

  return (
    <main className="hub" dir="rtl">
      <header className="hub-top">
        <div className="hub-brand">
          <strong className="latin">RAKAN STUDIOS</strong>
          <small className="latin">v{MOTION_VERSION} · ARCHIVE</small>
        </div>
        <Link href="/" className="hub-toplink" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <ArrowRight size={14} /> العودة إلى RWS Engine
        </Link>
      </header>

      <div
        style={{
          marginTop: 18,
          padding: "12px 16px",
          borderRadius: 12,
          border: "1px solid rgba(242,139,68,0.4)",
          background: "rgba(242,139,68,0.09)",
          fontSize: 13,
          lineHeight: 1.8,
          color: "#f4d7c1",
        }}
      >
        <strong style={{ color: "#fff" }}>أرشيف معاينة الويب (خط الأساس السابق):</strong> هذه الاستوديوهات تعمل بـ Three.js داخل المتصفح وهي
        محفوظة للمرجعية فقط. المحرك النهائي المعتمد بقرار <strong>ADR-0001</strong> هو{" "}
        <Link href="/" style={{ color: "#f5924d", textDecoration: "underline" }}>
          RWS Engine (C++20 + Vulkan + Kotlin)
        </Link>
        .
      </div>

      <section className="hub-hero">
        <h1>الاستوديوهات السابقة (معاينة ويب)</h1>
        <p>سبعة استوديوهات ويب محفوظة لتجربة الأفكار واختبار ملفات الشخصيات قبل نقلها إلى المحرك الأصلي.</p>
        <ul className="hub-stats">
          {STATS.map(([n, label]) => (
            <li key={label}>
              <strong className="latin">{n}</strong>
              <span>{label}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="hub-grid" aria-label="الاستوديوهات">
        {STUDIO_ORDER.map((id) => {
          const studio = STUDIOS[id];
          const Icon = ICONS[id];
          const scenes = id === "free" ? STUDIO_PRESETS.length : STUDIO_PRESETS.filter((p) => p.studio === id).length;
          return (
            <Link key={id} href={id === "free" ? "/motion" : `/studios/${id}`} className="hub-card" style={{ "--accent": studio.accent } as CSSProperties}>
              <div className="hub-cover">
                {hasCover(id) ? <img src={`/hub/${id}.jpg`} alt={`لقطة من ${studio.name}`} loading="lazy" /> : null}
                <span className="hub-icon">
                  <Icon size={20} />
                </span>
              </div>
              <div className="hub-body">
                <small className="latin">{studio.en}</small>
                <h2>{studio.name}</h2>
                <p>{studio.desc}</p>
                <div className="hub-meta">
                  <span>{scenes} مشاهد جاهزة</span>
                  <span>
                    {studio.characters.length || LIBRARY_COUNTS.characters} شخصية {id === "free" ? "" : "مقترحة"}
                  </span>
                </div>
                <span className="hub-enter">
                  فتح المعاينة <ArrowLeft size={15} />
                </span>
              </div>
            </Link>
          );
        })}
      </section>
    </main>
  );
}
