/* ============================================================
   نواة نظام أشكال الواجهة — متجر ميراد
   ------------------------------------------------------------
   • تعريف الأشكال الخمسة وترتيب التبديل الدوري.
   • حساب موعد الخميس 00:00 بتوقيت القاهرة بدقة (بدون التأثر
     بتوقيت جهاز الزائر أو فروق التوقيت الصيفي).
   • حساب الشكل الفعلي من نقطة بداية محفوظة + عدد الأسابيع.
   • ضمان عدم تكرار «ميراد 1» بعد أي تبديل، وعدم تكرار نفس
     الشكل مرتين متتاليتين:
       1 ← 2 ← 3 ← 4 ← 5 ← 2 ← 3 ← 4 ← 5 ← 2 ...
   ============================================================ */

export const SKIN_TIMEZONE = "Africa/Cairo";
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export const SKINS = [
  {
    id: "mirad1",
    name: "ميراد 1",
    tagline: "الكلاسيكي الدافئ",
    description: "أخضر الغابات العميق من اللوجو مع محايدات فاتحة نظيفة، كروت ناعمة وصور كبيرة."
  },
  {
    id: "mirad2",
    name: "ميراد 2",
    tagline: "البطاقة الهرمية المتوازنة",
    description: "خلفية نعناعية فاتحة وزوايا دائرية واسعة: وضوح الصورة، ثم الاسم والتقييم والسعر والوزن والوصف مع زر إضافة واضح للسلة."
  },
  {
    id: "mirad3",
    name: "ميراد 3",
    tagline: "متعدد الخيارات والسعر الفوري",
    description: "أخضر متوسط العمق بحدود أوضح: إبراز الأوزان والخيارات والسعر وحالة التوفر مع إضافة سريعة للسلة."
  },
  {
    id: "mirad4",
    name: "ميراد 4",
    tagline: "التفاصيل والفوائد وطريقة الاستخدام",
    description: "أخضر تحريري هادئ بخطوط دقيقة: طابع فاخر يبرز الفوائد وخطوات الاستخدام ومعرض الصور وزر الشراء."
  },
  {
    id: "mirad5",
    name: "ميراد 5",
    tagline: "العرض الأفقي والكتالوج المنظّم",
    description: "هيدر أخضر غاباتي داكن وكروت أفقية: سلايدر صور واضح، شارات مميزات ووزن، سعر وأزرار شراء وواتساب."
  }
];

export const SKIN_IDS = SKINS.map(function (skin) { return skin.id; });
export const DEFAULT_SKIN_ID = "mirad1";

const SKIN_BY_ID = new Map(SKINS.map(function (skin) { return [skin.id, skin]; }));

export function normalizeSkinId(value) {
  const id = String(value == null ? "" : value).trim().toLowerCase();
  return SKIN_BY_ID.has(id) ? id : DEFAULT_SKIN_ID;
}

export function getSkinMeta(value) {
  return SKIN_BY_ID.get(normalizeSkinId(value)) || SKINS[0];
}

/* ترتيب لا يعيد «ميراد 1» أبدًا بعد بدء الدورة:
   1 -> 2 -> 3 -> 4 -> 5 -> 2 -> 3 -> 4 -> 5 -> 2 ... */
export function advanceSkin(value, steps) {
  let index = SKIN_IDS.indexOf(normalizeSkinId(value));
  let remaining = Math.max(0, Math.floor(Number(steps) || 0));
  while (remaining > 0) {
    index = index === 0 ? 1 : (index === SKIN_IDS.length - 1 ? 1 : index + 1);
    remaining -= 1;
  }
  return SKIN_IDS[index];
}

export function nextSkinId(value) {
  return advanceSkin(value, 1);
}

/* ---------- أدوات وقت منطقة القاهرة ---------- */
const WEEKDAY_INDEX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

function zonedParts(date, timeZone) {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone: timeZone || SKIN_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    weekday: "short",
    hourCycle: "h23"
  });
  const out = {};
  dtf.formatToParts(date).forEach(function (part) {
    if (part.type !== "literal") out[part.type] = part.value;
  });
  return {
    year: Number(out.year),
    month: Number(out.month),
    day: Number(out.day),
    hour: Number(out.hour),
    minute: Number(out.minute),
    second: Number(out.second),
    weekday: out.weekday
  };
}

function timeZoneOffsetMs(date, timeZone) {
  const p = zonedParts(date, timeZone);
  const asUTC = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUTC - date.getTime();
}

export function zonedTimeToUtc(year, month, day, hour, minute, timeZone) {
  const tz = timeZone || SKIN_TIMEZONE;
  const wallClock = Date.UTC(year, month - 1, day, hour || 0, minute || 0, 0, 0);
  let utc = wallClock;
  for (let i = 0; i < 3; i += 1) {
    const offset = timeZoneOffsetMs(new Date(utc), tz);
    const next = wallClock - offset;
    if (next === utc) break;
    utc = next;
  }
  return new Date(utc);
}

