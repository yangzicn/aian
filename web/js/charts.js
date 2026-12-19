// 轻量 SVG 图表，无第三方依赖。
let chartUid = 0;

const round = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d;

export function barChart({ values, labels, height = 132, unit = 'km' }) {
  const u = ++chartUid;
  const W = 340;
  const H = height;
  const top = 16;
  const bottom = 26;
  const plotH = H - top - bottom;
  const baseY = H - bottom;
  const n = values.length;
  const max = Math.max(...values, 1);
  const slot = W / n;
  const bw = Math.min(26, Math.max(8, slot * 0.46));
  const grid = [0.25, 0.5, 0.75].map((p) => baseY - plotH * p);
  const bars = values
    .map((v, i) => {
      const h = Math.max(3, (v / max) * plotH);
      const x = i * slot + (slot - bw) / 2;
      const y = baseY - h;
      const active = i === n - 1;
      const label = labels[i] || '';
      return `
        <g class="chart-col${active ? ' is-active' : ''}">
          ${active ? `<rect x="${round(x - 2, 2)}" y="${round(y - 2, 2)}" width="${round(bw + 4, 2)}" height="${round(h + 4, 2)}" rx="8" fill="rgba(69,243,206,.08)"/>` : ''}
          <rect x="${round(x, 2)}" y="${round(y, 2)}" width="${round(bw, 2)}" height="${round(h, 2)}" rx="${Math.min(6, bw / 2)}" fill="url(#${u}bar)" opacity="${active ? 1 : 0.32}"/>
          ${active ? `<rect x="${round(x, 2)}" y="${round(y, 2)}" width="${round(bw, 2)}" height="4" rx="2" fill="#C9FFF4" opacity=".9"/>` : ''}
          <text x="${round(i * slot + slot / 2, 2)}" y="${H - 7}" text-anchor="middle" class="chart-label${active ? ' is-active' : ''}" font-size="${n > 9 ? 7.4 : 9}">${label}</text>
          ${active ? `<text x="${round(i * slot + slot / 2, 2)}" y="${round(y - 8, 2)}" text-anchor="middle" class="chart-value">${round(v, 1)}</text>` : ''}
        </g>`;
    })
    .join('');
  return `<svg class="bar-chart" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="里程柱状图，单位 ${unit}">
    <defs>
      <linearGradient id="${u}bar" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="#8BFFE9"/><stop offset=".55" stop-color="#38E9C5"/><stop offset="1" stop-color="#0E8E80"/>
      </linearGradient>
    </defs>
    ${grid.map((y) => `<line x1="0" x2="${W}" y1="${round(y, 2)}" y2="${round(y, 2)}" stroke="rgba(255,255,255,.055)" stroke-width="1" stroke-dasharray="3 5"/>`).join('')}
    <line x1="0" x2="${W}" y1="${baseY}" y2="${baseY}" stroke="rgba(255,255,255,.09)" stroke-width="1"/>
    ${bars}
  </svg>`;
}

export function miniBars(values, { activeIndex = values.length - 1 } = {}) {
  const max = Math.max(...values, 1);
  return `<div class="mini-bars" aria-hidden="true">${values
    .map((v, i) => `<span class="${i === activeIndex ? 'is-active' : ''}" style="height:${Math.max(18, Math.round((v / max) * 100))}%"></span>`)
    .join('')}</div>`;
}

export function ringProgress({ value, size = 64, stroke = 5, label = '', sub = '', tone = 'aqua' }) {
  const u = ++chartUid;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  const dash = (pct / 100) * c;
  return `<div class="ring" style="width:${size}px;height:${size}px">
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
      <defs><linearGradient id="${u}ring" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#8BFFE9"/><stop offset="1" stop-color="#1FCFB0"/></linearGradient></defs>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="rgba(255,255,255,.09)" stroke-width="${stroke}"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="url(#${u}ring)" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${round(dash, 2)} ${round(c, 2)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
    </svg>
    <div class="ring-copy"><strong>${label}</strong><small>${sub}</small></div>
  </div>`;
}
