// 底部弹层：确认、地图、行程、充电记录、抓包、构建、关于、数据源。
// 只围绕一台已绑定车辆（AION RT 2025）与纯电口径。
import { icon, brandMark } from './icons.js';
import { carSvg, mapSvg } from './art.js';
import { esc, maskVin, relativeUpdated, formatDuration } from './utils.js';
import { APP_VERSION, CAPTURE_CHECKLIST, CAPTURE_STEPS_SHORT, DEMO_VIN_MASKED } from './data.js';

function closeBtn() {
  return `<button class="sheet-close" data-action="close-modal" aria-label="关闭">${icon('close', 18)}</button>`;
}

function head(eyebrow, title, extra = '') {
  return `<div class="sheet-head">
    <div><p class="eyebrow">${eyebrow}</p><h2>${title}</h2></div>
    ${extra}${closeBtn()}
  </div>`;
}

function sheet(inner, { className = '', label = '' } = {}) {
  return `<div class="modal-backdrop" data-modal-backdrop>
    <section class="sheet ${className}" role="dialog" aria-modal="true" aria-label="${label}">
      <span class="sheet-grab" aria-hidden="true"></span>
      ${inner}
    </section>
  </div>`;
}

function detailCell(value, unit, label) {
  return `<div class="detail-cell"><strong>${value}${unit ? `<small>${unit}</small>` : ''}</strong><span>${label}</span></div>`;
}

const CONFIRM_ICONS = {
  unlock: 'unlock',
  trunkOpen: 'trunk',
  windowOpen: 'window',
  clearDtc: 'alert',
  reset: 'undo',
};

function renderConfirm(m) {
  const tone = m.tone === 'danger' ? 'danger' : 'aqua';
  return sheet(
    `<div class="confirm-icon confirm-icon--${tone}">${icon(CONFIRM_ICONS[m.command || m.action] || 'alert', 26)}</div>
     <h2 class="confirm-title">${esc(m.title)}</h2>
     <p class="confirm-body">${esc(m.body)}</p>
     <div class="confirm-actions">
       <button class="btn btn--ghost" data-action="close-modal">取消</button>
       <button class="btn ${tone === 'danger' ? 'btn--danger' : 'btn--aqua'}" data-action="confirm-ok">${esc(m.confirmLabel || '确认')}</button>
     </div>`,
    { className: 'sheet--confirm', label: m.title },
  );
}

function renderMap({ engine }) {
  const v = engine.vehicle;
  return sheet(
    `${head('VEHICLE LOCATION', '车辆位置')}
     <div class="map-large">${mapSvg({ large: true })}</div>
     <div class="map-detail">
       <span class="icon-badge icon-badge--aqua">${icon('pin', 18)}</span>
       <div><strong>${esc(v.position.address)}</strong><small>${relativeUpdated(v.position.updatedAt)} · 定位精度 ±${v.position.accuracy} m · 地图为示意</small></div>
     </div>
     <div class="modal-actions">
       <button class="btn btn--ghost" data-action="close-modal">关闭</button>
       <button class="btn btn--ghost" data-action="command" data-command="findCar">${icon('horn', 15)} 闪灯鸣笛</button>
       <button class="btn btn--aqua" data-action="open-maps">${icon('nav', 15)} 苹果地图导航</button>
     </div>`,
    { className: 'sheet--tall', label: '车辆位置' },
  );
}

