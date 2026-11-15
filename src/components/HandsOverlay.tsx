import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ActiveKeyInfo, HandSkinTone } from '../types';
import type { Hands3DSceneController } from '../utils/hands3dEngine';
import {
  KeyCenter,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  activeKeyInfoToHandKey,
  buildDefaultKeycraftCenters,
  getSkinTintHex,
  measureStageKeyCenters
} from '../utils/hands3dMapping';
import { HandsSvgFallback } from './HandsSvgFallback';

export interface HandsOverlayProps {
  activeKeyInfo: ActiveKeyInfo;
  isPressing?: boolean;
  pressedKey?: string | null;
  pressSeq?: number;
  keyboardRef?: React.RefObject<HTMLElement | null>;
  opacity?: number;
  skinTone?: HandSkinTone;
  visible?: boolean;
}

export const HandsOverlay: React.FC<HandsOverlayProps> = React.memo(({
  activeKeyInfo,
  isPressing = false,
  pressedKey = null,
  pressSeq = 0,
  keyboardRef,
  opacity = 0.72,
  skinTone = 'medium-light',
  visible = true
}) => {
  
  const hostRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<Hands3DSceneController | null>(null);

  const [webglUnavailable, setWebglUnavailable] = useState<boolean>(
    () => typeof WebGLRenderingContext === 'undefined'
  );
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const fallbackCenters = useMemo(() => buildDefaultKeycraftCenters(), []);
  const [keyCenters, setKeyCenters] = useState<Record<string, KeyCenter>>(fallbackCenters);
  const centersSignature = useMemo(() => JSON.stringify(keyCenters), [keyCenters]);
  const lastCentersSigRef = useRef<string>(centersSignature);

  const activeKey = useMemo(() => activeKeyInfoToHandKey(activeKeyInfo), [activeKeyInfo]);
  const effectivePressedKey = pressedKey || (isPressing ? activeKey : null);
  const skinTintHex = useMemo(() => getSkinTintHex(skinTone), [skinTone]);

  // Listen for OS/user reduced-motion preference changes live
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Recompute transformed keyCenters dynamically from real virtual keycap DOM bounds
  useLayoutEffect(() => {
    if (webglUnavailable) return;

    const updateCenters = () => {
      const hostEl = hostRef.current;
      const kbEl = keyboardRef?.current || hostEl?.parentElement;
      if (!hostEl || !kbEl) return;

      const measured = measureStageKeyCenters(kbEl, hostEl);
      if (!measured) return;

      const sig = JSON.stringify(measured);
      if (sig !== lastCentersSigRef.current) {
        lastCentersSigRef.current = sig;
        setKeyCenters(measured);
      }
    };

    const frameId = requestAnimationFrame(updateCenters);
    updateCenters();

    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateCenters) : null;
    if (observer) {
      if (hostRef.current) observer.observe(hostRef.current);
      if (keyboardRef?.current) observer.observe(keyboardRef.current);
    }

    window.addEventListener('resize', updateCenters);
    let active = true;
    document.fonts?.ready?.then(() => {
      if (active) updateCenters();
    });

    return () => {
      active = false;
      cancelAnimationFrame(frameId);
      observer?.disconnect();
      window.removeEventListener('resize', updateCenters);
    };
  }, [keyboardRef, webglUnavailable, visible]);

  // Mount & cleanly dispose Three.js scene controller (safe across route changes & StrictMode)
  const latestStateRef = useRef({
    activeKey,
    pressedKey: effectivePressedKey,
    pressSeq,
    keyCenters,
    visible,
    skinTintHex,
    reducedMotion
  });
  latestStateRef.current = {
    activeKey,
    pressedKey: effectivePressedKey,
    pressSeq,
    keyCenters,
    visible,
    skinTintHex,
    reducedMotion
  };

  useEffect(() => {
    if (webglUnavailable || !visible || !hostRef.current) return;
    let cancelled = false;
    let controller: Hands3DSceneController | null = null;
    void import('../utils/hands3dEngine').then(({ Hands3DSceneController }) => {
      if (cancelled || !hostRef.current) return;
      controller = new Hands3DSceneController({
        host: hostRef.current,
        initialState: latestStateRef.current,
        onUnavailable: () => setWebglUnavailable(true)
      });
      controllerRef.current = controller;
    }).catch(() => {
      if (!cancelled) setWebglUnavailable(true);
    });

    return () => {
      cancelled = true;
      controller?.destroy();
      if (controllerRef.current === controller) {
        controllerRef.current = null;
      }
    };
  }, [webglUnavailable, visible]);

  const appliedCentersSigRef = useRef<string>(centersSignature);
  useEffect(() => {
    const controller = controllerRef.current;
    if (!controller) return;
    const recalibrate = appliedCentersSigRef.current !== centersSignature;
    appliedCentersSigRef.current = centersSignature;
    controller.setState(latestStateRef.current, recalibrate);
  }, [activeKey, effectivePressedKey, pressSeq, centersSignature, visible, skinTintHex, reducedMotion]);

  if (webglUnavailable) {
    return (
      <HandsSvgFallback
        activeKeyInfo={activeKeyInfo}
        isPressing={isPressing}
        opacity={opacity}
        skinTone={skinTone}
        visible={visible}
      />
    );
  }

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      data-hands-mode="webgl-3d"
      className="pointer-events-none select-none absolute left-0 top-0 w-full z-20 overflow-visible"
      style={{
        aspectRatio: `${STAGE_WIDTH} / ${STAGE_HEIGHT}`,
        opacity: visible ? opacity : 0,
        transition: reducedMotion ? 'none' : 'opacity 180ms ease',
        maskImage: 'linear-gradient(to bottom, black 0%, black 72%, transparent 98%)',
        WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 72%, transparent 98%)',
        filter: 'drop-shadow(0 -1px 1px #48332e66)'
      }}
    />
  );
});

HandsOverlay.displayName = 'HandsOverlay';
