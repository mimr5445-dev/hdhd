import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  CloudCog,
  Download,
  FolderGit2,
  Layers,
  ListChecks,
  ScanSearch,
  ShieldBan,
  Smartphone,
} from "lucide-react";
import { RwsShell } from "@/components/rws/RwsShell";
import { getRwsOverview } from "@/lib/rws-db";
import "./rws/rws.css";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "RWS Engine — Custom Android 3D Engine",
  description:
    "مركز قيادة ومستودع RWS Engine: محرك ثلاثي الأبعاد مخصص لنظام Android بلغة C++20 وVulkan وKotlin بدون Unity أو Unreal أو Godot أو WebView.",
};

const SUBSYSTEMS = [
  { id: "core", name: "Engine Core", desc: "نواة التشغيل والوقت والذاكرة", file: "engine/core/Engine.cpp" },
  { id: "math", name: "Math Library", desc: "Vec/Mat4 (Vulkan) وQuat SLERP", file: "engine/math/Matrix.cpp" },
  { id: "scene", name: "Scene Graph", desc: "كيانات بمعرّفات جيلية وتحويلات", file: "engine/scene/SceneGraph.cpp" },
  { id: "renderer", name: "Vulkan Renderer", desc: "مسار Vulkan 1.1+ خلف RenderBackend", file: "engine/renderer/vulkan/VulkanRenderer.cpp" },
  { id: "materials", name: "Material System", desc: "المواد والخامات PBR", file: "engine/materials/MaterialSystem.cpp" },
  { id: "assets", name: "Asset Manager", desc: "سجل محايد + فاحص GLB 2.0", file: "engine/assets/AssetManager.cpp" },
  { id: "animation", name: "Animation Runtime", desc: "Skeleton + FSM + Keyframes + Skinning", file: "engine/animation/AnimationRuntime.cpp" },
  { id: "characters", name: "Character System", desc: "ربط الشخصية بالهيكل والـ Sockets", file: "engine/characters/CharacterSystem.cpp" },
  { id: "environments", name: "Environment System", desc: "إدارة الأماكن من البيانات", file: "engine/environments/EnvironmentSystem.hpp" },
  { id: "physics", name: "Physics Integration", desc: "جسر Jolt Physics + Raycast", file: "engine/physics/PhysicsIntegration.cpp" },
  { id: "audio", name: "Audio Runtime", desc: "جسر Oboe + الصوت المكاني", file: "engine/audio/AudioRuntime.cpp" },
  { id: "camera", name: "Camera System", desc: "لمس الهاتف (إصبع/إصبعان) وأوضاع", file: "engine/camera/CameraSystem.cpp" },
  { id: "timeline", name: "Timeline", desc: "شريط زمني حتمي متعدد المسارات", file: "engine/timeline/Timeline.cpp" },
  { id: "simulation", name: "Simulation System", desc: "تسلسل الأوامر (after) بلا تداخل", file: "engine/simulation/SimulationSystem.cpp" },
  { id: "project", name: "Project System", desc: "مشاريع rws.project.v1 بصيغة JSON", file: "engine/project/ProjectSystem.cpp" },
  { id: "export", name: "Export System", desc: "التقديم الإطاري 1/fps + MediaCodec", file: "engine/export/ExportSystem.cpp" },
];

const PIPELINE_STEPS = [
  "GLB Character",
  "Asset Loader",
  "Mesh + Skeleton + Materials",
  "Animation Controller",
  "Animation State Machine",
  "Keyframe Interpolation",
  "Bone Transform Calc",
  "GPU Skinning (SSBO)",
  "Vulkan Renderer",
  "Android Screen",
];

const TECH_STACK = [
  ["Kotlin + Compose", "تطبيق Android وواجهة الهاتف (لوحات كاملة وأدراج سفلية)"],
  ["C++20", "نواة المحرك والأنظمة الـ16 عالية الأداء"],
  ["Vulkan 1.1+ & GLSL", "الرسم ثلاثي الأبعاد عبر GPU وشيدرات SPIR-V"],
  ["Android NDK + JNI + CMake", "ربط Kotlin بـ C++ وبناء librws_engine.so (arm64-v8a)"],
  ["Jolt Physics", "مكتبة فيزياء وتصادم ثلاثية الأبعاد (عبر واجهة معزولة)"],
  ["Google Oboe", "إخراج صوت منخفض التأخير تحت AudioRuntime"],
  ["glTF / GLB + JSON", "الأصول والمشاريع والسيناريوهات (نحن نمتلك الـ Runtime)"],
  ["GitHub Actions + Gradle", "البناء والتوقيع السحابي لإخراج APK بدون كمبيوتر"],
];