function renderTrip({ engine, ui }) {
  const t = (engine.state.trips || []).find((x) => x.id === ui.modal.id);
  if (!t) return sheet(`${head('TRIP', '行程详情')}<div class="empty-inline">未找到该行程</div>`, { className: 'sheet--tall' });
  const perKm = t.km > 0 ? t.cost / t.km : 0;
  return sheet(
    `${head(`TRIP · ${t.dateLabel}`, `${esc(t.from)} → ${esc(t.to)}`)}
     <div class="trip-hero">
       <span class="route-dot"></span>
       <div><strong>${esc(t.from)}</strong><small>${esc(t.timeLabel.split('–')[0] || '')} 出发</small></div>
       <span class="route-line"></span>
       <div class="route-end"><strong>${esc(t.to)}</strong><small>${formatDuration(t.minutes)}后到达</small></div>
     </div>
     <div class="route-road">${icon('route', 14)} ${esc(t.road || '城市道路')}</div>
     <div class="detail-grid detail-grid--3">
       ${detailCell(t.km, 'km', '行驶里程')}
       ${detailCell(t.minutes, '分钟', '驾驶时长')}
       ${detailCell(t.avg, 'kWh/100km', '平均电耗')}
       ${detailCell(t.avgSpeed, 'km/h', '平均车速')}
       ${detailCell('¥' + t.cost, '', '本次电费')}
       ${detailCell('¥' + perKm.toFixed(2), '/km', '每公里成本')}
     </div>
     <div class="trip-note-card">${icon('leaf', 18)}<div><strong>本次用电 ${t.kwh} kWh，家充成本约 ¥${t.cost}</strong><p>按家充 ¥0.58/kWh 估算；纯电出行，每公里约 ¥${perKm.toFixed(2)}。</p></div></div>
     <div class="modal-actions"><button class="btn btn--ghost btn--block" data-action="close-modal">关闭</button></div>`,
    { className: 'sheet--tall', label: '行程详情' },
  );
}

function renderSession({ engine, ui }) {
  const s = (engine.state.sessions || []).find((x) => x.id === ui.modal.id);
  if (!s) return sheet(`${head('CHARGING', '充电记录')}<div class="empty-inline">未找到该充电记录</div>`, { className: 'sheet--tall' });
  const pct = Math.min(100, Math.round(((s.kwh || 0) / 40) * 100));
  return sheet(
    `${head(`CHARGING · ${s.dateLabel}`, esc(s.location))}
     <div class="session-hero">
       <div class="session-big"><span>${s.kwh}</span><small>kWh</small></div>
       <span class="tag tag--aqua">${icon('flash', 12)} ${esc(s.charger)}</span>
     </div>
     <div class="session-progress">
       <div class="meter meter--charge"><span style="width:${pct}%"></span></div>
       <div class="session-soc"><span>${s.fromSoc}%</span><span>${s.toSoc}%</span></div>
       <div class="session-soc-labels"><span>充电前</span><span>充电后</span></div>
     </div>
     <div class="detail-grid detail-grid--3">
       ${detailCell(s.kwh, 'kWh', '充入电量')}
       ${detailCell(formatDuration(s.minutes), '', '充电时长')}
       ${detailCell('¥' + s.cost, '', '充电费用')}
       ${detailCell(s.fromSoc + '% → ' + s.toSoc + '%', '', '电量变化')}
       ${detailCell('¥' + s.price, '/kWh', '电价')}
       ${detailCell('7.0', 'kW', '平均功率')}
     </div>
     <p class="guide-note">${icon('info', 13)} 家充桩按 ¥0.58/kWh 估算；实际费用以电网账单为准。</p>
     <div class="modal-actions"><button class="btn btn--ghost btn--block" data-action="close-modal">关闭</button></div>`,
    { className: 'sheet--tall', label: '充电记录' },
  );
}

function renderCapture() {
  return sheet(
    `${head('REAL VEHICLE', '接入真实车辆')}
     <p class="sheet-intro">当前是这台已绑定车辆（AION RT 2025）的演示数据。要通过官方「埃安」App 的云端接口读取和控制它，需要先用安卓手机抓一次包，由我把真实接口接进来。</p>
     <div class="capture-steps">
       ${CAPTURE_STEPS_SHORT.map((step, i) => `<div class="capture-step"><span class="step-num">${i + 1}</span><p>${esc(step)}</p></div>`).join('')}
     </div>
     <div class="checklist-box">
       <div class="checklist-head"><strong>抓包清单</strong><button class="btn btn--ghost btn--xs" data-action="copy-capture">${icon('copy', 13)} 复制清单</button></div>
       <pre>${esc(CAPTURE_CHECKLIST)}</pre>
     </div>
     <p class="guide-note">${icon('info', 13)} 完整步骤（含证书安装、代理设置与证书固定备选方案）见仓库 <code>docs/api/capture-guide.md</code>；抓包记录可放到 <code>docs/api/captures/</code>。接口接入前，App 只展示这台车的演示数据。</p>
     <div class="modal-actions">
       <button class="btn btn--ghost" data-action="close-modal">稍后再说</button>
       <button class="btn btn--aqua" data-action="open-modal" data-modal="data-source">配置真实接口 ${icon('chevronRight', 13)}</button>
     </div>`,
    { className: 'sheet--tall', label: '接入真实车辆' },
  );
}

