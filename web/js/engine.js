// 车辆状态引擎：演示数据、指令执行、持久化与真实接口切换。
// 纯逻辑模块，不依赖 DOM，可在 Node 中直接测试。
import {
  createInitialState,
  createDemoVehicle,
  createDemoTrips,
  createDemoSessions,
  STORAGE_KEY,
  DEMO_VIN,
} from './data.js';
import { createHttpBackend } from './http.js';

export const COMMAND_LABELS = {
  lock: '锁车',
  unlock: '解锁',
  trunkOpen: '打开后备箱',
  trunkClose: '关闭后备箱',
  windowOpen: '打开全部车窗',
  windowClose: '关闭全部车窗',
  climateOn: '开启空调',
  climateOff: '关闭空调',
  setTemp: '调节空调温度',
  setFan: '调节风量',
  setAuto: '切换空调模式',
  setDuration: '设置空调时长',
  chargeStart: '开始充电',
  chargeStop: '停止充电',
  setLimit: '设置充电上限',
  flash: '闪灯',
  horn: '鸣笛',
  findCar: '闪灯鸣笛寻车',
  clearDtc: '清除故障码',
  readDtc: '读取故障码',
  refresh: '同步车辆状态',
};

export const SENSITIVE_COMMANDS = new Set(['unlock', 'trunkOpen', 'windowOpen']);

const LATENCY = {
  lock: 760,
  unlock: 820,
  trunkOpen: 900,
  trunkClose: 820,
  windowOpen: 900,
  windowClose: 820,
  climateOn: 900,
  climateOff: 700,
  setTemp: 520,
  setFan: 480,
  setAuto: 450,
  setDuration: 450,
  chargeStart: 860,
  chargeStop: 760,
  setLimit: 520,
  flash: 540,
  horn: 540,
  findCar: 680,
  clearDtc: 900,
  readDtc: 1100,
  refresh: 620,
};

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const round1 = (n) => Math.round(n * 10) / 10;
const pad2 = (n) => String(n).padStart(2, '0');

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function chargeRemainingMin(vehicle) {
  const { soc, charge } = vehicle;
  if (charge.status !== 'charging') return 0;
  const delta = Math.max(0, charge.limit - soc);
  return Math.max(1, Math.ceil(delta * 3.5));
}

export function climateRemainingMin(vehicle, now = Date.now()) {
  const c = vehicle.climate;
  if (!c.on || !c.endsAt) return 0;
  return Math.max(0, Math.ceil((c.endsAt - now) / 60000));
}

