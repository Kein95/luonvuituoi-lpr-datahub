(function () {
  var KEY = "lpr-consent";
  var GA_ID = "G-F88P9FS87Q";
  var root = document.documentElement;

  function readChoice() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (data && (data.choice === "granted" || data.choice === "denied")) return data;
    } catch (e) { /* storage unavailable or malformed */ }
    return null;
  }

  function writeChoice(choice) {
    try {
      localStorage.setItem(KEY, JSON.stringify({ choice: choice, timestamp: Date.now() }));
    } catch (e) { /* storage unavailable */ }
  }

  function showBanner() {
    root.classList.add("lpr-consent-visible");
  }

  function hideBanner() {
    root.classList.remove("lpr-consent-visible");
  }

  function loadGA() {
    if (window.__lprGaLoaded) return;
    window.__lprGaLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", GA_ID);
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA_ID);
    (document.head || root).appendChild(script);
  }

  var stored = readChoice();
  if (stored) {
    hideBanner();
    if (stored.choice === "granted") loadGA();
  } else {
    showBanner();
  }

  document.addEventListener("click", function (event) {
    var target = event.target;
    if (!(target instanceof Element)) return;

    var action = target.closest("[data-lpr-consent-action]");
    if (action) {
      var value = action.getAttribute("data-lpr-consent-action");
      if (value === "granted" || value === "denied") {
        var prior = readChoice();
        var changed = !!prior && prior.choice !== value;
        writeChoice(value);
        hideBanner();
        // A changed choice applies immediately via reload; first-time agreement loads GA in place.
        if (changed) location.reload();
        else if (value === "granted" && !prior) loadGA();
      }
      return;
    }

    if (target.closest("[data-lpr-consent-reopen]")) {
      showBanner();
      var focusTarget = document.querySelector("#lpr-consent-banner [data-lpr-consent-action]");
      if (focusTarget instanceof HTMLElement) focusTarget.focus();
    }
  });
})();
