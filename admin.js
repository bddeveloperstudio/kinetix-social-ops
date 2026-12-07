const OPS_DEFAULT_PASSKEY = "KINETIX-OPS-2026";
const OPS_CUSTOM_PASSKEY_KEY = "kinetix_ops_passkey_v1";
const OPS_SESSION_KEY = "kinetix_ops_unlocked_v1";
const OPS_CONFIG_KEY = "kinetix_platform_config_v1";
const KINETIX_SEC_KEY = "kinetix_security_state_v1";
const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;

let opsLoadedUsers = [];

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
    companyName: "BD developer studio.com",
    locationEnabled: false, // Default OFF until demand increases
    language: "bn",
    adsenseEnabled: false,
    adsenseClient: "",
    adsenseSlot: "",
    adTitle: "BD developer studio.com",
    adBody: "নিরাপদ, হালকা ও নিয়ন্ত্রিত সোশ্যাল নেটওয়ার্ক।",
    customLinks: [],
    themeColors: {
      one: "#7c3aed",
      two: "#06b6d4",
      three: "#ec4899"
    },
    layoutMode: "standard",
    cardRadius: "16px",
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
  loadUsersFromCloud();
  showOpsToast("Admin Panel unlocked.");
}

function lockAdminPanel() {
  sessionStorage.removeItem(OPS_SESSION_KEY);
  syncAdminGate();
  showOpsToast("Admin Panel locked.");
}

function toggleLocationFeature(enabled) {
  const cfg = getOpsConfig();
  cfg.locationEnabled = Boolean(enabled);
  writeOpsStore(OPS_CONFIG_KEY, cfg);
  window.KinetixOpsFirebase?.saveOpsConfigCloud?.({ locationEnabled: cfg.locationEnabled }).catch(() => {});
  refreshAdminPanelUI();
  showOpsToast(cfg.locationEnabled ? "Location অপশন ON করা হয়েছে।" : "Location অপশন OFF করা হয়েছে।");
}

function saveCompanyAndFeatureSettings() {
  const nameInput = document.getElementById("companyNameInput");
  const locToggle = document.getElementById("locationFeatureToggle");

  const cfg = getOpsConfig();
  const nextName = String(nameInput?.value ?? "").trim();
  if (nextName) {
    cfg.companyName = nextName;
  }
  cfg.locationEnabled = Boolean(locToggle?.checked);

  writeOpsStore(OPS_CONFIG_KEY, cfg);
  window.KinetixOpsFirebase?.saveOpsConfigCloud?.({
    companyName: cfg.companyName,
    locationEnabled: cfg.locationEnabled
  }).catch(() => {});

  refreshAdminPanelUI();
  showOpsToast("কোম্পানির নাম ও লোকেশন সেটিংস সেভ হয়েছে।");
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
  cfg.adsenseEnabled = Boolean(document.getElementById("adsenseEnabledToggle")?.checked);
  cfg.adsenseClient = String(document.getElementById("adsenseClientInput")?.value ?? "").trim();
  cfg.adsenseSlot = String(document.getElementById("adsenseSlotInput")?.value ?? "").trim();
  cfg.adTitle = String(document.getElementById("companyAdTitle")?.value ?? "").trim() || cfg.companyName;
  cfg.adBody = String(document.getElementById("companyAdBody")?.value ?? "").trim() || "নিরাপদ, হালকা ও নিয়ন্ত্রিত সোশ্যাল নেটওয়ার্ক।";

  writeOpsStore(OPS_CONFIG_KEY, cfg);
  window.KinetixOpsFirebase?.saveOpsConfigCloud?.(cfg).catch(() => {});
  showOpsToast("AdSense, কোম্পানির অ্যাড ও ভাষা সেটিংস সেভ হয়েছে।");
}

function addCustomPlatformLink() {
  const label = String(document.getElementById("customLinkLabel")?.value ?? "").trim();
  const url = String(document.getElementById("customLinkUrl")?.value ?? "").trim();

  if (!label || !/^https?:\/\//i.test(url)) {
    showOpsToast("লিংকের নাম ও সঠিক https:// লিংক দিন।");
    return;
  }

  const cfg = getOpsConfig();
  const links = Array.isArray(cfg.customLinks) ? cfg.customLinks : [];
  links.push({ id: String(Date.now()), label, url });
  cfg.customLinks = links.slice(0, 20);

  writeOpsStore(OPS_CONFIG_KEY, cfg);
  window.KinetixOpsFirebase?.saveOpsConfigCloud?.({ customLinks: cfg.customLinks }).catch(() => {});

  document.getElementById("customLinkLabel").value = "";
  document.getElementById("customLinkUrl").value = "";
  renderCustomLinks();
  showOpsToast("নতুন লিংক যোগ করা হয়েছে।");
}

