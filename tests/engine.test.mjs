// 引擎与网关契约的单元测试（Node 内置 test runner）。
// 运行：node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createEngine, chargeRemainingMin, climateRemainingMin, SENSITIVE_COMMANDS } from '../web/js/engine.js';
import { createHttpBackend } from '../web/js/http.js';
import { createDemoVehicle, createInitialState, STORAGE_KEY } from '../web/js/data.js';

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
    _data: data,
  };
}

async function newEngine(opts = {}) {
  let now = 1_800_000_000_000;
  const storage = opts.storage || memoryStorage();
  const engine = createEngine({ storage, now: () => now });
  await engine.init();
  return {
    engine,
    storage,
    advance(ms) { now += ms; },
    setNow(v) { now = v; },
  };
}

test('初始演示数据只对应一台 AION RT，纯电口径', async () => {
  const { engine } = await newEngine();
  const v = engine.vehicle;
  assert.equal(v.model, 'AION RT 2025');
  assert.equal(v.trim, '650 激光雷达版');
  assert.equal(v.soc, 78);
  assert.equal(v.rangeKm, 507);
  assert.equal(v.charge.pluggedIn, true);
  assert.equal(v.charge.status, 'idle');
  assert.equal(v.locked, true);
  assert.equal(engine.state.trips.length, 7);
  assert.equal(engine.state.sessions.length, 3);
  assert.equal(v.notifications, undefined);
  assert.equal(v.charge.schedule, undefined);
  assert.equal('saved' in v.tripToday, false);
});

test('锁车 / 解锁 / 后备箱 / 车窗指令', async () => {
  const { engine } = await newEngine();
  let r = await engine.execute('unlock');
  assert.equal(r.ok, true);
  assert.equal(engine.vehicle.locked, false);
  r = await engine.execute('lock');
  assert.equal(engine.vehicle.locked, true);

  r = await engine.execute('trunkOpen');
  assert.equal(engine.vehicle.trunkOpen, true);
  r = await engine.execute('trunkClose');
  assert.equal(engine.vehicle.trunkOpen, false);

  r = await engine.execute('windowOpen');
  assert.equal(Object.values(engine.vehicle.windows).every(Boolean), true);
  r = await engine.execute('windowClose');
  assert.equal(Object.values(engine.vehicle.windows).every((x) => !x), true);
  assert.equal(engine.state.commandLog.length, 6 + 3);
  assert.ok(SENSITIVE_COMMANDS.has('unlock'));
  assert.ok(SENSITIVE_COMMANDS.has('windowOpen'));
});

test('空调：开启、调温、风量、自动、时长、关闭', async () => {
  const { engine, advance } = await newEngine();
  let r = await engine.execute('climateOn');
  assert.equal(r.ok, true);
  assert.equal(engine.vehicle.climate.on, true);
  assert.equal(engine.vehicle.climate.targetTemp, 24);
  assert.equal(climateRemainingMin(engine.vehicle, engine.now()), 30);

  r = await engine.execute('setTemp', { value: 26 });
  assert.equal(engine.vehicle.climate.targetTemp, 26);
  r = await engine.execute('setTemp', { value: 99 });
  assert.equal(engine.vehicle.climate.targetTemp, 32);
  r = await engine.execute('setTemp', { value: 2 });
  assert.equal(engine.vehicle.climate.targetTemp, 18);

  r = await engine.execute('setFan', { value: 5 });
  assert.equal(engine.vehicle.climate.fan, 5);
  assert.equal(engine.vehicle.climate.auto, false);
  r = await engine.execute('setAuto', { value: true });
  assert.equal(engine.vehicle.climate.auto, true);

  r = await engine.execute('setDuration', { value: 10 });
  assert.equal(engine.vehicle.climate.durationMin, 10);
  assert.equal(climateRemainingMin(engine.vehicle, engine.now()), 10);

  advance(10 * 60 * 1000 + 1000);
  const events = engine.tick();
  assert.ok(events.some((e) => e.type === 'climate-ended'));
  assert.equal(engine.vehicle.climate.on, false);

  r = await engine.execute('climateOn');
  assert.equal(engine.vehicle.climate.on, true);
  r = await engine.execute('climateOff');
  assert.equal(engine.vehicle.climate.on, false);
  assert.equal(engine.vehicle.climate.endsAt, null);
});

