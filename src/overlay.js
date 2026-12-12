(() => {
  const KEY = "__yoruldumOverlay";
  const ORIGIN = chrome.runtime.getURL("").slice(0, -1);
  const nonce = typeof window.__yoruldumNonce === "string" ? window.__yoruldumNonce : "";
  window.__yoruldumNonce = undefined;
  if (window[KEY]) {
    window[KEY]();
    return;
  }

  const host = document.createElement("div");
  host.id = "y" + crypto.randomUUID().replace(/-/g, "");
  const HOST_STYLE = "all: initial !important; position: fixed !important; top: 12px !important; right: 12px !important; z-index: 2147483647 !important; display: block !important; opacity: 1 !important; visibility: visible !important; transform: none !important; filter: none !important; pointer-events: auto !important;";
  host.setAttribute("style", HOST_STYLE);
  const root = host.attachShadow({ mode: "closed" });
  root.innerHTML = `
    <style>
      .panel {
        position: relative;
        width: 340px;
        border-radius: 26px;
        overflow: hidden;
        background: rgba(11, 11, 13, .62);
        backdrop-filter: blur(30px) saturate(180%);
        -webkit-backdrop-filter: blur(30px) saturate(180%);
        border: 1px solid rgba(255, 255, 255, .14);
        box-shadow: 0 20px 50px -12px rgba(0, 0, 0, .6), inset 0 1px 0 rgba(255, 255, 255, .14);
        opacity: 0;
        transform: translateY(-6px) scale(.98);
        transform-origin: top right;
        transition: opacity .3s cubic-bezier(.16, 1, .3, 1), transform .3s cubic-bezier(.16, 1, .3, 1);
      }
      .panel.open { opacity: 1; transform: none; }
      iframe {
        display: block;
        width: 340px;
        height: 120px;
        max-height: calc(100vh - 24px);
        border: 0;
        background: transparent;
        color-scheme: dark;
      }
      @media (prefers-color-scheme: light) {
        .panel {
          background: rgba(245, 245, 247, .72);
          border-color: rgba(0, 0, 0, .1);
          box-shadow: 0 20px 50px -12px rgba(0, 0, 0, .22), inset 0 1px 0 rgba(255, 255, 255, .95);
        }
        iframe { color-scheme: light; }
      }
      @media (prefers-reduced-motion: reduce) { .panel { transition: none; } }
    </style>
    <div class="panel"><iframe allowtransparency="true"></iframe></div>`;
  const panel = root.querySelector(".panel");
  const frame = root.querySelector("iframe");
  let ready = false;
  let loads = 0;
  let closed = false;

  function close() {
    if (closed) return;
    closed = true;
    window[KEY] = undefined;
    guard.disconnect();
    clearInterval(watch);
    window.removeEventListener("message", onMessage);
    document.removeEventListener("mousedown", onOutside, true);
    document.removeEventListener("keydown", onKey, true);
    panel.classList.remove("open");
    setTimeout(() => host.remove(), 180);
  }

  function onMessage(e) {
    if (e.source !== frame.contentWindow || e.origin !== ORIGIN || !e.data) return;
    if (e.data.type === "yoruldum-size") {
      ready = true;
      frame.style.height = Math.ceil(e.data.height) + "px";
      panel.classList.add("open");
    } else if (e.data.type === "yoruldum-close") {
      close();
    }
  }

  function onOutside(e) {
    if (!e.composedPath().includes(host)) close();
  }

  function onKey(e) {
    if (e.key === "Escape") close();
  }

  const guard = new MutationObserver(close);
  const tampered = () => {
    if (!host.isConnected || host.parentNode !== document.documentElement) return true;
    const cs = getComputedStyle(host);
    return cs.opacity !== "1" || cs.visibility !== "visible" || cs.display === "none" || cs.position !== "fixed" || cs.transform !== "none" || cs.filter !== "none";
  };
  const watch = setInterval(() => { if (tampered()) close(); }, 250);
  frame.addEventListener("load", () => { if (++loads > 1) close(); });
  window[KEY] = close;
  window.addEventListener("message", onMessage);
  document.addEventListener("mousedown", onOutside, true);
  document.addEventListener("keydown", onKey, true);
  frame.src = chrome.runtime.getURL("src/popup.html") + "#" + nonce;
  document.documentElement.append(host);
  guard.observe(host, { attributes: true });

  setTimeout(() => {
    if (ready || closed) return;
    close();
    try {
      chrome.runtime.sendMessage({ type: "fallback" }).catch(() => {});
    } catch (e) {}
  }, 2000);
})();
