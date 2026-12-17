# RWS Engine — Custom Android 3D Engine

**القرار المعماري المعتمد (ADR-0001):** محرك ثلاثي الأبعاد مخصص لنظام Android بلغة **C++20 + Vulkan + Kotlin + JNI**، بدون Unity أو Unreal أو Godot أو WebView.

## ما الذي تم التحقق منه فعلياً في هذه النسخة (`0.1.0-stage1`)
- ✅ **42 ملف C++20** مترجمة بـ `g++ 12.2.0` (`-std=c++20 -Wall -Wextra -Wpedantic`) — **0 أخطاء و0 تحذيرات**.
- ✅ **`librws_vulkan.a`** مترجم ضد ترويسات Khronos Vulkan 1.3.239 الرسمية (`<vulkan/vulkan.h>`).
- ✅ **4 شيدرات GLSL 450** (`stage1_triangle` و`skinned_pbr` بـ 128 عظمة SSBO) مُجمّعة إلى SPIR-V ومُدقّقة بـ `spirv-val`.
- ✅ **فحص الحياد عن المحتوى (`check_content_agnostic.py`):** **0** مراجع لأسماء شخصيات أو بيئات داخل `engine/`.
- ✅ **10/10 اختبارات وحدة C++20** عبر `ctest`.
- ⏳ **بناء APK الفعلي (`arm64-v8a`):** لم يُجمَّع داخل هذه الحاوية لعدم توفر Android NDK/Gradle فيها؛ ملف `.github/workflows/build-rws-android.yml` جاهز للبناء السحابي من الهاتف مباشرة.

اقرأ `CONSTITUTION.md` ← `ARCHITECTURE.md` ← `BUILD.md` ← `LEDGER.md`.