export default async function RwsCommandCenter() {
  const data = await getRwsOverview();
  const stage1 = data.milestones.find((m) => m.stageNo === 1);

  return (
    <RwsShell>
      <div className="space-y-8">
        {/* Hero */}
        <section className="rws-card p-6 md:p-9">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rws-pill rws-pill-accent rws-mono">ADR-0001 · FINAL DECISION</span>
            <span className="rws-pill rws-pill-mint rws-mono">C++20 · VULKAN 1.1 · KOTLIN · ARM64</span>
            <span className="rws-pill">0% Unity / Unreal / Godot / WebView</span>
          </div>

          <h1 className="mt-4 text-3xl font-bold leading-tight md:text-5xl">
            RWS Engine — محرك ثلاثي الأبعاد مخصص لنظام Android
          </h1>
          <p className="mt-3 max-w-3xl text-[15px] leading-8 text-[#c7c3bc]">
            تم اعتماد قرارك المعماري النهائي وتنفيذ أول نواة فعلية في مستودع <span className="rws-mono text-[#ffb47c]">RWS-ENGINE/</span>:
            16 نظاماً مملوكاً بلغة <strong>C++20</strong>، ومُصيّر <strong>Vulkan</strong> مترجم ضد الترويسات الرسمية، وشيدرات{" "}
            <strong>SPIR-V</strong> مُدقّقة، وواجهة هاتف <strong>Kotlin + Jetpack Compose</strong> بدون نوافذ عائمة، مع خط{" "}
            <strong>GitHub Actions</strong> لبناء الـ APK من هاتفك دون كمبيوتر.
          </p>

          <div className="mt-5 rounded-xl border border-[#f28b44]/30 bg-[#f28b44]/[0.07] p-4 text-[13px] leading-7 text-[#f2d7c2]">
            <strong className="text-white">التزام بالصدق الهندسي:</strong> هذا الموقع هو{" "}
            <strong>غرفة قيادة وبناء وفحص أصول ونموذج واجهة هاتف</strong> (وليس المحرك نفسه). تمت ترجمة نواة C++20
            و<span className="rws-mono">VulkanRenderer</span> والشيدرات و10 اختبارات وحدة هنا على Linux بنجاح، أما ملف{" "}
            <span className="rws-mono">.apk</span> النهائي فيُبنى سحابياً عبر GitHub Actions لأن هذه الحاوية لا تحتوي على
            Android NDK/Gradle أو شريحة GPU هاتفية.
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <a href="/releases/RWS-ENGINE.zip" download="RWS-ENGINE.zip" className="rws-btn-primary">
              <Download size={16} />
              <span>تحميل مستودع RWS-ENGINE.zip (جاهز لـ GitHub)</span>
            </a>
            <Link href="/rws/studio-ui" className="rws-btn-ghost">
              <Smartphone size={16} />
              <span>تجربة واجهة الهاتف (9 شاشات + أدراج سفلية)</span>
            </Link>
            <Link href="/rws/repo" className="rws-btn-ghost">
              <FolderGit2 size={16} />
              <span>تصفح كود C++ / Vulkan / Kotlin</span>
            </Link>
          </div>
        </section>

        {/* Honest Live Progress & Verification Strip */}
        <section className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
          <div className="rws-card p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="rws-mono text-[11px] text-[#a6a49f]">EXECUTION PROGRESS (LIVE DB)</div>
                <h2 className="mt-1 text-lg font-bold">التقدم الفعلي وفق المراحل الثمانية</h2>
              </div>
              <div className="text-left">
                <span className="rws-mono text-3xl font-bold text-[#f28b44]">{data.counts.overallPct}%</span>
                <span className="block text-[11px] text-[#a6a49f]">
                  {data.counts.doneTasks} / {data.counts.totalTasks} مهمة منجزة
                </span>
              </div>
            </div>
            <div className="rws-progress-track mt-4">
              <div className="rws-progress-fill" style={{ width: `${data.counts.overallPct}%` }} />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rws-card-soft p-3 text-center">
                <div className="rws-mono text-xl font-bold text-white">{stage1?.progressPct ?? 0}%</div>
                <div className="text-[11px] text-[#a6a49f]">المرحلة 1 (النواة)</div>
              </div>
              <div className="rws-card-soft p-3 text-center">
                <div className="rws-mono text-xl font-bold text-[#6ec9b8]">42</div>
                <div className="text-[11px] text-[#a6a49f]">ملف C++20 مترجم</div>
              </div>
              <div className="rws-card-soft p-3 text-center">
                <div className="rws-mono text-xl font-bold text-[#6ec9b8]">{data.counts.assets}</div>
                <div className="text-[11px] text-[#a6a49f]">أصل في الكتالوج</div>
              </div>
              <div className="rws-card-soft p-3 text-center">
                <div className="rws-mono text-xl font-bold text-white">{data.counts.projects}</div>
                <div className="text-[11px] text-[#a6a49f]">مشروع محفوظ</div>
              </div>
            </div>
            <Link href="/rws/roadmap" className="mt-4 inline-flex items-center gap-1.5 text-[13px] text-[#f28b44] hover:underline">
              <span>إدارة المهام الثمانية وبوابات القبول</span>
              <ArrowLeft size={14} />
            </Link>
          </div>

          <div className="rws-card p-5">
            <div className="rws-mono text-[11px] text-[#a6a49f]">REAL VERIFICATION LOGS</div>
            <h2 className="mt-1 text-lg font-bold">ما تم التحقق منه فعلياً الآن</h2>
            <ul className="mt-3 space-y-2.5 text-[13px]">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[#6ec9b8]" />
                <span>
                  <strong>C++20 Core (`librws_core.a`):</strong> ترجمة بـ <span className="rws-mono">g++ 12.2</span> مع{" "}
                  <span className="rws-mono">-Wall -Wextra -Wpedantic</span> — <strong>0 أخطاء، 0 تحذيرات</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[#6ec9b8]" />
                <span>
                  <strong>Vulkan Backend (`librws_vulkan.a`):</strong> مترجم ضد ترويسات Khronos Vulkan{" "}
                  <span className="rws-mono">1.3.239</span> الرسمية.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[#6ec9b8]" />
                <span>
                  <strong>GLSL → SPIR-V Shaders:</strong> 4 شيدرات مُجمّعة ومُدقّقة بـ <span className="rws-mono">spirv-val</span>{" "}
                  (منها <span className="rws-mono">skinned_pbr.vert</span> لـ 128 عظمة).
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[#6ec9b8]" />
                <span>
                  <strong>Unit Tests (`ctest`):</strong> <strong>10 / 10 PASS</strong> (الرياضيات، المشهد، FSM الحركة، GLB، التسلسل، الكاميرا، الفيزياء، الصوت، التصدير).
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[#6ec9b8]" />
                <span>
                  <strong>قانون الحياد عن المحتوى:</strong> فحص آلي لـ 42 ملف C++ — <strong>0 مخالفات</strong> (لا أسماء شخصيات أو بيئات).
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock size={17} className="mt-0.5 shrink-0 text-[#f28b44]" />
                <span>
                  <strong>تجميع APK (`arm64-v8a`):</strong> بانتظار تشغيل{" "}
                  <span className="rws-mono">build-rws-android.yml</span> على GitHub Actions واختباره على هاتف حقيقي.
                </span>
              </li>
            </ul>
          </div>
        </section>

        {/* Character Pipeline */}
        <section className="rws-card p-5 md:p-6">
          <div className="rws-mono text-[11px] text-[#a6a49f]">CHARACTER EXECUTION PIPELINE</div>
          <h2 className="mt-1 text-lg font-bold">سلسلة تشغيل الشخصيات (من GLB إلى الشاشة)</h2>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {PIPELINE_STEPS.map((step, i) => (
              <div key={step} className="flex items-center gap-2">
                <span className="rws-card-soft rws-mono px-3 py-2 text-[11.5px] text-[#f3efe8]">
                  <span className="text-[#f28b44]">{String(i + 1).padStart(2, "0")} </span>
                  {step}
                </span>
                {i < PIPELINE_STEPS.length - 1 ? <span className="text-[#73767e]">←</span> : null}
              </div>
            ))}
          </div>
        </section>

        {/* 16 Owned Subsystems */}
        <section>
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="rws-mono text-[11px] text-[#a6a49f]">OWNED ARCHITECTURE</div>
              <h2 className="text-xl font-bold">الأنظمة الـ16 المملوكة داخل <span className="rws-mono">engine/</span></h2>
            </div>
            <span className="rws-pill rws-pill-mint">محرك مستقل عن المحتوى</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {SUBSYSTEMS.map((sub, i) => (
              <Link
                key={sub.id}
                href={`/rws/repo?file=${encodeURIComponent(sub.file)}`}
                className="rws-card group p-4 transition hover:border-[#f28b44]/60"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rws-mono text-[11px] text-[#f28b44]">{String(i + 1).padStart(2, "0")}</span>
                  <span className="rws-mono text-[10px] text-[#6ec9b8]">C++20</span>
                </div>
                <div className="rws-latin mt-1.5 text-[14.5px] font-semibold text-white group-hover:text-[#ffb47c]">
                  {sub.name}
                </div>
                <p className="mt-1 text-[12.5px] leading-6 text-[#a6a49f]">{sub.desc}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* Stack Table + Strategic Lock */}
        <section className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
          <div className="rws-card p-5">
            <h2 className="mb-3 text-lg font-bold">المكدس التقني المعتمد</h2>
            <div className="rws-table-wrap">
              <table className="rws-table">
                <thead>
                  <tr>
                    <th>التقنية</th>
                    <th>الدور المحدد في RWS Engine</th>
                  </tr>
                </thead>
                <tbody>
                  {TECH_STACK.map(([tech, role]) => (
                    <tr key={tech}>
                      <td className="rws-mono font-semibold text-[#ffb47c]">{tech}</td>
                      <td className="text-[#d4d0c8]">{role}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-4">
            <div className="rws-card border-[#e26d5a]/35 bg-[#e26d5a]/[0.05] p-5">
              <div className="flex items-center gap-2 text-[#f4a89a]">
                <ShieldBan size={18} />
                <h2 className="text-[16px] font-bold">قائمة المنع المطلقة</h2>
              </div>
              <ul className="mt-3 space-y-1.5 text-[13px] text-[#e7d3cf]">
                <li>• لا Unity ولا Unreal ولا Godot.</li>
                <li>• لا اعتماد على WebView كمحرك رسوميات.</li>
                <li>• لا محررات سطح مكتب ولا نوافذ عائمة منبثقة.</li>
                <li>• لا أسماء شخصيات أو بيئات مضمّنة داخل كود المحرك.</li>
              </ul>
            </div>

            <div className="rws-card p-5">
              <div className="flex items-center gap-2 text-[#6ec9b8]">
                <CloudCog size={18} />
                <h2 className="text-[16px] font-bold">التطوير من الهاتف بدون كمبيوتر</h2>
              </div>
              <ol className="mt-3 space-y-2 text-[13px] leading-6 text-[#c7c3bc]">
                <li>1. نزّل <span className="rws-mono">RWS-ENGINE.zip</span> وارفعه إلى مستودع GitHub.</li>
                <li>2. من تبويب <strong>Actions</strong> شغّل <span className="rws-mono">Build RWS Engine Android APK</span>.</li>
                <li>3. يُترجم المحرك وتُفحص الشيدرات وتُبنى حزمة <span className="rws-mono">arm64-v8a</span> تلقائياً.</li>
                <li>4. نزّل الـ APK من <strong>Artifacts</strong> وثبّته على هاتفك مباشرة.</li>
              </ol>
            </div>
          </div>
        </section>

        {/* Quick Navigation & Legacy Links */}
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { href: "/rws/studio-ui", icon: Smartphone, title: "واجهة الهاتف (9 شاشات)", desc: "نموذج تفاعلي للأدراج السفلية وإيماءات اللمس وتصدير rws.project.v1" },
            { href: "/rws/repo", icon: FolderGit2, title: "مستعرض RWS-ENGINE", desc: "تصفح وانسخ ملفات C++20 وVulkan وKotlin وGLSL وCI" },
            { href: "/rws/roadmap", icon: ListChecks, title: "المراحل الثمانية", desc: "متابعة حية محفوظة في PostgreSQL لكل مرحلة وبوابة قبول" },
            { href: "/rws/inspector", icon: ScanSearch, title: "فاحص أصول GLB", desc: "فحص العظام والمثلثات والحركات وتوليد manifest.rws.json" },
          ].map((c) => (
            <Link key={c.href} href={c.href} className="rws-card p-4 transition hover:border-[#f28b44]/60">
              <c.icon size={20} className="text-[#f28b44]" />
              <div className="mt-2.5 text-[14.5px] font-bold">{c.title}</div>
              <p className="mt-1 text-[12.5px] leading-6 text-[#a6a49f]">{c.desc}</p>
            </Link>
          ))}
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5 text-[12.5px] text-[#8d9098]">
          <div className="flex flex-wrap items-center gap-2">
            <Layers size={14} className="text-[#f28b44]" />
            <span>روابط مرجعية وسابقة:</span>
            <Link href="/read" className="underline hover:text-white">غرفة الدستور</Link>
            <span>·</span>
            <Link href="/ledger" className="underline hover:text-white">السجل المقدس (ADR-0001)</Link>
            <span>·</span>
            <Link href="/studios" className="underline hover:text-white">أرشيف استوديوهات الويب (11%)</Link>
            <span>·</span>
            <Link href="/studio/classic" className="underline hover:text-white">المسرح الأول</Link>
          </div>
          <span className="rws-mono text-[11px]">RWS ENGINE v0.1.0-stage1</span>
        </footer>
      </div>
    </RwsShell>
  );
}
