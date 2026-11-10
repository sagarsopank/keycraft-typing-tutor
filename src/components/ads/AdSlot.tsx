import React, { useEffect, useRef } from 'react';
import { ADSENSE_CLIENT_ID, initAdSense, isAdSenseConfigured } from '../../services/adsService';

interface AdSlotProps {
  slotId?: string;
  format?: 'auto' | 'horizontal' | 'rectangle';
  className?: string;
}

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

/**
 * Renders a non-intrusive Google AdSense container ONLY when a real ca-pub-* client ID
 * and slot ID are configured. Always collapses completely otherwise and is never placed
 * inside active typing drills, virtual keyboards, or lesson buttons.
 */
export const AdSlot: React.FC<AdSlotProps> = ({
  slotId,
  format = 'auto',
  className = ''
}) => {
  const pushedRef = useRef(false);

  useEffect(() => {
    if (!isAdSenseConfigured || !slotId || pushedRef.current) return;
    initAdSense();
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushedRef.current = true;
    } catch {
      // Ignore adblocker or async script timing
    }
  }, [slotId]);

  if (!isAdSenseConfigured || !slotId) {
    return null;
  }

  return (
    <aside
      aria-label="Advertisement"
      className={`w-full max-w-[970px] mx-auto my-6 rounded-2xl border border-slate-200/70 bg-white/70 px-3 py-2 text-center ${className}`}
    >
      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
        Advertisement
      </div>
      <ins
        className="adsbygoogle block"
        style={{ display: 'block' }}
        data-ad-client={ADSENSE_CLIENT_ID}
        data-ad-slot={slotId}
        data-ad-format={format}
        data-full-width-responsive="true"
      />
    </aside>
  );
};
