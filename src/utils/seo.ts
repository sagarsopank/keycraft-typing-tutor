import { NavTab } from '../types';

function readSiteUrl(): string {
  try {
    const val = import.meta.env.VITE_SITE_URL;
    if (typeof val === 'string' && /^https?:\/\//i.test(val.trim())) {
      return val.trim().replace(/\/+$/, '');
    }
  } catch {
    // Non-Vite fallback
  }
  return 'https://keycraft-typing-tutor.pages.dev';
}

function readGoogleSiteVerification(): string {
  try {
    const val = import.meta.env.VITE_GOOGLE_SITE_VERIFICATION;
    if (typeof val === 'string' && val.trim() && !val.includes('your-')) {
      return val.trim();
    }
  } catch {
    // Ignore
  }
  return '';
}

export const SITE_URL = readSiteUrl();
export const GOOGLE_SITE_VERIFICATION = readGoogleSiteVerification();

export interface PageSeoMeta {
  path: string;
  title: string;
  description: string;
  robots: 'index, follow' | 'noindex, follow' | 'noindex, nofollow';
}

export const TAB_TO_PATH: Record<NavTab, string> = {
  student: '/student',
  home: '/',
  practice: '/practice',
  lessons: '/lessons',
  passages: '/passages',
  'typing-test': '/typing-test',
  stats: '/stats',
  settings: '/settings',
  about: '/about',
  privacy: '/privacy',
  terms: '/terms',
  contact: '/contact',
  admin: '/admin',
  'reset-password': '/reset-password',
  'not-found': '/404'
};

const PATH_TO_TAB: Record<string, NavTab> = {
  '': 'home',
  '/': 'home',
  '/index.html': 'home',
  '/student': 'student',
  '/practice': 'practice',
  '/lessons': 'lessons',
  '/passages': 'passages',
  '/typing-test': 'typing-test',
  '/stats': 'stats',
  '/settings': 'settings',
  '/about': 'about',
  '/privacy': 'privacy',
  '/terms': 'terms',
  '/contact': 'contact',
  '/admin': 'admin',
  '/reset-password': 'reset-password'
};

const HASH_TO_TAB: Record<string, NavTab> = {
  student: 'student',
  home: 'home',
  practice: 'practice',
  lessons: 'lessons',
  passages: 'passages',
  'typing-test': 'typing-test',
  stats: 'stats',
  settings: 'settings',
  about: 'about',
  privacy: 'privacy',
  terms: 'terms',
  contact: 'contact',
  admin: 'admin',
  'reset-password': 'reset-password'
};