export function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
  if (typeof value.toDate === "function") {
    const d = value.toDate();
    return d instanceof Date && !isNaN(d.getTime()) ? d : null;
  }
  if (typeof value === "object" && typeof value.seconds === "number") {
    return new Date(value.seconds * 1000);
  }
  if (typeof value === "number") {
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(String(value));
  return isNaN(d.getTime()) ? null : d;
}

/* أحدث خميس 00:00 (بتوقيت القاهرة) قبل أو يساوي اللحظة الحالية */
export function mostRecentThursday(now, timeZone) {
  const tz = timeZone || SKIN_TIMEZONE;
  const date = toDate(now) || new Date();
  const p = zonedParts(date, tz);
  const weekday = WEEKDAY_INDEX[p.weekday];
  const dayIndex = Number.isFinite(weekday) ? weekday : date.getDay();
  const diff = (dayIndex - 4 + 7) % 7;
  const base = new Date(Date.UTC(p.year, p.month - 1, p.day));
  base.setUTCDate(base.getUTCDate() - diff);
  return zonedTimeToUtc(base.getUTCFullYear(), base.getUTCMonth() + 1, base.getUTCDate(), 0, 0, tz);
}

/* خميس 00:00 القادم (بتوقيت القاهرة) بعد اللحظة الحالية */
export function nextThursdayMidnight(now, timeZone) {
  const tz = timeZone || SKIN_TIMEZONE;
  const recent = mostRecentThursday(now, tz);
  const p = zonedParts(recent, tz);
  const base = new Date(Date.UTC(p.year, p.month - 1, p.day));
  base.setUTCDate(base.getUTCDate() + 7);
  return zonedTimeToUtc(base.getUTCFullYear(), base.getUTCMonth() + 1, base.getUTCDate(), 0, 0, tz);
}

/* عدد أسابيع الخميس بين تاريخين (اعتمادًا على التواريخ الميلادية، لا الساعات) */
export function weeksBetweenThursdays(anchor, target, timeZone) {
  const tz = timeZone || SKIN_TIMEZONE;
  const a = toDate(anchor);
  const b = toDate(target);
  if (!a || !b) return 0;
  const pa = zonedParts(a, tz);
  const pb = zonedParts(b, tz);
  const aDay = Date.UTC(pa.year, pa.month - 1, pa.day);
  const bDay = Date.UTC(pb.year, pb.month - 1, pb.day);
  return Math.max(0, Math.round((bDay - aDay) / WEEK_MS));
}

/* ---------- حساب الشكل الفعلي ---------- */
export function computeEffectiveSkin(options) {
  const opts = options || {};
  const now = toDate(opts.now) || new Date();
  const timeZone = opts.timeZone || SKIN_TIMEZONE;
  const manualSkin = normalizeSkinId(opts.skin);
  const autoEnabled = opts.autoSkinEnabled === true;

  if (!autoEnabled) {
    return {
      skinId: manualSkin,
      manualSkin: manualSkin,
      baseSkin: manualSkin,
      autoEnabled: false,
      steps: 0,
      anchorAt: null,
      boundaryAt: null,
      nextSwitchAt: null
    };
  }

  const baseSkin = normalizeSkinId(opts.autoSkinBase || manualSkin);
  let anchorAt = toDate(opts.autoSkinAnchorAt);
  if (!anchorAt) {
    const updatedAt = toDate(opts.skinUpdatedAt);
    anchorAt = updatedAt ? mostRecentThursday(updatedAt, timeZone) : mostRecentThursday(now, timeZone);
  }
  anchorAt = mostRecentThursday(anchorAt, timeZone);
  const boundaryAt = mostRecentThursday(now, timeZone);
  const steps = weeksBetweenThursdays(anchorAt, boundaryAt, timeZone);

  return {
    skinId: advanceSkin(baseSkin, steps),
    manualSkin: manualSkin,
    baseSkin: baseSkin,
    autoEnabled: true,
    steps: steps,
    anchorAt: anchorAt,
    boundaryAt: boundaryAt,
    nextSwitchAt: nextThursdayMidnight(now, timeZone)
  };
}

/* ---------- تنسيق للعرض في لوحة التحكم ---------- */
export function formatSkinDateTime(value) {
  const date = toDate(value);
  if (!date) return "—";
  try {
    return new Intl.DateTimeFormat("ar-EG", {
      timeZone: SKIN_TIMEZONE,
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }).format(date);
  } catch (err) {
    return date.toLocaleString("ar-EG");
  }
}

export function msUntil(value, now) {
  const date = toDate(value);
  if (!date) return 0;
  const current = toDate(now) || new Date();
  return Math.max(0, date.getTime() - current.getTime());
}
