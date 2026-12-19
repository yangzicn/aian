// 页面渲染：首页、控车、爱车、OBD、能耗、设置。
// 设计原则：一台车、纯电口径、只保留与车有关的必要信息。
import { icon, brandMark } from './icons.js';
import { carSvg, mapSvg } from './art.js';
import { barChart } from './charts.js';
import {
  esc, greeting, todayLabel, formatClock, formatDuration, maskVin,
  doorsClosed, windowsClosed, activeDtc, historyDtc, tireState, chargeInfo,
  climateStatus, relativeUpdated, formatDateTime,
} from './utils.js';
import { PERIODS, APP_VERSION } from './data.js';
import { climateRemainingMin } from './engine.js';

const dis = (engine, command) => (engine.isPending(command) ? 'disabled aria-busy="true"' : '');
const isBusy = (engine, command) => (engine.isPending(command) ? ' is-busy' : '');
const PENDING_TEXT = '发送中…';

function sectionHead(title, right = '') {
  return `<div class="section-head"><h2>${title}</h2>${right}</div>`;
}

function topbar({ eyebrow, title, sub = '', action = '' }) {
  return `<header class="topbar">
    <div class="topbar-title">
      <p class="eyebrow">${eyebrow}</p>
      <h1>${title}</h1>
      ${sub ? `<p class="topbar-sub">${sub}</p>` : ''}
    </div>
    ${action}
  </header>`;
}

function refreshButton(engine) {
  return `<button class="icon-btn${isBusy(engine, 'refresh')}" data-action="command" data-command="refresh" aria-label="刷新车辆状态" ${dis(engine, 'refresh')}>${icon('refresh', 20)}</button>`;
}

function tag(text, tone = 'aqua', iconName = '') {
  return `<span class="tag tag--${tone}">${iconName ? icon(iconName, 12) : ''}${text}</span>`;
}

function sourceLabel(engine) {
  return engine.source === 'live' ? '实时数据' : '演示数据';
}

function statusPill(v, engine) {
  const cmd = v.locked ? 'unlock' : 'lock';
  return `<button class="status-pill ${v.locked ? 'is-locked' : 'is-unlocked'}${isBusy(engine, cmd)}" data-action="command" data-command="${cmd}" ${dis(engine, cmd)}>
    ${icon(v.locked ? 'lock' : 'unlock', 13)}<span>${v.locked ? '已锁车' : '已解锁'}</span>
  </button>`;
}

