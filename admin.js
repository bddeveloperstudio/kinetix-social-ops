const OPS_SESSION_KEY = "kinetix_ops_unlocked_v1";
const OPS_SEC_KEY = "kinetix_security_state_v1";
const OPS_CONFIG_KEY = "kinetix_ops_config_v1";
const OPS_24H_MS = 24 * 60 * 60 * 1000;

// Replace in production with strong verification via Firebase Auth / custom claims
const OPS_PASSKEY_HASH = "KINETIX-OPS-2026";

function readOpsStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeOpsStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function defaultOpsConfig() {
  return {
    videoCallEnabled: false, // Strictly OFF by default until admin enables it
    defaultLang: "bn",
    adBrand: "BD developer studio.com",
    adTitle: "Kinetix Social — Fast & Moderated Network",
    adDescription: "শুধু লেখা ও ছবি পোস্ট, নিরাপদ চ্যাট এবং স্মার্ট কন্ট্রোলের জন্য তৈরি আধুনিক ওয়েব প্ল্যাটফর্ম।"
  };
}

function getOpsConfig() {
  return { ...defaultOpsConfig(), ...readOpsStorage(OPS_CONFIG_KEY, {}) };
}

function saveOpsConfig(cfg) {
  writeOpsStorage(OPS_CONFIG_KEY, cfg);
}

function showOpsToast(msg) {
  const el = document.getElementById("opsToast");
  if (!el) return;
  el.textContent = String(msg ?? "");
  el.classList.add("show");
  clearTimeout(window._opsToastTimer);
  window._opsToastTimer = setTimeout(() => {
    el.classList.remove("show");
  }, 2600);
}

function unlockAdminPanel() {
  const input = document.getElementById("adminCodeInput");
  const code = String(input?.value ?? "").trim();

  if (code !== OPS_PASSKEY_HASH) {
    showOpsToast("ভুল অ্যাডমিন কী! অনুমোদিত কী দিন।");
    return;
  }

  sessionStorage.setItem(OPS_SESSION_KEY, "1");
  if (input) input.value = "";
  syncAdminGate();
  refreshAdminStatus();
  showOpsToast("Admin Panel unlocked.");
}

function lockAdminPanel() {
  sessionStorage.removeItem(OPS_SESSION_KEY);
  syncAdminGate();
  showOpsToast("Admin Panel locked.");
}

function syncAdminGate() {
  const gate = document.getElementById("adminGate");
  if (!gate) return;
  const unlocked = sessionStorage.getItem(OPS_SESSION_KEY) === "1";
  gate.classList.toggle("active", !unlocked);
}

function clearUserBan24h() {
  const sec = readOpsStorage(OPS_SEC_KEY, {});
  sec.userBanUntil = 0;
  writeOpsStorage(OPS_SEC_KEY, sec);
  refreshAdminStatus();
  showOpsToast("24h User Ban cleared.");
}

function clearLockdown24h() {
  const sec = readOpsStorage(OPS_SEC_KEY, {});
  sec.lockdownUntil = 0;
  sec.lockdownReason = "";
  sec.failedAttempts = 0;
  writeOpsStorage(OPS_SEC_KEY, sec);
  refreshAdminStatus();
  showOpsToast("24h Lockdown cleared.");
}

function triggerManualLockdown24h() {
  const sec = readOpsStorage(OPS_SEC_KEY, {});
  sec.lockdownUntil = Date.now() + OPS_24H_MS;
  sec.lockdownReason = "অ্যাডমিন প্যানেল থেকে ২৪ ঘণ্টার প্রাইভেট লকডাউন চালু করা হয়েছে।";
  writeOpsStorage(OPS_SEC_KEY, sec);
  refreshAdminStatus();
  showOpsToast("24h Lockdown activated.");
}

function toggleVideoCallFlag(enabled) {
  const cfg = getOpsConfig();
  cfg.videoCallEnabled = Boolean(enabled);
  saveOpsConfig(cfg);
  refreshAdminStatus();
  showOpsToast(cfg.videoCallEnabled ? "Video Call set to ON (Admin)." : "Video Call set to OFF (Safe default).");
}

function saveOpsSettings() {
  const cfg = getOpsConfig();
  cfg.adBrand = String(document.getElementById("adBrandInput")?.value ?? "").trim() || "BD developer studio.com";
  cfg.adTitle = String(document.getElementById("adTitleInput")?.value ?? "").trim() || cfg.adTitle;
  cfg.adDescription = String(document.getElementById("adDescInput")?.value ?? "").trim() || cfg.adDescription;
  cfg.defaultLang = String(document.getElementById("defaultLangSelect")?.value ?? "bn");

  saveOpsConfig(cfg);
  localStorage.setItem("kinetix_lang_v1", cfg.defaultLang);
  refreshAdminStatus();
  showOpsToast("Settings saved.");
}

function refreshAdminStatus() {
  const sec = readOpsStorage(OPS_SEC_KEY, {});
  const cfg = getOpsConfig();

  const banActive = Date.now() < (sec.userBanUntil || 0);
  const lockActive = Date.now() < (sec.lockdownUntil || 0);

  const secBox = document.getElementById("securityStatusText");
  if (secBox) {
    secBox.textContent = `User 24h Ban: ${banActive ? "ACTIVE" : "CLEAR"} | System 24h Lockdown: ${lockActive ? "ACTIVE" : "CLEAR"}`;
  }

  const toggleEl = document.getElementById("videoCallToggle");
  if (toggleEl) toggleEl.checked = Boolean(cfg.videoCallEnabled);

  const vcBox = document.getElementById("videoCallStateText");
  if (vcBox) {
    vcBox.textContent = cfg.videoCallEnabled
      ? "Video Call Module Status: ENABLED (Admin Override)"
      : "Video Call Module Status: OFF BY DEFAULT (Lightweight & Safe)";
  }

  const brandEl = document.getElementById("adBrandInput");
  const titleEl = document.getElementById("adTitleInput");
  const descEl = document.getElementById("adDescInput");
  const langEl = document.getElementById("defaultLangSelect");

  if (brandEl && document.activeElement !== brandEl) brandEl.value = cfg.adBrand;
  if (titleEl && document.activeElement !== titleEl) titleEl.value = cfg.adTitle;
  if (descEl && document.activeElement !== descEl) descEl.value = cfg.adDescription;
  if (langEl && document.activeElement !== langEl) langEl.value = cfg.defaultLang;
}

document.addEventListener("DOMContentLoaded", () => {
  syncAdminGate();
  refreshAdminStatus();
});