// Firefox: audio del video desde el MENÚ del ícono (popup.html?prueba en otra ventana). uso: node ff_popup_audio.js youtube|cifra [movil]
const W = 'C:/Users/Jordan/Documents/MCP-Repos/Proyectos/Extensiones/subtitulos-es/pruebas/node_modules/selenium-webdriver';
const { Builder, By } = require(W);
const firefox = require(W + '/firefox');
const path = require('path');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SITIO = process.argv[2] || 'youtube';
const movil = process.argv[3] === 'movil';
const ESPERA = +(process.env.ESPERA || 35);
const UUID = '6c1d1f8e-1a2b-4c3d-9e8f-0a1b2c3d4e5f';
(async () => {
  const opt = new firefox.Options().setBinary('C:/Program Files/Mozilla Firefox/firefox.exe').windowSize(movil ? { width: 420, height: 900 } : { width: 1300, height: 900 });
  opt.setPreference('extensions.webextensions.uuids', JSON.stringify({ 'acordes-plus@cifraclub.local': UUID }));
  if (movil) opt.setPreference('general.useragent.override', 'Mozilla/5.0 (Android 14; Mobile; rv:145.0) Gecko/145.0 Firefox/145.0');
  const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opt)
    .setFirefoxService(new firefox.ServiceBuilder().addArguments('--allow-system-access')).build(); // para abrir el menú (moz-extension://)
  try {
    await d.installAddon(path.resolve(__dirname, '../dist/acordes-plus-1.4.0.xpi'), true);
    const pagina = await d.getWindowHandle();
    let video = null; // elemento donde tocar
    if (SITIO === 'youtube') {
      await d.get('https://www.youtube.com/watch?v=' + (process.env.VIDEO || 'qku-HL1pmYs'));
      await sleep(4000);
      await d.executeScript(`for (const b of document.querySelectorAll('button')) if (/Aceptar todo|Accept all/.test(b.textContent)) { b.click(); break; }`);
      await sleep(3000);
      video = await d.findElement(By.css('#movie_player'));
    } else {
      await d.get('https://www.cifraclub.com.br/legiao-urbana/tempo-perdido/');
      for (let i = 0; i < 60; i++) { if (await d.executeScript('return document.documentElement.hasAttribute("data-ccx-ready") && !!document.getElementById("ccx-host")')) break; await sleep(500); }
      await sleep(3000);
      await d.executeScript(`const st=document.createElement('style'); st.textContent='#modal-root,[class*="song-sheet"]{display:none!important}'; document.head.appendChild(st);
        const r=document.getElementById('ccx-host').shadowRoot; if (!r.querySelector('.panel').classList.contains('collapsed')) r.querySelector('.head').click();`);
      console.log('panel sin sección de audio:', await d.executeScript(`return !document.getElementById('ccx-host').shadowRoot.querySelector('.ausec, .au')`));
      let th = null;
      for (const e of await d.findElements(By.css('button .thumbnail[data-overlay]'))) if (await e.isDisplayed()) { th = e; break; }
      await d.executeScript('arguments[0].scrollIntoView({block:"center"})', th); await sleep(500);
      if (movil) await d.executeScript('arguments[0].closest("button").click()', th); else await th.click();
      for (let i = 0; i < 40; i++) { if (await d.executeScript('return !!document.querySelector("iframe[src*=\'youtube.com/embed/\']")')) break; await sleep(500); }
      await sleep(5000);
      video = await d.findElement(By.css('iframe[src*="youtube.com/embed/"]'));
    }
    console.log('nada flotante en la página:', await d.executeScript('return !document.getElementById("ccx-audio-host")'));
    await d.executeScript('arguments[0].scrollIntoView({block:"center"})', video); await sleep(400);
    await d.actions().move({ origin: video }).click().perform(); await sleep(1500); // toque real: permiso de sonido

    // menú en otra ventana
    await d.switchTo().newWindow('window');
    const menu = await d.getWindowHandle();
    await d.manage().window().setRect({ width: movil ? 430 : 380, height: 900 });
    await d.setContext(firefox.Context.CHROME);
    await d.executeScript(`gBrowser.selectedBrowser.fixupAndLoadURIString(arguments[0], { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });`, `moz-extension://${UUID}/popup.html?prueba`);
    await d.setContext(firefox.Context.CONTENT);
    await sleep(1500);
    const T = (s) => d.executeScript(`const e=document.querySelector('${s}'); return e? e.textContent.replace(/\\s+/g,' ').trim(): null;`);
    console.log('menú:', await T('#sub'), '| pestaña:', await T('#tabs .on'), '| msg:', await T('.aumsg'));
    if (SITIO === 'cifra' && await d.executeScript('return document.getElementById("vista-audio").hidden')) await d.findElement(By.css('[data-vista="audio"]')).click();
    // ¿pide tocar el video? se toca en la ventana de la página y se vuelve
    const tocar = async () => {
      await d.switchTo().window(pagina);
      await d.actions().move({ origin: video }).click().perform(); await sleep(800);
      await d.switchTo().window(menu);
    };
    await d.findElement(By.css('[data-au="detectar"]')).click(); await sleep(2500);
    if (/Toca una vez/.test(await T('.aumsg') || '')) { console.log('-> pide gesto'); await tocar(); await sleep(1500); }
    for (let i = 0; i < ESPERA / 5; i++) {
      await sleep(5000);
      if (i % 2 === 1) { // saltar anuncios
        await d.switchTo().window(pagina);
        try {
          if (SITIO === 'cifra') await d.switchTo().frame(video);
          await d.executeScript(`const b=document.querySelector('.ytp-skip-ad-button, .ytp-ad-skip-button-modern'); if (b) b.click();`);
        } catch (e) { /* */ }
        await d.switchTo().defaultContent(); await d.switchTo().window(menu);
      }
      console.log(`  ${(i + 1) * 5}s: ${await T('.aunom')} | ${await T('.aularg')} | ${await T('.auchips')} | ${await T('.auring b')} | ${await T('.aumsg')} | ${await T('.aucmp')}`);
    }
    await d.findElement(By.css('[data-ps="2"]')).click(); await sleep(400);
    await d.executeScript(`const r=document.querySelector('.aurango'); r.value=90; r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('change'));`);
    await sleep(1500);
    console.log('pitch +1 / barra 90%:', await T('.aupsv'), '|', await T('.auvelv'), '|', await T('.auchips'), '| método:', await d.executeScript('return document.querySelector(".aucard").dataset.metodo'));
    const fs = require('fs');
    fs.writeFileSync(path.join(__dirname, `ff_popup_${SITIO}${movil ? '_movil' : ''}.png`), await d.takeScreenshot(), 'base64');
    await d.switchTo().window(pagina);
    if (SITIO === 'cifra') await d.switchTo().frame(video);
    console.log('video real:', JSON.stringify(await d.executeScript('const v=document.querySelector("video"); return v && {rate:v.playbackRate, t:+v.currentTime.toFixed(1), paused:v.paused, pp:v.preservesPitch, dur:+v.duration.toFixed(0), jugador:(document.querySelector(".html5-video-player")||{}).className, overlay:!!document.querySelector(".ytp-ad-player-overlay"), adshow:[...document.querySelectorAll(".ad-showing")].map(e=>e.tagName+"."+e.className.slice(0,40))}')));
    await d.switchTo().defaultContent(); await d.switchTo().window(menu);
    await d.findElement(By.css('[data-ps="0"]')).click(); await d.findElement(By.css('.auvelv')).click(); await sleep(800);
    console.log('reset:', await T('.aupsv'), await T('.auvelv'));
  } finally { await d.quit(); }
})().catch(e => { console.error('FALLO', e.message); process.exit(1); });
