// 交互冒烟测试：用真实浏览器点一遍核心云控流程（本地预览，不依赖真实车辆）。
// 用法：node tools/smoke.mjs
import { chromium } from 'playwright-core';
import fs from 'node:fs';

process.env.PORT = process.env.PORT || '8793';
await import('./serve.mjs');
await new Promise((r) => setTimeout(r, 300));

const CHROME = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].filter(Boolean).find((p) => fs.existsSync(p));
if (!CHROME) {
  console.error('未找到 Chrome/Edge');
  process.exit(1);
}

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 1,
  isMobile: true,
  hasTouch: true,
  locale: 'zh-CN',
  timezoneId: 'Asia/Shanghai',
  colorScheme: 'dark',
});
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

const results = [];
let failed = 0;
async function step(name, fn) {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log('✓', name);
  } catch (err) {
    failed += 1;
    results.push({ name, ok: false, error: err.message });
    console.log('✗', name, '—', err.message.split('\n')[0]);
    try { await page.screenshot({ path: `docs/screenshots/smoke-fail-${results.length}.png` }); } catch {}
  }
}

const state = (fn) => page.evaluate((src) => {
  const app = window.__AION_APP__;
  // eslint-disable-next-line no-new-func
  return new Function('app', `return (${src})(app);`)(app);
}, fn.toString());

async function waitState(fn, timeout = 5000) {
  await page.waitForFunction((src) => {
    const app = window.__AION_APP__;
    if (!app) return false;
    try {
      // eslint-disable-next-line no-new-func
      return Boolean(new Function('app', `return (${src})(app);`)(app));
    } catch { return false; }
  }, fn.toString(), { timeout });
}

async function click(sel) {
  await page.locator(sel).first().click();
}

async function confirmIfPresent() {
  const ok = page.locator('[data-action="confirm-ok"]');
  if (await ok.count()) {
    await ok.first().click();
    return true;
  }
  return false;
}

await page.goto('http://127.0.0.1:8793/?screen=home', { waitUntil: 'networkidle' });
await page.waitForSelector('#screen .home-top');
await page.waitForTimeout(1500);

await step('首页展示这台 AION RT 的纯电数据', async () => {
  const h1 = await page.locator('#screen h1').textContent();
  if (!h1.includes('AION RT 2025')) throw new Error('标题不对: ' + h1);
  const body = await page.locator('#screen').innerText();
  for (const token of ['剩余电量', 'CLTC 续航', '充电', '今日出行', '车辆健康']) {
    if (!body.includes(token)) throw new Error('缺少 ' + token);
  }
  for (const bad of ['燃油', '油耗', '油箱']) {
    if (body.includes(bad)) throw new Error('不应出现: ' + bad);
  }
  const tabs = await page.locator('#tabbar [data-action="nav"]').allTextContents();
  if (!tabs.join('').includes('设置')) throw new Error('缺少设置标签');
  if (tabs.length !== 4) throw new Error('Tab 数量不是 4: ' + tabs.length);
});

await step('首页解锁：二次确认 → 指令执行 → 状态变化', async () => {
  await click('.quick[data-command="unlock"]');
  await page.waitForSelector('[data-action="confirm-ok"]');
  if (!(await page.locator('.confirm-title').textContent()).includes('解锁')) throw new Error('确认弹层标题不对');
  await click('[data-action="confirm-ok"]');
  await waitState((app) => app.engine.vehicle.locked === false);
  await page.waitForSelector('.toast');
  if (!(await page.locator('.toast').innerText()).includes('解锁')) throw new Error('Toast 文案不对');
});

await step('首页锁车：无需确认直接执行', async () => {
  await click('.quick[data-command="lock"]');
  if (await page.locator('.confirm-title').count()) throw new Error('锁车不应弹确认');
  await waitState((app) => app.engine.vehicle.locked === true);
});

await step('首页空调：开 → 关', async () => {
  await click('.quick[data-command="climateOn"]');
  await waitState((app) => app.engine.vehicle.climate.on === true);
  await page.waitForTimeout(300);
  await click('.quick[data-command="climateOff"]');
  await waitState((app) => app.engine.vehicle.climate.on === false);
});

await step('首页寻车：闪灯鸣笛并自动复位', async () => {
  await click('.quick[data-command="findCar"]');
  await waitState((app) => app.engine.vehicle.lightOn && app.engine.vehicle.hornOn);
  await page.waitForTimeout(2900);
  await waitState((app) => !app.engine.vehicle.lightOn && !app.engine.vehicle.hornOn);
});

