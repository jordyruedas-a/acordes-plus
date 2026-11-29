// Graba la demostración de Acordes+ (video + capturas) para el README.
// Sirve pagina.html como si fuera una canción de cifraclub.com para que la extensión se active.
// Uso: node pruebas/demo/grabar.js  → deja todo en docs/
const { chromium } = require('playwright');
const path = require('path'); const fs = require('fs');
const EXT = path.resolve(__dirname, '../..');
const DOCS = path.resolve(__dirname, '../../docs');
const URL = 'https://www.cifraclub.com/demo/amazing-grace/';
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

// Cursor visible en el video (Playwright no graba el puntero del sistema).
function cursor() {
  addEventListener('DOMContentLoaded', () => {
    const c = document.createElement('div');
    c.style.cssText = 'position:fixed;z-index:2147483647;left:0;top:0;width:22px;height:22px;pointer-events:none;transition:transform .08s;' +
      'background:url("data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22><path d=%22M3 2l7 19 2.6-7.6L20 11z%22 fill=%22white%22 stroke=%22black%22 stroke-width=%221.6%22 stroke-linejoin=%22round%22/></svg>") no-repeat;';
    document.documentElement.appendChild(c);
    addEventListener('mousemove', (e) => { c.style.left = e.clientX - 3 + 'px'; c.style.top = e.clientY - 2 + 'px'; }, true);
    addEventListener('mousedown', () => { c.style.transform = 'scale(.8)'; }, true);
    addEventListener('mouseup', () => { c.style.transform = ''; }, true);
  });
}

(async () => {
  fs.mkdirSync(DOCS, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'acordes-demo-'));
  const ctx = await chromium.launchPersistentContext(tmp, {
    headless: false, executablePath: process.env.CHROMIUM || undefined, viewport: { width: 1280, height: 760 }, deviceScaleFactor: 1, acceptDownloads: true,
    recordVideo: { dir: tmp, size: { width: 1280, height: 760 } },
    args: ['--disable-extensions-except=' + EXT, '--load-extension=' + EXT],
  });
  await ctx.route('https://www.cifraclub.com/**', (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: fs.readFileSync(path.join(__dirname, 'pagina.html')) }));
  const page = ctx.pages()[0] || await ctx.newPage();
  await page.addInitScript(cursor);
  await page.goto(URL);
  await page.waitForFunction(() => document.documentElement.hasAttribute('data-ccx-ready') && document.getElementById('ccx-host'));
  const sh = (sel) => page.evaluateHandle((s) => document.getElementById('ccx-host').shadowRoot.querySelector(s), sel);
  const centro = async (h) => { const b = await h.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const ir = async (h, pasos = 18) => { const [x, y] = await centro(h); await page.mouse.move(x, y, { steps: pasos }); await espera(250); return [x, y]; };
  const clicPanel = async (sel, pausa) => { const h = await sh(sel); await ir(h); await h.asElement().click(); await espera(pausa || 800); };

  await page.mouse.move(640, 380);
  await espera(1500);
  await page.screenshot({ path: path.join(DOCS, 'pagina.png') });
  // 1) clic en un acorde → editor
  const acorde = page.locator('pre b[data-chord-name]').nth(4);
  await ir(acorde); await acorde.click(); await espera(1100);
  await page.screenshot({ path: path.join(DOCS, 'editor.png') });
  await clicPanel('.quals button[data-q="maj7"]', 700);
  await clicPanel('.one', 1200);
  // 2) transponer +1 tono toda la canción y escribir con bemoles
  await clicPanel('[data-g="2"]', 1300);
  await clicPanel('[data-pref="flat"]', 400);
  await clicPanel('[data-g="-1"]', 1300);
  await page.screenshot({ path: path.join(DOCS, 'panel.png') });
  // 3) guardar como PDF y como imagen
  const [pdf] = await Promise.all([page.waitForEvent('download'), clicPanel('[data-cap="pdf"]', 1800)]);
  await pdf.saveAs(path.join(DOCS, 'ejemplo.pdf'));
  const [jpg] = await Promise.all([page.waitForEvent('download'), clicPanel('[data-cap="jpg"]', 1800)]);
  await jpg.saveAs(path.join(DOCS, 'ejemplo.jpg'));
  // 4) restaurar
  await clicPanel('.reset', 1500);
  await clicPanel('[data-pref="auto"]', 600);
  const video = await page.video();
  await page.close();
  await ctx.close();
  fs.copyFileSync(await video.path(), path.join(DOCS, 'demo.webm'));
  // menú del botón de la extensión (en otra sesión: chrome://extensions no abre mientras se graba video)
  const ctx2 = await chromium.launchPersistentContext(fs.mkdtempSync(path.join(require('os').tmpdir(), 'acordes-menu-')), {
    headless: false, executablePath: process.env.CHROMIUM || undefined, deviceScaleFactor: 2,
    args: ['--disable-extensions-except=' + EXT, '--load-extension=' + EXT] });
  const p = ctx2.pages()[0] || await ctx2.newPage(); await p.goto('chrome://extensions'); await espera(800);
  const ext = await p.evaluate(() => document.querySelector('extensions-manager').shadowRoot.querySelector('extensions-item-list').shadowRoot.querySelector('extensions-item').id);
  await p.setViewportSize({ width: 300, height: 560 });
  await p.goto(`chrome-extension://${ext}/popup.html`); await espera(700);
  await p.locator('main.app').screenshot({ path: path.join(DOCS, 'menu.png') });
  await ctx2.close();
  console.log('listo:', fs.readdirSync(DOCS).join(', '));
})();
