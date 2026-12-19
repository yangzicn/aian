// 演示数据与周期统计：只服务一台车（AION RT 2025），纯电口径。
// “今天/昨天”按当前日期动态生成，避免截图日期过期。

export const APP_VERSION = '1.0.0';
export const STORAGE_KEY = 'aion-control:v1';
export const DEMO_PLATE = '粤A·D8K520';
export const DEMO_VIN = 'LGWEF6A55RH028520';
export const DEMO_VIN_MASKED = 'LGWEF6A55RH0••520';
export const DEMO_ADDRESS = '广州市天河区珠江新城花城大道 88 号';
export const DEMO_COORDS = { lat: 23.1195, lng: 113.3245 };

const CHARGING_PRICE = 0.58; // 家充桩电价（元/kWh），仅用于演示估算

export function createDemoTrips() {
  const raw = [
    {
      id: 't1', daysAgo: 0, startH: 8, startM: 12, endH: 9, endM: 24,
      from: '珠江新城', to: '广州南站', km: 32.6, minutes: 72, avg: 13.8, kwh: 4.5,
      avgSpeed: 27, road: '花城大道 → 华南快速 → 汉溪大道', tag: '通勤',
    },
    {
      id: 't2', daysAgo: 1, startH: 18, startM: 35, endH: 19, endM: 8,
      from: '广州南站', to: '珠江新城', km: 21.3, minutes: 33, avg: 13.1, kwh: 2.8,
      avgSpeed: 39, road: '汉溪大道 → 华南快速 → 花城大道', tag: '返程',
    },
    {
      id: 't3', daysAgo: 2, startH: 9, startM: 5, endH: 10, endM: 2,
      from: '珠江新城', to: '白云山', km: 18.2, minutes: 57, avg: 14.2, kwh: 2.6,
      avgSpeed: 19, road: '广州大道 → 广园中路 → 麓湖路', tag: '周末',
    },
    {
      id: 't4', daysAgo: 3, startH: 14, startM: 20, endH: 15, endM: 18,
      from: '珠江新城', to: '南沙天后宫', km: 41.6, minutes: 58, avg: 13.6, kwh: 5.7,
      avgSpeed: 43, road: '南沙港快速 → 环市大道', tag: '出游',
    },
    {
      id: 't5', daysAgo: 4, startH: 19, startM: 10, endH: 19, endM: 44,
      from: '珠江新城', to: '琶洲', km: 12.8, minutes: 34, avg: 13.4, kwh: 1.7,
      avgSpeed: 23, road: '花城大道 → 猎德大道 → 阅江路', tag: '通勤',
    },
    {
      id: 't6', daysAgo: 5, startH: 10, startM: 0, endH: 11, endM: 12,
      from: '珠江新城', to: '长隆度假区', km: 33.5, minutes: 72, avg: 14.3, kwh: 4.8,
      avgSpeed: 28, road: '华南快速 → 汉溪大道 → 长隆', tag: '出游',
    },
    {
      id: 't7', daysAgo: 6, startH: 15, startM: 30, endH: 16, endM: 10,
      from: '珠江新城', to: '天河客运站', km: 26.4, minutes: 40, avg: 13.5, kwh: 3.6,
      avgSpeed: 40, road: '广州大道 → 燕岭路 → 长兴路', tag: '接送',
    },
  ];
  return raw.map((r) => ({
    ...r,
    startAt: at(r.daysAgo, r.startH, r.startM),
    endAt: at(r.daysAgo, r.endH, r.endM),
    cost: +(r.kwh * CHARGING_PRICE).toFixed(1),
    dateLabel: dateKey(r.daysAgo),
    timeLabel: `${String(r.startH).padStart(2, '0')}:${String(r.startM).padStart(2, '0')}`,
  }));
}

