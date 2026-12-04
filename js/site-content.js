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
