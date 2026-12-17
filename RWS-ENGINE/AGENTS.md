# AGENTS.md — تعليمات أي وكيل ذكاء اصطناعي يدخل RWS-ENGINE

اقرأ هذه الملفات بالترتيب قبل كتابة سطر كود واحد:
1. `CONSTITUTION.md` — المحظورات المطلقة (لا Unity/Unreal/Godot/WebView/نوافذ عائمة).
2. `ARCHITECTURE.md` — الطبقات والأنظمة الـ16 وسلسلة الشخصيات.
3. `LEDGER.md` — القرارات السابقة والأخطاء المغلقة والمفتوحة.
4. `BUILD.md` — كيف تُبنى النواة وتُختبر.

## قواعد إلزامية
- **احترم ترتيب المراحل الثمانية** في `CONSTITUTION.md`. لا تبنِ المرحلة 7 قبل إثبات المرحلة 1 على هاتف حقيقي.
- **لا تكتب أسماء شخصيات أو بيئات داخل `engine/`** — أي اسم مثل `Cozmo` أو `Old City` سيفشل في `check_content_agnostic.py`.
- **كل تعديل يمر بهذه الفحوص الأربعة:**
  1. `bash tools/build-tools/compile_shaders.sh`
  2. `python3 tools/build-tools/check_content_agnostic.py`
  3. `cmake --build build-host && ctest --test-dir build-host --output-on-failure`
  4. تسجيل بصمة جديدة في `LEDGER.md` تشمل ما اختُبر وما لم يُختبر.
- **الصدق المطلق:** لا تسمِّ نجاح ترجمة Linux نجاح تشغيل Android GPU، ولا تدّعِ أن التطبيق «مكتمل 100%» قبل عبور كل بوابات المراحل الثمانية.
