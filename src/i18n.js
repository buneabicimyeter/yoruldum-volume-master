(() => {
  const STRINGS = {
    tr: {
      settings: "Ayarlar",
      close: "Kapat",
      back: "Geri",
      intro: "Kaydırıcıyla bu sekmenin sesini %600'e kadar aç. Ses çalan başka bir sekmeye tek tıkla geç.",
      volume: "Ses",
      pct: "%{n}",
      presets: "Ses ayarı",
      presetDefault: "Varsayılan",
      presetVoice: "Konuşma",
      presetBass: "Bas",
      restore: "Bu sitede kayıtlı: {pct} · Geri yükle",
      reset: "%100'e döndür",
      playing: "Ses çalan sekmeler",
      noTabs: "Şu an ses çalan sekme yok",
      thisTab: "Bu sekme",
      muted: "Sessizde",
      restricted: "Tarayıcının kendi sayfalarında ses ayarlanamaz.",
      errCapture: "Bu sekmenin sesi alınamadı: {msg}",
      remember: "Site başına sesi hatırla",
      rememberHint: "Bir sitede sesi değiştirince o siteye geri döndüğünde tek tıkla aynı sese dönebilirsin.",
      clearSites: "Kayıtlı siteleri temizle",
      savedSites: "{n} site kayıtlı",
      noSites: "Kayıtlı site yok",
      cleared: "Temizlendi",
    },
    en: {
      settings: "Settings",
      close: "Close",
      back: "Back",
      intro: "Use the slider to turn this tab up to 600%. Jump to any tab playing audio with one click.",
      volume: "Volume",
      pct: "{n}%",
      presets: "Sound",
      presetDefault: "Default",
      presetVoice: "Voice",
      presetBass: "Bass",
      restore: "Saved for this site: {pct} · Restore",
      reset: "Back to 100%",
      playing: "Tabs playing audio",
      noTabs: "No tabs playing audio right now",
      thisTab: "This tab",
      muted: "Muted",
      restricted: "Volume can't be changed on the browser's own pages.",
      errCapture: "Couldn't capture this tab's audio: {msg}",
      remember: "Remember volume per site",
      rememberHint: "Change the volume on a site and you can bring it back with one click next time.",
      clearSites: "Clear saved sites",
      savedSites: "{n} sites saved",
      noSites: "No saved sites",
      cleared: "Cleared",
    },
  };

  const uiLang = () => {
    try {
      const l = (chrome.i18n && chrome.i18n.getUILanguage()) || navigator.language || "";
      return /^tr\b/i.test(l) ? "tr" : "en";
    } catch (e) {
      return "tr";
    }
  };
  const lang = uiLang();

  function t(key, params) {
    const text = STRINGS[lang][key] ?? STRINGS.tr[key] ?? key;
    return params ? text.replace(/\{(\w+)\}/g, (m, k) => (k in params ? params[k] : m)) : text;
  }

  function apply(root) {
    root.documentElement.lang = lang;
    root.querySelectorAll("[data-t]").forEach((el) => { el.textContent = t(el.dataset.t); });
    root.querySelectorAll("[data-t-title]").forEach((el) => {
      el.title = t(el.dataset.tTitle);
      el.setAttribute("aria-label", el.title);
    });
  }

  globalThis.yoruldumI18n = { t, apply, lang };
})();
