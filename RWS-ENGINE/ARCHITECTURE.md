# ARCHITECTURE — معمارية RWS Engine

## 1. الطبقات المعمارية

```text
┌─────────────────────────────────────────────────────────────┐
│  RWS Studio UI (Kotlin + Jetpack Compose — Phone-First)     │
│  9 شاشات كاملة + أدراج سفلية (بلا نوافذ عائمة وبلا WebView) │
└───────────────────────────┬─────────────────────────────────┘
                            │ JNI (rws_jni.cpp + SurfaceView)
┌───────────────────────────▼─────────────────────────────────┐
│  RWS Engine Core (C++20 — 100% Content-Agnostic)            │
│  core · math · scene · renderer/vulkan · materials · assets │
│  animation · characters · environments · physics · audio    │
│  camera · timeline · simulation · project · export          │
└───────────────────────────┬─────────────────────────────────┘
                            │
┌───────────────────────────▼─────────────────────────────────┐
│  Bounded Low-Level Libraries                                │
│  Vulkan 1.1+ · Jolt Physics · Google Oboe · glTF Parser     │
└───────────────────────────┬─────────────────────────────────┘
                            │
┌───────────────────────────▼─────────────────────────────────┐
│  Android NDK (arm64-v8a) + GPU + CPU                        │
└─────────────────────────────────────────────────────────────┘
```

## 2. الأنظمة الـ16 المملوكة للمشروع

| # | المسار | المسؤولية |
|---|---|---|
| 1 | `engine/core/` | نواة التشغيل (`Engine`, `Application`), الساعة الحتمية (`Clock`), مدير الذاكرة (`MemoryManager`) |
| 2 | `engine/math/` | `Vec2/3/4`, `Mat4` (عمودي لـ Vulkan `[0,1]`), `Quat` (SLERP/NLERP), `Transform` |
| 3 | `engine/scene/` | الرسم البياني للمشهد (`SceneGraph`), معرّفات جيلية (`EntityId`), نشر التحويلات الأبوية |
| 4 | `engine/renderer/` | واجهة `RenderBackend` المجردة + منفّذ `vulkan/VulkanRenderer` (Vulkan 1.1+) |
| 5 | `engine/materials/` | نظام المواد والخامات (PBR Metallic-Roughness) |
| 6 | `engine/assets/` | اكتشاف الأصول، التحقق من حاوية GLB الثنائية (glTF 2.0)، وفهرستها بالنوع فقط |
| 7 | `engine/animation/` | `Skeleton`, `AnimationClip`, `KeyframeInterpolation`, `AnimationStateMachine`, `BoneTransformCalculation` |
| 8 | `engine/characters/` | ربط الكيان بهيكل وحالة حركة ونقاط ربط (`Sockets`) |
| 9 | `engine/environments/` | بناء الأماكن من أوصاف البيانات (إضاءة، ضباب، عناصر) |
| 10 | `engine/physics/` | ربط Jolt Physics (خلف `RWS_WITH_JOLT`) + Raycast للتحديد باللمس |
| 11 | `engine/audio/` | ربط Google Oboe (خلف `RWS_WITH_OBOE`) + القنوات والصوت المكاني |
| 12 | `engine/camera/` | كاميرا اللمس (إصبعان تكبير، سحب بإصبعين دوران) + أوضاع سينمائية |
| 13 | `engine/timeline/` | خط زمني حتمي متعدد المسارات قابل للبحث للخلف |
| 14 | `engine/simulation/` | تنفيذ السيناريوهات بأزمنة صريحة واعتماديات تسلسلية (`after`) |
| 15 | `engine/project/` | إنشاء وحفظ وقراءة مشاريع `rws.project.v1` بصيغة JSON |
| 16 | `engine/export/` | التقديم الإطاري الحتمي `1/fps` + ربط `MediaCodec` |

## 3. سلسلة تشغيل الشخصيات

```text
GLB Character
  → Asset Loader (engine/assets/)
  → Mesh + Skeleton + Materials
  → Animation Controller (engine/animation/)
  → Animation State Machine (Idle / Walk / Run / Crossfade)
  → Keyframe Interpolation (STEP / LINEAR / SLERP)
  → Bone Transform Calculation (world[i] * inverseBind[i])
  → GPU Skinning (shaders/source/skinned_pbr.vert — SSBO 128 bones)
  → Vulkan Renderer (engine/renderer/vulkan/)
  → Screen (Android SurfaceView / ANativeWindow)
```