export function formatClock(ts) {
  const d = new Date(ts);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export class AionEngine {
  constructor({ storage = null, now = () => Date.now() } = {}) {
    this.storage = storage;
    this.now = now;
    this.state = createInitialState();
    this.listeners = new Set();
    this.pending = new Set();
    this.timers = new Set();
    this.live = null;
    this.effectiveSource = 'demo';
    this.bootNotice = null;
    this.obdActive = false;
    this._persistTimer = null;
  }

  // ── 订阅 / 读取 ─────────────────────────────────────────────
  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    for (const fn of this.listeners) {
      try {
        fn(this.state);
      } catch (err) {
        console.error('[engine] listener error', err);
      }
    }
  }

  get vehicle() {
    return this.state.vehicle;
  }

  get settings() {
    return this.state.settings;
  }

  get source() {
    return this.effectiveSource;
  }

  isPending(command) {
    return this.pending.has(command);
  }

  // ── 初始化 / 持久化 ─────────────────────────────────────────
  async init() {
    this.load();
    const s = this.state.settings;
    if (s.dataSource === 'live' && s.apiBase) {
      try {
        const backend = createHttpBackend({ baseUrl: s.apiBase, token: s.apiToken, vin: s.vin || DEMO_VIN, fetchImpl: this.fetchImpl });
        const snapshot = await backend.snapshot();
        this.applySnapshot(snapshot);
        this.live = backend;
        this.effectiveSource = 'live';
      } catch (err) {
        this.live = null;
        this.effectiveSource = 'demo';
        this.state.settings.dataSource = 'demo';
        this.bootNotice = {
          tone: 'error',
          message: `真实接口连接失败，已回退演示数据：${err && err.message ? err.message : '网络错误'}`,
        };
        this.persist();
      }
    } else {
      this.effectiveSource = 'demo';
    }
    this.emit();
    return { source: this.effectiveSource, bootNotice: this.bootNotice };
  }

  load() {
    if (!this.storage) return;
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object' || !saved.vehicle) return;
      const base = createInitialState();
      const merged = {
        ...base,
        ...saved,
        vehicle: {
          ...base.vehicle,
          ...saved.vehicle,
          climate: { ...base.vehicle.climate, ...(saved.vehicle.climate || {}) },
          charge: {
            ...base.vehicle.charge,
            ...(saved.vehicle.charge || {}),
          },
          position: { ...base.vehicle.position, ...(saved.vehicle.position || {}) },
          battery: { ...base.vehicle.battery, ...(saved.vehicle.battery || {}) },
          obd: { ...base.vehicle.obd, ...(saved.vehicle.obd || {}) },
          tripToday: { ...base.vehicle.tripToday, ...(saved.vehicle.tripToday || {}) },
          dtc: Array.isArray(saved.vehicle.dtc) ? saved.vehicle.dtc : base.vehicle.dtc,
        },
        trips: Array.isArray(saved.trips) && saved.trips.length ? saved.trips : base.trips,
        sessions: Array.isArray(saved.sessions) && saved.sessions.length ? saved.sessions : base.sessions,
        commandLog: Array.isArray(saved.commandLog) ? saved.commandLog : base.commandLog,
        settings: { ...base.settings, ...(saved.settings || {}) },
      };
      // 关键字段合法性兜底
      merged.vehicle.soc = clamp(Number(merged.vehicle.soc) || 0, 0, 100);
      merged.vehicle.charge.limit = [80, 90, 100].includes(Number(merged.vehicle.charge.limit))
        ? Number(merged.vehicle.charge.limit)
        : 90;
      merged.vehicle.climate.targetTemp = clamp(Number(merged.vehicle.climate.targetTemp) || 24, 18, 32);
      merged.vehicle.climate.fan = clamp(Number(merged.vehicle.climate.fan) || 3, 1, 5);
      merged.vehicle.climate.durationMin = [10, 20, 30].includes(Number(merged.vehicle.climate.durationMin))
        ? Number(merged.vehicle.climate.durationMin)
        : 30;
      merged.vehicle.climate.endsAt = merged.vehicle.climate.on ? Number(merged.vehicle.climate.endsAt) || null : null;
      merged.vehicle.charge.status = ['idle', 'charging', 'complete'].includes(merged.vehicle.charge.status)
        ? merged.vehicle.charge.status
        : 'idle';
      this.state = merged;
    } catch (err) {
      console.warn('[engine] 恢复本地数据失败，使用演示数据', err);
    }
  }

  persistNow() {
    if (!this.storage) return;
    try {
      const { vehicle, trips, sessions, commandLog, settings } = this.state;
      this.storage.setItem(
        STORAGE_KEY,
        JSON.stringify({ vehicle, trips, sessions, commandLog: commandLog.slice(0, 30), settings }),
      );
    } catch (err) {
      console.warn('[engine] 保存本地数据失败', err);
    }
  }

  persist() {
    if (!this.storage) return;
    if (this._persistTimer) return;
    this._persistTimer = setTimeout(() => {
      this._persistTimer = null;
      this.persistNow();
    }, 160);
  }

  // ── 指令执行 ───────────────────────────────────────────────
  async execute(command, payload = {}) {
    if (this.isPending(command)) {
      return { ok: false, message: '操作进行中，请稍候', busy: true };
    }
    const label = COMMAND_LABELS[command] || command;
    this.pending.add(command);
    this.emit();
    let result;
    try {
      await sleep(LATENCY[command] ?? 700);
      if (this.effectiveSource === 'live' && this.live) {
        result = await this.executeLive(command, payload);
      } else {
        result = this.executeDemo(command, payload);
      }
    } catch (err) {
      result = { ok: false, message: err && err.message ? err.message : '指令发送失败，请稍后重试' };
    }
    this.pending.delete(command);
    const ok = Boolean(result && result.ok);
    const entry = {
      id: `cl_${this.now()}_${Math.random().toString(36).slice(2, 6)}`,
      command,
      label,
      at: this.now(),
      status: ok ? 'ok' : 'failed',
      detail: (result && result.message) || (ok ? '指令已执行' : '指令执行失败'),
    };
    this.state.commandLog = [entry, ...this.state.commandLog].slice(0, 30);
    this.persist();
    this.emit();
    return result || { ok: false, message: '指令执行失败' };
  }

  executeDemo(command, payload = {}) {
    const v = this.state.vehicle;
    const now = this.now();
    const c = v.climate;
    const ch = v.charge;

    switch (command) {
      case 'lock': {
        if (v.locked) return { ok: true, message: '车辆已处于锁车状态' };
        v.locked = true;
        return { ok: true, message: '全车车门已上锁' };
      }
      case 'unlock': {
        if (!v.locked) return { ok: true, message: '车辆已处于解锁状态' };
        v.locked = false;
        return { ok: true, message: '全车车门已解锁' };
      }
      case 'trunkOpen': {
        if (v.trunkOpen) return { ok: true, message: '后备箱已处于打开状态' };
        v.trunkOpen = true;
        return { ok: true, message: '后备箱已打开' };
      }
      case 'trunkClose': {
        if (!v.trunkOpen) return { ok: true, message: '后备箱已处于关闭状态' };
        v.trunkOpen = false;
        return { ok: true, message: '后备箱已关闭' };
      }
      case 'windowOpen': {
        if (Object.values(v.windows).every(Boolean)) return { ok: true, message: '全部车窗已处于打开状态' };
        v.windows = { fl: true, fr: true, rl: true, rr: true };
        return { ok: true, message: '全部车窗已打开' };
      }
      case 'windowClose': {
        if (Object.values(v.windows).every((x) => !x)) return { ok: true, message: '全部车窗已处于关闭状态' };
        v.windows = { fl: false, fr: false, rl: false, rr: false };
        return { ok: true, message: '全部车窗已关闭' };
      }
      case 'climateOn': {
        const temp = clamp(Number(payload.temp ?? c.targetTemp) || 24, 18, 32);
        c.targetTemp = temp;
        if (c.on && c.endsAt) {
          c.endsAt = now + c.durationMin * 60000;
          return { ok: true, message: `空调已开启 · ${temp}°C` };
        }
        c.on = true;
        c.endsAt = now + c.durationMin * 60000;
        return { ok: true, message: `空调已开启 · ${temp}°C · ${c.durationMin} 分钟` };
      }
      case 'climateOff': {
        if (!c.on) return { ok: true, message: '空调已处于关闭状态' };
        c.on = false;
        c.endsAt = null;
        return { ok: true, message: '空调已关闭' };
      }
      case 'setTemp': {
        const temp = clamp(Math.round(Number(payload.value) || 24), 18, 32);
        c.targetTemp = temp;
        if (!c.on) {
          c.on = true;
          c.endsAt = now + c.durationMin * 60000;
          return { ok: true, message: `空调已开启 · ${temp}°C` };
        }
        return { ok: true, message: `目标温度已调至 ${temp}°C` };
      }
      case 'setFan': {
        const fan = clamp(Math.round(Number(payload.value) || 3), 1, 5);
        c.fan = fan;
        c.auto = false;
        return { ok: true, message: `风量已调至 ${fan} 档` };
      }
      case 'setAuto': {
        c.auto = Boolean(payload.value);
        return { ok: true, message: c.auto ? '已切换为自动风量' : '已切换为手动风量' };
      }
      case 'setDuration': {
        const d = [10, 20, 30].includes(Number(payload.value)) ? Number(payload.value) : 30;
        c.durationMin = d;
        if (c.on) c.endsAt = now + d * 60000;
        return { ok: true, message: c.on ? `空调运行时长已设为 ${d} 分钟` : `默认运行时长已设为 ${d} 分钟` };
      }
      case 'chargeStart': {
        if (!ch.pluggedIn) return { ok: false, message: '未检测到充电枪，请先连接充电枪' };
        if (ch.status === 'charging') return { ok: true, message: '车辆正在充电中' };
        if (v.soc >= ch.limit - 0.05) {
          return { ok: false, message: `当前电量已达到充电上限 ${ch.limit}%，请先调高上限` };
        }
        ch.status = 'charging';
        ch.powerKw = 7.0;
        ch.voltageV = 220;
        ch.currentA = 32;
        ch.startedAt = now;
        ch.sessionKwh = 0;
        if (v.soc > 100) v.soc = 100;
        const mins = Math.max(1, Math.ceil((ch.limit - v.soc) * 3.5));
        return { ok: true, message: `已开始充电，预计约 ${mins} 分钟充至 ${ch.limit}%` };
      }
      case 'chargeStop': {
        if (ch.status === 'charging') {
          ch.status = 'idle';
          ch.powerKw = 0;
          ch.voltageV = 0;
          ch.currentA = 0;
          ch.startedAt = null;
          return { ok: true, message: `已停止充电，当前电量 ${Math.round(v.soc)}%` };
        }
        if (ch.status === 'complete') return { ok: true, message: '充电已结束，车辆已充至上限' };
        return { ok: true, message: '当前未在充电' };
      }
      case 'setLimit': {
        const limit = [80, 90, 100].includes(Number(payload.value)) ? Number(payload.value) : 90;
        ch.limit = limit;
        if (ch.status === 'charging' && v.soc >= limit - 0.05) {
          ch.status = 'complete';
          ch.powerKw = 0;
          ch.voltageV = 0;
          ch.currentA = 0;
          return { ok: true, message: `充电上限已设为 ${limit}%，车辆已停止充电` };
        }
        if (ch.status === 'complete' && v.soc < limit - 0.05) {
          ch.status = 'idle';
        }
        return { ok: true, message: `充电上限已设为 ${limit}%` };
      }
      case 'flash': {
        v.lightOn = true;
        this.setTimer(() => {
          v.lightOn = false;
          this.persist();
          this.emit();
        }, 2600);
        return { ok: true, message: '车辆已闪灯' };
      }
      case 'horn': {
        v.hornOn = true;
        this.setTimer(() => {
          v.hornOn = false;
          this.persist();
          this.emit();
        }, 2200);
        return { ok: true, message: '车辆已鸣笛' };
      }
      case 'findCar': {
        v.lightOn = true;
        v.hornOn = true;
        this.setTimer(() => {
          v.lightOn = false;
          v.hornOn = false;
          this.persist();
          this.emit();
        }, 2600);
        return { ok: true, message: '正在闪灯鸣笛寻车，请留意车辆方向' };
      }
      case 'clearDtc': {
        const count = v.dtc.length;
        if (!count) return { ok: true, message: '当前没有可清除的故障码' };
        v.dtc = [];
        v.obd.lastReadAt = now;
        return { ok: true, message: `已清除 ${count} 条历史故障码` };
      }
      case 'readDtc': {
        v.obd.lastReadAt = now;
        const active = v.dtc.filter((d) => d.status === 'active').length;
        const history = v.dtc.filter((d) => d.status !== 'active').length;
        return { ok: true, message: `读取完成：${active} 个当前故障，${history} 条历史记录` };
      }
      case 'refresh': {
        v.updatedAt = now;
        v.position.updatedAt = now;
        v.obd.lastReadAt = now;
        v.online = true;
        return { ok: true, message: '车辆状态已同步' };
      }
      default:
        return { ok: false, message: `暂不支持该指令：${command}` };
    }
  }

  async executeLive(command, payload) {
    const result = await this.live.command(command, payload);
    if (result && result.vehicle) {
      this.state.vehicle = { ...this.state.vehicle, ...result.vehicle };
    } else if (result && result.ok) {
      try {
        const snap = await this.live.snapshot();
        this.applySnapshot(snap);
      } catch (err) {
        // 指令已被接受，但状态刷新失败：不覆盖结果，交给下一轮轮询。
      }
    }
    return result;
  }

  applySnapshot(snapshot) {
    if (!snapshot || !snapshot.vehicle) return;
    const base = this.state.vehicle;
    this.state.vehicle = {
      ...base,
      ...snapshot.vehicle,
      climate: { ...base.climate, ...(snapshot.vehicle.climate || {}) },
      charge: {
        ...base.charge,
        ...(snapshot.vehicle.charge || {}),
      },
      position: { ...base.position, ...(snapshot.vehicle.position || {}) },
      battery: { ...base.battery, ...(snapshot.vehicle.battery || {}) },
      obd: { ...base.obd, ...(snapshot.vehicle.obd || {}) },
      tripToday: { ...base.tripToday, ...(snapshot.vehicle.tripToday || {}) },
      dtc: Array.isArray(snapshot.vehicle.dtc) ? snapshot.vehicle.dtc : base.dtc,
    };
    if (Array.isArray(snapshot.trips) && snapshot.trips.length) this.state.trips = snapshot.trips;
    if (Array.isArray(snapshot.sessions) && snapshot.sessions.length) this.state.sessions = snapshot.sessions;
    if (Array.isArray(snapshot.commandLog)) this.state.commandLog = snapshot.commandLog;
  }

  setTimer(fn, ms) {
    const id = setTimeout(() => {
      this.timers.delete(id);
      try {
        fn();
      } catch (err) {
        console.error('[engine] timer error', err);
      }
    }, ms);
    this.timers.add(id);
    return id;
  }

  // ── 周期刷新（2s 一次；充电/空调/演示时钟） ─────────────────
  tick() {
    const now = this.now();
    const events = [];
    if (this.effectiveSource !== 'demo') return events;
    const v = this.state.vehicle;
    let dirty = false;

    // 充电演示：加速推进（约 0.18%/2s），到上限自动完成
    if (v.charge.status === 'charging') {
      const limit = v.charge.limit;
      if (v.soc < limit - 0.001) {
        v.soc = Math.min(limit, round1(v.soc + 0.18));
        v.rangeKm = Math.round((v.rangeCltc * v.soc) / 100);
        v.charge.sessionKwh = round1(v.charge.sessionKwh + 0.07);
        v.updatedAt = now;
        dirty = true;
        if (v.soc >= limit - 0.001) {
          v.soc = limit;
          v.rangeKm = Math.round((v.rangeCltc * v.soc) / 100);
          v.charge.status = 'complete';
          v.charge.powerKw = 0;
          v.charge.voltageV = 0;
          v.charge.currentA = 0;
          v.updatedAt = now;
          events.push({ type: 'charge-complete', tone: 'success', message: `充电已完成，当前电量 ${Math.round(v.soc)}%` });
        }
      }
    }

    // 空调：座舱温度向目标靠近；到点自动关闭
    const c = v.climate;
    if (c.on) {
      const diff = c.targetTemp - c.cabinTemp;
      if (Math.abs(diff) > 0.12) {
        c.cabinTemp = round1(c.cabinTemp + diff * 0.09);
        dirty = true;
      }
      if (c.endsAt && now >= c.endsAt) {
        c.on = false;
        c.endsAt = null;
        c.cabinTemp = round1(c.cabinTemp + Math.max(0, (c.outsideTemp - c.cabinTemp) * 0.04));
        dirty = true;
        events.push({ type: 'climate-ended', tone: 'info', message: '空调运行时间已到，已自动关闭' });
      }
    } else if (Math.abs(c.cabinTemp - c.outsideTemp) > 0.3) {
      c.cabinTemp = round1(c.cabinTemp + (c.outsideTemp - c.cabinTemp) * 0.02);
      dirty = true;
    }

    // OBD 模拟读数轻微波动（仅演示）
    if (this.obdActive) {
      const o = v.obd;
      const jitter = (base, amp) => round1(base + (Math.random() - 0.5) * amp);
      o.twelveV = clamp(jitter(12.62, 0.14), 12.3, 12.9);
      o.packVoltage = clamp(jitter(356.2, 0.9), 350, 360);
      o.batteryTemp = clamp(jitter(30.5, 0.8), 26, 36);
      o.insulation = clamp(jitter(28.6, 0.4), 26, 32);
      dirty = true;
    }

    if (dirty) {
      this.persist();
      this.emit();
    }
    return events;
  }

  setObdActive(active) {
    this.obdActive = Boolean(active);
  }

  // ── 设置 / 重置 ─────────────────────────────────────────────
  setSetting(key, value) {
    const allowed = ['confirmSensitive', 'haptics', 'autoRefresh'];
    if (!allowed.includes(key)) return;
    this.state.settings[key] = Boolean(value);
    this.persist();
    this.emit();
  }

  resetDemo() {
    const settings = { ...this.state.settings, dataSource: 'demo', apiBase: '', apiToken: '' };
    const fresh = createInitialState();
    fresh.settings = { ...fresh.settings, ...settings, dataSource: 'demo', apiBase: '', apiToken: '' };
    fresh.vehicle = createDemoVehicle();
    fresh.trips = createDemoTrips();
    fresh.sessions = createDemoSessions();
    this.state = fresh;
    this.effectiveSource = 'demo';
    this.live = null;
    this.pending.clear();
    this.bootNotice = null;
    this.persistNow();
    this.emit();
    return { ok: true, message: '演示数据已重置' };
  }

  async switchToDemo() {
    // 切回演示数据时恢复初始演示状态，避免把真实车辆数据当成演示数据继续展示。
    const { settings } = this.state;
    const fresh = createInitialState();
    fresh.settings = { ...fresh.settings, ...settings, dataSource: 'demo', apiBase: '', apiToken: '' };
    this.state = fresh;
    this.effectiveSource = 'demo';
    this.live = null;
    this.pending.clear();
    this.bootNotice = null;
    this.persistNow();
    this.emit();
    return { ok: true };
  }

  // ── 真实接口（本地网关） ─────────────────────────────────────
  async connectLive({ apiBase, apiToken, vin }) {
    const base = String(apiBase || '').trim().replace(/\/+$/, '');
    const token = String(apiToken || '').trim();
    const v = String(vin || DEMO_VIN).trim();
    if (!base) return { ok: false, error: '请填写接口地址，例如 http://192.168.1.10:8788' };
    if (!/^https?:\/\//i.test(base)) return { ok: false, error: '接口地址需以 http:// 或 https:// 开头' };
    if (!token) return { ok: false, error: '请填写访问令牌' };
    const backend = createHttpBackend({ baseUrl: base, token, vin: v, fetchImpl: this.fetchImpl });
    try {
      const snapshot = await backend.snapshot();
      if (!snapshot || !snapshot.vehicle) throw new Error('接口返回格式不正确');
      const settings = this.state.settings;
      settings.apiBase = base;
      settings.apiToken = token;
      settings.vin = v;
      settings.dataSource = 'live';
      this.live = backend;
      this.effectiveSource = 'live';
      this.applySnapshot(snapshot);
      this.persist();
      this.emit();
      return { ok: true, message: '真实接口已连接' };
    } catch (err) {
      return { ok: false, error: err && err.message ? err.message : '连接失败', status: err && err.status };
    }
  }

  async refreshLive() {
    if (this.effectiveSource !== 'live' || !this.live) return { ok: false, message: '当前为演示数据' };
    try {
      const snapshot = await this.live.snapshot();
      this.applySnapshot(snapshot);
      this.state.vehicle.updatedAt = this.now();
      this.persist();
      this.emit();
      return { ok: true, message: '车辆状态已同步' };
    } catch (err) {
      return { ok: false, message: err && err.message ? err.message : '同步失败' };
    }
  }
}

export function createEngine(options = {}) {
  return new AionEngine(options);
}
