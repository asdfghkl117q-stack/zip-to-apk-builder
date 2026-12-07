# لُعبتي | ZIP to APK

واجهة عربية ومشروع بناء مجاني يعتمد GitHub Pages وGitHub Actions. يدعم ثلاثة مسارات مختلفة:

- **HTML / CSS / JavaScript:** يغلّف اللعبة داخل تطبيق Android WebView، مع JavaScript وDOM storage وملفات اللعبة المحلية.
- **Godot 4.x:** يحاول إنشاء Android export preset افتراضي وتصدير APK. الإصدارات 3.x تحتاج `export_presets.cfg` صحيحاً محفوظاً داخل المشروع من محرر Godot.
- **Unity:** يستخدم GameCI لبناء Android APK. يتطلب إعداد ترخيص Unity كـ GitHub Actions Secrets.

## رفع المشروع

1. ارفع محتويات المستودع إلى GitHub.
2. من Settings → Pages اختر GitHub Actions.
3. افتح صفحة الموقع واختر نوع المشروع ثم ملف ZIP.
4. اكتب اسم التطبيق وPackage ID. اختر إصدار Godot عند استخدام Godot.
5. اضغط تجهيز طلب البناء. سيُنزل المتصفح `project.zip` و`build-config.json`، والأيقونة إن اخترتها.
6. ارفع الملفات إلى `builder-server/input/` في المستودع. أسماء الملفات المطلوبة: `project.zip` و`build-config.json` و`app-icon.png` اختيارياً.
7. افتح Actions وانتظر المسار المناسب ثم نزّل APK من Artifacts.

## Unity: إعداد الترخيص

من إعدادات المستودع أضف GitHub Actions Secrets التالية وفق آلية ترخيص Unity/GameCI الرسمية:

- `UNITY_LICENSE`
- `UNITY_EMAIL`
- `UNITY_PASSWORD`

لا تضع بيانات الترخيص في ملفات المشروع أو ZIP أو GitHub Pages. قد تتطلب عملية إعداد الترخيص ملف ترخيص شخصي من Unity.

## ملاحظات وحدود

- **هذا مشروع بناء تجريبي/مفتوح المصدر وليس خدمة بناء مستضافة.** GitHub Pages لا يستطيع استقبال ZIP وبدء Workflow بمفرده؛ رفع الملفات إلى المستودع خطوة يدوية في هذا الإصدار.
- مسار HTML هو الأكثر مباشرة. مشاريع HTML التي تعتمد على CDN تحتاج إنترنت أثناء اللعب.
- دعم Godot يتأثر بإصدار المحرك ووجود Android export templates وAndroid SDK/NDK. Godot 3 يتطلب preset مطابقاً لإعدادات المشروع. قد تحتاج المشاريع المعقدة ضبطاً يدوياً.
- مسار Unity يحتاج ترخيص Unity صالحاً، وإصدار Unity ومكونات Android المتوافقة. لا يمكن ضمان بناء كل مشروع Unity تلقائياً.
- ملفات APK الناتجة حالياً Debug وليست موقعة بمفتاح نشر Release. لا تستخدمها كنشر إنتاجي قبل إعداد توقيع Release خاص وآمن.
- لا ترفع ملفات أسرار أو مفاتيح خاصة داخل مستودع عام.
- ZIP يمر بفحوصات أولية ضد المسارات غير الآمنة وحدود الحجم وعدد الملفات، لكن لا ترفع ملفات من مصادر غير موثوقة.

## هيكل الملفات

- `frontend/`: واجهة GitHub Pages.
- `builder-server/android-template/`: قالب WebView Android.
- `builder-server/scripts/`: تجهيز وفحص مشاريع Web وGodot وUnity.
- `builder-server/input/`: مكان ملفات البناء التي ترفعها يدوياً.
- `.github/workflows/`: نشر الموقع وبناء APK حسب نوع المشروع.

راجع سجلات GitHub Actions عند فشل البناء؛ فهي المرجع الفعلي لتحديد متطلبات المشروع أو المحرك الناقصة.
