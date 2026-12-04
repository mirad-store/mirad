import { db } from '../admin/firebase-config.js';
import {
    collection,
    addDoc,
    getDocs,
    serverTimestamp,
    onSnapshot,
    doc,
    getDoc,
    setDoc,
    runTransaction
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

/* ============================================================
   حفظ الطلبات + التحقق من أكواد الخصم + مزامنة المنتجات والباكدجات
   ============================================================ */

function normalizeCouponCode(value) {
    return String(value || '').trim().toLowerCase();
}

function couponExpired(coupon) {
    if (!coupon || !coupon.expiresAt) return false;
    const end = new Date(String(coupon.expiresAt) + 'T23:59:59');
    return Number.isFinite(end.getTime()) && Date.now() > end.getTime();
}

// التحقق من كود الخصم — يُستخدم في صفحة السلة قبل تطبيقه
window.firebaseValidateCoupon = async (code) => {
    const id = normalizeCouponCode(code);
    if (!id) return { ok: false, message: 'اكتب كود الخصم أولاً' };
    if (id.includes('/')) return { ok: false, message: 'كود الخصم غير صحيح' };

    try {
        const snap = await getDoc(doc(db, 'coupons', id));
        if (!snap.exists()) return { ok: false, message: 'كود الخصم غير موجود' };

        const c = snap.data() || {};
        if (c.active === false) return { ok: false, message: 'هذا الكود غير مفعل حالياً' };
        if (couponExpired(c)) return { ok: false, message: 'انتهت صلاحية هذا الكود' };

        const maxUses = Number(c.maxUses) || 0;
        const usedCount = Number(c.usedCount) || 0;
        if (maxUses > 0 && usedCount >= maxUses) {
            return { ok: false, message: 'تم استهلاك الحد الأقصى لاستخدام هذا الكود' };
        }

        return {
            ok: true,
            coupon: {
                code: String(c.code || id),
                type: c.type === 'fixed' ? 'fixed' : 'percent',
                value: Number(c.value) || 0,
                freeShipping: c.freeShipping === true,
                expiresAt: c.expiresAt || null,
                maxUses,
                usedCount
            }
        };
    } catch (err) {
        console.error('تعذر التحقق من كود الخصم:', err);
        return { ok: false, message: 'تعذر التحقق من الكود، حاول مرة أخرى' };
    }
};

// حفظ الطلب + زيادة عداد كود الخصم + خصم مخزون المنتجات/الأوزان/الباكدجات (Transaction)
window.firebaseSaveOrder = async (orderData) => {
    const orderRef = doc(collection(db, 'orders'));
    const payloadBase = { ...orderData, createdAt: serverTimestamp() };
    const couponCode = normalizeCouponCode(orderData && orderData.couponCode);
    const items = Array.isArray(orderData && orderData.items) ? orderData.items : [];
    const bundleItems = items.filter(i => i && (i.type === 'bundle' || i.bundleId) && i.bundleId);
    const productItems = items.filter(i => i && !(i.type === 'bundle' || i.bundleId) && i.id);

    try {
        await runTransaction(db, async (tx) => {
            let couponSnap = null;
            if (couponCode) {
                couponSnap = await tx.get(doc(db, 'coupons', couponCode));
            }

            // read bundles
            const bundleReads = [];
            const bundleQtyById = {};
            for (const item of bundleItems) {
                const bid = String(item.bundleId);
                const qty = Math.max(0, Number(item.qty) || 0);
                bundleQtyById[bid] = (bundleQtyById[bid] || 0) + qty;
            }
            for (const [bid, qty] of Object.entries(bundleQtyById)) {
                const ref = doc(db, 'bundles', bid);
                const snap = await tx.get(ref);
                if (snap.exists()) {
                    const data = snap.data() || {};
                    const stock = Number(data.stock);
                    if (Number.isFinite(stock) && stock < qty) {
                        throw new Error(`كمية الباكدج غير متاحة (${data.name || bid})`);
                    }
                    bundleReads.push({ ref, data, qty });
                }
            }

            // read products and prepare per-weight deductions
            const productReads = [];
            const productQtyById = {};
            const weightQtyByProduct = {}; // pid -> {label: qty}
            for (const item of productItems) {
                const pid = String(item.id);
                const qty = Math.max(0, Number(item.qty) || 0);
                productQtyById[pid] = (productQtyById[pid] || 0) + qty;
                const size = String(item.size || item.weight || '').trim();
                if (size && size !== 'حجم واحد' && size !== '—') {
                    weightQtyByProduct[pid] = weightQtyByProduct[pid] || {};
                    weightQtyByProduct[pid][size] = (weightQtyByProduct[pid][size] || 0) + qty;
                }
            }
            for (const [pid, qty] of Object.entries(productQtyById)) {
                const ref = doc(db, 'products', pid);
                const snap = await tx.get(ref);
                if (!snap.exists()) continue; // keep backward-compatible (product may be local-only)
                const data = snap.data() || {};
                const weights = Array.isArray(data.weights) ? data.weights.map(w => ({ ...w })) : [];
                const weightReq = weightQtyByProduct[pid] || {};
                if (Object.keys(weightReq).length && weights.length) {
                    for (const [label, wQty] of Object.entries(weightReq)) {
                        const w = weights.find(x => String(x.label || x.size || '').trim() === label);
                        if (w && Number.isFinite(Number(w.stock)) && Number(w.stock) < wQty) {
                            throw new Error(`الكمية غير متاحة للوزن ${label} (${data.name || pid})`);
                        }
                    }
                } else {
                    const stock = Number(data.stock);
                    if (Number.isFinite(stock) && stock < qty) {
                        throw new Error(`الكمية غير متاحة (${data.name || pid})`);
                    }
                }
                productReads.push({ ref, data, qty, weights, weightReq });
            }

            // coupon usage
            if (couponSnap && couponSnap.exists()) {
                const c = couponSnap.data() || {};
                const maxUses = Number(c.maxUses) || 0;
                const usedCount = Number(c.usedCount) || 0;
                if (c.active !== false && !couponExpired(c) && (maxUses <= 0 || usedCount < maxUses)) {
                    tx.update(couponSnap.ref, { usedCount: usedCount + 1 });
                }
            }

            // deduct bundles
            for (const { ref, data, qty } of bundleReads) {
                const stock = Number(data.stock);
                if (Number.isFinite(stock)) tx.update(ref, { stock: Math.max(0, stock - qty) });
            }

            // deduct products/weights
            for (const { ref, data, qty, weights, weightReq } of productReads) {
                const updates = {};
                if (Object.keys(weightReq).length && weights.length) {
                    let changed = false;
                    for (const [label, wQty] of Object.entries(weightReq)) {
                        const idx = weights.findIndex(x => String(x.label || x.size || '').trim() === label);
                        if (idx >= 0 && Number.isFinite(Number(weights[idx].stock))) {
                            weights[idx].stock = Math.max(0, Number(weights[idx].stock) - wQty);
                            changed = true;
                        }
                    }
                    if (changed) {
                        updates.weights = weights;
                        if (weights.every(w => Number.isFinite(Number(w.stock)))) {
                            updates.stock = weights.reduce((s, w) => s + (Number(w.stock) || 0), 0);
                        }
                    } else {
                        const stock = Number(data.stock);
                        if (Number.isFinite(stock)) updates.stock = Math.max(0, stock - qty);
                    }
                } else {
                    const stock = Number(data.stock);
                    if (Number.isFinite(stock)) updates.stock = Math.max(0, stock - qty);
                }
                if (Object.keys(updates).length) tx.update(ref, updates);
            }

            tx.set(orderRef, { ...payloadBase, stockDeducted: true });
        });
        return orderRef.id;
    } catch (err) {
        console.error('Error saving order with side effects: ', err);
        // في حالة فشل transaction (مثلاً تعارض/صلاحيات) نحفظ الطلب فقط كـ fallback
        try {
            await setDoc(orderRef, { ...payloadBase, stockDeducted: false });
            return orderRef.id;
        } catch (fallbackErr) {
            console.error('Error saving order: ', fallbackErr);
            return null;
        }
    }
};

// مزامنة المنتجات من Firestore
async function syncProducts() {
    try {
        const querySnapshot = await getDocs(collection(db, "products"));
        if (querySnapshot.empty) return;

        const firestoreProducts = [];
        querySnapshot.forEach((docSnap) => {
            const data = docSnap.data();
            // المنتجات الموقوفة من لوحة التحكم لا تظهر في المتجر
            if (data.available === false) return;
            firestoreProducts.push({
                id: docSnap.id,
                ...data
            });
        });

        if (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS)) {
            PRODUCTS.length = 0;
            firestoreProducts.forEach(p => PRODUCTS.push(p));

            if (typeof renderProducts === 'function') {
                renderProducts("#featured", p => p.featured, 8);
                renderProducts("#shopGrid");
            }
            if (typeof renderProductPage === 'function') {
                renderProductPage();
            }
            if (typeof window.renderStaticProductPage === 'function') {
                window.renderStaticProductPage();
            }
        }
    } catch (e) {
        console.error("Error syncing products: ", e);
    }
}

// مزامنة الباكدجات المفعّلة من Firestore وعرضها في المتجر
function listenBundles() {
    onSnapshot(
        collection(db, 'bundles'),
        (snapshot) => {
            const bundles = snapshot.docs
                .map(d => ({ id: d.id, ...d.data() }))
                .filter(b => b.active !== false)
                .sort((a, b) => {
                    const orderA = Number(a.sortOrder);
                    const orderB = Number(b.sortOrder);
                    if (Number.isFinite(orderA) && Number.isFinite(orderB) && orderA !== orderB) {
                        return orderA - orderB;
                    }
                    return String(a.name || '').localeCompare(String(b.name || ''), 'ar');
                });

            window.MIRAD_BUNDLES = bundles;
            document.dispatchEvent(new CustomEvent('mirad:bundles'));
        },
        (err) => console.warn('تعذر تحميل الباكدجات:', err)
    );
}

// تفعيل الدوال عبر window بحيث تكون متاحة للاستدعاء من أي مكان (اللوحة/المتجر/السلة/الكاشير)
window.listenBundles = listenBundles;
window.syncProducts = syncProducts;

// تشغيل المزامنة عند التحميل
syncProducts();
listenBundles();
