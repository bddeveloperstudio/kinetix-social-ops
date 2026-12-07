const OPS_CONFIG_KEY = "kinetix_platform_config_v1";

const DEFAULT_OPS_CONFIG = {
  companyName: "BD developer studio.com",
  locationEnabled: false,
  oneHourVideo: false,
  siteLocked: false,
  lockReason: "আপডেট চলছে, কিছুক্ষণ পর আবার চেষ্টা করুন।",
  lockEta: "সম্ভাব্য সময়: ১২ ঘণ্টা বা তার বেশি হতে পারে।",
  payoutReady: false,
  payoutMin: "500"
};

function readOpsConfig() {
  try {
    const raw = localStorage.getItem(OPS_CONFIG_KEY);
    return { ...DEFAULT_OPS_CONFIG, ...(raw ? JSON.parse(raw) : {}) };
  } catch {
    return { ...DEFAULT_OPS_CONFIG };
  }
}

function writeOpsConfig(cfg) {
  localStorage.setItem(OPS_CONFIG_KEY, JSON.stringify(cfg));
}

function renderOpsUI(cfg = readOpsConfig()) {
  document.getElementById("opsBrandSub").textContent = cfg.companyName || "BD developer studio.com";
  document.getElementById("siteLockedCb").checked = Boolean(cfg.siteLocked);
  document.getElementById("lockReasonInp").value = cfg.lockReason || "";
  document.getElementById("lockEtaInp").value = cfg.lockEta || "";
  document.getElementById("companyNameInp").value = cfg.companyName || "BD developer studio.com";
  document.getElementById("locationEnabledCb").checked = Boolean(cfg.locationEnabled);
  document.getElementById("oneHourVideoCb").checked = Boolean(cfg.oneHourVideo);
  document.getElementById("payoutReadyCb").checked = Boolean(cfg.payoutReady);
  document.getElementById("payoutMinInp").value = cfg.payoutMin || "500";

  document.getElementById("lockStatusBox").textContent =
    `Lockdown: ${cfg.siteLocked ? "ON (সাইট লকড)" : "OFF (সাইট সচল)"}`;

  document.getElementById("summaryBox").textContent =
    `Company: ${cfg.companyName} | Video: ${cfg.oneHourVideo ? "1 Hour" : "10 Min"} | ` +
    `Location: ${cfg.locationEnabled ? "ON" : "OFF"} | Payout Ready: ${cfg.payoutReady ? "ON" : "OFF"}`;
}

function saveOpsConfig() {
  const prev = readOpsConfig();
  const next = {
    ...prev,
    siteLocked: Boolean(document.getElementById("siteLockedCb").checked),
    lockReason: String(document.getElementById("lockReasonInp").value ?? "").trim() || DEFAULT_OPS_CONFIG.lockReason,
    lockEta: String(document.getElementById("lockEtaInp").value ?? "").trim() || DEFAULT_OPS_CONFIG.lockEta,
    companyName: String(document.getElementById("companyNameInp").value ?? "").trim() || DEFAULT_OPS_CONFIG.companyName,
    locationEnabled: Boolean(document.getElementById("locationEnabledCb").checked),
    oneHourVideo: Boolean(document.getElementById("oneHourVideoCb").checked),
    payoutReady: Boolean(document.getElementById("payoutReadyCb").checked),
    payoutMin: String(document.getElementById("payoutMinInp").value ?? "").trim() || "500"
  };

  writeOpsConfig(next);
  renderOpsUI(next);
  showOpsToast("অ্যাডমিন সেটিংস সেভ হয়েছে।");
}

function resetDefaults() {
  writeOpsConfig({ ...DEFAULT_OPS_CONFIG });
  renderOpsUI({ ...DEFAULT_OPS_CONFIG });
  showOpsToast("ডিফল্ট সেটিংস রিসেট হয়েছে।");
}

function showOpsToast(msg) {
  const el = document.getElementById("opsToast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(window._opsToastTimer);
  window._opsToastTimer = setTimeout(() => el.classList.remove("show"), 2400);
}

document.addEventListener("DOMContentLoaded", () => {
  renderOpsUI();
});