// 应用入口：状态、路由、指令、弹层、Toast 与原生桥接。
// 只服务一台已绑定车辆（AION RT 2025）：4 个主 Tab + 能耗/OBD 两个子页。
import { icon } from './icons.js';
import { createEngine, SENSITIVE_COMMANDS } from './engine.js';
import { SCREENS } from './screens.js';
import { renderModal as renderModalContent } from './modals.js';
import { CAPTURE_CHECKLIST } from './data.js';
import { esc } from './utils.js';

const SCREEN_IDS = ['home', 'control', 'car', 'me', 'obd', 'energy'];
const SUBPAGES = new Set(['obd', 'energy']);

function safeStorage() {
  try {
    const probe = '__aion_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch (err) {
    return null;
  }
}

const engine = createEngine({ storage: safeStorage() });

const ui = {
  screen: 'home',
  modal: null,
  toast: null,
  period: 'week',
  liveDraft: null,
  liveBusy: false,
  liveError: '',
  booted: false,
};

let toastTimer = null;
let toastSeq = 0;

const CONFIRM_COPY = {
  unlock: {
    title: '解锁车辆？',
    body: '车辆将解除门锁。请确认车辆周围环境安全，并随身携带车钥匙。',
    confirmLabel: '解锁车辆',
    tone: 'aqua',
  },
  trunkOpen: {
    title: '打开后备箱？',
    body: '后备箱将弹起，请确认车辆后方无人、无障碍物。',
    confirmLabel: '打开后备箱',
    tone: 'aqua',
  },
  windowOpen: {
    title: '打开全部车窗？',
    body: '四个车窗将全部降下，请确认车内物品安全及天气情况。',
    confirmLabel: '打开车窗',
    tone: 'aqua',
  },
  clearDtc: {
    title: '清除故障码？',
    body: '将清除车机中存储的历史故障码记录；如果故障仍然存在，故障码可能再次出现。建议先记录故障信息。',
    confirmLabel: '清除记录',
    tone: 'danger',
  },
};

// ── 原生桥接 ─────────────────────────────────────────────────
function nativePost(payload) {
  try {
    const handler = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.aionNative;
    if (handler && typeof handler.postMessage === 'function') {
      handler.postMessage(payload);
      return true;
    }
  } catch (err) {
    // 浏览器环境忽略
  }
  return false;
}

function haptic(type = 'light') {
  if (!engine.settings.haptics) return;
  if (nativePost({ action: 'haptic', type })) return;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(type === 'error' ? 24 : type === 'success' ? 12 : 8);
    } catch (err) {
      // ignore
    }
  }
}

function openURL(url) {
  if (!url) return;
  if (nativePost({ action: 'openURL', url })) return;
  try {
    window.open(url, '_blank', 'noopener');
  } catch (err) {
    // ignore
  }
}

function mapsUrl() {
  const p = engine.vehicle.position;
  return `https://maps.apple.com/?daddr=${encodeURIComponent(`${p.lat},${p.lng}`)}&q=${encodeURIComponent(p.address || '车辆位置')}`;
}

// ── Toast ────────────────────────────────────────────────────
function renderToast() {
  const root = document.getElementById('toast-root');
  if (!root) return;
  if (!ui.toast) {
    root.innerHTML = '';
    return;
  }
  const t = ui.toast;
  const iconName = t.tone === 'success' ? 'check' : t.tone === 'error' ? 'alert' : t.tone === 'warn' ? 'alert' : 'info';
  root.innerHTML = `<div class="toast toast--${esc(t.tone)}" role="status" aria-live="polite">
    <span class="toast-icon">${icon(iconName, 16)}</span>
    <span class="toast-text">${esc(t.message)}</span>
  </div>`;
}

function showToast(message, tone = 'info', duration = 2700) {
  if (!message) return;
  ui.toast = { id: ++toastSeq, message, tone };
  renderToast();
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    ui.toast = null;
    renderToast();
  }, duration);
}

// ── 弹层 ─────────────────────────────────────────────────────
function paintModal() {
  const root = document.getElementById('modal-root');
  if (!root) return;
  root.innerHTML = ui.modal ? renderModalContent({ engine, ui }) : '';
  document.body.classList.toggle('modal-open', Boolean(ui.modal));
}

