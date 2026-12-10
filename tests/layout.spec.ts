import { expect, test, type Page } from '@playwright/test';

const ROUTES = [
  '/',
  '/theories/',
  '/theories/flashattention-io-aware/',
  '/tracks/',
  '/projects/',
  '/agents/',
  '/chronicle/',
  '/404.html',
];

async function stubExternalFonts(page: Page) {
  await page.route('https://fonts.googleapis.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' })
  );
  await page.route('https://fonts.gstatic.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'font/woff2', body: '' })
  );
}

function attachConsoleGuards(page: Page) {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(`console.error: ${msg.text()}`);
    }
  });
  page.on('pageerror', (err) => {
    errors.push(`pageerror: ${err.message}`);
  });
  return errors;
}

test.describe('Desktop 780px column & 60px header', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  for (const route of ROUTES) {
    test(`layout and zero console errors on ${route}`, async ({ page }) => {
      await stubExternalFonts(page);
      const errors = attachConsoleGuards(page);

      const response = await page.goto(route, { waitUntil: 'networkidle' });
      expect(response?.status()).toBe(200);

      const metrics = await page.evaluate(() => {
        const header = document.querySelector('header.site-header');
        const headerContainer = document.querySelector('header.site-header .container');
        const mainContainer = document.querySelector('main#main > .container');
        const footerContainer = document.querySelector('footer.site-footer .container');
        const mobileNav = document.querySelector('.mobile-nav');

        const rect = (el: Element | null) => {
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { width: r.width, height: r.height, left: r.left };
        };

        return {
          headerRect: rect(header),
          headerContainerRect: rect(headerContainer),
          mainContainerRect: rect(mainContainer),
          footerContainerRect: rect(footerContainer),
          mobileNavDisplay: mobileNav ? getComputedStyle(mobileNav).display : null,
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        };
      });

      expect(metrics.headerRect).not.toBeNull();
      expect(Math.abs(metrics.headerRect!.height - 60)).toBeLessThanOrEqual(1);

      expect(metrics.headerContainerRect).not.toBeNull();
      expect(metrics.mainContainerRect).not.toBeNull();
      expect(metrics.footerContainerRect).not.toBeNull();

      expect(Math.abs(metrics.headerContainerRect!.width - 780)).toBeLessThanOrEqual(1);
      expect(Math.abs(metrics.mainContainerRect!.width - 780)).toBeLessThanOrEqual(1);
      expect(Math.abs(metrics.footerContainerRect!.width - 780)).toBeLessThanOrEqual(1);

      expect(
        Math.abs(metrics.headerContainerRect!.left - metrics.mainContainerRect!.left)
      ).toBeLessThanOrEqual(1);
      expect(
        Math.abs(metrics.footerContainerRect!.left - metrics.mainContainerRect!.left)
      ).toBeLessThanOrEqual(1);

      expect(metrics.mobileNavDisplay).toBe('none');
      expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth);
      expect(errors).toEqual([]);
    });
  }
});

test.describe('Mobile 390px responsiveness', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const route of ROUTES) {
    test(`zero horizontal overflow & visible mobile-nav on ${route}`, async ({ page }) => {
      await stubExternalFonts(page);
      const errors = attachConsoleGuards(page);

      await page.goto(route, { waitUntil: 'networkidle' });

      const metrics = await page.evaluate(() => {
        const mobileNav = document.querySelector('.mobile-nav');
        const mobileNavRect = mobileNav ? mobileNav.getBoundingClientRect() : null;
        return {
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          mobileNavDisplay: mobileNav ? getComputedStyle(mobileNav).display : null,
          mobileNavHeight: mobileNavRect?.height ?? 0,
          mobileNavRight: mobileNavRect?.right ?? 0,
        };
      });

      expect(metrics.scrollWidth).toBeLessThanOrEqual(390);
      expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth);
      expect(metrics.mobileNavDisplay).not.toBe('none');
      expect(metrics.mobileNavHeight).toBeGreaterThan(0);
      expect(metrics.mobileNavRight).toBeLessThanOrEqual(390.5);
      expect(errors).toEqual([]);
    });
  }
});

