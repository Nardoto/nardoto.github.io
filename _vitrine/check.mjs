import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const base = process.argv[2] ?? 'http://127.0.0.1:4177';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge', headless: false });
const paths = ['/', '/studio/visao-geral/', '/flow/', '/producoes/', '/recursos/', '/planos/', '/en/', '/en/studio/', '/en/flow/', '/en/producoes/', '/en/recursos/', '/en/planos/'];
const errors = [];
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.route('https://www.googletagmanager.com/**', route => route.abort());
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.url().startsWith(`${base}/vitrine/`) && response.status() >= 400) errors.push(response.url());
    });
    for (const path of paths) {
      const response = await page.goto(base + path);
      assert.equal(response.status(), 200, path);
      assert.equal(await page.locator('h1').count(), 1);
      assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'), `https://nardoto.com.br${path}`);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${path}: overflow at ${width}`);
      assert(await page.evaluate(async () => (await document.fonts.load('700 16px Inter')).length > 0));
    }
    await page.goto(`${base}/?ref=qa-ref#precos`);
    await page.waitForURL('**/planos/?ref=qa-ref');
    async function checkAnnual() {
      await page.getByRole('button', { name:'Anual', exact:true }).click();
      assert.match(await page.locator('[data-studio-bill]').innerText(), /1\.932/);
      const target = new URL(await page.locator('.studio-sub').getAttribute('href'));
      assert.equal(target.origin, 'https://labs.nardoto.com.br');
      assert.equal(target.pathname, '/checkout-studio.html');
      assert.equal(target.searchParams.get('interval'), 'year');
      assert.equal(target.searchParams.get('moeda'), 'brl');
      assert.equal(target.searchParams.get('ref'), 'qa-ref');
    }
    if (width === 1440 && process.env.PROVE_MUTATION) {
      const mutate = async route => {
        const response = await route.fetch();
        const source = await response.text();
        assert(source.includes("['anual', 'year']"));
        await route.fulfill({ response, body:source.replace("['anual', 'year']", "['anual', 'month']") });
      };
      await page.route('**/vitrine/client.js', mutate);
      await page.reload();
      await assert.rejects(checkAnnual, { code:'ERR_ASSERTION', actual:'month', expected:'year' });
      await page.unroute('**/vitrine/client.js', mutate);
      await page.reload();
      console.log('Negative control: checkout with the wrong interval failed, unmodified script passes the same assertion');
    }
    await checkAnnual();
    await page.locator('.language').click();
    await page.waitForURL('**/en/planos/?ref=qa-ref');
    const usd = new URL(await page.locator('.studio-sub').getAttribute('href'));
    assert.equal(usd.searchParams.get('moeda'), 'usd');
    assert.equal(usd.searchParams.get('interval'), 'month');
    assert.equal(usd.searchParams.get('ref'), 'qa-ref');
    assert.equal(await page.getByRole('link', { name:'See Flow subscription' }).getAttribute('href'), 'https://labs.nardoto.com.br/checkout-flow.html');
    await page.goto(`${base}/`);
    if (width < 850) {
      await page.getByRole('button', { name:'Menu' }).click();
      assert(await page.locator('#mobile-nav').isVisible());
      await page.keyboard.press('Escape');
      assert(!(await page.locator('#mobile-nav').isVisible()));
    }
    await page.getByRole('link', { name:'Explorar o Studio', exact:true }).click();
    await page.getByRole('tab', { name:'Edição' }).click();
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.getByRole('tab', { name:'Pesquisa' }).getAttribute('aria-selected'), 'true');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.getByRole('tab', { name:'Edição' }).getAttribute('aria-selected'), 'true');
    await page.locator('[data-panel="3"] img').evaluate(image => image.decode());
    if (process.env.CAPTURE_PATH && width === 1440) await page.screenshot({ path:process.env.CAPTURE_PATH });
    await page.close();
    console.log(`${width}px: 12 pages, language switch, legacy links, tour and checkout contracts`);
  }
  assert.deepEqual(errors, []);
  const legacy = await browser.newPage();
  for (const path of ['/studio/', '/flow.html', '/precos.html', '/producoes.html', '/blog/', '/termos.html', '/privacidade.html']) {
    assert.equal((await legacy.request.head(base + path)).status(), 200, path);
  }
  console.log('Legacy Studio, Flow, pricing, showcase, blog and legal URLs responded');
} finally { await browser.close(); }
