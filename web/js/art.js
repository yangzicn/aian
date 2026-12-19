// 自绘车辆与地图插画（纯 SVG，无外部图片依赖）。
import { icon } from './icons.js';

let uid = 0;
const nextId = (p) => `${p}${++uid}`;

// ── 车辆侧视图：AION RT 风格溜背轿车 ──────────────────────────────
export function carSvg({ className = '', plate = '' } = {}) {
  const u = nextId('car');
  return `<svg class="car-art ${className}" viewBox="0 0 520 220" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="AION RT 车辆示意图">
    <defs>
      <linearGradient id="${u}shadow" x1="260" y1="188" x2="260" y2="210" gradientUnits="userSpaceOnUse">
        <stop stop-color="#000" stop-opacity=".72"/><stop offset="1" stop-color="#000" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="${u}under" cx=".5" cy=".5" r=".5">
        <stop stop-color="#45F3CE" stop-opacity=".34"/><stop offset="1" stop-color="#45F3CE" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${u}body" x1="260" y1="42" x2="260" y2="170" gradientUnits="userSpaceOnUse">
        <stop stop-color="#F2F8FA"/><stop offset=".22" stop-color="#D4DFE4"/><stop offset=".48" stop-color="#9DACB6"/><stop offset=".72" stop-color="#586672"/><stop offset=".9" stop-color="#2F3A43"/><stop offset="1" stop-color="#1B232B"/>
      </linearGradient>
      <linearGradient id="${u}bodySide" x1="40" y1="100" x2="490" y2="150" gradientUnits="userSpaceOnUse">
        <stop stop-color="#fff" stop-opacity=".38"/><stop offset=".35" stop-color="#fff" stop-opacity=".06"/><stop offset=".7" stop-color="#45F3CE" stop-opacity=".14"/><stop offset="1" stop-color="#fff" stop-opacity=".16"/>
      </linearGradient>
      <linearGradient id="${u}glass" x1="260" y1="44" x2="260" y2="98" gradientUnits="userSpaceOnUse">
        <stop stop-color="#31444D"/><stop offset=".55" stop-color="#18252C"/><stop offset="1" stop-color="#0A1116"/>
      </linearGradient>
      <linearGradient id="${u}rim" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="#E7EEF1"/><stop offset=".55" stop-color="#9AA8B1"/><stop offset="1" stop-color="#59656E"/>
      </linearGradient>
      <linearGradient id="${u}head" x1="48" y1="108" x2="120" y2="104" gradientUnits="userSpaceOnUse">
        <stop stop-color="#EFFFFC"/><stop offset=".55" stop-color="#B8FFF4"/><stop offset="1" stop-color="#69E8FF"/>
      </linearGradient>
      <radialGradient id="${u}tailGlow" cx=".5" cy=".5" r=".5">
        <stop stop-color="#FF5A5A" stop-opacity=".85"/><stop offset="1" stop-color="#FF5A5A" stop-opacity="0"/>
      </radialGradient>
      <filter id="${u}glow" x="-60%" y="-200%" width="220%" height="500%">
        <feGaussianBlur stdDeviation="3.2"/>
      </filter>
      <filter id="${u}soft" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="1.2"/>
      </filter>
    </defs>

    <!-- 地面阴影与环境光 -->
    <ellipse cx="260" cy="196" rx="208" ry="15" fill="url(#${u}shadow)"/>
    <ellipse cx="260" cy="190" rx="168" ry="17" fill="url(#${u}under)"/>

    <!-- 车身 -->
    <path d="M42 136
      C46 119 68 109 100 103
      L132 97
      C152 93 170 83 188 67
      L204 53
      C216 45 234 42 254 42
      L318 42
      C348 42 376 49 400 65
      L446 93
      C468 95 484 101 490 111
      C496 121 496 135 492 147
      L487 157
      C479 165 463 168 445 168
      L438 168 L438 158
      A38 38 0 0 0 362 158
      L164 158
      A38 38 0 0 0 88 158
      L62 158
      C50 158 42 150 40 140 Z"
      fill="url(#${u}body)" stroke="rgba(255,255,255,.22)" stroke-width=".9"/>
    <path d="M42 136 C46 119 68 109 100 103 L132 97 C152 93 170 83 188 67 L204 53 C216 45 234 42 254 42 L318 42 C348 42 376 49 400 65 L446 93 C468 95 484 101 490 111 C496 121 496 135 492 147 L487 157 C479 165 463 168 445 168 L438 168 L438 158 A38 38 0 0 0 362 158 L164 158 A38 38 0 0 0 88 158 L62 158 C50 158 42 150 40 140 Z" fill="url(#${u}bodySide)"/>

    <!-- 车顶高光与腰线 -->
    <path d="M208 52 C240 43 310 41 360 53" stroke="rgba(255,255,255,.6)" stroke-width="1.3" stroke-linecap="round" filter="url(#${u}soft)"/>
    <path d="M150 96 L420 94" stroke="rgba(255,255,255,.34)" stroke-width=".9"/>
    <path d="M164 154 C250 161 340 160 432 151" stroke="rgba(69,243,206,.5)" stroke-width="2" stroke-linecap="round" filter="url(#${u}soft)"/>
    <path d="M72 151 C120 160 180 164 240 164" stroke="rgba(255,255,255,.12)" stroke-width="1" stroke-linecap="round"/>

    <!-- 车窗与立柱 -->
    <path d="M158 95 L200 60 C212 51 228 47 248 46 L318 46 C342 47 364 53 382 65 L418 92 L418 95 Z" fill="url(#${u}glass)" stroke="rgba(255,255,255,.2)" stroke-width=".9"/>
    <path d="M204 62 C220 54 238 51 256 50 L300 50 L292 91 L196 93 Z" fill="rgba(255,255,255,.055)"/>
    <path d="M240 48 300 49 L292 93 234 94 Z" fill="rgba(255,255,255,.035)"/>
    <path d="M300 46 L309 47 L300 95 L291 95 Z" fill="#0B1116" opacity=".9"/>
    <path d="M392 70 L406 80 L390 92 L380 91 Z" fill="rgba(255,255,255,.06)"/>
    <path d="M214 59 L202 78" stroke="rgba(255,255,255,.22)" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M344 48 L332 72" stroke="rgba(255,255,255,.14)" stroke-width="1.2" stroke-linecap="round"/>

    <!-- 后视镜 -->
    <path d="M174 91 C173 84 180 80 191 81 L197 86 L193 92 Z" fill="#1B242B" stroke="rgba(255,255,255,.22)" stroke-width=".7"/>
    <path d="M176 90 C183 86 190 85 196 86" stroke="rgba(255,255,255,.28)" stroke-width=".8"/>

    <!-- 门缝与隐藏式门把手 -->
    <path d="M306 96 C304 118 304 140 300 158" stroke="rgba(0,0,0,.32)" stroke-width="1.2"/>
    <path d="M190 97 C186 116 188 140 194 158" stroke="rgba(0,0,0,.22)" stroke-width="1.1"/>
    <rect x="248" y="110" width="27" height="5.6" rx="2.8" fill="#0E1419" stroke="rgba(255,255,255,.18)" stroke-width=".6"/>
    <rect x="344" y="108.6" width="27" height="5.6" rx="2.8" fill="#0E1419" stroke="rgba(255,255,255,.18)" stroke-width=".6"/>
    <path d="M254 112.8h14" stroke="rgba(255,255,255,.28)" stroke-width=".7" stroke-linecap="round"/>

    <!-- 前灯组：贯穿式日行灯 -->
    <path d="M50 109 C68 103 92 100 118 101 L123 105 C100 104 72 107 52 114 Z" fill="url(#${u}head)"/>
    <path d="M46 112 C66 105 92 102 118 103" stroke="#DFFFF9" stroke-width="2.8" stroke-linecap="round" filter="url(#${u}glow)" opacity=".95"/>
    <path d="M50 123 C60 119 72 116 86 114" stroke="#9FE8FF" stroke-width="2" stroke-linecap="round" opacity=".55"/>
    <path d="M46 135 C56 131 68 128 82 127" stroke="rgba(0,0,0,.3)" stroke-width="2" stroke-linecap="round"/>

    <!-- 尾灯组 -->
    <ellipse cx="474" cy="105" rx="30" ry="13" fill="url(#${u}tailGlow)"/>
    <path d="M452 96 L486 101 L491 110 L462 108 Z" fill="#FF5A5A"/>
    <path d="M458 101 L488 105" stroke="#FFD2D2" stroke-width="1.6" stroke-linecap="round" filter="url(#${u}soft)"/>
    <path d="M462 112 L487 114" stroke="rgba(255,90,90,.55)" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M446 151 C462 155 476 153 486 146" stroke="rgba(0,0,0,.35)" stroke-width="2" stroke-linecap="round"/>

    <!-- 轮拱高光 -->
    <path d="M440 158 A40 40 0 0 0 360 158" stroke="rgba(255,255,255,.26)" stroke-width="1.2" fill="none"/>
    <path d="M166 158 A40 40 0 0 0 86 158" stroke="rgba(255,255,255,.26)" stroke-width="1.2" fill="none"/>

    <!-- 车轮 -->
    ${wheel(u, 126, 158)}
    ${wheel(u, 400, 158)}

    <!-- 充电口盖 -->
    <circle cx="444" cy="120" r="6.6" fill="none" stroke="rgba(0,0,0,.3)" stroke-width="1.2"/>
    <path d="M444 117.4v5.2" stroke="rgba(0,0,0,.3)" stroke-width="1" stroke-linecap="round"/>

    <!-- 前唇 / 侧裙 -->
    <path d="M38 146 C52 154 66 157 86 158 L100 160 L96 167 C72 165 50 160 38 153 Z" fill="#0D1217" opacity=".85"/>
    <path d="M168 160 L360 160" stroke="rgba(0,0,0,.36)" stroke-width="2.4"/>
  </svg>`;
}

