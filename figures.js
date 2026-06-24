/* ============================================================
 * 原创立绘渲染器（兜底视觉）
 * 每个世界一套电影海报风 SVG 人物剪影 + 氛围光
 * 返回 SVG 字符串，可直接插入 DOM，也可转 Canvas 用于截图
 * ============================================================ */

// 通用：氛围光晕 + 地面光环 + 角色剪影。用 accent 着色。
function figureWrap(inner, accent, accent2) {
  return `
  <svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg" class="figure-svg">
    <defs>
      <radialGradient id="halo" cx="50%" cy="38%" r="60%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.55"/>
        <stop offset="45%" stop-color="${accent}" stop-opacity="0.18"/>
        <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="bodyG" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${accent2}"/>
        <stop offset="100%" stop-color="#0a0a14"/>
      </linearGradient>
      <linearGradient id="rim" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0"/>
        <stop offset="50%" stop-color="${accent}" stop-opacity="0.9"/>
        <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
      </linearGradient>
      <filter id="soft"><feGaussianBlur stdDeviation="1.1"/></filter>
    </defs>
    <rect width="300" height="400" fill="url(#halo)"/>
    <ellipse cx="150" cy="372" rx="92" ry="16" fill="${accent}" opacity="0.25" filter="url(#soft)"/>
    <ellipse cx="150" cy="372" rx="58" ry="9" fill="${accent}" opacity="0.4"/>
    ${inner}
  </svg>`;
}

// 头 + 身体基础（各世界差异化服饰）
function head(cx, cy, r, skin) {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${skin || '#e8c9a8'}"/>`;
}

