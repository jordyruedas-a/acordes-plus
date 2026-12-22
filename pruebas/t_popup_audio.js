// Audio del video desde el MENÚ del ícono (Chrome con la extensión), en youtube.com o en Cifra Club.
// El menú se abre en una ventana aparte (popup.html?prueba) para que la pestaña del video siga activa y sin frenar sus temporizadores.
// uso: node t_popup_audio.js youtube|cifra [movil]
const { chromium } = require(process.env.USERPROFILE + '/.claude/skills/playwright-skill/node_modules/playwright');
const path = require('path');
const EXT = path.resolve(__dirname, '..');
const SITIO = process.argv[2] || 'youtube';
const movil = process.argv[3] === 'movil';
const ESPERA = +(process.env.ESPERA || 30);
(async () => {
  const exe = path.join(process.env.LOCALAPPDATA, 'ms-playwright/chromium-1255/chrome-win64/chrome.exe');
  const opts = { headless: false, executablePath: exe, args: ['--disable-extensions-except=' + EXT, '--load-extension=' + EXT] };
  if (movil) Object.assign(opts, { viewport: { width: 390, height: 800 }, hasTouch: true, deviceScaleFactor: 2,
    userAgent: 'Mozilla/5.0 (Android 14; Mobile; rv:145.0) Gecko/145.0 Firefox/145.0' });
  else opts.viewport = { width: 1300, height: 850 };
  const ctx = await chromium.launchPersistentContext(path.join(__dirname, 'perfil-' + (movil ? 'movil' : 'pc')), opts);
  const page = ctx.pages()[0] || await ctx.newPage();
  const errores = [];
  page.on('pageerror', e => { if (/ccx|Acordes/i.test(e.message)) errores.push(e.message); });

  // id de la extensión
  const pe = await ctx.newPage(); await pe.goto('chrome://extensions'); await pe.waitForTimeout(800);
  const id = await pe.evaluate(() => document.querySelector('extensions-manager').shadowRoot.querySelector('extensions-item-list').shadowRoot.querySelector('extensions-item').id);
  await pe.close();

  const yt = () => SITIO === 'youtube' ? page.mainFrame() : page.frames().find(f => /youtube\.com\/embed/.test(f.url()));
  const vinfo = async () => { const f = yt(); try { return f ? await f.evaluate(() => { const v = document.querySelector('video'); return v ? { paused: v.paused, t: +v.currentTime.toFixed(1), rate: v.playbackRate } : null; }) : null; } catch (e) { return 'frame cambió'; } };
  const saltarAnuncio = async () => { const f = yt(); if (!f) return; const b = f.locator('.ytp-skip-ad-button, .ytp-ad-skip-button-modern').first(); if (await b.count() && await b.isVisible().catch(() => false)) await b.click().catch(() => {}); };
  let zona = null; // dónde tocar el video (gesto para el sonido)

  if (SITIO === 'youtube') {
    await page.goto('https://www.youtube.com/watch?v=' + (process.env.VIDEO || 'qku-HL1pmYs'), { waitUntil: 'domcontentloaded', timeout: 90000 });
    for (const t of ['Aceptar todo', 'Accept all', 'Aceitar tudo']) { const b = page.locator(`button:has-text("${t}")`).first(); if (await b.count()) { await b.click().catch(() => {}); break; } }
    await page.waitForSelector('video', { timeout: 30000, state: 'attached' });
    await page.waitForTimeout(3000);
    zona = await page.locator('#movie_player, video').first().boundingBox();
  } else {
    await page.goto('https://www.cifraclub.com.br/legiao-urbana/tempo-perdido/', { waitUntil: 'commit', timeout: 60000 });
    await page.waitForSelector('pre b[data-chord-name]', { timeout: 45000 });
    await page.waitForTimeout(4000);
    await page.addStyleTag({ content: '#modal-root,[class*="song-sheet"],[class*="SongSheet"]{display:none!important}' });
    console.log('panel de la página sin sección de audio:', await page.evaluate(() => !document.getElementById('ccx-host').shadowRoot.querySelector('.ausec, .au')));
    await page.evaluate(() => { const r = document.getElementById('ccx-host').shadowRoot; if (!r.querySelector('.panel').classList.contains('collapsed')) r.querySelector('.head').click(); });
    const th = page.locator('button:visible:has(.thumbnail[data-overlay])').first();
    if (movil) await th.tap({ timeout: 15000 }); else await th.click({ timeout: 15000 });
    await page.waitForSelector('iframe[src*="youtube.com/embed/"]', { timeout: 20000 });
    await page.waitForTimeout(5000);
    console.log('frames:', page.frames().map(f => f.url().slice(0, 60)).filter(u => /youtube/.test(u)));
    zona = await page.locator('iframe[src*="youtube.com/embed/"]').boundingBox();
  }
  console.log('nada flotante de la extensión en la página:', await page.evaluate(() => !document.getElementById('ccx-audio-host')));
  // un toque en el video: el navegador deja sonar el audio de la página
  await page.mouse.click(zona.x + zona.width / 2, zona.y + zona.height / 2); await page.waitForTimeout(1000);
  let v = await vinfo(); if (v && v.paused) { await page.mouse.click(zona.x + zona.width / 2, zona.y + zona.height / 2); await page.waitForTimeout(1000); }
  console.log('video:', JSON.stringify(await vinfo()));

  // abrir el menú en otra ventana
  const cdp = await ctx.newCDPSession(page);
  const nueva = ctx.waitForEvent('page');
  await cdp.send('Target.createTarget', { url: `chrome-extension://${id}/popup.html?prueba`, newWindow: true, width: 380, height: 760 });
  const pop = await nueva;
  await pop.setViewportSize({ width: movil ? 420 : 340, height: 900 });
  await pop.waitForSelector('#vista-audio .au', { timeout: 10000, state: 'attached' });
  console.log('pestaña inicial del menú:', await pop.evaluate(() => (document.querySelector('#tabs .on') || {}).textContent || 'sin pestañas'));
  if (SITIO === 'cifra' && await pop.evaluate(() => document.getElementById('vista-audio').hidden)) await pop.click('[data-vista="audio"]');
  await pop.waitForTimeout(800);
  const T = (s) => pop.evaluate(x => { const e = document.querySelector(x); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, s);
  const nombre = SITIO + (movil ? '_movil' : '');
  console.log('menú: sub =', await T('#sub'), '| pestañas visibles =', await pop.evaluate(() => !document.getElementById('tabs').hidden), '| msg =', await T('.aumsg'));
  await pop.screenshot({ path: path.join(__dirname, `popup_${nombre}_1.png`), fullPage: true });

  await pop.click('[data-au="detectar"]');
  await pop.waitForTimeout(2500);
  console.log('tras Detectar:', await T('.aumsg'), '|', await T('.audet'));
  for (let i = 0; i < ESPERA / 5; i++) {
    await page.waitForTimeout(5000);
    await saltarAnuncio();
    console.log(`  ${(i + 1) * 5}s: ${await T('.aunom')} | ${await T('.aularg')} | ${await T('.auchips')} | ${await T('.auring b')} | ${await T('.aumsg')} | ${JSON.stringify(await vinfo())}`);
    if (i === 1) await pop.screenshot({ path: path.join(__dirname, `popup_${nombre}_2_escuchando.png`), fullPage: true });
  }
  console.log('comparación:', await T('.aucmp'));
  await page.screenshot({ path: path.join(__dirname, `pagina_${nombre}.png`) });
  await pop.screenshot({ path: path.join(__dirname, `popup_${nombre}_3_detectado.png`), fullPage: true });

  await pop.click('[data-ps="2"]'); await pop.waitForTimeout(400);
  await pop.click('[data-vel="0.05"]'); await pop.waitForTimeout(1500);
  console.log('pitch +1 y +5%:', await T('.aupsv'), '|', await T('.auvelv'), '|', await T('.auchips'), '| método =', await pop.evaluate(() => document.querySelector('.aucard').dataset.metodo), '| video =', JSON.stringify(await vinfo()));
  // barra de velocidad
  await pop.evaluate(() => { const r = document.querySelector('.aurango'); r.value = 80; r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('change')); });
  await pop.waitForTimeout(1500);
  console.log('barra a 80%:', await T('.auvelv'), '| video =', JSON.stringify(await vinfo()));
  if (SITIO === 'cifra') {
    const acordes = () => page.$$eval('pre b[data-chord-name]', bs => bs.slice(0, 6).map(b => b.textContent).join(' '));
    const antes = await acordes();
    await pop.click('.ausig'); await pop.waitForTimeout(400);
    await pop.click('[data-ps="1"]'); await pop.waitForTimeout(1200);
    console.log('acordes siguen al audio (+½):', antes, '=>', await acordes(), '|', await T('.aupsv'));
    await pop.screenshot({ path: path.join(__dirname, `popup_${nombre}_4_pitch.png`), fullPage: true });
    await pop.click('.ausig'); await pop.waitForTimeout(300);
    await pop.click('[data-vista="cifra"]'); await pop.waitForTimeout(400);
    await pop.screenshot({ path: path.join(__dirname, `popup_${nombre}_5_acordes.png`), fullPage: true });
    await pop.click('[data-vista="audio"]'); await pop.waitForTimeout(300);
  } else await pop.screenshot({ path: path.join(__dirname, `popup_${nombre}_4_pitch.png`), fullPage: true });

  // cerrar y volver a abrir el menú: el estado vive en la página
  await pop.close();
  const nueva2 = ctx.waitForEvent('page');
  await cdp.send('Target.createTarget', { url: `chrome-extension://${id}/popup.html?prueba`, newWindow: true, width: 380, height: 760 });
  const pop2 = await nueva2; await pop2.waitForSelector('#vista-audio .au', { state: 'attached' }); await pop2.waitForTimeout(300); await pop2.waitForTimeout(1200);
  const T2 = (s) => pop2.evaluate(x => { const e = document.querySelector(x); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, s);
  console.log('menú reabierto:', await T2('.aunom'), '|', await T2('.aupsv'), '|', await T2('.auvelv'));
  await pop2.click('[data-ps="0"]'); await pop2.click('.auvelv'); await pop2.waitForTimeout(1200);
  console.log('reset:', await T2('.aupsv'), await T2('.auvelv'), JSON.stringify(await vinfo()));
  if (errores.length) console.log('ERRORES:', errores.join('\n'));
  await ctx.close();
})().catch(e => { console.error('FALLO', e.message); process.exit(1); });
