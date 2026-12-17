# نماذج الشخصيات ثلاثية الأبعاد — المصدر والترخيص

هذه ملفات GLB مسطّحة ومُهيكلة (SkinnedMesh + Skeleton) بحركات mocap جاهزة.
ولا تُولَّد برمجيًا، ولذلك تُعطي مظهرًا أقرب للاحترافي من الأشكال الهندسية.

| الملف | الأصل | العظام | الحركات | الترخيص |
|---|---|---|---|---|
| `soldier.glb` | Soldier — مثال three.js الرسمي | 51 | Idle، Walk، Run، TPose | أصل Mixamo؛ مثال three.js يوزَّع بترخيص MIT أما الأصل فوفق شروط Adobe Mixamo |
| `xbot.glb` | X Bot — مثال three.js الرسمي | 67 | idle، walk، run، sneak_pose، sad_pose، agree، headShake | أصل Mixamo؛ نفس الملاحظة أعلاه |
| `robot.glb` | RobotExpressive — Don McCurdy | 86 | Idle، Walking، Running، Jump، Punch، Death، Sitting، Standing، ThumbsUp، Wave، Yes، No، Dance، WalkJump | CC0 / MIT (مثال three.js) |
| `dancer.glb` | Michelle — مثال three.js الرسمي | 65 | SambaDance، TPose | أصل Mixamo؛ نفس الملاحظة أعلاه |

## ملاحظة صريحة عن الترخيص

أصول Mixamo مجانية للاستخدام الشخصي والتجاري وفق شروط Adobe، لكنها **ليست CC0**.
قبل نشر تجاري واسع يُستحسن استبدالها بحزمة CC0 (مثل Quaternius) أو بأصول مرخّصة يملكها صاحب المشروع.
`robot.glb` هو الوحيد بترخيص مفتوح صريح (CC0/MIT).

## كيف تُستبدل أو تُضاف

ضع ملف GLB بنفس الاسم في هذا المجلد. لا يحتاج الكود تعديلًا:
`src/motion/skinned.ts` يقرأ النموذج ويكتشف عظامه وحركاته تلقائيًا، ويستخدم سلسلة بدائل
عندما لا توجد حركة مطابقة. تلوين الشخصيات يتم بضرب لون المادة، فتبقى النسيج الأصلي.
