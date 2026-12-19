// 共享的小工具与派生状态。
export const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

export const pad2 = (n) => String(n).padStart(2, '0');

export function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 5) return '夜深了';
  if (h < 11) return '早上好';
  if (h < 13) return '中午好';
  if (h < 18) return '下午好';
  return '晚上好';
}

export function ago(ts, now = Date.now()) {
  if (!ts) return '刚刚';
  const diff = Math.max(0, now - Number(ts));
  const sec = Math.floor(diff / 1000);
  if (sec < 45) return '刚刚';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${Math.max(1, min)} 分钟前`;
  const hour = Math.floor(min / 60);
  if (hour < 24) return `${hour} 小时前`;
  const d = new Date(Number(ts));
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}

export function todayLabel(date = new Date()) {
  const names = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return `${date.getMonth() + 1}月${date.getDate()}日 ${names[date.getDay()]}`;
}

export function formatClock(ts) {
  const d = new Date(Number(ts));
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function formatDateTime(ts) {
  const d = new Date(Number(ts));
  return `${d.getMonth() + 1}月${d.getDate()}日 ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function formatDuration(minutes) {
  const m = Math.max(0, Math.round(Number(minutes) || 0));
  if (m < 60) return `${m} 分钟`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h} 小时 ${rest} 分` : `${h} 小时`;
}

export function maskVin(vin) {
  const s = String(vin || '');
  if (s.length <= 8) return s || '—';
  return `${s.slice(0, 12)}••${s.slice(-3)}`;
}

export function doorsClosed(v) {
  return !Object.values(v.doors || {}).some(Boolean);
}

export function windowsClosed(v) {
  return !Object.values(v.windows || {}).some(Boolean);
}

export function activeDtc(v) {
  return (v.dtc || []).filter((d) => d.status === 'active');
}

export function historyDtc(v) {
  return (v.dtc || []).filter((d) => d.status !== 'active');
}

export function tireState(v) {
  const tires = v.tires || [];
  const low = tires.filter((t) => t.pressure < 220);
  const high = tires.filter((t) => t.pressure > 290);
  if (low.length) return { ok: false, tone: 'warn', label: '胎压偏低', detail: `${low.length} 个轮胎低于 220 kPa` };
  if (high.length) return { ok: false, tone: 'warn', label: '胎压偏高', detail: `${high.length} 个轮胎高于 290 kPa` };
  return { ok: true, tone: 'ok', label: '正常', detail: '四轮胎压正常' };
}

export function chargeInfo(v) {
  const ch = v.charge;
  const charging = ch.status === 'charging';
  const complete = ch.status === 'complete';
  let statusText = '未连接充电枪';
  if (!ch.pluggedIn) statusText = '未连接充电枪';
  else if (charging) statusText = '充电中';
  else if (complete) statusText = '已充至上限';
  else statusText = '已插枪 · 待充电';
  return {
    charging,
    complete,
    plugged: Boolean(ch.pluggedIn),
    statusText,
    limit: Number(ch.limit) || 90,
    soc: Math.round(Number(v.soc) || 0),
    remain: charging ? Math.max(1, Math.ceil(Math.max(0, ch.limit - v.soc) * 3.5)) : 0,
  };
}

export function climateStatus(v) {
  const c = v.climate;
  if (!c.on) return '已关闭';
  const diff = c.targetTemp - c.cabinTemp;
  if (diff < -0.6) return '制冷中';
  if (diff > 0.6) return '制热中';
  return '恒温中';
}

export function relativeUpdated(ts) {
  const now = Date.now();
  const sec = Math.floor(Math.max(0, now - Number(ts || 0)) / 1000);
  if (sec < 30) return '刚刚更新';
  if (sec < 3600) return `${Math.floor(sec / 60)} 分钟前更新`;
  return `${formatClock(ts)} 更新`;
}
