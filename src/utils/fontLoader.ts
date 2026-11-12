import {
  FontFamilyPreference,
  getBatchedGoogleFontPreviewUrls,
  getFontOption,
  getGoogleFontStylesheetUrl,
  normalizeFontFamily
} from './fontRegistry';

let openDyslexicLoadPromise: Promise<void> | null = null;
let previewsLoaded = false;

function appendStylesheetOnce(
  attrKey: string,
  attrVal: string,
  href: string,
  beforeFull = false
): void {
  if (typeof document === 'undefined' || !document.head) return;
  if (document.head.querySelector(`link[${attrKey}="${attrVal}"]`)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  link.setAttribute(attrKey, attrVal);
  if (beforeFull) {
    const firstFull = document.head.querySelector('link[data-kc-font-full]');
    if (firstFull) {
      document.head.insertBefore(link, firstFull);
      return;
    }
  }
  document.head.appendChild(link);
}

/** Lazily loads the real webfont files for the selected FontFace preference. */
export async function ensureFontLoaded(fontId: FontFamilyPreference): Promise<void> {
  if (typeof document === 'undefined') return;
  const resolved = normalizeFontFamily(fontId);
  const meta = getFontOption(resolved);

  if (meta.source === 'default' || meta.id === 'raleway') return;

  if (meta.source === 'fontsource') {
    if (!openDyslexicLoadPromise) {
      openDyslexicLoadPromise = Promise.all([
        import('@fontsource/opendyslexic/400.css'),
        import('@fontsource/opendyslexic/700.css')
      ]).then(() => undefined);
    }
    await openDyslexicLoadPromise;
    return;
  }

  const href = getGoogleFontStylesheetUrl(meta);
  if (href) {
    appendStylesheetOnce('data-kc-font-full', meta.id, href);
  }
}

/**
 * Loads compact character-subsetted preview fonts ONLY when the Font Picker opens
 * so landing pages incur zero extra font weight/network cost.
 */
export function loadFontPickerPreviews(): void {
  if (typeof document === 'undefined' || previewsLoaded) return;
  previewsLoaded = true;
  const urls = getBatchedGoogleFontPreviewUrls();
  urls.forEach((url, idx) => {
    appendStylesheetOnce('data-kc-font-preview', String(idx), url, true);
  });
  void ensureFontLoaded('opendyslexic');
}

/** Applies the chosen font site-wide via root attributes & CSS variable and triggers font fetch. */
export function applyDocumentFont(fontId: FontFamilyPreference): void {
  if (typeof document === 'undefined') return;
  const resolved = normalizeFontFamily(fontId);
  const meta = getFontOption(resolved);
  const root = document.documentElement;

  if (resolved === 'default') {
    root.removeAttribute('data-font');
    root.setAttribute('data-custom-font', 'false');
    root.removeAttribute('data-font-bold');
    root.style.removeProperty('--kc-font-site');
    return;
  }

  root.setAttribute('data-font', resolved);
  root.setAttribute('data-custom-font', 'true');
  root.setAttribute('data-font-bold', meta.hasBold ? 'true' : 'false');
  root.style.setProperty('--kc-font-site', meta.cssFamily);
  void ensureFontLoaded(resolved);
}

/** Resolves font styling for typing drills (horizontal tiles & column-drop stages). */
export function resolveLessonFontStyle(
  fontFamily: FontFamilyPreference,
  dyslexicFont: boolean
): {
  fontFamily: string;
  letterSpacing?: string;
  wordSpacing?: string;
} {
  const resolved = normalizeFontFamily(fontFamily);
  if (resolved !== 'default') {
    const meta = getFontOption(resolved);
    return dyslexicFont || resolved === 'opendyslexic'
      ? {
          fontFamily: meta.cssFamily,
          letterSpacing: '0.05em',
          wordSpacing: '0.12em'
        }
      : {
          fontFamily: meta.cssFamily
        };
  }

  if (dyslexicFont) {
    return {
      fontFamily: "'OpenDyslexic', 'Lexend', system-ui, sans-serif",
      letterSpacing: '0.06em',
      wordSpacing: '0.14em'
    };
  }

  return {
    fontFamily: "'Raleway', 'Plus Jakarta Sans', system-ui, sans-serif"
  };
}
