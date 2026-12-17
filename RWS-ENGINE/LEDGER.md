# LEDGER.md — سجل القرارات والأخطاء (RWS Engine)

> لا يُحذف أي قيد قديم. الإضافة فقط.

### [ADR-0001] — اعتماد RWS Engine: محرك ثلاثي الأبعاد مخصص لأندرويد (Kotlin + C++20 + Vulkan)
- **الحالة:** معتمد ونهائي (بقرار صاحب المشروع)
- **ماذا تغيّر:**
  - إلغاء أي اعتماد على Unity أو Unreal أو Godot أو WebView كمحرك رسوميات.
  - تأسيس مستودع `RWS-ENGINE/` المستقل تماماً بـ16 نظاماً مملوكاً في `engine/`، وواجهة هاتف Kotlin + Jetpack Compose في `android-app/` (بلا نوافذ عائمة)، وتجميع سحابي عبر GitHub Actions لمعمارية `arm64-v8a`.
  - اعتماد **قانون الحياد عن المحتوى**: المحرك لا يعرف أسماء شخصيات أو بيئات محددة.
- **لماذا:** نماذج الويب السابقة وصلت سقفاً تقييمياً ~11% رغم إضافة شخصيات GLB؛ المشروع يتطلب تحكماً كاملاً في الرسم (Vulkan)، الصوت (Oboe)، الفيزياء (Jolt)، وإدارة الذاكرة على عتاد الهاتف.
- **الأثر:** تبقى واجهة الويب (Next.js) مجرد **مركز قيادة وبناء وفحص أصول ونموذج واجهة هاتف** يصدّر ملفات `rws.project.v1` JSON، وليست المحرك النهائي.

### [RWS-0002] — تأسيس نواة المرحلة 1 (الهيكل المترجم على المضيف + SPIR-V + جسر JNI)
- **الحالة:** مُترجم على Linux — بانتظار أول بناء APK في GitHub Actions
- **ماذا تغيّر:**
  - كتابة الأنظمة الـ16 في `engine/` بلغة C++20.
  - كتابة `VulkanRenderer` ضد ترويسات Vulkan 1.1+ مع واجهة `RenderBackend` مجردة.
  - كتابة شيدرات `stage1_triangle` و`skinned_pbr` (128 عظمة عبر SSBO) وتجميعها إلى `.spv`.
  - كتابة جسر `rws_jni.cpp` و`RwsVulkanSurfaceView.kt` و`RwsStudioApp.kt` (الشاشات التسع + الأدراج السفلية).
  - كتابة أدوات `validate_asset.py` و`inspect_glb.py` و`check_content_agnostic.py` وملف `build-rws-android.yml`.
- **ما اختُبر:** `g++ -std=c++20`، `cmake`، ترجمة `VulkanRenderer` ضد `libvulkan-dev`، `glslangValidator` + `spirv-val`، `ctest`، وفحص الحياد عن المحتوى.
- **ما لم يُختبر بعد:** بناء `.apk` الفعلي عبر Gradle/NDK وتشغيل Vulkan swapchain على هاتف Android `arm64-v8a` حقيقي (تحتاج GitHub Actions وهاتف المستخدم).
