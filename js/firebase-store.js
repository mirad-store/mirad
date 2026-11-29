import { db } from '../admin/firebase-config.js';
import { collection, addDoc, getDocs, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// وظيفة حفظ الطلب
window.firebaseSaveOrder = async (orderData) => {
    try {
        await addDoc(collection(db, "orders"), {
            ...orderData,
            createdAt: serverTimestamp()
        });
        console.log("Order saved to Firestore");
    } catch (e) {
        console.error("Error saving order: ", e);
    }
};

// وظيفة تحديث المنتجات من Firestore (اختياري)
async function syncProducts() {
    try {
        const querySnapshot = await getDocs(collection(db, "products"));
        if (!querySnapshot.empty) {
            const firestoreProducts = [];
            querySnapshot.forEach((doc) => {
                const data = doc.data();
                firestoreProducts.push({
                    id: doc.id, // استخدام ID المستند كـ ID للمنتج
                    ...data
                });
            });
            
            // تحديث المصفوفة العالمية PRODUCTS إذا كانت موجودة
            if (window.PRODUCTS) {
                // ندمج أو نستبدل. هنا سنستبدل لتسهيل الإدارة من لوحة التحكم
                // ولكن سنحافظ على المنتجات التي لم تُحذف من الكود الأصلي إذا لزم الأمر
                // للتبسيط: سنستبدل المصفوفة بالكامل لو فيها بيانات
                window.PRODUCTS = firestoreProducts;
                
                // إعادة رندر المنتجات في الصفحة الحالية
                if (typeof renderProducts === 'function') {
                    renderProducts("#featured", p => p.featured, 8);
                    renderProducts("#shopGrid");
                }
                if (typeof renderProductPage === 'function') {
                    renderProductPage();
                }
            }
        }
    } catch (e) {
        console.error("Error syncing products: ", e);
    }
}

// تشغيل المزامنة عند التحميل
syncProducts();