function openModal(type, extra = {}) {
  if (type === 'data-source') {
    const s = engine.settings;
    ui.liveDraft = {
      mode: s.dataSource === 'live' ? 'live' : 'demo',
      apiBase: s.apiBase || '',
      apiToken: s.apiToken || '',
      vin: s.vin || engine.vehicle.vin || '',
    };
    ui.liveBusy = false;
    ui.liveError = '';
  }
  ui.modal = { type, ...extra };
  paintModal();
}

function closeModal() {
  if (!ui.modal) return;
  ui.modal = null;
  ui.liveBusy = false;
  paintModal();
}

function openConfirm(command, payload = {}) {
  if (command === 'reset') {
    ui.modal = {
      type: 'confirm',
      action: 'reset',
      title: '重置演示数据？',
      body: '将恢复这台 AION RT 的初始模拟状态与指令记录；接口地址与令牌配置会保留。',
      confirmLabel: '重置数据',
      tone: 'danger',
    };
  } else {
    const copy = CONFIRM_COPY[command];
    if (!copy) {
      runCommand(command, payload);
      return;
    }
    ui.modal = { type: 'confirm', command, payload, ...copy };
  }
  paintModal();
  haptic('warning');
}

function needsConfirm(command) {
  if (command === 'clearDtc') return true;
  return SENSITIVE_COMMANDS.has(command) && engine.settings.confirmSensitive;
}

// ── 指令 ─────────────────────────────────────────────────────
function readValue(el) {
  const raw = el.dataset.value;
  if (raw === undefined) return undefined;
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  const n = Number(raw);
  return Number.isNaN(n) ? raw : n;
}

async function runCommand(command, payload = {}) {
  if (engine.isPending(command)) return;
  haptic('light');
  const result = await engine.execute(command, payload);
  if (!result || result.busy) return;
  if (result.ok) {
    haptic(result.tone === 'warning' ? 'warning' : 'success');
    showToast(result.message || '指令已发送', result.tone === 'warning' ? 'warn' : 'success');
  } else {
    haptic('error');
    showToast(result.message || '指令执行失败', 'error');
  }
}

// ── 路由 / 渲染 ──────────────────────────────────────────────
function renderTabbar(active) {
  const tabs = [
    { id: 'home', label: '首页', iconName: 'home' },
    { id: 'control', label: '控车', iconName: 'steer' },
    { id: 'car', label: '爱车', iconName: 'car' },
    { id: 'me', label: '设置', iconName: 'settings' },
  ];
  return tabs
    .map(
      (t) => `<button class="tab${active === t.id ? ' is-active' : ''}" data-action="nav" data-screen="${t.id}" aria-label="${t.label}">
        <span class="tab-icon">${icon(t.iconName, 22)}</span>
        <span class="tab-label">${t.label}</span>
      </button>`,
    )
    .join('');
}

function render() {
  if (!ui.booted) return;
  const screenEl = document.getElementById('screen');
  if (!screenEl) return;
  const screen = SCREENS[ui.screen] ? ui.screen : 'home';
  const isSub = SUBPAGES.has(screen);
  screenEl.className = `screen${isSub ? ' screen--sub' : ''}`;
  try {
    screenEl.innerHTML = SCREENS[screen]({ engine, ui });
  } catch (err) {
    console.error('[app] render error', err);
    screenEl.innerHTML = `<div class="fatal-card"><strong>页面渲染出错</strong><p>${esc(err && err.message ? err.message : '未知错误')}</p><button class="btn btn--aqua" data-action="nav" data-screen="home">回到首页</button></div>`;
  }
  const tabbar = document.getElementById('tabbar');
  if (tabbar) {
    tabbar.hidden = isSub;
    tabbar.innerHTML = isSub ? '' : renderTabbar(screen);
  }
  engine.setObdActive(screen === 'obd');
}

function animateScreen() {
  const el = document.getElementById('screen');
  if (!el) return;
  el.classList.remove('screen--enter');
  void el.offsetWidth;
  el.classList.add('screen--enter');
}