test('充电：开始、上限、自动完成、停止、重新开始', async () => {
  const { engine, advance } = await newEngine();
  assert.equal(chargeRemainingMin(engine.vehicle), 0);
  let r = await engine.execute('chargeStart');
  assert.equal(r.ok, true);
  assert.equal(engine.vehicle.charge.status, 'charging');
  assert.equal(engine.vehicle.charge.powerKw, 7);
  assert.equal(chargeRemainingMin(engine.vehicle), 42);

  let completed = false;
  for (let i = 0; i < 200; i += 1) {
    advance(2000);
    const events = engine.tick();
    if (events.some((e) => e.type === 'charge-complete')) completed = true;
    if (engine.vehicle.charge.status === 'complete') break;
  }
  assert.equal(completed, true);
  assert.equal(engine.vehicle.charge.status, 'complete');
  assert.equal(engine.vehicle.soc, 90);
  assert.equal(engine.vehicle.rangeKm, 585);
  assert.equal(engine.vehicle.charge.powerKw, 0);

  r = await engine.execute('chargeStart');
  assert.equal(r.ok, false);
  assert.match(r.message, /上限/);

  r = await engine.execute('setLimit', { value: 100 });
  assert.equal(r.ok, true);
  assert.equal(engine.vehicle.charge.limit, 100);
  assert.equal(engine.vehicle.charge.status, 'idle');

  r = await engine.execute('chargeStart');
  assert.equal(r.ok, true);
  assert.equal(engine.vehicle.charge.status, 'charging');

  r = await engine.execute('chargeStop');
  assert.equal(r.ok, true);
  assert.equal(engine.vehicle.charge.status, 'idle');
  assert.equal(engine.vehicle.charge.powerKw, 0);

  r = await engine.execute('chargeStart');
  assert.equal(r.ok, true);
  r = await engine.execute('setLimit', { value: 80 });
  assert.equal(engine.vehicle.charge.status, 'complete');
  assert.equal(engine.vehicle.charge.limit, 80);
});

test('闪灯 / 鸣笛 / 寻车 会短暂点亮并自动复位', async () => {
  const { engine } = await newEngine();
  let r = await engine.execute('findCar');
  assert.equal(r.ok, true);
  assert.equal(engine.vehicle.lightOn, true);
  assert.equal(engine.vehicle.hornOn, true);
  await new Promise((resolve) => setTimeout(resolve, 2750));
  assert.equal(engine.vehicle.lightOn, false);
  assert.equal(engine.vehicle.hornOn, false);
});

test('故障码读取与清除', async () => {
  const { engine } = await newEngine();
  assert.equal(engine.vehicle.dtc.length, 1);
  let r = await engine.execute('readDtc');
  assert.equal(r.ok, true);
  assert.match(r.message, /0 个当前故障/);
  r = await engine.execute('clearDtc');
  assert.equal(r.ok, true);
  assert.equal(engine.vehicle.dtc.length, 0);
  r = await engine.execute('clearDtc');
  assert.equal(r.ok, true);
  assert.match(r.message, /没有可清除/);
});

test('演示数据不变量：soc/limit/温度/风量 可恢复', async () => {
  const storage = memoryStorage();
  const { engine } = await newEngine({ storage });
  await engine.execute('climateOn');
  await engine.execute('setTemp', { value: 21 });
  await engine.execute('setFan', { value: 4 });
  await engine.execute('setLimit', { value: 80 });
  engine.persistNow();

  const engine2 = createEngine({ storage });
  await engine2.init();
  assert.equal(engine2.vehicle.climate.on, true);
  assert.equal(engine2.vehicle.climate.targetTemp, 21);
  assert.equal(engine2.vehicle.climate.fan, 4);
  assert.equal(engine2.vehicle.charge.limit, 80);
  assert.equal(engine2.vehicle.model, 'AION RT 2025');
});

test('损坏的本地存储会回退到演示数据', async () => {
  const storage = memoryStorage({ [STORAGE_KEY]: '{broken json' });
  const { engine } = await newEngine({ storage });
  assert.equal(engine.vehicle.model, 'AION RT 2025');
  assert.equal(engine.vehicle.soc, 78);
});

test('重置演示数据恢复初始状态并保留设置', async () => {
  const { engine } = await newEngine();
  await engine.execute('unlock');
  await engine.execute('climateOn');
  await engine.execute('setLimit', { value: 100 });
  engine.setSetting('confirmSensitive', false);
  engine.setSetting('apiBase', 'ignored');
  const r = engine.resetDemo();
  assert.equal(r.ok, true);
  assert.equal(engine.vehicle.locked, true);
  assert.equal(engine.vehicle.climate.on, false);
  assert.equal(engine.vehicle.charge.limit, 90);
  assert.equal(engine.settings.confirmSensitive, false);
  assert.equal(engine.source, 'demo');
});