// ─────────────────────────────────────────────────────────────
// 首页
// ─────────────────────────────────────────────────────────────
export function renderHome({ engine }) {
  const v = engine.vehicle;
  const dClosed = doorsClosed(v);
  const wClosed = windowsClosed(v);
  const tires = tireState(v);
  const active = activeDtc(v).length;
  const history = historyDtc(v).length;
  const ci = chargeInfo(v);
  const t = v.tripToday;
  const live = engine.source === 'live';

  const quick = [
    {
      command: v.locked ? 'unlock' : 'lock',
      iconName: v.locked ? 'lock' : 'unlock',
      title: v.locked ? '解锁' : '锁车',
      sub: v.locked ? '已锁车' : '已解锁',
      active: false,
    },
    {
      command: v.climate.on ? 'climateOff' : 'climateOn',
      iconName: 'snow',
      title: '空调',
      sub: v.climate.on ? `${v.climate.targetTemp}°C 运行中` : '已关闭',
      active: v.climate.on,
    },
    {
      command: 'findCar',
      iconName: 'locate',
      title: '寻车',
      sub: v.lightOn || v.hornOn ? '寻车中' : '闪灯鸣笛',
      active: v.lightOn || v.hornOn,
    },
    {
      command: v.trunkOpen ? 'trunkClose' : 'trunkOpen',
      iconName: 'trunk',
      title: '后备箱',
      sub: v.trunkOpen ? '已打开' : '已关闭',
      active: v.trunkOpen,
    },
  ];

  const cells = [
    { iconName: 'door', label: '车门', value: dClosed ? '已关闭' : '未关闭', ok: dClosed },
    { iconName: 'window', label: '车窗', value: wClosed ? '已关闭' : '未关闭', ok: wClosed },
    { iconName: 'tire', label: '胎压', value: tires.label, ok: tires.ok },
    { iconName: 'shield', label: '车况', value: active ? `${active} 故障` : '0 故障', ok: active === 0 },
  ];

  const chargePct = Math.min(100, Math.round(v.soc));
  const chargeAction = ci.charging ? 'chargeStop' : 'chargeStart';
  const chargeDisabled = ci.charging ? dis(engine, 'chargeStop') : ci.complete || !ci.plugged ? 'disabled' : dis(engine, 'chargeStart');
  const chargeLabel = ci.charging
    ? engine.isPending('chargeStop') ? PENDING_TEXT : '停止充电'
    : ci.complete
      ? '已充至上限'
      : engine.isPending('chargeStart')
        ? PENDING_TEXT
        : '开始充电';

  return `
  <header class="home-top">
    <div class="brand">
      ${brandMark(38)}
      <div class="brand-copy"><span class="brand-name">埃安车控</span><span class="brand-sub">AION CONTROL</span></div>
    </div>
    <button class="data-chip ${live ? 'is-live' : ''}" data-action="open-modal" data-modal="data-source" aria-label="数据源">
      <i></i><span>${sourceLabel(engine)}</span>
    </button>
  </header>

  <div class="home-head">
    <p class="eyebrow">${greeting()}，车主</p>
    <h1>${esc(v.model)}</h1>
    <p class="home-meta">${esc(v.trim)} · ${esc(v.color)} · ${todayLabel()}</p>
  </div>

  <section class="hero" aria-label="车辆概览">
    <div class="hero-top">
      <div class="hero-id">
        <span class="hero-plate">${esc(v.plate)}</span>
        <span class="hero-online"><i class="dot dot--online"></i>在线</span>
      </div>
      ${statusPill(v, engine)}
    </div>
    <div class="hero-stage">
      <div class="hero-orb"></div>
      ${carSvg({ className: 'hero-car' })}
    </div>
    <div class="hero-metrics">
      <div class="metric metric--soc">
        <div class="metric-main">
          <span class="metric-value">${Math.round(v.soc)}<small>%</small></span>
          <span class="metric-label">剩余电量</span>
        </div>
        <div class="meter"><span style="width:${v.soc}%"></span><i style="left:${v.soc}%"></i></div>
      </div>
      <div class="metric-sep"></div>
      <div class="metric metric--range">
        <span class="metric-value">${v.rangeKm}<small>km</small></span>
        <span class="metric-label">CLTC 续航</span>
      </div>
      <div class="metric-health">
        <strong>${v.battery.health}<small>%</small></strong>
        <span>电池健康</span>
      </div>
    </div>
  </section>

  <div class="quick-grid">
    ${quick
      .map(
        (q) => `<button class="quick${q.active ? ' is-active' : ''}${isBusy(engine, q.command)}" data-action="command" data-command="${q.command}" ${dis(engine, q.command)}>
          <span class="quick-icon">${icon(q.iconName, 22)}</span>
          <span class="quick-title">${q.title}</span>
          <span class="quick-sub">${engine.isPending(q.command) ? PENDING_TEXT : q.sub}</span>
        </button>`,
      )
      .join('')}
  </div>

  <button class="card status-row" data-action="nav" data-screen="car" aria-label="查看车辆状态">
    ${cells
      .map(
        (c) => `<span class="status-cell${c.ok ? '' : ' is-warn'}">
          <span class="status-cell-icon">${icon(c.iconName, 17)}</span>
          <span class="status-cell-copy"><small>${c.label}</small><strong>${c.value}</strong></span>
        </span>`,
      )
      .join('')}
  </button>

  <section class="card charge-card">
    <div class="charge-head">
      <div class="card-title">
        <span class="icon-badge icon-badge--aqua">${icon('flash', 18)}</span>
        <div><h3>充电</h3><p>${ci.statusText} · 家充 7 kW</p></div>
      </div>
      ${ci.charging ? tag('充电中', 'aqua', 'flash') : ci.complete ? tag('已充满', 'ok', 'check') : tag('已插枪', 'aqua', 'power')}
    </div>
    <div class="charge-main">
      <div class="charge-soc">
        <span class="big">${Math.round(v.soc)}<small>%</small></span>
        <span class="charge-limit">充电上限 ${ci.limit}%</span>
      </div>
      <button class="btn ${ci.charging ? 'btn--ghost' : 'btn--aqua'} btn--sm" data-action="command" data-command="${chargeAction}" ${chargeDisabled}>
        ${ci.charging ? icon('stop', 13) : ci.complete ? icon('check', 13) : icon('flash', 13)}${chargeLabel}
      </button>
    </div>
    <div class="meter meter--charge"><span style="width:${chargePct}%"></span><i style="left:${ci.limit}%"></i></div>
    <div class="charge-foot">
      <span>${ci.charging ? `预计 ${ci.remain} 分钟充至 ${ci.limit}%` : ci.complete ? `本次已充入 ${v.charge.sessionKwh || '—'} kWh` : `距离上限还差 ${Math.max(0, ci.limit - Math.round(v.soc))}%`}</span>
      <button class="link-btn" data-action="nav" data-screen="control">充电设置 ${icon('chevronRight', 12)}</button>
    </div>
  </section>

  <button class="card today-card" data-action="nav" data-screen="energy" aria-label="查看今日出行与能耗">
    <div class="today-head">
      <div class="card-title">
        <span class="icon-badge icon-badge--blue">${icon('route', 18)}</span>
        <div><h3>今日出行</h3><p>${esc(t.startLabel || '08:12')} 出发 · ${esc(t.route || '珠江新城 → 广州南站')}</p></div>
      </div>
      <span class="row-chevron">${icon('chevronRight', 16)}</span>
    </div>
    <div class="today-stats">
      <div><strong>${t.km}<small>km</small></strong><span>行驶里程</span></div>
      <div><strong>${t.avg}<small>kWh/100km</small></strong><span>平均电耗</span></div>
      <div><strong>¥${t.cost}</strong><span>今日电费</span></div>
    </div>
  </button>

  <button class="card health-row" data-action="nav" data-screen="obd" aria-label="查看 OBD 车辆诊断">
    <span class="icon-badge icon-badge--soft">${icon('shield', 18)}</span>
    <span class="health-copy">
      <strong>车辆健康</strong>
      <small>${active ? `${active} 个当前故障` : '未发现当前故障'}${history ? ` · ${history} 条历史记录` : ''} · OBD 模拟</small>
    </span>
    <span class="tag tag--sim">模拟</span>
    <span class="row-chevron">${icon('chevronRight', 15)}</span>
  </button>
  `;
}

