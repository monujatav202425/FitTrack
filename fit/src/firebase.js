import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getAnalytics, isSupported } from "firebase/analytics";

const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY || "AIzaSyDudXNiVOaQ58bFdPyRzhxJPaRZLVPkcOM",
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN || "fittrack-cd0eb.firebaseapp.com",
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID || "fittrack-cd0eb",
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET || "fittrack-cd0eb.firebasestorage.app",
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID || "546182197809",
  appId: process.env.REACT_APP_FIREBASE_APP_ID || "1:546182197809:web:577959867e1bfe39a0db10",
  measurementId: process.env.REACT_APP_FIREBASE_MEASUREMENT_ID || "G-PCGCLFYMN9",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let analytics = null;
if (typeof window !== "undefined") {
  isSupported()
    .then((supported) => {
      if (supported) {
        analytics = getAnalytics(app);
      }
    })
    .catch(() => {
      // Analytics is optional and may be unavailable in restricted environments.
    });
}

export { app, auth, db, analytics };