export function createDemoSessions() {
  return [
    {
      id: 'c1', daysAgo: 2, startH: 0, startM: 32, endH: 6, endM: 10,
      location: '家充桩', charger: '7 kW 交流慢充', kwh: 38.4, fromSoc: 32, toSoc: 90,
      cost: 22.3, minutes: 338, price: 0.58,
    },
    {
      id: 'c2', daysAgo: 9, startH: 0, startM: 30, endH: 5, endM: 20,
      location: '家充桩', charger: '7 kW 交流慢充', kwh: 40.1, fromSoc: 28, toSoc: 90,
      cost: 23.3, minutes: 290, price: 0.58,
    },
    {
      id: 'c3', daysAgo: 16, startH: 1, startM: 5, endH: 6, endM: 30,
      location: '家充桩', charger: '7 kW 交流慢充', kwh: 36.8, fromSoc: 35, toSoc: 88,
      cost: 21.3, minutes: 325, price: 0.58,
    },
  ].map((s) => ({
    ...s,
    startAt: at(s.daysAgo, s.startH, s.startM),
    endAt: at(s.daysAgo, s.endH, s.endM),
    dateLabel: dateKey(s.daysAgo),
    timeLabel: `${String(s.startH).padStart(2, '0')}:${String(s.startM).padStart(2, '0')}–${String(s.endH).padStart(2, '0')}:${String(s.endM).padStart(2, '0')}`,
  }));
}

function at(daysAgo, hour, minute) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.getTime();
}

function dateKey(daysAgo) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - daysAgo);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

const RAW_PERIODS = {
  week: {
    key: 'week',
    label: '近 7 天',
    shortLabel: '7 天',
    avg: 13.8,
    bars: [26.4, 33.5, 12.8, 41.6, 18.2, 21.3, 32.6],
  },
  month: {
    key: 'month',
    label: '近 30 天',
    shortLabel: '30 天',
    avg: 14.2,
    bars: [72, 84, 66, 91, 78, 69, 88, 74, 82, 78.6],
  },
  year: {
    key: 'year',
    label: '近 12 个月',
    shortLabel: '12 月',
    avg: 14.6,
    bars: [612, 548, 705, 688, 742, 710, 768, 801, 812, 785, 736, 735],
  },
};

function weekLabels() {
  const out = [];
  for (let i = 6; i >= 0; i -= 1) out.push(dateKey(i));
  return out;
}

function monthLabels() {
  const out = [];
  for (let i = 9; i >= 0; i -= 1) out.push(dateKey(i * 3 + 2));
  return out;
}

function yearLabels() {
  const now = new Date();
  const out = [];
  for (let i = 11; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push(`${d.getMonth() + 1}月`);
  }
  return out;
}

function buildPeriod(key, raw) {
  const totalKm = +raw.bars.reduce((a, b) => a + b, 0).toFixed(1);
  const kwh = +((totalKm * raw.avg) / 100).toFixed(1);
  const cost = +(kwh * CHARGING_PRICE).toFixed(1);
  const costPer100km = +(raw.avg * CHARGING_PRICE).toFixed(1);
  const costPerKm = +(costPer100km / 100).toFixed(2);
  const labels = key === 'week' ? weekLabels() : key === 'month' ? monthLabels() : yearLabels();
  return {
    ...raw,
    labels,
    totalKm,
    kwh,
    cost,
    costPer100km,
    costPerKm,
    breakdown: [
      { key: 'drive', label: '驱动', pct: 82, kwh: +((kwh * 0.82)).toFixed(1) },
      { key: 'climate', label: '空调', pct: 10, kwh: +((kwh * 0.1)).toFixed(1) },
      { key: 'other', label: '其他', pct: 8, kwh: +((kwh * 0.08)).toFixed(1) },
    ],
  };
}

export const PERIODS = Object.fromEntries(
  Object.entries(RAW_PERIODS).map(([k, v]) => [k, buildPeriod(k, v)]),
);

