/**
 * KMLS New Year Gachapon — Multi-Theme Custom Flat-Gradient SVG & 4-Tier Web Audio Engine
 * Standard: Flat Gradient (NO BOX SHADOWS), Pink & Complementary Pastel Palette, Crisp Vector Art
 * - 22 Selectable Gachapon Machine Themes (10 Classic/Modern + 12 Thai Zodiacs)
 * - 22 Selectable Cute Capsule Designs (10 Classic/Modern + 12 Thai Zodiacs)
 * - Theme-Harmonized Reveal Capsule & Crest Renderers
 * - 4-Tier Suspense & Celebration Web Audio Synthesizer (Drumroll + Fanfares, Zero External Files)
 */

const GachaponSVG = {
  _uidSeq: 0,

  nextUid(prefix = 'g') {
    this._uidSeq += 1;
    return `${prefix}_${this._uidSeq}`;
  },

  TIERS: {
    grand: {
      key: 'grand',
      label: 'รางวัลใหญ่',
      shortLabel: 'รางวัลใหญ่',
      topColor: '#FF0934',
      bottomColor: '#DAFF8D',
      bandColor: '#FFFFFF',
      strokeColor: '#840017',
      badgeClass: 'tier-badge-grand',
      barClass: 'pink-bar-1',
      cardBg: 'bg-[#FFF0F3] dark:bg-[#281722] border-[#FF0934]'
    },
    special: {
      key: 'special',
      label: 'รางวัลพิเศษ',
      shortLabel: 'รางวัลพิเศษ',
      topColor: '#B28DFF',
      bottomColor: '#FFDCE2',
      bandColor: '#FFFFFF',
      strokeColor: '#840017',
      badgeClass: 'tier-badge-special',
      barClass: 'orchid-bar',
      cardBg: 'bg-[#F8F3FF] dark:bg-[#23192D] border-[#B28DFF]'
    },
    standard: {
      key: 'standard',
      label: 'รางวัลทั่วไป',
      shortLabel: 'รางวัลทั่วไป',
      topColor: '#8DFFB2',
      bottomColor: '#8DDAFF',
      bandColor: '#FFFFFF',
      strokeColor: '#1E1B24',
      badgeClass: 'tier-badge-standard',
      barClass: 'mint-bar',
      cardBg: 'bg-[#F2FFF6] dark:bg-[#13241C] border-[#10B981]'
    },
    bonus: {
      key: 'bonus',
      label: 'ขวัญถุง',
      shortLabel: 'ขวัญถุง',
      topColor: '#FFB28D',
      bottomColor: '#8DFFEB',
      bandColor: '#FFFFFF',
      strokeColor: '#840017',
      badgeClass: 'tier-badge-bonus',
      barClass: 'peach-bar',
      cardBg: 'bg-[#FFF5EE] dark:bg-[#2A1C16] border-[#FFB28D]'
    }
  },

  get MACHINE_STYLES() {
    return (typeof GachaponThemes !== 'undefined' && GachaponThemes.MACHINES) ? GachaponThemes.MACHINES : {};
  },

  get CAPSULE_STYLES() {
    return (typeof GachaponThemes !== 'undefined' && GachaponThemes.CAPSULES) ? GachaponThemes.CAPSULES : {};
  },

  getTier(tierKey) {
    return this.TIERS[tierKey] || this.TIERS.standard;
  },

  getMachineStyle(styleKey) {
    if (typeof GachaponThemes !== 'undefined') return GachaponThemes.getMachine(styleKey);
    return this.MACHINE_STYLES[styleKey] || this.MACHINE_STYLES.sakura_pink;
  },

  getCapsuleStyle(styleKey) {
    if (typeof GachaponThemes !== 'undefined') return GachaponThemes.getCapsule(styleKey);
    return this.CAPSULE_STYLES[styleKey] || this.CAPSULE_STYLES.classic;
  },

  /**
   * Canonical Flared-Out Royal Crown SVG Artwork (Matches Lucide Crown Flared Silhouette)
   * Centered at (cx, cy) in local coords [-24..24, -17..17] — Crisp Flat Vector, Zero Dots/Shadows
   */
  _renderFlaredCrown(cx, cy, scale = 1, stroke = '#840017', opts = {}) {
    const bodyFill = opts.fill || '#DAFF8D';
    const bandFill = opts.bandFill || '#FF3558';
    const jewelFill = opts.jewelFill || '#FF0934';
    const strokePx = opts.strokePx || 2.2;
    const sw = (strokePx / scale).toFixed(2);
    const innerSw = (Math.max(1.1, strokePx * 0.68) / scale).toFixed(2);
    const showJewel = opts.showJewel !== false;

    return `
      <g transform="translate(${cx}, ${cy}) scale(${scale})">
        <!-- Flared Royal Crown Body (\   / Outward Angle Matching Lucide Crown Icon) -->
        <path d="M-16 8.8L-22.8 -8.2C-23.2 -9.3 -21.9 -10.2 -21 -9.5L-9.6 -0.6C-8.9 0 -7.9 -0.2 -7.5 -1L-0.9 -14.8C-0.5 -15.7 0.5 -15.7 0.9 -14.8L7.5 -1C7.9 -0.2 8.9 0 9.6 -0.6L21 -9.5C21.9 -10.2 23.2 -9.3 22.8 -8.2L16 8.8C15.7 9.6 14.9 10 14.1 10H-14.1C-14.9 10 -15.7 9.6 -16 8.8Z"
          fill="${bodyFill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>
        <!-- Modern Flat Highlight Facet on Center Peak -->
        <path d="M0 -12.6L6.2 0.8L11.5 8.2H-11.5L-6.2 0.8L0 -12.6Z" fill="#FFFFFF" opacity="0.48"/>
        ${showJewel ? `<polygon points="0,-4.4 3.4,1 0,6.4 -3.4,1" fill="${jewelFill}" stroke="${stroke}" stroke-width="${innerSw}" stroke-linejoin="round"/>` : ''}
        <!-- Sleek Rounded Crown Base Band -->
        <rect x="-16.8" y="10.4" width="33.6" height="6.2" rx="3.1" fill="${bandFill}" stroke="${stroke}" stroke-width="${sw}"/>
      </g>
    `;
  },

  /**
   * Canonical Modern Brilliant-Cut Multi-Faceted Crystal Diamond SVG Artwork
   * Centered at (cx, cy) in local coords [-24..24, -16..19] — Sharp Flat Prism Facets, Zero Shadows
   */
  _renderBrilliantDiamond(cx, cy, scale = 1, stroke = '#1E1B24', strokePx = 2.2) {
    const sw = (strokePx / scale).toFixed(2);
    const facetSw = (Math.max(1.0, strokePx * 0.58) / scale).toFixed(2);
    return `
      <g transform="translate(${cx}, ${cy}) scale(${scale})">
        <!-- 6 Distinct Flat Crystal Prism Facets -->
        <polygon points="-14,-15 -8,-4 -24,-4" fill="#D5FFF9"/>
        <polygon points="-14,-15 14,-15 8,-4 -8,-4" fill="#FFFFFF"/>
        <polygon points="14,-15 24,-4 8,-4" fill="#BAE6FD"/>
        <polygon points="-24,-4 -8,-4 0,19" fill="#8DDAFF"/>
        <polygon points="-8,-4 8,-4 0,19" fill="#8DFFEB"/>
        <polygon points="8,-4 24,-4 0,19" fill="#8DA1FF"/>
        <!-- Crisp Internal Facet Lines -->
        <line x1="-23.2" y1="-4" x2="23.2" y2="-4" stroke="${stroke}" stroke-width="${facetSw}" stroke-linecap="round"/>
        <polyline points="-14,-15 -8,-4 0,19 8,-4 14,-15" fill="none" stroke="${stroke}" stroke-width="${facetSw}" stroke-linejoin="round"/>
        <!-- Crisp Specular Shine Across Crown Table -->
        <line x1="-10" y1="-11" x2="5" y2="-11" stroke="#8DFFEB" stroke-width="${(Math.max(1.2, strokePx * 0.72) / scale).toFixed(2)}" stroke-linecap="round" opacity="0.85"/>
        <!-- Outer Razor-Sharp Gem Silhouette -->
        <polygon points="-14,-15 14,-15 24,-4 0,19 -24,-4" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>
      </g>
    `;
  },

  /**
   * Core local-coordinate capsule artwork centered at (0, 0) with radius r = 20
   * Supports all 22 designs: 10 classic/modern + 12 cute Thai Zodiac sticker medallions
   */
  _renderCapsuleCore(t, capsuleStyle = 'classic', r = 20) {
    const sw = r >= 18 ? 2.2 : 2;
    const bandH = r * 0.25;
    const cs = this.getCapsuleStyle(capsuleStyle);

    let ornament = `
      <circle cx="0" cy="0" r="${(r * 0.21).toFixed(1)}" fill="${t.bandColor}" stroke="${t.strokeColor}" stroke-width="1.8"/>
      <circle cx="0" cy="0" r="${(r * 0.08).toFixed(1)}" fill="${t.topColor}"/>
    `;

    let topDecor = '';

    if (cs && cs.zodiacAsset) {
      const imgUrl = GachaponThemes.zodiacUrl(cs.zodiacAsset);
      const medR = +(r * 0.62).toFixed(1);
      const imgS = +(medR * 1.92).toFixed(1);
      const half = +(imgS / 2).toFixed(1);
      const clipId = this.nextUid('zcap');
      ornament = `
        <defs>
          <clipPath id="${clipId}">
            <circle cx="0" cy="0" r="${(medR - 1).toFixed(1)}"/>
          </clipPath>
        </defs>
        <circle cx="0" cy="0" r="${medR}" fill="${cs.accentBg || '#FFFFFF'}" stroke="${t.strokeColor}" stroke-width="1.8"/>
        <image href="${imgUrl}" x="${-half}" y="${-half}" width="${imgS}" height="${imgS}" preserveAspectRatio="xMidYMid meet" clip-path="url(#${clipId})"/>
      `;
    } else if (capsuleStyle === 'heart') {
      ornament = `
        <path d="M0 5.5C-0.5 5.5 -6.2 1.8 -6.2 -2.2C-6.2 -4.5 -4.4 -6 -2.4 -6C-1.2 -6 -0.4 -5.3 0 -4.5C0.4 -5.3 1.2 -6 2.4 -6C4.4 -6 6.2 -4.5 6.2 -2.2C6.2 1.8 0.5 5.5 0 5.5Z"
          fill="#FF0934" stroke="${t.strokeColor}" stroke-width="1.5"/>
      `;
    } else if (capsuleStyle === 'ribbon') {
      topDecor = `
        <rect x="-3.4" y="${-r}" width="6.8" height="${r * 2}" fill="#FFFFFF" stroke="${t.strokeColor}" stroke-width="1.4" opacity="0.92"/>
        <path d="M0 ${-r - 1}C-5 ${-r - 7} -10 ${-r - 3} -7 ${-r + 1}L0 ${-r + 2}L7 ${-r + 1}C10 ${-r - 3} 5 ${-r - 7} 0 ${-r - 1}Z"
          fill="#FF3558" stroke="${t.strokeColor}" stroke-width="1.5" stroke-linejoin="round"/>
      `;
      ornament = `
        <rect x="-4.5" y="-4.5" width="9" height="9" rx="2.5" fill="#DAFF8D" stroke="${t.strokeColor}" stroke-width="1.6"/>
      `;
    } else if (capsuleStyle === 'starry') {
      ornament = `
        <path d="M0 -7.5L2.1 -2.1L7.5 0L2.1 2.1L0 7.5L-2.1 2.1L-7.5 0L-2.1 -2.1L0 -7.5Z"
          fill="#DAFF8D" stroke="${t.strokeColor}" stroke-width="1.6" stroke-linejoin="round"/>
      `;
    } else if (capsuleStyle === 'diamond') {
      ornament = this._renderBrilliantDiamond(0, 0.5, 0.37, t.strokeColor, 1.5);
    } else if (capsuleStyle === 'cyber') {
      ornament = `
        <path d="M0 -7L6.5 -4.5V0.8C6.5 4.2 3.6 6.4 0 7.6C-3.6 6.4 -6.5 4.2 -6.5 0.8V-4.5L0 -7Z"
          fill="#8DFFB2" stroke="${t.strokeColor}" stroke-width="1.6" stroke-linejoin="round"/>
        <rect x="-2.2" y="-1" width="4.4" height="3.6" rx="0.8" fill="${t.strokeColor}"/>
      `;
    } else if (capsuleStyle === 'finance') {
      ornament = `
        <circle cx="0" cy="0" r="6.8" fill="#DAFF8D" stroke="${t.strokeColor}" stroke-width="1.7"/>
        <text x="0" y="3.2" text-anchor="middle" fill="#840017" font-size="9" font-weight="800" font-family="'Google Sans',sans-serif">฿</text>
      `;
    } else if (capsuleStyle === 'digital') {
      ornament = `
        <rect x="-5.5" y="-5.5" width="11" height="11" rx="2.5" fill="#1E1B24" stroke="${t.strokeColor}" stroke-width="1.6"/>
        <rect x="-2.5" y="-2.5" width="5" height="5" rx="1" fill="#8DFFEB"/>
      `;
    } else if (capsuleStyle === 'crown') {
      ornament = this._renderFlaredCrown(0, -0.4, 0.37, t.strokeColor, { strokePx: 1.5, showJewel: false });
    } else if (capsuleStyle === 'medcross') {
      ornament = `
        <circle cx="0" cy="0" r="6.6" fill="#FFFFFF" stroke="${t.strokeColor}" stroke-width="1.7"/>
        <rect x="-1.6" y="-4.2" width="3.2" height="8.4" rx="1.2" fill="#FF0934"/>
        <rect x="-4.2" y="-1.6" width="8.4" height="3.2" rx="1.2" fill="#FF0934"/>
      `;
    }

    return `
      <path d="M${-r} 0A${r} ${r} 0 0 0 ${r} 0H${-r}Z" fill="${t.bottomColor}" stroke="${t.strokeColor}" stroke-width="${sw}"/>
      <path d="M${r} 0A${r} ${r} 0 0 0 ${-r} 0H${r}Z" fill="${t.topColor}" stroke="${t.strokeColor}" stroke-width="${sw}"/>
      ${topDecor}
      <rect x="${-(r + 0.5)}" y="${(-bandH / 2).toFixed(1)}" width="${(r * 2 + 1).toFixed(1)}" height="${bandH.toFixed(1)}" rx="${(bandH / 2).toFixed(1)}" fill="${t.bandColor}" stroke="${t.strokeColor}" stroke-width="1.8"/>
      ${ornament}
      <path d="M${(-r * 0.58).toFixed(1)} ${(-r * 0.38).toFixed(1)}C${(-r * 0.48).toFixed(1)} ${(-r * 0.58).toFixed(1)} ${(-r * 0.3).toFixed(1)} ${(-r * 0.68).toFixed(1)} ${(-r * 0.1).toFixed(1)} ${(-r * 0.71).toFixed(1)}"
        stroke="#FFFFFF" stroke-width="2.3" stroke-linecap="round" opacity="0.9"/>
    `;
  },

  /**
   * Cute Capsule SVG Icon (for lists, badges, multi-draw cards, theme preview)
   */
  renderMiniCapsule(tierKey = 'grand', sizeClass = 'w-8 h-8', capsuleStyle = 'classic') {
    const t = this.getTier(tierKey);
    return `
      <svg class="${sizeClass} shrink-0" viewBox="-26 -28 52 54" fill="none" xmlns="http://www.w3.org/2000/svg">
        ${this._renderCapsuleCore(t, capsuleStyle, 20)}
      </svg>
    `;
  },

  /**
   * Build the pile of cute capsules inside the transparent dome
   */
  renderDomeCapsules(gifts = [], capsuleStyle = 'classic') {
    const slots = [
      // Bottom row (5)
      { x: 96, y: 222, rot: -18, delay: '0s', tx: '-7px', ty: '-18px', r: '34deg', idleDelay: '0s' },
      { x: 138, y: 225, rot: 12, delay: '0.06s', tx: '6px', ty: '-24px', r: '-28deg', idleDelay: '0.3s' },
      { x: 180, y: 224, rot: -6, delay: '0.11s', tx: '-5px', ty: '-28px', r: '40deg', idleDelay: '0.6s' },
      { x: 222, y: 225, rot: 20, delay: '0.04s', tx: '8px', ty: '-22px', r: '-32deg', idleDelay: '0.9s' },
      { x: 264, y: 222, rot: -15, delay: '0.14s', tx: '6px', ty: '-20px', r: '26deg', idleDelay: '1.2s' },
      // Middle-lower row (5)
      { x: 84, y: 186, rot: 25, delay: '0.09s', tx: '9px', ty: '-26px', r: '-38deg', idleDelay: '0.2s' },
      { x: 126, y: 189, rot: -12, delay: '0.16s', tx: '-8px', ty: '-30px', r: '30deg', idleDelay: '0.5s' },
      { x: 168, y: 186, rot: 8, delay: '0.02s', tx: '5px', ty: '-32px', r: '-24deg', idleDelay: '0.8s' },
      { x: 210, y: 188, rot: -22, delay: '0.13s', tx: '-9px', ty: '-26px', r: '36deg', idleDelay: '1.1s' },
      { x: 252, y: 186, rot: 14, delay: '0.07s', tx: '7px', ty: '-24px', r: '-30deg', idleDelay: '1.4s' },
      // Middle-upper row (4)
      { x: 108, y: 152, rot: -26, delay: '0.12s', tx: '8px', ty: '-22px', r: '32deg', idleDelay: '0.4s' },
      { x: 154, y: 150, rot: 18, delay: '0.05s', tx: '-7px', ty: '-26px', r: '-36deg', idleDelay: '0.7s' },
      { x: 202, y: 151, rot: -10, delay: '0.15s', tx: '9px', ty: '-24px', r: '28deg', idleDelay: '1.0s' },
      { x: 246, y: 153, rot: 22, delay: '0.08s', tx: '-6px', ty: '-20px', r: '-34deg', idleDelay: '1.3s' },
      // Top crown row (3)
      { x: 134, y: 118, rot: 14, delay: '0.1s', tx: '6px', ty: '-16px', r: '26deg', idleDelay: '0.25s' },
      { x: 180, y: 115, rot: -14, delay: '0.03s', tx: '-5px', ty: '-18px', r: '-28deg', idleDelay: '0.75s' },
      { x: 226, y: 118, rot: 20, delay: '0.17s', tx: '7px', ty: '-16px', r: '30deg', idleDelay: '1.15s' }
    ];

    const tierCounts = { grand: 0, special: 0, standard: 0, bonus: 0 };
    let totalRem = 0;
    (gifts || []).forEach(g => {
      const rem = Math.max(0, parseInt(g.remaining, 10) || 0);
      const t = this.TIERS[g.tier] ? g.tier : 'standard';
      tierCounts[t] += rem;
      totalRem += rem;
    });

    if (totalRem === 0) {
      return `
        <g opacity="0.88">
          <rect x="104" y="154" width="152" height="38" rx="8" fill="#FFDCE2" stroke="#840017" stroke-width="2.2"/>
          <text x="180" y="178" text-anchor="middle" fill="#840017" font-size="13" font-weight="700" font-family="'Google Sans','Noto Sans Thai',sans-serif">ของขวัญหมดตู้แล้ว</text>
        </g>
      `;
    }

    const activeCount = Math.min(slots.length, Math.max(3, Math.ceil(Math.min(totalRem, 34) / 2)));
    const tierPool = [];
    ['grand', 'special', 'standard', 'bonus'].forEach(tk => {
      if (tierCounts[tk] > 0) {
        const share = Math.max(1, Math.round((tierCounts[tk] / totalRem) * activeCount));
        for (let i = 0; i < share; i++) tierPool.push(tk);
      }
    });

    const arranged = [];
    const tiersPresent = ['grand', 'standard', 'special', 'bonus'].filter(tk => tierCounts[tk] > 0);
    for (let i = 0; i < activeCount; i++) {
      arranged.push(tierPool[i % tierPool.length] || tiersPresent[i % tiersPresent.length] || 'standard');
    }

    return slots.slice(0, activeCount).map((s, idx) => {
      const t = this.getTier(arranged[idx]);
      return `
        <g class="dome-capsule" style="--cap-delay:${s.delay};--cap-tx:${s.tx};--cap-ty:${s.ty};--cap-rot:${s.r};--idle-delay:${s.idleDelay};">
          <g transform="translate(${s.x}, ${s.y}) rotate(${s.rot})">
            ${this._renderCapsuleCore(t, capsuleStyle, 20)}
          </g>
        </g>
      `;
    }).join('');
  },

  /**
   * Crown Top Ornament Renderer by Machine Theme (10 Classic/Modern + 12 Thai Zodiacs)
   */
  _renderMachineCrown(ms) {
    if (ms.crownType === 'zodiac' && ms.zodiacAsset) {
      const imgUrl = GachaponThemes.zodiacUrl(ms.zodiacAsset);
      const clipId = this.nextUid('zcrown');
      return `
        <defs>
          <clipPath id="${clipId}">
            <circle cx="180" cy="14" r="24"/>
          </clipPath>
        </defs>
        <!-- Decorative Festive Ribbon Tails Behind Zodiac Medallion -->
        <path d="M153 26L134 22L141 31L133 38L155 36Z" fill="${ms.collarStops[0]}" stroke="${ms.stroke}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M207 26L226 22L219 31L227 38L205 36Z" fill="${ms.collarStops[0]}" stroke="${ms.stroke}" stroke-width="2" stroke-linejoin="round"/>
        <!-- Collector Kawaii Zodiac Medallion Frame -->
        <circle cx="180" cy="14" r="27" fill="${ms.zodiacBg || '#FFF0F3'}" stroke="${ms.stroke}" stroke-width="2.8"/>
        <circle cx="180" cy="14" r="23.5" fill="none" stroke="${ms.capStops[1]}" stroke-width="2.2" stroke-dasharray="5 3"/>
        <image href="${imgUrl}" x="155" y="-11" width="50" height="50" preserveAspectRatio="xMidYMid meet" clip-path="url(#${clipId})"/>
      `;
    }
    if (ms.crownType === 'crown') {
      return this._renderFlaredCrown(180, 22, 1.24, ms.stroke, {
        fill: '#DAFF8D',
        bandFill: '#FF3558',
        jewelFill: '#FF0934',
        strokePx: 2.6
      });
    }
    if (ms.crownType === 'bow') {
      return `
        <path d="M180 34C166 12 142 12 146 30C148 38 164 40 180 36Z"
          fill="#FF3558" stroke="${ms.stroke}" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M180 34C194 12 218 12 214 30C212 38 196 40 180 36Z"
          fill="#FF3558" stroke="${ms.stroke}" stroke-width="2.6" stroke-linejoin="round"/>
        <rect x="171" y="24" width="18" height="16" rx="5" fill="#DAFF8D" stroke="${ms.stroke}" stroke-width="2.4"/>
      `;
    }
    if (ms.crownType === 'digital') {
      return `
        <rect x="148" y="14" width="64" height="26" rx="6" fill="#1E1B24" stroke="${ms.stroke}" stroke-width="2.4"/>
        <rect x="155" y="20" width="50" height="14" rx="3" fill="#8DFFEB"/>
        <rect x="177.8" y="22.5" width="4.4" height="9" rx="2" fill="#FF0934"/>
        <rect x="175.5" y="24.8" width="9" height="4.4" rx="2" fill="#FF0934"/>
      `;
    }
    if (ms.crownType === 'diamond') {
      return this._renderBrilliantDiamond(180, 22, 1.26, ms.stroke, 2.5);
    }
    if (ms.crownType === 'cyber') {
      return `
        <path d="M180 6L204 14V26C204 35.5 193.5 41.5 180 45C166.5 41.5 156 35.5 156 26V14L180 6Z"
          fill="#8DFFB2" stroke="${ms.stroke}" stroke-width="2.6" stroke-linejoin="round"/>
        <rect x="172" y="23" width="16" height="12" rx="3" fill="#1E1B24"/>
        <path d="M175.5 23V19.5C175.5 17 177.5 15.5 180 15.5C182.5 15.5 184.5 17 184.5 19.5V23"
          stroke="#1E1B24" stroke-width="2.4" fill="none" stroke-linecap="round"/>
        <circle cx="180" cy="29" r="2" fill="#8DFFEB"/>
      `;
    }
    if (ms.crownType === 'finance') {
      return `
        <circle cx="180" cy="24" r="18" fill="#DAFF8D" stroke="${ms.stroke}" stroke-width="2.6"/>
        <circle cx="180" cy="24" r="13" fill="#FFF9E6" stroke="${ms.stroke}" stroke-width="1.6"/>
        <text x="180" y="30.5" text-anchor="middle" fill="#840017" font-size="18" font-weight="800" font-family="'Google Sans',sans-serif">฿</text>
      `;
    }
    if (ms.crownType === 'digital_chip') {
      return `
        <line x1="154" y1="22" x2="162" y2="22" stroke="${ms.stroke}" stroke-width="2.4" stroke-linecap="round"/>
        <line x1="154" y1="30" x2="162" y2="30" stroke="${ms.stroke}" stroke-width="2.4" stroke-linecap="round"/>
        <line x1="198" y1="22" x2="206" y2="22" stroke="${ms.stroke}" stroke-width="2.4" stroke-linecap="round"/>
        <line x1="198" y1="30" x2="206" y2="30" stroke="${ms.stroke}" stroke-width="2.4" stroke-linecap="round"/>
        <rect x="162" y="10" width="36" height="30" rx="7" fill="#1E1B24" stroke="${ms.stroke}" stroke-width="2.4"/>
        <rect x="168" y="16" width="24" height="18" rx="4" fill="#8DFFEB"/>
        <text x="180" y="29" text-anchor="middle" fill="#1E1B24" font-size="11" font-weight="800" font-family="'Google Sans',monospace">AI</text>
      `;
    }
    if (ms.crownType === 'berry_star') {
      return `
        <path d="M180 5L185.5 18.5L199 24L185.5 29.5L180 43L174.5 29.5L161 24L174.5 18.5L180 5Z"
          fill="#8DFFB2" stroke="${ms.stroke}" stroke-width="2.4" stroke-linejoin="round"/>
        <circle cx="180" cy="24" r="6" fill="#FF0934" stroke="${ms.stroke}" stroke-width="1.8"/>
      `;
    }
    // Default: Official Hospital Heart + White Symmetrical Medical Cross (No Smiley)
    return `
      <path d="M180 42C179 42 158 29.8 158 15.2C158 7.6 164 2.8 171 2.8C174.8 2.8 178 4.8 180 7.2C182 4.8 185.2 2.8 189 2.8C196 2.8 202 7.6 202 15.2C202 29.8 181 42 180 42Z"
        fill="#FFDCE2" stroke="${ms.stroke}" stroke-width="2.6"/>
      <path d="M180 37.5C179.2 37.5 162 27.2 162 15.6C162 9.8 166.5 6.2 171.5 6.2C175 6.2 178 8 180 10.2C182 8 185 6.2 188.5 6.2C193.5 6.2 198 9.8 198 15.6C198 27.2 180.8 37.5 180 37.5Z"
        fill="#FF0934"/>
      <rect x="177.2" y="12.5" width="5.6" height="15" rx="2.8" fill="#FFFFFF"/>
      <rect x="172.5" y="17.2" width="15" height="5.6" rx="2.8" fill="#FFFFFF"/>
    `;
  },

  /**
   * Main Interactive Multi-Theme Flat-Gradient Gachapon Machine SVG
   */
  renderMachine(gifts = [], dispensedTier = 'grand', ledLabel = 'ของขวัญพร้อมสุ่ม 0 รางวัล', machineStyleKey = 'sakura_pink', capsuleStyleKey = 'classic') {
    const ms = this.getMachineStyle(machineStyleKey);
    const dt = this.getTier(dispensedTier);
    const capsulesHtml = this.renderDomeCapsules(gifts, capsuleStyleKey);
    const crownHtml = this._renderMachineCrown(ms);

    // 7 Cute Marquee Bulbs along the collar band
    const bulbXs = [78, 112, 146, 180, 214, 248, 282];
    const bulbsHtml = bulbXs.map((bx, idx) => {
      const col = ms.bulbColors[idx % ms.bulbColors.length];
      return `<circle cx="${bx}" cy="256" r="4.2" fill="${col}" stroke="${ms.stroke}" stroke-width="1.5" class="gacha-bulb" style="--bulb-delay:${(idx * 0.16).toFixed(2)}s;"/>`;
    }).join('');

    return `
      <svg class="gacha-machine-svg" viewBox="0 -16 360 472" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="ตู้กาชาปองสุ่มของขวัญปีใหม่ โรงพยาบาลกมลาไสย">
        <defs>
          <linearGradient id="gachaBodyGrad" x1="52" y1="264" x2="308" y2="424" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="${ms.bodyStops[0]}"/>
            <stop offset="55%" stop-color="${ms.bodyStops[1]}"/>
            <stop offset="100%" stop-color="${ms.bodyStops[2]}"/>
          </linearGradient>
          <linearGradient id="gachaCapGrad" x1="88" y1="26" x2="272" y2="74" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="${ms.capStops[0]}"/>
            <stop offset="50%" stop-color="${ms.capStops[1]}"/>
            <stop offset="100%" stop-color="${ms.capStops[2]}"/>
          </linearGradient>
          <linearGradient id="gachaCollarGrad" x1="60" y1="244" x2="300" y2="270" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="${ms.collarStops[0]}"/>
            <stop offset="50%" stop-color="${ms.collarStops[1]}"/>
            <stop offset="100%" stop-color="${ms.collarStops[2]}"/>
          </linearGradient>
          <clipPath id="gachaDomeClip">
            <rect x="48" y="72" width="264" height="176" rx="${ms.domeRx}"/>
          </clipPath>
        </defs>

        <!-- Flat Ground Base Line (Zero Box Shadow) -->
        <rect x="36" y="438" width="288" height="8" rx="4" class="gacha-ground-line"/>

        <g class="gacha-machine-body-group">
          <!-- Sturdy Cute Feet -->
          <rect x="74" y="416" width="52" height="24" rx="8" fill="${ms.feetFill}" stroke="${ms.stroke}" stroke-width="2.5"/>
          <rect x="80" y="420" width="40" height="7" rx="3.5" fill="${ms.feetTrim}"/>
          <rect x="234" y="416" width="52" height="24" rx="8" fill="${ms.feetFill}" stroke="${ms.stroke}" stroke-width="2.5"/>
          <rect x="240" y="420" width="40" height="7" rx="3.5" fill="${ms.feetTrim}"/>

          <!-- Top Crown Emblem (Theme Specific) -->
          ${crownHtml}

          <!-- Top Cap Canopy -->
          <path d="M90 68C90 48 106 38 128 38H232C254 38 270 48 270 68V74H90V68Z"
            fill="url(#gachaCapGrad)" stroke="${ms.stroke}" stroke-width="3" stroke-linejoin="round"/>
          <!-- Header Pill -->
          <rect x="110" y="47" width="140" height="19" rx="6" fill="#FFFFFF" stroke="${ms.stroke}" stroke-width="2"/>
          <text x="180" y="60.5" text-anchor="middle" fill="${ms.stroke}" font-size="10.8" font-weight="800" letter-spacing="0.6" font-family="'Google Sans','Noto Sans Thai',sans-serif">${ms.headerText}</text>

          <!-- Transparent Glass Capsule Dome -->
          <rect x="46" y="70" width="268" height="180" rx="${ms.domeRx}" class="gacha-dome-bg" stroke="${ms.stroke}" stroke-width="3"/>
          <!-- Soft Pastel Inner Rim -->
          <rect x="53" y="77" width="254" height="166" rx="${Math.max(18, ms.domeRx - 6)}" fill="none" stroke="${ms.domeRim}" stroke-width="4"/>

          <!-- Clipped Capsules Inside Dome -->
          <g clip-path="url(#gachaDomeClip)" id="gachaDomeCapsules">
            ${capsulesHtml}
          </g>

          <!-- Flat Crisp Glass Reflection Highlight -->
          <path d="M76 116C76 98 88 88 108 88" stroke="#FFFFFF" stroke-width="5.5" stroke-linecap="round" opacity="0.9"/>
          <circle cx="76" cy="131" r="3.2" fill="#FFFFFF" opacity="0.9"/>

          <!-- Collar Band + Animated Festive Marquee Bulbs -->
          <rect x="58" y="244" width="244" height="24" rx="8" fill="url(#gachaCollarGrad)" stroke="${ms.stroke}" stroke-width="3"/>
          ${bulbsHtml}

          <!-- Lower Machine Body -->
          <rect x="52" y="264" width="256" height="160" rx="20" fill="url(#gachaBodyGrad)" stroke="${ms.stroke}" stroke-width="3"/>
          <!-- Inner Front Panel -->
          <rect x="66" y="276" width="228" height="136" rx="12" class="gacha-panel-bg" stroke="${ms.stroke}" stroke-width="2.4"/>

          <!-- Digital LED Counter Strip -->
          <rect x="74" y="284" width="212" height="26" rx="6" fill="${ms.ledBg}"/>
          <circle cx="86" cy="297" r="3.8" fill="${ms.ledText}" class="gacha-led-dot"/>
          <text id="gachaLedText" x="184" y="301" text-anchor="middle" fill="${ms.ledText}" font-size="10.2" font-weight="700" letter-spacing="0.2" font-family="'Google Sans','Noto Sans Thai',sans-serif">${ledLabel}</text>

          <!-- Left Section: Rotary Crank Dial (Clickable!) -->
          <g class="gacha-crank-interactive" onclick="GachaponApp.handleDraw(1)" role="button" tabindex="0">
            <title>คลิกที่คันโยกเพื่อหมุนสุ่ม 1 ครั้ง</title>
            <circle cx="118" cy="356" r="38" fill="${ms.bezelFill}" stroke="${ms.stroke}" stroke-width="2.6"/>
            <circle cx="118" cy="356" r="29" fill="#FFFFFF" stroke="${ms.stroke}" stroke-width="2.2"/>
            <path d="M104 334A26 26 0 0 1 132 334" stroke="#FF617D" stroke-width="2.4" stroke-linecap="round"/>
            <path d="M128 331L133 334.5L129.5 339" stroke="#FF617D" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
            <g class="gacha-crank-group">
              <rect x="90" y="347" width="56" height="18" rx="9" fill="${ms.crankFill}" stroke="${ms.stroke}" stroke-width="2.4"/>
              <rect x="96" y="351" width="18" height="4.5" rx="2.25" fill="${ms.crankHighlight}"/>
              <circle cx="118" cy="356" r="6" fill="#FFFFFF" stroke="${ms.stroke}" stroke-width="2"/>
            </g>
          </g>

          <!-- Right Top: Cute Coin Slot Badge -->
          <rect x="176" y="318" width="104" height="20" rx="5" fill="${ms.coinFill}" stroke="${ms.stroke}" stroke-width="2"/>
          <rect x="184" y="324" width="14" height="8" rx="2" fill="${ms.stroke}"/>
          <text x="238" y="332" text-anchor="middle" fill="${ms.stroke}" font-size="9.5" font-weight="800" font-family="'Google Sans','Noto Sans Thai',sans-serif">LUCKY DRAW</text>

          <!-- Right Bottom: Capsule Dispense Chute -->
          <rect x="176" y="344" width="104" height="60" rx="8" fill="${ms.chuteOuter}" stroke="${ms.stroke}" stroke-width="2.4"/>
          <rect x="182" y="350" width="92" height="48" rx="5" fill="${ms.chuteInner}"/>

          <!-- Dispensed Capsule Inside Chute (Animated on Stage 2) -->
          <g class="gacha-dispensed-capsule" id="gachaDispensedCapsule">
            <g transform="translate(228, 376)">
              ${this._renderCapsuleCore(dt, capsuleStyleKey, 18.5)}
            </g>
          </g>

          <!-- Translucent Chute Flap Overlay (Swings open when capsule drops!) -->
          <g class="gacha-chute-flap">
            <rect x="182" y="350" width="92" height="18" rx="4" fill="#FFDCE2" opacity="0.34"/>
            <rect x="212" y="357" width="32" height="4" rx="2" fill="#FFFFFF" opacity="0.72"/>
          </g>
        </g>
      </svg>
    `;
  },

  /**
   * Compact Theme Crest Badge for the Reveal Modal Header (10 Standard/Modern + 12 Thai Zodiacs)
   */
  renderThemeCrest(machineStyleKey = 'sakura_pink', sizeClass = 'w-8 h-8') {
    const ms = this.getMachineStyle(machineStyleKey);
    if (ms.zodiacAsset) {
      const imgUrl = GachaponThemes.zodiacUrl(ms.zodiacAsset);
      return `
        <span class="${sizeClass} rounded-md bg-white border-2 border-[#840017] inline-flex items-center justify-center overflow-hidden shrink-0 p-0.5" style="border-color:${ms.stroke};background-color:${ms.zodiacBg || '#FFFFFF'};">
          <img src="${imgUrl}" alt="${ms.name}" class="w-full h-full object-contain block"/>
        </span>
      `;
    }

    let innerSvg = `
      <path d="M16 25C15.5 25 6 19.2 6 12.2C6 8.5 8.8 6.2 12 6.2C13.8 6.2 15.1 7.2 16 8.4C16.9 7.2 18.2 6.2 20 6.2C23.2 6.2 26 8.5 26 12.2C26 19.2 16.5 25 16 25Z" fill="#FF0934" stroke="${ms.stroke}" stroke-width="1.8"/>
      <rect x="14.7" y="10.8" width="2.6" height="7.4" rx="1.2" fill="#FFFFFF"/>
      <rect x="12.3" y="13.2" width="7.4" height="2.6" rx="1.2" fill="#FFFFFF"/>
    `;
    if (ms.crownType === 'diamond') {
      innerSvg = this._renderBrilliantDiamond(16, 16, 0.52, ms.stroke, 1.8);
    } else if (ms.crownType === 'cyber') {
      innerSvg = `<path d="M16 5L25 8.5V15.5C25 21 21 24.5 16 26.5C11 24.5 7 21 7 15.5V8.5L16 5Z" fill="#8DFFB2" stroke="${ms.stroke}" stroke-width="2" stroke-linejoin="round"/><rect x="12.5" y="14" width="7" height="5.5" rx="1.5" fill="${ms.stroke}"/>`;
    } else if (ms.crownType === 'finance') {
      innerSvg = `<circle cx="16" cy="16" r="10.5" fill="#DAFF8D" stroke="${ms.stroke}" stroke-width="2"/><text x="16" y="20.5" text-anchor="middle" fill="#840017" font-size="13" font-weight="800" font-family="'Google Sans',sans-serif">฿</text>`;
    } else if (ms.crownType === 'digital_chip' || ms.crownType === 'digital') {
      innerSvg = `<rect x="7" y="7" width="18" height="18" rx="4" fill="#1E1B24" stroke="${ms.stroke}" stroke-width="2"/><rect x="10.5" y="10.5" width="11" height="11" rx="2" fill="#8DFFEB"/><text x="16" y="18.5" text-anchor="middle" fill="#1E1B24" font-size="7.5" font-weight="800" font-family="'Google Sans',monospace">AI</text>`;
    } else if (ms.crownType === 'crown') {
      innerSvg = this._renderFlaredCrown(16, 16, 0.52, ms.stroke, { strokePx: 1.8, showJewel: false });
    } else if (ms.crownType === 'bow') {
      innerSvg = `<path d="M16 17C11 9 5 11 7 17C8 20 13 20 16 18Z" fill="#FF3558" stroke="${ms.stroke}" stroke-width="1.8"/><path d="M16 17C21 9 27 11 25 17C24 20 19 20 16 18Z" fill="#FF3558" stroke="${ms.stroke}" stroke-width="1.8"/><rect x="13" y="13.5" width="6" height="6" rx="2" fill="#DAFF8D" stroke="${ms.stroke}" stroke-width="1.8"/>`;
    } else if (ms.crownType === 'berry_star') {
      innerSvg = `<path d="M16 5L19 13L27 16L19 19L16 27L13 19L5 16L13 13L16 5Z" fill="#8DFFB2" stroke="${ms.stroke}" stroke-width="1.8" stroke-linejoin="round"/><circle cx="16" cy="16" r="3.5" fill="#FF0934"/>`;
    }

    return `
      <span class="${sizeClass} rounded-md bg-white border-2 inline-flex items-center justify-center shrink-0" style="border-color:${ms.stroke};">
        <svg class="w-full h-full p-0.5" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">${innerSvg}</svg>
      </span>
    `;
  },

  /**
   * Center Radiant Prize Emblem popping out from the opened capsule — synchronized to Capsule Style!
   */
  _renderCrackCenterEmblem(tierKey, capsuleStyleKey, ms) {
    const cs = this.getCapsuleStyle(capsuleStyleKey);
    const isGrand = tierKey === 'grand';
    const jewelFill = isGrand ? '#DAFF8D' : (cs.accentBg || ms.zodiacBg || '#FFF0F3');
    const strokeCol = ms.stroke || '#840017';

    if (cs && cs.zodiacAsset) {
      const imgUrl = GachaponThemes.zodiacUrl(cs.zodiacAsset);
      const clipId = this.nextUid('zpop');
      return `
        <defs>
          <clipPath id="${clipId}">
            <circle cx="130" cy="110" r="31"/>
          </clipPath>
        </defs>
        <g class="gacha-center-jewel">
          <circle cx="130" cy="110" r="34" fill="${jewelFill}" stroke="${strokeCol}" stroke-width="3"/>
          <circle cx="130" cy="110" r="30" fill="#FFFFFF" opacity="0.72"/>
          <image href="${imgUrl}" x="98" y="78" width="64" height="64" preserveAspectRatio="xMidYMid meet" clip-path="url(#${clipId})"/>
        </g>
      `;
    }

    let emblem = `
      <path d="M130 121.5C129.3 121.5 116.5 113.6 116.5 104.8C116.5 100 120.3 97.2 124.3 97.2C126.8 97.2 128.8 98.6 130 100.3C131.2 98.6 133.2 97.2 135.7 97.2C139.7 97.2 143.5 100 143.5 104.8C143.5 113.6 130.7 121.5 130 121.5Z"
        fill="#FF0934" stroke="${strokeCol}" stroke-width="2"/>
    `;
    if (capsuleStyleKey === 'diamond') {
      emblem = this._renderBrilliantDiamond(130, 110, 0.86, strokeCol, 2.3);
    } else if (capsuleStyleKey === 'cyber') {
      emblem = `
        <path d="M130 93L145 98.5V109.5C145 117.5 138.5 123 130 126C121.5 123 115 117.5 115 109.5V98.5L130 93Z"
          fill="#8DFFB2" stroke="${strokeCol}" stroke-width="2.4" stroke-linejoin="round"/>
        <rect x="123" y="107" width="14" height="10" rx="2.5" fill="#1E1B24"/>
        <path d="M126 107V103.5C126 101.2 127.8 100 130 100C132.2 100 134 101.2 134 103.5V107" stroke="#1E1B24" stroke-width="2.4" fill="none" stroke-linecap="round"/>
        <circle cx="130" cy="112" r="2" fill="#8DFFEB"/>
      `;
    } else if (capsuleStyleKey === 'finance') {
      emblem = `
        <circle cx="130" cy="110" r="16" fill="#DAFF8D" stroke="${strokeCol}" stroke-width="2.4"/>
        <text x="130" y="117" text-anchor="middle" fill="#840017" font-size="21" font-weight="800" font-family="'Google Sans',sans-serif">฿</text>
      `;
    } else if (capsuleStyleKey === 'digital') {
      emblem = `
        <rect x="115" y="95" width="30" height="30" rx="6" fill="#1E1B24" stroke="${strokeCol}" stroke-width="2.4"/>
        <rect x="120" y="100" width="20" height="20" rx="3.5" fill="#8DFFEB"/>
        <text x="130" y="114" text-anchor="middle" fill="#1E1B24" font-size="11.5" font-weight="800" font-family="'Google Sans',monospace">AI</text>
      `;
    } else if (capsuleStyleKey === 'crown') {
      emblem = this._renderFlaredCrown(130, 109.5, 0.82, strokeCol, {
        fill: '#DAFF8D',
        bandFill: '#FF3558',
        jewelFill: '#FF0934',
        strokePx: 2.3
      });
    } else if (capsuleStyleKey === 'ribbon') {
      emblem = `
        <path d="M130 112C120 98 110 102 114 112C116 117 123 117 130 114Z" fill="#FF3558" stroke="${strokeCol}" stroke-width="2.2"/>
        <path d="M130 112C140 98 150 102 146 112C144 117 137 117 130 114Z" fill="#FF3558" stroke="${strokeCol}" stroke-width="2.2"/>
        <rect x="124" y="106" width="12" height="12" rx="3" fill="#DAFF8D" stroke="${strokeCol}" stroke-width="2.2"/>
      `;
    } else if (capsuleStyleKey === 'starry') {
      emblem = `
        <path d="M130 93L134.5 105.5L147 110L134.5 114.5L130 127L125.5 114.5L113 110L125.5 105.5L130 93Z"
          fill="#DAFF8D" stroke="${strokeCol}" stroke-width="2.4" stroke-linejoin="round"/>
      `;
    } else if (capsuleStyleKey === 'medcross') {
      emblem = `
        <circle cx="130" cy="110" r="16" fill="#FFFFFF" stroke="${strokeCol}" stroke-width="2.2"/>
        <rect x="126.5" y="100" width="7" height="20" rx="2.8" fill="#FF0934"/>
        <rect x="120" y="106.5" width="20" height="7" rx="2.8" fill="#FF0934"/>
      `;
    }

    return `
      <g class="gacha-center-jewel">
        <circle cx="130" cy="110" r="26" fill="${jewelFill}" stroke="${strokeCol}" stroke-width="2.8"/>
        ${emblem}
      </g>
    `;
  },

  /**
   * Large Animated Cracking Capsule SVG for the Reveal Modal (viewBox 260x220 — Zero Overlap!)
   * Features Tiered Shimmering Sparkles, Glossy Glint Sweep, Theme-Synced Palette & Dynamic Center Emblem:
   * Grand (12 twinkling stars + 16-ray rotating sunburst + double aura)
   * > Special (8 twinkling stars + 8-ray rotating starburst + aura)
   * > Standard (5 twinkling stars + 6-ray burst)
   * > Bonus (3 cute twinkling sparkles + soft pastel halo)
   */
  renderCrackCapsule(tierKey = 'grand', capsuleStyleKey = 'classic', machineStyleKey = 'sakura_pink') {
    const t = this.getTier(tierKey);
    const ms = this.getMachineStyle(machineStyleKey);
    const cs = this.getCapsuleStyle(capsuleStyleKey);
    const isGrand = tierKey === 'grand';
    const isSpecial = tierKey === 'special';
    const isStandard = tierKey === 'standard';
    const uid = this.nextUid(`cap_${tierKey}`);
    const themeBulbs = ms.bulbColors || ['#DAFF8D', '#FFFFFF', '#8DFFB2', '#FFDCE2'];
    const strokeCol = ms.stroke || t.strokeColor;

    // Helper: crisp 4-point diamond sparkle star centered at (cx, cy) with size s
    const star4 = (cx, cy, s, fill, stroke, delay, dur) => {
      const inner = (s * 0.28).toFixed(1);
      const pts = [
        `${cx},${cy - s}`,
        `${cx + Number(inner)},${cy - Number(inner)}`,
        `${cx + s},${cy}`,
        `${cx + Number(inner)},${cy + Number(inner)}`,
        `${cx},${cy + s}`,
        `${cx - Number(inner)},${cy + Number(inner)}`,
        `${cx - s},${cy}`,
        `${cx - Number(inner)},${cy - Number(inner)}`
      ].join(' ');
      return `<polygon points="${pts}" fill="${fill}" stroke="${stroke}" stroke-width="1.3" stroke-linejoin="round" class="gacha-sparkle-star" style="--sp-delay:${delay}s;--sp-dur:${dur}s;"/>`;
    };

    // 1. Tiered + Theme-Harmonized Flat Halo Aura (pops cleanly on both Light & Dark surfaces)
    const haloColorOuter = isGrand
      ? (ms.domeRim || '#FFDCE2')
      : (isSpecial ? '#EDE4FF' : (isStandard ? (ms.domeRim || '#D5FFDF') : '#FFE8DC'));
    const haloColorInner = isGrand
      ? (themeBulbs[0] || '#DAFF8D')
      : (isSpecial ? (themeBulbs[2] || '#FFDCE2') : (isStandard ? '#D0F0FF' : '#D5FFF6'));
    const auraHtml = `
      <g class="gacha-aura-halo">
        <circle cx="130" cy="110" r="${isGrand ? 94 : (isSpecial ? 84 : (isStandard ? 76 : 68))}" fill="${haloColorOuter}" opacity="${isGrand ? 0.56 : 0.42}"/>
        <circle cx="130" cy="110" r="${isGrand ? 70 : (isSpecial ? 62 : 56)}" fill="${haloColorInner}" opacity="${isGrand ? 0.58 : 0.45}"/>
      </g>
    `;

    // 2. Tiered Rotating Sunburst & Crystal Rings
    let sunburstHtml = '';
    if (isGrand) {
      const rays = [];
      for (let i = 0; i < 16; i++) {
        const angle = i * 22.5;
        const color = i % 2 === 0 ? (ms.capStops[1] || '#FF0934') : (themeBulbs[0] || '#DAFF8D');
        const yStart = i % 2 === 0 ? 50 : 44;
        const yEnd = i % 2 === 0 ? 14 : 22;
        rays.push(`<line x1="130" y1="${yStart}" x2="130" y2="${yEnd}" stroke="${color}" stroke-width="${i % 2 === 0 ? 4.4 : 2.8}" stroke-linecap="round" transform="rotate(${angle} 130 110)"/>`);
      }
      sunburstHtml = `
        <g class="gacha-sunburst-ring gacha-sunburst-grand">
          ${rays.join('')}
          <circle cx="130" cy="110" r="82" fill="none" stroke="${ms.modal?.border || '#FF3558'}" stroke-width="2.4" stroke-dasharray="10 8"/>
          <circle cx="130" cy="110" r="95" fill="none" stroke="${themeBulbs[0] || '#DAFF8D'}" stroke-width="2" stroke-dasharray="5 9"/>
        </g>
      `;
    } else if (isSpecial) {
      const rays = [];
      for (let i = 0; i < 8; i++) {
        const angle = i * 45;
        const color = i % 2 === 0 ? '#B28DFF' : (ms.capStops[1] || '#FF8DDA');
        rays.push(`<line x1="130" y1="48" x2="130" y2="20" stroke="${color}" stroke-width="4" stroke-linecap="round" transform="rotate(${angle} 130 110)"/>`);
      }
      sunburstHtml = `
        <g class="gacha-sunburst-ring gacha-sunburst-special">
          ${rays.join('')}
          <circle cx="130" cy="110" r="76" fill="none" stroke="${ms.modal?.border || '#B28DFF'}" stroke-width="2.2" stroke-dasharray="8 8"/>
        </g>
      `;
    } else if (isStandard) {
      const rays = [];
      for (let i = 0; i < 6; i++) {
        const angle = i * 60 + 30;
        const color = i % 2 === 0 ? (ms.modal?.border || '#10B981') : (themeBulbs[2] || '#8DDAFF');
        rays.push(`<line x1="130" y1="48" x2="130" y2="28" stroke="${color}" stroke-width="3.4" stroke-linecap="round" transform="rotate(${angle} 130 110)"/>`);
      }
      sunburstHtml = `
        <g class="gacha-sunburst-ring gacha-sunburst-standard">
          ${rays.join('')}
        </g>
      `;
    }

    // 3. Tiered Twinkling Sparkle Stars (Strictly Positioned Around Perimeter — Zero Overlap!)
    let sparklesHtml = '';
    if (isGrand) {
      sparklesHtml = `
        <g class="gacha-sparkle-group">
          ${star4(38, 42, 14, themeBulbs[0], strokeCol, 0.0, 1.05)}
          ${star4(222, 40, 15, '#FFFFFF', ms.modal?.border || '#FF0934', 0.22, 1.15)}
          ${star4(26, 114, 12, themeBulbs[2], strokeCol, 0.45, 0.95)}
          ${star4(234, 112, 13, '#DAFF8D', strokeCol, 0.15, 1.1)}
          ${star4(46, 178, 13, ms.bodyStops[1] || '#FF8DDA', strokeCol, 0.35, 1.0)}
          ${star4(216, 178, 14, themeBulbs[3] || '#8DFFB2', strokeCol, 0.55, 1.2)}
          ${star4(78, 24, 9, ms.capStops[1] || '#FF3558', strokeCol, 0.12, 0.9)}
          ${star4(184, 22, 10, '#DAFF8D', strokeCol, 0.48, 1.05)}
          ${star4(66, 74, 8, '#FFFFFF', ms.modal?.border || '#FF0934', 0.62, 0.85)}
          ${star4(196, 72, 9, '#8DFFEB', strokeCol, 0.28, 0.95)}
          ${star4(74, 154, 8, themeBulbs[0], strokeCol, 0.72, 1.0)}
          ${star4(188, 156, 8, '#FFFFFF', ms.modal?.border || '#FF3558', 0.4, 0.9)}
        </g>
      `;
    } else if (isSpecial) {
      sparklesHtml = `
        <g class="gacha-sparkle-group">
          ${star4(44, 46, 13, themeBulbs[0], strokeCol, 0.0, 1.2)}
          ${star4(216, 46, 13, '#FFFFFF', ms.modal?.border || '#B28DFF', 0.28, 1.3)}
          ${star4(34, 114, 11, ms.bodyStops[1] || '#FF8DDA', strokeCol, 0.52, 1.15)}
          ${star4(226, 114, 11, themeBulbs[2] || '#8DFFEB', strokeCol, 0.18, 1.25)}
          ${star4(54, 174, 11, '#B28DFF', strokeCol, 0.42, 1.35)}
          ${star4(206, 174, 11, themeBulbs[3] || '#FFDCE2', strokeCol, 0.65, 1.2)}
          ${star4(82, 28, 8, '#FFFFFF', strokeCol, 0.34, 1.1)}
          ${star4(178, 28, 8, '#DAFF8D', strokeCol, 0.58, 1.15)}
        </g>
      `;
    } else if (isStandard) {
      sparklesHtml = `
        <g class="gacha-sparkle-group">
          ${star4(50, 50, 11, themeBulbs[0] || '#8DFFB2', strokeCol, 0.0, 1.45)}
          ${star4(210, 50, 11, themeBulbs[2] || '#8DDAFF', strokeCol, 0.35, 1.55)}
          ${star4(42, 138, 10, '#DAFF8D', strokeCol, 0.65, 1.4)}
          ${star4(218, 138, 10, '#FFFFFF', ms.modal?.border || '#10B981', 0.22, 1.5)}
          ${star4(130, 22, 9, '#FFFFFF', strokeCol, 0.48, 1.35)}
        </g>
      `;
    } else {
      sparklesHtml = `
        <g class="gacha-sparkle-group">
          ${star4(56, 56, 10, themeBulbs[0] || '#FFB28D', strokeCol, 0.0, 1.7)}
          ${star4(204, 56, 10, '#DAFF8D', strokeCol, 0.45, 1.8)}
          ${star4(206, 152, 9, themeBulbs[2] || '#8DFFEB', strokeCol, 0.85, 1.65)}
        </g>
      `;
    }

    // 4. All 22 Capsule Style Ornaments centered at (130, 106.5) for large capsule (cx=130, cy=110, r=46)
    let topOrnament = `
      <circle cx="130" cy="106.5" r="9.5" fill="${t.bandColor}" stroke="${t.strokeColor}" stroke-width="2.6"/>
      <circle cx="130" cy="106.5" r="4" fill="${t.topColor}"/>
    `;
    let topExtra = '';
    let bottomExtra = '';

    if (cs && cs.zodiacAsset) {
      const imgUrl = GachaponThemes.zodiacUrl(cs.zodiacAsset);
      const zShellClip = this.nextUid('zshell');
      topOrnament = `
        <defs>
          <clipPath id="${zShellClip}">
            <circle cx="130" cy="106.5" r="14.5"/>
          </clipPath>
        </defs>
        <circle cx="130" cy="106.5" r="16" fill="${cs.accentBg || '#FFFFFF'}" stroke="${t.strokeColor}" stroke-width="2.6"/>
        <image href="${imgUrl}" x="115" y="91.5" width="30" height="30" preserveAspectRatio="xMidYMid meet" clip-path="url(#${zShellClip})"/>
      `;
    } else if (capsuleStyleKey === 'heart') {
      topOrnament = `
        <path d="M130 117C129.2 117 119 110.8 119 104C119 100 122 97.5 125.5 97.5C127.5 97.5 129 98.7 130 100.2C131 98.7 132.5 97.5 134.5 97.5C138 97.5 141 100 141 104C141 110.8 130.8 117 130 117Z"
          fill="#FF0934" stroke="${t.strokeColor}" stroke-width="2.4"/>
      `;
    } else if (capsuleStyleKey === 'ribbon') {
      topExtra = `
        <rect x="122" y="64" width="16" height="43" fill="#FFFFFF" stroke="${t.strokeColor}" stroke-width="2.2"/>
        <path d="M130 64C116 46 100 50 106 64L130 68L154 64C160 50 144 46 130 64Z"
          fill="#FF3558" stroke="${t.strokeColor}" stroke-width="2.6" stroke-linejoin="round"/>
      `;
      bottomExtra = `<rect x="122" y="110" width="16" height="46" fill="#FFFFFF" stroke="${t.strokeColor}" stroke-width="2.2"/>`;
      topOrnament = `<rect x="120" y="97" width="20" height="19" rx="4" fill="#DAFF8D" stroke="${t.strokeColor}" stroke-width="2.4"/>`;
    } else if (capsuleStyleKey === 'starry') {
      topOrnament = `
        <path d="M130 92L134 102.5L144.5 106.5L134 110.5L130 121L126 110.5L115.5 106.5L126 102.5L130 92Z"
          fill="#DAFF8D" stroke="${t.strokeColor}" stroke-width="2.4" stroke-linejoin="round"/>
      `;
    } else if (capsuleStyleKey === 'diamond') {
      topOrnament = this._renderBrilliantDiamond(130, 107.5, 0.72, t.strokeColor, 2.3);
    } else if (capsuleStyleKey === 'cyber') {
      topOrnament = `
        <path d="M130 92L143 97V107C143 114 137 118.5 130 121C123 118.5 117 114 117 107V97L130 92Z"
          fill="#8DFFB2" stroke="${t.strokeColor}" stroke-width="2.4" stroke-linejoin="round"/>
        <rect x="125" y="104" width="10" height="8" rx="2" fill="${t.strokeColor}"/>
      `;
    } else if (capsuleStyleKey === 'finance') {
      topOrnament = `
        <circle cx="130" cy="106.5" r="13" fill="#DAFF8D" stroke="${t.strokeColor}" stroke-width="2.4"/>
        <text x="130" y="112" text-anchor="middle" fill="#840017" font-size="16" font-weight="800" font-family="'Google Sans',sans-serif">฿</text>
      `;
    } else if (capsuleStyleKey === 'digital') {
      topOrnament = `
        <rect x="118" y="95" width="24" height="23" rx="5" fill="#1E1B24" stroke="${t.strokeColor}" stroke-width="2.4"/>
        <rect x="124" y="101" width="12" height="11" rx="2" fill="#8DFFEB"/>
      `;
    } else if (capsuleStyleKey === 'crown') {
      topOrnament = this._renderFlaredCrown(130, 105.5, 0.68, t.strokeColor, {
        fill: '#DAFF8D',
        bandFill: '#FF3558',
        jewelFill: '#FF0934',
        strokePx: 2.2
      });
    } else if (capsuleStyleKey === 'medcross') {
      topOrnament = `
        <circle cx="130" cy="106.5" r="13" fill="#FFFFFF" stroke="${t.strokeColor}" stroke-width="2.4"/>
        <rect x="127" y="98.5" width="6" height="16" rx="2.5" fill="#FF0934"/>
        <rect x="122" y="103.5" width="16" height="6" rx="2.5" fill="#FF0934"/>
      `;
    }

    const sheenDur = isGrand ? '1.9s' : (isSpecial ? '2.5s' : (isStandard ? '3.1s' : '3.8s'));
    const centerEmblemHtml = this._renderCrackCenterEmblem(tierKey, capsuleStyleKey, ms);

    return `
      <svg class="w-full h-full block overflow-visible" viewBox="0 0 260 220" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <clipPath id="${uid}_topClip">
            <path d="M176 110C176 84.59 155.41 64 130 64C104.59 64 84 84.59 84 110H176Z"/>
          </clipPath>
        </defs>

        <!-- Layer A: Soft Concentric Flat Halo Aura -->
        ${auraHtml}

        <!-- Layer B: Tiered Rotating Sunburst & Crystal Rings -->
        ${sunburstHtml}

        <!-- Layer C: Geometric Flat Burst Rays & Theme/Capsule-Synchronized Center Emblem -->
        <g class="gacha-burst-rays">
          <line x1="130" y1="30" x2="130" y2="48" stroke="${ms.capStops[1] || '#FF0934'}" stroke-width="4" stroke-linecap="round"/>
          <line x1="184" y1="54" x2="170" y2="68" stroke="${themeBulbs[2] || '#8DFFB2'}" stroke-width="4" stroke-linecap="round"/>
          <line x1="204" y1="110" x2="186" y2="110" stroke="${themeBulbs[3] || '#8DDAFF'}" stroke-width="4" stroke-linecap="round"/>
          <line x1="184" y1="166" x2="170" y2="152" stroke="${ms.bodyStops[1] || '#FFB28D'}" stroke-width="4" stroke-linecap="round"/>
          <line x1="76" y1="54" x2="90" y2="68" stroke="${ms.capStops[2] || '#B28DFF'}" stroke-width="4" stroke-linecap="round"/>
          <line x1="56" y1="110" x2="74" y2="110" stroke="${themeBulbs[0] || '#DAFF8D'}" stroke-width="4" stroke-linecap="round"/>
          <line x1="76" y1="166" x2="90" y2="152" stroke="${ms.modal?.border || '#FF617D'}" stroke-width="4" stroke-linecap="round"/>
          ${centerEmblemHtml}
        </g>

        <!-- Layer D: Bottom Capsule Shell -->
        <g class="gacha-cap-bottom">
          <path d="M84 110C84 135.41 104.59 156 130 156C155.41 156 176 135.41 176 110H84Z"
            fill="${t.bottomColor}" stroke="${t.strokeColor}" stroke-width="3.2" stroke-linejoin="round"/>
          ${bottomExtra}
          <rect x="82" y="108" width="96" height="7" rx="3.5" fill="${t.bandColor}" stroke="${t.strokeColor}" stroke-width="2.4"/>
        </g>

        <!-- Layer E: Top Capsule Shell + Glossy Crystal Sheen Sweep -->
        <g class="gacha-cap-top">
          <path d="M176 110C176 84.59 155.41 64 130 64C104.59 64 84 84.59 84 110H176Z"
            fill="${t.topColor}" stroke="${t.strokeColor}" stroke-width="3.2" stroke-linejoin="round"/>
          ${topExtra}
          <!-- Diagonal Glossy Glint Sheen Clipped Inside Top Dome -->
          <g clip-path="url(#${uid}_topClip)">
            <rect x="44" y="54" width="24" height="76" fill="#FFFFFF" opacity="0.45" class="gacha-glint-sweep" style="--sheen-dur:${sheenDur};"/>
          </g>
          <rect x="82" y="103" width="96" height="7" rx="3.5" fill="${t.bandColor}" stroke="${t.strokeColor}" stroke-width="2.4"/>
          ${topOrnament}
          <path d="M100 92C104 82 112 75 122 73" stroke="#FFFFFF" stroke-width="4.2" stroke-linecap="round" opacity="0.92"/>
        </g>

        <!-- Layer F: Tiered Twinkling Sparkle Stars Around Perimeter (Zero Overlap!) -->
        ${sparklesHtml}
      </svg>
    `;
  },

  /**
   * 4 KPI Stat Card Custom SVGs (Strict AGENTS.md Rule 3.2: NO DOTS & NO SPARKLES)
   */
  kpiVectors: {
    giftsRemaining: `
      <svg class="w-16 h-16 shrink-0" viewBox="0 0 88 88" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="2" y="2" width="84" height="84" rx="8" fill="#FFDCE2" stroke="#FF3558" stroke-width="2.2"/>
        <circle cx="44" cy="46" r="29" fill="#FFF0F3"/>
        <rect x="18" y="34" width="52" height="36" rx="5" fill="#FF3558" stroke="#840017" stroke-width="2.2"/>
        <rect x="14" y="24" width="60" height="12" rx="4" fill="#FFFFFF" stroke="#840017" stroke-width="2.2"/>
        <rect x="39" y="24" width="10" height="46" fill="#DAFF8D" stroke="#840017" stroke-width="2"/>
        <circle cx="44" cy="24" r="8.5" fill="#8DFFB2" stroke="#840017" stroke-width="2"/>
        <path d="M40.5 24.2L43 26.7L47.8 21.8" stroke="#840017" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `,
    drawsDone: `
      <svg class="w-16 h-16 shrink-0" viewBox="0 0 88 88" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="2" y="2" width="84" height="84" rx="8" fill="#EAFFEF" stroke="#10B981" stroke-width="2.2"/>
        <circle cx="44" cy="46" r="29" fill="#D5FFDF"/>
        <path d="M22 46C22 58.15 31.85 68 44 68C56.15 68 66 58.15 66 46H22Z" fill="#8DDAFF" stroke="#1E1B24" stroke-width="2.2"/>
        <path d="M66 46C66 33.85 56.15 24 44 24C31.85 24 22 33.85 22 46H66Z" fill="#FF3558" stroke="#1E1B24" stroke-width="2.2"/>
        <rect x="20" y="43" width="48" height="6" rx="3" fill="#FFFFFF" stroke="#1E1B24" stroke-width="2"/>
        <circle cx="44" cy="46" r="5" fill="#FFFFFF" stroke="#1E1B24" stroke-width="2"/>
        <circle cx="44" cy="24" r="8.5" fill="#8DFFB2" stroke="#1E1B24" stroke-width="2"/>
        <path d="M40.5 24.2L43 26.7L47.8 21.8" stroke="#1E1B24" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `,
    eligiblePool: `
      <svg class="w-16 h-16 shrink-0" viewBox="0 0 88 88" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="2" y="2" width="84" height="84" rx="8" fill="#E8F7FF" stroke="#8DDAFF" stroke-width="2.2"/>
        <circle cx="44" cy="46" r="29" fill="#D0F0FF"/>
        <rect x="16" y="24" width="56" height="42" rx="6" fill="#FFFFFF" stroke="#1E1B24" stroke-width="2.2"/>
        <rect x="24" y="34" width="14" height="14" rx="4" fill="#8DDAFF" stroke="#1E1B24" stroke-width="1.8"/>
        <rect x="44" y="35" width="20" height="4" rx="2" fill="#FF3558"/>
        <rect x="44" y="43" width="14" height="4" rx="2" fill="#8DA1FF"/>
        <rect x="24" y="54" width="40" height="4" rx="2" fill="#FFDCE2"/>
        <circle cx="70" cy="36" r="8.2" fill="#8DFFB2" stroke="#1E1B24" stroke-width="2"/>
        <path d="M66.6 36.2L69 38.6L73.8 33.8" stroke="#1E1B24" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `,
    grandPrizes: `
      <svg class="w-16 h-16 shrink-0" viewBox="0 0 88 88" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="2" y="2" width="84" height="84" rx="8" fill="#FFF0E8" stroke="#FFB28D" stroke-width="2.2"/>
        <circle cx="44" cy="46" r="29" fill="#FFE3D3"/>
        <g transform="translate(44, 47) scale(1.16)">
          <path d="M-16 8.8L-22.8 -8.2C-23.2 -9.3 -21.9 -10.2 -21 -9.5L-9.6 -0.6C-8.9 0 -7.9 -0.2 -7.5 -1L-0.9 -14.8C-0.5 -15.7 0.5 -15.7 0.9 -14.8L7.5 -1C7.9 -0.2 8.9 0 9.6 -0.6L21 -9.5C21.9 -10.2 23.2 -9.3 22.8 -8.2L16 8.8C15.7 9.6 14.9 10 14.1 10H-14.1C-14.9 10 -15.7 9.6 -16 8.8Z"
            fill="#DAFF8D" stroke="#840017" stroke-width="1.95" stroke-linejoin="round" stroke-linecap="round"/>
          <path d="M0 -12.6L6.2 0.8L11.5 8.2H-11.5L-6.2 0.8L0 -12.6Z" fill="#FFFFFF" opacity="0.48"/>
          <polygon points="0,-4.4 3.4,1 0,6.4 -3.4,1" fill="#FF0934" stroke="#840017" stroke-width="1.3" stroke-linejoin="round"/>
          <rect x="-16.8" y="10.4" width="33.6" height="6.2" rx="3.1" fill="#FF0934" stroke="#840017" stroke-width="1.95"/>
        </g>
        <circle cx="68" cy="24" r="8.2" fill="#FF3558" stroke="#840017" stroke-width="2"/>
        <path d="M64.6 24.2L67 26.6L71.8 21.8" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `
  }
};

