/* ================= منطق الموقع — ميراد ================= */

const CART_KEY    = "mirad_cart_v1";
const money       = n => (Number(n) || 0).toLocaleString("en-US") + " ج.م";
const catName     = id => (CATEGORIES.find(c => c.id === id) || {}).name || "";
const getProduct  = id => PRODUCTS.find(p => p.id === id);
const esc         = s => String(s == null ? "" : s).replace(/[&<>"']/g, ch => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[ch]));

/* ---------- الأوزان / الأحجام ----------
   يدعم البنية الجديدة weights [{ label, price, oldPrice, stock? }]
   مع التوافق مع variants القديمة [{ size, price }]. */
function normalizeWeight(w) {
  if (!w || typeof w !== "object") return null;
  const label = String(w.label ?? w.size ?? "").trim();
  const priceRaw = w.price;
  const price = Number(priceRaw);
  if (!label || priceRaw === "" || priceRaw == null || !Number.isFinite(price) || price < 0) return null;

  const oldRaw = w.oldPrice;
  const oldPrice = oldRaw === "" || oldRaw == null ? null : Number(oldRaw);
  const stockRaw = w.stock;
  const stock = stockRaw === "" || stockRaw == null ? null : Number(stockRaw);
  return {
    label,
    price,
    oldPrice: Number.isFinite(oldPrice) && oldPrice >= 0 ? oldPrice : null,
    stock: Number.isFinite(stock) && stock >= 0 ? Math.floor(stock) : null
  };
}

function getWeights(p) {
  if (!p) return [];
  if (Array.isArray(p.weights)) return p.weights.map(normalizeWeight).filter(Boolean);
  if (Array.isArray(p.variants)) {
    return p.variants
      .map(v => normalizeWeight({ label: v.size, price: v.price, oldPrice: v.oldPrice }))
      .filter(Boolean);
  }
  return [];
}

const minPrice    = p => {
  const ws = getWeights(p);
  return ws.length ? Math.min(...ws.map(w => w.price)) : (Number(p.price) || 0);
};
const maxPrice    = p => {
  const ws = getWeights(p);
  return ws.length ? Math.max(...ws.map(w => w.price)) : (Number(p.price) || 0);
};
const miradSettings = () => window.MIRAD_SETTINGS || {};
const storeWhatsapp = () => String(miradSettings().whatsapp || STORE.whatsapp).replace(/\D/g, "");
const waLink      = txt => `https://wa.me/${storeWhatsapp()}?text=${encodeURIComponent(txt)}`;
const ROOT        = location.pathname.includes("/products/") ? "../" : "";

/* ---------- المحافظات والشحن ---------- */
const GOVERNORATES = [
  "القليوبية", "القاهرة", "الجيزة", "الإسكندرية",
  "الشرقية", "الدقهلية", "الغربية", "المنوفية", "البحيرة", "كفر الشيخ",
  "دمياط", "بورسعيد", "الإسماعيلية", "السويس", "الفيوم", "بنى سويف",
  "المنيا", "أسيوط", "سوهاج", "قنا", "الأقصر", "الأسوان",
  "البحر الأحمر", "مطروح", "شمال سيناء", "جنوب سيناء", "الوادي الجديد",
];

function shippingPriceMap() {
  const custom = miradSettings().shippingPrices;
  return Object.assign({}, SHIPPING_PRICES, custom && typeof custom === "object" ? custom : {});
}

function freeOverEnabled() {
  return miradSettings().freeOverEnabled !== false;
}

function freeOverLimit() {
  const value = Number(miradSettings().freeOver);
  return Number.isFinite(value) ? value : SHIPPING.freeOver;
}

function shippingFor(city, subtotal, options) {
  const opts = options || {};
  // شحن مجاني بسبب باكدج أو كود خصم
  if (opts.freeShipping) return 0;

  const freeOver = freeOverLimit();
  if (freeOverEnabled() && freeOver > 0 && subtotal >= freeOver) return 0;

  const fallback = Number(miradSettings().shippingFallback);
  const prices = shippingPriceMap();
  return prices[city] ?? (Number.isFinite(fallback) ? fallback : SHIPPING.fallback);
}

/* ---------- الباكدجات ---------- */
const getBundle = id => (window.MIRAD_BUNDLES || []).find(b => b.id === id);
const activeBundles = () => (window.MIRAD_BUNDLES || []).filter(b => b.active !== false);

function bundleContentsText(bundle) {
  const contents = bundle && Array.isArray(bundle.contents) ? bundle.contents : [];
  return contents.map(c => {
    const name = String(c.name || "").trim();
    const weight = String(c.weight || c.size || "").trim();
    const qty = Number(c.qty) || 1;
    return [name, weight].filter(Boolean).join(" ") + (qty > 1 ? ` × ${qty}` : "");
  }).filter(Boolean).join(" + ");
}

function cartHasFreeShippingBundle(cart) {
  return (cart || getCart()).some(item => {
    if (!item || (item.type !== "bundle" && !item.bundleId)) return false;
    const bundle = getBundle(item.bundleId);
    return bundle ? bundle.freeShipping === true : item.freeShipping === true;
  });
}

/* ---------- كود الخصم ---------- */
const COUPON_KEY = "mirad_coupon_v1";

function readStoredCoupon() {
  try {
    const c = JSON.parse(localStorage.getItem(COUPON_KEY));
    if (!c || !c.code) return null;
    if (c.expiresAt) {
      const end = new Date(String(c.expiresAt) + "T23:59:59");
      if (Number.isFinite(end.getTime()) && Date.now() > end.getTime()) {
        localStorage.removeItem(COUPON_KEY);
        return null;
      }
    }
    return c;
  } catch {
    return null;
  }
}

let appliedCoupon = readStoredCoupon();

function storeCoupon(coupon) {
  appliedCoupon = coupon || null;
  try {
    if (coupon) localStorage.setItem(COUPON_KEY, JSON.stringify(coupon));
    else localStorage.removeItem(COUPON_KEY);
  } catch { /* تجاهل مشاكل التخزين */ }
}

function couponDiscount(subtotal) {
  if (!appliedCoupon) return 0;
  const value = Number(appliedCoupon.value) || 0;
  if (appliedCoupon.type === "percent") {
    return Math.min(subtotal, Math.round(subtotal * value) / 100);
  }
  return Math.min(subtotal, value);
}

/* ---------- السلة (localStorage) ---------- */
function getCart()    { try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch { return []; } }
function saveCart(c)  { localStorage.setItem(CART_KEY, JSON.stringify(c)); updateCartBadge(); }
function cartCount()  { return getCart().reduce((s, i) => s + (Number(i.qty) || 0), 0); }
function cartTotal()  { return getCart().reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.qty) || 0), 0); }

function updateCartBadge() {
  const el = document.getElementById("cartCount");
  if (el) {
    const n = cartCount();
    el.textContent = n;
    el.classList.toggle("show", n > 0);
  }
  refreshCartReminder();
}

/* ---------- رسالة تذكير السلة ---------- */
function getMsg(key, fallback) {
  return (window.MIRAD_STATIC_MESSAGES && window.MIRAD_STATIC_MESSAGES[key]) || fallback || "";
}

function refreshCartReminder() {
  const onCart = location.pathname.includes("cart");
  const n = cartCount();
  let el = document.getElementById("cart-reminder");
  if (!n || onCart) { if (el) el.remove(); return; }
  if (!el) {
    el = document.createElement("a");
    el.id = "cart-reminder";
    el.href = ROOT + "cart.html";
    document.body.appendChild(el);
  }
  const freeOver = freeOverLimit();
  const freeEnabled = freeOverEnabled();
  const remain = Math.max(0, freeOver - cartTotal());
  const freeTxt = (freeEnabled && freeOver > 0 && remain > 0) ? ` 🍃 وفرت ${money(remain)} على الشحن المجاني` : "";
  const msgBase = getMsg("main_cart_reminder", "🛒 عندك {n} منتج في سلتك — لسه مبعتليش الأوردر! 👈");
  const msg = msgBase.replace("{n}", `<b>${n} ${n === 1 ? "منتج" : "منتجات"}</b>`);
  el.innerHTML = `${msg}${freeTxt} <span class="rm-cta">أكمل الطلب</span>`;
}