function updateUrl(screen) {
  try {
    if (location.protocol === 'http:' || location.protocol === 'https:') {
      const url = new URL(location.href);
      url.searchParams.set('screen', screen);
      history.replaceState(null, '', url.toString());
    }
  } catch (err) {
    // file:// 或受限环境忽略
  }
}

function navigate(screen) {
  const target = SCREENS[screen] ? screen : 'home';
  if (ui.screen === target && !ui.modal) {
    window.scrollTo(0, 0);
    return;
  }
  closeModal();
  ui.screen = target;
  updateUrl(target);
  window.scrollTo(0, 0);
  render();
  animateScreen();
  haptic('light');
}

function initialScreen() {
  const native = typeof window.__AION_INITIAL_SCREEN__ === 'string' ? window.__AION_INITIAL_SCREEN__ : '';
  const query = new URLSearchParams(location.search).get('screen') || '';
  const raw = native || query || 'home';
  return SCREEN_IDS.includes(raw) ? raw : 'home';
}

function applyPreviewInsets() {
  try {
    const q = new URLSearchParams(location.search);
    if (q.get('safe') === '1') {
      document.documentElement.style.setProperty('--safe-top', '54px');
      document.documentElement.style.setProperty('--safe-bottom', '34px');
    }
  } catch (err) {
    // ignore
  }
}

// ── 复制与事件 ───────────────────────────────────────────────
async function copyText(text) {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (err) {
    // 降级
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch (err) {
    return false;
  }
}

async function handleAction(el) {
  if (!el || el.disabled) return;
  const action = el.dataset.action;
  switch (action) {
    case 'nav': {
      const screen = el.dataset.screen || el.dataset.tab || 'home';
      if (ui.modal) closeModal();
      navigate(screen);
      break;
    }
    case 'command': {
      const command = el.dataset.command;
      if (!command) break;
      const payload = {};
      if (el.dataset.value !== undefined) payload.value = readValue(el);
      if (needsConfirm(command)) openConfirm(command, payload);
      else runCommand(command, payload);
      break;
    }
    case 'confirm-ok': {
      const m = ui.modal;
      if (!m || m.type !== 'confirm') break;
      closeModal();
      if (m.action === 'reset') {
        const r = engine.resetDemo();
        haptic('success');
        showToast(r.message, 'success');
        navigate('home');
      } else if (m.command) {
        runCommand(m.command, m.payload || {});
      }
      break;
    }
    case 'open-modal': {
      const type = el.dataset.modal;
      if (!type) break;
      const extra = {};
      if (el.dataset.id) extra.id = el.dataset.id;
      haptic('light');
      openModal(type, extra);
      break;
    }
    case 'close-modal':
      closeModal();
      break;
    case 'open-maps':
      haptic('light');
      openURL(mapsUrl());
      break;
    case 'period': {
      const p = el.dataset.period;
      if (p && ['week', 'month', 'year'].includes(p)) {
        ui.period = p;
        haptic('light');
        render();
      }
      break;
    }
    case 'source-pick': {
      if (ui.liveBusy) break;
      const source = el.dataset.source === 'live' ? 'live' : 'demo';
      ui.liveDraft = { ...(ui.liveDraft || {}), mode: source };
      ui.liveError = '';
      haptic('light');
      paintModal();
      break;
    }
    case 'source-connect': {
      if (ui.liveBusy) break;
      const d = ui.liveDraft || {};
      ui.liveBusy = true;
      ui.liveError = '';
      paintModal();
      haptic('light');
      const res = await engine.connectLive({
        apiBase: d.apiBase || '',
        apiToken: d.apiToken || '',
        vin: d.vin || '',
      });
      ui.liveBusy = false;
      if (res.ok) {
        ui.liveDraft = null;
        closeModal();
        haptic('success');
        showToast(res.message || '真实接口已连接', 'success');
      } else {
        ui.liveError = res.error || '连接失败';
        paintModal();
        haptic('error');
      }
      break;
    }
    case 'source-apply-demo': {
      if (ui.liveBusy) break;
      if (engine.source === 'live') {
        await engine.switchToDemo();
      }
      closeModal();
      haptic('success');
      showToast('已切回这台车的演示数据', 'success');
      break;
    }
    case 'copy-capture': {
      const ok = await copyText(CAPTURE_CHECKLIST);
      haptic(ok ? 'success' : 'error');
      showToast(ok ? '抓包清单已复制，去安卓手机操作吧' : '复制失败，请长按清单手动复制', ok ? 'success' : 'error');
      break;
    }
    case 'toggle-setting': {
      const key = el.dataset.key;
      if (!key) break;
      const next = !engine.settings[key];
      engine.setSetting(key, next);
      haptic('light');
      break;
    }
    case 'reset-demo':
      haptic('light');
      openConfirm('reset');
      break;
    default:
      break;
  }
}

function onDocumentClick(e) {
  const target = e.target;
  if (!(target instanceof Element)) return;
  if (target.matches('[data-modal-backdrop]')) {
    closeModal();
    return;
  }
  const el = target.closest('[data-action]');
  if (!el) return;
  if (el.disabled || el.getAttribute('aria-disabled') === 'true') return;
  handleAction(el).catch((err) => {
    console.error('[app] action error', err);
    showToast('操作失败，请稍后重试', 'error');
  });
}

function onDocumentInput(e) {
  const target = e.target;
  if (!(target instanceof Element)) return;
  const field = target.closest('[data-live-field]');
  if (field && ui.liveDraft) {
    ui.liveDraft[field.dataset.liveField] = field.value;
    if (ui.liveError) ui.liveError = '';
  }
}

function onDocumentKeydown(e) {
  if (e.key === 'Escape' && ui.modal) {
    e.preventDefault();
    closeModal();
  }
}

// ── 周期任务 ─────────────────────────────────────────────────
function onTick() {
  const events = engine.tick();
  if (!events || !events.length) return;
  for (const ev of events) {
    showToast(ev.message, ev.tone === 'warning' ? 'warn' : ev.tone || 'info');
    haptic(ev.type === 'charge-complete' ? 'success' : 'light');
  }
}

async function onAutoRefresh() {
  if (!engine.settings.autoRefresh) return;
  if (document.hidden) return;
  if (engine.source !== 'live') return;
  if (engine.pending.size) return;
  try {
    await engine.refreshLive();
  } catch (err) {
    // 静默失败，下一次轮询再试
  }
}

function registerServiceWorker() {
  if (window.__AION_IOS__) return;
  if (!('serviceWorker' in navigator)) return;
  if (!/^https?:$/.test(location.protocol)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.warn('[app] service worker 注册失败', err);
    });
  });
}

