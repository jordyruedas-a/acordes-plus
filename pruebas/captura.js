// Prueba "Guardar canción" (JPG y PDF) en Chromium: desde el panel, desde el menú y con acordes editados.
const { chromium } = require(process.env.USERPROFILE + '/.claude/skills/playwright-skill/node_modules/playwright');
const path = require('path');
const EXT = path.resolve(__dirname, '..');
const SAL = path.join(__dirname, 'salida');
const CANCIONES = [['sumergeme', 'https://www.cifraclub.com/jesus-adrian-romero/sumergeme/'], ['tempo', 'https://www.cifraclub.com.br/legiao-urbana/tempo-perdido/']];
(async () => {
  const exe = path.join(process.env.LOCALAPPDATA, 'ms-playwright/chromium-1255/chrome-win64/chrome.exe');
  const ctx = await chromium.launchPersistentContext(path.join(__dirname, 'perfil-captura'), { headless: false, executablePath: exe, acceptDownloads: true,
    viewport: { width: 1300, height: 900 }, args: ['--disable-extensions-except=' + EXT, '--load-extension=' + EXT] });
  const page = ctx.pages()[0] || await ctx.newPage();
  const errores = []; page.on('pageerror', e => errores.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && /ccx|Acordes|captura/i.test(m.text())) errores.push(m.text()); });
  const sh = (fn, arg) => page.evaluate(([f, a]) => new Function('s', 'a', f)(document.getElementById('ccx-host').shadowRoot, a), [fn.toString().replace(/^[^{]*{|}$/g, ''), arg]);
  const descargar = async (accion, nombre) => {
    const t0 = Date.now();
    const [d] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), accion()]);
    const destino = path.join(SAL, nombre + path.extname(d.suggestedFilename()));
    await d.saveAs(destino);
    console.log('  descargado:', d.suggestedFilename(), '->', path.basename(destino), (Date.now() - t0) + ' ms');
    return destino;
  };
  for (const [id, url] of CANCIONES) {
    console.log('==', id);
    await page.goto(url, { waitUntil: 'commit', timeout: 60000 });
    await page.waitForFunction(() => document.documentElement.hasAttribute('data-ccx-ready') && document.getElementById('ccx-host') && document.querySelector('pre b[data-chord-name]'), null, { timeout: 60000 });
    await page.waitForTimeout(1500);
    await page.evaluate(() => { const s = document.getElementById('ccx-host').shadowRoot; if (s.querySelector('.panel').classList.contains('collapsed')) s.querySelector('.head').click(); const r = s.querySelector('.reset'); if (!r.disabled) r.click(); });
    const clic = sel => page.evaluate(s => document.getElementById('ccx-host').shadowRoot.querySelector(s).click(), sel);
    await descargar(() => clic('[data-cap="jpg"]'), id + '_original');
    await descargar(() => clic('[data-cap="pdf"]'), id + '_original');
    console.log('  mensaje:', await page.evaluate(() => document.getElementById('ccx-host').shadowRoot.querySelector('.capmsg').textContent));
    // transponer +1 tono y volver a guardar: el tono y los acordes deben cambiar
    await clic('[data-g="2"]'); await page.waitForTimeout(300);
    await descargar(() => clic('[data-cap="pdf"]'), id + '_mas1');
    // un solo acorde editado: el tono ya no se puede saber y se omite
    await clic('.reset'); await page.waitForTimeout(200);
    await page.evaluate(() => { const b = document.querySelector('pre b[data-chord-name]'); b.scrollIntoView({ block: 'center' }); });
    await page.waitForTimeout(300);
    await page.evaluate(() => document.querySelectorAll('#modal-root > *, [class*=modalOverlay]').forEach(e => e.remove()));
    await page.click('pre b[data-chord-name] >> nth=0');
    await page.waitForTimeout(400);
    await clic('.quals button[data-q="m7"]'); await clic('.one'); await page.waitForTimeout(300);
    await descargar(() => clic('[data-cap="jpg"]'), id + '_editado');
    await clic('.reset');
  }
  // Desde el menú de la extensión (mismo mensaje que manda el botón)
  const ext = await (async () => { const p = await ctx.newPage(); await p.goto('chrome://extensions'); await p.waitForTimeout(800);
    const i = await p.evaluate(() => document.querySelector('extensions-manager').shadowRoot.querySelector('extensions-item-list').shadowRoot.querySelector('extensions-item').id); await p.close(); return i; })();
  const otra = await ctx.newPage(); await otra.goto('https://example.com');
  const pop = await ctx.newPage(); await pop.goto(`chrome-extension://${ext}/popup.html`);
  await pop.screenshot({ path: path.join(SAL, 'popup.png') });
  const enviar = (patron, formato) => pop.evaluate(([pat, f]) => new Promise(ok => chrome.tabs.query({}, ts => { const t = ts.sort((a, b) => a.index - b.index)[pat === 'example' ? 1 : 0]; if (!t) return ok({ error: 'sin pestaña' });
    chrome.tabs.sendMessage(t.id, { tipo: 'ccx-captura', formato: f }, r => ok(r || { error: chrome.runtime.lastError && chrome.runtime.lastError.message })); })), [patron, formato]);
  console.log('menú en otra página:', JSON.stringify(await enviar('example', 'pdf')));
  const [d] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), enviar('cifraclub', 'jpg')]);
  console.log('menú -> descarga:', d.suggestedFilename());
  await page.bringToFront();
  await page.screenshot({ path: path.join(SAL, 'panel.png') });
  console.log('errores:', errores.length ? errores : 'ninguno');
  await ctx.close();
})();
