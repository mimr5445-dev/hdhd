import fs from "node:fs";
import path from "node:path";
import { asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  constitutionLedger,
  rwsAssets,
  rwsMilestones,
  rwsProjects,
  rwsTasks,
} from "@/db/schema";
import { ensureConstitution } from "@/lib/ensure";
import { inspectGlbBuffer } from "@/lib/glb-inspect";

let pending: Promise<void> | null = null;

const MILESTONE_SEED = [
  {
    stageNo: 1,
    code: "STAGE-01",
    title: "بناء النواة",
    summary: "تطبيق Android يحتوي محرك C++20 مستقل، يتصل بـ Vulkan ويعرض أول إطار ثلاثي الأبعاد → APK يعمل على هاتف حقيقي.",
    gateCriteria: "ترجمة C++20 وVulkan وSPIR-V + خروج APK من GitHub Actions + ظهور أول هرم ثلاثي الأبعاد دوّار على هاتف arm64-v8a حقيقي.",
  },
  {
    stageNo: 2,
    code: "STAGE-02",
    title: "بناء نظام المجسمات",
    summary: "تحميل GLB عبر محلل عازل، وإظهار مجسم حقيقي بخاماته ومواده PBR، وتحريك الكاميرا حوله باللمس.",
    gateCriteria: "ربط cgltf/tinygltf + رفع Vertex/Index Buffers وTextures إلى Vulkan + تحريك الكاميرا بإصبعين.",
  },
  {
    stageNo: 3,
    code: "STAGE-03",
    title: "بناء نظام الحركة",
    summary: "Skeleton، GPU Skinning (SSBO 128 عظمة)، Keyframes، Animation Controller، والانتقال السلس بين Idle وWalk وRun.",
    gateCriteria: "تحديث مصفوفات العظام من AnimationRuntime على GPU ومشاهدة الانتقال السلس في الزمن الحقيقي على الهاتف.",
  },
  {
    stageNo: 4,
    code: "STAGE-04",
    title: "بناء البيئة والفيزياء",
    summary: "أرض حقيقية، مبانٍ، إضاءة وظلال، كاميرا، تصادمات Jolt Physics وحركة الشخصية داخل المكان.",
    gateCriteria: "تفعيل RWS_WITH_JOLT على arm64-v8a + منع اختراق الجدران والأرض + تحديد الكائنات بلمسة Raycast.",
  },
  {
    stageNo: 5,
    code: "STAGE-05",
    title: "بناء نظام الصوت",
    summary: "Google Oboe منخفض التأخير، تسجيلات صوتية حقيقية، صوت مكاني ثلاثي الأبعاد، ومؤثرات مرتبطة بالأحداث.",
    gateCriteria: "تفعيل RWS_WITH_OBOE + فك ترميز مسبق للمؤثرات + فرق تزامن صوت/صورة أقل من إطار واحد (~16.6ms).",
  },
  {
    stageNo: 6,
    code: "STAGE-06",
    title: "بناء إدارة الأصول",
    summary: "إضافة شخصية أو بيئة أو صوت من الهاتف مباشرة، فحص الملفات، إنشاء بطاقة الأصل وإتاحته للمشاريع.",
    gateCriteria: "استيراد ملف GLB من منتقي ملفات أندرويد + فحص الميزانية + توليد manifest.rws.json دون لمس كود المحرك.",
  },
  {
    stageNo: 7,
    code: "STAGE-07",
    title: "بناء واجهة الاستوديو",
    summary: "المشاريع، المشاهد، الخط الزمني السفلي، الكاميرا، التحرير اليدوي، والتصدير الحتمي للفيديو (MediaCodec).",
    gateCriteria: "الشاشات التسع كاملة في Jetpack Compose (بلا نوافذ عائمة) + تصدير MP4 (H.264/AAC) متزامن.",
  },
  {
    stageNo: 8,
    code: "STAGE-08",
    title: "تحسين المحرك",
    summary: "LOD، ضغط الخامات (ASTC/ETC2)، التحميل التدريجي، إدارة الذاكرة، واختبارات الحرارة والأداء على هواتف حقيقية.",
    gateCriteria: "ثبات 60 FPS على هاتف متوسط لمدة 15 دقيقة دون انخفاض حراري حاد أو تسرب ذاكرة.",
  },
];