test('HTTP 网关契约：状态与指令携带鉴权头，错误信息可读', async () => {
  const calls = [];
  const snapshot = { vehicle: { ...createDemoVehicle(), soc: 66, locked: false }, trips: [], sessions: [] };
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    if (init.headers.Authorization === 'Bearer bad') {
      return new Response(JSON.stringify({ error: 'token expired' }), { status: 401, headers: { 'Content-Type': 'application/json' } });
    }
    if (url.endsWith('/api/v1/vehicle/status')) {
      return new Response(JSON.stringify(snapshot), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    if (url.endsWith('/api/v1/command')) {
      return new Response(JSON.stringify({ ok: true, message: '已锁车', vehicle: { ...snapshot.vehicle, locked: true } }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    return new Response(JSON.stringify({ error: 'token expired' }), { status: 401, headers: { 'Content-Type': 'application/json' } });
  };
  const backend = createHttpBackend({ baseUrl: 'http://127.0.0.1:9999/', token: 'tok_123', vin: 'LGWEF6A55RH028520', fetchImpl });
  const snap = await backend.snapshot();
  assert.equal(snap.vehicle.soc, 66);
  assert.equal(calls[0].url, 'http://127.0.0.1:9999/api/v1/vehicle/status');
  assert.equal(calls[0].init.headers.Authorization, 'Bearer tok_123');
  assert.equal(calls[0].init.headers['X-Aion-Vin'], 'LGWEF6A55RH028520');

  const res = await backend.command('lock', {});
  assert.equal(res.ok, true);
  assert.equal(res.vehicle.locked, true);
  const sent = JSON.parse(calls[1].init.body);
  assert.equal(sent.command, 'lock');
  assert.equal(sent.vin, 'LGWEF6A55RH028520');

  const bad = createHttpBackend({ baseUrl: 'http://127.0.0.1:9999', token: 'bad', vin: 'x', fetchImpl });
  await assert.rejects(() => bad.snapshot(), /token expired|访问令牌无效/);
});

test('真实接口连接：成功后切换数据源，断开后切回演示数据', async () => {
  const { engine } = await newEngine();
  const snapshot = { vehicle: { ...createDemoVehicle(), soc: 55, rangeKm: 358, locked: false }, trips: [], sessions: [] };
  engine.fetchImpl = async (url, init) => {
    if (url.endsWith('/api/v1/vehicle/status')) {
      return new Response(JSON.stringify(snapshot), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    return new Response(JSON.stringify({ ok: true, message: 'ok', vehicle: { ...snapshot.vehicle, locked: true } }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  let r = await engine.connectLive({ apiBase: 'http://127.0.0.1:9999', apiToken: 'tok', vin: 'LGWEF6A55RH028520' });
  assert.equal(r.ok, true);
  assert.equal(engine.source, 'live');
  assert.equal(engine.vehicle.soc, 55);
  assert.equal(engine.settings.dataSource, 'live');
  assert.equal(engine.settings.apiToken, 'tok');

  r = await engine.execute('lock');
  assert.equal(r.ok, true);
  assert.equal(engine.vehicle.locked, true);

  await engine.switchToDemo();
  assert.equal(engine.source, 'demo');
  assert.equal(engine.vehicle.soc, 78);
  assert.equal(engine.vehicle.locked, true);
  assert.equal(engine.settings.dataSource, 'demo');
  assert.equal(engine.settings.apiBase, '');
});

test('连接失败不修改现有设置', async () => {
  const { engine } = await newEngine();
  engine.fetchImpl = async () => new Response(JSON.stringify({ error: 'bad gateway' }), { status: 502, headers: { 'Content-Type': 'application/json' } });
  const r = await engine.connectLive({ apiBase: 'http://127.0.0.1:9999', apiToken: 'tok', vin: 'x' });
  assert.equal(r.ok, false);
  assert.equal(engine.source, 'demo');
  assert.equal(engine.settings.dataSource, 'demo');
  assert.equal(engine.settings.apiToken, '');
});

test('本地初始状态与周期统计自洽', () => {
  const v = createDemoVehicle();
  assert.equal(v.rangeKm, Math.round((v.rangeCltc * v.soc) / 100));
  const s = createInitialState();
  assert.equal(s.trips.reduce((a, t) => a + t.km, 0).toFixed(1), '186.4');
  assert.equal(s.trips.every((t) => t.cost === +(t.kwh * 0.58).toFixed(1)), true);
});
