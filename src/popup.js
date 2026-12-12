const VERIFIED = window.top === window ? Promise.resolve(true) : (() => {
  document.documentElement.style.visibility = "hidden";
  return chrome.runtime.sendMessage({ type: "verify", nonce: location.hash.slice(1) })
    .then((res) => {
      if (!res?.ok) throw new Error("unverified");
      document.documentElement.style.visibility = "";
      return true;
    })
    .catch(() => {
      document.documentElement.replaceChildren();
      return false;
    });
})();

const { t, apply } = globalThis.yoruldumI18n;
const $ = (id) => document.getElementById(id);

apply(document);

let tab = null;
let host = "";
let entry = null;
let volume = 100;
let preset = "default";
let saved = null;
let sending = false;
let queued = false;
let wheelTimer = null;

const pct = (n) => t("pct", { n });
const neutral = () => volume === 100 && preset === "default";

function setStatus(text, info = false) {
  $("status").textContent = text || "";
  $("status").classList.toggle("info", info);
}

function paintVolume() {
  $("slider").value = volume;
  $("slider").style.setProperty("--fill", `${(volume / 600) * 100}%`);
  $("slider").setAttribute("aria-valuetext", pct(volume));
  $("volume-value").textContent = pct(volume);
  for (const b of document.querySelectorAll("[data-preset]")) b.setAttribute("aria-checked", String(b.dataset.preset === preset));
  $("btn-reset").hidden = !entry || neutral();
  const showRestore = Boolean(saved) && !entry && (saved.volume !== volume || saved.preset !== preset);
  $("btn-restore").hidden = !showRestore;
  if (showRestore) $("btn-restore").textContent = t("restore", { host, pct: pct(saved.volume) });
}

async function push() {
  if (sending) { queued = true; return; }
  sending = true;
  do {
    queued = false;
    const res = await chrome.runtime.sendMessage({ type: "set", tabId: tab.id, volume, preset }).catch((e) => ({ ok: false, error: e.message }));
    if (res?.ok) {
      entry = res.entry;
      setStatus("");
    } else {
      setStatus(t("errCapture", { msg: res?.error || "?" }));
    }
  } while (queued);
  sending = false;
  paintVolume();
}

async function commit() {
  while (sending) await new Promise((r) => setTimeout(r, 20));
  await chrome.runtime.sendMessage({ type: "commit", tabId: tab.id, url: tab.url }).catch(() => {});
  const { sites = {} } = await chrome.storage.local.get("sites");
  saved = sites[host] || null;
  if (neutral()) entry = null;
  paintVolume();
}

function change(nextVolume, nextPreset = preset, commitNow = false) {
  volume = Math.round(Math.min(600, Math.max(0, nextVolume)));
  preset = nextPreset;
  paintVolume();
  push().then(() => { if (commitNow) commit(); });
}

$("slider").addEventListener("input", (e) => change(Number(e.target.value)));
$("slider").addEventListener("change", () => commit());

$("volume-card").addEventListener("wheel", (e) => {
  if ($("slider").disabled) return;
  e.preventDefault();
  change(volume + (e.deltaY < 0 ? 5 : -5));
  clearTimeout(wheelTimer);
  wheelTimer = setTimeout(commit, 400);
}, { passive: false });

$("volume-value").addEventListener("dblclick", () => { if (!$("slider").disabled) change(100, preset, true); });

for (const b of document.querySelectorAll("[data-preset]")) {
  b.addEventListener("click", () => change(volume, b.dataset.preset, true));
}

$("btn-restore").addEventListener("click", () => saved && change(saved.volume, saved.preset || "default", true));
$("btn-reset").addEventListener("click", () => change(100, "default", true));

function favicon(t) {
  if (t.favIconUrl && /^(https?|data):/.test(t.favIconUrl)) {
    const img = document.createElement("img");
    img.src = t.favIconUrl;
    img.alt = "";
    img.addEventListener("error", () => img.replaceWith(Object.assign(document.createElement("span"), { className: "fav-fallback" })));
    return img;
  }
  return Object.assign(document.createElement("span"), { className: "fav-fallback" });
}

