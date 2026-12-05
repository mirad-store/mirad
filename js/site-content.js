/* ============================================================
   نصوص وإعدادات الموقع الديناميكية — متجر ميراد
   ------------------------------------------------------------
   يقرأ مجموعة site_content من Firestore ووثيقة settings/shipping
   ويقوم بـ:
   1) استبدال النص داخل أي عنصر عنده data-content="key".
   2) تطبيق إعدادات المتجر (رقم الواتساب / الشحن / حد الشحن المجاني).
   3) تحديث كل روابط wa.me لتستخدم رقم المتجر المحفوظ.

   - لو الوثيقة غير موجودة أو قيمتها فاضية: يفضل النص الافتراضي
     الموجود في HTML كما هو، وترجع إعدادات products.js.
   - التحديث لحظي (onSnapshot) بمجرد الحفظ من لوحة التحكم.
   ============================================================ */

import { db } from "../admin/firebase-config.js";
import {
  collection,
  doc,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
// Safe dynamic load: a missing/broken site-skin-core.js must not abort the rest of site-content.js.
let DEFAULT_SKIN_ID = "mirad1";
let computeEffectiveSkin = function (o) { return { skinId: DEFAULT_SKIN_ID, manualSkin: DEFAULT_SKIN_ID, baseSkin: DEFAULT_SKIN_ID, autoEnabled: false, nextSwitchAt: null }; };
let getSkinMeta = function () { return { id: DEFAULT_SKIN_ID, name: "ميراد 1", tagline: "", description: "" }; };
let normalizeSkinId = function (v) { const s = String(v || "").trim().toLowerCase(); return /^mirad[1-5]$/.test(s) ? s : DEFAULT_SKIN_ID; };
try {
  const __skin = await import("./site-skin-core.js");
  if (__skin.DEFAULT_SKIN_ID) DEFAULT_SKIN_ID = __skin.DEFAULT_SKIN_ID;
  if (typeof __skin.computeEffectiveSkin === "function") computeEffectiveSkin = __skin.computeEffectiveSkin;
  if (typeof __skin.getSkinMeta === "function") getSkinMeta = __skin.getSkinMeta;
  if (typeof __skin.normalizeSkinId === "function") normalizeSkinId = __skin.normalizeSkinId;
} catch (e) { console.warn("site-skin-core.js not loaded; using built-in skin fallbacks.", e); }

const elements = Array.from(document.querySelectorAll("[data-content]"));
const placeholderElements = Array.from(document.querySelectorAll("[data-content-placeholder]"));

function isFormControl(el) {
  const tag = String(el.tagName || "").toUpperCase();
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

// نحتفظ بالنص الافتراضي الموجود في الصفحة كنسخة احتياطية
elements.forEach(function (el) {
  el.dataset.contentDefault = isFormControl(el)
    ? (el.defaultValue != null ? String(el.defaultValue) : String(el.value != null ? el.value : el.textContent || ""))
    : String(el.textContent || "");
});
placeholderElements.forEach(function (el) {
  el.dataset.contentPlaceholderDefault = String(el.getAttribute("placeholder") || "");
});

let contentValues = {};
let shippingSettings = null;

function toNumber(value) {
  if (value === undefined || value === null || String(value).trim() === "") return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function applySettings() {
  const values = contentValues;
  const shipping = shippingSettings || {};
  const settings = window.MIRAD_SETTINGS || (window.MIRAD_SETTINGS = {});

  // رقم الواتساب (أرقام فقط) — أولوية القراءة: settings/edits.wa.url > site_content.store_whatsapp > الافتراضي.
  const editsWaSource = (editsSettings && editsSettings.wa && editsSettings.wa.url) || values.store_whatsapp || "";
  const whatsapp = String(editsWaSource || "").replace(/\D/g, "");
  if (whatsapp) settings.whatsapp = whatsapp;
  else delete settings.whatsapp;

  // أسعار الشحن لكل محافظة (من إعدادات اللوحة أولاً، مع fallback لملف المنتجات)
  const prices = shipping.prices && typeof shipping.prices === "object"
    ? shipping.prices
    : {};
  settings.shippingPrices = prices;

  // تكلفة الشحن الافتراضية
  const shippingFallback = toNumber(shipping.fallback);
  const contentFallback = toNumber(values.shipping_fallback);
  if (shippingFallback !== null) settings.shippingFallback = shippingFallback;
  else if (contentFallback !== null) settings.shippingFallback = contentFallback;
  else delete settings.shippingFallback;

  // حد الشحن المجاني
  const freeOver = toNumber(shipping.freeOver);
  const contentFreeOver = toNumber(values.shipping_free_over);
  if (freeOver !== null) settings.freeOver = freeOver;
  else if (contentFreeOver !== null) settings.freeOver = contentFreeOver;
  else delete settings.freeOver;

  // تفعيل/إيقاف حد الشحن المجاني
  settings.freeOverEnabled = shipping.freeOverEnabled !== false;

  // اسم المتجر (إذا ضُبط من لوحة التحكم)
  const storeName = String(values.store_name || "").trim();
  if (storeName) settings.storeName = storeName;

  // شعار المتجر القصير (إذا ضُبط من لوحة التحكم)
  const storeTagline = String(values.store_tagline || "").trim();
  if (storeTagline) settings.storeTagline = storeTagline;

  // تحديث كل روابط واتساب الموجودة في الصفحة (حتى الروابط الثابتة)
  if (whatsapp) {
    document.querySelectorAll('a[href*="wa.me/"]').forEach(function (a) {
      // Priority: an explicit settings/edits wa.url on .wa-float wins over store_whatsapp.
      if (a.classList.contains("wa-float") && editsWaUrlActive()) return;
      const href = a.getAttribute("href") || "";
      const next = href.replace(/wa\.me\/\d+/, "wa.me/" + whatsapp);
      if (next !== href) a.setAttribute("href", next);
    });
  }

  document.dispatchEvent(new CustomEvent("mirad:settings", { detail: settings }));

  // Re-apply settings/edits on top of the store_whatsapp rewrite (single source of truth precedence).
  applyEditsUi();
}

function setElementValue(el, value) {
  const tag = String(el.tagName || "").toUpperCase();
  const next = String(value == null ? "" : value);
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
    el.value = next;
  } else {
    el.textContent = next;
  }
}

function resolveContentValue(key, el, isPlaceholder) {
  const state = editsState();
  const item = (state && state.map) ? state.map[key] : null;
  const editsValue = item ? String(item.value == null ? "" : item.value).trim() : "";
  const contentValue = String(contentValues[key] == null ? "" : contentValues[key]).trim();
  const raw = editsValue || contentValue;
  const fallback = isPlaceholder
    ? (el.dataset.contentPlaceholderDefault != null ? String(el.dataset.contentPlaceholderDefault) : String(el.getAttribute("placeholder") || ""))
    : (el.dataset.contentDefault != null ? String(el.dataset.contentDefault) : "");
  let value = raw ? raw : fallback;
  if (!raw && homeTextsValues[key]) value = String(homeTextsValues[key]);
  return String(value == null ? "" : value);
}

function applyContentTexts() {
  elements.forEach(function (el) {
    const key = el.getAttribute("data-content");
    const value = resolveContentValue(key, el, false);
    setElementValue(el, value);
  });
  placeholderElements.forEach(function (el) {
    const key = el.getAttribute("data-content-placeholder");
    const value = resolveContentValue(key, el, true);
    el.setAttribute("placeholder", value);
  });
  // توافق خلفي: نصوص settings/home القديمة تُطبّق فقط لو لا توجد قيمة أحدث في site_content
  if (Object.keys(homeTextsValues).length) {
    elements.forEach(function (el) {
      const key = el.getAttribute("data-content");
      if (contentValues[key]) return;
      const legacy = homeTextsValues[key];
      if (typeof legacy === "string" && legacy.trim()) setElementValue(el, legacy);
    });
  }
  applyEditsOverrides();
}

window.applyContentTexts = applyContentTexts;

onSnapshot(
  collection(db, "site_content"),
  function (snap) {
    contentValues = {};
    snap.forEach(function (d) {
      const v = d.data().value;
      if (typeof v === "string") contentValues[d.id] = v;
    });

    applyContentTexts();
    applySettings();
  },
  function (err) {
    console.warn("تعذر تحميل نصوص الموقع:", err);
  }
);

// إعدادات الشحن المحفوظة من لوحة التحكم
onSnapshot(
  doc(db, "settings", "shipping"),
  function (snap) {
    shippingSettings = snap.exists() ? snap.data() : null;
    applySettings();
  },
  function (err) {
    console.warn("تعذر تحميل إعدادات الشحن:", err);
  }
);


// ===== إعدادات الصفحة الرئيسية (settings/home) =====
const HOME_SECTION_SELECTORS = {
  hero: '.hero',
  manifesto: '.manifesto, .manifesto-section',
  products: '#products, .products-section, [data-home-section="products"]',
  bundles: '[data-bundles-section], #bundles',
  steps: '.steps, [data-home-section="steps"]',
  banner: '.banner, [data-home-section="banner"]',
  reviews: '.reviews, [data-home-section="reviews"]',
  guarantee: '.guarantee, [data-home-section="guarantee"]',
  about: '.about, [data-home-section="about"]',
  newsletter: '.newsletter, [data-home-section="newsletter"]'
};
let homeTextsValues = {};

function applyHomeSettings(data){
  const d = data || {};
  const sections = Array.isArray(d.sections) ? d.sections : [];
  // نصوص الصفحة الرئيسية تُدار الآن من قسم «تعديلات» (site_content + settings/edits).
  // نحتفظ بالقيم القديمة في settings/home.texts كاحتياطي للتوافق الخلفي فقط.
  homeTextsValues = {};
  (Array.isArray(d.texts) ? d.texts : []).forEach(function (item) {
    if (item && item.key) homeTextsValues[item.key] = String(item.value || "");
  });
  applyContentTexts();
  const ordered = sections.slice().sort((a,b)=>(Number(a.order)||0)-(Number(b.order)||0));
  ordered.forEach((s, index) => {
    const sel = HOME_SECTION_SELECTORS[s.id];
    if (!sel) return;
    document.querySelectorAll(sel).forEach(el => {
      el.style.display = (s.enabled === false) ? 'none' : '';
      el.style.order = String(index+1);
    });
  });
  if (ordered.length) {
    const main = document.querySelector('main');
    if (main) { main.style.display = 'flex'; main.style.flexDirection = 'column'; main.style.gap = main.style.gap || '0'; }
  }
}
onSnapshot(
  doc(db, "settings", "home"),
  function(snap){ applyHomeSettings(snap.exists() ? snap.data() : null); },
  function(err){ console.warn("home settings load error:", err); }
);

// ===== الرسائل الثابتة (settings/messages) =====
window.MIRAD_STATIC_MESSAGES = window.MIRAD_STATIC_MESSAGES || {};
function applyStaticMessages(data){
  const list = Array.isArray(data && data.list) ? data.list : [];
  const map = {};
  list.forEach(m => { if(m && m.id && m.enabled !== false) map[m.id] = String(m.text || ''); });
  window.MIRAD_STATIC_MESSAGES = map;
  document.dispatchEvent(new CustomEvent('mirad:static-messages', { detail: map }));
}
onSnapshot(
  doc(db, "settings", "messages"),
  function(snap){ applyStaticMessages(snap.exists() ? snap.data() : null); },
  function(err){ console.warn("static messages load error:", err); }
);

// ===== إعدادات واجهة المتجر (settings/ui): السلايدر + شكل الواجهة =====
window.MIRAD_UI_SETTINGS = window.MIRAD_UI_SETTINGS || { sliderEnabled: true, sliderMs: 3500 };

const SKIN_STORAGE_KEY = "mirad_skin_v1";
const rawPreviewSkin = (function () {
  try { return new URLSearchParams(location.search).get("skin"); } catch (e) { return null; }
})();
const previewSkinId = rawPreviewSkin && /^mirad[1-5]$/i.test(String(rawPreviewSkin).trim())
  ? normalizeSkinId(rawPreviewSkin)
  : null;
const isSkinPreview = !!previewSkinId;

let activeSkinSettings = {
  skin: readStoredSkin() || DEFAULT_SKIN_ID,
  autoSkinEnabled: false,
  autoSkinAnchorAt: null,
  autoSkinBase: null,
  skinUpdatedAt: null
};
let skinSwitchTimer = null;
let skinPreviewBadgeShown = false;

function readStoredSkin() {
  try {
    const value = localStorage.getItem(SKIN_STORAGE_KEY);
    return value ? normalizeSkinId(value) : null;
  } catch (e) {
    return null;
  }
}

function showSkinPreviewBadge(skinId) {
  if (skinPreviewBadgeShown || !document.body) return;
  skinPreviewBadgeShown = true;
  const meta = getSkinMeta(skinId);
  const badge = document.createElement("div");
  badge.id = "skinPreviewBadge";
  badge.className = "skin-preview-badge";

  const label = document.createElement("span");
  label.textContent = "👁️ معاينة " + meta.name + " — لم يتم حفظ هذا الشكل";
  badge.appendChild(label);

  const link = document.createElement("a");
  try {
    const url = new URL(location.href);
    url.searchParams.delete("skin");
    link.href = url.toString();
  } catch (e) {
    link.href = location.pathname;
  }
  link.textContent = "عودة للشكل المحفوظ";
  badge.appendChild(link);

  document.body.appendChild(badge);
}

function applySkin(skinId, detail) {
  const id = normalizeSkinId(skinId);
  const root = document.documentElement;
  if (root.getAttribute("data-mirad-skin") !== id) {
    root.setAttribute("data-mirad-skin", id);
  }
  if (!isSkinPreview) {
    try { localStorage.setItem(SKIN_STORAGE_KEY, id); } catch (e) { /* تجاهل */ }
  }
  window.MIRAD_SKIN = id;
  document.dispatchEvent(new CustomEvent("mirad:skin", {
    detail: Object.assign({ skin: id, preview: isSkinPreview }, detail || {})
  }));
  if (isSkinPreview) showSkinPreviewBadge(id);
}

function applyCurrentSkin(source) {
  const state = computeEffectiveSkin(Object.assign({}, activeSkinSettings, { now: new Date() }));
  applySkin(state.skinId, {
    autoEnabled: state.autoEnabled,
    nextSwitchAt: state.nextSwitchAt ? state.nextSwitchAt.toISOString() : null,
    source: source || "settings"
  });
  scheduleSkinSwitch(state);
  return state;
}

function scheduleSkinSwitch(state) {
  if (skinSwitchTimer) {
    clearTimeout(skinSwitchTimer);
    skinSwitchTimer = null;
  }
  if (isSkinPreview || !state || !state.autoEnabled || !state.nextSwitchAt) return;
  const delay = Math.max(1500, state.nextSwitchAt.getTime() - Date.now() + 1000);
  skinSwitchTimer = setTimeout(function () {
    applyCurrentSkin("weekly-schedule");
  }, delay);
}

function applyUiSettings(data) {
  const d = data || {};
  const sliderEnabled = d.sliderEnabled !== false;
  const sliderMs = Math.max(1500, Number(d.sliderMs) || 3500);

  activeSkinSettings = {
    skin: normalizeSkinId(d.skin || readStoredSkin()),
    autoSkinEnabled: d.autoSkinEnabled === true,
    autoSkinAnchorAt: d.autoSkinAnchorAt || null,
    autoSkinBase: d.autoSkinBase || null,
    skinUpdatedAt: d.skinUpdatedAt || null
  };

  const state = computeEffectiveSkin(Object.assign({}, activeSkinSettings, { now: new Date() }));
  if (!isSkinPreview) applyCurrentSkin("firestore");
  else scheduleSkinSwitch(null);

  window.MIRAD_UI_SETTINGS = {
    sliderEnabled: sliderEnabled,
    sliderMs: sliderMs,
    skin: isSkinPreview ? previewSkinId : state.skinId,
    autoSkinEnabled: state.autoEnabled,
    nextSkinSwitchAt: state.nextSwitchAt ? state.nextSwitchAt.toISOString() : null
  };
  document.dispatchEvent(new CustomEvent('mirad:ui-settings', { detail: window.MIRAD_UI_SETTINGS }));
}

// تطبيق فوري قبل وصول Firestore: معاينة ?skin= أو آخر شكل محفوظ محليًا
if (isSkinPreview) {
  applySkin(previewSkinId, { preview: true, source: "preview" });
} else {
  applySkin(readStoredSkin() || DEFAULT_SKIN_ID, { source: "boot" });
}

onSnapshot(
  doc(db, "settings", "ui"),
  function(snap){
    applyUiSettings(snap.exists() ? snap.data() : null);
  },
  function(err){
    console.warn("ui settings load error:", err);
    if (!isSkinPreview) {
      activeSkinSettings.skin = readStoredSkin() || DEFAULT_SKIN_ID;
      applyCurrentSkin("fallback");
    }
  }
);

// إعادة الحساب عند رجوع التبويب للواجهة أو تغيّر اليوم أثناء بقاء الصفحة مفتوحة
document.addEventListener("visibilitychange", function () {
  if (document.visibilityState === "visible" && !isSkinPreview) {
    applyCurrentSkin("visibility");
  }
});
window.addEventListener("focus", function () {
  if (!isSkinPreview) applyCurrentSkin("focus");
});
window.addEventListener("pageshow", function (event) {
  if (!isSkinPreview && event.persisted) applyCurrentSkin("pageshow");
});

// ===== «تعديلات» (settings/edits): واتساب + السلة + صورة السدر + عناصر مخصصة =====
let editsSettings = null;

const EDITS_ASSET_ROOT = location.pathname.includes("/products/") ? "../" : "";

function resolveEditsAsset(url) {
  const src = String(url || "").trim();
  if (!src) return "";
  if (/^(https?:)?\/\//i.test(src) || /^data:/i.test(src)) return src;
  return EDITS_ASSET_ROOT + src.replace(/^(\.\.\/|\.\/|\/)+/, "");
}

function editsState() {
  const d = editsSettings || {};
  const map = {};
  (Array.isArray(d.items) ? d.items : []).forEach(function (item) {
    if (item && item.key) map[item.key] = item;
  });
  const header = d.headerImage || {};
  if (header.url || header.hidden) {
    map.home_hero_image = {
      key: "home_hero_image",
      type: "image",
      value: header.url || "",
      hidden: header.hidden === true
    };
  }
  return {
    map: map,
    hidden: new Set(Array.isArray(d.hidden) ? d.hidden : [])
  };
}

function applyEditsOverrides() {
  const state = editsState();

  document.querySelectorAll("[data-content]").forEach(function (el) {
    const key = el.getAttribute("data-content");
    const item = state.map[key];
    const isHidden = state.hidden.has(key) || !!(item && item.hidden === true);
    el.style.display = isHidden ? "none" : "";
    if (item && !isHidden && item.type !== "image") {
      const value = String(item.value || "").trim();
      setElementValue(el, value ? value : (el.dataset.contentDefault || ""));
    }
  });

  document.querySelectorAll("[data-content-placeholder]").forEach(function (el) {
    const key = el.getAttribute("data-content-placeholder");
    const item = state.map[key];
    const isHidden = state.hidden.has(key) || !!(item && item.hidden === true);
    el.style.display = isHidden ? "none" : "";
    if (item && !isHidden && item.type !== "image") {
      const value = String(item.value || "").trim();
      if (value) el.setAttribute("placeholder", value);
    }
  });

  document.querySelectorAll("[data-edit-image]").forEach(function (el) {
    const key = el.getAttribute("data-edit-image");
    const item = state.map[key];
    const isHidden = state.hidden.has(key) || !!(item && item.hidden === true);
    if (el.dataset.editImageDefault === undefined) {
      el.dataset.editImageDefault = el.getAttribute("src") || "";
    }
    el.style.display = isHidden ? "none" : "";
    const src = item && item.type === "image" ? resolveEditsAsset(item.value) : "";
    el.setAttribute("src", src || el.dataset.editImageDefault || "");
    document.querySelectorAll('[data-edit-image-wrap="' + key + '"]').forEach(function (wrap) {
      wrap.style.display = isHidden ? "none" : "";
    });
  });
}

// True when settings/edits.wa.url is set for .wa-float; then it takes precedence over store_whatsapp.
function editsWaUrlActive() {
  const wa = (editsSettings && editsSettings.wa) || {};
  return String(wa.url || "").trim() !== "";
}

function applyEditsUi() {
  const d = editsSettings || {};
  const wa = d.wa || {};
  const cart = d.cart || {};

  if (document.body) {
    document.body.classList.toggle("mirad-hide-wa", wa.enabled === false);
    document.body.classList.toggle("mirad-hide-cart", cart.enabled === false);
  }

  document.querySelectorAll(".wa-float").forEach(function (el) {
    if (el.dataset.waDefaultHtml === undefined) el.dataset.waDefaultHtml = el.innerHTML;
    if (el.dataset.waDefaultHref === undefined) el.dataset.waDefaultHref = el.getAttribute("href") || "";
    if (el.dataset.waDefaultLabel === undefined) el.dataset.waDefaultLabel = el.getAttribute("aria-label") || "تواصل واتساب";
    const logo = resolveEditsAsset(wa.logo);
    if (logo) {
      Array.from(el.childNodes).forEach(function (n) { el.removeChild(n); });
      const img = document.createElement("img");
      img.src = logo;
      img.alt = String(wa.label || "واتساب");
      el.appendChild(img);
    } else if (el.dataset.waDefaultHtml) {
      el.innerHTML = el.dataset.waDefaultHtml;
    }
    const label = String(wa.label || "").trim();
    el.setAttribute("aria-label", label || el.dataset.waDefaultLabel);
    // Link precedence: custom settings/edits wa.url > store_whatsapp rewrite > original HTML href.
    const url = String(wa.url || "").trim();
    if (url) {
      el.setAttribute("href", url);
    } else {
      const base = el.dataset.waDefaultHref || "";
      const num = (window.MIRAD_SETTINGS && window.MIRAD_SETTINGS.whatsapp) || "";
      const restored = (num && /wa\.me\/\d+/.test(base))
        ? base.replace(/wa\.me\/\d+/, "wa.me/" + num)
        : base;
      el.setAttribute("href", restored);
    }
  });

  document.querySelectorAll(".cart-btn").forEach(function (el) {
    let icon = el.querySelector(".mirad-cart-icon");
    if (!icon) {
      icon = document.createElement("span");
      icon.className = "mirad-cart-icon";
      const count = el.querySelector(".cart-count");
      let text = "";
      Array.from(el.childNodes).forEach(function (n) {
        if (n.nodeType === 3) { text += n.textContent; el.removeChild(n); }
      });
      icon.textContent = text.trim() || "🛒";
      el.insertBefore(icon, count || el.firstChild);
    }
    // Remember original default icon once for fallback restore when logo removed.
    if (el.dataset.cartDefaultIcon === undefined) {
      el.dataset.cartDefaultIcon = icon.textContent.trim() || "🛒";
    }
    const logo = resolveEditsAsset(cart.logo);
    if (logo) {
      Array.from(icon.childNodes).forEach(function (n) { icon.removeChild(n); });
      const img = document.createElement("img");
      img.src = logo;
      img.alt = "السلة";
      icon.appendChild(img);
    } else {
      icon.textContent = el.dataset.cartDefaultIcon || "🛒";
    }
  });
}

onSnapshot(
  doc(db, "settings", "edits"),
  function (snap) {
    editsSettings = snap.exists() ? snap.data() : null;
    applyContentTexts();
    applyEditsUi();
  },
  function (err) {
    console.warn("تعذر تحميل إعدادات التعديلات:", err);
  }
);
