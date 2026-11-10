import { isAnalyticsOptedOut } from './analyticsService';

function readGa4MeasurementId(): string {
  try {
    const val = import.meta.env.VITE_GA4_MEASUREMENT_ID;
    if (typeof val === 'string') {
      const cleaned = val.trim();
      if (/^G-[A-Z0-9]{6,16}$/i.test(cleaned)) {
        return cleaned;
      }
    }
  } catch {
    // Non-Vite fallback
  }
  return '';
}

export const GA4_MEASUREMENT_ID = readGa4MeasurementId();
export const isGA4Configured = Boolean(GA4_MEASUREMENT_ID);

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let ga4Initialized = false;

export function initGA4(): boolean {
  if (!isGA4Configured || isAnalyticsOptedOut() || typeof window === 'undefined') {
    return false;
  }
  if (ga4Initialized) return true;

  try {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer!.push(args);
    };
    window.gtag('js', new Date());
    window.gtag('config', GA4_MEASUREMENT_ID, {
      send_page_view: false,
      anonymize_ip: true
    });

    const scriptId = 'keycraft-ga4-script';
    if (!document.getElementById(scriptId)) {
      const s = document.createElement('script');
      s.id = scriptId;
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA4_MEASUREMENT_ID)}`;
      document.head.appendChild(s);
    }

    ga4Initialized = true;
    return true;
  } catch {
    return false;
  }
}

function sendGa4Event(eventName: string, params?: Record<string, string | number | boolean>): void {
  if (!isGA4Configured || isAnalyticsOptedOut() || typeof window === 'undefined') {
    return;
  }
  if (!ga4Initialized) {
    initGA4();
  }
  try {
    window.gtag?.('event', eventName, params || {});
  } catch {
    // Never disrupt typing experience
  }
}

export function trackGA4PageView(pagePath: string, pageTitle: string): void {
  sendGa4Event('page_view', {
    page_path: pagePath,
    page_title: pageTitle
  });
}

export function trackGA4LessonStart(params: {
  lessonId: number;
  levelNumber: number;
  lessonTitle: string;
  displayStyle: string;
}): void {
  sendGa4Event('lesson_start', {
    lesson_id: params.lessonId,
    level_number: params.levelNumber,
    lesson_title: params.lessonTitle,
    display_style: params.displayStyle
  });
}

export function trackGA4LessonComplete(params: {
  lessonId: number;
  levelNumber: number;
  lessonTitle: string;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  elapsedSeconds: number;
}): void {
  sendGa4Event('lesson_complete', {
    lesson_id: params.lessonId,
    level_number: params.levelNumber,
    lesson_title: params.lessonTitle,
    net_wpm: params.wpm,
    raw_wpm: params.rawWpm,
    accuracy_percent: params.accuracy,
    duration_seconds: Math.round(params.elapsedSeconds)
  });
}

export function trackGA4TypingTestStart(params: {
  practiceMode: string;
  timeLimitSeconds: number;
}): void {
  sendGa4Event('typing_test_start', {
    practice_mode: params.practiceMode,
    time_limit_seconds: params.timeLimitSeconds
  });
}

export function trackGA4TypingTestComplete(params: {
  practiceMode: string;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  errorCount: number;
  elapsedSeconds: number;
}): void {
  sendGa4Event('typing_test_complete', {
    practice_mode: params.practiceMode,
    net_wpm: params.wpm,
    raw_wpm: params.rawWpm,
    accuracy_percent: params.accuracy,
    error_count: params.errorCount,
    duration_seconds: Math.round(params.elapsedSeconds)
  });
}

export function trackGA4Interaction(action: string, label: string): void {
  sendGa4Event('ui_interaction', {
    interaction_action: action,
    interaction_label: label
  });
}