// ─────────────────────────────────────────────────────────────
// 控车
// ─────────────────────────────────────────────────────────────
export function renderControl({ engine }) {
  const v = engine.vehicle;
  const c = v.climate;
  const ch = v.charge;
  const ci = chargeInfo(v);
  const dClosed = doorsClosed(v);
  const wClosed = windowsClosed(v);
  const remain = climateRemainingMin(v);
  const lockCmd = v.locked ? 'unlock' : 'lock';
  const lockPending = engine.isPending(lockCmd);
  const chargePct = Math.min(100, Math.round(v.soc));
  const chargeAction = ci.charging ? 'chargeStop' : 'chargeStart';
  const chargeDisabled = ci.charging ? dis(engine, 'chargeStop') : ci.complete || !ci.plugged ? 'disabled' : dis(engine, 'chargeStart');
  const chargeLabel = ci.charging
    ? engine.isPending('chargeStop') ? PENDING_TEXT : '停止充电'
    : ci.complete
      ? '已充至上限'
      : engine.isPending('chargeStart')
        ? PENDING_TEXT
        : '开始充电';

  const miniTiles = [
    { command: v.trunkOpen ? 'trunkClose' : 'trunkOpen', iconName: 'trunk', title: '后备箱', sub: v.trunkOpen ? '已打开' : '已关闭', active: v.trunkOpen },
    { command: 'flash', iconName: 'flash', title: '闪灯', sub: v.lightOn ? '闪灯中' : '寻车', active: v.lightOn },
    { command: 'horn', iconName: 'horn', title: '鸣笛', sub: v.hornOn ? '鸣笛中' : '提示', active: v.hornOn },
    { command: 'findCar', iconName: 'locate', title: '寻车', sub: v.lightOn || v.hornOn ? '寻车中' : '闪灯鸣笛', active: v.lightOn || v.hornOn },
  ];

  const logs = engine.state.commandLog.slice(0, 3);

  return `
  ${topbar({
    eyebrow: 'REMOTE CONTROL',
    title: '远程控车',
    sub: `<span class="dot dot--online"></span> ${esc(v.plate)} · ${sourceLabel(engine)} · ${relativeUpdated(v.updatedAt)}`,
    action: refreshButton(engine),
  })}

  <section class="card control-hero">
    <div class="control-hero-copy">
      ${tag(v.locked ? '已锁车' : '已解锁', v.locked ? 'aqua' : 'amber', v.locked ? 'lock' : 'unlock')}
      <h2>${v.locked ? '车辆已安全上锁' : '车辆当前已解锁'}</h2>
      <p>${dClosed && wClosed ? '全车车门、车窗已关闭' : `${dClosed ? '车门已关' : '有车门未关'} · ${wClosed ? '车窗已关' : '有车窗未关'}`} · 空调${c.on ? '运行中' : '已关闭'}</p>
    </div>
    <div class="control-hero-car">${carSvg({ className: 'control-car' })}</div>
  </section>

  <section class="card control-card">
    <div class="control-head">
      <div class="card-title"><span class="icon-badge icon-badge--aqua">${icon('key', 18)}</span><div><h3>门锁与车身</h3><p>远程指令需车辆在线</p></div></div>
      <span class="control-state ${v.locked ? 'is-on' : ''}">${v.locked ? '已设防' : '未设防'}</span>
    </div>
    <div class="lock-row">
      <button class="lock-main ${v.locked ? 'is-locked' : 'is-unlocked'}${isBusy(engine, lockCmd)}" data-action="command" data-command="${lockCmd}" ${dis(engine, lockCmd)}>
        <span class="lock-icon">${icon(v.locked ? 'lock' : 'unlock', 26)}</span>
        <span class="lock-copy"><strong>${lockPending ? '指令发送中…' : v.locked ? '已锁车' : '已解锁'}</strong><small>${v.locked ? '点击解锁车辆' : '点击锁定车辆'}</small></span>
        <span class="lock-switch ${v.locked ? 'is-on' : ''}"><i></i></span>
      </button>
      <div class="mini-tiles">
        ${miniTiles
          .map(
            (m) => `<button class="mini-tile${m.active ? ' is-active' : ''}${isBusy(engine, m.command)}" data-action="command" data-command="${m.command}" ${dis(engine, m.command)}>
              <span class="mini-tile-icon">${icon(m.iconName, 20)}</span>
              <span class="mini-tile-title">${m.title}</span>
              <span class="mini-tile-sub">${engine.isPending(m.command) ? PENDING_TEXT : m.sub}</span>
            </button>`,
          )
          .join('')}
      </div>
    </div>
    <div class="window-row">
      <div class="window-info">
        <span class="window-icon">${icon('window', 18)}</span>
        <div><strong>车窗</strong><small>${wClosed ? '全部已关闭' : '有车窗未关'}</small></div>
      </div>
      <div class="window-actions">
        <button class="chip-btn ${wClosed ? 'is-on' : ''}" data-action="command" data-command="windowClose" ${dis(engine, 'windowClose')}>${engine.isPending('windowClose') ? PENDING_TEXT : '全部关闭'}</button>
        <button class="chip-btn ${!wClosed ? 'is-on' : ''}" data-action="command" data-command="windowOpen" ${dis(engine, 'windowOpen')}>${engine.isPending('windowOpen') ? PENDING_TEXT : '全部打开'}</button>
      </div>
    </div>
  </section>

  <section class="card climate-card ${c.on ? 'is-on' : ''}">
    <div class="control-head">
      <div class="card-title"><span class="icon-badge icon-badge--aqua">${icon('snow', 18)}</span><div><h3>座舱空调</h3><p>${c.on ? `${climateStatus(v)} · 座舱 ${c.cabinTemp}°C · 剩余 ${remain} 分钟` : `座舱 ${c.cabinTemp}°C · 车外 ${c.outsideTemp}°C`}</p></div></div>
      <button class="switch ${c.on ? 'is-on' : ''}" role="switch" aria-checked="${c.on}" aria-label="空调开关" data-action="command" data-command="${c.on ? 'climateOff' : 'climateOn'}" ${dis(engine, c.on ? 'climateOff' : 'climateOn')}><i></i></button>
    </div>
    ${c.on
      ? `<div class="temp-control">
          <button class="round-btn" data-action="command" data-command="setTemp" data-value="${c.targetTemp - 1}" aria-label="降低温度" ${c.targetTemp <= 18 ? 'disabled' : dis(engine, 'setTemp')}>${icon('minus', 20)}</button>
          <div class="temp-display">
            <div class="temp-number"><span class="temp-value">${c.targetTemp}</span><span class="temp-unit">°C</span></div>
            <small>${c.auto ? '自动风量' : `手动风量 · ${c.fan} 档`} · 目标温度</small>
          </div>
          <button class="round-btn" data-action="command" data-command="setTemp" data-value="${c.targetTemp + 1}" aria-label="升高温度" ${c.targetTemp >= 32 ? 'disabled' : dis(engine, 'setTemp')}>${icon('plus', 20)}</button>
        </div>
        <div class="climate-rows">
          <div class="climate-row">
            <span class="climate-label">风量</span>
            <div class="fan-dots" role="group" aria-label="风量">
              ${[1, 2, 3, 4, 5]
                .map(
                  (n) => `<button class="fan-dot ${c.fan >= n ? 'is-on' : ''}" data-action="command" data-command="setFan" data-value="${n}" aria-label="风量 ${n} 档" ${dis(engine, 'setFan')}><i style="height:${5 + n * 3}px"></i></button>`,
                )
                .join('')}
            </div>
            <button class="mode-chip ${c.auto ? 'is-on' : ''}" data-action="command" data-command="setAuto" data-value="${c.auto ? 'false' : 'true'}" ${dis(engine, 'setAuto')}>AUTO</button>
          </div>
          <div class="climate-row">
            <span class="climate-label">时长</span>
            <div class="seg seg--sm">
              ${[10, 20, 30]
                .map(
                  (d) => `<button class="${c.durationMin === d ? 'is-active' : ''}" data-action="command" data-command="setDuration" data-value="${d}" ${dis(engine, 'setDuration')}>${d} 分钟</button>`,
                )
                .join('')}
            </div>
          </div>
        </div>`
      : `<div class="climate-off">
          <div class="off-state">
            <span class="off-icon">${icon('snow', 22)}</span>
            <div><strong>${c.cabinTemp}°C</strong><small>当前座舱温度 · 目标 ${c.targetTemp}°C</small></div>
          </div>
          <button class="btn btn--aqua" data-action="command" data-command="climateOn" ${dis(engine, 'climateOn')}>${engine.isPending('climateOn') ? PENDING_TEXT : `开启空调 · ${c.targetTemp}°C`}</button>
        </div>`}
  </section>

  <section class="card charge-control-card">
    <div class="control-head">
      <div class="card-title"><span class="icon-badge icon-badge--aqua">${icon('flash', 18)}</span><div><h3>充电</h3><p>${ci.statusText} · 当前 ${Math.round(v.soc)}% · 上限 ${ci.limit}%</p></div></div>
      ${ci.charging ? tag('充电中', 'aqua', 'flash') : ci.complete ? tag('已充满', 'ok', 'check') : tag('已插枪', 'aqua', 'power')}
    </div>
    <div class="charge-limit-row">
      <span class="climate-label">充电上限</span>
      <div class="seg seg--sm">
        ${[80, 90, 100]
          .map((n) => `<button class="${ch.limit === n ? 'is-active' : ''}" data-action="command" data-command="setLimit" data-value="${n}" ${dis(engine, 'setLimit')}>${n}%</button>`)
          .join('')}
      </div>
    </div>
    <div class="charge-progress">
      <div class="meter meter--charge"><span style="width:${chargePct}%"></span><i style="left:${ci.limit}%"></i></div>
      <div class="charge-ticks"><span>当前 ${Math.round(v.soc)}%</span><span>${ci.charging ? `预计 ${ci.remain} 分钟` : ci.complete ? '已充至上限' : `距上限 ${Math.max(0, ci.limit - Math.round(v.soc))}%`}</span></div>
    </div>
    <div class="charge-cta-row">
      <div class="charge-meta">${icon('clock', 14)}<span>${ci.charging ? `预计 ${ci.remain} 分钟充至 ${ci.limit}%` : ci.complete ? '已充至上限' : `家充 7 kW · 距上限 ${Math.max(0, ci.limit - Math.round(v.soc))}%`}</span></div>
      <button class="btn ${ci.charging ? 'btn--ghost' : 'btn--aqua'} btn--sm" data-action="command" data-command="${chargeAction}" ${chargeDisabled}>
        ${ci.charging ? icon('stop', 13) : icon('flash', 13)}${chargeLabel}
      </button>
    </div>
  </section>

  <section class="section">
    ${sectionHead('最近指令', '<span class="section-note">仅保留最近记录</span>')}
    <div class="card log-card">
      ${logs.length
        ? logs
            .map(
              (l) => `<div class="log-row">
                <span class="log-dot ${l.status === 'ok' ? 'is-ok' : 'is-fail'}">${icon(l.status === 'ok' ? 'check' : 'close', 11)}</span>
                <div class="log-copy"><strong>${esc(l.label)}</strong><small>${esc(l.detail)}</small></div>
                <time>${formatClock(l.at)}</time>
              </div>`,
            )
            .join('')
        : `<div class="empty-inline">还没有指令记录，试试上方的远程控车按钮。</div>`}
    </div>
  </section>
  <p class="control-note">${icon('shield', 13)} 远程指令通过云端下发，车辆需处于网络覆盖范围；敏感操作默认需要二次确认。当前为${sourceLabel(engine)}。</p>
  `;
}

