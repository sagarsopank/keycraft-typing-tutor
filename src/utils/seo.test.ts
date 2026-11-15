import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  getPathForTab,
  resolveTabFromLocation,
  ROUTE_SEO_META
} from './seo';
import { buildRouteHtml, INDEXABLE_PRERENDER_TABS } from '../../scripts/prerender';
import { isGA4Configured, initGA4 } from '../services/ga4Service';
import { isAdSenseConfigured, initAdSense } from '../services/adsService';
import { NavTab } from '../types';

test('resolveTabFromLocation maps clean URL paths, trailing slashes, and case variants', () => {
  assert.equal(resolveTabFromLocation('/'), 'home');
  assert.equal(resolveTabFromLocation('/student'), 'student');
  assert.equal(getPathForTab('student'), '/student');
  assert.match(ROUTE_SEO_META.student.robots, /noindex/);
  assert.ok(!INDEXABLE_PRERENDER_TABS.includes('student'));
  assert.equal(resolveTabFromLocation('/index.html'), 'home');
  assert.equal(resolveTabFromLocation('/practice'), 'practice');
  assert.equal(resolveTabFromLocation('/PRACTICE/'), 'practice');
  assert.equal(resolveTabFromLocation('/lessons'), 'lessons');
  assert.equal(resolveTabFromLocation('/lessons/'), 'lessons');
  assert.equal(resolveTabFromLocation('/LESSONS'), 'lessons');
  assert.equal(resolveTabFromLocation('/passages'), 'passages');
  assert.equal(resolveTabFromLocation('/typing-test'), 'typing-test');
  assert.equal(resolveTabFromLocation('/stats'), 'stats');
  assert.equal(resolveTabFromLocation('/settings'), 'settings');
  assert.equal(resolveTabFromLocation('/about'), 'about');
  assert.equal(resolveTabFromLocation('/privacy'), 'privacy');
  assert.equal(resolveTabFromLocation('/terms'), 'terms');
  assert.equal(resolveTabFromLocation('/contact'), 'contact');
  assert.equal(resolveTabFromLocation('/admin'), 'admin');
  assert.equal(resolveTabFromLocation('/reset-password'), 'reset-password');
});

test('resolveTabFromLocation preserves legacy hash navigation and recovery auth callbacks', () => {
  assert.equal(resolveTabFromLocation('/', '#lessons'), 'lessons');
  assert.equal(resolveTabFromLocation('/', '#practice'), 'practice');
  assert.equal(resolveTabFromLocation('/', '#features'), 'home');
  assert.equal(resolveTabFromLocation('/', '#faq'), 'home');
  assert.equal(resolveTabFromLocation('/', '#admin'), 'admin');
  assert.equal(resolveTabFromLocation('/', '#reset-password'), 'reset-password');
  assert.equal(resolveTabFromLocation('/', '', '?type=recovery&token=xyz'), 'reset-password');
  assert.equal(resolveTabFromLocation('/', '#access_token=abc&type=recovery'), 'reset-password');
  // Signup callbacks land on Home; recovery always takes priority over page state.
  assert.equal(resolveTabFromLocation('/', '#access_token=abc&type=signup'), 'home');
  assert.equal(resolveTabFromLocation('/practice', '#home', '?type=recovery'), 'reset-password');
});

test('resolveTabFromLocation routes unknown paths to not-found', () => {
  assert.equal(resolveTabFromLocation('/does-not-exist'), 'not-found');
  assert.equal(resolveTabFromLocation('/lessons/extra-segment'), 'not-found');
});

test('getPathForTab returns clean canonical paths for every route', () => {
  assert.equal(getPathForTab('home'), '/');
  assert.equal(getPathForTab('practice'), '/practice');
  assert.equal(getPathForTab('lessons'), '/lessons');
  assert.equal(getPathForTab('passages'), '/passages');
  assert.equal(getPathForTab('typing-test'), '/typing-test');
  assert.equal(getPathForTab('about'), '/about');
  assert.equal(getPathForTab('privacy'), '/privacy');
  assert.equal(getPathForTab('terms'), '/terms');
  assert.equal(getPathForTab('contact'), '/contact');
});

test('ROUTE_SEO_META defines unique titles/descriptions for public pages and noindex for private/404 pages', () => {
  const indexableTabs: NavTab[] = [
    'home',
    'practice',
    'lessons',
    'passages',
    'typing-test',
    'stats',
    'settings',
    'about',
    'privacy',
    'terms',
    'contact'
  ];

  const titles = new Set<string>();
  const descriptions = new Set<string>();

  for (const tab of indexableTabs) {
    const meta = ROUTE_SEO_META[tab];
    assert.equal(meta.robots, 'index, follow');
    assert.ok(meta.title.trim().length > 20, `Missing title for ${tab}`);
    assert.ok(meta.title.length <= 60, `Title exceeds 60 chars (${meta.title.length}) for ${tab}`);
    assert.ok(meta.description.trim().length > 50, `Missing description for ${tab}`);
    assert.ok(meta.description.length <= 160, `Description exceeds 160 chars (${meta.description.length}) for ${tab}`);
    assert.equal(titles.has(meta.title), false, `Duplicate title for ${tab}`);
    assert.equal(descriptions.has(meta.description), false, `Duplicate description for ${tab}`);
    titles.add(meta.title);
    descriptions.add(meta.description);
  }

  assert.match(ROUTE_SEO_META.admin.robots, /^noindex/);
  assert.match(ROUTE_SEO_META['reset-password'].robots, /^noindex/);
  assert.match(ROUTE_SEO_META['not-found'].robots, /^noindex/);
});

test('GA4 and AdSense integrations remain safely disabled without real Google IDs', () => {
  assert.equal(isGA4Configured, false);
  assert.equal(initGA4(), false);
  assert.equal(isAdSenseConfigured, false);
  assert.equal(initAdSense(), false);
});

test('prerender generates distinct canonicals, titles, FAQ schema rules, and noscript markup per route', () => {
  const templateHtml = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  for (const tab of INDEXABLE_PRERENDER_TABS) {
    const out = buildRouteHtml(templateHtml, tab, 'https://keycraft-typing-tutor.pages.dev');
    const meta = ROUTE_SEO_META[tab];
    const expectedCanonical = `https://keycraft-typing-tutor.pages.dev${meta.path === '/' ? '/' : meta.path}`;
    assert.ok(out.includes(`<title>${meta.title.replace(/&/g, '&amp;')}</title>`));
    assert.ok(out.includes(`<link rel="canonical" href="${expectedCanonical}" />`));
    assert.ok(out.includes('<noscript><main><h1>'));
    if (tab === 'home') {
      assert.ok(out.includes('"@type": "FAQPage"'));
      assert.ok(out.includes('data-page="home"'));
    } else {
      assert.equal(out.includes('"FAQPage"'), false);
      assert.ok(out.includes('data-page="app"'));
    }
  }
});
