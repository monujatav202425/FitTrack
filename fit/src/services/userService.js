import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { db } from "../firebase";

const USERS_COLLECTION = "users";
const ALLOWED_GENDERS = new Set(["prefer-not-to-say", "male", "female", "other"]);

function toOptionalNumber(value) {
  if (value === undefined || value === null || value === "") return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function normalizeGender(value) {
  return ALLOWED_GENDERS.has(value) ? value : "prefer-not-to-say";
}

function formatProfileDoc(uid, data) {
  if (!data) return null;
  return {
    _id: uid,
    uid,
    name: data.name || "",
    email: data.email || "",
    age: data.age ?? null,
    heightCm: data.heightCm ?? null,
    gender: normalizeGender(data.gender),
    isAdmin: Boolean(data.isAdmin),
    createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : data.createdAt || null,
    updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : data.updatedAt || null,
  };
}

export function formatFirebaseError(error, fallbackMessage = "Something went wrong. Please try again.") {
  const code = error?.code || "";
  const messages = {
    "auth/email-already-in-use": "An account with this email already exists.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/invalid-credential": "Invalid email or password.",
    "auth/wrong-password": "Invalid email or password.",
    "auth/user-not-found": "No account found with this email.",
    "auth/weak-password": "Password must contain at least 8 characters.",
    "auth/too-many-requests": "Too many attempts. Please wait a moment and try again.",
    "auth/operation-not-allowed":
      "This sign-in provider is not enabled yet in Firebase Console (Authentication → Sign-in method).",
    "auth/popup-closed-by-user": "Sign-in popup was closed before completing.",
    "auth/cancelled-popup-request": "Another sign-in popup is already open.",
    "auth/popup-blocked": "Popup was blocked by your browser. Please allow popups for this site.",
    "auth/unauthorized-domain":
      "This domain is not authorized in Firebase Console (Authentication → Settings → Authorized domains).",
    "auth/account-exists-with-different-credential":
      "An account already exists with this email using a different sign-in method. Sign in with that method first.",
    "auth/network-request-failed": "Network error. Check your connection and try again.",
    "permission-denied":
      "Firestore permission denied. Deploy firestore.rules or check your Firestore database rules.",
    "not-found": "Firestore database not found. Make sure Firestore is created in Firebase Console.",
    unavailable: "Firestore is temporarily unavailable. Check your connection and try again.",
  };

  const message = messages[code] || error?.message || fallbackMessage;
  const wrapped = new Error(message);
  wrapped.code = code;
  wrapped.response = { data: { message } };
  return wrapped;
}

export async function getUserProfile(uid) {
  const ref = doc(db, USERS_COLLECTION, uid);
  const snapshot = await getDoc(ref);
  if (!snapshot.exists()) return null;
  return formatProfileDoc(uid, snapshot.data());
}

export async function createUserProfile(firebaseUser, details = {}) {
  const ref = doc(db, USERS_COLLECTION, firebaseUser.uid);
  const email = (firebaseUser.email || details.email || "").trim().toLowerCase();
  const payload = {
    name: String(details.name || firebaseUser.displayName || "FitTrack Member").trim().slice(0, 80),
    email,
    age: toOptionalNumber(details.age),
    heightCm: toOptionalNumber(details.heightCm),
    gender: normalizeGender(details.gender),
    isAdmin: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(ref, payload);
  return (
    (await getUserProfile(firebaseUser.uid)) ||
    formatProfileDoc(firebaseUser.uid, {
      ...payload,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })
  );
}

export async function ensureUserProfile(firebaseUser) {
  const existing = await getUserProfile(firebaseUser.uid);
  if (existing) return existing;
  return createUserProfile(firebaseUser, {
    name: firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "FitTrack Member",
  });
}

export async function updateUserProfile(uid, updates) {
  const ref = doc(db, USERS_COLLECTION, uid);
  const payload = {
    name: String(updates.name || "").trim().slice(0, 80),
    age: toOptionalNumber(updates.age),
    heightCm: toOptionalNumber(updates.heightCm),
    gender: normalizeGender(updates.gender),
    updatedAt: serverTimestamp(),
  };

  await updateDoc(ref, payload);
  return getUserProfile(uid);
}
