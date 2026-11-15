import { useEffect, useLayoutEffect, useRef } from 'react';
import type { NavTab } from '../types';

const controls = 'a,button,input,textarea,select,summary,label,[contenteditable="true"],[role="dialog"],[role="button"]';

export function returnFocusToActiveTyping() {
  if (typeof document === 'undefined') return;
  if (document.querySelector('[role="dialog"][data-state="open"]')) return;
  const inputEl = document.querySelector<HTMLElement>('[data-activity-input]');
  if (inputEl) {
    inputEl.focus({ preventScroll: true });
  }
}

export function useActivityFocus(route: NavTab, blocked: boolean) {
  const pointer = useRef(false);
  const origin = useRef<HTMLElement | null>(null);
  const blockedRef = useRef(blocked);
  const active = route === 'practice' || route === 'passages' || route === 'typing-test';

  useLayoutEffect(() => {
    const justClosed = blockedRef.current && !blocked;
    blockedRef.current = blocked;
    if (!active || !justClosed) return;
    const frame = requestAnimationFrame(() => {
      if (blockedRef.current || document.querySelector('[role="dialog"][data-state="open"]')) return;
      returnFocusToActiveTyping();
    });
    return () => cancelAnimationFrame(frame);
  }, [active, route, blocked]);

  useEffect(() => {
    if (!active) return;
    function remember(target: EventTarget | null) {
      if (!blockedRef.current && target instanceof Element)
        origin.current = target.closest<HTMLElement>(controls);
    }
    function onPointer(event: PointerEvent) {
      pointer.current = true;
      remember(event.target);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Tab') {
        pointer.current = false;
        remember(event.target);
      }
    }
    function onClick(event: MouseEvent) {
      if (!event.detail || blockedRef.current || !(event.target instanceof Element)) return;
      const target = event.target;

      // Keep focus inside any open dialog, menu, or text editor
      if (target.closest('[role="dialog"], [role="menu"], textarea, input:not([data-activity-input])')) return;

      // When student toggles appearance, clicks a toolbar option, or clicks a virtual key
      if (target.closest('.kc-mode-toggle, .kc-toolbar-option, [data-return-to-typing], .kc-keycap')) {
        requestAnimationFrame(() => {
          returnFocusToActiveTyping();
        });
        return;
      }

      // When clicking empty space in the workspace, let student continue typing
      if (target.closest('main, .kc-session-nav, .kc-app, .kc-practice-area, .kc-typing-display')) {
        if (!target.closest(controls)) {
          returnFocusToActiveTyping();
        }
      }
    }
    document.addEventListener('pointerdown', onPointer, true);
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('click', onClick, true);
    return () => {
      document.removeEventListener('pointerdown', onPointer, true);
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('click', onClick, true);
    };
  }, [active, route]);
}
