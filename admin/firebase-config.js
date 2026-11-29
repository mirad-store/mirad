import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCEnx8r0t6jMpAnFenXGn1-xrG78-ZUjdM",
  authDomain: "mirad-store.firebaseapp.com",
  projectId: "mirad-store",
  storageBucket: "mirad-store.firebasestorage.app",
  messagingSenderId: "460208650372",
  appId: "1:460208650372:web:c0f0ba3944133e396aead1",
  measurementId: "G-0CV6CHV7XB"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export { app, auth, db, firebaseConfig };
