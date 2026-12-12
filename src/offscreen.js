const PRESETS = {
  default: { low: [120, 0], mid: [2500, 0, 1], high: [8000, 0] },
  voice: { low: [180, -8], mid: [2500, 7, 0.9], high: [9000, -2] },
  bass: { low: [110, 11], mid: [260, 3, 1.1], high: [8000, 0] },
};

const chains = new Map();
let ctx = null;

function context() {
  if (!ctx || ctx.state === "closed") ctx = new AudioContext({ latencyHint: "playback" });
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function applySettings(chain, volume, preset) {
  const now = chain.ctx.currentTime;
  const p = PRESETS[preset] || PRESETS.default;
  chain.low.frequency.setTargetAtTime(p.low[0], now, 0.02);
  chain.low.gain.setTargetAtTime(p.low[1], now, 0.02);
  chain.mid.frequency.setTargetAtTime(p.mid[0], now, 0.02);
  chain.mid.gain.setTargetAtTime(p.mid[1], now, 0.02);
  chain.mid.Q.setTargetAtTime(p.mid[2], now, 0.02);
  chain.high.frequency.setTargetAtTime(p.high[0], now, 0.02);
  chain.high.gain.setTargetAtTime(p.high[1], now, 0.02);
  chain.gain.gain.setTargetAtTime(Math.max(0, volume) / 100, now, 0.02);
}

async function start(tabId, streamId, volume, preset) {
  stop(tabId);
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { mandatory: { chromeMediaSource: "tab", chromeMediaSourceId: streamId } },
    video: false,
  });
  const ac = context();
  const source = ac.createMediaStreamSource(stream);
  const low = new BiquadFilterNode(ac, { type: "lowshelf" });
  const mid = new BiquadFilterNode(ac, { type: "peaking" });
  const high = new BiquadFilterNode(ac, { type: "highshelf" });
  const gain = new GainNode(ac, { gain: 1 });
  const limiter = new DynamicsCompressorNode(ac, { threshold: -1, knee: 0, ratio: 20, attack: 0.003, release: 0.15 });
  source.connect(low).connect(mid).connect(high).connect(gain).connect(limiter).connect(ac.destination);
  const chain = { ctx: ac, stream, source, low, mid, high, gain, limiter };
  chains.set(tabId, chain);
  stream.getAudioTracks().forEach((track) => track.addEventListener("ended", () => {
    if (chains.get(tabId) === chain) {
      stop(tabId);
      chrome.runtime.sendMessage({ type: "captureEnded", tabId }).catch(() => {});
    }
  }));
  applySettings(chain, volume, preset);
}

function stop(tabId) {
  const chain = chains.get(tabId);
  if (!chain) return;
  chains.delete(tabId);
  chain.stream.getTracks().forEach((t) => t.stop());
  for (const node of [chain.source, chain.low, chain.mid, chain.high, chain.gain, chain.limiter]) node.disconnect();
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg.target !== "offscreen") return;
  (async () => {
    try {
      if (msg.type === "start") await start(msg.tabId, msg.streamId, msg.volume, msg.preset);
      else if (msg.type === "set") {
        const chain = chains.get(msg.tabId);
        if (!chain) return reply({ ok: false, missing: true });
        applySettings(chain, msg.volume, msg.preset);
      } else if (msg.type === "stop") stop(msg.tabId);
      else if (msg.type === "list") return reply({ ok: true, tabs: [...chains.keys()] });
      reply({ ok: true, count: chains.size });
    } catch (e) {
      reply({ ok: false, error: e.message || String(e) });
    }
  })();
  return true;
});
