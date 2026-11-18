import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { LESSONS } from '../src/data/lessons';
import { LANDING_FAQ, LANDING_LEVEL_COUNT, LANDING_STAGES } from '../src/utils/landingDemo';
import { ROUTE_SEO_META, SITE_URL, buildRouteStructuredData } from '../src/utils/seo';
import type { NavTab } from '../src/types';

export const INDEXABLE_PRERENDER_TABS: readonly NavTab[] = [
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

const ROUTE_HEADINGS: Record<NavTab, string> = {
  home: 'KeyCraft Typing: Free Guided Touch Typing Lessons',
  practice: 'Free Interactive Touch Typing & Speed Practice',
  lessons: `Typing Curriculum: ${LESSONS.length} Lessons and ${LANDING_LEVEL_COUNT} Levels`,
  passages: 'Timed Passage Typing Practice Tests (5, 10, and 15 Minutes)',
  'typing-test': 'Free 60-Second Typing Speed Test — Live WPM, CPM & Accuracy',
  stats: 'Typing Speed Stats, Net WPM & Weak Keys Analytics',
  settings: 'Keyboard Themes, Mechanical Sound & Accessibility Settings',
  about: 'About KeyCraft Typing — Touch Typing Method & Curriculum',
  privacy: 'Privacy Policy & Data Handling',
  terms: 'Terms and Conditions',
  contact: 'Contact KeyCraft Typing — Support & Curriculum Feedback',
  admin: 'Admin Dashboard',
  'reset-password': 'Set a New Password',
  'not-found': 'Page Not Found (404)'
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildNoscriptSection(tab: NavTab): string {
  const meta = ROUTE_SEO_META[tab];
  const heading = ROUTE_HEADINGS[tab];
  const navLinks = INDEXABLE_PRERENDER_TABS.map((routeTab) => {
    const routeMeta = ROUTE_SEO_META[routeTab];
    const label = routeTab === 'home' ? 'Home' : routeTab[0].toUpperCase() + routeTab.slice(1);
    return `<a href="${escapeHtml(routeMeta.path)}">${escapeHtml(label)}</a>`;
  }).join(' | ');

  let extra = '';
  if (tab === 'home') {
    const stagesHtml = LANDING_STAGES.map(
      (stage) => `<li>${escapeHtml(stage.name)} — ${stage.lessons} lessons, ${stage.levels} levels</li>`
    ).join('');
    const faqHtml = LANDING_FAQ.map(
      ([question, answer]) => `<dt>${escapeHtml(question)}</dt><dd>${escapeHtml(answer)}</dd>`
    ).join('');
    extra =
      `<section><h2>Learning Path</h2><ul>${stagesHtml}</ul></section>` +
      `<section><h2>Frequently Asked Questions</h2><dl>${faqHtml}</dl></section>`;
  } else if (tab === 'lessons') {
    const lessonsHtml = LESSONS.map(
      (lesson) =>
        `<li>${escapeHtml(lesson.title)} (${escapeHtml(lesson.section)} — ${lesson.levels.length} levels)</li>`
    ).join('');
    extra = `<section><h2>All Typing Lessons</h2><ol>${lessonsHtml}</ol></section>`;
  }

  return (
    `<noscript><main>` +
    `<h1>${escapeHtml(heading)}</h1>` +
    `<p>${escapeHtml(meta.description)}</p>` +
    `${extra}` +
    `<nav aria-label="Primary navigation">${navLinks}</nav>` +
    `</main></noscript>`
  );
}

/**
 * Produces route-specific static HTML from the built index.html shell
 * so non-JS crawlers and direct URL fetches receive exact metadata,
 * structured data, and semantic fallback markup without altering UI.
 */
export function buildRouteHtml(
  baseHtml: string,
  tab: NavTab,
  siteUrl = SITE_URL,
  verificationToken = ''
): string {
  const meta = ROUTE_SEO_META[tab];
  const normalizedBaseUrl = siteUrl.replace(/\/+$/, '');
  const canonicalUrl = `${normalizedBaseUrl}${meta.path === '/' ? '/' : meta.path}`;
  const pageFlag = tab === 'home' ? 'home' : 'app';

  let html = baseHtml.replace(
    /<html\b[^>]*>/i,
    `<html lang="en" data-page="${pageFlag}">`
  );

  html = html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(meta.title)}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${escapeHtml(meta.description)}" />`
    )
    .replace(
      /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="robots" content="${escapeHtml(meta.robots)}" />`
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${escapeHtml(meta.title)}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${escapeHtml(meta.description)}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`
    );

  const cleanToken = verificationToken.trim();
  if (cleanToken && !cleanToken.includes('your-') && !/google-site-verification/i.test(html)) {
    html = html.replace(
      /<\/head>/i,
      `    <meta name="google-site-verification" content="${escapeHtml(cleanToken)}" />\n  </head>`
    );
  }

  // Inject route-specific structured data using the resolved site URL
  html = html.replace(
    /(<script\s+type="application\/ld\+json">)([\s\S]*?)(<\/script>)/i,
    `$1\n      ${JSON.stringify(buildRouteStructuredData(tab, siteUrl), null, 2).replace(/\n/g, '\n      ')}\n    $3`
  );

  const noscriptMarkup = buildNoscriptSection(tab);
  html = html.replace(
    /<div\s+id="root"\s*><\/div>/i,
    `<div id="root"></div>\n    ${noscriptMarkup}`
  );

  return html;
}

