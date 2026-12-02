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
      {
        key: "shipping_fallback",
        label: "تكلفة الشحن الافتراضية (ج.م)",
        fallback: "100",
        type: "number",
        inputmode: "decimal",
        hint: "تُستخدم للمحافظات غير المسجلة في جدول أسعار الشحن."
      },
      {
        key: "shipping_free_over",
        label: "حد الشحن المجاني (0 = بدون شحن مجاني)",
        fallback: "1000",
        type: "number",
        inputmode: "decimal",
        hint: "عند تجاوز إجمالي السلة لهذا المبلغ يصبح الشحن مجانيًا."
      }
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
      { key: "home_hero_lead", label: "الوصف تحت العنوان", fallback: "تركيبات عشبية مصرية للعناية بالشعر والبشرة — نوصلها إلى جميع المحافظات.", multiline: true }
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
      { key: "home_steps_eyebrow", label: "الخطوات — النص العلوي", fallback: "سهلة وبسيطة" },
      { key: "home_steps_title", label: "الخطوات — العنوان", fallback: "روتينك البسيط مع ميراد في 3 خطوات" },
      { key: "home_steps_sub", label: "الخطوات — الوصف", fallback: "روتين سهل وبسيط، بدون تعقيد ولا خطوات طويلة — جمالك الطبيعي أسهل مما تتخيلي.", multiline: true },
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
      { key: "home_about_btn", label: "من نحن — نص الزر", fallback: "اقرأ قصتنا" }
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
      { key: "contact_form_title", label: "عنوان نموذج الرسالة", fallback: "✉️ ابعتلنا رسالة (هتوصل واتساب مباشرة)" }
    ]
  },
  {
    title: "الفوتر (يظهر في كل الصفحات)",
    fields: [
      { key: "footer_tagline", label: "وصف المتجر", fallback: "متجرك المتخصص في الأعشاب الطبيعية للعناية بالشعر والبشرة — جودة مصرية تليق بجمالك.", multiline: true },
      { key: "footer_phone", label: "رقم التواصل", fallback: "📞 01107125799" },
      { key: "footer_hours", label: "مواعيد العمل", fallback: "⏰ يومياً من 10 صباحاً حتى 10 مساءً" },
      { key: "footer_copy", label: "سطر الحقوق", fallback: "© 2026 متجر ميراد — جميع الحقوق محفوظة" }
    ]
  }
];
