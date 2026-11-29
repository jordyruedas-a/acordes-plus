const { Builder, By } = require('selenium-webdriver');
const firefox = require('selenium-webdriver/firefox');
const path = require('path'); const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const opt = new firefox.Options().windowSize({ width: 1300, height: 900 });
  opt.setPreference('intl.accept_languages', 'es-MX,es');
  const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opt).build();
  try {
    await d.installAddon(path.resolve(__dirname, '..'), true);
    await d.get('https://www.cifraclub.com/jesus-adrian-romero/sumergeme/');
    let ant = '';
    for (let i = 0; i < 60; i++) {
      await sleep(500);
      const e = await d.executeScript(`const h=document.getElementById('ccx-host');
        return [document.querySelectorAll('pre b[data-chord-name]').length, document.querySelectorAll('pre').length, document.querySelectorAll('b[data-chord-name]').length,
          h? (h.isConnected?'':'DESCONECTADO ')+getComputedStyle(h).display : 'SIN HOST', document.documentElement.hasAttribute('data-ccx-ready')].join(' | ')`);
      if (e !== ant) { console.log((i/2).toFixed(1)+'s', e); ant = e; }
      if (i === 30) await d.navigate().refresh();
    }
    const muestra = await d.executeScript(`const p=document.querySelector('pre'); return p ? p.outerHTML.slice(0,600) : 'sin pre';`);
    console.log(muestra);
  } finally { await d.quit(); }
})();