/**
 * Pure Web Audio API 4-Tier Sound Synthesizer (Zero external files, 100% CSP compliant)
 * Escalates drama from Bonus -> Standard -> Special -> Grand (with Snare Drumroll + 11-Note Fanfare)
 */
const GachaponSound = {
  ctx: null,
  enabled: true,

  init() {
    const saved = localStorage.getItem('kmls_gacha_sound');
    this.enabled = saved !== 'off';
  },

  toggle() {
    this.enabled = !this.enabled;
    localStorage.setItem('kmls_gacha_sound', this.enabled ? 'on' : 'off');
    if (this.enabled) this.playTick(660, 0.06);
    return this.enabled;
  },

  ensureCtx() {
    if (!this.enabled) return null;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) this.ctx = new AudioCtx();
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    } catch (e) {
      return null;
    }
  },

  playTick(freq = 520, duration = 0.045, delay = 0, type = 'triangle', gainPeak = 0.12) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + duration + 0.015);
    } catch (e) {}
  },

  playSlotTick() {
    this.playTick(740, 0.025, 0, 'sine', 0.06);
  },

  /**
   * Synthesize suspenseful snare drumroll using filtered noise hits
   */
  playDrumroll(durationSec = 1.4, intensity = 1.0) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const hits = Math.max(8, Math.floor(durationSec * 16));
      for (let i = 0; i < hits; i++) {
        const progress = i / hits;
        const hitTime = ctx.currentTime + progress * durationSec;
        const bufLen = Math.floor(ctx.sampleRate * 0.045);
        const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let j = 0; j < bufLen; j++) {
          data[j] = (Math.random() * 2 - 1) * Math.exp(-j / (bufLen * 0.3));
        }

        const noise = ctx.createBufferSource();
        noise.buffer = buf;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(900 + progress * 900, hitTime);
        filter.Q.setValueAtTime(1.4, hitTime);

        const gain = ctx.createGain();
        const amp = (0.04 + progress * 0.12) * intensity;
        gain.gain.setValueAtTime(amp, hitTime);
        gain.gain.exponentialRampToValueAtTime(0.001, hitTime + 0.045);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start(hitTime);
      }
      // Subtle rising tension sine swell underneath for Grand
      if (intensity >= 0.9) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(523.25, ctx.currentTime + durationSec);
        g.gain.setValueAtTime(0.01, ctx.currentTime);
        g.gain.linearRampToValueAtTime(0.09, ctx.currentTime + durationSec);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationSec + 0.06);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + durationSec + 0.08);
      }
    } catch (e) {}
  },

  playCrank(tierKey = 'standard') {
    if (tierKey === 'grand') {
      // Escalating mechanical clicks then suspenseful slow ticks
      const times = [0, 0.11, 0.22, 0.33, 0.45, 0.57, 0.70, 0.84, 1.0, 1.18, 1.40, 1.66, 1.98, 2.35];
      times.forEach((t, idx) => {
        this.playTick(320 + idx * 32, 0.06, t, 'square', 0.065);
      });
    } else if (tierKey === 'special') {
      const times = [0, 0.12, 0.24, 0.38, 0.54, 0.72, 0.94, 1.2, 1.52];
      times.forEach((t, idx) => {
        this.playTick(340 + idx * 34, 0.055, t, 'square', 0.06);
      });
    } else if (tierKey === 'standard') {
      const freqs = [340, 400, 460, 520, 580, 640];
      freqs.forEach((f, idx) => this.playTick(f, 0.05, idx * 0.14, 'square', 0.055));
    } else {
      // Bonus: brisk cheerful clicks
      [420, 500, 580, 660].forEach((f, idx) => this.playTick(f, 0.045, idx * 0.12, 'square', 0.05));
    }
  },

  playDrop(tierKey = 'standard') {
    if (tierKey === 'grand') {
      this.playTick(160, 0.14, 0, 'sine', 0.2);
      this.playTick(280, 0.1, 0.14, 'triangle', 0.15);
      this.playTick(440, 0.09, 0.28, 'triangle', 0.14);
    } else {
      this.playTick(220, 0.09, 0, 'sine', 0.16);
      this.playTick(330, 0.07, 0.12, 'triangle', 0.12);
      this.playTick(440, 0.06, 0.22, 'triangle', 0.1);
    }
  },

  playCrack(tierKey = 'standard') {
    if (tierKey === 'grand') {
      this.playTick(180, 0.18, 0, 'sine', 0.22);
      this.playTick(880, 0.12, 0.03, 'triangle', 0.16);
      this.playTick(1318.5, 0.16, 0.08, 'sine', 0.16);
    } else {
      this.playTick(760, 0.07, 0, 'triangle', 0.14);
      this.playTick(1080, 0.09, 0.05, 'sine', 0.13);
    }
  },

  playFanfare(tierKey = 'standard') {
    if (tierKey === 'grand') {
      // Majestic 11-Note Grand Celebration Fanfare + Bass Harmony
      const melody = [523.25, 659.25, 783.99, 1046.5, 783.99, 880.0, 987.77, 1046.5, 1318.5, 1046.5, 1567.98];
      const times = [0, 0.08, 0.16, 0.26, 0.42, 0.52, 0.62, 0.74, 0.90, 1.04, 1.18];
      const durs = [0.16, 0.16, 0.18, 0.26, 0.16, 0.16, 0.18, 0.26, 0.22, 0.2, 0.55];
      melody.forEach((n, i) => this.playTick(n, durs[i], times[i], 'triangle', 0.15));
      // Warm harmonic chord layer
      this.playTick(261.63, 0.45, 0.26, 'sine', 0.1);
      this.playTick(329.63, 0.45, 0.74, 'sine', 0.1);
      this.playTick(523.25, 0.6, 1.18, 'sine', 0.12);
    } else if (tierKey === 'special') {
      // Bright 6-Note Special Arpeggio
      const notes = [523.25, 659.25, 783.99, 1046.5, 1174.66, 1318.5];
      const times = [0, 0.09, 0.18, 0.28, 0.40, 0.52];
      notes.forEach((n, i) => this.playTick(n, 0.24, times[i], 'triangle', 0.14));
    } else if (tierKey === 'standard') {
      // Cheerful 4-Note Chime
      const notes = [587.33, 739.99, 880.0, 1174.66];
      notes.forEach((n, i) => this.playTick(n, 0.18, i * 0.09, 'sine', 0.12));
    } else {
      // Bonus: Cute 3-Note Happy Bell
      const notes = [659.25, 880.0, 1046.5];
      notes.forEach((n, i) => this.playTick(n, 0.14, i * 0.08, 'sine', 0.11));
    }
  }
};