export function createDemoVehicle() {
  const now = Date.now();
  return {
    id: 'aion-rt-2025',
    brand: 'AION',
    model: 'AION RT 2025',
    trim: '650 激光雷达版',
    plate: DEMO_PLATE,
    vin: DEMO_VIN,
    color: '全息银',
    online: true,
    updatedAt: now,
    soc: 78,
    rangeKm: 507,
    rangeCltc: 650,
    odometerKm: 12846.3,
    locked: true,
    doors: { fl: false, fr: false, rl: false, rr: false },
    windows: { fl: false, fr: false, rl: false, rr: false },
    trunkOpen: false,
    hoodOpen: false,
    lightOn: false,
    hornOn: false,
    climate: {
      on: false,
      targetTemp: 24,
      fan: 3,
      auto: true,
      durationMin: 30,
      endsAt: null,
      cabinTemp: 28.5,
      outsideTemp: 31,
    },
    charge: {
      pluggedIn: true,
      status: 'idle', // idle | charging | complete
      powerKw: 0,
      limit: 90,
      voltageV: 0,
      currentA: 0,
      sessionKwh: 0,
      startedAt: null,
    },
    tires: [
      { key: 'fl', label: '左前', pressure: 245, temp: 34 },
      { key: 'fr', label: '右前', pressure: 243, temp: 35 },
      { key: 'rl', label: '左后', pressure: 248, temp: 33 },
      { key: 'rr', label: '右后', pressure: 247, temp: 33 },
    ],
    battery: { health: 96, twelveV: 12.6, temp: 31, packVoltage: 356.2 },
    position: {
      lat: DEMO_COORDS.lat,
      lng: DEMO_COORDS.lng,
      address: DEMO_ADDRESS,
      accuracy: 5,
      updatedAt: now,
    },
    dtc: [
      {
        code: 'P0AFA',
        title: '电池包电压过低',
        status: 'history',
        severity: 'low',
        system: 'BMS',
        detectedAt: '2026-11-02 18:42',
        description: '历史存储码，当前无活动故障。建议下次到店保养时检查 12V 蓄电池与 BMS 通讯。',
      },
    ],
    obd: {
      speed: 0,
      motorRpm: 0,
      batteryTemp: 30,
      packVoltage: 356.2,
      twelveV: 12.6,
      insulation: 28.6,
      pedal: 0,
      soc: 78,
      protocol: 'ISO 15765-4 CAN (11-bit, 500 kbps)',
      adapterConnected: false,
      adapterName: 'ELM327 BLE（未连接）',
      lastReadAt: now,
    },
    tripToday: { km: 32.6, kwh: 4.5, minutes: 72, cost: 2.6, avg: 13.8, startLabel: '08:12', route: '珠江新城 → 广州南站' },
  };
}

export function createInitialState() {
  return {
    vehicle: createDemoVehicle(),
    trips: createDemoTrips(),
    sessions: createDemoSessions(),
    commandLog: [
      { id: 'cl1', command: 'refresh', label: '同步车辆状态', at: Date.now() - 4 * 60000, status: 'ok', detail: '车辆在线，状态已同步' },
      { id: 'cl2', command: 'lock', label: '锁车', at: Date.now() - 26 * 60000, status: 'ok', detail: '全车车门已上锁' },
      { id: 'cl3', command: 'climateOff', label: '关闭空调', at: Date.now() - 33 * 60000, status: 'ok', detail: '空调已关闭' },
    ],
    settings: {
      confirmSensitive: true,
      haptics: true,
      autoRefresh: true,
      dataSource: 'demo',
      apiBase: '',
      apiToken: '',
      vin: DEMO_VIN,
    },
  };
}

export const CAPTURE_CHECKLIST = `【埃安车控 · 抓包清单】
目标：国内版「埃安」App，只抓本人账号、这台 AION RT 2025。
请按顺序操作，并保存每一步的 URL、Method、请求头、请求体、响应体：

1. 打开 App → 车辆页 → 下拉刷新车辆状态
2. 解锁 → 锁车
3. 开启空调 → 调温 → 切换风量 → 关闭空调
4. 开始充电 → 停止充电 → 修改充电上限
5. 闪灯 → 鸣笛
6. 查看车辆位置
7. 打开行程 / 能耗 / 充电记录
8. 打开车辆健康 / OBD（如有）

注意：
· Authorization、Cookie、token、手机号、VIN 可以脱敏；字段名和结构请保留。
· 如果 App 提示网络异常，说明存在证书校验，请先看 docs/api/capture-guide.md 的备选方案。
· 抓包文件只用于接入你自己的这台车，不会上传到任何第三方服务。`;

export const CAPTURE_STEPS_SHORT = [
  '安卓手机安装官方「埃安」App，登录并确认能正常远程控车。',
  '电脑安装 Reqable 或 mitmproxy；手机 Wi-Fi 代理指向电脑，并安装/信任抓包证书。',
  '按「抓包清单」依次操作 App，保存每条请求的 URL、请求头、请求体、响应体。',
  '把脱敏后的记录发给我；我据此接入真实云端接口并重新构建 IPA。',
];

export { CHARGING_PRICE };
