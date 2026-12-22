// Prueba el botón de la extensión: ocultar el panel y desactivar "editar al hacer clic" desde el menú.
const { chromium } = require(process.env.USERPROFILE + '/.claude/skills/playwright-skill/node_modules/playwright');
const path = require('path');
const EXT = path.resolve(__dirname, '..');
(async () => {
  const exe = path.join(process.env.LOCALAPPDATA, 'ms-playwright/chromium-1255/chrome-win64/chrome.exe');
  const ctx = await chromium.launchPersistentContext(path.join(__dirname, 'perfil-popup'), { headless: false, executablePath: exe,
    viewport: { width: 1300, height: 850 }, args: ['--disable-extensions-except=' + EXT, '--load-extension=' + EXT] });
  const page = ctx.pages()[0] || await ctx.newPage();
  await page.goto('https://www.cifraclub.com.br/legiao-urbana/tempo-perdido/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.documentElement.hasAttribute('data-ccx-ready') && document.getElementById('ccx-host'), null, { timeout: 45000 });
  await page.waitForTimeout(1000);
  const visible = () => page.evaluate(() => getComputedStyle(document.getElementById('ccx-host')).display !== 'none');
  console.log('panel visible al inicio:', await visible());
  let sw = ctx.serviceWorkers()[0];
  const id = (await ctx.newCDPSession(page), null) || (await (async () => { const p = await ctx.newPage(); await p.goto('chrome://extensions'); await p.waitForTimeout(800);
    const i = await p.evaluate(() => document.querySelector('extensions-manager').shadowRoot.querySelector('extensions-item-list').shadowRoot.querySelector('extensions-item').id); await p.close(); return i; })());
  const pop = await ctx.newPage();
  await pop.setViewportSize({ width: 300, height: 420 });
  await pop.goto(`chrome-extension://${id}/popup.html`);
  await pop.waitForTimeout(500);
  await pop.screenshot({ path: path.join(__dirname, 'popup_acordes.png') });
  await pop.click('label.op:has(#panel)'); await pop.waitForTimeout(600);
  console.log('panel visible tras apagarlo:', await visible());
  await pop.click('label.op:has(#panel)'); await pop.waitForTimeout(600);
  console.log('panel visible tras encenderlo:', await visible());
  await pop.click('label.op:has(#editar)'); await pop.waitForTimeout(600);
  console.log('interruptor de la página sigue al menú:', await page.evaluate(() => document.getElementById('ccx-host').shadowRoot.querySelector('.edit').checked));
  await pop.click('label.op:has(#editar)'); await pop.waitForTimeout(400);
  await ctx.close();
})();
