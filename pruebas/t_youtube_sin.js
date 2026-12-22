// Control: mismo video en youtube.com SIN la extensión, para ver si el error del reproductor es de YouTube/automatización.
const { chromium } = require(process.env.USERPROFILE + '/.claude/skills/playwright-skill/node_modules/playwright');
const path = require('path');
(async () => {
  const exe = path.join(process.env.LOCALAPPDATA, 'ms-playwright/chromium-1255/chrome-win64/chrome.exe');
  const ctx = await chromium.launchPersistentContext(path.join(__dirname, 'perfil-pc'), { headless: false, executablePath: exe, viewport: { width: 1300, height: 850 } });
  const page = ctx.pages()[0] || await ctx.newPage();
  await page.goto('https://www.youtube.com/watch?v=' + (process.argv[2] || 'qku-HL1pmYs'), { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForTimeout(4000); await page.mouse.click(450, 330);
  for (let i = 0; i < 16; i++) {
    await page.waitForTimeout(5000);
    const skip = page.locator('.ytp-skip-ad-button, .ytp-ad-skip-button-modern').first(); if (await skip.count() && await skip.isVisible()) await skip.click().catch(() => {});
    console.log((i + 1) * 5 + 's', JSON.stringify(await page.evaluate(() => { const v = document.querySelector('video'); const e = document.querySelector('.ytp-error'); return { t: v && +v.currentTime.toFixed(0), d: v && v.duration | 0, p: v && v.paused, error: e ? e.innerText.slice(0, 50) : '' }; })));
  }
  await ctx.close();
})();