function removeCustomPlatformLink(id) {
  const cfg = getOpsConfig();
  cfg.customLinks = (cfg.customLinks || []).filter((item) => item.id !== id);
  writeOpsStore(OPS_CONFIG_KEY, cfg);
  window.KinetixOpsFirebase?.saveOpsConfigCloud?.({ customLinks: cfg.customLinks }).catch(() => {});
  renderCustomLinks();
  showOpsToast("লিংক মুছে ফেলা হয়েছে।");
}

function renderCustomLinks() {
  const box = document.getElementById("customLinksList");
  if (!box) return;
  const links = getOpsConfig().customLinks || [];

  if (!links.length) {
    box.innerHTML = `<div class="item-box"><span class="muted">এখনো কোনো বাড়তি লিংক যোগ করা হয়নি।</span></div>`;
    return;
  }

  box.innerHTML = links.map((item) => `
    <div class="item-box">
      <div>
        <strong>${escapeHtml(item.label)}</strong>
        <div class="muted">${escapeHtml(item.url)}</div>
      </div>
      <button type="button" class="btn-secondary" onclick="removeCustomPlatformLink('${escapeHtml(item.id)}')">Delete</button>
    </div>
  `).join("");
}

async function loadUsersFromCloud() {
  const box = document.getElementById("usersListBox");
  const fb = window.KinetixOpsFirebase;
  if (!fb?.db) return;

  try {
    const { collection, getDocs, limit, query } = await import("https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js");
    const snap = await getDocs(query(collection(fb.db, "users"), limit(50)));
    opsLoadedUsers = snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
    renderUsersDirectory();
  } catch (err) {
    if (box) {
      box.innerHTML = `<div class="item-box"><span class="muted">ইউজার তালিকা লোড করতে Firebase Auth/Admin অনুমতি প্রয়োজন: ${escapeHtml(err.message)}</span></div>`;
    }
  }
}

function renderUsersDirectory() {
  const box = document.getElementById("usersListBox");
  if (!box) return;
  const term = String(document.getElementById("userSearchInput")?.value ?? "").trim().toLowerCase();

  const filtered = opsLoadedUsers.filter((u) => {
    if (!term) return true;
    return String(u.name || "").toLowerCase().includes(term)
      || String(u.email || "").toLowerCase().includes(term)
      || String(u.uid || "").toLowerCase().includes(term)
      || String(u.role || "").toLowerCase().includes(term);
  });

  if (!filtered.length) {
    box.innerHTML = `<div class="item-box"><span class="muted">কোনো ইউজার পাওয়া যায়নি।</span></div>`;
    return;
  }

  box.innerHTML = filtered.map((u) => {
    const banned = Number(u.bannedUntil || 0) > Date.now();
    return `
      <div class="item-box">
        <div>
          <strong>${escapeHtml(u.name || "User")}</strong>
          <span class="ops-badge">${escapeHtml(u.role || "user")}</span>
          <div class="muted">${escapeHtml(u.email || "No email")} • UID: ${escapeHtml(u.uid)}</div>
        </div>
        <div>${banned ? "24h Banned" : "Active"}</div>
      </div>
    `;
  }).join("");
}

function applyDesignAndLayout() {
  const one = document.getElementById("themeColorOne")?.value || "#7c3aed";
  const two = document.getElementById("themeColorTwo")?.value || "#06b6d4";
  const three = document.getElementById("themeColorThree")?.value || "#ec4899";
  const layoutMode = document.getElementById("layoutModeSelect")?.value || "standard";
  const cardRadius = document.getElementById("cardRadiusSelect")?.value || "16px";

  const cfg = getOpsConfig();
  cfg.themeColors = { one, two, three };
  cfg.layoutMode = layoutMode;
  cfg.cardRadius = cardRadius;

  writeOpsStore(OPS_CONFIG_KEY, cfg);
  window.KinetixOpsFirebase?.saveOpsConfigCloud?.({
    themeColors: cfg.themeColors,
    layoutMode: cfg.layoutMode,
    cardRadius: cfg.cardRadius
  }).catch(() => {});

  paintDesignAndLayout(cfg);
  showOpsToast("ডিজাইন, রঙ ও লেআউট পরিবর্তন সেভ হয়েছে।");
}

function resetDesignAndLayout() {
  const cfg = getOpsConfig();
  cfg.themeColors = { one: "#7c3aed", two: "#06b6d4", three: "#ec4899" };
  cfg.layoutMode = "standard";
  cfg.cardRadius = "16px";
  writeOpsStore(OPS_CONFIG_KEY, cfg);
  window.KinetixOpsFirebase?.saveOpsConfigCloud?.({
    themeColors: cfg.themeColors,
    layoutMode: cfg.layoutMode,
    cardRadius: cfg.cardRadius
  }).catch(() => {});
  refreshAdminPanelUI();
  showOpsToast("ডিফল্ট ডিজাইন ও লেআউট রিসেট হয়েছে।");
}