function wheel(u, cx, cy) {
  const spokes = [0, 72, 144, 216, 288]
    .map((a) => `<path d="M0 -19V-7.2" transform="rotate(${a})" stroke="#E8F0F2" stroke-width="3.2" stroke-linecap="round" opacity=".82"/>`)
    .join('');
  return `<g transform="translate(${cx} ${cy})">
    <circle r="35.5" fill="#070A0D"/>
    <circle r="35.5" fill="none" stroke="#1B2329" stroke-width="2.2"/>
    <circle r="29" fill="none" stroke="#11171C" stroke-width="2.2"/>
    <circle r="23.4" fill="url(#${u}rim)" stroke="#3B464E" stroke-width="1.2"/>
    <circle r="19.5" fill="none" stroke="rgba(20,28,34,.55)" stroke-width="1"/>
    ${spokes}
    <circle r="7" fill="#0B1115" stroke="#87949D" stroke-width="1.2"/>
    <circle r="2.4" fill="#45F3CE"/>
    <path d="M24 13 A27 27 0 0 1 31 0" stroke="#45F3CE" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>
  </g>`;
}

// 小号车图（我的页/车辆卡）
export function carMiniSvg() {
  return carSvg({ className: 'car-art--mini' });
}

// ── 深色风格化地图（珠江新城示意，非真实地图瓦片） ──────────────
export function mapSvg({ large = false } = {}) {
  const u = nextId('map');
  return `<svg class="map-svg ${large ? 'map-svg--large' : ''}" viewBox="0 0 360 230" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="车辆位置示意地图">
    <defs>
      <linearGradient id="${u}bg" x1="0" y1="0" x2="360" y2="230" gradientUnits="userSpaceOnUse">
        <stop stop-color="#0C191C"/><stop offset="1" stop-color="#081114"/>
      </linearGradient>
      <linearGradient id="${u}water" x1="0" y1="150" x2="360" y2="230" gradientUnits="userSpaceOnUse">
        <stop stop-color="#0A2A33"/><stop offset="1" stop-color="#071C24"/>
      </linearGradient>
      <radialGradient id="${u}spot" cx=".5" cy=".5" r=".5">
        <stop stop-color="#45F3CE" stop-opacity=".18"/><stop offset="1" stop-color="#45F3CE" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="360" height="230" fill="url(#${u}bg)"/>

    <!-- 街区 -->
    <g fill="#0F1D20" stroke="rgba(255,255,255,.035)" stroke-width=".6">
      <rect x="18" y="14" width="72" height="42" rx="6"/>
      <rect x="102" y="12" width="76" height="38" rx="6"/>
      <rect x="200" y="16" width="46" height="34" rx="6"/>
      <rect x="278" y="10" width="64" height="46" rx="6"/>
      <rect x="18" y="72" width="52" height="32" rx="6"/>
      <rect x="88" y="68" width="60" height="38" rx="6"/>
      <rect x="174" y="72" width="62" height="26" rx="6"/>
      <rect x="270" y="74" width="72" height="30" rx="6"/>
      <rect x="18" y="122" width="66" height="18" rx="5"/>
      <rect x="100" y="126" width="54" height="16" rx="5"/>
      <rect x="176" y="122" width="54" height="18" rx="5"/>
      <rect x="258" y="124" width="80" height="18" rx="5"/>
      <rect x="24" y="168" width="50" height="20" rx="5" fill="#0C171A"/>
      <rect x="96" y="160" width="56" height="14" rx="5" fill="#0C171A"/>
    </g>

    <!-- 公园 -->
    <rect x="206" y="22" width="90" height="56" rx="12" fill="#12332B" opacity=".92"/>
    <g fill="#1B4A3D" opacity=".8">
      <circle cx="226" cy="36" r="5"/><circle cx="242" cy="52" r="6"/><circle cx="262" cy="34" r="4.4"/><circle cx="278" cy="58" r="5.2"/><circle cx="286" cy="40" r="3.6"/>
    </g>
    <text x="222" y="71" fill="rgba(180,240,220,.42)" font-size="7.5" font-family="-apple-system, PingFang SC, sans-serif" letter-spacing="1">珠江公园</text>

    <!-- 珠江 -->
    <path d="M-10 184 C70 166 122 176 190 152 C252 130 304 126 380 96 L380 250 L-10 250 Z" fill="url(#${u}water)"/>
    <path d="M-10 184 C70 166 122 176 190 152 C252 130 304 126 380 96" stroke="rgba(103,221,221,.2)" stroke-width="1.2" fill="none"/>
    <path d="M28 202 C100 190 150 196 210 178" stroke="rgba(120,230,230,.08)" stroke-width="8" stroke-linecap="round" fill="none"/>
    <text x="238" y="194" fill="rgba(160,230,232,.36)" font-size="9" font-family="-apple-system, PingFang SC, sans-serif" letter-spacing="3">珠 江</text>

    <!-- 主干道 -->
    <g fill="none" stroke-linecap="round">
      <path d="M-10 68 C74 76 146 58 214 68 S 324 62 380 72" stroke="#1C3034" stroke-width="8"/>
      <path d="M-10 68 C74 76 146 58 214 68 S 324 62 380 72" stroke="rgba(255,255,255,.12)" stroke-width=".8" stroke-dasharray="5 7"/>
      <path d="M-10 118 C80 112 152 122 220 112 S 330 118 380 108" stroke="#16282C" stroke-width="5"/>
      <path d="M114 -10 C120 62 108 132 128 240" stroke="#1C3034" stroke-width="7"/>
      <path d="M114 -10 C120 62 108 132 128 240" stroke="rgba(255,255,255,.1)" stroke-width=".8" stroke-dasharray="5 7"/>
      <path d="M240 -10 C230 60 246 140 232 240" stroke="#16282C" stroke-width="5"/>
      <path d="M308 -10 C288 60 326 140 366 240" stroke="#142529" stroke-width="4"/>
      <path d="M-10 95 C80 88 154 96 220 92 S 320 96 380 86" stroke="#122326" stroke-width="3"/>
    </g>

    <!-- 建筑高亮 -->
    <g fill="rgba(69,243,206,.07)" stroke="rgba(69,243,206,.12)" stroke-width=".6">
      <rect x="182" y="28" width="16" height="18" rx="2.5"/>
      <rect x="38" y="80" width="14" height="16" rx="2.5"/>
      <rect x="58" y="90" width="10" height="10" rx="2"/>
      <rect x="150" y="70" width="12" height="24" rx="2.5"/>
    </g>

    <!-- 文字标注 -->
    <g font-family="-apple-system, PingFang SC, sans-serif" fill="rgba(224,242,240,.38)">
      <text x="38" y="152" font-size="9" letter-spacing="2">珠江新城</text>
      <text x="56" y="62" font-size="8" letter-spacing="1.5">花城大道</text>
      <text x="250" y="110" font-size="7.5" letter-spacing="1">花城东路</text>
      <text x="128" y="218" font-size="7.5" letter-spacing="1" transform="rotate(-3 128 218)">广州大道</text>
      <text x="30" y="42" font-size="7.5" letter-spacing="1">华夏路</text>
      <text x="272" y="150" font-size="7.5" letter-spacing="1" fill="rgba(224,242,240,.26)">猎德大道</text>
    </g>

    <!-- 定位光晕 -->
    <circle cx="212" cy="112" r="58" fill="url(#${u}spot)"/>
    <circle cx="212" cy="112" r="26" fill="none" stroke="rgba(69,243,206,.24)" stroke-width="1" class="map-ring map-ring--1"/>
    <circle cx="212" cy="112" r="22" fill="none" stroke="rgba(69,243,206,.34)" stroke-width="1" class="map-ring map-ring--2"/>
    <circle cx="212" cy="112" r="18" fill="#0A171A" stroke="#45F3CE" stroke-width="1.7"/>
    <circle cx="212" cy="112" r="13.6" fill="rgba(69,243,206,.14)"/>
    ${icon('car', 17).replace('<svg ', '<svg x="203.5" y="103.5" width="17" height="17" color="#C9FFF4" ')}
    <path d="M212 84 L212 92" stroke="rgba(69,243,206,.7)" stroke-width="1.4" stroke-linecap="round"/>
    <g transform="translate(192 72)">
      <rect x="0" y="0" width="40" height="17" rx="8.5" fill="rgba(8,20,22,.9)" stroke="rgba(69,243,206,.35)" stroke-width=".8"/>
      <circle cx="10" cy="8.5" r="2.2" fill="#45F3CE"/>
      <text x="16" y="11.3" fill="#DFFFF8" font-size="7.5" font-family="-apple-system, PingFang SC, sans-serif" font-weight="600" letter-spacing=".3">AION RT</text>
    </g>
  </svg>`;
}

