/**
 * GitHub Pages lets browsers cache index.html for ~10 minutes, and an iPhone home-screen app can keep
 * the old page alive much longer. On launch and whenever the app comes back to the foreground, fetch
 * index.html fresh; if it points at a different JS bundle, reload onto a cache-busting URL.
 */
const BUNDLE = /assets\/index-[\w-]+\.js/;

function currentBundle(): string | null {
  for (const s of Array.from(document.scripts)) {
    const m = s.src.match(BUNDLE);
    if (m) return m[0];
  }
  return null;
}

async function check() {
  const mine = currentBundle();
  if (!mine) return; // dev server
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}index.html?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) return;
    const latest = (await res.text()).match(BUNDLE)?.[0];
    if (!latest || latest === mine) return;
    // Only try once per new version so a stale CDN copy can never cause a reload loop.
    if (sessionStorage.getItem("pm_reloaded_for") === latest) return;
    sessionStorage.setItem("pm_reloaded_for", latest);
    location.replace(`${location.pathname}?v=${encodeURIComponent(latest.slice(13, 21))}${location.hash}`);
  } catch {
    /* offline: try again next time */
  }
}

export function startAutoUpdate() {
  check();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") check();
  });
}
