// Prueba la interfaz de Acordes+ en Cifra Club: escritorio y teléfono (pantalla angosta táctil).
const { chromium } = require(process.env.USERPROFILE + '/.claude/skills/playwright-skill/node_modules/playwright');
const path = require('path');
const EXT = path.resolve(__dirname, '..');
const URL = process.argv[2] || 'https://www.cifraclub.com.br/legiao-urbana/tempo-perdido/';
const movil = process.argv[3] === 'movil';
(async () => {
  const exe = path.join(process.env.LOCALAPPDATA, 'ms-playwright/chromium-1255/chrome-win64/chrome.exe');
  const opts = { headless: false, executablePath: exe, args: ['--disable-extensions-except=' + EXT, '--load-extension=' + EXT] };
  if (movil) Object.assign(opts, { viewport: { width: 390, height: 800 }, isMobile: false, hasTouch: true, deviceScaleFactor: 2,
    userAgent: 'Mozilla/5.0 (Android 14; Mobile; rv:145.0) Gecko/145.0 Firefox/145.0' });
  else opts.viewport = { width: 1300, height: 850 };
  const ctx = await chromium.launchPersistentContext(path.join(__dirname, 'perfil-' + (movil ? 'movil' : 'pc')), opts);
  const page = ctx.pages()[0] || await ctx.newPage();
  ctx.on('page', p => { if (p !== page) p.close().catch(() => {}); });
  const errores = [];
  page.on('pageerror', e => errores.push(e.message));
  page.on('console', m => { if (/Acordes\+/.test(m.text())) errores.push(m.text()); });
  await page.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  await page.waitForSelector('pre b[data-chord-name]', { timeout: 45000 });
  await page.waitForFunction(() => document.documentElement.hasAttribute('data-ccx-ready'), null, { timeout: 30000 }).catch(() => console.log('sin data-ccx-ready'));
  await page.waitForTimeout(1500);
  const sh = 'p => p.shadowRoot';
  const host = await page.$('#ccx-host');
  console.log('panel:', !!host);
  // asegurar panel abierto y sin cambios previos
  await page.evaluate(() => { const r = document.getElementById('ccx-host').shadowRoot; if (r.querySelector('.panel').classList.contains('collapsed')) r.querySelector('.head').click(); });
  await page.evaluate(() => { const r = document.getElementById('ccx-host').shadowRoot; const b = r.querySelector('.reset'); if (!b.disabled) b.click(); });
  await page.waitForTimeout(400);
  const suf = movil ? 'movil' : 'pc';
  await page.screenshot({ path: path.join(__dirname, `ui_${suf}_1_panel.png`) });
  const antes = await page.$$eval('pre b[data-chord-name]', bs => bs.slice(0, 8).map(b => b.textContent));
  console.log('antes', antes.join(' '));
  // abrir editor en el primer acorde (en el teléfono, con el panel contraído)
  if (movil) await page.evaluate(() => document.getElementById('ccx-host').shadowRoot.querySelector('.head').click());
  // las promociones del sitio (#modal-root) tapan el toque: se ocultan en la prueba
  await page.addStyleTag({ content: '#modal-root{display:none!important}' });
  const primero = (await page.$$('pre b[data-chord-name]'))[0];
  await primero.scrollIntoViewIfNeeded();
  if (movil) await primero.tap(); else await primero.click();
  await page.waitForTimeout(500);
  const abierto = await page.evaluate(() => document.getElementById('ccx-host').shadowRoot.querySelector('.pop').classList.contains('open'));
  console.log('editor abierto:', abierto);
  await page.screenshot({ path: path.join(__dirname, `ui_${suf}_2_editor.png`) });
  // cambiar a menor con 7 y aplicar
  const clic = async sel => { const el = await page.evaluateHandle(s => document.getElementById('ccx-host').shadowRoot.querySelector(s), sel); if (movil) await el.asElement().tap(); else await el.asElement().click(); await page.waitForTimeout(250); };
  await clic('.quals button[data-q="m7"]');
  await clic('[data-a="1"]');
  const big = await page.evaluate(() => document.getElementById('ccx-host').shadowRoot.querySelector('.big').textContent);
  console.log('vista previa:', big);
  await page.screenshot({ path: path.join(__dirname, `ui_${suf}_3_editado.png`) });
  await clic('.one');
  const t1 = await page.$$eval('pre b[data-chord-name]', bs => bs.slice(0, 8).map(b => b.textContent));
  console.log('tras aplicar', t1.join(' '));
  if (movil) await page.evaluate(() => document.getElementById('ccx-host').shadowRoot.querySelector('.head').click());
  // transponer +½ toda la canción
  await clic('[data-g="1"]');
  const t2 = await page.$$eval('pre b[data-chord-name]', bs => bs.slice(0, 8).map(b => b.textContent));
  console.log('tras +½', t2.join(' '));
  await clic('[data-pref="flat"]');
  await clic('[data-g="-1"]');
  const t3 = await page.$$eval('pre b[data-chord-name]', bs => bs.slice(0, 8).map(b => b.textContent));
  console.log('tras bemoles −½', t3.join(' '));
  await page.screenshot({ path: path.join(__dirname, `ui_${suf}_4_panel_cambios.png`) });
  await clic('.reset');
  const t4 = await page.$$eval('pre b[data-chord-name]', bs => bs.slice(0, 8).map(b => b.textContent));
  console.log('restaurado', t4.join(' '), 'igual al inicio:', JSON.stringify(t4) === JSON.stringify(antes));
  await clic('.head');
  await page.screenshot({ path: path.join(__dirname, `ui_${suf}_5_colapsado.png`) });
  if (!movil) await clic('.head');
  console.log('errores:', errores.length ? errores : 'ninguno');
  await ctx.close();
})();
