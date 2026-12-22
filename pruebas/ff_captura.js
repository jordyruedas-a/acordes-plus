// Firefox: guardar JPG y PDF desde el panel; revisa que los archivos lleguen a la carpeta de descargas.
const { Builder, By } = require('/c/Users/Jordan/Documents/MCP-Repos/Proyectos/Extensiones/subtitulos-es/pruebas/node_modules/selenium-webdriver'.replace(/^\/c/, 'C:'));
const firefox = require('C:/Users/Jordan/Documents/MCP-Repos/Proyectos/Extensiones/subtitulos-es/pruebas/node_modules/selenium-webdriver/firefox');
const path = require('path'); const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DESC = path.join(__dirname, 'salida', 'firefox2'); fs.mkdirSync(DESC, { recursive: true }); 
(async () => {
  const opt = new firefox.Options().setBinary('C:/Program Files/Mozilla Firefox/firefox.exe').windowSize({ width: 1300, height: 900 });
  opt.setPreference('browser.download.folderList', 2);
  opt.setPreference('browser.download.dir', DESC);
  opt.setPreference('browser.download.useDownloadDir', true);
  opt.setPreference('browser.download.always_ask_before_handling_new_types', false);
  opt.setPreference('browser.helperApps.neverAsk.saveToDisk', 'application/pdf,image/jpeg');
  opt.setPreference('pdfjs.disabled', true);
  opt.setPreference('browser.download.open_pdf_attachments_inline', false);
  const d = await new Builder().forBrowser('firefox').setFirefoxOptions(opt).build();
  const esperarArchivo = async (ext, antes) => { for (let i = 0; i < 16; i++) { const fs2 = fs.readdirSync(DESC).filter(f => f.endsWith(ext) && !antes.includes(f)); if (fs2.length) return fs2[0]; await sleep(250); } return null; };
  try {
    await d.installAddon(path.resolve(__dirname, '../dist/acordes-plus-1.2.0.zip'), true);
    for (const url of ['https://www.cifraclub.com/jesus-adrian-romero/sumergeme/', 'https://www.cifraclub.com.br/legiao-urbana/tempo-perdido/']) {
      await d.get(url);
      for (let i = 0; i < 60; i++) { if (await d.executeScript('return document.documentElement.hasAttribute("data-ccx-ready") && !!document.getElementById("ccx-host")')) break; await sleep(500); }
      await sleep(1500);
      await d.executeScript(`const s=document.getElementById('ccx-host').shadowRoot; if (s.querySelector('.panel').classList.contains('collapsed')) s.querySelector('.head').click();`);
      for (const f of ['jpg', 'pdf']) {
        const antes = fs.readdirSync(DESC);
        const t0 = Date.now();
        await d.executeScript(`document.getElementById('ccx-host').shadowRoot.querySelector('[data-cap="${f}"]').click()`);
        const arch = await esperarArchivo('.' + f, antes);
        await sleep(300); const msg = await d.executeScript(`return document.getElementById('ccx-host').shadowRoot.querySelector('.capmsg').textContent`);
        console.log(f.toUpperCase(), arch ? 'OK ' + arch + ' ' + fs.statSync(path.join(DESC, arch)).size + ' bytes ' + (Date.now() - t0) + ' ms' : 'NO LLEGÓ', '|', msg);
      }
    }
    // doble clic rápido: no debe bajar dos veces ni romperse
    const antes = fs.readdirSync(DESC).length;
    await d.executeScript(`const b=document.getElementById('ccx-host').shadowRoot.querySelector('[data-cap="pdf"]'); b.click(); b.click(); b.click();`);
    await sleep(3000);
    console.log('triple clic -> archivos nuevos:', fs.readdirSync(DESC).length - antes);
    fs.writeFileSync(path.join(__dirname, 'salida', 'ff_panel.png'), await d.takeScreenshot(), 'base64');
  } finally { await d.quit(); }
})();