await step('首页充电：开始 → 进度推进 → 停止', async () => {
  await click('.charge-card [data-command="chargeStart"]');
  await waitState((app) => app.engine.vehicle.charge.status === 'charging');
  const soc0 = await state((app) => app.engine.vehicle.soc);
  await page.waitForTimeout(2600);
  const soc1 = await state((app) => app.engine.vehicle.soc);
  if (!(soc1 > soc0)) throw new Error(`充电未推进: ${soc0} -> ${soc1}`);
  await page.waitForTimeout(300);
  await click('.charge-card [data-command="chargeStop"]');
  await waitState((app) => app.engine.vehicle.charge.status === 'idle');
});

await step('控车页：温度 / 风量 / AUTO / 时长', async () => {
  await click('#tabbar [data-screen="control"]');
  await page.waitForSelector('.climate-card');
  await click('.climate-card .switch');
  await waitState((app) => app.engine.vehicle.climate.on === true);
  await page.waitForTimeout(250);
  await click('.temp-control [data-command="setTemp"][data-value="25"]');
  await waitState((app) => app.engine.vehicle.climate.targetTemp === 25);
  await page.waitForTimeout(250);
  await click('.fan-dot[data-value="5"]');
  await waitState((app) => app.engine.vehicle.climate.fan === 5 && app.engine.vehicle.climate.auto === false);
  await page.waitForTimeout(250);
  await click('.mode-chip');
  await waitState((app) => app.engine.vehicle.climate.auto === true);
  await page.waitForTimeout(250);
  await click('.climate-row .seg [data-command="setDuration"][data-value="10"]');
  await waitState((app) => app.engine.vehicle.climate.durationMin === 10);
  await page.waitForTimeout(250);
  await click('.climate-card .switch');
  await waitState((app) => app.engine.vehicle.climate.on === false);
});

await step('控车页：后备箱需确认，车窗可开关', async () => {
  await click('.mini-tile[data-command="trunkOpen"]');
  await page.waitForSelector('[data-action="confirm-ok"]');
  await click('[data-action="confirm-ok"]');
  await waitState((app) => app.engine.vehicle.trunkOpen === true);
  await page.waitForTimeout(300);
  await click('.mini-tile[data-command="trunkClose"]');
  await waitState((app) => app.engine.vehicle.trunkOpen === false);
  await page.waitForTimeout(300);
  await click('[data-command="windowOpen"]');
  await page.waitForSelector('[data-action="confirm-ok"]');
  await click('[data-action="confirm-ok"]');
  await waitState((app) => Object.values(app.engine.vehicle.windows).every(Boolean));
  await page.waitForTimeout(300);
  await click('[data-command="windowClose"]');
  await waitState((app) => Object.values(app.engine.vehicle.windows).every((x) => !x));
});

await step('爱车页：地图弹层、车身状态、胎压', async () => {
  await click('#tabbar [data-screen="car"]');
  await page.waitForSelector('.map-card');
  const text = await page.locator('#screen').innerText();
  for (const token of ['车辆位置', '车身状态', '胎压监测', '245', 'OBD 车辆诊断']) {
    if (!text.includes(token)) throw new Error('爱车页缺少 ' + token);
  }
  await click('.map-canvas');
  await page.waitForSelector('.sheet .map-large');
  await click('.sheet-close');
  await page.waitForSelector('.sheet', { state: 'detached' });
});

await step('OBD：模拟数据 → 读取 → 清除需确认', async () => {
  await click('.health-row[data-screen="obd"]');
  await page.waitForSelector('.obd-grid');
  const text = await page.locator('#screen').innerText();
  for (const token of ['模拟模式', '车速', '电机转速', '电池温度', 'P0AFA', '历史记录']) {
    if (!text.includes(token)) throw new Error('OBD 页缺少 ' + token);
  }
  if (await page.locator('#tabbar').isVisible()) throw new Error('OBD 子页不应显示底部导航');
  await click('button[data-command="readDtc"]');
  await waitState((app) => app.engine.isPending('readDtc') === false);
  await page.waitForTimeout(1200);
  await click('button[data-command="clearDtc"]');
  await page.waitForSelector('[data-action="confirm-ok"]');
  await click('[data-action="confirm-ok"]');
  await waitState((app) => app.engine.vehicle.dtc.length === 0);
  await page.waitForSelector('.empty-card');
  await click('.topbar [data-action="nav"]');
  await page.waitForSelector('.map-card');
});

