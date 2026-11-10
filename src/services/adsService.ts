function readAdSenseClientId(): string {
  try {
    const val = import.meta.env.VITE_ADSENSE_CLIENT_ID;
    if (typeof val === 'string') {
      const cleaned = val.trim();
      if (/^ca-pub-\d{10,20}$/i.test(cleaned)) {
        return cleaned;
      }
    }
  } catch {
    // Fallback
  }
  return '';
}

export const ADSENSE_CLIENT_ID = readAdSenseClientId();
export const isAdSenseConfigured = Boolean(ADSENSE_CLIENT_ID);

let adsInitialized = false;

export function initAdSense(): boolean {
  if (!isAdSenseConfigured || typeof document === 'undefined') {
    return false;
  }
  if (adsInitialized) return true;

  try {
    const scriptId = 'keycraft-adsense-script';
    if (!document.getElementById(scriptId)) {
      const s = document.createElement('script');
      s.id = scriptId;
      s.async = true;
      s.crossOrigin = 'anonymous';
      s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
        ADSENSE_CLIENT_ID
      )}`;
      document.head.appendChild(s);
    }
    adsInitialized = true;
    return true;
  } catch {
    return false;
  }
}
