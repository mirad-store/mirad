/* ============================================================
   تعليقات العملاء — Firebase Firestore (بدون سيرفر خلفي)
   ------------------------------------------------------------
   📌 القراءة: التعليقات المعتمدة فقط (approved = true)
   📌 الكتابة: أي زائر يضيف تعليق بقيمة approved = false
      ولا يمكنه تمرير approved = true من الواجهة.
   🛡️ الحماية: كل النصوص تُعرض بـ textContent (ضد XSS)
   ============================================================ */

import { db } from "../admin/firebase-config.js";
import {
  collection, addDoc, query, where, limit, onSnapshot, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const REVIEWS_LIMIT = 50;

const rvForm    = document.getElementById("reviewForm");
const rvName    = document.getElementById("rvName");
const rvCountry = document.getElementById("rvCountry");
const rvGov     = document.getElementById("rvGov");
const rvComment = document.getElementById("rvComment");
const rvSubmit  = document.getElementById("rvSubmit");
const rvMsgEl   = document.getElementById("rvMsg");
const rvList    = document.getElementById("liveReviews");
const rvEmpty   = document.getElementById("reviewsEmpty");

let rvBusy = false;

/* ---------- رسائل الحالة ---------- */
function setRvMsg(textKey, isError, fallback) {
  if (!rvMsgEl) return;
  const msg = (window.MIRAD_STATIC_MESSAGES && window.MIRAD_STATIC_MESSAGES[textKey]) || fallback || textKey;
  rvMsgEl.textContent = msg || "";
  rvMsgEl.classList.toggle("err", !!isError);
  rvMsgEl.classList.toggle("ok", !isError && !!msg);
}

/* ---------- عرض التعليقات بأمان (بدون HTML خام) ---------- */
function renderReviews(rows) {
  if (!rvList) return;
  rvList.textContent = "";

  if (!rows.length) {
    rvList.hidden = true;
    if (rvEmpty) {
      rvEmpty.textContent = "لا توجد تعليقات منشورة حالياً — شاركينا تجربتك!";
      rvEmpty.hidden = false;
    }
    return;
  }
  if (rvEmpty) rvEmpty.hidden = true;
  rvList.hidden = false;

  rows.forEach(function (r) {
    const card = document.createElement("div");
    card.className = "review";

    const stars = document.createElement("div");
    stars.className = "stars";
    stars.textContent = "★★★★★";
    card.appendChild(stars);

    const text = document.createElement("p");
    text.textContent = r.comment || "";
    card.appendChild(text);

    const who = document.createElement("div");
    who.className = "who";

    const av = document.createElement("span");
    av.className = "av";
    const displayName = (r.name || "؟").trim();
    av.textContent = displayName.charAt(0);
    who.appendChild(av);

    const info = document.createElement("div");
    const b = document.createElement("b");
    b.textContent = displayName;
    info.appendChild(b);

    const place = [r.governorate, r.country].filter(Boolean).join("، ");
    if (place) {
      const loc = document.createElement("span");
      loc.textContent = place;
      info.appendChild(loc);
    }

    who.appendChild(info);
    card.appendChild(who);
    rvList.appendChild(card);
  });
}

/* ---------- جلب التعليقات المعتمدة (تحديث لحظي) ---------- */
function loadReviews() {
  if (!rvList) return;

  const q = query(
    collection(db, "reviews"),
    where("approved", "==", true),
    limit(REVIEWS_LIMIT)
  );

  onSnapshot(
    q,
    function (snap) {
      const rows = [];
      snap.forEach(function (d) { rows.push(d.data()); });
      rows.sort(function (a, b) {
        const ta = a.createdAt && a.createdAt.toMillis ? a.createdAt.toMillis() : 0;
        const tb = b.createdAt && b.createdAt.toMillis ? b.createdAt.toMillis() : 0;
        return tb - ta;
      });
      renderReviews(rows);
    },
    function (err) {
      console.error("تعذر تحميل التعليقات:", err);
      if (rvList && rvList.children.length) return;
      if (rvList) rvList.hidden = true;
      if (rvEmpty) {
        rvEmpty.textContent = (window.MIRAD_STATIC_MESSAGES && window.MIRAD_STATIC_MESSAGES["review_msg_load_error"]) || "تعذر تحميل التعليقات حالياً — حاولي تحديث الصفحة.";
        rvEmpty.hidden = false;
      }
    }
  );
}

/* ---------- إرسال تعليق جديد ---------- */
if (rvForm) {
  rvForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    if (rvBusy) return;

    const name    = (rvName.value || "").trim();
    const comment = (rvComment.value || "").trim();
    const country = (rvCountry.value || "").trim();
    const gov     = (rvGov.value || "").trim();

    if (name.length < 2 || name.length > 60) {
      setRvMsg("review_msg_name_error", true, "الاسم لازم يكون من 2 إلى 60 حرف.");
      rvName.focus();
      return;
    }
    if (comment.length < 3 || comment.length > 1000) {
      setRvMsg("review_msg_comment_error", true, "التعليق لازم يكون من 3 إلى 1000 حرف.");
      rvComment.focus();
      return;
    }

    rvBusy = true;
    const originalLabel = rvSubmit.textContent;
    rvSubmit.disabled = true;
    rvSubmit.textContent = (window.MIRAD_STATIC_MESSAGES && window.MIRAD_STATIC_MESSAGES["review_msg_sending"]) || "جاري الإرسال...";
    setRvMsg("", false);

    try {
      await addDoc(collection(db, "reviews"), {
        name: name,
        comment: comment,
        country: country,
        governorate: gov,
        approved: false,
        createdAt: serverTimestamp()
      });

      rvForm.reset();
      setRvMsg("review_msg_success", false, "تسلم إيدك! تم إرسال تعليقك وهيظهر على طول بعد المراجعة 💚");
    } catch (err) {
      console.error("تعذر إرسال التعليق:", err);
      setRvMsg("review_msg_error", true, "حصلت مشكلة بسيطة في الاتصال، معلش جربي تبعتي تاني بعد ثواني 🙏");
    } finally {
      rvBusy = false;
      rvSubmit.disabled = false;
      rvSubmit.textContent = originalLabel;
    }
  });
}

/* ---------- التشغيل ---------- */
if (rvList) loadReviews();