async function renderTabs() {
  const [audible, { active = {} }] = await Promise.all([
    chrome.tabs.query({ audible: true }),
    chrome.storage.session.get("active"),
  ]);
  const ids = new Set(audible.map((x) => x.id));
  const extra = await Promise.all(Object.keys(active).map(Number).filter((id) => !ids.has(id)).map((id) => chrome.tabs.get(id).catch(() => null)));
  const tabs = [...audible, ...extra.filter(Boolean)].sort((a, b) => (b.id === tab?.id) - (a.id === tab?.id));

  const list = $("tab-list");
  list.replaceChildren(...tabs.map((x) => {
    const li = document.createElement("li");
    li.className = "tab-item" + (x.id === tab?.id ? " current" : "");
    const btn = document.createElement("button");
    btn.type = "button";
    const text = document.createElement("span");
    text.className = "tab-text";
    let h = "";
    try { h = new URL(x.url).hostname; } catch (e) {}
    text.append(
      Object.assign(document.createElement("span"), { textContent: x.title || h }),
      Object.assign(document.createElement("span"), { className: "tab-host", textContent: x.id === tab?.id ? t("thisTab") : (x.mutedInfo?.muted ? t("muted") : h) }),
    );
    btn.append(favicon(x), text);
    const e = active[x.id];
    if (e && !(e.volume === 100 && e.preset === "default")) {
      btn.append(Object.assign(document.createElement("span"), { className: "tab-badge" + (e.volume > 100 ? " boost" : ""), textContent: pct(e.volume) }));
    }
    btn.addEventListener("click", async () => {
      await chrome.tabs.update(x.id, { active: true });
      await chrome.windows.update(x.windowId, { focused: true });
      closeUI();
    });
    li.append(btn);
    return li;
  }));
  $("no-tabs").hidden = tabs.length > 0;
}

function showSettings(open) {
  $("view-main").hidden = open;
  $("view-settings").hidden = !open;
  $("btn-settings").hidden = open;
  $("btn-back").hidden = !open;
  if (open) renderSettings();
}

async function renderSettings() {
  const { settings = { remember: true }, sites = {} } = await chrome.storage.local.get(["settings", "sites"]);
  $("opt-remember").checked = settings.remember !== false;
  const n = Object.keys(sites).length;
  $("sites-count").textContent = n ? t("savedSites", { n }) : t("noSites");
  $("btn-clear").disabled = !n;
}

$("btn-settings").addEventListener("click", () => showSettings(true));
$("btn-back").addEventListener("click", () => showSettings(false));
$("opt-remember").addEventListener("change", async (e) => {
  const { settings = {} } = await chrome.storage.local.get("settings");
  await chrome.storage.local.set({ settings: { ...settings, remember: e.target.checked } });
});
$("btn-clear").addEventListener("click", async () => {
  await chrome.storage.local.set({ sites: {} });
  saved = null;
  paintVolume();
  await renderSettings();
  $("sites-count").textContent = t("cleared");
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "session" && changes.active) renderTabs();
});
chrome.tabs.onUpdated.addListener((id, info) => {
  if ("audible" in info || "title" in info || "mutedInfo" in info) renderTabs();
});
chrome.tabs.onRemoved.addListener(() => renderTabs());

(async () => {
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const [{ active = {} }, { sites = {} }] = await Promise.all([
    chrome.storage.session.get("active"),
    chrome.storage.local.get("sites"),
  ]);
  try {
    const u = new URL(tab?.url || "");
    if (/^(https?|file):$/.test(u.protocol)) host = u.hostname || "file";
  } catch (e) {}

  if (!tab || !host || /^https:\/\/(chrome\.google\.com\/webstore|chromewebstore\.google\.com)/.test(tab.url)) {
    $("slider").disabled = true;
    $("volume-card").classList.add("disabled");
    $("presets").classList.add("disabled");
    setStatus(t("restricted"), true);
  } else {
    entry = active[tab.id] || null;
    saved = sites[host] || null;
    if (entry) {
      volume = entry.volume;
      preset = entry.preset || "default";
    }
  }
  paintVolume();
  renderTabs();
})();

const EMBEDDED = window.top !== window;

function closeUI() {
  if (EMBEDDED) VERIFIED.then((ok) => ok && parent.postMessage({ type: "yoruldum-close" }, "*"));
  else window.close();
}

if (EMBEDDED) VERIFIED.then((ok) => {
  if (!ok) return;
  document.documentElement.classList.add("embedded");
  $("btn-close").hidden = false;
  $("btn-close").addEventListener("click", closeUI);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeUI(); });
  new ResizeObserver(() => {
    parent.postMessage({ type: "yoruldum-size", height: document.body.offsetHeight }, "*");
  }).observe(document.body);
});
