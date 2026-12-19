// 本地视觉/布局自检：启动预览服务，用系统 Chrome 按 iPhone 390×844 截图，并检查横向溢出、报错与关键元素。
// 用法：node tools/screenshots.mjs [outDir]
// 说明：这是开发自检脚本；正式 IPA 的真机/模拟器截图由 GitHub Actions 生成。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

process.env.PORT = process.env.PORT || '8791';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.resolve(ROOT, process.argv[2] || 'docs/screenshots');
fs.mkdirSync(OUT, { recursive: true });

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
].filter(Boolean);
const executablePath = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!executablePath) {
  console.error('未找到 Chrome/Edge，可设置 CHROME_PATH 后重试');
  process.exit(1);
}

await import('./serve.mjs');
await new Promise((r) => setTimeout(r, 300));

const SCREENS = ['home', 'control', 'car', 'energy', 'me', 'obd'];
const browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  locale: 'zh-CN',
  timezoneId: 'Asia/Shanghai',
  colorScheme: 'dark',
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
});

const page = await context.newPage();
const errors = [];
const consoleErrors = [];
page.on('pageerror', (err) => errors.push(`${err.message}`));
page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text());
});

const report = { screens: {}, errors, consoleErrors };

const STATUS_CSS = `
  .preview-status { position: fixed; top: 0; left: 50%; transform: translateX(-50%); width: min(100%, 430px); height: 54px; padding: 0 28px; display: flex; align-items: center; justify-content: space-between; z-index: 400; pointer-events: none; font: 600 15px/1 -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif; color: #fff; letter-spacing: .02em; }
  .preview-status .ps-right { display: inline-flex; align-items: center; gap: 6px; }
  .preview-status .ps-battery { position: relative; width: 25px; height: 12px; border: 1px solid rgba(255,255,255,.55); border-radius: 3.5px; padding: 1.5px; }
  .preview-status .ps-battery i { display: block; height: 100%; width: 78%; background: #fff; border-radius: 1.5px; }
  .preview-status .ps-battery::after { content: ""; position: absolute; right: -3px; top: 3px; width: 2px; height: 4px; background: rgba(255,255,255,.55); border-radius: 0 1px 1px 0; }
`;
const STATUS_HTML = `<div class="preview-status" aria-hidden="true"><span>9:41</span><span class="ps-right">
  <svg width="18" height="12" viewBox="0 0 18 12" fill="none"><rect x="0" y="8" width="3" height="4" rx="1" fill="#fff"/><rect x="5" y="6" width="3" height="6" rx="1" fill="#fff"/><rect x="10" y="3" width="3" height="9" rx="1" fill="#fff"/><rect x="15" y="0" width="3" height="12" rx="1" fill="#fff"/></svg>
  <svg width="16" height="12" viewBox="0 0 16 12" fill="none"><path d="M1 4.4C3 2.4 5.4 1.4 8 1.4s5 1 7 3" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/><path d="M3.3 7C4.6 5.7 6.2 5 8 5s3.4.7 4.7 2" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/><circle cx="8" cy="10" r="1.4" fill="#fff"/></svg>
  <span class="ps-battery"><i></i></span>
</span></div>`;

for (const screen of SCREENS) {
  await page.goto(`http://127.0.0.1:8791/?screen=${screen}&safe=1`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#screen .home-top, #screen .topbar', { timeout: 8000 });
  await page.waitForTimeout(1300);
  await page.addStyleTag({ content: STATUS_CSS });
  await page.evaluate((html) => {
    document.querySelectorAll('.preview-status').forEach((n) => n.remove());
    document.body.insertAdjacentHTML('beforeend', html);
  }, STATUS_HTML);
  await page.waitForTimeout(150);

  const metrics = await page.evaluate(() => {
    const vw = window.innerWidth;
    const overflow = [];
    document.querySelectorAll('#app *').forEach((el) => {
      const cs = getComputedStyle(el);
      if (cs.position === 'fixed' || cs.display === 'none' || cs.visibility === 'hidden') return;
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && r.right > vw + 1.5) {
        overflow.push({ cls: (el.className && String(el.className).slice(0, 60)) || el.tagName, right: Math.round(r.right), w: Math.round(r.width) });
      }
    });
    const actionables = [...document.querySelectorAll('#screen [data-action], #tabbar [data-action]')].map((el) => {
      const r = el.getBoundingClientRect();
      return { text: (el.textContent || '').trim().slice(0, 16), w: Math.round(r.width), h: Math.round(r.height), action: el.dataset.action };
    }).filter((x) => x.w === 0 || x.h === 0);
    return {
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: vw,
      scrollHeight: document.documentElement.scrollHeight,
      overflow: overflow.slice(0, 8),
      zeroSizeActions: actionables,
      title: document.title,
      screenText: (document.querySelector('#screen h1')?.textContent || '').trim(),
      tabbarHidden: document.getElementById('tabbar')?.hidden ?? null,
    };
  });

  await page.screenshot({ path: path.join(OUT, `preview-${screen}.png`) });
  report.screens[screen] = metrics;
  console.log(`[${screen}] h1=${JSON.stringify(metrics.screenText)} scroll=${metrics.scrollHeight} overflow=${metrics.overflow.length} zeroActions=${metrics.zeroSizeActions.length}`);
  if (metrics.overflow.length) console.log('   overflow:', JSON.stringify(metrics.overflow));
  if (metrics.zeroSizeActions.length) console.log('   zero actions:', JSON.stringify(metrics.zeroSizeActions));
}

report.errors = errors;
report.consoleErrors = consoleErrors;
fs.writeFileSync(path.join(OUT, 'layout-report.json'), JSON.stringify(report, null, 2));
console.log('errors:', errors.length, 'consoleErrors:', consoleErrors.length);
if (errors.length) console.log(errors);
if (consoleErrors.length) console.log(consoleErrors);
await browser.close();
process.exit(errors.length ? 1 : 0);

