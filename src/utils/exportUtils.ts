import type { PracticeSession } from '../types';

/**
 * Downloads sessions as formatted JSON or copies to clipboard if document download is blocked.
 */
export function exportSessionsAsJson(sessions: PracticeSession[], filenamePrefix = 'keycraft-practice'): boolean {
  if (typeof window === 'undefined') return false;
  const json = JSON.stringify(sessions, null, 2);

  try {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${filenamePrefix}-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    setTimeout(() => {
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
    }, 100);
    return true;
  } catch {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(json);
      return true;
    }
    return false;
  }
}
