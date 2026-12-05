/* ============================================================
   تطبيق شكل الواجهة مبكرًا قبل تحميل Firestore
   ------------------------------------------------------------
   يقرأ آخر شكل محفوظ من localStorage (أو ?skin=miradN للمعاينة)
   ويضعه على <html data-mirad-skin="..."> لتقليل وميض الألوان.
   ============================================================ */
(function () {
  var DEFAULT_SKIN = "mirad1";
  var VALID = { mirad1: 1, mirad2: 1, mirad3: 1, mirad4: 1, mirad5: 1 };
  var skin = "";
  var preview = false;

  try {
    var params = new URLSearchParams(window.location.search);
    var requested = String(params.get("skin") || "").trim().toLowerCase();
    if (VALID[requested]) {
      skin = requested;
      preview = true;
    }
  } catch (e) { /* تجاهل */ }

  if (!skin) {
    try {
      skin = window.localStorage.getItem("mirad_skin_v1") || "";
    } catch (e) { /* تجاهل */ }
  }

  if (!VALID[skin]) skin = DEFAULT_SKIN;

  document.documentElement.setAttribute("data-mirad-skin", skin);
  if (preview) {
    document.documentElement.setAttribute("data-mirad-skin-preview", "1");
  }
})();