function addToCart(id, size, price, qty = 1) {
  const p       = getProduct(id);
  const cart    = getCart();
  const sizeKey = size || "حجم واحد";
  const item    = cart.find(i => i.id === id && (i.size || "حجم واحد") === sizeKey);
  const amount  = Math.max(1, Number(qty) || 1);

  const gift    = giftPercentInfo(p, Number(price) || (p && p.price) || 0);
  const giftFields = {
    giftPercentEnabled: gift.enabled,
    giftPercent: gift.percent,
    giftPercentNote: gift.note,
    giftValue: gift.value
  };

  if (item) { item.qty = (Number(item.qty) || 0) + amount; Object.assign(item, giftFields); }
  else cart.push({ id, size: sizeKey, price: Number(price) || 0, qty: amount, ...giftFields });

  saveCart(cart);
  const weightTxt = sizeKey !== "حجم واحد" ? ` - ${sizeKey}` : "";
  const cartBtnEl = document.querySelector(".cart-btn");
  if (cartBtnEl) { cartBtnEl.classList.remove("bump"); void cartBtnEl.offsetWidth; cartBtnEl.classList.add("bump"); }
  const msgBase = getMsg("main_toast_cart_add", "✅ تم إضافة «{product}» للسلة");
  toast(msgBase.replace("{product}", `${p ? p.name : ""}${weightTxt}`));
}

function cartSize(size) {
  try { return decodeURIComponent(size); } catch { return size; }
}

function changeQty(id, encodedSize, delta) {
  const size = cartSize(encodedSize);
  let cart = getCart();
  const item = cart.find(p => p.id === id && (p.size || "حجم واحد") === size);
  if (!item) return;
  item.qty = (Number(item.qty) || 0) + delta;
  if (item.qty <= 0) cart = cart.filter(p => !(p.id === id && (p.size || "حجم واحد") === size));
  saveCart(cart);
  if (location.pathname.includes("cart")) renderCartPage();
}

function removeItem(id, encodedSize) {
  const size = cartSize(encodedSize);
  saveCart(getCart().filter(p => !(p.id === id && (p.size || "حجم واحد") === size)));
  if (location.pathname.includes("cart")) renderCartPage();
}

