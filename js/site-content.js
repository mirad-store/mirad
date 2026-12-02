/* ============================================================
   نصوص وإعدادات الموقع الديناميكية — متجر ميراد
   ------------------------------------------------------------
   يقرأ مجموعة site_content من Firestore ويقوم بـ:
   1) استبدال النص داخل أي عنصر عنده data-content="key".
   2) تطبيق إعدادات المتجر (رقم الواتساب / الشحن) على الموقع.
   3) تحديث كل روابط wa.me لتستخدم رقم المتجر المحفوظ.

   - لو الوثيقة غير موجودة أو قيمتها فاضية: يفضل النص الافتراضي
     الموجود في HTML كما هو، وترجع إعدادات products.js.
   - التحديث لحظي (onSnapshot) بمجرد الحفظ من لوحة التحكم.
   ============================================================ */

import { db } from "../admin/firebase-config.js";
import { collection, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const elements = Array.from(document.querySelectorAll("[data-content]"));

// نحتفظ بالنص الافتراضي الموجود في الصفحة كنسخة احتياطية
elements.forEach(function (el) {
  el.dataset.contentDefault = el.textContent;
});

function toNumber(value) {
  if (value === undefined || value === null || String(value).trim() === "") return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function applySettings(values) {
  const settings = window.MIRAD_SETTINGS || (window.MIRAD_SETTINGS = {});

  // رقم الواتساب (أرقام فقط)
  const whatsapp = String(values.store_whatsapp || "").replace(/\D/g, "");
  if (whatsapp) settings.whatsapp = whatsapp;
  else delete settings.whatsapp;

  // تكلفة الشحن الافتراضية
  const shippingFallback = toNumber(values.shipping_fallback);
  if (shippingFallback !== null) settings.shippingFallback = shippingFallback;
  else delete settings.shippingFallback;

  // حد الشحن المجاني
  const freeOver = toNumber(values.shipping_free_over);
  if (freeOver !== null) settings.freeOver = freeOver;
  else delete settings.freeOver;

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

onSnapshot(
  collection(db, "site_content"),
  function (snap) {
    const values = {};
    snap.forEach(function (d) {
      const v = d.data().value;
      if (typeof v === "string") values[d.id] = v;
    });

    // تطبيق النصوص القابلة للتعديل
    elements.forEach(function (el) {
      const key = el.getAttribute("data-content");
      const value = values[key];
      el.textContent = (typeof value === "string" && value.trim() !== "")
        ? value
        : el.dataset.contentDefault;
    });

    // تطبيق إعدادات المتجر (واتساب / شحن)
    applySettings(values);
  },
  function (err) {
    console.warn("تعذر تحميل نصوص الموقع:", err);
  }
);