test('toggles language/theme and serves /llms.txt', async ({ page, request }) => {
  await stubExternalFonts(page);
  const errors = attachConsoleGuards(page);

  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.locator('html')).toHaveAttribute('data-lang', 'zh');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await page.click('#langToggle');
  await expect(page.locator('html')).toHaveAttribute('data-lang', 'en');

  await page.click('#themeToggle');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  const llmsRes = await request.get('/llms.txt');
  expect(llmsRes.status()).toBe(200);
  const llmsBody = await llmsRes.text();
  expect(llmsBody).toContain('YUZK.AI');
  expect(llmsBody).toContain('/llms-full.txt');
  expect(llmsBody).toContain('/api/theories.json');

  const llmsFullRes = await request.get('/llms-full.txt');
  expect(llmsFullRes.status()).toBe(200);
  const llmsFullBody = await llmsFullRes.text();
  expect(llmsFullBody).toContain('Part 1: AI Theory Anthology');
  expect(llmsFullBody).toContain('Part 2: AI Agent Open Source Directory');
  expect(llmsFullBody).toContain('Part 3: Agent Role Library');

  const theoriesApi = await request.get('/api/theories.json');
  expect(theoriesApi.status()).toBe(200);
  const theoriesJson = await theoriesApi.json();
  expect(theoriesJson.count).toBe(theoriesJson.entries.length);

  const projectsApi = await request.get('/api/projects.json');
  expect(projectsApi.status()).toBe(200);
  const projectsJson = await projectsApi.json();
  expect(projectsJson.count).toBe(projectsJson.projects.length);

  const rolesApi = await request.get('/api/roles.json');
  expect(rolesApi.status()).toBe(200);
  const rolesJson = await rolesApi.json();
  expect(rolesJson.count).toBe(rolesJson.roles.length);
  expect(rolesJson.count).toBeGreaterThanOrEqual(18);

  const roleMdRes = await request.get('/roles/code-reviewer.md');
  expect(roleMdRes.status()).toBe(200);
  const roleMdBody = await roleMdRes.text();
  expect(roleMdBody).toContain('id: code-reviewer');
  expect(roleMdBody).toContain('## 角色定位');

  const skillMdRes = await request.get('/skills/agent-harness-designer/SKILL.md');
  expect(skillMdRes.status()).toBe(200);
  const skillMdBody = await skillMdRes.text();
  expect(skillMdBody).toContain('name: agent-harness-designer');
  expect(skillMdBody).toContain('## 角色定位');

  const theoryMdRes = await request.get('/theories/flashattention-io-aware.md');
  expect(theoryMdRes.status()).toBe(200);
  const theoryMdBody = await theoryMdRes.text();
  expect(theoryMdBody).toContain('id: flashattention-io-aware');
  expect(theoryMdBody).toContain('## Citation');

  const bibRes = await request.get('/theories.bib');
  expect(bibRes.status()).toBe(200);
  const bibBody = await bibRes.text();
  expect(bibBody).toContain('@article{dao2022flashattention');

  const rssRes = await request.get('/rss.xml');
  expect(rssRes.status()).toBe(200);
  const rssBody = await rssRes.text();
  expect(rssBody).toContain('<rss version="2.0"');
  expect(rssBody).toContain('https://yuzk.ai/theories/flashattention-io-aware/');

  const tracksApi = await request.get('/api/tracks.json');
  expect(tracksApi.status()).toBe(200);
  const tracksJson = await tracksApi.json();
  expect(tracksJson.count).toBe(tracksJson.tracks.length);
  expect(tracksJson.count).toBeGreaterThanOrEqual(4);

  expect(errors).toEqual([]);
});