/* ---------- إشعارات ---------- */
let toastTimer;
function toast(msg) {
  let t = document.getElementById("toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "toast";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
}

/* ---------- تطبيق / إزالة كود الخصم ---------- */
async function applyCoupon() {
  const input = document.getElementById("couponInput");
  const code = input ? input.value.trim() : "";
  if (!code) return toast(getMsg("main_coupon_required", "اكتب كود الخصم أولاً"));

  if (typeof window.firebaseValidateCoupon !== "function") {
    return toast(getMsg("main_coupon_loading", "جارٍ تحميل نظام الخصم… حاول بعد لحظة"));
  }

  const result = await window.firebaseValidateCoupon(code);
  if (!result || !result.ok) {
    storeCoupon(null);
    renderCartPage();
    return toast((result && result.message) || getMsg("main_coupon_invalid", "كود الخصم غير صالح"));
  }

  storeCoupon(result.coupon);
  renderCartPage();
  toast(getMsg("main_coupon_success", "تم تطبيق كود الخصم {code}").replace("{code}", result.coupon.code));
}

function removeCoupon() {
  storeCoupon(null);
  renderCartPage();
  toast(getMsg("main_coupon_removed", "تم إزالة كود الخصم"));
}

window.applyCoupon = applyCoupon;
window.removeCoupon = removeCoupon;

/* ---------- كروت المنتجات ---------- */
/* ---------- صور/تقليب تلقائي ---------- */
function getVisibleImages(obj) {
  const list = Array.isArray(obj && obj.images) ? obj.images : [];
  const out = [];
  const seen = new Set();
  list.forEach(it => {
    const url = typeof it === 'string' ? it : (it && (it.url || it.image || it.path));
    const hidden = !!(it && typeof it === 'object' && it.hidden);
    const clean = String(url || '').trim();
    if (!clean || hidden) return;
    const key = clean.toLowerCase(); if (seen.has(key)) return; seen.add(key); out.push(clean);
  });
  const main = String((obj && obj.image) || '').trim();
  if (out.length) return out;
  return main ? [main] : ['images/logo-mirad.jpg'];
}
function sliderHTML(images, alt, linkHref) {
  const imgs = (images && images.length ? images : ['images/logo-mirad.jpg']).slice(0, 8);
  const inner = imgs.map((src, i) => { const s = String(src||''); const full = /^https?:\/\//i.test(s) ? s : (ROOT + s); return `<img src="${esc(full)}" alt="${esc(alt)}" class="slider-img ${i===0?'active':''}" loading="lazy" decoding="async" fetchpriority="lazy" width="600" height="460" data-slide="${i}">`; }).join('');
  const dots = imgs.length > 1 ? `<div class="slider-dots">${imgs.map((_,i)=>`<button type="button" class="slider-dot ${i===0?'active':''}" data-slide-dot="${i}" aria-label="صورة ${i+1}"></button>`).join('')}</div>` : '';
  const nav = imgs.length > 1 ? `<button type="button" class="slider-nav prev" data-slide-prev aria-label="السابق">‹</button><button type="button" class="slider-nav next" data-slide-next aria-label="التالي">›</button>` : '';
  const wrap = `<div class="auto-slider" data-slider data-count="${imgs.length}">${inner}${nav}${dots}</div>`;
  return linkHref ? `<a href="${linkHref}" class="p-img">${wrap}</a>` : wrap;
}
function initAutoSliders(root=document) {
  root.querySelectorAll('[data-slider]').forEach(slider => {
    if (slider._miradInit) return;
    slider._miradInit = true;
    const imgs = Array.from(slider.querySelectorAll('.slider-img'));
    const dots = Array.from(slider.querySelectorAll('[data-slide-dot]'));
    if (imgs.length <= 1) return;
    let idx = 0, timer = null;
    const show = (n) => { idx = (n + imgs.length) % imgs.length; imgs.forEach((im,i)=>im.classList.toggle('active', i===idx)); dots.forEach((d,i)=>d.classList.toggle('active', i===idx)); };
    const start = () => { stop(); const ms = Math.max(1500, Number((window.MIRAD_UI_SETTINGS&&window.MIRAD_UI_SETTINGS.sliderMs)||3500)); timer = setInterval(()=>show(idx+1), ms); };
    const stop = () => { if(timer){ clearInterval(timer); timer=null; } };
    slider.addEventListener('mouseenter', stop);
    slider.addEventListener('mouseleave', start);
    slider.addEventListener('touchstart', stop, {passive:true});
    slider.addEventListener('touchend', start, {passive:true});
    slider.querySelector('[data-slide-prev]')?.addEventListener('click', (e)=>{ e.preventDefault(); e.stopPropagation(); stop(); show(idx-1); start(); });
    slider.querySelector('[data-slide-next]')?.addEventListener('click', (e)=>{ e.preventDefault(); e.stopPropagation(); stop(); show(idx+1); start(); });
    dots.forEach((d,i)=>d.addEventListener('click',(e)=>{ e.preventDefault(); e.stopPropagation(); stop(); show(i); start(); }));
    if (!(window.MIRAD_UI_SETTINGS && window.MIRAD_UI_SETTINGS.sliderEnabled === false)) start();
  });
}
window.initAutoSliders = initAutoSliders;

document.addEventListener('mirad:ui-settings', () => {
  document.querySelectorAll('[data-slider]').forEach(slider => { slider._miradInit = false; });
  initAutoSliders(document);
});


/* ---------- كرت المنتجات ---------- */
function productRatingInfo(p) {
  const value = Number(p && p.rating);
  const rounded = Number.isFinite(value) && value > 0
    ? Math.max(0, Math.min(5, Math.round(value)))
    : 5;
  return {
    stars: "★".repeat(rounded) + "☆".repeat(5 - rounded),
    text: Number.isFinite(value) && value > 0 ? value.toFixed(1) : "تقييم العملاء"
  };
}

function productStockInfo(p) {
  const weights = getWeights(p);
  const rawStock = p ? p.stock : null;
  let stock = (rawStock === null || rawStock === undefined || rawStock === "") ? NaN : Number(rawStock);
  if (!Number.isFinite(stock)) {
    const stocks = weights.map(w => w.stock).filter(v => Number.isFinite(v));
    if (stocks.length) stock = stocks.reduce((sum, v) => sum + v, 0);
  }
  if (!Number.isFinite(stock)) return { label: "متوفر الآن", cls: "in" };
  if (stock <= 0) return { label: "غير متوفر حالياً", cls: "out" };
  if (stock <= 5) return { label: "آخر " + stock + " قطع", cls: "low" };
  return { label: "متوفر الآن", cls: "in" };
}

function productBenefits(p) {
  const custom = Array.isArray(p && p.benefits) ? p.benefits.filter(Boolean) : [];
  if (custom.length) return custom.slice(0, 4);
  return p && p.cat === "body"
    ? ["تنظيف طبيعي عميق", "نعومة وترطيب", "لمسة عطرية تدوم"]
    : ["تغذية الجذور", "تقليل التساقط", "نعومة ولمعان"];
}

function productUsage(p) {
  const custom = Array.isArray(p && p.usage) ? p.usage.filter(Boolean) : [];
  if (custom.length) return custom.slice(0, 4);
  return p && p.cat === "body"
    ? ["خذي كمية مناسبة", "دلّكي بلطف على البشرة", "اشطفي بالماء الفاتر"]
    : ["خذي كمية مناسبة", "دلّكي فروة الرأس بلطف", "اتركيه 5–10 دقائق ثم اغسلي"];
}

function productPageExtras(p) {
  const benefits = productBenefits(p);
  const usage = productUsage(p);
  return `
      <div class="detail-benefits">
        <h3>✨ الفوائد</h3>
        <ul>${benefits.map(b => `<li>${esc(b)}</li>`).join("")}</ul>
      </div>
      <div class="detail-usage">
        <h3>📋 طريقة الاستخدام</h3>
        <ol>${usage.map(u => `<li>${esc(u)}</li>`).join("")}</ol>
      </div>`;
}

function productCard(p) {
  const weights = getWeights(p);
  const cheapest = weights.length
    ? weights.reduce((best, w) => (w.price < best.price ? w : best), weights[0])
    : null;
  const cardPrice = cheapest ? cheapest.price : (Number(p.price) || 0);
  const cardOld   = cheapest ? cheapest.oldPrice : p.oldPrice;
  const old       = cardOld ? `<span class="old-price">${money(cardOld)}</span>` : "";
  const badge     = p.badge ? `<span class="badge">${esc(p.badge)}</span>` : "";
  const priceTxt  = weights.length > 1 ? `يبدأ من ${money(cardPrice)}` : money(cardPrice);
  const desc      = p.desc || "";
  const images    = getVisibleImages(p);
  const labels    = weights.map(w => w.label).filter(Boolean);
  const weightChip = labels.length > 1
    ? `${labels[0]} – ${labels[labels.length - 1]}`
    : (labels[0] || "حجم واحد");
  const rating    = productRatingInfo(p);
  const stock     = productStockInfo(p);
  const benefits  = productBenefits(p);
  const usage     = productUsage(p);
  const weightOptions = weights.length > 1
    ? `<div class="p-weight-options" aria-label="اختر الوزن">${weights.map((w, i) => `<button type="button" class="p-weight-opt${i === 0 ? " active" : ""}" onclick="selectCardWeight(this,'${p.id}',${i})">${esc(w.label)}</button>`).join("")}</div>`
    : "";
  const waText = `مرحباً ميراد 👋 أرغب في الاستفسار عن: ${p.name}${weights.length ? ` - ${weightChip}` : ""}`;
  return `
  <article class="p-card" data-product-id="${esc(p.id)}" data-selected-weight="0">
    <a href="${ROOT}product.html?id=${p.id}" class="p-img">
      ${badge}
      ${images.length > 1
        ? `<div class="auto-slider" data-slider data-count="${images.length}">${images.map((src,i)=>`<img src="${ROOT}${esc(src)}" alt="${esc(p.name)}" class="slider-img ${i===0?'active':''}" loading="lazy" data-slide="${i}">`).join('')}<button type="button" class="slider-nav prev" data-slide-prev aria-label="السابق">‹</button><button type="button" class="slider-nav next" data-slide-next aria-label="التالي">›</button><div class="slider-dots">${images.map((_,i)=>`<button type="button" class="slider-dot ${i===0?'active':''}" data-slide-dot="${i}" aria-label="صورة ${i+1}"></button>`).join('')}</div></div>`
        : `<img src="${ROOT}${esc(images[0] || p.image || 'images/logo-mirad.jpg')}" alt="${esc(p.name)}" loading="lazy" decoding="async" fetchpriority="lazy" width="600" height="460">`}
    </a>
    <div class="p-body">
      <span class="p-cat">${catName(p.cat)}</span>
      <h3><a href="${ROOT}product.html?id=${p.id}">${esc(p.name)}</a></h3>
      <div class="p-rating" aria-label="تقييم المنتج">
        <span class="stars">${rating.stars}</span>
        <b>${esc(rating.text)}</b>
      </div>
      ${weightOptions}
      <p class="p-desc">${esc(desc.length > 78 ? desc.slice(0, 78) + "…" : desc)}</p>
      <div class="p-meta-row">
        <span class="p-weight-chip">⚖️ ${esc(weightChip)}</span>
        <span class="p-stock ${stock.cls}">${esc(stock.label)}</span>
      </div>
      ${giftPercentBadge(p, cardPrice)}
      <div class="p-benefits"><h4>الفوائد</h4><ul>${benefits.map(b => `<li>${esc(b)}</li>`).join("")}</ul></div>
      <div class="p-usage"><h4>طريقة الاستخدام</h4><ol>${usage.map(u => `<li>${esc(u)}</li>`).join("")}</ol></div>
      <div class="p-foot">
        <div class="p-price">${priceTxt} ${old}</div>
        <div class="p-actions">
          <a class="icon-link" href="${ROOT}product.html?id=${p.id}" title="تفاصيل">👁</a>
          <a class="btn btn-sm btn-wa p-wa" href="${esc(waLink(waText))}" target="_blank" rel="noopener" title="تواصل واتساب">💬 واتساب</a>
          <button class="btn btn-sm" onclick="quickAddCard(this,'${p.id}')">+ أضف للسلة</button>
        </div>
      </div>
    </div>
  </article>`;
}

function quickAdd(id) {
  const p = getProduct(id);
  if (!p) return;
  const w = getWeights(p)[0];
  addToCart(id, w ? w.label : "حجم واحد", w ? w.price : p.price, 1);
}

function selectCardWeight(btn, id, index) {
  const p = getProduct(id);
  const card = btn && btn.closest ? btn.closest(".p-card") : null;
  if (!p || !card) return;
  const weights = getWeights(p);
  if (!weights.length) return;
  const idx = Math.max(0, Math.min(weights.length - 1, Number(index) || 0));
  const w = weights[idx];
  card.dataset.selectedWeight = String(idx);
  card.querySelectorAll(".p-weight-opt").forEach((opt, i) => opt.classList.toggle("active", i === idx));
  const priceEl = card.querySelector(".p-price");
  if (priceEl) {
    const old = w.oldPrice ? `<span class="old-price">${money(w.oldPrice)}</span>` : "";
    priceEl.innerHTML = `${money(w.price)} ${old}`;
  }
}

function quickAddCard(btn, id) {
  const p = getProduct(id);
  if (!p) return;
  const card = btn && btn.closest ? btn.closest(".p-card") : null;
  const weights = getWeights(p);
  const idx = card ? Math.max(0, Number(card.dataset.selectedWeight) || 0) : 0;
  const w = weights[idx] || weights[0];
  addToCart(id, w ? w.label : "حجم واحد", w ? w.price : p.price, 1);
}

window.selectCardWeight = selectCardWeight;
window.quickAddCard = quickAddCard;

function renderProducts(selector, filter = null, limit = 0) {
  const el = document.querySelector(selector);
  if (!el) return;
  let items = PRODUCTS.filter(filter || (() => true));
  if (limit) items = items.slice(0, limit);
  el.innerHTML = items.map(productCard).join("") || `<p class="empty">لا توجد منتجات حالياً 🙂</p>`;
  initAutoSliders(el);
}

/* ---------- هدية بنسبة مئوية (giftPercent) ---------- */
function giftPercentInfo(obj, price) {
  const o = obj || {};
  const enabled = o.giftPercentEnabled === true;
  const percent = Number(o.giftPercent);
  const unitPrice = Number(price != null ? price : o.price) || 0;
  const value = enabled && Number.isFinite(percent) && percent > 0
    ? Math.round(unitPrice * percent / 100 * 100) / 100 : 0;
  const note = (o.giftPercentNote == null ? "" : String(o.giftPercentNote)).trim();
  return { enabled, percent: Number.isFinite(percent) ? percent : 0, value, note };
}
function giftPercentBadge(obj, price) {
  const g = giftPercentInfo(obj, price);
  if (!g.enabled) return "";
  const label = g.note || `هدية بنسبة ${g.percent}% من قيمة الطلب`;
  return `<span class="gift-percent-badge">هدية ${g.percent}%${g.value > 0 ? ` (≈ ${money(g.value)})` : ""} — ${esc(label)}</span>`;
}
window.giftPercentInfo = giftPercentInfo;

/* ---------- كروت الباكدجات ---------- */
function bundleCard(b) {
  const stock = Number(b.stock);
  const out = Number.isFinite(stock) && stock <= 0;
  const old = b.oldPrice ? `<span class="old-price">${money(b.oldPrice)}</span>` : "";
  const contents = Array.isArray(b.contents) ? b.contents : [];
  const contentsHtml = contents.length
    ? `<ul class="bundle-contents">${contents.map(c => {
        const name = esc(c.name || "");
        const weight = esc(c.weight || c.size || "");
        const qty = Number(c.qty) || 1;
        return `<li>${name}${weight ? ` <span>${weight}</span>` : ""}${qty > 1 ? ` × ${qty}` : ""}</li>`;
      }).join("")}</ul>`
    : "";
  const free = b.freeShipping
    ? `<span class="bundle-free-badge">شحن مجاني</span>`
    : "";
  const giftBadge = b.hasGiftChoice
    ? `<span class="bundle-gift-badge">🎁 هدية من اختيارك</span>`
    : "";
  const addBtn = b.hasGiftChoice
    ? `openBundleGiftModal('${b.id}')`
    : `addBundleToCart('${b.id}')`;
  const lowStock = Number.isFinite(stock) && stock > 0 && stock <= 5
    ? `<span class="bundle-stock">متبقي ${stock} فقط</span>`
    : "";

  return `
  <article class="bundle-card">
    <div class="bundle-img">
      ${free}
      ${giftBadge}
      ${(() => { const imgs = getVisibleImages(b); return imgs.length > 1
        ? `<div class="auto-slider" data-slider data-count="${imgs.length}">${imgs.map((src,i)=>`<img src="${ROOT}${esc(src)}" alt="${esc(b.name||'باكدج')}" class="slider-img ${i===0?'active':''}" loading="lazy" data-slide="${i}">`).join('')}<button type="button" class="slider-nav prev" data-slide-prev aria-label="السابق">‹</button><button type="button" class="slider-nav next" data-slide-next aria-label="التالي">›</button><div class="slider-dots">${imgs.map((_,i)=>`<button type="button" class="slider-dot ${i===0?'active':''}" data-slide-dot="${i}" aria-label="صورة ${i+1}"></button>`).join('')}</div></div>`
        : `<img src="${ROOT}${esc(imgs[0] || b.image || 'images/logo-mirad.jpg')}" alt="${esc(b.name || 'باكدج')}" loading="lazy" decoding="async" fetchpriority="lazy" width="600" height="460">`; })()}
    </div>
    <div class="bundle-body">
      <span class="p-cat">باكدج / عرض مجمع</span>
      <h3>${esc(b.name || "باكدج")}</h3>
      <p class="bundle-desc">${esc(b.desc || "")}</p>
      ${contentsHtml}
      ${giftPercentBadge(b, b.price)}
      <div class="bundle-foot">
        <div class="bundle-price">${money(b.price)} ${old}</div>
        <button class="btn btn-sm" type="button" onclick="${addBtn}" ${out ? "disabled" : ""}>
          ${out ? "نفدت الكمية" : (b.hasGiftChoice ? "🎁 أضف للسلة" : "أضف للسلة")}
        </button>
      </div>
      ${lowStock}
    </div>
  </article>`;
}

function renderBundles() {
  const boxes = document.querySelectorAll("[data-bundles]");
  if (!boxes.length) return;
  const list = activeBundles();

  boxes.forEach(el => {
    const limit = Number(el.dataset.limit) || 0;
    const items = limit ? list.slice(0, limit) : list;
    const section = el.closest("[data-bundles-section]") || el.parentElement;
    if (!items.length) {
      el.innerHTML = "";
      if (section) section.hidden = true;
      return;
    }
    if (section) section.hidden = false;
    el.innerHTML = items.map(bundleCard).join("");
    initAutoSliders(el);
  });
}

function addBundleToCart(id, gift) {
  const bundle = getBundle(id);
  if (!bundle || bundle.active === false) return toast("هذا الباكدج غير متاح حالياً");

  const stock = Number(bundle.stock);
  if (Number.isFinite(stock) && stock <= 0) return toast("نفدت كمية هذا الباكدج");

  const gifts = bundleGifts(bundle);
  const chosen = (gift && typeof gift === 'object' && String(gift.name || "").trim())
    ? gift
    : (gift ? { name: String(gift), qty: 1 } : null);
  const giftName = chosen ? String(chosen.name || "").trim() : "";
  const giftQty = chosen ? (Number(chosen.qty) || 1) : 1;

  if (bundle.hasGiftChoice && !giftName) {
    openBundleGiftModal(id);
    return;
  }

  const cart = getCart();
  const itemId = "bundle:" + id;
  const existing = cart.find(i => i.id === itemId && (i.size || "باكدج") === "باكدج");

  const giftPct = giftPercentInfo(bundle, bundle.price);
  const giftFields = {
    giftPercentEnabled: giftPct.enabled,
    giftPercent: giftPct.percent,
    giftPercentNote: giftPct.note,
    giftValue: giftPct.value
  };

  if (existing) {
    const newQty = (Number(existing.qty) || 0) + 1;
    if (Number.isFinite(stock) && newQty > stock) return toast("الكمية المتاحة من هذا الباكدج غير كافية");
    existing.qty = newQty;
    Object.assign(existing, giftFields);
  } else {
    const inCart = cart.filter(i => i.id === itemId).reduce((s, i) => s + (Number(i.qty) || 0), 0);
    if (Number.isFinite(stock) && inCart + 1 > stock) return toast("الكمية المتاحة من هذا الباكدج غير كافية");
    cart.push({
      id: itemId,
      type: "bundle",
      bundleId: id,
      name: bundle.name || "باكدج",
      size: "باكدج",
      price: Number(bundle.price) || 0,
      qty: 1,
      image: bundle.image || "",
      freeShipping: bundle.freeShipping === true,
      contents: Array.isArray(bundle.contents) ? bundle.contents : [],
      gift: giftName || null,
      giftQty: giftName ? giftQty : 1,
      ...giftFields
    });
  }

  saveCart(cart);
  toast(`تم إضافة «${bundle.name || "الباكدج"}» للسلة${giftName ? ` + هدية: ${giftName}` : ""}`);
}
window.addBundleToCart = addBundleToCart;
window.renderBundles = renderBundles;

/* ---------- اختيار الهدية داخل الباكدج (هدية من اختيار العميل) ---------- */
function bundleGifts(b) {
  const list = b && Array.isArray(b.gifts) ? b.gifts : [];
  return list.filter(g => g && String(g.name || "").trim());
}

const jsSafe = (s) => String(s == null ? "" : s)
  .replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/"/g, '\\"');

function openBundleGiftModal(id) {
  const bundle = getBundle(id);
  if (!bundle) return;

  const gifts = bundleGifts(bundle);
  const listHtml = gifts.length
    ? gifts.map(g => `
        <button type="button" class="bundle-gift-opt" onclick="chooseBundleGift('${jsSafe(id)}', '${jsSafe(g.name)}')">
          <span class="bg-name">${esc(g.name)}</span>
          <span class="bg-qty">× ${Number(g.qty) || 1}</span>
        </button>`).join("")
    : `<div class="bundle-gift-empty">
         <p style="margin:0 0 8px">اكتبي الهدية التي تريدينها مع هذا الباكدج:</p>
         <input id="bundleGiftCustomInput" type="text" placeholder="اسم الهدية" style="width:100%;padding:10px;border:1px solid #ddd;border-radius:8px;font-family:inherit">
         <button type="button" class="btn btn-sm" style="margin-top:10px" onclick="(function(){var v=document.getElementById('bundleGiftCustomInput'); if(v&&v.value.trim()){ chooseBundleGift('${jsSafe(id)}', v.value.trim()); } })()">تأكيد الهدية</button>
       </div>`;

  const modalHtml = `
    <div class="bundle-gift-card">
      <h3>🎁 هدية من اختيارك</h3>
      <p class="bundle-gift-sub">اختاري هديتك المفضلة — هتُضاف مع «${esc(bundle.name || "الباكدج")}» وتُحفظ في طلبك</p>
      <div class="bundle-gift-list">${listHtml}</div>
      <button type="button" class="bundle-gift-cancel" onclick="closeBundleGiftModal()">إلغاء</button>
    </div>`;

  const existing = document.getElementById("bundleGiftModal");
  if (existing) existing.remove();
  const modal = document.createElement("div");
  modal.id = "bundleGiftModal";
  modal.className = "bundle-gift-overlay";
  modal.innerHTML = modalHtml;
  document.body.appendChild(modal);
}

function closeBundleGiftModal() {
  const m = document.getElementById("bundleGiftModal");
  if (m) m.remove();
}

function chooseBundleGift(id, giftName) {
  closeBundleGiftModal();
  addBundleToCart(id, { name: giftName, qty: 1 });
}
window.openBundleGiftModal = openBundleGiftModal;
window.closeBundleGiftModal = closeBundleGiftModal;
window.chooseBundleGift = chooseBundleGift;

/* ---------- فلترة صفحة المتجر ---------- */
function filterShop(catId, btn) {
  document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  renderProducts("#shopGrid", catId === "all" ? null : p => p.cat === catId);
}

/* ---------- صفحة المنتج الواحد ---------- */
function renderProductPage() {
  const wrap = document.getElementById("productPage");
  if (!wrap) return;
  const p = getProduct(new URLSearchParams(location.search).get("id"));
  if (!p) {
    wrap.innerHTML = `<div class="empty-page"><h2>المنتج غير موجود 😅</h2><a class="btn" href="${ROOT}shop.html">تصفح المنتجات</a></div>`;
    return;
  }
  document.title = `${p.name} | ميراد`;

  const weights       = getWeights(p);
  const weightParam   = parseInt(new URLSearchParams(location.search).get("weight"), 10);
  const selectedIndex = weights.length && Number.isFinite(weightParam)
    ? Math.max(0, Math.min(weights.length - 1, weightParam))
    : 0;
  const selectedWeight = weights[selectedIndex] || null;
  const displayPrice  = selectedWeight ? selectedWeight.price : (Number(p.price) || 0);
  const displayOld    = selectedWeight ? selectedWeight.oldPrice : p.oldPrice;
  const old = `<span class="old-price" id="dOldPrice"${displayOld ? "" : " hidden"}>${displayOld ? money(displayOld) : ""}</span>`;
  const variants = weights.length
    ? weights.map((w, i) => `
        <label class="chip">
          <input type="radio" name="variant" value="${i}" ${i === selectedIndex ? "checked" : ""}>
          <span>${esc(w.label)} — <b>${money(w.price)}</b></span>
        </label>`).join("")
    : "";

  const imgs = getVisibleImages(p);
  const _galleryOne = String(imgs[0] || p.image || 'images/logo-mirad.jpg');
  const _galleryOneSrc = /^https?:\/\//i.test(_galleryOne) ? _galleryOne : (ROOT + _galleryOne);
  const galleryHTML = imgs.length > 1
    ? sliderHTML(imgs, p.name, '')
    : `<img src="${esc(_galleryOneSrc)}" alt="${esc(p.name)}" loading="lazy" decoding="async" width="600" height="430">`;
  const rating = productRatingInfo(p);
  const stock = productStockInfo(p);

  wrap.innerHTML = `
    <div class="detail-gallery">
      ${galleryHTML}
    </div>
    <div class="detail-info">
      <span class="p-cat">${catName(p.cat)}</span>
      <h1>${esc(p.name)}</h1>
      <div class="detail-rating" aria-label="تقييم المنتج">
        <span class="stars">${rating.stars}</span>
        <b>${esc(rating.text)}</b>
        <span class="detail-stock ${stock.cls}">${esc(stock.label)}</span>
      </div>
      <div class="detail-price"><span id="dPrice">${money(displayPrice)}</span> ${old}</div>
      <p class="detail-desc">${esc(p.desc || "")}</p>
      ${productPageExtras(p)}
      ${variants ? `<div class="weight-title">اختر الوزن:</div><div class="variants" id="dVariants">${variants}</div>` : ""}
      <div class="qty-row">
        <span>الكمية:</span>
        <div class="stepper">
          <button type="button" onclick="dQty(-1)">−</button>
          <input id="dQtyInput" type="number" value="1" min="1">
          <button type="button" onclick="dQty(1)">+</button>
        </div>
      </div>
      <div class="detail-actions">
        <button class="btn" onclick="detailAdd('${p.id}')">🛒 أضف للسلة</button>
        <button class="btn btn-wa" onclick="detailBuy('${p.id}')">طلب مباشر عبر واتساب</button>
      </div>
      <div class="trust-mini">
        🛡️ <b>ضمان الجودة والرضا 100%</b> &nbsp;·&nbsp; ✅ دفع عند الاستلام &nbsp;·&nbsp; 🚚 شحن يبدأ من 50 ج.م حسب محافظتك &nbsp;·&nbsp; 🔄 استرجاع خلال 14 يوم
      </div>
    </div>`;

  initAutoSliders(wrap);

  const qtyInput = document.getElementById("dQtyInput");
  if (qtyInput) {
    const sanitizeQty = () => {
      const val = parseInt(qtyInput.value, 10);
      if (isNaN(val) || val < 1) qtyInput.value = 1;
    };
    qtyInput.addEventListener("input", sanitizeQty);
    qtyInput.addEventListener("change", sanitizeQty);
  }

  if (weights.length) {
    wrap.querySelectorAll('input[name="variant"]').forEach(r =>
      r.addEventListener("change", e => {
        const w = weights[Number(e.target.value)] || weights[0];
        document.getElementById("dPrice").textContent = money(w.price);

        const oldEl = document.getElementById("dOldPrice");
        if (oldEl) {
          oldEl.textContent = w.oldPrice ? money(w.oldPrice) : "";
          oldEl.hidden = !w.oldPrice;
        }
      })
    );
  }
}

/* ---------- ترقية صفحات المنتجات الثابتة (products/*.html) ---------- */
function staticProductId() {
  const match = location.pathname.match(/\/products\/([^/]+)\.html(?:$|\?)/);
  return match ? decodeURIComponent(match[1]) : null;
}

function renderStaticProductPage() {
  const wrap = document.querySelector(".detail-wrap");
  if (!wrap || document.getElementById("productPage")) return;

  const id = staticProductId();
  const p = id ? getProduct(id) : null;
  if (!p) return;

  // دعم تعدد الصور في صفحات المنتج الثابتة (products/*.html)
  const gallery = wrap.querySelector('.detail-gallery');
  const pImgs = getVisibleImages(p);
  if (gallery && pImgs.length > 1) {
    gallery.innerHTML = sliderHTML(pImgs, p.name, '');
    initAutoSliders(gallery);
  } else if (gallery && pImgs.length === 1) {
    const img = gallery.querySelector('img');
    if (img) {
      const src = String(pImgs[0] || p.image || '');
      if (src) img.src = (/^https?:\/\//i.test(src) ? '' : ROOT) + src;
      img.alt = p.name || img.alt;
    }
  }

  const priceBox = wrap.querySelector(".detail-price");
  const variantsBox = wrap.querySelector(".variants");
  if (!priceBox || !variantsBox) return;

  const infoBox = wrap.querySelector(".detail-info");
  if (infoBox) {
    if (!infoBox.querySelector(".detail-rating")) {
      const heading = infoBox.querySelector("h1");
      const rating = productRatingInfo(p);
      const stock = productStockInfo(p);
      const ratingHtml = `<div class="detail-rating" aria-label="تقييم المنتج">
        <span class="stars">${rating.stars}</span>
        <b>${esc(rating.text)}</b>
        <span class="detail-stock ${stock.cls}">${esc(stock.label)}</span>
      </div>`;
      if (heading) heading.insertAdjacentHTML("afterend", ratingHtml);
      else infoBox.insertAdjacentHTML("afterbegin", ratingHtml);
    }
    if (!infoBox.querySelector(".detail-benefits")) {
      const desc = infoBox.querySelector(".detail-desc");
      if (desc) desc.insertAdjacentHTML("afterend", productPageExtras(p));
    }
  }

  const weights = getWeights(p);
  const selectedIndex = 0;
  const selectedWeight = weights[selectedIndex] || null;
  const displayPrice = selectedWeight ? selectedWeight.price : (Number(p.price) || 0);
  const displayOld = selectedWeight ? selectedWeight.oldPrice : p.oldPrice;

  priceBox.innerHTML = `<span id="dPrice">${money(displayPrice)}</span> ` +
    `<span class="old-price" id="dOldPrice"${displayOld ? "" : " hidden"}>${displayOld ? money(displayOld) : ""}</span>`;

  variantsBox.innerHTML = weights.length
    ? weights.map((w, i) => `
        <label class="chip">
          <input type="radio" name="variant" value="${i}" ${i === selectedIndex ? "checked" : ""}>
          <span>${esc(w.label)} — <b>${money(w.price)}</b></span>
        </label>`).join("")
    : `<label class="chip"><span>حجم واحد — <b>${money(p.price)}</b></span></label>`;

  let weightTitle = wrap.querySelector(".weight-title");
  if (weights.length) {
    if (!weightTitle) {
      weightTitle = document.createElement("div");
      weightTitle.className = "weight-title";
      weightTitle.textContent = "اختر الوزن:";
      variantsBox.parentNode.insertBefore(weightTitle, variantsBox);
    }
  } else if (weightTitle) {
    weightTitle.remove();
  }

  const buyBtn = wrap.querySelector('.detail-actions a.btn:not(.btn-wa)');
  const waBtn = wrap.querySelector('.detail-actions a.btn-wa');

  const updateLinks = (index) => {
    const w = weights[index] || null;
    if (buyBtn) {
      buyBtn.href = `../product.html?id=${encodeURIComponent(p.id)}${weights.length ? `&weight=${index}` : ""}`;
    }
    if (waBtn) {
      const weightTxt = w ? ` - ${w.label}` : "";
      const priceTxt = w ? ` بسعر ${money(w.price)}` : "";
      waBtn.href = waLink(`مرحباً ميراد 👋 أرغب في طلب: ${p.name}${weightTxt}${priceTxt}`);
    }
  };

  updateLinks(selectedIndex);

  if (weights.length) {
    wrap.querySelectorAll('input[name="variant"]').forEach(r =>
      r.addEventListener("change", e => {
        const idx = Math.max(0, Math.min(weights.length - 1, parseInt(e.target.value, 10) || 0));
        const w = weights[idx] || weights[0];
        document.getElementById("dPrice").textContent = money(w.price);

        const oldEl = document.getElementById("dOldPrice");
        if (oldEl) {
          oldEl.textContent = w.oldPrice ? money(w.oldPrice) : "";
          oldEl.hidden = !w.oldPrice;
        }
        updateLinks(idx);
      })
    );
  }
}
window.renderStaticProductPage = renderStaticProductPage;

function dQty(delta) {
  const inp = document.getElementById("dQtyInput");
  if (!inp) return;
  const current = parseInt(inp.value, 10) || 1;
  inp.value = Math.max(1, current + delta);
}

function currentDetail(id) {
  const p       = getProduct(id);
  const qty     = Math.max(1, +document.getElementById("dQtyInput").value || 1);
  const weights = getWeights(p);
  let size, price;
  if (weights.length) {
    const r = document.querySelector('input[name="variant"]:checked');
    const idx = r ? Math.max(0, Math.min(weights.length - 1, parseInt(r.value, 10) || 0)) : 0;
    size = weights[idx].label;
    price = weights[idx].price;
  } else {
    size = "حجم واحد";
    price = Number(p.price) || 0;
  }
  return { p, size, price, qty };
}

function detailAdd(id) {
  const { size, price, qty } = currentDetail(id);
  addToCart(id, size, price, qty);
}

function detailBuy(id) {
  const { p, size, price, qty } = currentDetail(id);
  const msg =
`طلب من متجر ميراد
━━━━━━━━
• ${p.name}${size !== "حجم واحد" ? ` (${size})` : ""} × ${qty} = ${money(price * qty)}
━━━━━━━━
الإجمالي: ${money(price * qty)} (يضاف الشحن)`;
  window.open(waLink(msg), "_blank");
}

/* ---------- صفحة السلة ---------- */
function renderCartPage() {
  const box = document.getElementById("cartBox");
  if (!box) return;
  const cart = getCart();

  if (!cart.length) {
    box.innerHTML = `<div class="empty-page"><p>🛒 سلتك فاضية دلوقتي</p><a class="btn" href="${ROOT}shop.html">ابدأ التسوق</a></div>`;
    const sBox = document.getElementById("cartSummaryBox");
    if (sBox) {
      sBox.innerHTML = "";
      sBox.style.display = "none";
    }
    const f = document.getElementById("checkoutForm");
    if (f) f.style.display = "none";
    return;
  }

  const sBox = document.getElementById("cartSummaryBox");
  if (sBox) sBox.style.display = "block";

  box.innerHTML = cart.map(i => {
    const isBundle = i.type === "bundle" || !!i.bundleId || String(i.id || "").startsWith("bundle:");
    const p = getProduct(i.id);
    const b = isBundle ? (getBundle(i.bundleId) || i) : null;
    if (!p && !b) return "";

    const name = p ? p.name : (b.name || i.name || "باكدج");
    const image = (p ? (getVisibleImages(p)[0] || p.image) : (getVisibleImages(b||{})[0] || b?.image || i.image || "images/logo-mirad.jpg"));
    const size = i.size || (isBundle ? "باكدج" : "حجم واحد");
    const sizeArg = encodeURIComponent(size).replace(/'/g, "%27");
    const qty = Number(i.qty) || 0;
    const price = Number(i.price) || 0;
    const contents = isBundle ? bundleContentsText(b) : "";
    const selectedGift = i.selectedGift || i.gift || '';
    const giftLine = (isBundle && selectedGift)
      ? `<div class="ci-gift">🎁 الهدية: ${esc(selectedGift)}${Number(i.giftQty) > 1 ? ` × ${Number(i.giftQty)}` : ""}</div>`
      : "";
    const pctLine = i.giftPercentEnabled
      ? `<div class="ci-gift">هدية ${Number(i.giftPercent) || 0}%${Number(i.giftValue) > 0 ? ` = ${money((Number(i.giftValue) || 0) * qty)}` : ""}${i.giftPercentNote ? ` — ${esc(i.giftPercentNote)}` : ""}</div>`
      : "";
    const title = p
      ? `<a href="${ROOT}product.html?id=${p.id}">${esc(name)}</a>`
      : esc(name);
    const freeBadge = isBundle && (b.freeShipping === true || i.freeShipping === true)
      ? `<span class="ci-free">شحن مجاني</span>`
      : "";

    return `
    <div class="cart-item">
      <img src="${esc(image)}" alt="${esc(name)}" loading="lazy" decoding="async" width="600" height="460">
      <div class="ci-info">
        <h4>${title}</h4>
        <span class="ci-size">${esc(size)}</span>
        ${freeBadge}
        ${contents ? `<div class="ci-contents">${esc(contents)}</div>` : ""}
        ${giftLine}
        ${pctLine}
        <div class="ci-price">${money(price)}</div>
      </div>
      <div class="stepper">
        <button onclick="changeQty('${i.id}','${sizeArg}',-1)">−</button>
        <span>${qty}</span>
        <button onclick="changeQty('${i.id}','${sizeArg}',1)">+</button>
      </div>
      <div class="ci-total">${money(price * qty)}</div>
      <button class="ci-remove" onclick="removeItem('${i.id}','${sizeArg}')" title="إزالة">🗑</button>
    </div>`;
  }).join("");

  const total = cartTotal();
  const city  = document.getElementById("fCity") ? document.getElementById("fCity").value : "";
  const discount = couponDiscount(total);
  const freeByBundle = cartHasFreeShippingBundle(cart);
  const freeByCoupon = !!(appliedCoupon && appliedCoupon.freeShipping);
  const ship = shippingFor(city, total, { freeShipping: freeByBundle || freeByCoupon });
  const grandTotal = Math.max(0, total - discount) + ship;
  const freeOver = freeOverLimit();

  let freeNote = "";
  if (freeByBundle) {
    freeNote = `<div class="free-note">مبروك! شحنك مجاني لأن السلة تحتوي على باكدج بشحن مجاني</div>`;
  } else if (freeByCoupon) {
    freeNote = `<div class="free-note">مبروك! شحنك مجاني بفضل كود الخصم ${esc(appliedCoupon.code)}</div>`;
  } else if (freeOverEnabled() && freeOver > 0) {
    const remain = Math.max(0, freeOver - total);
    const pct = Math.min(100, Math.round((total / freeOver) * 100));
    freeNote = ship === 0
      ? `<div class="free-note">مبروك! حصلتي على شحن مجاني</div>
         <div class="ship-progress"><div class="ship-progress-bar" style="width:100%"></div></div>`
      : `<div class="free-note">باقي لك ${money(remain)} واحصلي على شحن مجاني</div>
         <div class="ship-progress"><div class="ship-progress-bar" style="width:${pct}%"></div></div>`;
  }

  const couponBox = `
    <div class="coupon-box">
      <div class="coupon-title">كود الخصم</div>
      ${appliedCoupon
        ? `<div class="coupon-applied">
             <span>تم تطبيق <b>${esc(appliedCoupon.code)}</b></span>
             <button type="button" class="coupon-remove" onclick="removeCoupon()">إزالة</button>
           </div>`
        : `<div class="coupon-row">
             <input id="couponInput" type="text" placeholder="اكتب كود الخصم" autocomplete="off">
             <button type="button" class="btn btn-sm" onclick="applyCoupon()">تطبيق</button>
           </div>`}
    </div>`;

  // Upsell / cross-sell (اقتراح بسيط)
  const cartIds = new Set(cart.map(i => String(i.id)));
  const upsellCandidates = (typeof PRODUCTS !== 'undefined' ? PRODUCTS : [])
    .filter(p => p && p.available !== false && !cartIds.has(String(p.id)))
    .slice(0, 2);
  const upsellHtml = upsellCandidates.length ? `
    <div class="upsell-box">
      <h4>إضافات تكمل روتينك</h4>
      ${upsellCandidates.map(p => {
        const w = getWeights(p)[0];
        const price = w ? w.price : (Number(p.price) || 0);
        const size = w ? w.label : 'حجم واحد';
        return `
          <div class="upsell-item">
            <div class="meta">
              <img src="${esc(p.image || '')}" alt="${esc(p.name || '')}" loading="lazy" decoding="async" width="600" height="460">
              <div>
                <div class="name">${esc(p.name || '')}</div>
                <div class="price">${money(price)}</div>
              </div>
            </div>
            <button type="button" class="btn btn-sm" onclick="addToCart('${esc(String(p.id))}','${esc(size)}',${Number(price)||0},1)">+ أضف للسلة</button>
          </div>`;
      }).join('')}
    </div>` : '';

  document.getElementById("cartSummaryBox").innerHTML = `
    <div class="s-row"><span>المجموع</span><b>${money(total)}</b></div>
    ${discount > 0 ? `<div class="s-row discount"><span>الخصم (${esc(appliedCoupon.code)})</span><b>- ${money(discount)}</b></div>` : ""}
    <div class="s-row"><span>الشحن</span><b>${ship === 0 ? "مجاني" : money(ship)}</b></div>
    <div class="s-row total"><span>الإجمالي</span><b>${money(grandTotal)}</b></div>
    ${freeNote}
    ${couponBox}
    ${upsellHtml}`;

  const form = document.getElementById("checkoutForm");
  if (form) form.style.display = "block";
  updatePayAmount();
}

function checkoutWA(ev) {
  ev.preventDefault();
  const cart = getCart();
  if (!cart.length) return toast(getMsg("main_cart_empty", "سلتك فاضية 🙂"));

  const name    = document.getElementById("fName").value.trim();
  const phone   = document.getElementById("fPhone").value.replace(/[\s-]/g, "");
  const city    = document.getElementById("fCity").value;
  const town    = document.getElementById("fTown").value.trim();
  const address = document.getElementById("fAddress").value.trim();
  const landm   = document.getElementById("fLandmark").value.trim();
  const payChoice = document.querySelector('input[name="pay"]:checked');
  const pay     = payChoice ? payChoice.value : "كاش عند الاستلام";
  const ref     = (document.getElementById("fTransferRef")?.value || "").trim();
  const notes   = document.getElementById("fNotes").value.trim();
  const agreed  = document.getElementById("fAgree").checked;

  /* التحقق من البيانات */
  document.querySelectorAll("#checkoutForm .bad").forEach(e => e.classList.remove("bad"));
  const mark = id => { const e = document.getElementById(id); if (e) e.classList.add("bad"); return e; };
  if (!name)  return toast(getMsg("main_checkout_err_name", "اكتب اسمك بالكامل 🙏")) || mark("fName");
  if (!/^01\d{9}$/.test(phone)) { mark("fPhone"); return toast(getMsg("main_checkout_err_phone", "رقم الموبايل غير صحيح — 11 رقم يبدأ بـ 01")); }
  if (!city)  return toast(getMsg("main_checkout_err_city", "اختر محافظتك 🙏"));
  if (!town)  return toast(getMsg("main_checkout_err_town", "اكتب المدينة / المركز 🙏")) || mark("fTown");
  if (!address) return toast(getMsg("main_checkout_err_address", "اكتب عنوانك بالتفصيل 🙏")) || mark("fAddress");
  if (pay === "تحويل مقدم" && !ref) { mark("fTransferRef"); return toast(getMsg("main_checkout_err_ref", "اكتب رقم عملية التحويل بعد ما تعمل التحويل 💳")); }
  if (!agreed) return toast(getMsg("main_checkout_err_agree", "اعلم على مربع تأكيد صحة البيانات ✍️"));

  const total = cartTotal();
  const discount = couponDiscount(total);
  const freeByBundle = cartHasFreeShippingBundle(cart);
  const freeByCoupon = !!(appliedCoupon && appliedCoupon.freeShipping);
  const ship  = shippingFor(city, total, { freeShipping: freeByBundle || freeByCoupon });
  const grandTotal = Math.max(0, total - discount) + ship;

  let msg = `طلب جديد - متجر ميراد\n`;
  msg += `--------------------------\n`;
  cart.forEach((i, n) => {
    const p = getProduct(i.id);
    const b = i.bundleId ? getBundle(i.bundleId) : null;
    const size = i.size || "حجم واحد";
    const qty = Number(i.qty) || 0;
    const price = Number(i.price) || 0;
    const nameLine = p ? p.name : (b ? b.name : (i.name || "منتج"));
    const contents = i.type === "bundle" || i.bundleId ? bundleContentsText(b || i) : "";
    const selectedGift = i.selectedGift || i.gift || "";
    const giftTxt = (i.type === "bundle" || i.bundleId) && selectedGift ? `\n   الهدية المختارة: ${selectedGift}` : "";
    const sizeTxt = (size !== "حجم واحد" && size !== "باكدج") ? ` (${size})` : "";
    msg += `${n + 1}. ${nameLine}${sizeTxt}${contents ? ` - ${contents}` : ""} x ${qty} = ${money(price * qty)}${giftTxt}\n`;
  });
  msg += `--------------------------\n`
      +  `المجموع: ${money(total)}\n`
      +  (discount > 0 ? `الخصم${appliedCoupon && appliedCoupon.code ? ` (${appliedCoupon.code})` : ""}: - ${money(discount)}\n` : ``)
      +  `الشحن: ${ship === 0 ? "مجاني" : money(ship)}\n`
      +  `الإجمالي: ${money(grandTotal)}\n`
      +  `--------------------------\n`
      +  `طريقة الدفع: ${pay}\n`;
  if (pay === "تحويل مقدم") {
    msg += `مقدم الشحن: ${money(ship)}\nرقم العملية: ${ref}\n`;
  }
  msg += `--------------------------\n`
      +  `الاسم: ${name}\n`
      +  `رقم الواتساب: ${phone}\n`
      +  `المحافظة: ${city}\n`
      +  `المدينة/المركز: ${town}\n`
      +  `العنوان: ${address}\n`
      +  (landm ? `علامة مميزة: ${landm}\n` : ``)
      +  (notes ? `ملاحظات: ${notes}\n` : ``);
  if (pay === "تحويل مقدم") {
    msg += `--------------------------\nالمطلوب قبل الشحن: إرفاق صورة إثبات تحويل ${money(ship)} في نفس الرسالة.`;
  }

  window.open(waLink(msg), "_blank");
  toast(pay === "تحويل مقدم"
    ? "جار فتح واتساب... أرفق صورة إثبات التحويل في نفس الرسالة"
    : "جار فتح واتساب... أرسل الرسالة لتأكيد الطلب");

  // حفظ الطلب في Firestore
  if (window.firebaseSaveOrder) {
      window.firebaseSaveOrder({
          name, phone, governorate: city, town, address, landmark: landm,
          payMethod: pay, transferRef: ref, notes,
          items: cart.map(i => {
            const p = getProduct(i.id);
            const b = i.bundleId ? getBundle(i.bundleId) : null;
            const selectedGift = i.selectedGift || i.gift || null;
            return {
              id: i.id,
              type: i.type || "product",
              bundleId: i.bundleId || null,
              name: p ? p.name : (b ? b.name : (i.name || "منتج")),
              size: i.size || "حجم واحد",
              price: Number(i.price) || 0,
              qty: Number(i.qty) || 0,
              contents: i.contents || (b ? b.contents : null) || null,
              gift: (i.type === "bundle" || i.bundleId) ? selectedGift : null,
              selectedGift: (i.type === "bundle" || i.bundleId) ? selectedGift : null
            };
          }),
          subtotal: total,
          discount,
          shipping: ship,
          total: grandTotal,
          couponCode: appliedCoupon ? appliedCoupon.code : null,
          couponFreeShipping: freeByCoupon,
          freeShipping: ship === 0,
          status: "جديد",
          stockDeducted: true,
          source: 'storefront',
          date: new Date().toLocaleString('ar-EG'),
          dateISO: new Date().toISOString()
      });
  }

  // تفريغ السلة وتحديث الواجهة لتجنب تكرار الطلب بالخطأ
  storeCoupon(null);
  saveCart([]);
  if (location.pathname.includes("cart")) {
    renderCartPage();
  }
}

function copyNum(btn) {
  const num = btn.previousElementSibling ? btn.previousElementSibling.textContent : "";
  navigator.clipboard?.writeText(num);
  toast("تم نسخ الرقم ✅");
}

/* إظهار/إخفاء قسم التحويل + تحديث مقدم الشحن */
function toggleTransferBox() {
  const checked = document.querySelector('input[name="pay"]:checked');
  const box = document.getElementById("transferBox");
  if (box && checked) box.style.display = checked.value === "تحويل مقدم" ? "block" : "none";
  updatePayAmount();
}

function updatePayAmount() {
  const el = document.getElementById("payAmount");
  if (!el) return;
  const city = document.getElementById("fCity") ? document.getElementById("fCity").value : "";
  const total = cartTotal();
  const freeShip = cartHasFreeShippingBundle() || !!(appliedCoupon && appliedCoupon.freeShipping);
  el.textContent = money(shippingFor(city, total, { freeShipping: freeShip }));
  const insta = document.getElementById("instaRow");
  if (insta) insta.style.display = PAYMENT.instaPay ? "inline" : "none";
}

/* ---------- قائمة المحافظات (صفحة السلة) ---------- */
function populateCities() {
  const sel = document.getElementById("fCity");
  if (!sel || sel.dataset.filled === "1") return;
  sel.innerHTML =
    `<option value="" disabled selected>اختر محافظتك…</option>` +
    GOVERNORATES.map(c => `<option value="${c}">${c}</option>`).join("");
  sel.dataset.filled = "1";
  sel.addEventListener("change", () => {
    if (location.pathname.includes("cart")) renderCartPage();
  });
}

/* ---------- نموذج تواصل → حفظ في Firebase + واتساب ---------- */
function contactWA(ev) {
  ev.preventDefault();
  const name = document.getElementById("cName").value.trim();
  const body = document.getElementById("cMsg").value.trim();
  if (!body) return toast("اكتب رسالتك أولاً 🙂");

  // حفظ الرسالة في Firestore (لو الموديول محمّل) — من غير ما نستنى عشان واتساب يفتح فورًا
  if (window.saveContactMessage) {
    window.saveContactMessage({ name: name, message: body });
  }

  const msg = `مرحباً ميراد 👋\n${name ? "أنا " + name + "\n" : ""}${body}`;
  window.open(waLink(msg), "_blank");
}

/* ---------- القائمة على الموبايل ---------- */
function toggleMenu() {
  document.getElementById("mainNav").classList.toggle("open");
}

/* ---------- إعادة الرسم عند وصول إعدادات المتجر من Firestore ---------- */
document.addEventListener("mirad:settings", () => {
  if (location.pathname.includes("cart")) renderCartPage();
});

document.addEventListener("mirad:bundles", () => {
  renderBundles();
  if (location.pathname.includes("cart")) renderCartPage();
});

/* ---------- عند تحميل أي صفحة ---------- */
document.addEventListener("DOMContentLoaded", () => {
  updateCartBadge();
  renderProductPage();
  renderStaticProductPage();
  if (location.pathname.includes("cart")) {
    populateCities();
    renderCartPage();
    document.querySelectorAll('input[name="pay"]').forEach(r =>
      r.addEventListener("change", toggleTransferBox));
    toggleTransferBox();
  }
  renderProducts("#featured", p => p.featured, 8);
  renderProducts("#shopGrid");
  renderBundles();

  // إغلاق قائمة الموبايل تلقائياً عند الضغط على أي رابط بداخلها
  const nav = document.getElementById("mainNav");
  if (nav) {
    nav.querySelectorAll("a").forEach(link => {
      link.addEventListener("click", () => {
        nav.classList.remove("open");
      });
    });
  }
});