// ─────────────────────────────────────────────────────────────
// 爱车
// ─────────────────────────────────────────────────────────────
export function renderCar({ engine }) {
  const v = engine.vehicle;
  const wClosed = windowsClosed(v);
  const tires = tireState(v);
  const active = activeDtc(v).length;
  const history = historyDtc(v).length;
  const doorKeys = [['左前', 'fl'], ['右前', 'fr'], ['左后', 'rl'], ['右后', 'rr']];
  const doorPills = doorKeys
    .map(([label, key]) => `<span class="pill ${v.doors[key] ? 'is-open' : ''}"><i></i>${label}${v.doors[key] ? '开' : '关'}</span>`)
    .join('');
  const windowPills = doorKeys
    .map(([label, key]) => `<span class="pill ${v.windows[key] ? 'is-open' : ''}"><i></i>${label}${v.windows[key] ? '开' : '关'}</span>`)
    .join('');

  return `
  ${topbar({
    eyebrow: 'MY AION',
    title: '爱车',
    sub: `<span class="dot dot--online"></span> ${esc(v.plate)} · ${sourceLabel(engine)} · ${relativeUpdated(v.updatedAt)}`,
    action: refreshButton(engine),
  })}

  <section class="card map-card">
    <button class="map-canvas" data-action="open-modal" data-modal="map" aria-label="展开车辆位置地图">
      ${mapSvg()}
      <span class="map-top">
        <span class="map-chip">${icon('pin', 13)} 车辆位置</span>
        <span class="map-chip">${icon('wifi', 12)} 在线</span>
      </span>
      <span class="map-expand">${icon('external', 13)} 展开</span>
    </button>
    <div class="map-info">
      <div class="map-address">
        <span class="icon-badge icon-badge--aqua">${icon('pin', 18)}</span>
        <div><strong>${esc(v.position.address)}</strong><small>${relativeUpdated(v.position.updatedAt)} · 定位精度 ±${v.position.accuracy} m</small></div>
      </div>
      <div class="map-actions">
        <button class="btn btn--aqua btn--sm" data-action="open-maps">${icon('nav', 14)} 导航</button>
        <button class="icon-btn icon-btn--sm${isBusy(engine, 'findCar')}" data-action="command" data-command="findCar" aria-label="闪灯鸣笛寻车" ${dis(engine, 'findCar')}>${icon('horn', 18)}</button>
      </div>
    </div>
  </section>

  <section class="section">
    ${sectionHead('车身状态', `<span class="section-note">${relativeUpdated(v.updatedAt)}</span>`)}
    <div class="card body-card">
      <div class="status-line">
        <span class="line-icon">${icon('door', 18)}</span>
        <span class="line-label">车门</span>
        <span class="pills">${doorPills}</span>
      </div>
      <div class="status-line">
        <span class="line-icon">${icon('window', 18)}</span>
        <span class="line-label">车窗</span>
        <span class="pills">${windowPills}</span>
      </div>
      <div class="status-line">
        <span class="line-icon">${icon('trunk', 18)}</span>
        <span class="line-label">后备箱</span>
        <span class="line-value ${v.trunkOpen ? 'is-warn' : ''}">${v.trunkOpen ? '已打开' : '已关闭'}</span>
      </div>
    </div>
  </section>

  <section class="section">
    ${sectionHead('胎压监测', tag(tires.ok ? '四轮正常' : tires.label, tires.ok ? 'ok' : 'amber', tires.ok ? 'check' : 'alert'))}
    <div class="card tire-card">
      <div class="tire-grid">
        ${v.tires
          .map(
            (t) => `<div class="tire ${t.pressure < 220 || t.pressure > 290 ? 'is-low' : ''}">
              <span class="tire-pos">${esc(t.label)}</span>
              <span class="tire-val">${t.pressure}<small>kPa</small></span>
              <span class="tire-temp">${t.temp}°C</span>
            </div>`,
          )
          .join('')}
      </div>
      <div class="tire-foot"><span>标准胎压 250 kPa</span><span>${tires.detail}</span></div>
    </div>
  </section>

  <div class="mini-stats">
    <div class="mini-stat"><span class="mini-icon">${icon('battery', 18)}</span><strong>${v.battery.health}<small>%</small></strong><span>电池健康</span></div>
    <div class="mini-stat"><span class="mini-icon">${icon('flash', 18)}</span><strong>${v.battery.twelveV}<small>V</small></strong><span>12V 蓄电池</span></div>
    <div class="mini-stat"><span class="mini-icon">${icon('temp', 18)}</span><strong>${v.battery.temp}<small>°C</small></strong><span>电池温度</span></div>
  </div>

  <button class="card health-row health-row--car" data-action="nav" data-screen="obd" aria-label="进入 OBD 诊断">
    <span class="icon-badge icon-badge--soft">${icon('shield', 18)}</span>
    <span class="health-copy">
      <strong>OBD 车辆诊断</strong>
      <small>${active ? `${active} 个当前故障` : '未发现当前故障'}${history ? ` · ${history} 条历史记录` : ''} · 模拟数据</small>
    </span>
    <span class="tag tag--sim">模拟</span>
    <span class="row-chevron">${icon('chevronRight', 15)}</span>
  </button>
  `;
}

