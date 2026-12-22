const { chromium } = require(process.env.USERPROFILE + '/.claude/skills/playwright-skill/node_modules/playwright');
const path = require('path');
const URL = process.argv[2] || 'https://www.cifraclub.com.br/legiao-urbana/tempo-perdido/';
(async () => {
  const exe = path.join(process.env.LOCALAPPDATA, 'ms-playwright/chromium-1255/chrome-win64/chrome.exe');
  const ctx = await chromium.launchPersistentContext(path.join(__dirname, 'perfil-pc'), { headless: false, executablePath: exe, viewport: { width: 1300, height: 850 } });
  const page = ctx.pages()[0] || await ctx.newPage();
  await page.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  await page.waitForSelector('pre b[data-chord-name]', { timeout: 45000 });
  await page.waitForTimeout(5000);
  await page.addStyleTag({ content: '#modal-root{display:none!important}' });
  const b = page.locator('button:has-text("aula")').first();
  console.log('html btn:', (await b.evaluate(e => e.outerHTML)).slice(0, 300));
  // primer botón con ícono play arriba a la derecha
  await page.mouse.click(928, 262);
  await page.waitForTimeout(6000);
  const info = await page.evaluate(() => [...document.querySelectorAll('iframe')].map(f => ({ src: (f.src || '').slice(0, 160), allow: f.allow, parent: f.parentElement.className.slice(0,80), w: f.offsetWidth, h: f.offsetHeight })));
  await page.waitForTimeout(8000); console.log(JSON.stringify(info.filter(i=>i.w>100), null, 1));
  console.log('frames:', page.frames().map(f => f.url().slice(0, 120)).filter(u=>/you|video|player/i.test(u))); const yt = page.frames().find(f=>/youtube/.test(f.url())); if (yt) console.log('video en frame:', await yt.evaluate(()=>{const v=document.querySelector('video'); return v? {src:v.src.slice(0,60), paused:v.paused, t:v.currentTime}:null}));
  await page.screenshot({ path: path.join(__dirname, 'explora_video2.png') });
  await ctx.close();
})();
