import { anim, cam, env, person, prop, track, veh } from "./catalog";

/* ── 8 شخصيات إضافية (الإجمالي 36) ── */
export const EXTRA_CHARS = {
  police: person("الشرطي", "THE OFFICER", "شرطي", "military",
    "زي كحلي وقبعة ونظارة شمسية. لنقاط التفتيش والحراسة.", [0x27364f, 0x1c2733, 0x222a3a, 0xb9875f, 0x151210, 0x2f6fb5],
    { height: 1.04, build: 1.05, headgear: "cap", glasses: true, defaultEmotion: "focused" }),
  tourist: person("السائح", "THE TOURIST", "سائح", "civil",
    "قميص ملوّن وقبعة وكاميرا. للسياحة والمشاهد الترفيهية.", [0xc94f4f, 0xd9822b, 0x3a3f47, 0xc99a70, 0x1a1410, 0xf0c330],
    { height: 0.98, build: 0.92, headgear: "hat", prop: "camera", defaultEmotion: "happy" }),
  astronaut: person("رائد الفضاء", "THE ASTRONAUT", "رائد فضاء", "epic",
    "بدلة فضاء بيضاء وخوذة ونظارة. لمشاهد الفضاء والمستقبل.", [0xe8e8e6, 0xd8d8d4, 0xe0e0dc, 0xc9a27e, 0x15120f, 0x38c8e0],
    { height: 1.05, build: 1.02, headgear: "helmet", glasses: true, defaultEmotion: "focused", model: "robot" }),
  swimmer: person("السبّاح", "THE SWIMMER", "سبّاح", "civil",
    "لباس سباحة أحمر. للشاطئ والإنقاذ.", [0x2a6f8a, 0xe84a5f, 0x22313d, 0xb9875f, 0x141210, 0xffd23f],
    { height: 0.98, build: 0.95, defaultEmotion: "happy" }),
  baker: person("الخبّاز", "THE BAKER", "خبّاز", "civil",
    "معطف أبيض وقبعة بيضاء. للمطاعم والأسواق الصباحية.", [0xf2ede4, 0xf2ede4, 0x8a8378, 0xc99a70, 0x1c1410, 0xffffff],
    { height: 1.02, build: 1.08, headgear: "cap", prop: "bag", defaultEmotion: "happy" }),
  referee: person("الحكم", "THE REFEREE", "حكم مباراة", "pro",
    "قميص مخطط أسود وأبيض. للمنافسات والرياضة.", [0x1c1c1e, 0xf0f0f0, 0x26262a, 0xb9875f, 0x151210, 0xd03030],
    { height: 1.04, build: 1.04, headgear: "cap", defaultEmotion: "focused" }),
  bride: person("العروس", "THE BRIDE", "عروس", "civil",
    "فستان أبيض طويل. لقصص الحب والاحتفالات.", [0xf5f2ec, 0xf5f2ec, 0xe8e2d8, 0xd6a884, 0x241a14, 0xd9b8d0],
    { height: 0.97, build: 0.88, hairStyle: "long", robe: true, prop: "bag", defaultEmotion: "happy" }),
  sailor: person("البحّار", "THE SAILOR", "بحّار", "military",
    "زي بحري أزرق وقبعة بيضاء. للموانئ والإنقاذ البحري.", [0x22364a, 0xf0f0f0, 0x1c2a3a, 0xb9875f, 0x151210, 0xd9a23c],
    { height: 1.03, build: 1.05, headgear: "cap", scarfTail: true, defaultEmotion: "focused" }),
};

/* ── 6 آليات إضافية (الإجمالي 18) ── */
export const EXTRA_VEHICLES = {
  bus: veh({ name: "حافلة", en: "CITY BUS", role: "نقل عام", cls: "civil", flying: false, armed: false, defaultWeapon: "autocannon", speed: 4.6,
    sidecar: "حافلة زرقاء بنوافذ مضيئة لنقل الناس ومشاهد المدينة." }),
  firetruck: veh({ name: "سيارة إطفاء", en: "FIRE TRUCK", role: "إطفاء", cls: "support", flying: false, armed: false, defaultWeapon: "autocannon", speed: 5.4,
    sidecar: "شاحنة حمراء بلمبة طوارئ وخرطوم لمشاهد الحريق والإنقاذ." }),
  pickup: veh({ name: "بيك أب", en: "PICKUP TRUCK", role: "نقل خفيف", cls: "civil", flying: false, armed: false, defaultWeapon: "autocannon", speed: 6.8,
    sidecar: "شاحنة صغيرة بسلة خلفية للقرى والطرق الوعرة." }),
  tanker: veh({ name: "ناقلة وقود", en: "FUEL TANKER", role: "إمداد وقود", cls: "support", flying: false, armed: false, defaultWeapon: "autocannon", speed: 4,
    sidecar: "ناقلة بيضاء كبيرة تنفجر بقوة إذا أُصيبت." }),
  bomber: veh({ name: "قاذفة قنابل", en: "HEAVY BOMBER", role: "طيران استراتيجي", cls: "air", flying: true, armed: true, defaultWeapon: "rocket_salvo", speed: 10,
    sidecar: "جناحان مستقيم وأربع محركات، تقذف رشقات قنابل على أهداف واسعة." }),
  boat: veh({ name: "قارب صيد", en: "FISHING BOAT", role: "قارب بحري", cls: "civil", flying: false, armed: false, defaultWeapon: "autocannon", speed: 3,
    sidecar: "قارب خشبي أبيض يبحر ببطء على الماء." }),
};

