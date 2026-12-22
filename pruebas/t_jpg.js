const { chromium } = require(process.env.USERPROFILE + '/.claude/skills/playwright-skill/node_modules/playwright');
const path = require('path'); const fs = require('fs');
(async () => {
  const exe = path.join(process.env.LOCALAPPDATA, 'ms-playwright/chromium-1255/chrome-win64/chrome.exe');
  const b = await chromium.launch({ headless: true, executablePath: exe });
  const p = await b.newPage();
  await p.setContent('<html><body></body></html>');
  await p.addScriptTag({ path: path.resolve(__dirname, '../captura.js') });
  const r = await p.evaluate(() => {
    const R = (...x) => x.map(t => typeof t === 'string' ? { t } : t);
    const casos = {
      titulo_largo: { titulo: 'Una canción con un título larguísimo que no cabe en una sola línea de ninguna manera posible', artista: 'Artista con nombre muy largo también para probar el corte', tono: 'Bb', renglones: [R({ t: 'Bb', c: true }), R('Hola'), R('-'.repeat(200))] },
      enorme: { titulo: 'Enorme', artista: 'A', tono: '', renglones: Array.from({ length: 1500 }, (_, i) => R(i % 2 ? 'letra ' + i : '')) },
    };
    const out = {};
    for (const [k, c] of Object.entries(casos)) { const cv = CCXCaptura.dibujar(c); out[k] = { w: cv.width, h: cv.height, img: k === 'titulo_largo' ? cv.toDataURL('image/png') : '' }; }
    return out;
  });
  for (const [k, v] of Object.entries(r)) { console.log(k, v.w + 'x' + v.h); if (v.img) fs.writeFileSync('salida/t_' + k + '.png', Buffer.from(v.img.split(',')[1], 'base64')); }
  await b.close();
})();
