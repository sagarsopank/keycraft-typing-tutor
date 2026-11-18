import { useEffect, useRef } from 'react';
import {
  AnalyticsPagePath,
  isAnalyticsOptedOut,
  rotateClientVisitId,
  sendAnalyticsEvent
} from '../services/analyticsService';

const HEARTBEAT_INTERVAL_MS = 30000;
const INTERACTION_IDLE_CUTOFF_MS = 5 * 60 * 1000;

export function useVisitorAnalytics(params: {
  pagePath: AnalyticsPagePath;
  accessToken: string | null;
}) {
  const { pagePath, accessToken } = params;
  const pagePathRef = useRef<AnalyticsPagePath>(pagePath);
  pagePathRef.current = pagePath;

  const accessTokenRef = useRef<string | null>(accessToken);
  accessTokenRef.current = accessToken;

  const lastInteractionMsRef = useRef<number>(Date.now());
  const lastBeatSentMsRef = useRef<number>(Date.now());
  const startedRef = useRef<boolean>(false);

  // Send initial visit marker once on mount
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    lastBeatSentMsRef.current = Date.now();
    lastInteractionMsRef.current = Date.now();

    if (!isAnalyticsOptedOut()) {
      sendAnalyticsEvent({
        eventType: 'session_start',
        pagePath: pagePathRef.current,
        accessToken: accessTokenRef.current
      });
    }
  }, []);

  // Track page view changes inside the SPA
  const prevPageRef = useRef<AnalyticsPagePath>(pagePath);
  useEffect(() => {
    if (prevPageRef.current !== pagePath) {
      prevPageRef.current = pagePath;
      lastInteractionMsRef.current = Date.now();
      if (!isAnalyticsOptedOut()) {
        sendAnalyticsEvent({
          eventType: 'page_view',
          pagePath,
          accessToken: accessTokenRef.current
        });
      }
    }
  }, [pagePath]);

  // Link anonymous visit session to authenticated user right after sign in,
  // and rotate visit session ID on sign-out to guarantee isolation.
  const prevTokenRef = useRef<string | null>(accessToken);
  useEffect(() => {
    if (!prevTokenRef.current && accessToken && !isAnalyticsOptedOut()) {
      sendAnalyticsEvent({
        eventType: 'heartbeat',
        pagePath: pagePathRef.current,
        deltaSeconds: 0,
        accessToken
      });
    } else if (prevTokenRef.current && !accessToken) {
      rotateClientVisitId();
      if (!isAnalyticsOptedOut()) {
        sendAnalyticsEvent({
          eventType: 'session_start',
          pagePath: pagePathRef.current,
          accessToken: null
        });
      }
    }
    prevTokenRef.current = accessToken;
  }, [accessToken]);

  // Activity listeners + 30s active-time heartbeats + pagehide flush
  useEffect(() => {
    const markInteractive = () => {
      lastInteractionMsRef.current = Date.now();
    };

    window.addEventListener('keydown', markInteractive, { passive: true });
    window.addEventListener('pointerdown', markInteractive, { passive: true });
    window.addEventListener('scroll', markInteractive, { passive: true });
    window.addEventListener('focus', markInteractive);

    const flushBeat = (eventType: 'heartbeat' | 'session_end', keepalive = false) => {
      if (isAnalyticsOptedOut()) return;
      const now = Date.now();
      const sinceInteraction = now - lastInteractionMsRef.current;
      if (sinceInteraction > INTERACTION_IDLE_CUTOFF_MS && eventType === 'heartbeat') {
        lastBeatSentMsRef.current = now;
        return;
      }

      const elapsedSec = Math.round((now - lastBeatSentMsRef.current) / 1000);
      const boundedDelta = Math.max(0, Math.min(60, elapsedSec));
      lastBeatSentMsRef.current = now;

      if (boundedDelta > 0 || eventType === 'session_end') {
        sendAnalyticsEvent({
          eventType,
          pagePath: pagePathRef.current,
          deltaSeconds: sinceInteraction <= INTERACTION_IDLE_CUTOFF_MS ? boundedDelta : 0,
          accessToken: accessTokenRef.current,
          keepalive
        });
      }
    };

    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') {
        flushBeat('heartbeat', false);
      }
    }, HEARTBEAT_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushBeat('heartbeat', true);
      } else {
        lastInteractionMsRef.current = Date.now();
        lastBeatSentMsRef.current = Date.now();
      }
    };

    const handlePageHide = () => {
      flushBeat('session_end', true);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('keydown', markInteractive);
      window.removeEventListener('pointerdown', markInteractive);
      window.removeEventListener('scroll', markInteractive);
      window.removeEventListener('focus', markInteractive);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, []);
}