const FIGURES = {
  // 古代文官：长袍 + 官帽 + 卷轴
  court(a, a2) {
    return figureWrap(`
      <path d="M150 150 L196 360 Q150 372 104 360 Z" fill="url(#bodyG)" stroke="${a}" stroke-width="1.5"/>
      <path d="M150 150 L172 360 L128 360 Z" fill="${a}" opacity="0.18"/>
      ${head(150, 116, 30, '#ecd0ad')}
      <rect x="118" y="86" width="64" height="20" rx="4" fill="${a2}"/>
      <rect x="110" y="100" width="80" height="10" rx="5" fill="${a}"/>
      <rect x="92" y="200" width="14" height="120" rx="6" fill="${a}" opacity="0.85"/>
      <path d="M124 150 L176 150 L168 200 L132 200 Z" fill="${a}" opacity="0.3"/>
      <path d="M150 150 L150 360" stroke="${a}" stroke-width="1" opacity="0.4"/>
    `, a, a2);
  },
  // 异世界浪客：风衣 + 兜帽 + 长剑
  ranger(a, a2) {
    return figureWrap(`
      <path d="M150 152 L200 365 Q150 372 100 365 Z" fill="url(#bodyG)" stroke="${a}" stroke-width="1.5"/>
      <path d="M118 152 Q150 130 182 152 L188 250 L112 250 Z" fill="${a2}"/>
      ${head(150, 120, 27, '#e2bfa0')}
      <path d="M120 110 Q150 78 180 110 L176 134 Q150 120 124 134 Z" fill="${a}" opacity="0.9"/>
      <line x1="196" y1="180" x2="210" y2="360" stroke="${a}" stroke-width="5" stroke-linecap="round"/>
      <line x1="190" y1="210" x2="208" y2="210" stroke="${a}" stroke-width="4"/>
      <path d="M150 152 L150 365" stroke="${a}" stroke-width="1" opacity="0.35"/>
    `, a, a2);
  },
  // 赛博调律师：硬朗外套 + 发光面罩 + 终端
  cyber(a, a2) {
    return figureWrap(`
      <path d="M150 150 L194 360 L106 360 Z" fill="url(#bodyG)" stroke="${a}" stroke-width="1.5"/>
      <path d="M150 150 L150 360" stroke="${a}" stroke-width="2" opacity="0.7"/>
      ${head(150, 116, 27, '#dcc2a8')}
      <rect x="124" y="106" width="52" height="16" rx="3" fill="${a}" opacity="0.85"/>
      <rect x="128" y="110" width="44" height="8" rx="2" fill="#0a0a14"/>
      <circle cx="150" cy="220" r="10" fill="${a}" opacity="0.9"/>
      <circle cx="150" cy="220" r="18" fill="none" stroke="${a}" stroke-width="1.5" opacity="0.5"/>
      <rect x="186" y="250" width="22" height="34" rx="3" fill="${a2}" stroke="${a}" stroke-width="1"/>
      <line x1="190" y1="258" x2="204" y2="258" stroke="${a}" stroke-width="1.5"/>
      <line x1="190" y1="266" x2="204" y2="266" stroke="${a}" stroke-width="1.5"/>
    `, a, a2);
  },
  // 民国名角：旗袍/长衫 + 折扇 + 鬓发
  opera(a, a2) {
    return figureWrap(`
      <path d="M150 156 L182 360 Q150 372 118 360 Z" fill="url(#bodyG)" stroke="${a}" stroke-width="1.5"/>
      ${head(150, 122, 26, '#f0d2b4')}
      <path d="M124 118 Q150 96 176 118 L172 140 Q150 128 128 140 Z" fill="#1a1320"/>
      <path d="M126 122 Q120 150 132 168" stroke="#1a1320" stroke-width="6" fill="none"/>
      <path d="M174 122 Q180 150 168 168" stroke="#1a1320" stroke-width="6" fill="none"/>
      <path d="M150 156 Q150 250 150 360" stroke="${a}" stroke-width="1" opacity="0.4"/>
      <g transform="rotate(-24 196 248)">
        <path d="M196 220 L226 248 L196 276 Z" fill="${a}" opacity="0.85"/>
        <line x1="196" y1="220" x2="196" y2="276" stroke="${a2}" stroke-width="2"/>
      </g>
      <circle cx="150" cy="190" r="4" fill="${a}"/>
    `, a, a2);
  },
  // 北境守门将：铠甲 + 披风 + 长戟
  guard(a, a2) {
    return figureWrap(`
      <path d="M118 360 L118 200 Q150 178 182 200 L182 360 Z" fill="url(#bodyG)" stroke="${a}" stroke-width="1.5"/>
      <path d="M182 175 L210 360 L182 360 Z" fill="${a}" opacity="0.22"/>
      ${head(150, 120, 26, '#dcc0a4')}
      <path d="M122 108 Q150 84 178 108 L178 132 L122 132 Z" fill="${a2}" stroke="${a}" stroke-width="1.5"/>
      <rect x="124" y="210" width="52" height="10" rx="3" fill="${a}" opacity="0.7"/>
      <rect x="124" y="232" width="52" height="10" rx="3" fill="${a}" opacity="0.55"/>
      <rect x="124" y="254" width="52" height="10" rx="3" fill="${a}" opacity="0.4"/>
      <line x1="98" y1="150" x2="98" y2="360" stroke="${a}" stroke-width="5" stroke-linecap="round"/>
      <path d="M88 150 L108 150 L98 128 Z" fill="${a}"/>
    `, a, a2);
  },
  // 游方医者：布袍 + 药篓 + 草叶
  healer(a, a2) {
    return figureWrap(`
      <path d="M150 154 L188 360 Q150 372 112 360 Z" fill="url(#bodyG)" stroke="${a}" stroke-width="1.5"/>
      ${head(150, 120, 26, '#ecd0ad')}
      <path d="M124 110 Q150 92 176 110 L172 130 Q150 120 128 130 Z" fill="${a2}"/>
      <path d="M150 154 Q150 250 150 360" stroke="${a}" stroke-width="1" opacity="0.4"/>
      <ellipse cx="190" cy="280" rx="20" ry="26" fill="${a2}" stroke="${a}" stroke-width="1.5"/>
      <path d="M190 256 Q182 232 196 222" stroke="${a}" stroke-width="3" fill="none"/>
      <path d="M196 222 Q204 228 200 240" fill="${a}" opacity="0.8"/>
      <circle cx="150" cy="200" r="6" fill="${a}" opacity="0.7"/>
      <path d="M120 200 Q110 220 120 240" stroke="${a}" stroke-width="2.5" fill="none" opacity="0.7"/>
    `, a, a2);
  },
  // 远航船长：大衣 + 船长帽 + 罗盘
  captain(a, a2) {
    return figureWrap(`
      <path d="M150 152 L196 360 Q150 372 104 360 Z" fill="url(#bodyG)" stroke="${a}" stroke-width="1.5"/>
      <path d="M150 152 L150 360" stroke="${a}" stroke-width="1.5" opacity="0.5"/>
      ${head(150, 118, 27, '#e6c4a2')}
      <path d="M118 100 L182 100 L178 110 L122 110 Z" fill="${a2}"/>
      <rect x="120" y="92" width="60" height="12" rx="4" fill="${a}"/>
      <circle cx="150" cy="98" r="5" fill="#0a0a14"/>
      <circle cx="150" cy="240" r="22" fill="none" stroke="${a}" stroke-width="2.5"/>
      <path d="M150 222 L156 240 L150 258 L144 240 Z" fill="${a}"/>
      <circle cx="124" cy="200" r="5" fill="${a}"/><circle cx="176" cy="200" r="5" fill="${a}"/>
      <circle cx="124" cy="230" r="5" fill="${a}"/><circle cx="176" cy="230" r="5" fill="${a}"/>
    `, a, a2);
  },
  // 虚空行者（稀有）：飘浮长袍 + 破碎光环 + 双色辉光
  void(a, a2) {
    return figureWrap(`
      <g opacity="0.9">
        <circle cx="150" cy="120" r="52" fill="none" stroke="${a}" stroke-width="1.5" opacity="0.5"/>
        <circle cx="150" cy="120" r="68" fill="none" stroke="#fff" stroke-width="0.8" opacity="0.3" stroke-dasharray="6 10"/>
      </g>
      <path d="M150 150 L194 350 Q150 366 106 350 Z" fill="url(#bodyG)" stroke="${a}" stroke-width="1.5"/>
      <path d="M150 150 L150 350" stroke="#fff" stroke-width="1" opacity="0.5"/>
      ${head(150, 118, 28, '#efe0ff')}
      <path d="M120 104 Q150 80 180 104 L176 128 Q150 116 124 128 Z" fill="${a2}"/>
      <circle cx="140" cy="118" r="3" fill="${a}"/><circle cx="160" cy="118" r="3" fill="${a}"/>
      <g stroke="${a}" stroke-width="1.2" opacity="0.8">
        <line x1="80" y1="200" x2="100" y2="210"/>
        <line x1="220" y1="200" x2="200" y2="210"/>
        <line x1="92" y1="300" x2="110" y2="295"/>
        <line x1="208" y1="300" x2="190" y2="295"/>
      </g>
      <circle cx="150" cy="230" r="9" fill="#fff" opacity="0.9"/>
      <circle cx="150" cy="230" r="20" fill="none" stroke="${a}" stroke-width="1.5" opacity="0.6"/>
    `, a, a2);
  }
};

function renderFigure(key, accent, accent2) {
  const fn = FIGURES[key] || FIGURES.ranger;
  return fn(accent, accent2);
}

window.Figures = { renderFigure };