await step('能耗页：周期切换、行程与充电记录弹层', async () => {
  await click('#tabbar [data-screen="home"]');
  await page.waitForSelector('.home-top');
  await click('.today-card');
  await page.waitForSelector('.energy-hero');
  if (!(await page.locator('#screen h1').textContent()).includes('能耗与行程')) throw new Error('能耗页标题不对');
  const text = await page.locator('#screen').innerText();
  for (const token of ['能量去向', '最近行程', '充电记录', '纯电出行']) {
    if (!text.includes(token)) throw new Error('能耗页缺少 ' + token);
  }
  for (const bad of ['燃油', '减碳', '省约']) {
    if (text.includes(bad)) throw new Error('能耗页不应出现: ' + bad);
  }
  await click('.segmented [data-period="month"]');
  await page.waitForFunction(() => document.querySelector('.energy-avg span')?.textContent === '14.2');
  await click('.list-row[data-modal="trip"]');
  await page.waitForSelector('.trip-hero');
  if (!(await page.locator('.sheet').innerText()).includes('本次用电')) throw new Error('行程弹层文案不对');
  await click('.sheet-close');
  await page.waitForSelector('.sheet', { state: 'detached' });
  await click('.list-row[data-modal="session"]');
  await page.waitForSelector('.session-hero');
  await click('.sheet-close');
  await page.waitForSelector('.sheet', { state: 'detached' });
  await click('.topbar [data-action="nav"]');
  await page.waitForSelector('.home-top');
});

await step('设置页：单台车辆、数据源弹层、空地址校验、安全开关', async () => {
  await click('#tabbar [data-screen="me"]');
  await page.waitForSelector('.vehicle-card');
  const text = await page.locator('#screen').innerText();
  for (const token of ['已绑定车辆', 'AION RT 2025', '数据源', '演示数据', '敏感操作二次确认']) {
    if (!text.includes(token)) throw new Error('设置页缺少 ' + token);
  }
  if (text.includes('已绑定车辆') && text.includes('多车')) throw new Error('不应出现多车');
  await click('[data-key="confirmSensitive"]');
  await waitState((app) => app.engine.settings.confirmSensitive === false);
  await page.waitForTimeout(250);
  await click('[data-modal="data-source"]');
  await page.waitForSelector('.source-options');
  await click('.source-option[data-source="live"]');
  await page.waitForSelector('[data-live-field="apiBase"]');
  await click('[data-action="source-connect"]');
  await page.waitForSelector('.form-error');
  if (!(await page.locator('.form-error').innerText()).includes('接口地址')) throw new Error('空地址校验文案不对');
  await click('.source-option[data-source="demo"]');
  await click('[data-action="source-apply-demo"]');
  await page.waitForSelector('.sheet', { state: 'detached' });
  await page.waitForTimeout(300);
});

await step('敏感确认关闭后，解锁不再弹确认', async () => {
  await click('#tabbar [data-screen="home"]');
  await page.waitForSelector('.home-top');
  await click('.quick[data-command="unlock"]');
  await waitState((app) => app.engine.vehicle.locked === false);
  await page.waitForTimeout(300);
  if (await page.locator('.confirm-title').count()) throw new Error('不应弹确认');
  await click('.quick[data-command="lock"]');
  await waitState((app) => app.engine.vehicle.locked === true);
  await page.waitForTimeout(300);
  // 恢复二次确认，再测重置
  await click('#tabbar [data-screen="me"]');
  await page.waitForSelector('.vehicle-card');
  await click('[data-key="confirmSensitive"]');
  await waitState((app) => app.engine.settings.confirmSensitive === true);
});

await step('重置演示数据：确认后恢复初始状态', async () => {
  await click('#tabbar [data-screen="me"]');
  await page.waitForSelector('.vehicle-card');
  await click('[data-action="reset-demo"]');
  await page.waitForSelector('[data-action="confirm-ok"]');
  await click('[data-action="confirm-ok"]');
  await waitState((app) => app.engine.vehicle.soc === 78 && app.engine.vehicle.locked === true && app.engine.vehicle.dtc.length === 1);
  await page.waitForTimeout(300);
  await click('#tabbar [data-screen="home"]');
  await page.waitForSelector('.home-top');
});

if (errors.length) {
  console.log('页面错误:', errors);
}
console.log(`\n${results.length - failed}/${results.length} 步通过，页面错误 ${errors.length} 个`);
fs.writeFileSync('docs/screenshots/smoke-report.json', JSON.stringify({ results, errors }, null, 2));
await browser.close();
process.exit(failed || errors.length ? 1 : 0);