function renderBuild() {
  return sheet(
    `${head('BUILD & INSTALL', '构建与安装')}
     <p class="sheet-intro">工程推送到 GitHub 后，Actions 会自动跑 macOS 云构建，产出未签名 IPA 和模拟器截图；你只需下载并签名安装。</p>
     <div class="capture-steps">
       <div class="capture-step"><span class="step-num">1</span><p>打开 GitHub 仓库的 <strong>Actions</strong>，进入最新一次 <strong>iOS Build</strong> 运行。</p></div>
       <div class="capture-step"><span class="step-num">2</span><p>下载 <strong>AionControl-unsigned-ipa</strong> artifact，解压得到 <code>AionControl-unsigned.ipa</code>。</p></div>
       <div class="capture-step"><span class="step-num">3</span><p>打开<strong>爱思助手</strong> → IPA 签名 → 选择 Apple ID 签名；免费账号签名有效期为 7 天。</p></div>
       <div class="capture-step"><span class="step-num">4</span><p>连接 iPhone，安装签名后的 IPA；首次运行到 <strong>设置 → 通用 → VPN 与设备管理</strong> 信任开发者证书。</p></div>
     </div>
     <div class="trip-note-card">${icon('info', 18)}<div><strong>没有 Mac 也能构建</strong><p>云构建在 GitHub 的 macOS runner 上完成；若你有 Mac，也可以克隆工程后用 Xcode 打开 <code>ios/AionControl.xcodeproj</code> 直接编译。</p></div>
     <p class="guide-note">${icon('file', 13)} 详细说明与常见失败排查见 <code>docs/BUILD_AND_INSTALL.md</code>。</p>
     <div class="modal-actions"><button class="btn btn--ghost btn--block" data-action="close-modal">知道了</button></div>`,
    { className: 'sheet--tall', label: '构建与安装' },
  );
}

function renderAbout() {
  return sheet(
    `<div class="about-hero">
       ${brandMark(64)}
       <h2>埃安车控</h2>
       <p>AION CONTROL · v${APP_VERSION}</p>
     </div>
     <div class="about-copy">
       <p>一块只属于这台 AION RT 的纯电车控屏：锁车、空调、充电、定位、胎压、OBD 与能耗，都在一个安静的界面里。</p>
       <p><strong>非官方应用。</strong>本应用与广汽埃安、AION 品牌无关联，也未获得其授权；仅用于本人车辆的自用场景。远程控车存在网络与车辆状态风险，请在确认环境安全后操作。</p>
       <p><strong>只保留这台车的数据。</strong>不提供多车切换、社区、商城或资讯；所有行程、能耗、充电与状态数据都只对应已绑定的 AION RT 2025。</p>
       <p><strong>数据与隐私。</strong>演示模式下所有数据保存在本机，不会上传。接入真实接口后，访问令牌仅保存在本机，仅用于向你自己部署的网关发起请求；请勿在公开场合分享令牌、VIN 或抓包原文。</p>
       <p class="about-sign">— 自用版 · 2026</p>
     </div>
     <div class="modal-actions"><button class="btn btn--ghost btn--block" data-action="close-modal">关闭</button></div>`,
    { className: 'sheet--tall', label: '关于埃安车控' },
  );
}

