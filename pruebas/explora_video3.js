const { chromium } = require(process.env.USERPROFILE + '/.claude/skills/playwright-skill/node_modules/playwright');
const path = require('path');
const URL = process.argv[2] || 'https://www.cifraclub.com.br/legiao-urbana/tempo-perdido/';
(async () => {
  const exe = path.join(process.env.LOCALAPPDATA, 'ms-playwright/chromium-1255/chrome-win64/chrome.exe');
  const ctx = await chromium.launchPersistentContext(path.join(__dirname, 'perfil-pc'), { headless: false, executablePath: exe, viewport: { width: 1300, height: 850 } });
  const page = ctx.pages()[0] || await ctx.newPage();
  const reqs = [];
  page.on('request', r => { const u = r.url(); if (/youtube|ytimg|googlevideo|\.mp4|\.m3u8|video/i.test(u)) reqs.push(r.resourceType() + ' ' + u.slice(0, 130)); });
  await page.goto(URL, { waitUntil: 'commit', timeout: 60000 });
  await page.waitForSelector('pre b[data-chord-name]', { timeout: 45000 });
  await page.waitForTimeout(5000);
  await page.addStyleTag({ content: '#modal-root{display:none!important}' });
  await page.mouse.click(928, 262);
  await page.waitForTimeout(12000);
  const info = await page.evaluate(() => {
    const deep = (root, out) => { root.querySelectorAll('*').forEach(e => { if (e.tagName === 'VIDEO' || e.tagName === 'IFRAME' || e.tagName === 'AUDIO') out.push(e.tagName + ' ' + (e.src || e.currentSrc || '').slice(0, 120) + ' ' + e.offsetWidth + 'x' + e.offsetHeight); if (e.shadowRoot) deep(e.shadowRoot, out); }); return out; };
    return deep(document, []);
  });
  console.log(info.join('\n'));
  console.log('--- reqs'); console.log([...new Set(reqs)].slice(0, 25).join('\n'));
  console.log('frames', page.frames().length, page.frames().map(f => f.url().slice(0, 80)).filter(u => u && u !== 'about:blank').join(' | '));
  await ctx.close();
})();
