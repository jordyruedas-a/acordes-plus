// Simula que Cifra Club vuelve a dibujar la página (como cuando otra extensión la tocó antes que React).
const { Builder, By } = require('selenium-webdriver');
const firefox = require('selenium-webdriver/firefox');
const path = require('path');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const opt = new firefox.Options().windowSize({ width: 1300, height: 900 });
  const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opt).build();
  const est = () => d.executeScript(`const h=document.getElementById('ccx-host'); return {host: !!(h&&h.isConnected), display: h?getComputedStyle(h).display:null, pop: h? h.shadowRoot.querySelector('.pop').classList.contains('open'):null}`);
  try {
    await d.installAddon(path.resolve(__dirname, '..'), true);
    await d.get('https://www.cifraclub.com/jesus-adrian-romero/sumergeme/');
    for (let i = 0; i < 30; i++) { if (await d.executeScript('return document.documentElement.hasAttribute("data-ccx-ready") && !!document.getElementById("ccx-host")')) break; await sleep(500); }
    await sleep(1500);
    console.log('antes:', JSON.stringify(await est()));
    await d.executeScript(`document.getElementById('ccx-host').remove(); const b=document.body; b.replaceWith(b.cloneNode(true));`);
    console.log('justo después de redibujar:', JSON.stringify(await est()));
    await sleep(1500);
    console.log('1.5 s después:', JSON.stringify(await est()));
    await d.executeScript('const st=document.createElement("style"); st.textContent="#modal-root{display:none!important}"; document.head.appendChild(st);');
    const b = await d.findElement(By.css('pre b[data-chord-name]'));
    await d.executeScript('arguments[0].scrollIntoView({block:"center"})', b); await sleep(500);
    await b.click(); await sleep(700);
    console.log('tras clic en acorde:', JSON.stringify(await est()));
    await d.executeScript(`const s=document.getElementById('ccx-host').shadowRoot; s.querySelector('.quals button[data-q="m"]').click(); s.querySelector('.one').click();`);
    await sleep(500);
    console.log('primer acorde ahora:', await d.executeScript('return document.querySelector("pre b[data-chord-name]").textContent'));
  } finally { await d.quit(); }
})();