export const ROUTE_SEO_META: Record<NavTab, PageSeoMeta> = {
  student: { path: '/student', title: 'Student Home | KeyCraft', description: 'Choose your next typing activity or continue a lesson.', robots: 'noindex, follow' },
  home: {
    path: '/',
    title: 'KeyCraft Typing | Free Guided Typing Lessons',
    description: 'Build your typing rhythm with KeyCraft: 11 guided lessons, 110 progressive levels, animated finger guides, and free practice. Start without an account.',
    robots: 'index, follow'
  },
  practice: {
    path: '/practice',
    title: 'KeyCraft Typing | Free Touch Typing & Speed Practice',
    description:
      'Practice touch typing free online with KeyCraft Typing: 11 guided lessons, 110 levels, 3D animated hand guides, and real-time WPM & accuracy metrics.',
    robots: 'index, follow'
  },
  lessons: {
    path: '/lessons',
    title: '11 Guided Typing Lessons & 110 Levels | KeyCraft',
    description:
      'Browse all 11 structured Keycraft Typing lessons and 110 levels, from Home Row J, F, and Space mastery to full-keyboard accuracy drills.',
    robots: 'index, follow'
  },
  passages: {
    path: '/passages',
    title: 'Timed Passage Typing Practice (5, 10, 15 Min) | KeyCraft',
    description:
      'Practice multi-line English passages for 5, 10, or 15 minutes with live WPM, accuracy, mistakes, 3D hand guides, and personalized improvement tips.',
    robots: 'index, follow'
  },
  'typing-test': {
    path: '/typing-test',
    title: 'Free 60-Second Typing Speed Test (WPM & CPM) | KeyCraft',
    description:
      'Test your typing speed in 60 seconds with live WPM, CPM, accuracy percentage, mistake tracking, and instant speed tier feedback.',
    robots: 'index, follow'
  },
  stats: {
    path: '/stats',
    title: 'Typing Speed Stats, Net WPM & Weak Keys | KeyCraft',
    description:
      'Analyze your typing speed progress, Net WPM trends, accuracy streaks, and troubled keys matrix with instant targeted weak-key practice.',
    robots: 'index, follow'
  },
  settings: {
    path: '/settings',
    title: 'Typing Themes, Sounds & Accessibility | KeyCraft',
    description:
      'Customize hand overlay skin tones, mechanical keyboard audio switches, WCAG high contrast, dyslexia-friendly lettering, and privacy controls.',
    robots: 'index, follow'
  },
  about: {
    path: '/about',
    title: 'About KeyCraft Typing | Touch Typing Curriculum',
    description:
      'Learn how Keycraft Typing teaches accurate touch typing through progressive 90-second drills, ergonomic finger guides, and distraction-free practice.',
    robots: 'index, follow'
  },
  privacy: {
    path: '/privacy',
    title: 'Privacy Policy & Data Handling | Keycraft Typing',
    description:
      'Read how Keycraft Typing handles localStorage, optional Supabase cloud accounts, privacy-first analytics opt-outs, and cookie transparency.',
    robots: 'index, follow'
  },
  terms: {
    path: '/terms',
    title: 'Terms and Conditions | Keycraft Typing',
    description:
      'Terms of use for the Keycraft Typing web application, optional cloud progress sync, and intellectual property.',
    robots: 'index, follow'
  },
  contact: {
    path: '/contact',
    title: 'Contact Keycraft Typing — Support & Curriculum Feedback',
    description:
      'Get in touch with the Keycraft Typing team for bug reports, curriculum feedback, accessibility requests, or account inquiries.',
    robots: 'index, follow'
  },
  admin: {
    path: '/admin',
    title: 'Admin Dashboard | Keycraft Typing',
    description: 'Restricted administrator analytics view for Keycraft Typing.',
    robots: 'noindex, nofollow'
  },
  'reset-password': {
    path: '/reset-password',
    title: 'Reset Password | Keycraft Typing',
    description: 'Set a new password for your Keycraft Typing account.',
    robots: 'noindex, nofollow'
  },
  'not-found': {
    path: '/404',
    title: 'Page Not Found (404) | Keycraft Typing',
    description: 'The requested page could not be found on Keycraft Typing.',
    robots: 'noindex, follow'
  }
};

export function resolveTabFromLocation(
  pathname: string,
  hash = '',
  search = ''
): NavTab {
  const lowerSearch = (search || '').toLowerCase();
  const cleanHash = (hash || '').replace(/^#/, '').toLowerCase();

  if (lowerSearch.includes('type=recovery') || cleanHash.includes('type=recovery')) {
    return 'reset-password';
  }

  if (cleanHash && HASH_TO_TAB[cleanHash]) {
    return HASH_TO_TAB[cleanHash];
  }

  const normalizedPath = (pathname || '/').toLowerCase().replace(/\/+$/, '') || '/';
  if (PATH_TO_TAB[normalizedPath]) {
    return PATH_TO_TAB[normalizedPath];
  }

  return 'not-found';
}

export function getPathForTab(tab: NavTab): string {
  return TAB_TO_PATH[tab] || '/';
}

function upsertMetaTag(attrName: 'name' | 'property', key: string, content: string): void {
  if (typeof document === 'undefined') return;
  const selector = `meta[${attrName}="${key}"]`;
  let el = document.head.querySelector(selector) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonicalLink(href: string): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function applyPageSeo(tab: NavTab): PageSeoMeta {
  const meta = ROUTE_SEO_META[tab] || ROUTE_SEO_META.practice;
  const canonicalUrl =
    tab === 'not-found' ? `${SITE_URL}/` : `${SITE_URL}${meta.path === '/' ? '/' : meta.path}`;

  if (typeof document !== 'undefined') {
    document.title = meta.title;
    upsertMetaTag('name', 'description', meta.description);
    upsertMetaTag('name', 'robots', meta.robots);
    upsertCanonicalLink(canonicalUrl);

    upsertMetaTag('property', 'og:title', meta.title);
    upsertMetaTag('property', 'og:description', meta.description);
    upsertMetaTag('property', 'og:url', canonicalUrl);

    upsertMetaTag('name', 'twitter:title', meta.title);
    upsertMetaTag('name', 'twitter:description', meta.description);

    if (GOOGLE_SITE_VERIFICATION) {
      upsertMetaTag('name', 'google-site-verification', GOOGLE_SITE_VERIFICATION);
    }
  }

  return meta;
}
