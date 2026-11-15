import assert from 'node:assert/strict';
import test from 'node:test';
import { returnFocusToActiveTyping } from './useActivityFocus';

test('returnFocusToActiveTyping focuses [data-activity-input] element when available', () => {
  let focused = false;
  const mockInput = {
    focus: () => {
      focused = true;
    }
  };

  // Setup mock DOM environment
  const originalDoc = globalThis.document;
  (globalThis as unknown as { document: unknown }).document = {
    querySelector: (selector: string) => {
      if (selector === '[role="dialog"][data-state="open"]') return null;
      if (selector === '[data-activity-input]') return mockInput;
      return null;
    }
  };

  try {
    returnFocusToActiveTyping();
    assert.equal(focused, true, 'Active typing area should be focused');
  } finally {
    (globalThis as unknown as { document: unknown }).document = originalDoc;
  }
});

test('returnFocusToActiveTyping does not steal focus when an activity dialog is open', () => {
  let focused = false;
  const mockInput = {
    focus: () => {
      focused = true;
    }
  };
  const mockDialog = {};

  const originalDoc = globalThis.document;
  (globalThis as unknown as { document: unknown }).document = {
    querySelector: (selector: string) => {
      if (selector === '[role="dialog"][data-state="open"]') return mockDialog;
      if (selector === '[data-activity-input]') return mockInput;
      return null;
    }
  };

  try {
    returnFocusToActiveTyping();
    assert.equal(focused, false, 'Should not focus active typing area when dialog is open');
  } finally {
    (globalThis as unknown as { document: unknown }).document = originalDoc;
  }
});
