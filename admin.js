const OPS_DEFAULT_PASSKEY = "KINETIX-OPS-2026";
const OPS_CUSTOM_PASSKEY_KEY = "kinetix_ops_passkey_v1";
const OPS_SESSION_KEY = "kinetix_ops_unlocked_v1";
const OPS_CONFIG_KEY = "kinetix_platform_config_v1";
const KINETIX_SEC_KEY = "kinetix_security_state_v1";
const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;

function readOpsStore(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeOpsStore(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getActiveAdminPasskey() {
  const saved = localStorage.getItem(OPS_CUSTOM_PASSKEY_KEY);
  return saved && saved.trim().length >= 6 ? saved.trim() : OPS_DEFAULT_PASSKEY;
}

function getOpsConfig() {
  return {
    language: "bn",
    adTitle: "BD developer studio.com",
    adBody: "নিরাপদ, হালকা ও নিয়ন্ত্রিত সোশ্যাল নেটওয়ার্ক।",
    videoCallEnabled: false,
    chatRetentionHours: 48,
    ...readOpsStore(OPS_CONFIG_KEY, {})
  };
}

function getSecurityRecord() {
  return {
    userBanUntil: 0,
    lockdownUntil: 0,
    lockdownReason: "",
    failedAttempts: 0,
    ...readOpsStore(KINETIX_SEC_KEY, {})
  };
}

function isOpsUnlocked() {
  return sessionStorage.getItem(OPS_SESSION_KEY) === "1";
}

function syncAdminGate() {
  const gate = document.getElementById("opsGate");
  const workspace = document.getElementById("opsWorkspace");
  const unlocked = isOpsUnlocked();
  if (gate) gate.classList.toggle("active", !unlocked);
  if (workspace) workspace.classList.toggle("hidden", !unlocked);
}

function unlockAdminPanel() {
  const input = document.getElementById("adminCodeInput");
  const code = String(input?.value ?? "").trim();

  if (code !== getActiveAdminPasskey()) {
    showOpsToast("ভুল অ্যাডমিন পাসওয়ার্ড! সঠিক পাসওয়ার্ড দিন।");
    return;
  }

  sessionStorage.setItem(OPS_SESSION_KEY, "1");
  if (input) input.value = "";
  syncAdminGate();
  refreshAdminPanelUI();
  showOpsToast("Admin Panel unlocked.");
}

function lockAdminPanel() {
  sessionStorage.removeItem(OPS_SESSION_KEY);
  syncAdminGate();
  showOpsToast("Admin Panel locked.");
}

function updateStrongAdminPassword() {
  const currEl = document.getElementById("currentAdminPassInput");
  const nextEl = document.getElementById("newAdminPassInput");
  const confEl = document.getElementById("confirmAdminPassInput");

  const curr = String(currEl?.value ?? "").trim();
  const next = String(nextEl?.value ?? "").trim();
  const conf = String(confEl?.value ?? "").trim();

  if (curr !== getActiveAdminPasskey()) {
    showOpsToast("বর্তমান পাসওয়ার্ড সঠিক নয়।");
    return;
  }

  if (next.length < 8) {
    showOpsToast("নতুন শক্তিশালী পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।");
    return;
  }

  if (next !== conf) {
    showOpsToast("নতুন পাসওয়ার্ড ও কনফার্ম পাসওয়ার্ড মেলেনি।");
    return;
  }

  localStorage.setItem(OPS_CUSTOM_PASSKEY_KEY, next);
  sessionStorage.removeItem(OPS_SESSION_KEY);

  if (currEl) currEl.value = "";
  if (nextEl) nextEl.value = "";
  if (confEl) confEl.value = "";

  syncAdminGate();
  showOpsToast("নতুন শক্তিশালী পাসওয়ার্ড সেভ হয়েছে! আবার লগইন করুন।");
}

function formatRemaining(ms) {
  const diff = Math.max(0, ms - Date.now());
  const h = Math.floor(diff / (1000 * 60 * 60));
  const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return `${h}h ${m}m`;
}

function clearUserBan24h() {
  const sec = getSecurityRecord();
  sec.userBanUntil = 0;
  writeOpsStore(KINETIX_SEC_KEY, sec);
  window.KinetixOpsFirebase?.clearTargetUserBanCloud?.("").catch(() => {});
  refreshAdminPanelUI();
  showOpsToast("২৪ ঘণ্টার ইউজার ব্লক রিসেট করা হয়েছে।");
}

function triggerLockdown24h() {
  const reason = String(document.getElementById("lockdownReasonInput")?.value ?? "").trim()
    || "অ্যাডমিন কর্তৃক ২৪ ঘণ্টার প্রাইভেট লকডাউন সক্রিয় করা হয়েছে।";
  const lockdownUntil = Date.now() + TWENTY_FOUR_HOURS;
  const sec = getSecurityRecord();
  sec.lockdownUntil = lockdownUntil;
  sec.lockdownReason = reason;
  sec.failedAttempts = 0;
  writeOpsStore(KINETIX_SEC_KEY, sec);
  window.KinetixOpsFirebase?.setSecurityLockdownCloud?.(lockdownUntil, reason).catch(() => {});
  refreshAdminPanelUI();
  showOpsToast("২৪ ঘণ্টার প্রাইভেট লকডাউন চালু হয়েছে।");
}

function clearLockdown24h() {
  const sec = getSecurityRecord();
  sec.lockdownUntil = 0;
  sec.lockdownReason = "";
  sec.failedAttempts = 0;
  writeOpsStore(KINETIX_SEC_KEY, sec);
  window.KinetixOpsFirebase?.setSecurityLockdownCloud?.(0, "").catch(() => {});
  refreshAdminPanelUI();
  showOpsToast("লকডাউন তুলে নেওয়া হয়েছে।");
}

function toggleVideoCallModule(enabled) {
  const cfg = getOpsConfig();
  cfg.videoCallEnabled = Boolean(enabled);
  writeOpsStore(OPS_CONFIG_KEY, cfg);
  window.KinetixOpsFirebase?.setVideoCallEnabledCloud?.(cfg.videoCallEnabled).catch(() => {});
  refreshAdminPanelUI();
  showOpsToast(cfg.videoCallEnabled ? "Video Call Module ON করা হয়েছে।" : "Video Call Module OFF করা হয়েছে।");
}

function savePlatformSettings() {
  const cfg = getOpsConfig();
  cfg.language = document.getElementById("opsLangSelect")?.value || "bn";
  cfg.adTitle = String(document.getElementById("companyAdTitle")?.value ?? "").trim() || "BD developer studio.com";
  cfg.adBody = String(document.getElementById("companyAdBody")?.value ?? "").trim() || "নিরাপদ, হালকা ও নিয়ন্ত্রিত সোশ্যাল নেটওয়ার্ক।";
  writeOpsStore(OPS_CONFIG_KEY, cfg);
  window.KinetixOpsFirebase?.saveOpsConfigCloud?.(cfg).catch(() => {});
  showOpsToast("কোম্পানির অ্যাড ও ভাষা সেটিংস সেভ হয়েছে।");
}

function refreshAdminPanelUI() {
  const cfg = getOpsConfig();
  const sec = getSecurityRecord();

  const toggle = document.getElementById("videoCallToggle");
  const vcStatus = document.getElementById("videoCallStatusText");
  if (toggle) toggle.checked = Boolean(cfg.videoCallEnabled);
  if (vcStatus) {
    vcStatus.textContent = cfg.videoCallEnabled
      ? "Video Call Module Status: ON (Admin Enabled)"
      : "Video Call Module Status: OFF BY DEFAULT (Lightweight & Safe)";
  }

  const langSel = document.getElementById("opsLangSelect");
  const titleInp = document.getElementById("companyAdTitle");
  const bodyInp = document.getElementById("companyAdBody");
  if (langSel) langSel.value = cfg.language;
  if (titleInp && document.activeElement !== titleInp) titleInp.value = cfg.adTitle;
  if (bodyInp && document.activeElement !== bodyInp) bodyInp.value = cfg.adBody;

  const secBox = document.getElementById("securityStatusBox");
  if (secBox) {
    const userBanActive = Date.now() < (sec.userBanUntil || 0);
    const lockActive = Date.now() < (sec.lockdownUntil || 0);
    secBox.textContent =
      `User Ban (24h): ${userBanActive ? formatRemaining(sec.userBanUntil) : "None"} | ` +
      `Lockdown (24h): ${lockActive ? formatRemaining(sec.lockdownUntil) : "Inactive"}`;
  }
}

function showOpsToast(msg) {
  const el = document.getElementById("opsToast");
  if (!el) return;
  el.textContent = String(msg ?? "");
  el.classList.add("show");
  clearTimeout(window._opsToastTimer);
  window._opsToastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}

document.addEventListener("DOMContentLoaded", () => {
  syncAdminGate();
  refreshAdminPanelUI();
});