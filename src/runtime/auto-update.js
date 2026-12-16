/**
 * Polls GitHub Pages every 40s for newly deployed index.html / script.js
 * and reloads cleanly when the user is not actively typing in the Eris terminal.
 */
export function startAutoUpdateWatcher({ isBusy = () => false, intervalMs = 40000 } = {}) {
  if (window.location.protocol === 'file:') return;
  let baselineSig = '';

  async function fetchBuildSignature() {
    try {
      const bust = `?t=${Date.now()}`;
      const [htmlRes, jsRes] = await Promise.all([
        fetch(`./index.html${bust}`, { cache: 'no-store' }),
        fetch(`./script.js${bust}`, { cache: 'no-store' }),
      ]);
      if (!htmlRes.ok || !jsRes.ok) return '';
      const hTag = htmlRes.headers.get('etag') || htmlRes.headers.get('last-modified') || String((await htmlRes.text()).length);
      const jTag = jsRes.headers.get('etag') || jsRes.headers.get('last-modified') || String((await jsRes.text()).length);
      return `${hTag}|${jTag}`;
    } catch {
      return '';
    }
  }

  fetchBuildSignature().then((sig) => {
    baselineSig = sig;
  });

  window.setInterval(async () => {
    const nextSig = await fetchBuildSignature();
    if (!baselineSig) {
      baselineSig = nextSig;
      return;
    }
    if (nextSig && nextSig !== baselineSig && !isBusy()) {
      window.location.reload();
    }
  }, intervalMs);
}
