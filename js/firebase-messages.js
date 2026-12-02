/* ============================================================
   رسائل التواصل — Firebase Firestore (بدون سيرفر خلفي)
   ------------------------------------------------------------
   📌 أي زائر يبعت رسالة تُحفظ في collection "messages"
      بقيمة read = false.
   📌 الأدمن فقط يقرأها من لوحة التحكم (قواعد Firestore).
   ============================================================ */

import { db } from "../admin/firebase-config.js";
import { collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

window.saveContactMessage = async function (data) {
  try {
    await addDoc(collection(db, "messages"), {
      name: String(data && data.name ? data.name : "").trim().slice(0, 60),
      message: String(data && data.message ? data.message : "").trim().slice(0, 2000),
      read: false,
      createdAt: serverTimestamp()
    });
    return true;
  } catch (err) {
    console.error("تعذر حفظ الرسالة:", err);
    return false;
  }
};