const TASK_SEED = [
  // Stage 1 (4/6 honestly done on Linux host; 2 require GitHub Actions + real Android phone)
  { stageNo: 1, code: "S1-01", subsystem: "core", title: "تأسيس الدستور والهيكل الكامل RWS-ENGINE/ (16 نظاماً)", done: true, note: "مكتمل ومفهرس في RWS-ENGINE/" },
  { stageNo: 1, code: "S1-02", subsystem: "math", title: "ترجمة نواة C++20 (math/core/scene) + 10 اختبارات ctest", done: true, note: "g++ 12.2.0 -std=c++20: 0 تحذيرات، 10/10 PASS" },
  { stageNo: 1, code: "S1-03", subsystem: "shaders", title: "تجميع شيدرات GLSL 450 إلى SPIR-V وفحصها بـ spirv-val", done: true, note: "4/4 شيدرات SPIR-V صالحة (vulkan1.1)" },
  { stageNo: 1, code: "S1-04", subsystem: "renderer", title: "ترجمة VulkanRenderer.cpp ضد ترويسات Vulkan الرسمية", done: true, note: "librws_vulkan.a مترجم ضد libvulkan-dev 1.3.239" },
  { stageNo: 1, code: "S1-05", subsystem: "android", title: "تشغيل GitHub Actions لإخراج أول APK (arm64-v8a)", done: false, note: "ملف build-rws-android.yml جاهز — يحتاج دفعه لـ GitHub" },
  { stageNo: 1, code: "S1-06", subsystem: "android", title: "تثبيت APK على هاتف Android حقيقي وتأكيد أول إطار Vulkan", done: false, note: "بانتظار اختبار هاتف مادي" },

  // Stage 2
  { stageNo: 2, code: "S2-01", subsystem: "assets", title: "محقق حاوية GLB 2.0 الثنائية + سجل الأصول المحايد", done: true, note: "مُختبر في C++ (AssetManager::probeGlbContainer)" },
  { stageNo: 2, code: "S2-02", subsystem: "assets", title: "ربط cgltf/tinygltf في third_party/gltf-parser لفك المثلثات", done: false, note: "" },
  { stageNo: 2, code: "S2-03", subsystem: "renderer", title: "رفع Vertex/Index Buffers وStaging Buffers إلى ذاكرة GPU", done: false, note: "" },
  { stageNo: 2, code: "S2-04", subsystem: "materials", title: "تفعيل Depth Buffer وتحميل خامات PBR (Albedo/Normal)", done: false, note: "" },

  // Stage 3
  { stageNo: 3, code: "S3-01", subsystem: "animation", title: "AnimationRuntime: Skeleton + SLERP + FSM + Skin Palette", done: true, note: "مُختبر في C++ ctest (#4)" },
  { stageNo: 3, code: "S3-02", subsystem: "shaders", title: "شيدر skinned_pbr.vert (SSBO لـ 128 عظمة) صالح SPIR-V", done: true, note: "تم فحصه بـ spirv-val (4288 بايت)" },
  { stageNo: 3, code: "S3-03", subsystem: "renderer", title: "تحديث Bone Palette SSBO كل إطار وربطه بـ DescriptorSet", done: false, note: "" },
  { stageNo: 3, code: "S3-04", subsystem: "characters", title: "استخراج قنوات الحركة من GLB حقيقي (Idle/Walk/Run)", done: false, note: "" },

  // Stage 4
  { stageNo: 4, code: "S4-01", subsystem: "physics", title: "واجهة PhysicsIntegration + Raycast تحديد الكائنات", done: true, note: "واجهة معزولة ومُختبرة بمحلل احتياطي" },
  { stageNo: 4, code: "S4-02", subsystem: "physics", title: "تضمين Jolt Physics (arm64-v8a) وتفعيل RWS_WITH_JOLT", done: false, note: "" },
  { stageNo: 4, code: "S4-03", subsystem: "renderer", title: "Shadow Mapping (ظلال ديناميكية للشمس)", done: false, note: "" },
  { stageNo: 4, code: "S4-04", subsystem: "environments", title: "تحميل بيئات متعددة القطع وتصادمات الأرضية", done: false, note: "" },

  // Stage 5
  { stageNo: 5, code: "S5-01", subsystem: "audio", title: "AudioRuntime: قنوات، جدولة زمنية، وتوهين مكاني 3D", done: true, note: "مُختبر في C++ ctest (#7)" },
  { stageNo: 5, code: "S5-02", subsystem: "audio", title: "ربط Google Oboe (AAudio) وإخراج PCM منخفض التأخير", done: false, note: "" },
  { stageNo: 5, code: "S5-03", subsystem: "audio", title: "فك ترميز WAV/OGG مسبقاً + Ducking تلقائي", done: false, note: "" },
  { stageNo: 5, code: "S5-04", subsystem: "audio", title: "قياس فرق التزامن الصوتي/البصري على هاتف حقيقي (<16.6ms)", done: false, note: "" },

  // Stage 6
  { stageNo: 6, code: "S6-01", subsystem: "tools", title: "أدوات validate_asset.py وinspect_glb.py وcheck_content_agnostic.py", done: true, note: "مُختبرة على النماذج الحقيقية (0 مخالفات)" },
  { stageNo: 6, code: "S6-02", subsystem: "android", title: "منتقي ملفات أندرويد (SAF) لاستيراد GLB/WAV من الهاتف", done: false, note: "" },
  { stageNo: 6, code: "S6-03", subsystem: "assets", title: "توليد مصغّرة تلقائية (Thumbnail) وحفظ بطاقة الأصل", done: false, note: "" },
  { stageNo: 6, code: "S6-04", subsystem: "assets", title: "تزامن تلقائي لفهرس المخرج عند إضافة أي أصل جديد", done: false, note: "" },

  // Stage 7
  { stageNo: 7, code: "S7-01", subsystem: "android", title: "هيكل Jetpack Compose للشاشات التسع + الأدراج السفلية", done: true, note: "مكتوب في RwsStudioApp.kt (بلا WebView)" },
  { stageNo: 7, code: "S7-02", subsystem: "timeline", title: "ربط الخط الزمني السفلي بتحريك الكاميرا والشخصيات والقص", done: false, note: "" },
  { stageNo: 7, code: "S7-03", subsystem: "project", title: "حفظ واستيراد مشاريع rws.project.v1 كاملة من الهاتف", done: false, note: "" },
  { stageNo: 7, code: "S7-04", subsystem: "export", title: "التصدير العتادي إلى MP4 (H.264/AAC) عبر MediaCodec", done: false, note: "" },

  // Stage 8
  { stageNo: 8, code: "S8-01", subsystem: "renderer", title: "نظام LOD متعدد المستويات + Frustum Culling", done: false, note: "" },
  { stageNo: 8, code: "S8-02", subsystem: "materials", title: "ضغط الخامات إلى ASTC/ETC2 (KTX2/BasisU)", done: false, note: "" },
  { stageNo: 8, code: "S8-03", subsystem: "assets", title: "التحميل التدريجي (Async Streaming) وحدود ذاكرة RAM", done: false, note: "" },
  { stageNo: 8, code: "S8-04", subsystem: "core", title: "اختبار حرارة وأداء 60 FPS لمدة 15 دقيقة على هاتفين", done: false, note: "" },
];

