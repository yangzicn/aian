// 极简线性图标库（自绘，无外部依赖）。所有图标 24×24，currentColor 描边。

const P = {
  home: '<path d="M3.5 10.8 12 3.6l8.5 7.2"/><path d="M5.5 9.6V20a.8.8 0 0 0 .8.8h11.4a.8.8 0 0 0 .8-.8V9.6"/><path d="M9.6 20.8v-5.6a.8.8 0 0 1 .8-.8h3.2a.8.8 0 0 1 .8.8v5.6"/>',
  steer: '<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="2.3"/><path d="M12 14.3V20.6"/><path d="M9.9 11.1 4 9.3"/><path d="M14.1 11.1 20 9.3"/>',
  car: '<path d="M4.6 16.2h14.8"/><path d="M3.2 13.4 5 8.5A2.2 2.2 0 0 1 7.1 7h9.8a2.2 2.2 0 0 1 2.1 1.5l1.8 4.9v3.4a.9.9 0 0 1-.9.9H4.1a.9.9 0 0 1-.9-.9v-3.4Z"/><path d="M5 13.4h14"/><circle cx="7.4" cy="17.6" r="1.6"/><circle cx="16.6" cy="17.6" r="1.6"/>',
  chart: '<path d="M4 20V4"/><path d="M4 20h16"/><path d="M8.4 16.2v-4.6"/><path d="M12 16.2V8.4"/><path d="M15.6 16.2v-6"/><path d="M19.2 16.2V6.6"/>',
  user: '<circle cx="12" cy="8.2" r="3.8"/><path d="M4.6 20.2c.7-3.6 3.5-5.6 7.4-5.6s6.7 2 7.4 5.6"/>',
  lock: '<rect x="4.6" y="10.4" width="14.8" height="10.2" rx="2.6"/><path d="M8 10.4V7.8a4 4 0 0 1 8 0v2.6"/><circle cx="12" cy="15.5" r="1.3" fill="currentColor" stroke="none"/>',
  unlock: '<rect x="4.6" y="10.4" width="14.8" height="10.2" rx="2.6"/><path d="M8 10.4V7.8a4 4 0 0 1 7.5-1.9"/><circle cx="12" cy="15.5" r="1.3" fill="currentColor" stroke="none"/>',
  snow: '<path d="M12 2.8v18.4"/><path d="M4 7.4l16 9.2"/><path d="M20 7.4 4 16.6"/><path d="m9.4 4.2 2.6 2.6 2.6-2.6"/><path d="m9.4 19.8 2.6-2.6 2.6 2.6"/>',
  wind: '<path d="M3.5 8.5h10.8a2.8 2.8 0 1 0-2.8-2.8"/><path d="M3.5 12.5h15.2a2.6 2.6 0 1 1-2.6 2.6"/><path d="M3.5 16.5h7.6a2.4 2.4 0 1 1-2.4 2.4"/>',
  locate: '<circle cx="12" cy="12" r="6.2"/><path d="M12 2.6v3.2M12 18.2v3.2M2.6 12h3.2M18.2 12h3.2"/><circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none"/>',
  flash: '<path d="M13.2 2.8 4.6 13.6h6l-1.2 7.6 9-11.2h-6.1l.9-7.2Z"/>',
  horn: '<path d="M4 10.2v3.6a1.4 1.4 0 0 0 1.4 1.4h2.2L15 20V4L7.6 8.8H5.4A1.4 1.4 0 0 0 4 10.2Z"/><path d="M18.4 8.4a5.2 5.2 0 0 1 0 7.2"/><path d="M20.8 5.8a8.8 8.8 0 0 1 0 12.4"/>',
  trunk: '<rect x="3.8" y="9.2" width="16.4" height="10.6" rx="2.4"/><path d="M3.8 9.2 6.4 5h11.2l2.6 4.2"/><path d="M10.2 12.8h3.6"/>',
  window: '<rect x="4" y="4.6" width="16" height="14.8" rx="2.4"/><path d="M12 4.6v14.8M4 11.8h16"/>',
  temp: '<path d="M10 14.1V5.2a2 2 0 1 1 4 0v8.9a4.1 4.1 0 1 1-4 0Z"/><path d="M12 8.6v7.2"/><circle cx="12" cy="17.7" r="1.3" fill="currentColor" stroke="none"/>',
  battery: '<rect x="2.4" y="7" width="16.8" height="10" rx="2.6"/><path d="M21.4 10.2v3.6"/><path d="M5.8 10.3v3.4M9.4 10.3v3.4M13 10.3v3.4M16.6 10.3v3.4"/>',
  tire: '<circle cx="12" cy="12" r="8.8"/><circle cx="12" cy="12" r="3.2"/><path d="M12 3.2v5.6M12 15.2v5.6M3.2 12h5.6M15.2 12h5.6"/>',
  gauge: '<path d="M4.2 16.6a8.2 8.2 0 1 1 15.6 0"/><path d="m12 14.4 4.2-4.6"/><circle cx="12" cy="14.6" r="1.5" fill="currentColor" stroke="none"/>',
  shield: '<path d="M12 3 5 6v5.1c0 4.5 2.9 7.6 7 9.1 4.1-1.5 7-4.6 7-9.1V6l-7-3Z"/><path d="m9 11.7 2.1 2.2 3.9-4.2"/>',
  bluetooth: '<path d="m7 7 10 10-5 4V3l5 4L7 17"/>',
  pin: '<path d="M12 21.2s7.2-5.7 7.2-11.4a7.2 7.2 0 1 0-14.4 0C4.8 15.5 12 21.2 12 21.2Z"/><circle cx="12" cy="9.8" r="2.6"/>',
  nav: '<path d="M20.4 3.8 3.4 11.1l7.2 2.2 2.2 7.2 7.6-16.7Z"/>',
  refresh: '<path d="M20.2 11.2A8.2 8.2 0 0 0 5.7 6.8L4 8.6"/><path d="M4 3.8v4.8h4.8"/><path d="M3.8 12.8a8.2 8.2 0 0 0 14.5 4.4l1.7-1.8"/><path d="M20 20.2v-4.8h-4.8"/>',
  bell: '<path d="M6.4 9.4a5.6 5.6 0 0 1 11.2 0c0 4.6 1.9 5.7 1.9 5.7H4.5s1.9-1.1 1.9-5.7Z"/><path d="M10 18.8a2.2 2.2 0 0 0 4 0"/>',
  settings: '<path d="M4 7h9.4M17.2 7H20"/><circle cx="15.3" cy="7" r="2.1"/><path d="M4 17h2.8M10.6 17H20"/><circle cx="8.7" cy="17" r="2.1"/>',
  chevronRight: '<path d="m9 5 7 7-7 7"/>',
  chevronLeft: '<path d="m15 5-7 7 7 7"/>',
  chevronDown: '<path d="m5 9 7 7 7-7"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  check: '<path d="m5 12.6 4.5 4.5L19 7.4"/>',
  alert: '<path d="M12 3.6 2.7 19.8h18.6L12 3.6Z"/><path d="M12 9.4v4.8"/><circle cx="12" cy="17" r=".95" fill="currentColor" stroke="none"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 10.8v5.4"/><circle cx="12" cy="7.5" r=".95" fill="currentColor" stroke="none"/>',
  clock: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.3V12l3.1 2"/>',
  route: '<circle cx="6" cy="6" r="2.2"/><circle cx="18" cy="18" r="2.2"/><path d="M8.4 6h4.4a3 3 0 0 1 0 6h-2a3 3 0 0 0 0 6h4.8"/>',
  receipt: '<path d="M6 3h12v18l-3-1.9-3 1.9-3-1.9L6 21V3Z"/><path d="M9 8h6M9 12h6"/>',
  history: '<path d="M3.6 12a8.4 8.4 0 1 0 2.4-5.9L3.6 8.5"/><path d="M3.6 4v4.5H8"/><path d="M12 8v4.4l3 1.8"/>',
  download: '<path d="M12 3.8v11"/><path d="m7.4 10.6 4.6 4.6 4.6-4.6"/><path d="M4.4 19.8h15.2"/>',
  copy: '<rect x="8.2" y="8.2" width="11" height="11" rx="2.4"/><path d="M16 8.2V6.4A2.4 2.4 0 0 0 13.6 4H6.4A2.4 2.4 0 0 0 4 6.4v7.2a2.4 2.4 0 0 0 2.4 2.4h1.8"/>',
  external: '<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M18.4 13.2V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7.6a2 2 0 0 1 2-2h4.8"/>',
  sparkles: '<path d="m11 3.6 1.8 4.4 4.4 1.8-4.4 1.8L11 16l-1.8-4.4L4.8 9.8l4.4-1.8L11 3.6Z"/><path d="m18.8 14.8.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1Z"/>',
  leaf: '<path d="M20.2 3.8C10 3.8 4 8.8 4 16c0 2 .7 3.4.7 3.4S9 20.2 12.2 17c3.8-3.8 8-13.2 8-13.2Z"/><path d="M4.8 19.2C8 14 11.6 10.2 16.2 7.4"/>',
  power: '<path d="M12 3.4v8.4"/><path d="M7 6.6a7.8 7.8 0 1 0 10 0"/>',
  signal: '<path d="M4 18.4v-2.8M9.3 18.4v-6M14.7 18.4V8.8M20 18.4V5.2"/>',
  phone: '<rect x="6.6" y="2.6" width="10.8" height="18.8" rx="2.6"/><path d="M10.4 18.6h3.2"/>',
  code: '<path d="m8.4 7-5 5 5 5M15.6 7l5 5-5 5M13.6 4.4l-3.2 15.2"/>',
  file: '<path d="M6.2 3.2h8l4 4v13.6H6.2V3.2Z"/><path d="M14.2 3.2v4h4"/><path d="M9.2 12.4h5.6M9.2 16h5.6"/>',
  cloud: '<path d="M7 18.6a4.6 4.6 0 0 1-.6-9.16A5.6 5.6 0 0 1 17.6 8.8 4.1 4.1 0 0 1 17.2 18.6H7Z"/>',
  database: '<ellipse cx="12" cy="5.6" rx="7.6" ry="3"/><path d="M4.4 5.6v6.1c0 1.7 3.4 3 7.6 3s7.6-1.3 7.6-3V5.6"/><path d="M4.4 11.7v6.1c0 1.7 3.4 3 7.6 3s7.6-1.3 7.6-3v-6.1"/>',
  door: '<path d="M6.2 21V5.4L17.8 3v18"/><path d="M4.2 21h15.6"/><circle cx="14.6" cy="12" r=".95" fill="currentColor" stroke="none"/>',
  arrowRight: '<path d="M4 12h15.6"/><path d="m13.8 6 6 6-6 6"/>',
  arrowUpRight: '<path d="M7 17 17 7"/><path d="M8 7h9v9"/>',
  play: '<path d="M8.2 5.4 18.6 12 8.2 18.6V5.4Z" fill="currentColor" stroke="none"/>',
  stop: '<rect x="6.4" y="6.4" width="11.2" height="11.2" rx="2" fill="currentColor" stroke="none"/>',
  parking: '<rect x="3.6" y="3.6" width="16.8" height="16.8" rx="4.4"/><path d="M9.6 17V7.4h3.2a3 3 0 0 1 0 6H9.6"/>',
  wifi: '<path d="M3.6 9.2a12.6 12.6 0 0 1 16.8 0"/><path d="M6.8 12.6a8 8 0 0 1 10.4 0"/><path d="M10 16a3.4 3.4 0 0 1 4 0"/><circle cx="12" cy="19" r="1" fill="currentColor" stroke="none"/>',
  key: '<circle cx="8" cy="15.6" r="4.2"/><path d="m11 12.6 8.2-8.2"/><path d="m16.4 7.2 2.4 2.4"/><path d="m13.8 9.8 2 2"/>',
  undo: '<path d="M4 9h9.2a5.8 5.8 0 0 1 0 11.6H8"/><path d="M8 4.6 3.6 9 8 13.4"/>',
  camera: '<path d="M4 8.4h3l1.4-2.2h7.2L17 8.4h3v10.8H4V8.4Z"/><circle cx="12" cy="13.6" r="3.2"/>',
  trash: '<path d="M4.4 6.8h15.2"/><path d="M9.2 6.8V4.6h5.6v2.2"/><path d="m6.6 6.8.8 13a1.4 1.4 0 0 0 1.4 1.3h6.4a1.4 1.4 0 0 0 1.4-1.3l.8-13"/><path d="M10.2 10.6v6M13.8 10.6v6"/>',
};

