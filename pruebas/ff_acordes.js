// Reproduce en Firefox: panel que aparece y desaparece; editor que no abre.
const { Builder, By } = require('selenium-webdriver');
const firefox = require('selenium-webdriver/firefox');
const path = require('path'); const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const URL = process.argv[2] || 'https://www.cifraclub.com/jesus-adrian-romero/sumergeme/';
(async () => {
  const opt = new firefox.Options().windowSize({ width: 1300, height: 900 });
  const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opt).build();
  const estado = () => d.executeScript(`const h=document.getElementById('ccx-host'); return { host: !!h, conectado: !!(h&&h.isConnected), display: h?getComputedStyle(h).display:null,
     acordes: document.querySelectorAll('pre b[data-chord-name]').length, listo: document.documentElement.hasAttribute('data-ccx-ready'),
     pop: h ? h.shadowRoot.querySelector('.pop').classList.contains('open') : null }`);
  try {
    await d.installAddon(path.resolve(__dirname, '..'), true);
    for (const ronda of [1, 2]) {
      if (ronda === 1) await d.get(URL); else await d.navigate().refresh();
      const linea = [];
      for (let i = 0; i < 16; i++) { await sleep(500); try { linea.push(JSON.stringify(await estado())); } catch (e) { linea.push('err ' + e.message.slice(0, 60)); } }
      console.log('RONDA', ronda); console.log([...new Set(linea)].join('\n'));
      const b = await d.findElement(By.css('pre b[data-chord-name]'));
      await d.executeScript('arguments[0].scrollIntoView({block:"center"})', b); await sleep(600);
      await d.executeScript('document.querySelectorAll("[class*=modalOverlay]").forEach(e=>e.remove())');
      try { await b.click(); } catch (e) { console.log('clic:', e.message.slice(0, 120)); }
      for (const ms of [200, 800, 2000]) { await sleep(ms); console.log('tras clic', ms, JSON.stringify(await estado())); }
    }
    fs.writeFileSync('ff_acordes.png', await d.takeScreenshot(), 'base64');
  } finally { await d.quit(); }
})();
