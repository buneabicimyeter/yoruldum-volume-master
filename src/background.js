const OFFSCREEN = "src/offscreen.html";
const DEFAULT_SETTINGS = { remember: true };

let lock = Promise.resolve();
const serial = (fn) => (lock = lock.then(fn, fn));

const isNeutral = (volume, preset) => volume === 100 && (!preset || preset === "default");

async function getActive() {
  return (await chrome.storage.session.get("active")).active || {};
}

async function setActive(tabId, entry) {
  const active = await getActive();
  if (entry) active[tabId] = entry;
  else delete active[tabId];
  await chrome.storage.session.set({ active });
  return active;
}

async function hasOffscreen() {
  const contexts = await chrome.runtime.getContexts({ contextTypes: ["OFFSCREEN_DOCUMENT"] });
  return contexts.length > 0;
}

async function ensureOffscreen() {
  if (await hasOffscreen()) return;
  await chrome.offscreen.createDocument({
    url: OFFSCREEN,
    reasons: ["USER_MEDIA"],
    justification: "Play the tab's captured audio with the chosen volume and equalizer.",
  }).catch((e) => {
    if (!/single offscreen/i.test(e.message)) throw e;
  });
}

async function toOffscreen(msg) {
  if (!(await hasOffscreen())) return { ok: false, missing: true };
  return chrome.runtime.sendMessage({ target: "offscreen", ...msg });
}

function badge(tabId, entry) {
  const show = entry && !isNeutral(entry.volume, entry.preset);
  chrome.action.setBadgeText({ tabId, text: show ? String(entry.volume) : "" }).catch(() => {});
  if (show) {
    chrome.action.setBadgeBackgroundColor({ tabId, color: "#0a0a0a" }).catch(() => {});
    chrome.action.setBadgeTextColor({ tabId, color: "#f5f5f7" }).catch(() => {});
  }
}

async function capture(tabId, volume, preset) {
  await ensureOffscreen();
  const streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: tabId });
  const res = await chrome.runtime.sendMessage({ target: "offscreen", type: "start", tabId, streamId, volume, preset });
  if (!res?.ok) throw new Error(res?.error || "capture failed");
}

async function closeIfIdle() {
  const active = await getActive();
  if (Object.keys(active).length || !(await hasOffscreen())) return;
  await chrome.offscreen.closeDocument().catch(() => {});
}

async function set(tabId, volume, preset) {
  volume = Math.round(Math.min(600, Math.max(0, Number(volume) || 0)));
  preset = preset || "default";
  const active = await getActive();
  const entry = { volume, preset };
  if (active[tabId]) {
    const res = await toOffscreen({ type: "set", tabId, volume, preset });
    if (!res?.ok) await capture(tabId, volume, preset);
  } else {
    if (isNeutral(volume, preset)) return { ok: true, entry: null };
    await capture(tabId, volume, preset);
  }
  await setActive(tabId, entry);
  badge(tabId, entry);
  return { ok: true, entry };
}

async function release(tabId) {
  await toOffscreen({ type: "stop", tabId }).catch(() => {});
  await setActive(tabId, null);
  badge(tabId, null);
  await closeIfIdle();
}

async function commit(tabId, url) {
  const active = await getActive();
  const entry = active[tabId];
  if (entry && isNeutral(entry.volume, entry.preset)) await release(tabId);

  const { settings = DEFAULT_SETTINGS, sites = {} } = await chrome.storage.local.get(["settings", "sites"]);
  let host = "";
  try { host = new URL(url).hostname; } catch (e) {}
  if (!settings.remember || !host) return;
  if (!entry || isNeutral(entry.volume, entry.preset)) delete sites[host];
  else sites[host] = { volume: entry.volume, preset: entry.preset };
  await chrome.storage.local.set({ sites });
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg.target === "offscreen") return;
  if (msg.type === "verify") {
    const tabId = sender.tab?.id;
    chrome.storage.session.get("nonces").then(({ nonces = {} }) => {
      const ok = Boolean(msg.nonce) && tabId !== undefined && nonces[msg.nonce] === tabId;
      delete nonces[msg.nonce];
      chrome.storage.session.set({ nonces });
      reply({ ok });
    });
    return true;
  }
  if (msg.type === "fallback") {
    if (sender.tab?.id) openPopupFallback(sender.tab.id);
    return;
  }
  if (msg.type === "captureEnded") {
    serial(async () => {
      await setActive(msg.tabId, null);
      badge(msg.tabId, null);
      await closeIfIdle();
    });
    return;
  }
  const job = {
    set: () => set(msg.tabId, msg.volume, msg.preset),
    commit: () => commit(msg.tabId, msg.url).then(() => ({ ok: true })),
    release: () => release(msg.tabId).then(() => ({ ok: true })),
  }[msg.type];
  if (!job) return;
  serial(job).then(reply, (e) => reply({ ok: false, error: e.message || String(e) }));
  return true;
});

chrome.tabs.onRemoved.addListener((tabId) => {
  serial(async () => {
    const active = await getActive();
    if (active[tabId]) await release(tabId);
  });
});

chrome.tabs.onUpdated.addListener((tabId, info) => {
  if (info.status !== "loading") return;
  getActive().then((active) => { if (active[tabId]) badge(tabId, active[tabId]); });
});

chrome.runtime.onStartup.addListener(() => chrome.storage.session.remove("active"));

serial(async () => {
  if (await hasOffscreen()) {
    const res = await toOffscreen({ type: "list" }).catch(() => null);
    const live = new Set(res?.tabs || []);
    const active = await getActive();
    for (const id of Object.keys(active)) if (!live.has(Number(id))) delete active[id];
    await chrome.storage.session.set({ active });
  } else {
    await chrome.storage.session.remove("active");
  }
});

async function openPopupFallback(tabId) {
  try {
    await chrome.action.setPopup({ tabId, popup: "src/popup.html" });
    await chrome.action.openPopup();
  } catch (e) {
  } finally {
    chrome.action.setPopup({ tabId, popup: "" }).catch(() => {});
  }
}

chrome.action.onClicked.addListener(async (tab) => {
  try {
    const nonce = crypto.randomUUID();
    const { nonces = {} } = await chrome.storage.session.get("nonces");
    nonces[nonce] = tab.id;
    await chrome.storage.session.set({ nonces });
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: (n) => { window.__yoruldumNonce = n; }, args: [nonce] });
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["src/overlay.js"] });
  } catch (e) {
    openPopupFallback(tab.id);
  }
});
