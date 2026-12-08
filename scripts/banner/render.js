// Gera os banners do GitHub a partir de banner.html (escudos oficiais de assets/logo/png).
// Uso: node scripts/banner/render.js  → grava em assets/banners/
const { chromium } = require('playwright');
const path = require('path');
const OUT = path.join(__dirname, '../../assets/banners');
const VARIANTES = {
  // Social preview do GitHub (Settings → Social preview): 1280×640, até 1 MB
  'github-social-1280x640': { w: 1280, h: 640, dpr: 1, vars: '--logo:150px;--k:20px;--t:84px;--s:17px;--esc:118px;--gap:44px' },
  // Topo do README (gravado em 2× para ficar nítido)
  'github-readme-1280x420': { w: 1280, h: 420, dpr: 2, vars: '--logo:104px;--k:16px;--t:62px;--s:14px;--esc:84px;--gap:30px' },
};
(async () => {
  const browser = await chromium.launch();
  for (const [nome, v] of Object.entries(VARIANTES)) {
    const page = await browser.newPage({ viewport: { width: v.w, height: v.h }, deviceScaleFactor: v.dpr });
    await page.goto('file://' + path.join(__dirname, 'banner.html'));
    await page.evaluate(s => document.body.setAttribute('style', `${s};--w:${innerWidth}px;--h:${innerHeight}px`), v.vars);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT, nome + '.png') });
    console.log('ok', nome);
  }
  await browser.close();
})();