/* ── 8 أجسام إضافية (الإجمالي 22) ── */
export const EXTRA_PROPS = {
  car_wreck: prop("سيارة محطّمة", "تتحول للأنقاض عند الانفجار القريب.", true),
  fence: prop("سياج حديدي", "سياج طويل يحدد الحدود.", false),
  table: prop("طاولة", "طاولة خشبية تجلس حولها الشخصيات.", false),
  chair: prop("كرسي", "كرسي بسيط للجلوس.", true),
  rock: prop("صخرة", "صخرة كبيرة ثابتة في الأرض.", false),
  broken_wall: prop("جدار منهار", "جدار متشقق ينهار بالكامل عند الانفجار.", true),
  umbrella: prop("مظلة شاطئ", "مظلة ملوّنة على الرمال.", true),
  bench: prop("مقعد حديقة", "مقعد خشبي على الرصيف.", true),
};

/* ── 6 بيئات إضافية (الإجمالي 18) ── */
export const EXTRA_ENVS = {
  beach: env("الشاطئ", "BEACH", "مبهج", "رمال ذهبية وبحر أزرق ومظلات ونخيل.", "day", "clear", false, ["#f7d774", "#2a9fd8"]),
  city_day: env("مدينة النهار", "CITY DAY", "نشط", "مباني وcars وأشجار.", "day", "clear", false, ["#7fb3e0", "#c9ccd0"]),
  factory: env("المصنع", "FACTORY", "صناعي", "قاعات ضخمة ومداخن وخزانات وأنابيب.", "day", "dust", false, ["#b8895a", "#5a5f66"]),
  jungle: env("الأدغال", "JUNGLE", "غامض", "أشجار كثيفة متشابكة وصخور ونباتات خضراء.", "day", "fog", false, ["#e8a86a", "#2f4a24"]),
  rooftop_night: env("سطح ليلي", "CITY ROOFTOP", "حزين", "سطح مع سياج وأفق مدينة مضاء ليلاً.", "night", "clear", false, ["#26334d", "#14181f"]),
  snowy_town: env("بلدة ثلجية", "SNOW TOWN", "هادئ", "بيوت صغيرة مغطاة بالثلج وأشجار صنوبر.", "day", "snow", false, ["#cfe4f2", "#eef3f7"]),
};

/* ── 8 حركات إضافية (الإجمالي 40) ── */
export const EXTRA_ANIMS = {
  cover: anim("احتماء", "combat", "انحناء سريع ورفع الذراعين فوق الرأس للحماية."),
  surrender: anim("استسلام", "express", "رفع اليدين عاليًا مع ثني خفيف في الركبتين."),
  drink: anim("شرب", "life", "رفع الكوب إلى الفم ثم خفضه."),
  eat: anim("أكل", "life", "اليد إلى الفم وفتح الفك."),
  read: anim("قراءة", "life", "فتح دفتر باليدين وقراءةページ."),
  write: anim("كتابة", "life", "قلم في اليد اليمنى وتحريكه على الورقة."),
  carry: anim("حمل", "life", "صندوق بين اليدين أمام الجذع."),
  shrug: anim("هز كتفين", "express", "رفع الكتفين مع انحناءة رأس خفيفة."),
};

/* ── 4 كاميرات إضافية (الإجمالي 26) ── */
export const EXTRA_CAMERAS = {
  crash_zoom: cam("تقريب صادم", "تقريب سريع مفاجئ في اللحظة الحاسمة."),
  slow_pull: cam("تراجع طويل", "ابتعاد بطيء يكشف المشهد كلها تدريجيًا."),
  spiral: cam("حلزوني", "دوران مع صعود متزامن حول الهدف."),
  peek: cam("نظرة من خلف ساتر", "كاميرا منخفضة تنظر من خلف الهدف على الهدف."),
};

/* ── 4 مسارات صوتية إضافية (الإجمالي 18) ── */
export const EXTRA_MUSIC = {
  epic_choir: track("جوقة ملحمية", "أصوات بشرية متأرجحة مع طبول للنهايات الأسطورية."),
  lofi_study: track("لوفاي للدراسة", "إيقاع هادئ ونغمات كاز مع تشويش تسجيل خفيف للمحتوى التعليمي."),
  horror_drone: track("رعب", "طنين منخفض متشابك وصرير بعيد للرعب والغموض."),
  victory_anthem: track("نشيد النصر", "نحاسيات صاعدة وطبل عسكري للانتصارات."),
};

/* ── مؤثران إضافيان (الإجمالي 9) ── */
export const EXTRA_VFX = {
  confetti: { name: "قصاصات احتفالية", desc: "قصاصات ملوّنة تتطاير للأعلى ثم تتساقط. للاحتفالات والنجاح." },
  lightning: { name: "برق", desc: "وميض سماوي وخط برقي متشعب ثم رعد." },
};
