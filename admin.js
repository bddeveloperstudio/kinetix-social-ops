const ADM_KEY = "kinetix_platform_config_v1";
const POSTS_KEY = "kinetix_posts_v1";
const DIR_KEY = "kinetix_users_directory_v1";
const getCfg = () => { try { return JSON.parse(localStorage.getItem(ADM_KEY)) || {}; } catch { return {}; } };

function unlockAdmin() {
  if (document.getElementById("admPassInp").value !== (getCfg().adminPin || "admin123")) return alert("ভুল পাসওয়ার্ড!");
  document.getElementById("admPassInp").value = "";
  document.getElementById("authGate").classList.add("hidden");
  document.getElementById("adminPanel").classList.remove("hidden");
  loadAdmin();
}

function lockAndExitAdmin() {
  document.getElementById("admPassInp").value = "";
  document.getElementById("adminPanel").classList.add("hidden");
  document.getElementById("authGate").classList.remove("hidden");
  alert("অ্যাডমিন প্যানেল লক করা হয়েছে।");
}

function renderUsersAndCountries() {
  let users = [];
  try { users = JSON.parse(localStorage.getItem(DIR_KEY)) || []; } catch { users = []; }
  const countryMap = {};
  users.forEach((u) => { const c = u.country || "Unknown"; countryMap[c] = (countryMap[c] || 0) + 1; });
  const countries = Object.entries(countryMap);

  document.getElementById("userStatsSummary").textContent =
    `মোট রেজিস্টার্ড/সক্রিয় ইউজার: ${users.length} জন • মোট দেশ: ${countries.length} টি`;

  document.getElementById("countryBreakdownBox").innerHTML = countries.length
    ? countries.map(([c, n]) => `<span class="pill">${c}: ${n}</span>`).join("")
    : `<div class="mut">এখনো কোনো ইউজার ডাটা নেই।</div>`;

  document.getElementById("usersDirectoryList").innerHTML = users.map((u) => `
    <div class="u-item">
      <strong>${u.name || "User"}</strong> <span class="mut">(${u.handle || "@user"})</span>
      <div class="mut">দেশ: <strong>${u.country || "—"}</strong> • জায়গা: <strong>${u.place || "—"}</strong> • Page: ${u.hasPage ? "Yes" : "No"}</div>
    </div>`).join("");
}

function loadAdmin() {
  const c = getCfg();
  renderUsersAndCountries();
  document.getElementById("blockedIdsInp").value = (c.blockedIds || []).join(", ");
  document.getElementById("siteLockedCb").checked = Boolean(c.siteLocked);
  document.getElementById("lockReasonInp").value = c.lockReason || "আপডেট চলছে, কিছুক্ষণ পর আবার চেষ্টা করুন।";
  document.getElementById("lockEtaInp").value = c.lockEta || "সম্ভাব্য সময়: ১২ ঘণ্টা বা তার বেশি হতে পারে।";
  document.getElementById("compNameInp").value = c.companyName || "BD developer studio.com";
  document.getElementById("messengerCb").checked = c.messengerEnabled !== false;
  document.getElementById("reelsCb").checked = c.reelsEnabled !== false;
  document.getElementById("postsCb").checked = c.postsEnabled !== false;
  document.getElementById("storiesCb").checked = c.storiesEnabled !== false;
  document.getElementById("audioCallCb").checked = c.audioCallEnabled !== false;
  document.getElementById("videoCallCb").checked = c.videoCallEnabled !== false;
  document.getElementById("locCb").checked = Boolean(c.locationEnabled);
  document.getElementById("oneHourCb").checked = Boolean(c.oneHourVideo);
  document.getElementById("customLinksInp").value = (c.customLinks || []).map((x) => `${x.title} | ${x.url}`).join("\n");

  document.getElementById("reqFollowersInp").value = c.reqFollowers ?? 1000;
  document.getElementById("reqPostsInp").value = c.reqPosts ?? 5;
  document.getElementById("reqViewsInp").value = c.reqViews ?? 5000;
  document.getElementById("creatorShareInp").value = c.creatorSharePct ?? 40;
  document.getElementById("minPayoutUsdInp").value = c.minPayoutUsd ?? 50;
  document.getElementById("gatewayProviderSel").value = c.gatewayProvider || "bank_wire_gateway";
  document.getElementById("gatewayEndpointInp").value = c.gatewayEndpoint || "";
  document.getElementById("autoPayoutCb").checked = Boolean(c.autoPayoutEnabled);

  document.getElementById("adTopCodeInp").value = c.adTopCode || "";
  document.getElementById("adTopLinkInp").value = c.adTopLink || "";
  document.getElementById("adFeedCodeInp").value = c.adFeedCode || "";
  document.getElementById("adFeedLinkInp").value = c.adFeedLink || "";
  renderAdminVideos();
}

