const ADM_KEY = "kinetix_platform_config_v1";
const getCfg = () => { try { return JSON.parse(localStorage.getItem(ADM_KEY)) || {}; } catch { return {}; } };

function loadAdmin() {
  const c = getCfg();
  document.getElementById("blockedIdsInp").value = (c.blockedIds || []).join(", ");
  document.getElementById("siteLockedCb").checked = Boolean(c.siteLocked);
  document.getElementById("lockReasonInp").value = c.lockReason || "আপডেট চলছে, কিছুক্ষণ পর আবার চেষ্টা করুন।";
  document.getElementById("lockEtaInp").value = c.lockEta || "সম্ভাব্য সময়: ১২ ঘণ্টা বা তার বেশি হতে পারে।";
  document.getElementById("compNameInp").value = c.companyName || "BD developer studio.com";
  document.getElementById("audioCallCb").checked = c.audioCallEnabled !== false;
  document.getElementById("videoCallCb").checked = c.videoCallEnabled !== false;
  document.getElementById("locCb").checked = Boolean(c.locationEnabled);
  document.getElementById("oneHourCb").checked = Boolean(c.oneHourVideo);
  document.getElementById("customLinksInp").value = (c.customLinks || []).map((x) => `${x.title} | ${x.url}`).join("\n");
  document.getElementById("adTopCodeInp").value = c.adTopCode || "";
  document.getElementById("adTopLinkInp").value = c.adTopLink || "";
  document.getElementById("adFeedCodeInp").value = c.adFeedCode || "";
  document.getElementById("adFeedLinkInp").value = c.adFeedLink || "";
  document.getElementById("payoutReadyCb").checked = Boolean(c.payoutReady);
  document.getElementById("payoutMinInp").value = c.payoutMin || "500";
}

function saveAdmin() {
  const prev = getCfg();
  const links = String(document.getElementById("customLinksInp").value || "")
    .split("\n").map((l) => l.trim()).filter(Boolean)
    .map((l) => { const [t, u] = l.split("|").map((s) => (s || "").trim()); return t && /^https?:\/\//i.test(u) ? { title: t, url: u } : null; }).filter(Boolean);
  const blockedIds = String(document.getElementById("blockedIdsInp").value || "").split(",").map((s) => s.trim()).filter(Boolean);

  localStorage.setItem(ADM_KEY, JSON.stringify({
    ...prev, blockedIds,
    siteLocked: document.getElementById("siteLockedCb").checked,
    lockReason: document.getElementById("lockReasonInp").value.trim(),
    lockEta: document.getElementById("lockEtaInp").value.trim(),
    companyName: document.getElementById("compNameInp").value.trim() || "BD developer studio.com",
    audioCallEnabled: document.getElementById("audioCallCb").checked,
    videoCallEnabled: document.getElementById("videoCallCb").checked,
    locationEnabled: document.getElementById("locCb").checked,
    oneHourVideo: document.getElementById("oneHourCb").checked,
    customLinks: links,
    adTopCode: document.getElementById("adTopCodeInp").value,
    adTopLink: document.getElementById("adTopLinkInp").value.trim(),
    adFeedCode: document.getElementById("adFeedCodeInp").value,
    adFeedLink: document.getElementById("adFeedLinkInp").value.trim(),
    payoutReady: document.getElementById("payoutReadyCb").checked,
    payoutMin: document.getElementById("payoutMinInp").value.trim() || "500"
  }));
  alert("সব অ্যাডমিন সেটিংস সেভ হয়েছে।");
}

document.addEventListener("DOMContentLoaded", loadAdmin);