(() => {
  const ID = chrome.runtime.getManifest().name + "-overlay";
  const nonce = typeof window.__yoruldumNonce === "string" ? window.__yoruldumNonce : "";
  window.__yoruldumNonce = undefined;
  const existing = document.getElementById(ID);
  if (existing) {
    existing.dispatchEvent(new Event("yoruldum-close"));
    return;
  }

  const host = document.createElement("div");
  host.id = ID;
  host.style.cssText = "all: initial; position: fixed; top: 12px; right: 12px; z-index: 2147483647;";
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

  function close() {
    window.removeEventListener("message", onMessage);
    document.removeEventListener("mousedown", onOutside, true);
    document.removeEventListener("keydown", onKey, true);
    host.id = "";
    panel.classList.remove("open");
    setTimeout(() => host.remove(), 180);
  }

  function onMessage(e) {
    if (e.source !== frame.contentWindow || !e.data) return;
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

  host.addEventListener("yoruldum-close", close);
  window.addEventListener("message", onMessage);
  document.addEventListener("mousedown", onOutside, true);
  document.addEventListener("keydown", onKey, true);
  frame.src = chrome.runtime.getURL("src/popup.html") + "#" + nonce;
  document.documentElement.append(host);

  setTimeout(() => {
    if (ready) return;
    close();
    try {
      chrome.runtime.sendMessage({ type: "fallback" }).catch(() => {});
    } catch (e) {}
  }, 2000);
})();