export const ICON_NAMES = Object.keys(P);

export function icon(name, size = 24, cls = '') {
  const body = P[name] || P.info;
  return `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}

export function brandMark(size = 38) {
  return `<svg class="brand-mark-svg" width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="bmA" x1="12" y1="36" x2="36" y2="10" gradientUnits="userSpaceOnUse">
        <stop stop-color="#2FE8C4"/><stop offset=".55" stop-color="#6BFFE2"/><stop offset="1" stop-color="#D7FFF7"/>
      </linearGradient>
      <linearGradient id="bmBg" x1="4" y1="2" x2="44" y2="46" gradientUnits="userSpaceOnUse">
        <stop stop-color="#122529"/><stop offset="1" stop-color="#080E13"/>
      </linearGradient>
    </defs>
    <rect x="1" y="1" width="46" height="46" rx="14" fill="url(#bmBg)" stroke="rgba(255,255,255,.14)"/>
    <path d="M13.6 34.6 24 12.6l10.4 22" stroke="url(#bmA)" stroke-width="3.7" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M18.9 27.4h10.2" stroke="url(#bmA)" stroke-width="3.7" stroke-linecap="round"/>
    <circle cx="35.2" cy="12.1" r="2.1" fill="#6BFFE2"/>
    <path d="M35.2 8.2v1.6M35.2 14.4v1.6M31.3 12.1h1.6M37.5 12.1h1.6" stroke="#6BFFE2" stroke-width="1" stroke-linecap="round" opacity=".8"/>
  </svg>`;
}