function renderAdminVideos() {
  const box = document.getElementById("adminVideoList");
  let posts = []; try { posts = JSON.parse(localStorage.getItem(POSTS_KEY)) || []; } catch { posts = []; }
  const videos = posts.filter((p) => p.video);
  if (!videos.length) { box.innerHTML = `<div class="mut" style="margin-top:6px;">কোনো ভিডিও/রিল নেই।</div>`; return; }
  box.innerHTML = videos.map((v) => `
    <div class="v-item">
      <div><strong>${v.author || "User"}</strong> — ${v.caption || "(ক্যাপশন নেই)"}</div>
      <div class="mut">বর্তমান ভিউ: <strong>${Number(v.views) || 0}</strong></div>
      <div class="row">
        <button type="button" onclick="boostViews(${v.id}, 100)">+100 Views</button>
        <button type="button" onclick="boostViews(${v.id}, 1000)">+1000 Views</button>
        <button type="button" onclick="setCustomViews(${v.id})">Custom Views</button>
      </div>
    </div>`).join("");
}

function boostViews(postId, addCount) {
  let posts = []; try { posts = JSON.parse(localStorage.getItem(POSTS_KEY)) || []; } catch { posts = []; }
  const t = posts.find((p) => p.id === postId); if (!t) return;
  t.views = (Number(t.views) || 0) + addCount;
  localStorage.setItem(POSTS_KEY, JSON.stringify(posts)); renderAdminVideos();
}

function setCustomViews(postId) {
  const val = Number(prompt("নতুন ভিউ সংখ্যা:")); if (!Number.isFinite(val) || val < 0) return;
  let posts = []; try { posts = JSON.parse(localStorage.getItem(POSTS_KEY)) || []; } catch { posts = []; }
  const t = posts.find((p) => p.id === postId); if (!t) return;
  t.views = Math.floor(val); localStorage.setItem(POSTS_KEY, JSON.stringify(posts)); renderAdminVideos();
}

function saveAdmin() {
  const prev = getCfg();
  const nextPin = document.getElementById("newAdmPassInp").value.trim();
  const links = String(document.getElementById("customLinksInp").value || "")
    .split("\n").map((l) => l.trim()).filter(Boolean)
    .map((l) => { const [t, u] = l.split("|").map((s) => (s || "").trim()); return t && /^https?:\/\//i.test(u) ? { title: t, url: u } : null; }).filter(Boolean);
  const blockedIds = String(document.getElementById("blockedIdsInp").value || "").split(",").map((s) => s.trim()).filter(Boolean);
  const rawEp = document.getElementById("gatewayEndpointInp").value.trim();
  const safeEp = /^https:\/\//i.test(rawEp) ? rawEp : "";

  localStorage.setItem(ADM_KEY, JSON.stringify({
    ...prev,
    adminPin: nextPin || prev.adminPin || "admin123",
    blockedIds,
    siteLocked: document.getElementById("siteLockedCb").checked,
    lockReason: document.getElementById("lockReasonInp").value.trim(),
    lockEta: document.getElementById("lockEtaInp").value.trim(),
    companyName: document.getElementById("compNameInp").value.trim() || "BD developer studio.com",
    messengerEnabled: document.getElementById("messengerCb").checked,
    reelsEnabled: document.getElementById("reelsCb").checked,
    postsEnabled: document.getElementById("postsCb").checked,
    storiesEnabled: document.getElementById("storiesCb").checked,
    audioCallEnabled: document.getElementById("audioCallCb").checked,
    videoCallEnabled: document.getElementById("videoCallCb").checked,
    locationEnabled: document.getElementById("locCb").checked,
    oneHourVideo: document.getElementById("oneHourCb").checked,
    customLinks: links,
    reqFollowers: Math.max(1, Number(document.getElementById("reqFollowersInp").value) || 1000),
    reqPosts: Math.max(1, Number(document.getElementById("reqPostsInp").value) || 5),
    reqViews: Math.max(1, Number(document.getElementById("reqViewsInp").value) || 5000),
    creatorSharePct: Math.max(0, Math.min(80, Number(document.getElementById("creatorShareInp").value) || 40)),
    minPayoutUsd: Math.max(1, Number(document.getElementById("minPayoutUsdInp").value) || 50),
    gatewayProvider: document.getElementById("gatewayProviderSel").value,
    gatewayEndpoint: safeEp,
    autoPayoutEnabled: document.getElementById("autoPayoutCb").checked,
    adTopCode: document.getElementById("adTopCodeInp").value,
    adTopLink: document.getElementById("adTopLinkInp").value.trim(),
    adFeedCode: document.getElementById("adFeedCodeInp").value,
    adFeedLink: document.getElementById("adFeedLinkInp").value.trim()
  }));
  document.getElementById("newAdmPassInp").value = "";
  alert("সব অ্যাডমিন সেটিংস সেভ হয়েছে।");
}