function renderDataSource({ engine, ui }) {
  const s = engine.settings;
  const v = engine.vehicle;
  const draft = ui.liveDraft || {
    mode: s.dataSource === 'live' ? 'live' : 'demo',
    apiBase: s.apiBase || '',
    apiToken: s.apiToken || '',
    vin: s.vin || v.vin || '',
  };
  const busy = Boolean(ui.liveBusy);
  const mode = draft.mode === 'live' ? 'live' : 'demo';
  return sheet(
    `${head('DATA SOURCE', '数据源')}
     <div class="source-options">
       <button class="source-option ${mode === 'demo' ? 'is-active' : ''}" data-action="source-pick" data-source="demo" ${busy ? 'disabled' : ''}>
         <span class="source-radio"><i></i></span>
         <span class="source-copy"><strong>演示数据</strong><small>这台已绑定车辆的本地模拟数据，无需网络，用来体验完整功能。</small></span>
         <span class="tag tag--sim">默认</span>
       </button>
       <button class="source-option ${mode === 'live' ? 'is-active' : ''}" data-action="source-pick" data-source="live" ${busy ? 'disabled' : ''}>
         <span class="source-radio"><i></i></span>
         <span class="source-copy"><strong>真实接口</strong><small>连接本地伴生网关，把指令下发到真实车辆。</small></span>
         <span class="tag tag--outline">Beta</span>
       </button>
     </div>
     ${mode === 'live'
       ? `<div class="form-fields">
           <label class="form-field"><span>接口地址</span><input data-live-field="apiBase" type="url" inputmode="url" placeholder="http://192.168.1.10:8788" value="${esc(draft.apiBase)}" autocomplete="off" autocapitalize="off" spellcheck="false" ${busy ? 'disabled' : ''}></label>
           <label class="form-field"><span>访问令牌</span><input data-live-field="apiToken" type="password" placeholder="网关访问令牌" value="${esc(draft.apiToken)}" autocomplete="off" autocapitalize="off" spellcheck="false" ${busy ? 'disabled' : ''}></label>
           <label class="form-field"><span>已绑定车辆 VIN</span><input data-live-field="vin" type="text" placeholder="${DEMO_VIN_MASKED}" value="${esc(draft.vin)}" autocomplete="off" autocapitalize="characters" spellcheck="false" ${busy ? 'disabled' : ''}></label>
         </div>
         <p class="form-hint">${icon('info', 13)} 真实接口只绑定这一台车：先完成抓包并部署本地网关（契约见 <code>docs/BRIDGE_API.md</code>），再回来测试连接。抓包完成前请保持演示数据。</p>
         ${ui.liveError ? `<div class="form-error">${icon('alert', 14)}<span>${esc(ui.liveError)}</span></div>` : ''}`
       : `<p class="form-hint">${icon('info', 13)} 演示数据完全离线，不会请求任何外部接口；切回演示数据会恢复这台车的初始模拟状态。</p>`}
     <div class="modal-actions">
       <button class="btn btn--ghost" data-action="close-modal" ${busy ? 'disabled' : ''}>取消</button>
       ${mode === 'live'
         ? `<button class="btn btn--aqua" data-action="source-connect" ${busy ? 'disabled' : ''}>${busy ? '正在测试连接…' : '保存并测试连接'}</button>`
         : `<button class="btn btn--aqua" data-action="source-apply-demo" ${busy ? 'disabled' : ''}>使用演示数据</button>`}
     </div>
     <p class="guide-note">${icon('shield', 13)} 令牌仅保存在本机；测试连接只访问你填写的地址。当前 ${engine.source === 'live' ? '已连接真实接口' : '为演示数据'}。</p>`,
    { className: 'sheet--tall', label: '数据源' },
  );
}

export function renderModal({ engine, ui }) {
  const m = ui.modal;
  if (!m) return '';
  switch (m.type) {
    case 'confirm':
      return renderConfirm(m);
    case 'map':
      return renderMap({ engine, ui });
    case 'trip':
      return renderTrip({ engine, ui });
    case 'session':
      return renderSession({ engine, ui });
    case 'capture':
      return renderCapture({ engine, ui });
    case 'build':
      return renderBuild({ engine, ui });
    case 'about':
      return renderAbout({ engine, ui });
    case 'data-source':
      return renderDataSource({ engine, ui });
    default:
      return '';
  }
}