async function initTablesAndSeed() {
  await ensureConstitution();

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS rws_milestones (
      id serial PRIMARY KEY,
      stage_no integer NOT NULL UNIQUE,
      code text NOT NULL UNIQUE,
      title text NOT NULL,
      summary text NOT NULL,
      gate_criteria text NOT NULL,
      status text NOT NULL DEFAULT 'pending',
      progress_pct integer NOT NULL DEFAULT 0,
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS rws_tasks (
      id serial PRIMARY KEY,
      stage_no integer NOT NULL,
      code text NOT NULL UNIQUE,
      subsystem text NOT NULL,
      title text NOT NULL,
      done boolean NOT NULL DEFAULT false,
      verified_note text NOT NULL DEFAULT '',
      sort_order integer NOT NULL DEFAULT 0
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS rws_assets (
      id serial PRIMARY KEY,
      asset_id text NOT NULL UNIQUE,
      type text NOT NULL,
      display_name text NOT NULL,
      source_path text NOT NULL,
      file_bytes integer NOT NULL DEFAULT 0,
      bones integer NOT NULL DEFAULT 0,
      triangles integer NOT NULL DEFAULT 0,
      clips_json text NOT NULL DEFAULT '[]',
      manifest_json text NOT NULL,
      license_note text NOT NULL DEFAULT 'غير محدد',
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS rws_projects (
      id serial PRIMARY KEY,
      code text NOT NULL UNIQUE,
      title text NOT NULL,
      payload_json text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `);

  const existing = await db.select({ id: rwsMilestones.id }).from(rwsMilestones).limit(1);
  if (existing.length === 0) {
    for (const m of MILESTONE_SEED) {
      await db.insert(rwsMilestones).values(m).onConflictDoNothing();
    }
    for (let i = 0; i < TASK_SEED.length; i++) {
      const t = TASK_SEED[i];
      await db
        .insert(rwsTasks)
        .values({
          stageNo: t.stageNo,
          code: t.code,
          subsystem: t.subsystem,
          title: t.title,
          done: t.done,
          verifiedNote: t.note,
          sortOrder: i + 1,
        })
        .onConflictDoNothing();
    }
    await recomputeMilestoneProgress();
  }

  // Record ADR-0001 into the Sacred Ledger once
  await db
    .insert(constitutionLedger)
    .values({
      kind: "fingerprint",
      title: "ADR-0001 — القرار المعماري النهائي: RWS Engine (C++20 + Vulkan + Kotlin)",
      body: "اعتماد محرك ثلاثي الأبعاد مخصص لأندرويد بدون Unity أو Unreal أو Godot أو WebView. 16 نظاماً مملوكاً في C++20 مع Jolt Physics وOboe ومحلل glTF، وواجهة هاتف Kotlin/Compose بلا نوافذ عائمة، ومبدأ الحياد الكامل عن المحتوى (لا أسماء شخصيات أو بيئات داخل المحرك). البناء السحابي عبر GitHub Actions لمعمارية arm64-v8a.",
      sortOrder: 900,
      seedKey: "adr-0001-rws-engine",
      source: "human",
    })
    .onConflictDoNothing();

  // Seed sample content-agnostic assets from bundled real GLB files (only if empty)
  const assetCheck = await db.select({ id: rwsAssets.id }).from(rwsAssets).limit(1);
  if (assetCheck.length === 0) {
    const models: { file: string; id: string; label: string; license: string }[] = [
      { file: "robot.glb", id: "asset.character.rig_cc0_01", label: "هيكل اختبار آلي (86 عظمة)", license: "CC0-1.0 / MIT" },
      { file: "soldier.glb", id: "asset.character.rig_tactical_01", label: "هيكل اختبار بشري 01 (51 عظمة)", license: "Adobe Mixamo terms (not CC0)" },
      { file: "xbot.glb", id: "asset.character.rig_neutral_01", label: "هيكل اختبار بشري محايد (67 عظمة)", license: "Adobe Mixamo terms (not CC0)" },
    ];
    for (const m of models) {
      const full = path.join(process.cwd(), "public", "models", m.file);
      if (!fs.existsSync(full)) continue;
      const bytes = fs.readFileSync(full);
      const rep = inspectGlbBuffer(bytes, m.file);
      if (!rep.valid) continue;
      const manifest = {
        ...rep.suggestedManifest,
        id: m.id,
        displayName: m.label,
        source: `/models/${m.file}`,
        license: m.license,
      };
      await db
        .insert(rwsAssets)
        .values({
          assetId: m.id,
          type: "character",
          displayName: m.label,
          sourcePath: `/models/${m.file}`,
          fileBytes: rep.bytes,
          bones: rep.joints,
          triangles: rep.triangles,
          clipsJson: JSON.stringify(rep.animations),
          manifestJson: JSON.stringify(manifest, null, 2),
          licenseNote: m.license,
        })
        .onConflictDoNothing();
    }

    const extraAssets = [
      {
        assetId: "asset.environment.default_stage",
        type: "environment",
        displayName: "منصة اختبار قياسية (إضاءة ناعمة)",
        sourcePath: "environments/default_stage.rws.json",
        licenseNote: "أصل مملوك للمشروع",
      },
      {
        assetId: "asset.environment.dusk_courtyard",
        type: "environment",
        displayName: "ساحة غروب خارجية (مخطط بيانات)",
        sourcePath: "environments/dusk_courtyard.rws.json",
        licenseNote: "أصل مملوك للمشروع",
      },
      {
        assetId: "asset.audio.ambience_wind_01",
        type: "audio",
        displayName: "أجواء رياح خارجية (12ث WAV)",
        sourcePath: "/sound/wind.wav",
        licenseNote: "توليد إجرائي أصلي (MIT)",
      },
      {
        assetId: "asset.audio.score_pulse_01",
        type: "audio",
        displayName: "موسيقى إيقاعية منخفضة (12ث WAV)",
        sourcePath: "/sound/drums.wav",
        licenseNote: "توليد إجرائي أصلي (MIT)",
      },
    ];
    for (const a of extraAssets) {
      await db
        .insert(rwsAssets)
        .values({
          ...a,
          fileBytes: 0,
          bones: 0,
          triangles: 0,
          clipsJson: "[]",
          manifestJson: JSON.stringify(
            { schema: "rws.asset.v1", id: a.assetId, type: a.type, displayName: a.displayName, source: a.sourcePath, license: a.licenseNote },
            null,
            2,
          ),
        })
        .onConflictDoNothing();
    }
  }

  const projCheck = await db.select({ id: rwsProjects.id }).from(rwsProjects).limit(1);
  if (projCheck.length === 0) {
    const samplePath = path.join(process.cwd(), "RWS-ENGINE", "content", "projects", "sample_stage1.rws.json");
    const sample = fs.existsSync(samplePath)
      ? fs.readFileSync(samplePath, "utf8")
      : JSON.stringify({ schema: "rws.project.v1", code: "prj.stage1_demo", title: "مشروع المرحلة الأولى", fps: 60, duration: 15, entities: [], tracks: [] });
    await db
      .insert(rwsProjects)
      .values({
        code: "prj.stage1_demo",
        title: "مشروع المرحلة الأولى",
        payloadJson: sample,
      })
      .onConflictDoNothing();
  }
}

export function ensureRwsDb() {
  if (!pending) {
    pending = initTablesAndSeed().catch((err) => {
      pending = null;
      throw err;
    });
  }
  return pending;
}

export async function recomputeMilestoneProgress() {
  const allTasks = await db.select().from(rwsTasks);
  for (let stage = 1; stage <= 8; stage++) {
    const list = allTasks.filter((t) => t.stageNo === stage);
    const total = list.length || 1;
    const done = list.filter((t) => t.done).length;
    const pct = Math.round((done / total) * 100);
    const status = done === list.length && list.length > 0 ? "done" : done > 0 ? "in_progress" : "pending";
    await db
      .update(rwsMilestones)
      .set({ progressPct: pct, status, updatedAt: new Date() })
      .where(eq(rwsMilestones.stageNo, stage));
  }
}

export function readHostVerificationReport() {
  try {
    const p = path.join(process.cwd(), "RWS-ENGINE", "tests", "host_verification_report.json");
    if (!fs.existsSync(p)) return null;
    return JSON.parse(fs.readFileSync(p, "utf8")) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function getRwsOverview() {
  await ensureRwsDb();
  const [milestones, tasks, assets, projects] = await Promise.all([
    db.select().from(rwsMilestones).orderBy(asc(rwsMilestones.stageNo)),
    db.select().from(rwsTasks).orderBy(asc(rwsTasks.sortOrder)),
    db.select().from(rwsAssets).orderBy(asc(rwsAssets.type), desc(rwsAssets.id)),
    db.select().from(rwsProjects).orderBy(desc(rwsProjects.updatedAt)),
  ]);
  const doneTasks = tasks.filter((t) => t.done).length;
  const totalTasks = tasks.length || 1;
  // Stage-weighted progress: host tasks cannot push Stage 1 to 100% or the engine to 100% without Android device milestones.
  const overallPct = Math.round((doneTasks / totalTasks) * 100);
  return {
    milestones,
    tasks,
    assets,
    projects,
    counts: {
      doneTasks,
      totalTasks,
      overallPct,
      assets: assets.length,
      projects: projects.length,
      subsystems: 16,
    },
    verification: readHostVerificationReport(),
  };
}