// 顶部俯视小车（胎压卡片装饰）
export function carTopSvg() {
  return `<svg class="car-top-art" viewBox="0 0 80 140" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect x="16" y="8" width="48" height="124" rx="22" fill="rgba(69,243,206,.06)" stroke="rgba(69,243,206,.32)" stroke-width="1.2"/>
    <path d="M22 38 C26 28 32 24 40 24 C48 24 54 28 58 38 L60 54 L20 54 Z" fill="rgba(69,243,206,.12)" stroke="rgba(69,243,206,.4)" stroke-width=".9"/>
    <path d="M20 86 L60 86 L58 104 C54 114 48 118 40 118 C32 118 26 114 22 104 Z" fill="rgba(69,243,206,.08)" stroke="rgba(69,243,206,.34)" stroke-width=".9"/>
    <rect x="25" y="56" width="30" height="28" rx="7" fill="rgba(255,255,255,.04)" stroke="rgba(255,255,255,.12)" stroke-width=".7"/>
    <path d="M12 42 C8 46 8 52 10 56 L15 54 L15 44 Z" fill="rgba(69,243,206,.38)"/>
    <path d="M68 42 C72 46 72 52 70 56 L65 54 L65 44 Z" fill="rgba(69,243,206,.38)"/>
    <circle cx="40" cy="70" r="2" fill="#45F3CE" opacity=".8"/>
  </svg>`;
}
