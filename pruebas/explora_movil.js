const { chromium } = require(process.env.USERPROFILE + '/.claude/skills/playwright-skill/node_modules/playwright');
const path = require('path');
(async () => {
  const exe = path.join(process.env.LOCALAPPDATA, 'ms-playwright/chromium-1255/chrome-win64/chrome.exe');
  const EXT = path.resolve(__dirname, '..');
  const ctx = await chromium.launchPersistentContext(path.join(__dirname, 'perfil-movil'), { headless: false, executablePath: exe, args: ['--disable-extensions-except=' + EXT, '--load-extension=' + EXT],
    viewport: { width: 390, height: 800 }, hasTouch: true, deviceScaleFactor: 2, userAgent: 'Mozilla/5.0 (Android 14; Mobile; rv:145.0) Gecko/145.0 Firefox/145.0' });
  const page = ctx.pages()[0] || await ctx.newPage();
  await page.goto('https://www.cifraclub.com.br/legiao-urbana/tempo-perdido/', { waitUntil: 'commit', timeout: 90000 });
  await page.waitForSelector('pre b[data-chord-name]', { timeout: 60000 });
  await page.waitForTimeout(4000);
  await page.addStyleTag({ content: '#modal-root{display:none!important}' });
  const vis = await page.evaluate(() => [...document.querySelectorAll('button, a')].filter(b => b.offsetWidth && /m[ií]dia|v[ií]deo|clipe|aula/i.test(b.textContent + ' ' + (b.getAttribute('aria-label') || ''))).map(b => b.tagName + ' "' + b.textContent.trim().slice(0, 40) + '" ' + Math.round(b.getBoundingClientRect().x) + ',' + Math.round(b.getBoundingClientRect().y)));
  console.log(vis.join('\n'));
  const m = page.locator('button:visible:has-text("Mídia")').first();
  if (await m.count()) { await m.tap(); await page.waitForTimeout(3000); await page.screenshot({ path: path.join(__dirname, 'movil_media.png') });
    const vis2 = await page.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.offsetWidth && b.querySelector('.thumbnail, img, picture')).map(b => '"' + b.textContent.trim().slice(0, 40) + '" ' + Math.round(b.getBoundingClientRect().x) + ',' + Math.round(b.getBoundingClientRect().y)));
    console.log('tras Mídia:\n' + vis2.join('\n')); }
  await ctx.close();
})();
