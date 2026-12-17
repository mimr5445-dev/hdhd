# BUILD — دليل البناء السحابي بدون كمبيوتر (والمحلي)

## الطريقة الأولى: من الهاتف فقط عبر GitHub Actions (المعتمدة)

1. ارفع محتويات مجلد `RWS-ENGINE/` إلى مستودع GitHub خاص بك.
2. افتح المستودع من متصفح الهاتف ← تبويب **Actions** ← اختر **Build RWS Engine Android APK**.
3. اضغط **Run workflow** (الفرع `main`).
4. يقوم GitHub Actions تلقائياً بما يلي على خادم Linux سحابي:
   - تجميع الشيدرات (`shaders/source/*.{vert,frag}`) إلى SPIR-V عبر `glslangValidator` والتحقق عبر `spirv-val`.
   - فحص قانون الحياد عن المحتوى (`check_content_agnostic.py`).
   - ترجمة نواة C++20 وتشغيل جميع اختبارات الوحدة (`ctest`).
   - إعداد JDK 17 + Android SDK (API 35) + Android NDK (27.1.12297006) + CMake + Gradle.
   - بناء `librws_engine.so` لمعمارية **`arm64-v8a`** وتجميع ملف APK.
   - رفع ملف **`RWS-Engine-arm64-v8a.apk`** في قسم **Artifacts**.
5. نزّل الـ APK على هاتفك وثبّته للاختبار.

### لتوقيع نسخة إطلاق (Release) بمفتاحك
أضف هذه الأسرار في `Settings → Secrets and variables → Actions`:
- `RWS_KEYSTORE_BASE64` (مفتاح `.jks` أو `.p12` محوّل إلى base64)
- `RWS_KEYSTORE_PASSWORD`
- `RWS_KEY_ALIAS`
- `RWS_KEY_PASSWORD`

---

## الطريقة الثانية: التحقق على مضيف Linux (نواة C++20 + SPIR-V + اختبارات)

```bash
# 1. تجميع الشيدرات والتحقق من SPIR-V
bash tools/build-tools/compile_shaders.sh

# 2. فحص عدم وجود أسماء محتوى داخل engine/
python3 tools/build-tools/check_content_agnostic.py

# 3. بناء النواة + التحقق من VulkanRenderer + تشغيل اختبارات C++20
cmake -B build-host -S . -DRWS_BUILD_TESTS=ON -DRWS_CHECK_VULKAN=ON
cmake --build build-host -j
ctest --test-dir build-host --output-on-failure
```

## ملاحظة عن المرحلة الحالية (Stage 1)
- تم التحقق محلياً على Linux من: ترجمة C++20، ترجمة `VulkanRenderer` ضد ترويسات Vulkan الرسمية، تجميع SPIR-V وفحصه بـ `spirv-val`، ونجاح اختبارات `ctest`.
- **لم يتم تجميع APK أو تشغيله على هاتف Android حقيقي داخل بيئة الإنشاء** لعدم توفر Android NDK/SDK فيها؛ أول اختبار APK حقيقي يتم عند تشغيل GitHub Actions أعلاه.