test('renders bidirectional cross-links across theories, projects, roles, and tracks', async ({
  page,
}) => {
  await stubExternalFonts(page);
  const errors = attachConsoleGuards(page);

  await page.goto('/theories/langchain-anatomy-agent-harness/', { waitUntil: 'networkidle' });
  await expect(page.locator('.related-panel')).toBeVisible();
  await expect(
    page.locator('.related-panel a[href="/tracks/#agent-harness-engineering"]')
  ).toBeVisible();
  await expect(
    page.locator('.related-panel a[href="/projects/?q=langchain-ai%2Fdeepagents"]')
  ).toBeVisible();

  await page.goto('/projects/?q=langchain-ai%2Fdeepagents', { waitUntil: 'networkidle' });
  await expect(
    page.locator('.repo-relations a[href="/theories/langchain-anatomy-agent-harness/"]')
  ).toBeVisible();

  await page.goto('/agents/?role=code-reviewer', { waitUntil: 'networkidle' });
  await expect(page.locator('.related-panel')).toBeVisible();
  await expect(
    page.locator('.related-panel a[href="/theories/claude-code-best-practices/"]')
  ).toBeVisible();

  await page.click('.format-tabs button:has-text("SKILL.md")');
  await expect(page.locator('pre.code-preview')).toContainText('name: code-reviewer');
  await page.click('.format-tabs button:has-text("AGENTS.md")');
  await expect(page.locator('pre.code-preview')).toContainText('YUZK.AI Agent Role: code-reviewer');

  await page.goto('/tracks/', { waitUntil: 'networkidle' });
  await expect(page.locator('article.track-section')).toHaveCount(4);
  await expect(
    page.locator('#agent-harness-engineering a[href="/theories/langchain-anatomy-agent-harness/"]')
  ).toBeVisible();

  expect(errors).toEqual([]);
});

test('redirects legacy /theories/?entry= links to canonical static detail route', async ({
  page,
}) => {
  await stubExternalFonts(page);
  const errors = attachConsoleGuards(page);

  await page.goto('/theories/?entry=flashattention-io-aware', { waitUntil: 'networkidle' });
  await expect(page).toHaveURL(/\/theories\/flashattention-io-aware\/$/);
  await expect(page.locator('article.article-view h1.article-title')).toBeVisible();
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);

  expect(errors).toEqual([]);
});

test('opens Cmd+K Pagefind global search and returns results', async ({ page }) => {
  await stubExternalFonts(page);
  const errors = attachConsoleGuards(page);

  await page.goto('/', { waitUntil: 'networkidle' });

  await page.click('#searchToggle');
  await expect(page.locator('#searchModal')).toHaveAttribute('open', '');

  await page.fill('#searchInput', 'FlashAttention');
  const flashLink = page.locator(
    '#searchResults a.search-item[href="/theories/flashattention-io-aware/"]'
  );
  await expect(flashLink).toBeVisible();

  await page.fill('#searchInput', '编排');
  await expect(page.locator('#searchResults a.search-item').first()).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(page.locator('#searchModal')).not.toHaveAttribute('open', '');

  await page.keyboard.press('Control+k');
  await expect(page.locator('#searchModal')).toHaveAttribute('open', '');
  await page.keyboard.press('Escape');

  expect(errors).toEqual([]);
});

test('renders full-viewport home cover hero with primary heading and links', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await stubExternalFonts(page);
  const errors = attachConsoleGuards(page);

  await page.goto('/', { waitUntil: 'networkidle' });

  const cover = page.locator('section.home-cover');
  await expect(cover).toBeVisible();
  const coverBox = await cover.boundingBox();
  expect(coverBox).not.toBeNull();
  expect(coverBox!.height).toBeGreaterThanOrEqual(600);

  const headings = page.locator('h1');
  await expect(headings).toHaveCount(1);
  expect((await headings.first().innerText()).trim()).toBe('YUZK.AI');

  await expect(page.locator('.home-cover-links a')).toHaveCount(4);
  await expect(page.locator('.home-cover-scroll')).toHaveAttribute('href', '#index');
  await expect(page.locator('.home-cover-llms')).toHaveAttribute('href', '/llms.txt');

  expect(errors).toEqual([]);
});