export function buildSitemapXml(siteUrl = SITE_URL): string {
  const date = new Date().toISOString().slice(0, 10);
  const urls = INDEXABLE_PRERENDER_TABS.map((tab) => {
    const meta = ROUTE_SEO_META[tab];
    const path = meta.path === '/' ? '/' : meta.path;
    const priority = tab === 'home' ? '1.0' : tab === 'practice' || tab === 'lessons' ? '0.9' : '0.7';
    return `  <url>
    <loc>${siteUrl}${path}</loc>
    <lastmod>${date}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${priority}</priority>
  </url>`;
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

export function buildRobotsTxt(siteUrl = SITE_URL): string {
  return `User-agent: *
Allow: /
Disallow: /admin
Disallow: /reset-password

Sitemap: ${siteUrl}/sitemap.xml
`;
}

export function runPrerender(distDir = path.resolve(process.cwd(), 'dist')): string[] {
  const indexPath = path.join(distDir, 'index.html');
  const baseHtml = fs.readFileSync(indexPath, 'utf8');
  const verificationToken = process.env.VITE_GOOGLE_SITE_VERIFICATION ?? '';
  const writtenFiles: string[] = [];

  for (const tab of INDEXABLE_PRERENDER_TABS) {
    const routeHtml = buildRouteHtml(baseHtml, tab, SITE_URL, verificationToken);
    const outFile =
      tab === 'home'
        ? indexPath
        : path.join(distDir, `${ROUTE_SEO_META[tab].path.replace(/^\//, '')}.html`);
    fs.writeFileSync(outFile, routeHtml, 'utf8');
    writtenFiles.push(path.basename(outFile));
  }

  // Generate dynamic sitemap.xml and robots.txt using the configured SITE_URL
  const sitemapPath = path.join(distDir, 'sitemap.xml');
  fs.writeFileSync(sitemapPath, buildSitemapXml(SITE_URL), 'utf8');
  writtenFiles.push('sitemap.xml');

  const robotsPath = path.join(distDir, 'robots.txt');
  fs.writeFileSync(robotsPath, buildRobotsTxt(SITE_URL), 'utf8');
  writtenFiles.push('robots.txt');

  // Generate branded 404.html fallback for static hosts
  const notFoundHtml = buildRouteHtml(baseHtml, 'not-found', SITE_URL, verificationToken);
  fs.writeFileSync(path.join(distDir, '404.html'), notFoundHtml, 'utf8');
  writtenFiles.push('404.html');

  return writtenFiles;
}

const isEntrypoint =
  typeof process.argv[1] === 'string' &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isEntrypoint) {
  const files = runPrerender();
  console.log(`Pre-rendered ${files.length} static SEO routes: ${files.join(', ')}`);
}
