// Çekim modu: R → Enter, tüm sahneler hatasız oynuyor mu, süre ≤ 3 dk mı?
const { chromium } = require('playwright');
(async () => {
  const S = process.argv[2] || '.';
  const BASE = (process.env.BASE_URL || 'http://localhost:4173') + '/';
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [], warns = [];
  pg.on('pageerror', e => errs.push(e.message));
  pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); if (m.text().includes('[çekim]') || m.text().includes('Sahne')) warns.push(m.text()); });
  await pg.goto(BASE);
  // GEMINI_KEY verilirse çekim AI açık oynar (anahtar yalnızca bu tarayıcı oturumunda)
  if (process.env.GEMINI_KEY) { await pg.evaluate((k) => localStorage.setItem('wkta.geminiKey', k), process.env.GEMINI_KEY); await pg.reload(); }
  await pg.waitForTimeout(800);
  await pg.keyboard.press('r');
  await pg.screenshot({ path: S + '/d0-ready.png' });
  const t0 = Date.now();
  await pg.keyboard.press('Enter');
  let last = '';
  for (let i = 0; i < 400; i++) {
    await pg.waitForTimeout(1000);
    const title = await pg.evaluate(() => document.querySelector('.director-title')?.textContent || null);
    if (title && title !== last) { last = title; console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', title); await pg.screenshot({ path: S + `/d-${title.split(' ')[0]}.png` }); }
    if (await pg.isVisible('.director-overlay.end')) break;
  }
  console.log('total', ((Date.now() - t0) / 1000).toFixed(0) + 's', '| end', await pg.isVisible('.director-overlay.end'));
  await pg.screenshot({ path: S + '/d-end.png' });
  await pg.keyboard.press('Escape');
  await pg.click('.tabs >> text=Rapor');
  console.log('score', await pg.evaluate(() => document.querySelector('.score')?.textContent || 'yok'));
  await pg.click('.tabs >> text=Arşiv');
  console.log('archived', await pg.$$eval('.evidence.archived .ev-title strong', n => n.map(x => x.textContent)));
  console.log('ai answers', await pg.evaluate(() => (document.body.innerText.match(/✨ Gemini/g) || []).length));
  console.log('warns', warns); console.log('errors', errs); await b.close();
})();