// ─────────────────────────────────────────────────────────────
// OBD 诊断
// ─────────────────────────────────────────────────────────────
export function renderOBD({ engine }) {
  const v = engine.vehicle;
  const o = v.obd;
  const active = activeDtc(v);
  const history = historyDtc(v);
  const all = v.dtc || [];
  const obdCells = [
    { iconName: 'gauge', label: '车速', value: o.speed, unit: 'km/h' },
    { iconName: 'power', label: '电机转速', value: o.motorRpm, unit: 'rpm' },
    { iconName: 'battery', label: '电池包电压', value: Number(o.packVoltage).toFixed(1), unit: 'V' },
    { iconName: 'temp', label: '电池温度', value: Math.round(o.batteryTemp), unit: '°C' },
    { iconName: 'flash', label: '12V 蓄电池', value: Number(o.twelveV).toFixed(1), unit: 'V' },
    { iconName: 'shield', label: '绝缘电阻', value: Number(o.insulation).toFixed(1), unit: 'MΩ' },
  ];
  return `
  <header class="topbar topbar--sub">
    <button class="icon-btn" data-action="nav" data-screen="car" aria-label="返回爱车">${icon('chevronLeft', 20)}</button>
    <div class="topbar-title topbar-title--center">
      <p class="eyebrow">OBD DIAGNOSTICS</p>
      <h1>OBD 诊断</h1>
    </div>
    ${tag('模拟模式', 'sim', 'bluetooth')}
  </header>

  <div class="notice notice--amber">
    <span class="notice-icon">${icon('info', 18)}</span>
    <div><strong>未连接蓝牙 OBD 适配器</strong><p>当前展示模拟数据。真实读取需搭配 ELM327 BLE 适配器；蓝牙协议层已预留，连接适配器后可在后续版本启用。</p></div>
  </div>

  <section class="section">
    ${sectionHead('实时数据流', `<span class="live-badge"><i></i>模拟数据 · ${relativeUpdated(o.lastReadAt)}</span>`)}
    <div class="obd-grid">
      ${obdCells
        .map(
          (c) => `<div class="obd-cell">
            <span class="obd-icon">${icon(c.iconName, 18)}</span>
            <span class="obd-label">${c.label}</span>
            <div class="obd-reading"><strong>${c.value}</strong><small>${c.unit}</small></div>
          </div>`,
        )
        .join('')}
    </div>
  </section>

  <section class="section">
    ${sectionHead('故障码', `<span class="count-pill">${all.length}</span>`)}
    ${all.length
      ? `<div class="card dtc-card">
          ${all
            .map(
              (d) => `<div class="dtc-item">
                <div class="dtc-top">
                  <span class="dtc-code">${esc(d.code)}</span>
                  <span class="tag ${d.status === 'active' ? 'tag--red' : 'tag--amber'}">${d.status === 'active' ? '当前故障' : '历史记录'}</span>
                  <span class="dtc-system">${esc(d.system || 'BMS')}</span>
                </div>
                <h4>${esc(d.title)}</h4>
                <p>${esc(d.description)}</p>
                <div class="dtc-meta">${icon('clock', 12)} 记录于 ${esc(d.detectedAt || '—')}</div>
              </div>`,
            )
            .join('')}
        </div>`
      : `<div class="card empty-card">
          <span class="empty-icon">${icon('shield', 28)}</span>
          <strong>未发现故障码</strong>
          <p>当前没有活动故障或历史记录，车辆状态良好。</p>
        </div>`}
    <div class="dtc-actions">
      <button class="btn btn--ghost" data-action="command" data-command="readDtc" ${dis(engine, 'readDtc')}>${icon('refresh', 15)}${engine.isPending('readDtc') ? '读取中…' : '读取故障码'}</button>
      <button class="btn btn--danger-ghost" data-action="command" data-command="clearDtc" ${all.length ? dis(engine, 'clearDtc') : 'disabled'}>${icon('trash', 15)}${engine.isPending('clearDtc') ? '清除中…' : '清除故障码'}</button>
    </div>
    <p class="control-note">${icon('info', 13)} 清除操作仅删除车机中存储的历史记录，不代表故障已修复；当前为模拟数据。</p>
  </section>

  <section class="section">
    ${sectionHead('诊断信息')}
    <div class="card info-card">
      <div class="info-row"><span>诊断协议</span><strong>${esc(o.protocol)}</strong></div>
      <div class="info-row"><span>车辆 VIN</span><strong>${esc(maskVin(v.vin))}</strong></div>
      <div class="info-row"><span>OBD 适配器</span><strong>${esc(o.adapterConnected ? o.adapterName : '未连接 · 模拟数据')}</strong></div>
      <div class="info-row"><span>上次读取</span><strong>${formatDateTime(o.lastReadAt)}</strong></div>
    </div>
  </section>
  `;
}

