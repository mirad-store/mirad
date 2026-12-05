/* ============================================================
   إعدادات نصوص الموقع — متجر ميراد
   ------------------------------------------------------------
   كل حقل هنا له key يُحفظ في مجموعة site_content في Firestore
   كوثيقة واحدة: site_content/{key} => { value, updatedAt }
   والقيمة الافتراضية موجودة في HTML كنسخة احتياطية.
   ============================================================ */

export const SITE_CONTENT_GROUPS = [
  {
    title: "إعدادات المتجر (تؤثر على الموقع فورًا)",
    fields: [
      {
        key: "store_whatsapp",
        label: "رقم واتساب المتجر (دولي بدون +)",
        fallback: "201107125799",
        type: "tel",
        inputmode: "numeric",
        hint: "مثال: 201107125799 — يُستخدم في كل أزرار واتساب بالموقع تلقائيًا."
      },
    ]
  },
  {
    title: "⚡ إعدادات المتجر السريعة",
    fields: [
      {
        key: "store_name",
        label: "اسم المتجر (بالعربية)",
        fallback: "ميراد",
        hint: "يظهر في الهوية العربية داخل الموقع — القيمة الافتراضية احتياطية."
      },
      {
        key: "store_tagline",
        label: "شعار المتجر القصير",
        fallback: "متجر ميراد للأعشاب الطبيعية",
        multiline: true,
        hint: "وصف مختصر يُعرض بجانب اسم المتجر — القيمة الافتراضية احتياطية."
      }
    ]
  },
  {
    title: "الصفحة الرئيسية — الهيرو",
    fields: [
      { key: "home_hero_eyebrow", label: "النص العلوي الصغير", fallback: "متجر ميراد للأعشاب الطبيعية" },
      { key: "home_hero_title_1", label: "العنوان — السطر الأول", fallback: "جمالك الطبيعي.." },
      { key: "home_hero_title_2", label: "العنوان — بداية السطر الثاني", fallback: "بيبدأ من" },
      { key: "home_hero_highlight", label: "العنوان — الكلمة الذهبية", fallback: "خير الطبيعة" },
      { key: "home_hero_lead", label: "الوصف تحت العنوان", fallback: "تركيبات عشبية مصرية للعناية بالشعر والبشرة — نوصلها إلى جميع المحافظات.", multiline: true },
      { key: "home_hero_cta_1", label: "زر CTA الرئيسي — النص", fallback: "🛍️ تسوق الآن", type: "text" },
      { key: "home_hero_cta_2", label: "زر CTA — الاستفسار عبر واتساب — النص", fallback: "استفسار واتساب", type: "text" },
      { key: "home_hero_wa_text", label: "واتساب — استفسار: نص الرسالة", fallback: "", type: "text", multiline: true, hint: "يُرسل مع رابط الاستفسار — اتركه فارغًا لعدم إضافة نص." },
      { key: "home_hero_badge", label: "شارة الهيرو — النص", fallback: "نظيف · طبيعي", type: "text" },
      { key: "home_hero_stat_1", label: "إحصائية — العدد", fallback: "9+", type: "text" },
      { key: "home_hero_stat_1_label", label: "إحصائية — النص التوضيحي", fallback: "منتجات فاخرة", type: "text" },
      { key: "home_hero_stat_2", label: "إحصائية — العدد", fallback: "100%", type: "text" },
      { key: "home_hero_stat_2_label", label: "إحصائية — النص التوضيحي", fallback: "مكونات طبيعية", type: "text" },
      { key: "home_hero_stat_3", label: "إحصائية — العدد", fallback: "27", type: "text" },
      { key: "home_hero_stat_3_label", label: "إحصائية — النص التوضيحي", fallback: "محافظة بنشحن ليها", type: "text" },
      { key: "home_hero_badge", label: "شارة الهيرو — النص", fallback: "نظيف · طبيعي", type: "text" }
    ]
  },
  {
    title: "الصفحة الرئيسية — الأقسام",
    fields: [
      { key: "home_manifesto_title", label: "عنوان «بيان ميراد»", fallback: "ميراد.. نبتكر الجمال من قلب الطبيعة" },
      { key: "home_manifesto_text", label: "نص «بيان ميراد»", fallback: "بشرتك وشعرك يستحقان الأفضل دائماً. لذلك نقدم لكِ تركيبات طبيعية نقية 100%، خالية تماماً من الكيمياويات الضارة، ومصممة خصيصاً لتناسب وتغذي طبيعة شعرك وبشرتك بكل أمان.", multiline: true },
      { key: "home_products_eyebrow", label: "المنتجات — النص العلوي", fallback: "الأشهر عند عملائنا" },
      { key: "home_products_title", label: "المنتجات — العنوان", fallback: "منتجات مختارة بحب" },
      { key: "home_products_sub", label: "المنتجات — الوصف", fallback: "أكثر التركيبات طلباً من عملائنا — نقية وخامات عالية الجودة، وكلها نتيجتها واضحة من أول استخدام.", multiline: true },
      { key: "home_products_all_btn", label: "المنتجات — زر تصفح الكل", fallback: "تصفح جميع المنتجات ←", type: "text" },
      { key: "home_bundles_eyebrow", label: "الباكدجات — النص العلوي", fallback: "عروض مجمعة", type: "text" },
      { key: "home_bundles_title", label: "الباكدجات — العنوان", fallback: "باكدجات ميراد", type: "text" },
      { key: "home_bundles_sub", label: "الباكدجات — الوصف", fallback: "روتين متكامل بكميات وأسعار أوفر — اختاري الباكدج المناسب لشعرك واستمتعي بشحن مجاني على الباكدجات المحددة.", multiline: true },
      { key: "home_bundles_all_btn", label: "الباكدجات — زر عرض الكل", fallback: "شاهدي كل الباكدجات ←", type: "text" },
      { key: "home_feature_1", label: "المميزات 1 — الشحن", fallback: "شحن لجميع المحافظات", type: "text" },
      { key: "home_feature_2", label: "المميزات 2 — الاستبدال", fallback: "استبدال خلال 14 يوم", type: "text" },
      { key: "home_feature_3", label: "المميزات 3 — طبيعية", fallback: "منتجات طبيعية 100%", type: "text" },
      { key: "home_feature_4", label: "المميزات 4 — الدفع", fallback: "دفع عند الاستلام", type: "text" },
      { key: "home_steps_eyebrow", label: "الخطوات — النص العلوي", fallback: "سهلة وبسيطة" },
      { key: "home_steps_title", label: "الخطوات — العنوان", fallback: "روتينك البسيط مع ميراد في 3 خطوات" },
      { key: "home_steps_sub", label: "الخطوات — الوصف", fallback: "روتين سهل وبسيط، بدون تعقيد ولا خطوات طويلة — جمالك الطبيعي أسهل مما تتخيلي.", multiline: true },
      { key: "home_steps_1_title", label: "الخطوة 1 — العنوان", fallback: "جهّزي بشرتك أو شعرك", type: "text" },
      { key: "home_steps_1_text", label: "الخطوة 1 — الوصف", fallback: "بنظافة خفيفة للبشرة أو تسريح هادئ للشعر.", multiline: true },
      { key: "home_steps_2_title", label: "الخطوة 2 — العنوان", fallback: "طبقي الكمية المناسبة", type: "text" },
      { key: "home_steps_2_text", label: "الخطوة 2 — الوصف", fallback: "قطرات معدودة أو مسحة خفيفة من المنتج الطبيعي.", multiline: true },
      { key: "home_steps_3_title", label: "الخطوة 3 — العنوان", fallback: "استمتعي بالنتيجة", type: "text" },
      { key: "home_steps_3_text", label: "الخطوة 3 — الوصف", fallback: "دلكي بلطف ودعي الطبيعة تغذي جمالك يومياً.", multiline: true },
      { key: "home_banner_title", label: "البانر — العنوان", fallback: "شحن مجاني للطلبات فوق 1000 ج.م 🚚" },
      { key: "home_banner_text", label: "البانر — النص", fallback: "اطلب الآن وسنوصله إلى باب بيتك في أي محافظة — والشحن علينا.", multiline: true },
      { key: "home_banner_btn", label: "البانر — نص الزر", fallback: "ابدأ التسوق" },
      { key: "home_reviews_eyebrow", label: "التعليقات — النص العلوي", fallback: "آراء وتعليقات العملاء" },
      { key: "home_reviews_title", label: "التعليقات — العنوان", fallback: "بيقولوا إيه عن ميراد؟ 💚" },
      { key: "home_reviews_sub", label: "التعليقات — الوصف", fallback: "تجارب حقيقية من عملائنا — وشاركينا تجربتك في الأسفل.", multiline: true }
    ]
  },
  {
    title: "الصفحة الرئيسية — الضمان ومن نحن",
    fields: [
      { key: "home_guarantee_title", label: "الضمان — العنوان", fallback: "ضمان الجودة والرضا 100%" },
      { key: "home_guarantee_text", label: "الضمان — النص", fallback: "منتجاتنا طبيعية وآمنة بالكامل ومصممة خصيصاً لتناسبكِ بكل ثقة. رضاكِ هو هدفنا الأول ودليلنا لاستمرارنا.", multiline: true },
      { key: "home_about_eyebrow", label: "من نحن — النص العلوي", fallback: "من نحن" },
      { key: "home_about_title", label: "من نحن — العنوان", fallback: "ميراد — Mirad" },
      { key: "home_about_subtitle", label: "من نحن — السطر الذهبي", fallback: "الأعشاب الطبيعية" },
      { key: "home_about_text_1", label: "من نحن — الفقرة الأولى", fallback: "من قلب مصر، جبنا لكم أجود الأعشاب الطبيعية في تركيبات فاخرة للعناية بالشعر والبشرة — بدون مواد كيميائية أو إضافات صناعية.", multiline: true },
      { key: "home_about_text_2", label: "من نحن — الفقرة الثانية", fallback: "كل خلطة لدينا تُمزج بخبرة عالية، ومن أفضل أنواع الأعشاب المصرية — مثالية لمن يبحث عن الجمال الطبيعي الحقيقي.", multiline: true },
      { key: "home_about_btn", label: "من نحن — نص الزر", fallback: "اقرأ قصتنا" },
      { key: "home_about_image", label: "من نحن — الصورة", fallback: "images/taj.jpg", type: "image" }
    ]
  },
  {
    title: "صفحة التواصل",
    fields: [
      { key: "contact_title", label: "عنوان الصفحة", fallback: "تواصل معنا 💬" },
      { key: "contact_intro", label: "النص التعريفي", fallback: "محتار في اختيار منتج؟ أو عندك سؤال عن الأوردر؟ إحنا هنا عشان نساعدك", multiline: true },
      { key: "contact_wa_number", label: "رقم الواتساب المعروض", fallback: "0110 712 5799" },
      { key: "contact_phone_number", label: "رقم الهاتف المعروض", fallback: "01107125799" },
      { key: "contact_hours_1", label: "مواعيد الرد — السطر الأول", fallback: "يومياً 10ص ⟵ 10م" },
      { key: "contact_hours_2", label: "مواعيد الرد — السطر الثاني", fallback: "كل أيام الأسبوع" },
      { key: "contact_form_title", label: "عنوان نموذج الرسالة", fallback: "✉️ ابعتلنا رسالة (هتوصل واتساب مباشرة)" },
      { key: "contact_card_wa_title", label: "بطاقة واتساب — العنوان", fallback: "واتساب (الأسرع)", type: "text" },
      { key: "contact_wa_btn", label: "بطاقة واتساب — نص الزر", fallback: "افتح الدردشة", type: "text" },
      { key: "contact_card_phone_title", label: "بطاقة الهاتف — العنوان", fallback: "مكالمات هاتفية", type: "text" },
      { key: "contact_call_btn", label: "بطاقة الهاتف — نص الزر", fallback: "اتصل الآن", type: "text" },
      { key: "contact_card_hours_title", label: "بطاقة المواعيد — العنوان", fallback: "مواعيد الرد", type: "text" },
      { key: "contact_name_label", label: "نموذج الرسالة — تسمية الاسم", fallback: "اسمك", type: "text" },
      { key: "contact_name_placeholder", label: "نموذج الرسالة — مثال الاسم", fallback: "مثال: منة أحمد", type: "text", kind: "placeholder" },
      { key: "contact_msg_label", label: "نموذج الرسالة — تسمية الرسالة", fallback: "رسالتك *", type: "text" },
      { key: "contact_msg_placeholder", label: "نموذج الرسالة — مثال الرسالة", fallback: "اكتب استفسارك هنا…", type: "text", kind: "placeholder" },
      { key: "contact_submit", label: "نموذج الرسالة — نص زر الإرسال", fallback: "إرسال عبر واتساب", type: "text" }
    ]
  },
  {
    title: "صفحة المتجر والباكدجات والمنتج والرسائل",
    fields: [
      { key: "shop_title", label: "المتجر — عنوان الصفحة", fallback: "منتجات ميراد", type: "text" },
      { key: "shop_crumbs", label: "المتجر — السطر التعريفي", fallback: "كل تركيباتنا من قلب الطبيعة.. وبنحب نكون صحبة ليك ولشعرك", multiline: true },
      { key: "shop_bundles_eyebrow", label: "المتجر — الباكدجات: النص العلوي", fallback: "عروض مجمعة", type: "text" },
      { key: "shop_bundles_title", label: "المتجر — الباكدجات: العنوان", fallback: "باكدجات ميراد", type: "text" },
      { key: "shop_bundles_sub", label: "المتجر — الباكدجات: الوصف", fallback: "اختاري روتينك المتكامل بكميات أوفر — وباكدجات كثيرة بشحن مجاني.", multiline: true },
      { key: "shop_filter_all", label: "فلتر المتجر — الكل", fallback: "الكل", type: "text" },
      { key: "shop_filter_hair", label: "فلتر المتجر — العناية بالشعر", fallback: "العناية بالشعر", type: "text" },
      { key: "shop_filter_body", label: "فلتر المتجر — العناية بالبشرة والجسم", fallback: "العناية بالبشرة والجسم", type: "text" },
      { key: "bundles_title", label: "الباكدجات — عنوان الصفحة", fallback: "الباكدجات والعروض المجمعة", type: "text" },
      { key: "bundles_crumbs", label: "الباكدجات — السطر التعريفي", fallback: "روتينك التجميلي المتكامل بكميات أوفر — وباكدجات كثيرة بشحن مجاني", multiline: true },
      { key: "bundles_empty", label: "الباكدجات — رسالة عدم التوفر", fallback: "لا توجد باكدجات متاحة حالياً — ترجع قريباً!", type: "text" },
      { key: "product_extras_title", label: "صفحة المنتج — عنوان «قد يعجبك»", fallback: "قد يعجبك كذلك 👀", type: "text" },
      { key: "product_buy_btn", label: "صفحة المنتج — نص زر الشراء", fallback: "🛒 الشراء وإضافة السلة", type: "text" },
      { key: "product_wa_order_btn", label: "صفحة المنتج — نص زر طلب واتساب", fallback: "💬 طلب مباشر واتساب", type: "text" },
      { key: "product_trust_mini", label: "صفحة المنتج — سطر الضمان الصغير", fallback: "🛡️ ضمان الجودة والرضا 100% &nbsp;·&nbsp; ✅ دفع عند الاستلام &nbsp;·&nbsp; 🚚 شحن يبدأ من 50 ج.م حسب محافظتك &nbsp;·&nbsp; 🔄 استرجاع خلال 14 يوم", type: "text", multiline: true },
      { key: "main_toast_cart_add", label: "رسائل — إضافة للسلة", fallback: "✅ تم إضافة «{product}» للسلة", type: "text" },
      { key: "main_cart_reminder", label: "رسالة — تذكير السلة", fallback: "🛒 عندك {n} منتج في سلتك — لسه مبعتليش الأوردر! 👈", type: "text" },
      { key: "main_coupon_required", label: "رسالة — اطلب كود الخصم", fallback: "اكتب كود الخصم أولاً", type: "text" },
      { key: "main_coupon_loading", label: "رسالة — جارٍ تحميل الكود", fallback: "جارٍ تحميل نظام الخصم… حاول بعد لحظة", type: "text" },
      { key: "main_coupon_invalid", label: "رسالة — كود غير صالح", fallback: "كود الخصم غير صالح", type: "text" },
      { key: "main_coupon_success", label: "رسالة — نجاح الكود", fallback: "تم تطبيق كود الخصم {code}", type: "text" },
      { key: "main_coupon_removed", label: "رسالة — إزالة الكود", fallback: "تم إزالة كود الخصم", type: "text" },
      { key: "main_cart_empty", label: "رسالة — سلة فارغة", fallback: "سلتك فاضية 🙂", type: "text" },
      { key: "main_checkout_err_name", label: "خطأ — الاسم", fallback: "اكتب اسمك بالكامل 🙏", type: "text" },
      { key: "main_checkout_err_phone", label: "خطأ — الموبايل", fallback: "رقم الموبايل غير صحيح — 11 رقم يبدأ بـ 01", type: "text" },
      { key: "main_checkout_err_city", label: "خطأ — المحافظة", fallback: "اختر محافظتك 🙏", type: "text" },
      { key: "main_checkout_err_town", label: "خطأ — المدينة", fallback: "اكتب المدينة / المركز 🙏", type: "text" },
      { key: "main_checkout_err_address", label: "خطأ — العنوان", fallback: "اكتب عنوانك بالتفصيل 🙏", type: "text" },
      { key: "main_checkout_err_ref", label: "خطأ — رقم التحويل", fallback: "اكتب رقم عملية التحويل بعد ما تعمل التحويل 💳", type: "text" },
      { key: "main_checkout_err_agree", label: "خطأ — الموافقة", fallback: "اعلم على مربع تأكيد صحة البيانات ✍️", type: "text" },
      { key: "review_success", label: "رسائل — نجاح التعليق", fallback: "تسلم إيدك! تم إرسال تعليقك وهيظهر على طول بعد المراجعة 💚", type: "text" },
      { key: "review_error", label: "رسائل — خطأ التعليق", fallback: "حصلت مشكلة بسيطة في الاتصال، معلش جربي تبعتي تاني بعد ثواني 🙏", type: "text" }
    ]
  },
  {
    title: "صفحة من نحن",
    fields: [
      { key: "about_title", label: "عنوان الصفحة", fallback: "قصتنا", type: "text" },
      { key: "about_crumbs", label: "سطر الفتات", fallback: "الصفحة الرئيسية ← من نحن", type: "text" },
      { key: "about_eyebrow", label: "النص العلوي الصغير", fallback: "ميراد.. عشب فاخر من قلب مصر", type: "text" },
      { key: "about_heading", label: "العنوان الرئيسي", fallback: "الحقيقة والنقاء.. مش شعار، ده أساس شغلنا", type: "text" },
      { key: "about_text_1", label: "الفقرة الأولى", fallback: "«ميراد» بدأت من فكرة بسيطة: ليه الحاجات الطبيعية أثمنة تكون دايماً مخفية؟! بنوفر لك أجود الأعشاب المصرية والعربية والهندية في تركيب فاخرة وموضولة بعناية لجمالك الطبيعي.", multiline: true },
      { key: "about_text_2", label: "الفقرة الثانية", fallback: "من تاج الأعشاب للحناء الأسواني والسدر المصري والجواشا، بنختار كل خامة بعناية فائقة ونجهزها بأيادي خبيرة، عشان تحس بالفرق من أول تجربة. النقاء 100% هو ضمانك.", multiline: true },
      { key: "about_text_3", label: "الفقرة الثالثة", fallback: "هدفنا مش إننا نبيع وخلاص؛ هدفنا نبني علاقة ثقة مع كل زبون، من لحظة أول استفسار لحد ما الأوردر يوصل لبيتك ويمسك المنتج بأيده.", multiline: true },
      { key: "about_btn", label: "نص الزر", fallback: "تسوق منتجاتنا", type: "text" },
      { key: "about_value_1_title", label: "الميزة 1 — العنوان", fallback: "نقاء 100%", type: "text" },
      { key: "about_value_1_text", label: "الميزة 1 — الوصف", fallback: "أعشاب خالصة بدون مواد كيميائية أو إضافات صناعية — خامة أصلية فاخرة وتضمنلك نقاوتها.", multiline: true },
      { key: "about_value_2_title", label: "الميزة 2 — العنوان", fallback: "ثقة قبل الربح", type: "text" },
      { key: "about_value_2_text", label: "الميزة 2 — الوصف", fallback: "لو المنتج ما راقلكش، عندك 14 يوم استبدال أو استرجاع بسهولة وبدون تعقيد.", multiline: true },
      { key: "about_value_3_title", label: "الميزة 3 — العنوان", fallback: "وصول سريع", type: "text" },
      { key: "about_value_3_text", label: "الميزة 3 — الوصف", fallback: "شحن سريع لكل محافظات مصر مع خيار الدفع عند الاستلام.", multiline: true },
      { key: "about_image", label: "صورة صفحة من نحن", fallback: "images/henna.jpg", type: "image" }
    ]
  },
  {
    title: "قسم التعليقات (الصفحة الرئيسية)",
    fields: [
      { key: "review_form_title", label: "عنوان النموذج", fallback: "شاركينا تجربتك", type: "text" },
      { key: "review_form_sub", label: "وصف النموذج", fallback: "اكتبي تعليقك", type: "text" },
      { key: "review_name_label", label: "حقل الاسم — التسمية", fallback: "الاسم", type: "text" },
      { key: "review_name_placeholder", label: "حقل الاسم — مثال", fallback: "اسمك", type: "text", kind: "placeholder" },
      { key: "review_country_label", label: "حقل البلد — التسمية", fallback: "البلد", type: "text" },
      { key: "review_country_optional", label: "حقل البلد — كلمة اختياري", fallback: "(اختياري)", type: "text" },
      { key: "review_country_placeholder", label: "حقل البلد — مثال", fallback: "مصر", type: "text", kind: "placeholder" },
      { key: "review_gov_label", label: "حقل المحافظة — التسمية", fallback: "المحافظة", type: "text" },
      { key: "review_gov_optional", label: "حقل المحافظة — كلمة اختياري", fallback: "(اختياري)", type: "text" },
      { key: "review_gov_placeholder", label: "حقل المحافظة — مثال", fallback: "القاهرة", type: "text", kind: "placeholder" },
      { key: "review_comment_label", label: "حقل التعليق — التسمية", fallback: "التعليق", type: "text" },
      { key: "review_comment_placeholder", label: "حقل التعليق — مثال", fallback: "اكتبي تجربتك مع منتجات ميراد...", type: "text", kind: "placeholder" },
      { key: "review_submit", label: "زر الإرسال", fallback: "إرسال التعليق", type: "text" },
      { key: "review_list_title", label: "عنوان أحدث التعليقات", fallback: "أحدث التعليقات", type: "text" },
      { key: "review_empty", label: "رسالة عدم وجود تعليقات", fallback: "لا توجد تعليقات منشورة حالياً — شاركينا تجربتك!", type: "text" },
      { key: "review_msg_name_error", label: "خطأ الاسم", fallback: "الاسم لازم يكون من 2 إلى 60 حرف.", type: "text" },
      { key: "review_msg_comment_error", label: "خطأ التعليق", fallback: "التعليق لازم يكون من 3 إلى 1000 حرف.", type: "text" },
      { key: "review_msg_sending", label: "جاري الإرسال", fallback: "جاري الإرسال...", type: "text" },
      { key: "review_msg_success", label: "رسالة نجاح الإرسال", fallback: "تسلم إيدك! تم إرسال تعليقك وهيظهر على طول بعد المراجعة 💚", type: "text" },
      { key: "review_msg_error", label: "رسالة فشل الإرسال", fallback: "حصلت مشكلة بسيطة في الاتصال، معلش جربي تبعتي تاني بعد ثواني 🙏", type: "text" },
      { key: "review_msg_load_error", label: "رسالة فشل التحميل", fallback: "تعذر تحميل التعليقات حالياً — حاولي تحديث الصفحة.", type: "text" }
    ]
  },
  {
    title: "الفوتر (يظهر في كل الصفحات)",
    fields: [
      { key: "footer_tagline", label: "وصف المتجر", fallback: "متجرك المتخصص في الأعشاب الطبيعية للعناية بالشعر والبشرة — جودة مصرية تليق بجمالك.", multiline: true },
      { key: "footer_phone", label: "رقم التواصل", fallback: "📞 01107125799" },
      { key: "footer_hours", label: "مواعيد العمل", fallback: "⏰ يومياً من 10 صباحاً حتى 10 مساءً" },
      { key: "footer_copy", label: "سطر الحقوق", fallback: "© 2026 متجر ميراد — جميع الحقوق محفوظة" },
      { key: "footer_links_title", label: "عنوان «روابط سريعة»", fallback: "روابط سريعة", type: "text" },
      { key: "footer_categories_title", label: "عنوان «الأقسام»", fallback: "الأقسام", type: "text" },
      { key: "footer_contact_title", label: "عنوان «تواصل معنا»", fallback: "تواصل معنا", type: "text" },
      { key: "footer_category_hair", label: "رابط قسم العناية بالشعر", fallback: "العناية بالشعر", type: "text" },
      { key: "footer_category_body", label: "رابط قسم العناية بالبشرة والجسم", fallback: "العناية بالبشرة والجسم", type: "text" },
      { key: "social_facebook_url", label: "فيسبوك — الرابط", fallback: "https://www.facebook.com/share/1FjuwmupKT/", type: "url" },
      { key: "social_facebook_title", label: "فيسبوك — التلميح", fallback: "فيسبوك", type: "text" },
      { key: "social_instagram_url", label: "إنستجرام — الرابط", fallback: "https://www.instagram.com/mirad___eg/", type: "url" },
      { key: "social_instagram_title", label: "إنستجرام — التلميح", fallback: "إنستجرام", type: "text" },
      { key: "social_whatsapp_title", label: "واتساب — التلميح", fallback: "واتساب", type: "text" },
      { key: "cart_btn_title", label: "أيقونة السلة — التلميح", fallback: "سلة المشتريات", type: "text" }
    ]
  },
  {
    title: "الهيدر والقائمة",
    fields: [
      { key: "nav_home", label: "الرئيسية — نص الرابط", fallback: "الرئيسية", type: "text" },
      { key: "nav_products", label: "المنتجات — نص الرابط", fallback: "المنتجات", type: "text" },
      { key: "nav_bundles", label: "الباكدجات — نص الرابط", fallback: "الباكدجات", type: "text" },
      { key: "nav_about", label: "من نحن — نص الرابط", fallback: "من نحن", type: "text" },
      { key: "nav_contact", label: "تواصل معنا — نص الرابط", fallback: "تواصل معنا", type: "text" }
    ]
  },
  {
    title: "صفحة السلة ونموذج الطلب",
    fields: [
      { key: "cart_title", label: "عنوان صفحة السلة", fallback: "سلة المشتريات 🛒", type: "text" },
      { key: "cart_crumbs", label: "سطر التذييل (الوصف الصغير)", fallback: "سلتك جاهزة؟ راجعي طلبك، سيبي بياناتك، وإحنا هنوصلهولك لحد عندك", type: "text", multiline: true },
      { key: "cart_checkout_title", label: "عنوان قسم بيانات الشحن", fallback: "📋 بيانات الشحن", type: "text" },
      { key: "cart_name_label", label: "الاسم بالكامل — عنوان الحقل", fallback: "الاسم بالكامل *", type: "text" },
      { key: "cart_name_placeholder", label: "الاسم بالكامل — مثال توضيحي", fallback: "مثال: أحمد محمود عبد العال", type: "text", kind: "placeholder" },
      { key: "cart_phone_label", label: "رقم الواتساب للمتابعة — عنوان الحقل", fallback: "رقم الواتساب للمتابعة *", type: "text" },
      { key: "cart_phone_placeholder", label: "رقم الواتساب — مثال توضيحي", fallback: "01xxxxxxxxx (11 رقم)", type: "text", kind: "placeholder" },
      { key: "cart_city_label", label: "المحافظة — عنوان الحقل", fallback: "المحافظة *", type: "text" },
      { key: "cart_town_label", label: "المدينة / المركز — عنوان الحقل", fallback: "المدينة / المركز *", type: "text" },
      { key: "cart_town_placeholder", label: "المدينة / المركز — مثال توضيحي", fallback: "مثال: مدينة نصر أو مركز قنا", type: "text", kind: "placeholder" },
      { key: "cart_address_label", label: "العنوان بالتفصيل — عنوان الحقل", fallback: "العنوان بالتفصيل *", type: "text" },
      { key: "cart_address_placeholder", label: "العنوان بالتفصيل — مثال توضيحي", fallback: "اسم الشارع / رقم العقار / الدور / الشقة", type: "text", kind: "placeholder" },
      { key: "cart_landmark_label", label: "علامة مميزة قريبة منك — عنوان الحقل", fallback: "علامة مميزة قريبة منك (اختياري)", type: "text" },
      { key: "cart_landmark_placeholder", label: "علامة مميزة — مثال توضيحي", fallback: "مثال: بجوار مسجد النور", type: "text", kind: "placeholder" },
      { key: "cart_payment_label", label: "💳 طريقة الدفع — عنوان الحقل", fallback: "💳 طريقة الدفع *", type: "text" },
      { key: "cart_pay_cash", label: "💵 الدفع كاش عند الاستلام", fallback: "💵 الدفع كاش عند الاستلام (موصى به)", type: "text" },
      { key: "cart_pay_transfer", label: "📲 تحويل مقدم الشحن", fallback: "📲 تحويل مقدم الشحن (اتصالات كاش / إنستا باي)", type: "text" },
      { key: "cart_pay_cash_value", label: "قيمة خيار الدفع كاش", fallback: "كاش عند الاستلام", type: "text", hint: "القيمة المحفوظة في الطلب — لا تغيّرها إلا إذا كنت متأكدًا." },
      { key: "cart_pay_transfer_value", label: "قيمة خيار التحويل المقدم", fallback: "تحويل مقدم", type: "text", hint: "القيمة المحفوظة في الطلب — لا تغيّرها إلا إذا كنت متأكدًا." },
      { key: "cart_transfer_title", label: "مقدم الشحن المطلوب تحويله الآن", fallback: "مقدم الشحن المطلوب تحويله الآن:", type: "text" },
      { key: "cart_transfer_cash_label", label: "اتصالات كاش — التسمية", fallback: "اتصالات كاش:", type: "text" },
      { key: "cart_transfer_insta_label", label: "إنستا باي — التسمية", fallback: "إنستا باي:", type: "text" },
      { key: "cart_copy_btn", label: "زر النسخ", fallback: "📋 نسخ", type: "text" },
      { key: "cart_transfer_step_2", label: "الخطوة 2", fallback: "خد اسكرين شوت لإثبات التحويل 📸", type: "text" },
      { key: "cart_transfer_step_3", label: "الخطوة 3", fallback: "اكتب رقم عملية التحويل في الخانة اللي تحت", type: "text" },
      { key: "cart_transfer_step_4", label: "الخطوة 4", fallback: "بعد ما يفتح الواتساب: أرفق الصورة في نفس الرسالة قبل ما تبعتها ✅", type: "text" },
      { key: "cart_transfer_ref_label", label: "رقم عملية التحويل — عنوان الحقل", fallback: "رقم عملية التحويل / آخر 4 أرقام *", type: "text" },
      { key: "cart_transfer_ref_placeholder", label: "رقم عملية التحويل — مثال توضيحي", fallback: "مثال: 4821", type: "text", kind: "placeholder" },
      { key: "cart_notes_label", label: "ملاحظات — عنوان الحقل", fallback: "ملاحظات (اختياري)", type: "text" },
      { key: "cart_notes_placeholder", label: "ملاحظات — مثال توضيحي", fallback: "أي طلب خاص أو تفاصيل إضافية…", type: "text", kind: "placeholder" },
      { key: "cart_agree", label: "تأكيد صحة البيانات — النص", fallback: "✍️ أؤكد أن البيانات المكتوبة صحيحة وأتحمل مسئولية أثمنة الرجوع في حال اختلفت.", type: "text", multiline: true },
      { key: "cart_submit", label: "زر تأكيد الطلب", fallback: "✅ تأكيد الطلب عبر واتساب", type: "text" },
      { key: "cart_hint", label: "نص التوجيه تحت زر التأكيد", fallback: "هينفتح واتساب برسلة جاهزة فيها كل تفاصيل أوردر — أرسلها وهنأكدلك التفاصيل هناك 💚", type: "text", multiline: true }
    ]
  }
];
