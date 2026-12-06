import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCWUdpBQCJ2rYxadZakRXO3US_p3h2OF04",
  authDomain: "bd-developer-studio.firebaseapp.com",
  projectId: "bd-developer-studio",
  storageBucket: "bd-developer-studio.firebasestorage.app",
  messagingSenderId: "260900785093",
  appId: "1:260900785093:web:e2f5110580e0212be019ac",
  measurementId: "G-W3NYWP091B"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const CONFIG_DOC = doc(db, "platformConfig", "main");

async function signInOpsAdmin(email, password) {
  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const snap = await getDoc(doc(db, "users", cred.user.uid));
    const role = snap.exists() ? snap.data().role : "user";
    if (role !== "admin") {
      await signOut(auth);
      return { ok: false, error: "এই অ্যাকাউন্টে অ্যাডমিন অনুমতি নেই।" };
    }
    return { ok: true, user: cred.user };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

async function saveOpsConfigCloud(partialConfig) {
  await setDoc(CONFIG_DOC, {
    ...partialConfig,
    chatRetentionHours: 48,
    updatedBy: auth.currentUser?.uid || "ops",
    updatedAt: serverTimestamp()
  }, { merge: true });
}

async function setVideoCallEnabledCloud(enabled) {
  await setDoc(CONFIG_DOC, {
    videoCallEnabled: Boolean(enabled),
    updatedAt: serverTimestamp()
  }, { merge: true });
}

async function setSecurityLockdownCloud(lockdownUntil, reason = "") {
  await setDoc(CONFIG_DOC, {
    lockdownUntil: Number(lockdownUntil) || 0,
    lockdownReason: String(reason || ""),
    updatedAt: serverTimestamp()
  }, { merge: true });
}

async function clearTargetUserBanCloud(targetUid) {
  if (!targetUid) return;
  await updateDoc(doc(db, "users", targetUid), { bannedUntil: 0 });
}

window.KinetixOpsFirebase = {
  app,
  auth,
  db,
  signInOpsAdmin,
  saveOpsConfigCloud,
  setVideoCallEnabledCloud,
  setSecurityLockdownCloud,
  clearTargetUserBanCloud
};