import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

const base = process.argv[2] ?? 'http://127.0.0.1:4177';
const root = fileURLToPath(new URL('../', import.meta.url));
const revision = process.env.THEME_BASE;
const options = { cwd: root, encoding: 'utf8' };
const paths = execFileSync('git', ['ls-files', '--', 'blog/**/index.html', 'blog/index.html'], options).trim().split(/\r?\n/).concat([
  'studio/index.html', 'flow.html', 'editor/index.html', 'lite/index.html', 'cast.html', 'lore.html', 'klaq.html', 'faq.html', 'termos.html', 'privacidade.html', 'extensoes.html', 'ferramentas.html', 'producoes.html',
]);
if (revision) {
  const normalize = text => text.replace(/\r\n/g, '\n');
  for (const path of paths) {
    const current = await readFile(new URL(`../${path}`, import.meta.url), 'utf8');
    const stripped = current.replace('<link rel="stylesheet" href="/vitrine/legado.css">', '').replace(/ class="vitrine-integrada vitrine-[a-z]+"| vitrine-integrada vitrine-[a-z]+(?=")/g, '');
    const original = execFileSync('git', ['show', `${revision}:${path}`], { ...options, maxBuffer: 4 * 1024 * 1024 });
    assert.equal(normalize(stripped), normalize(original), path);
  }
  console.log(`${paths.length} documents retain their original HTML outside the theme hooks`);
}
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await chromium.launch({ channel:'msedge', headless:false });
try {
  const desktop = await browser.newPage({ viewport:{ width:1366, height:900 }, locale:'pt-BR' });
  const loaded = async page => {
    const style = await page.locator('body').evaluate(body => {
      const css = getComputedStyle(body);
      return [css.backgroundColor, css.fontFamily];
    });
    assert.equal(style[0], 'rgb(28, 28, 30)');
    assert(style[1].includes('Nardoto Inter'));
  };
  if (revision) {
    await desktop.route('**/vitrine/legado.css', route => route.abort());
    await desktop.goto(`${base}/flow.html`, {waitUntil:'domcontentloaded'});
    await assert.rejects(() => loaded(desktop), { code:'ERR_ASSERTION' });
    await desktop.unroute('**/vitrine/legado.css');
    console.log('Negative control rejected the page with the new theme disabled');
  }
  for (const path of paths) {
    const response = await desktop.goto(`${base}/${path.replace(/index\.html$/, '')}`, {waitUntil:'domcontentloaded'});
    assert.equal(response.status(), 200, path);
    await loaded(desktop);
  }
  const mobile = await browser.newPage({ viewport:{ width:390, height:844 }, locale:'pt-BR' });
  for (const [page, label, path] of [[desktop,'studio','studio/?lang=pt'],[mobile,'flow','flow.html'],[mobile,'blog','blog/'],[mobile,'editor','editor/'],[mobile,'faq','faq.html']]) {
    await page.goto(`${base}/${path}`, {waitUntil:'domcontentloaded'});
    await loaded(page);
    await page.evaluate(() => document.fonts.load('700 18px "Nardoto Inter"'));
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${label}: horizontal overflow`);
    if (process.env.CAPTURE_DIR) await page.screenshot({ path:`${process.env.CAPTURE_DIR}/${label}-tema.png`, timeout:20000 });
  }
  await desktop.goto(`${base}/studio/?lang=pt`, {waitUntil:'domcontentloaded'});
  const annual = desktop.locator('input[name=interval][value=year]');
  await annual.check({ force:true });
  const checkout = desktop.locator('#assinatura-studio');
  assert.equal(await checkout.getAttribute('action'), 'https://labs.nardoto.com.br/checkout-studio.html');
  assert.equal(await checkout.evaluate(form => new FormData(form).get('interval')), 'year');
  const disclosure = mobile.locator('details summary').first();
  await disclosure.click();
  assert(await disclosure.evaluate(summary => summary.parentElement.open));
  console.log(`${paths.length} URLs and theme checks passed; desktop and mobile screenshots captured where configured`);
} finally { await browser.close(); }
