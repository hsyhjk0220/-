// tools/svg/*.svg 를 assets/img/*.jpg 로 굽는다 (PC용 큰 그림 + 휴대폰용 작은 그림).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const src = path.join(__dirname, 'svg');
const out = path.join(__dirname, '..', 'assets', 'img');
fs.mkdirSync(out, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  for (const file of fs.readdirSync(src).filter(f => f.endsWith('.svg'))) {
    const svg = fs.readFileSync(path.join(src, file), 'utf8');
    const w = +svg.match(/width="(\d+)"/)[1];
    const h = +svg.match(/height="(\d+)"/)[1];
    const name = file.replace('.svg', '');
    for (const [suffix, scale] of [['', 1], ['-sm', 0.5]]) {
      const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
      await page.setContent(`<html><body style="margin:0">${svg}</body></html>`);
      await page.screenshot({ path: path.join(out, `${name}${suffix}.jpg`), type: 'jpeg', quality: 82 });
      await page.close();
    }
    console.log('rendered', name);
  }
  await browser.close();
})();