// ─────────────────────────────────────────────────────────────
// 能耗与行程
// ─────────────────────────────────────────────────────────────
export function renderEnergy({ engine, ui }) {
  const p = PERIODS[ui.period] || PERIODS.week;
  const trips = engine.state.trips || [];
  const sessions = engine.state.sessions || [];
  const tripRows = trips
    .slice(0, 4)
    .map(
      (t) => `<button class="list-row" data-action="open-modal" data-modal="trip" data-id="${esc(t.id)}">
        <span class="row-icon">${icon('route', 18)}</span>
        <span class="row-main"><span class="row-title">${esc(t.from)} → ${esc(t.to)}</span><span class="row-sub">${esc(t.dateLabel)} ${esc(t.timeLabel)} · ${esc(t.tag || '行程')}</span></span>
        <span class="row-side"><span class="row-value">${t.km}<small>km</small></span><span class="row-meta">${t.avg} kWh/100km</span></span>
      </button>`,
    )
    .join('');
  const sessionRows = sessions
    .slice(0, 3)
    .map(
      (s) => `<button class="list-row" data-action="open-modal" data-modal="session" data-id="${esc(s.id)}">
        <span class="row-icon row-icon--aqua">${icon('flash', 18)}</span>
        <span class="row-main"><span class="row-title">${esc(s.location)}</span><span class="row-sub">${esc(s.dateLabel)} ${esc(s.timeLabel)} · ${s.fromSoc}% → ${s.toSoc}%</span></span>
        <span class="row-side"><span class="row-value">${s.kwh}<small>kWh</small></span><span class="row-meta">¥${s.cost}</span></span>
      </button>`,
    )
    .join('');

  return `
  <header class="topbar topbar--sub">
    <button class="icon-btn" data-action="nav" data-screen="home" aria-label="返回首页">${icon('chevronLeft', 20)}</button>
    <div class="topbar-title topbar-title--center">
      <p class="eyebrow">ENERGY & TRIPS</p>
      <h1>能耗与行程</h1>
    </div>
    <span class="tag tag--outline">纯电</span>
  </header>

  <div class="segmented" role="tablist" aria-label="统计周期">
    ${['week', 'month', 'year']
      .map((k) => `<button class="${ui.period === k ? 'is-active' : ''}" role="tab" aria-selected="${ui.period === k}" data-action="period" data-period="${k}">${PERIODS[k].shortLabel}</button>`)
      .join('')}
  </div>

  <section class="card energy-hero">
    <div class="energy-top">
      <div>
        <p class="eyebrow">${p.label} · 平均电耗</p>
        <div class="energy-avg"><span>${p.avg}</span><small>kWh/100km</small></div>
      </div>
      <div class="energy-leaf">${icon('leaf', 20)}<span>纯电</span></div>
    </div>
    <div class="energy-stats">
      <div class="energy-stat"><strong>${p.totalKm}<small>km</small></strong><span>总里程</span></div>
      <div class="energy-stat"><strong>${p.kwh}<small>kWh</small></strong><span>总电耗</span></div>
      <div class="energy-stat"><strong>¥${p.cost}</strong><span>电费</span></div>
    </div>
    <div class="chart-wrap">${barChart({ values: p.bars, labels: p.labels, height: 138 })}</div>
    <div class="chart-foot"><span>${p.label}每日行驶里程（km）</span><span class="chart-legend"><i></i>今日</span></div>
  </section>

  <section class="card breakdown-card">
    <div class="card-head"><h3>能量去向</h3><span class="section-note">合计 ${p.kwh} kWh</span></div>
    <div class="stack-bar" aria-label="能量去向占比">
      ${p.breakdown.map((b) => `<span class="stack-seg stack-seg--${b.key}" style="width:${b.pct}%"></span>`).join('')}
    </div>
    <div class="legend">
      ${p.breakdown
        .map(
          (b) => `<div class="legend-item"><span class="legend-dot legend-dot--${b.key}"></span><div><strong>${b.label}</strong><small>${b.kwh} kWh</small></div><span class="legend-pct">${b.pct}%</span></div>`,
        )
        .join('')}
    </div>
  </section>

  <div class="ev-note">${icon('leaf', 15)}<span>纯电出行 · 百公里电费约 <strong>¥${p.costPer100km}</strong> · 每公里约 ¥${p.costPerKm.toFixed(2)}（家充 ¥0.58/kWh）</span></div>

  <section class="section">
    ${sectionHead('最近行程', `<span class="section-note">共 ${trips.length} 段</span>`)}
    <div class="card list-card">${tripRows || '<div class="empty-inline">暂无行程记录</div>'}</div>
  </section>

  <section class="section">
    ${sectionHead('充电记录', `<span class="section-note">家充桩 · ¥0.58/kWh</span>`)}
    <div class="card list-card">${sessionRows || '<div class="empty-inline">暂无充电记录</div>'}</div>
  </section>
  `;
}

