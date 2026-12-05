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

const elements = Array.from(document.querySelectorAll("[data-content]"));

// نحتفظ بالنص الافتراضي الموجود في الصفحة كنسخة احتياطية
elements.forEach(function (el) {
  el.dataset.contentDefault = el.textContent;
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

  // رقم الواتساب (أرقام فقط)
  const whatsapp = String(values.store_whatsapp || "").replace(/\D/g, "");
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
      const href = a.getAttribute("href") || "";
      const next = href.replace(/wa\.me\/\d+/, "wa.me/" + whatsapp);
      if (next !== href) a.setAttribute("href", next);
    });
  }

  document.dispatchEvent(new CustomEvent("mirad:settings", { detail: settings }));
}

function applyContentTexts() {
  elements.forEach(function (el) {
    const key = el.getAttribute("data-content");
    const value = contentValues[key];
    el.textContent = (typeof value === "string" && value.trim() !== "")
      ? value
      : el.dataset.contentDefault;
  });
}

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
function applyHomeSettings(data){
  const d = data || {};
  const sections = Array.isArray(d.sections) ? d.sections : [];
  const texts = Array.isArray(d.texts) ? d.texts : [];
  texts.forEach(item => {
    if (!item || !item.key) return;
    const val = String(item.value || '').trim();
    if (!val) return;
    document.querySelectorAll('[data-content="'+item.key+'"]').forEach(el => { el.textContent = val; });
  });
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

// ===== إعدادات واجهة المتجر (settings/ui) للسلادير =====
window.MIRAD_UI_SETTINGS = window.MIRAD_UI_SETTINGS || { sliderEnabled: true, sliderMs: 3500 };
onSnapshot(
  doc(db, "settings", "ui"),
  function(snap){
    const d = snap.exists() ? snap.data() : {};
    window.MIRAD_UI_SETTINGS = {
      sliderEnabled: d.sliderEnabled !== false,
      sliderMs: Math.max(1500, Number(d.sliderMs) || 3500)
    };
    document.dispatchEvent(new CustomEvent('mirad:ui-settings', { detail: window.MIRAD_UI_SETTINGS }));
  },
  function(err){ console.warn("ui settings load error:", err); }
);