function paintDesignAndLayout(cfg) {
  const root = document.documentElement;
  const c = cfg.themeColors || { one: "#7c3aed", two: "#06b6d4", three: "#ec4899" };
  root.style.setProperty("--accent-one", c.one);
  root.style.setProperty("--accent-two", c.two);
  root.style.setProperty("--accent-three", c.three);
  root.style.setProperty("--card-radius", cfg.cardRadius || "16px");
  document.body.setAttribute("data-layout", cfg.layoutMode || "standard");
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function refreshAdminPanelUI() {
  const cfg = getOpsConfig();
  const sec = getSecurityRecord();
  paintDesignAndLayout(cfg);

  const brandEl = document.getElementById("opsCompanyBrand");
  const gateBrandEl = document.getElementById("gateCompanyLabel");
  const compInput = document.getElementById("companyNameInput");
  if (brandEl) brandEl.textContent = cfg.companyName || "BD developer studio.com";
  if (gateBrandEl) gateBrandEl.textContent = `${cfg.companyName || "BD developer studio.com"} • অ্যাডমিন প্যানেলে প্রবেশ করতে শক্তিশালী পাসওয়ার্ড দিন।`;
  if (compInput && document.activeElement !== compInput) {
    compInput.value = cfg.companyName || "BD developer studio.com";
  }

  const locToggle = document.getElementById("locationFeatureToggle");
  const locBox = document.getElementById("locationStatusBox");
  if (locToggle) locToggle.checked = Boolean(cfg.locationEnabled);
  if (locBox) {
    locBox.textContent = cfg.locationEnabled
      ? "Location Feature Status: ON (সক্রিয়)"
      : "Location Feature Status: OFF (ডিফল্ট বন্ধ — চাহিদা বাড়লে চালু করুন)";
  }

  const toggle = document.getElementById("videoCallToggle");
  const vcStatus = document.getElementById("videoCallStatusText");
  if (toggle) toggle.checked = Boolean(cfg.videoCallEnabled);
  if (vcStatus) {
    vcStatus.textContent = cfg.videoCallEnabled
      ? "Video Call Module Status: ON (Admin Enabled)"
      : "Video Call Module Status: OFF BY DEFAULT (Lightweight & Safe)";
  }

  const langSel = document.getElementById("opsLangSelect");
  const adsToggle = document.getElementById("adsenseEnabledToggle");
  const adsClient = document.getElementById("adsenseClientInput");
  const adsSlot = document.getElementById("adsenseSlotInput");
  const titleInp = document.getElementById("companyAdTitle");
  const bodyInp = document.getElementById("companyAdBody");

  if (langSel) langSel.value = cfg.language;
  if (adsToggle) adsToggle.checked = Boolean(cfg.adsenseEnabled);
  if (adsClient && document.activeElement !== adsClient) adsClient.value = cfg.adsenseClient || "";
  if (adsSlot && document.activeElement !== adsSlot) adsSlot.value = cfg.adsenseSlot || "";
  if (titleInp && document.activeElement !== titleInp) titleInp.value = cfg.adTitle;
  if (bodyInp && document.activeElement !== bodyInp) bodyInp.value = cfg.adBody;

  const cOne = document.getElementById("themeColorOne");
  const cTwo = document.getElementById("themeColorTwo");
  const cThree = document.getElementById("themeColorThree");
  const lMode = document.getElementById("layoutModeSelect");
  const cRad = document.getElementById("cardRadiusSelect");
  if (cOne) cOne.value = cfg.themeColors?.one || "#7c3aed";
  if (cTwo) cTwo.value = cfg.themeColors?.two || "#06b6d4";
  if (cThree) cThree.value = cfg.themeColors?.three || "#ec4899";
  if (lMode) lMode.value = cfg.layoutMode || "standard";
  if (cRad) cRad.value = cfg.cardRadius || "16px";

  const secBox = document.getElementById("securityStatusBox");
  if (secBox) {
    const userBanActive = Date.now() < (sec.userBanUntil || 0);
    const lockActive = Date.now() < (sec.lockdownUntil || 0);
    secBox.textContent =
      `User Ban (24h): ${userBanActive ? formatRemaining(sec.userBanUntil) : "None"} | ` +
      `Lockdown (24h): ${lockActive ? formatRemaining(sec.lockdownUntil) : "Inactive"}`;
  }

  renderCustomLinks();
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
  if (isOpsUnlocked()) {
    loadUsersFromCloud();
  }
});