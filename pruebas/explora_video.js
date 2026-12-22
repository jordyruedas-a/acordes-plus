// Explora cómo Cifra Club inserta el video de YouTube (iframe, carga perezosa).
const { chromium } = require(process.env.USERPROFILE + '/.claude/skills/playwright-skill/node_modules/playwright');
const path = require('path');
const URL = process.argv[2] || 'https://www.cifraclub.com.br/legiao-urbana/tempo-perdido/';
(async () => {
  const exe = path.join(process.env.LOCALAPPDATA, 'ms-playwright/chromium-1255/chrome-win64/chrome.exe');
  const ctx = await chromium.launchPersistentContext(path.join(__dirname, 'perfil-pc'), { headless: false, executablePath: exe, viewport: { width: 1300, height: 850 } });
  const page = ctx.pages()[0] || await ctx.newPage();
  await page.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  await page.waitForSelector('pre b[data-chord-name]', { timeout: 45000 });
  await page.waitForTimeout(6000);
  const info = await page.evaluate(() => {
    const ifr = [...document.querySelectorAll('iframe')].map(f => ({ src: (f.src || '').slice(0, 140), id: f.id, cls: f.className, w: f.width, allow: f.allow }));
    const vids = [...document.querySelectorAll('video')].length;
    const yt = [...document.querySelectorAll('[class*="video" i], [id*="video" i], [data-testid*="video" i]')].slice(0, 15).map(e => e.tagName + '#' + e.id + '.' + String(e.className).slice(0, 60) + ' txt=' + e.textContent.trim().slice(0, 40));
    const btn = [...document.querySelectorAll('button, a')].filter(b => /v[ií]deo|aula|youtube/i.test(b.textContent + b.getAttribute('aria-label'))).slice(0, 10).map(b => b.tagName + ' ' + (b.getAttribute('aria-label') || '') + ' | ' + b.textContent.trim().slice(0, 50));
    return { ifr, vids, yt, btn };
  });
  console.log(JSON.stringify(info, null, 1));
  await page.screenshot({ path: path.join(__dirname, 'explora_video.png') });
  await ctx.close();
})();