// ─────────────────────────────────────────────────────────────
// 设置（只有一台车的数据与偏好）
// ─────────────────────────────────────────────────────────────
export function renderMe({ engine }) {
  const v = engine.vehicle;
  const s = engine.settings;
  const live = engine.source === 'live';
  const sourceText = live ? '真实接口' : '演示数据';
  const sourceSub = live ? '已连接本地网关，指令将下发至真实车辆' : '本地模拟数据 · 真实接口待接入';

  const switchRow = (key, title, sub) => {
    const on = Boolean(s[key]);
    return `<div class="setting-row">
      <div class="setting-copy"><strong>${title}</strong><small>${sub}</small></div>
      <button class="switch ${on ? 'is-on' : ''}" role="switch" aria-checked="${on}" aria-label="${title}" data-action="toggle-setting" data-key="${key}"><i></i></button>
    </div>`;
  };

  return `
  ${topbar({
    eyebrow: 'SETTINGS',
    title: '设置',
    sub: '一台车 · 纯电出行 · 数据仅保存在本机',
  })}

  <section class="card vehicle-card">
    <div class="vehicle-thumb">${carSvg({ className: 'vehicle-art' })}</div>
    <div class="vehicle-info">
      <span class="eyebrow">已绑定车辆</span>
      <h3>${esc(v.model)}</h3>
      <p>${esc(v.trim)} · ${esc(v.color)}</p>
      <div class="plate-row"><span class="plate">${esc(v.plate)}</span><span class="vin">${esc(maskVin(v.vin))}</span></div>
    </div>
  </section>

  <section class="section">
    ${sectionHead('数据与接口')}
    <div class="card menu-card">
      <button class="menu-row" data-action="open-modal" data-modal="data-source">
        <span class="menu-icon icon-badge--aqua">${icon('database', 18)}</span>
        <span class="menu-copy"><strong>数据源</strong><small>${sourceSub}</small></span>
        <span class="menu-value ${live ? 'is-live' : ''}">${sourceText}${icon('chevronRight', 14)}</span>
      </button>
      <button class="menu-row" data-action="open-modal" data-modal="capture">
        <span class="menu-icon icon-badge--blue">${icon('file', 18)}</span>
        <span class="menu-copy"><strong>抓包接入指南</strong><small>三步拿到官方 App 的接口请求</small></span>
        <span class="menu-value">${icon('chevronRight', 14)}</span>
      </button>
      <button class="menu-row" data-action="open-modal" data-modal="build">
        <span class="menu-icon icon-badge--soft">${icon('download', 18)}</span>
        <span class="menu-copy"><strong>构建与安装</strong><small>GitHub Actions 云构建 + 爱思助手签名</small></span>
        <span class="menu-value">${icon('chevronRight', 14)}</span>
      </button>
    </div>
  </section>

  <section class="section">
    ${sectionHead('安全与体验')}
    <div class="card settings-card">
      ${switchRow('confirmSensitive', '敏感操作二次确认', '解锁、打开车窗/后备箱前需要确认')}
      ${switchRow('haptics', '触感反馈', '操作成功时提供轻微震动反馈')}
      ${switchRow('autoRefresh', '自动刷新车辆状态', '真实接口模式下每 30 秒同步一次')}
    </div>
  </section>

  <section class="section">
    ${sectionHead('其他')}
    <div class="card menu-card">
      <button class="menu-row" data-action="open-modal" data-modal="about">
        <span class="menu-icon icon-badge--soft">${icon('sparkles', 18)}</span>
        <span class="menu-copy"><strong>关于埃安车控</strong><small>版本 ${APP_VERSION} · 非官方自用工具</small></span>
        <span class="menu-value">${icon('chevronRight', 14)}</span>
      </button>
      <button class="menu-row menu-row--danger" data-action="reset-demo">
        <span class="menu-icon icon-badge--red">${icon('undo', 18)}</span>
        <span class="menu-copy"><strong>重置演示数据</strong><small>恢复本机模拟状态与初始记录</small></span>
        <span class="menu-value">${icon('chevronRight', 14)}</span>
      </button>
    </div>
  </section>

  <div class="footer-note">
    ${brandMark(24)}
    <p>埃安车控 v${APP_VERSION} · 非广汽埃安官方应用</p>
    <p>仅用于本人车辆 · 数据保存在本机 · 不向第三方上传</p>
  </div>
  `;
}

export const SCREENS = {
  home: renderHome,
  control: renderControl,
  car: renderCar,
  obd: renderOBD,
  energy: renderEnergy,
  me: renderMe,
};
