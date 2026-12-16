/**
 * Polls GitHub Pages every 30s for newly deployed version.json / index.html
 * and reloads cleanly when the user is not actively typing in the Eris terminal.
 */
export function startAutoUpdateWatcher({ isBusy = () => false, intervalMs = 30000 } = {}) {
  if (window.location.protocol === 'file:') return;
  let baselineSig = '';

  async function fetchBuildSignature() {
    try {
      const bust = `?t=${Date.now()}`;
      const verRes = await fetch(`./version.json${bust}`, { cache: 'no-store' });
      if (verRes.ok) {
        const data = await verRes.json().catch(() => null);
        if (data?.version) return `v:${data.version}`;
      }
      const htmlRes = await fetch(`./index.html${bust}`, { cache: 'no-store' });
      if (!htmlRes.ok) return '';
      return htmlRes.headers.get('etag') || htmlRes.headers.get('last-modified') || String((await htmlRes.text()).length);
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