// ── 启动 ─────────────────────────────────────────────────────
async function boot() {
  applyPreviewInsets();
  ui.screen = initialScreen();
  updateUrl(ui.screen);

  engine.subscribe(() => {
    render();
  });

  try {
    const res = await engine.init();
    if (res && res.bootNotice) {
      setTimeout(() => showToast(res.bootNotice.message, 'error', 4200), 900);
    }
  } catch (err) {
    console.error('[app] init failed', err);
  }

  ui.booted = true;
  render();
  paintModal();
  renderToast();
  document.body.classList.add('is-booted');
  animateScreen();

  const splash = document.getElementById('splash');
  if (splash) {
    setTimeout(() => splash.classList.add('is-hiding'), 420);
    setTimeout(() => {
      if (splash && splash.parentNode) splash.parentNode.removeChild(splash);
    }, 1100);
  }

  setInterval(onTick, 2000);
  setInterval(onAutoRefresh, 30000);

  document.addEventListener('click', onDocumentClick);
  document.addEventListener('input', onDocumentInput);
  document.addEventListener('keydown', onDocumentKeydown);
  window.addEventListener('pagehide', () => engine.persistNow());
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && engine.source === 'live') onAutoRefresh();
  });

  registerServiceWorker();
  window.__AION_APP__ = { engine, ui, navigate, showToast };
}

boot().catch((err) => {
  console.error('[app] boot failed', err);
  const screenEl = document.getElementById('screen');
  if (screenEl) {
    screenEl.innerHTML = `<div class="fatal-card"><strong>启动失败</strong><p>${esc(err && err.message ? err.message : '未知错误')}</p><button class="btn btn--aqua" onclick="location.reload()">重新加载</button></div>`;
  }
  const splash = document.getElementById('splash');
  if (splash) splash.remove();
});
