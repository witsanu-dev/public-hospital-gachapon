/**
 * KMLS New Year Gachapon — Application Controller
 * Standard: Flat Gradient (No Shadow), Custom Searchable Dropdowns (.s-select-*),
 * Thai Date Format (D MMMM YYYY HH:mm น.), Light/Dark Mode, PDPA Host PIN Protection.
 */

const THAI_MONTH_NAMES = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
];

const GachaponApp = {
  state: null,
  currentTab: 'history',
  drawMode: 'prize_and_staff', // 'prize_and_staff' | 'gift_only'
  selectedGiftId: 'auto',
  selectedWorkgroup: 'all',
  noDuplicate: true,
  deductStock: true,
  isDrawing: false,
  isStageMode: false,
  isDedicatedStageWindow: false,
  machineStyle: 'sakura_pink',
  capsuleStyle: 'classic',
  themeCategory: 'standard', // 'standard' (10) | 'zodiac' (12) | 'tier' (Stage Prize Filter)
  _themeCategoryInitialized: false,
  stageLeftCollapsed: false,
  stageRightCollapsed: false,
  lastHandledBatchId: null,
  activeRevealTimers: [],
  activeSlotInterval: null,

  // 4-Tier Escalating Suspense & Celebration Profiles (Grand > Special > Standard > Bonus)
  TIER_EFFECT_PROFILES: {
    grand: {
      spinMs: 3150,
      dropMs: 750,
      preCrackMs: 1550,
      slotRollMs: 850,
      confettiWaves: [50, 35],
      spinClass: 'spin-tier-grand',
      suspenseClass: 'gacha-suspense-grand',
      drumrollIntensity: 1.0,
      ledSpin: '★ GRAND SPIN ★',
      ledDrop: '★ GRAND OUT! ★',
      suspenseTitle: 'กำลังลุ้นเปิดลูกกาชาปองรางวัลใหญ่...'
    },
    special: {
      spinMs: 2200,
      dropMs: 680,
      preCrackMs: 980,
      slotRollMs: 480,
      confettiWaves: [50],
      spinClass: 'spin-tier-special',
      suspenseClass: 'gacha-suspense-special',
      drumrollIntensity: 0.65,
      ledSpin: '✦ SPECIAL SPIN ✦',
      ledDrop: '✦ SPECIAL OUT! ✦',
      suspenseTitle: 'กำลังลุ้นเปิดลูกกาชาปองรางวัลพิเศษ...'
    },
    standard: {
      spinMs: 1400,
      dropMs: 620,
      preCrackMs: 520,
      slotRollMs: 0,
      confettiWaves: [28],
      spinClass: 'spin-tier-standard',
      suspenseClass: 'gacha-suspense-standard',
      drumrollIntensity: 0,
      ledSpin: 'SPINNING...',
      ledDrop: 'CAPSULE OUT!',
      suspenseTitle: 'กำลังเปิดลูกกาชาปอง...'
    },
    bonus: {
      spinMs: 950,
      dropMs: 520,
      preCrackMs: 260,
      slotRollMs: 0,
      confettiWaves: [16],
      spinClass: 'spin-tier-bonus',
      suspenseClass: 'gacha-suspense-bonus',
      drumrollIntensity: 0,
      ledSpin: 'LUCKY SPIN!',
      ledDrop: 'POP! READY',
      suspenseTitle: 'เปิดขวัญถุง!'
    }
  },

  // Tab filter states
  historySearch: '',
  historyTierFilter: 'all',
  giftSearch: '',
  participantSearch: '',
  participantWgFilter: 'all',
  participantStatusFilter: 'all',

  escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  },

  init() {
    this.checkDomainIntegrity();
    this.initTheme();
    GachaponSound.init();
    this.updateSoundButton();
    this.setupBackLink();
    this.renderStaticKpiVectors();
    this.renderThemeStudio();
    this.bindEvents();
    this.startBangkokClock();

    // Check Dual-Screen Pure Stage Mode (?stage=1)
    const params = new URLSearchParams(window.location.search);
    if (params.get('stage') === '1') {
      this.isDedicatedStageWindow = true;
      this.isStageMode = true;
      document.body.classList.add('pure-stage-mode');
      this.initStageRailsForViewport();
      GachaponAPI.connectStageStream((ev) => this.handleStageSyncEvent(ev));
    }

    // Keep Stage Drawers responsive when rotating mobile/tablet or resizing window
    window.addEventListener('resize', () => {
      if (this.isStageMode) {
        this._applyStageRailClasses();
      }
    });

    // Initialize Same-PC BroadcastChannel sync across control & stage tabs
    GachaponAPI.initBroadcastChannel((ev) => this.handleStageSyncEvent(ev));

    this.loadState(false);
    this.refreshIcons();

    // Close custom searchable dropdowns on outside click
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.s-select-wrapper')) {
        document.querySelectorAll('.s-select-wrapper.open').forEach(w => {
          w.classList.remove('open');
          const menu = w.querySelector('.s-select-menu');
          if (menu) menu.classList.add('hidden');
        });
      }
    });

    // Sync browser native fullscreen exit cleanly with single-screen Pure Stage Mode
    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement && this.enteredNativeFullscreen && this.isStageMode && !this.isDedicatedStageWindow) {
        this.enteredNativeFullscreen = false;
        this.isStageMode = false;
        document.body.classList.remove('pure-stage-mode', 'stage-left-collapsed', 'stage-right-collapsed');
        this._restoreNormalThemeCategory();
        this._applyStageRailClasses();
        this._syncStageButtonUI();
      }
    });

    // Keyboard shortcuts for Pure Stage Mode (Space/Enter = Draw/Close, ESC = Close/Exit Stage)
    document.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select';
      const overlay = document.getElementById('gachaRevealOverlay');
      const modalOpen = Boolean(overlay && !overlay.classList.contains('hidden'));

      if (e.key === 'Escape') {
        if (modalOpen) {
          this.closeRevealModal();
        } else if (this.isStageMode && !this.isDedicatedStageWindow) {
          this.toggleStageMode();
        }
      } else if (this.isStageMode && !isTyping && (e.code === 'Space' || e.key === 'Enter')) {
        e.preventDefault();
        if (modalOpen) {
          this.closeRevealModal();
        } else if (!this.isDedicatedStageWindow && !this.isDrawing) {
          this.handleDraw(1);
        }
      }
    });
  },

  setupBackLink() {
    const backEl = document.getElementById('backToRankingLink');
    if (backEl) {
      backEl.href = `${GachaponAPI.baseUrl}/`;
    }
  },

  /**
   * Public Demo Edition: Open for hosting on any localhost, LAN, or custom domain
   */
  checkDomainIntegrity() {},

  refreshIcons() {
    if (window.lucide) {
      window.lucide.createIcons();
    }
  },

  renderStaticKpiVectors() {
    const map = {
      kpiSvgGifts: GachaponSVG.kpiVectors.giftsRemaining,
      kpiSvgDraws: GachaponSVG.kpiVectors.drawsDone,
      kpiSvgEligible: GachaponSVG.kpiVectors.eligiblePool,
      kpiSvgGrand: GachaponSVG.kpiVectors.grandPrizes
    };
    Object.entries(map).forEach(([id, svg]) => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = svg;
    });
  },

  /**
   * Thai DateTime Formatter: "3 ธันวาคม 2569 23:59 น." (No Asia/Bangkok suffix)
   */
  formatThaiDateTime(dateObj, includeSeconds = false) {
    const d = dateObj instanceof Date ? dateObj : new Date();
    try {
      const bkk = new Date(d.toLocaleString('en-US', { timeZone: 'Asia/Bangkok' }));
      const day = bkk.getDate();
      const month = THAI_MONTH_NAMES[bkk.getMonth()];
      const yearBe = bkk.getFullYear() + 543;
      const hh = String(bkk.getHours()).padStart(2, '0');
      const mm = String(bkk.getMinutes()).padStart(2, '0');
      const ss = String(bkk.getSeconds()).padStart(2, '0');
      return includeSeconds
        ? `${day} ${month} ${yearBe} ${hh}:${mm}:${ss} น.`
        : `${day} ${month} ${yearBe} ${hh}:${mm} น.`;
    } catch (e) {
      return '-';
    }
  },

  startBangkokClock() {
    const el = document.getElementById('bangkokClock');
    if (!el) return;
    const tick = () => {
      el.textContent = this.formatThaiDateTime(new Date(), true);
    };
    tick();
    setInterval(tick, 1000);
  },

  toast(title, icon = 'success') {
    if (!window.Swal) return;
    Swal.mixin({
      toast: true,
      position: 'bottom-end',
      showConfirmButton: false,
      timer: 2400,
      timerProgressBar: true
    }).fire({ icon, title });
  },

  // Theme Toggle (Shared with main Ranking Dashboard via kmls_theme)
  initTheme() {
    const saved = localStorage.getItem('kmls_theme');
    if (saved === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    this.updateThemeIcon();
  },

  toggleDarkMode() {
    const isDark = document.documentElement.classList.toggle('dark');
    localStorage.setItem('kmls_theme', isDark ? 'dark' : 'light');
    this.updateThemeIcon();
    this.toast(isDark ? 'Dark Mode' : 'Light Mode', 'info');
  },

  updateThemeIcon() {
    const btn = document.getElementById('themeToggleBtn');
    if (!btn) return;
    const isDark = document.documentElement.classList.contains('dark');
    btn.innerHTML = isDark
      ? '<i data-lucide="sun" class="w-4 h-4 text-[#DAFF8D]"></i><span>Light</span>'
      : '<i data-lucide="moon" class="w-4 h-4 text-[#840017]"></i><span>Dark</span>';
    this.refreshIcons();
  },

  toggleSound() {
    const enabled = GachaponSound.toggle();
    this.updateSoundButton();
    this.toast(enabled ? 'เปิดเสียงเอฟเฟกต์แล้ว' : 'ปิดเสียงเอฟเฟกต์แล้ว', 'info');
  },

  updateSoundButton() {
    const btn = document.getElementById('soundToggleBtn');
    if (!btn) return;
    if (GachaponSound.enabled) {
      btn.innerHTML = '<i data-lucide="volume-2" class="w-4 h-4 shrink-0"></i><span>เปิดเสียง</span>';
    } else {
      btn.innerHTML = '<i data-lucide="volume-x" class="w-4 h-4 shrink-0"></i><span>ปิดเสียง</span>';
    }
    this.refreshIcons();
  },

  _syncStageButtonUI() {
    const btn = document.getElementById('stageModeBtn');
    if (!btn) return;
    btn.innerHTML = this.isStageMode
      ? '<i data-lucide="minimize-2" class="w-4 h-4 shrink-0"></i><span>ออกจอเวที</span>'
      : '<i data-lucide="maximize-2" class="w-4 h-4 shrink-0"></i><span>โหมดจอเวที</span>';
    btn.className = this.isStageMode
      ? 'px-3.5 py-2 bg-[#840017] hover:bg-[#B0001F] text-white rounded-md text-xs font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap'
      : 'px-3.5 py-2 bg-[#B28DFF] hover:bg-[#FF8DDA] text-slate-900 rounded-md text-xs font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap';
    this.refreshIcons();
  },

  _isMobileStageViewport() {
    return window.innerWidth < 1024;
  },

  initStageRailsForViewport() {
    const isMobile = this._isMobileStageViewport();
    // Auto-collapse side drawers on Mobile/Tablet (< 1024px) so Gachapon Machine fills screen;
    // Expand both rails on Desktop/TV (>= 1024px) for full 3-zone stage experience
    this.stageLeftCollapsed = isMobile;
    this.stageRightCollapsed = isMobile;
    this._applyStageRailClasses();
  },

  toggleStageRail(side, forceCollapsed = null) {
    if (!this.isStageMode) return;
    const isMobile = this._isMobileStageViewport();
    if (side === 'left') {
      const next = forceCollapsed !== null ? Boolean(forceCollapsed) : !this.stageLeftCollapsed;
      this.stageLeftCollapsed = next;
      if (isMobile && !next) this.stageRightCollapsed = true;
    } else if (side === 'right') {
      const next = forceCollapsed !== null ? Boolean(forceCollapsed) : !this.stageRightCollapsed;
      this.stageRightCollapsed = next;
      if (isMobile && !next) this.stageLeftCollapsed = true;
    }
    this._applyStageRailClasses();
    GachaponSound.playTick(side === 'left' ? 700 : 760, 0.035);
  },

  closeMobileStageDrawers() {
    if (!this.isStageMode) return;
    this.stageLeftCollapsed = true;
    this.stageRightCollapsed = true;
    this._applyStageRailClasses();
  },

  _applyStageRailClasses() {
    if (!document.body) return;
    document.body.classList.toggle('stage-left-collapsed', this.isStageMode && this.stageLeftCollapsed);
    document.body.classList.toggle('stage-right-collapsed', this.isStageMode && this.stageRightCollapsed);

    const backdrop = document.getElementById('stageDrawerBackdrop');
    if (backdrop) {
      const showBackdrop = this.isStageMode && this._isMobileStageViewport() && (!this.stageLeftCollapsed || !this.stageRightCollapsed);
      backdrop.classList.toggle('hidden', !showBackdrop);
    }
  },

  _restoreNormalThemeCategory() {
    if (this.themeCategory === 'tier') {
      const mObj = GachaponSVG.getMachineStyle(this.machineStyle);
      this.themeCategory = (mObj && mObj.group === 'zodiac') ? 'zodiac' : 'standard';
      this.renderThemeStudio();
    }
  },

  toggleStageMode() {
    this.isStageMode = !this.isStageMode;
    document.body.classList.toggle('pure-stage-mode', this.isStageMode);

    if (this.isStageMode) {
      this.initStageRailsForViewport();
      this.renderThemeStudio();
      this.renderStageRecentWinners();
      try {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen()
            .then(() => { this.enteredNativeFullscreen = true; })
            .catch(() => { this.enteredNativeFullscreen = false; });
        }
      } catch (e) { }
    } else {
      this.enteredNativeFullscreen = false;
      document.body.classList.remove('stage-left-collapsed', 'stage-right-collapsed');
      this._applyStageRailClasses();
      this._restoreNormalThemeCategory();
      try {
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => { });
        }
      } catch (e) { }
    }

    this._syncStageButtonUI();
    if (!this.isStageMode) {
      this.toast('กลับสู่โหมดควบคุมปกติแล้ว', 'info');
    }
  },

  openDualStageWindow() {
    const url = `${GachaponAPI.baseUrl}/gachapon?stage=1`;
    window.open(url, 'KMLS_Gachapon_Stage', 'noopener,width=1280,height=800');
    this.toast('เปิดหน้าต่างจอเวทีแยกแล้ว ลากขึ้นโปรเจกเตอร์ได้เลย!', 'success');
  },

  handleStageSyncEvent(ev) {
    if (!ev || !ev.type) return;

    if (ev.type === 'init' && ev.state) {
      this.applyState(ev.state);
      return;
    }

    if (ev.type === 'theme_update') {
      if (ev.theme) {
        this.machineStyle = ev.theme.machine_style || this.machineStyle;
        this.capsuleStyle = ev.theme.capsule_style || this.capsuleStyle;
        const mObj = GachaponSVG.getMachineStyle(this.machineStyle);
        if (mObj && mObj.group && this.themeCategory !== 'tier') {
          this.themeCategory = mObj.group;
        }
      }
      this.applyPageThemeVars();
      if (ev.state) {
        this.applyState(ev.state);
      } else {
        this.renderThemeStudio();
        this.renderMachine();
        this.renderStageRecentWinners();
        this.refreshIcons();
      }
      return;
    }

    if (ev.type === 'state_update') {
      if (ev.close_modal) this.closeRevealModal(false);
      if (ev.state) this.applyState(ev.state);
      return;
    }

    if (ev.type === 'stage_command') {
      if (ev.command === 'close_modal') {
        this.closeRevealModal(false);
      } else if (ev.command === 'selection_sync' && ev.gift_id) {
        this.selectedGiftId = ev.gift_id;
        const giftSel = document.getElementById('gachaGiftSelect');
        if (giftSel && Array.from(giftSel.options).some(o => o.value === ev.gift_id)) {
          giftSel.value = ev.gift_id;
          this.setupSearchableSelect('gachaGiftSelect', 'ค้นหาชื่อของขวัญหรือระดับรางวัล...');
        }
        this.updateTierBadgesUI(false);
        this.refreshIcons();
      }
      return;
    }

    if (ev.type === 'draw_event' && ev.drawn && ev.drawn.length) {
      // Deduplicate between BroadcastChannel and SSE
      if (ev.batch_id && ev.batch_id === this.lastHandledBatchId) return;
      if (this.isDrawing) return;
      this.lastHandledBatchId = ev.batch_id || null;
      this.playDrawChoreography(ev.drawn, ev.state || this.state);
    }
  },

  /**
   * Standard Custom Searchable Select (.s-select-*)
   */
  setupSearchableSelect(selectId, placeholderText = 'พิมพ์ค้นหาตัวเลือก...') {
    const selectEl = document.getElementById(selectId);
    if (!selectEl) return;
    selectEl.classList.add('hidden');

    let wrapper = document.getElementById(`s-wrap-${selectId}`);
    if (!wrapper) {
      wrapper = document.createElement('div');
      wrapper.id = `s-wrap-${selectId}`;
      wrapper.className = 's-select-wrapper w-full relative min-w-0';
      selectEl.parentNode.insertBefore(wrapper, selectEl);
    }

    const selectedOpt = selectEl.options[selectEl.selectedIndex] || selectEl.options[0];
    const selectedLabel = selectedOpt ? selectedOpt.textContent : 'เลือก...';

    const optionsHtml = Array.from(selectEl.options).map(opt => {
      const isSel = opt.value === selectEl.value;
      return `
        <div class="s-select-option flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-md cursor-pointer transition hover:bg-[#FFF0F3] dark:hover:bg-zinc-800 ${isSel ? 'selected bg-[#FFDCE2] text-[#840017] dark:bg-[#B0001F] dark:text-white font-bold' : 'text-slate-800 dark:text-slate-200'}" data-value="${this.escapeHtml(opt.value)}" data-label="${this.escapeHtml(opt.textContent)}">
          <span class="truncate">${this.escapeHtml(opt.textContent)}</span>
          ${isSel ? '<i data-lucide="check" class="w-4 h-4 shrink-0 text-[#FF0934] dark:text-white"></i>' : ''}
        </div>
      `;
    }).join('');

    wrapper.innerHTML = `
      <button type="button" class="s-select-trigger w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md border-2 border-[#FF8DA1] dark:border-[#B0001F] bg-white dark:bg-[#1C1219] text-slate-800 dark:text-white text-xs font-bold cursor-pointer transition hover:border-[#FF3558]">
        <span class="flex items-center gap-2 truncate min-w-0 flex-1 text-left">
          <i data-lucide="list-filter" class="w-4 h-4 shrink-0 text-[#FF3558]"></i>
          <span class="s-select-label truncate text-slate-800 dark:text-white font-bold">${this.escapeHtml(selectedLabel)}</span>
        </span>
        <i data-lucide="chevron-down" class="w-4 h-4 shrink-0 text-slate-500"></i>
      </button>
      <div class="s-select-menu hidden absolute top-[calc(100%+4px)] left-0 right-0 w-full min-w-[220px] bg-white dark:bg-[#1C1219] border-2 border-[#FF3558] rounded-md z-50 overflow-hidden">
        <div class="s-select-search-box flex items-center gap-2 px-2.5 py-2 bg-[#FFF0F3] dark:bg-zinc-800 border-b border-[#FFDCE2] dark:border-zinc-700">
          <i data-lucide="search" class="w-4 h-4 shrink-0 text-[#FF3558]"></i>
          <input type="text" class="s-select-search-input w-full bg-transparent text-xs font-medium text-slate-800 dark:text-white outline-none" placeholder="${this.escapeHtml(placeholderText)}">
        </div>
        <div class="s-select-list custom-scroll max-h-56 overflow-y-auto p-1">
          ${optionsHtml}
        </div>
      </div>
    `;

    const trigger = wrapper.querySelector('.s-select-trigger');
    const menu = wrapper.querySelector('.s-select-menu');
    const searchInput = wrapper.querySelector('.s-select-search-input');
    const listEl = wrapper.querySelector('.s-select-list');

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = wrapper.classList.contains('open');
      document.querySelectorAll('.s-select-wrapper.open').forEach(w => {
        w.classList.remove('open');
        const m = w.querySelector('.s-select-menu');
        if (m) m.classList.add('hidden');
      });
      if (!isOpen) {
        wrapper.classList.add('open');
        menu.classList.remove('hidden');
        searchInput.value = '';
        listEl.querySelectorAll('.s-select-option').forEach(o => o.classList.remove('hidden'));
        setTimeout(() => searchInput.focus(), 40);
      }
    });

    searchInput.addEventListener('click', (e) => e.stopPropagation());
    searchInput.addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase().trim();
      listEl.querySelectorAll('.s-select-option').forEach(optEl => {
        const lbl = (optEl.getAttribute('data-label') || '').toLowerCase();
        optEl.classList.toggle('hidden', Boolean(q && !lbl.includes(q)));
      });
    });

    listEl.querySelectorAll('.s-select-option').forEach(optEl => {
      optEl.addEventListener('click', (e) => {
        e.stopPropagation();
        const val = optEl.getAttribute('data-value');
        selectEl.value = val;
        selectEl.dispatchEvent(new Event('change'));
        wrapper.classList.remove('open');
        menu.classList.add('hidden');
        this.setupSearchableSelect(selectId, placeholderText);
        this.refreshIcons();
      });
    });

    this.refreshIcons();
  },

  bindEvents() {
    const giftSel = document.getElementById('gachaGiftSelect');
    if (giftSel) {
      giftSel.addEventListener('change', (e) => {
        this.selectedGiftId = e.target.value;
        this.updateTierBadgesUI();
      });
    }

    const wgSel = document.getElementById('gachaWgSelect');
    if (wgSel) {
      wgSel.addEventListener('change', (e) => {
        this.selectedWorkgroup = e.target.value;
      });
    }

    const noDupCb = document.getElementById('chkNoDuplicate');
    if (noDupCb) {
      noDupCb.addEventListener('change', (e) => {
        this.noDuplicate = e.target.checked;
      });
    }

    const deductCb = document.getElementById('chkDeductStock');
    if (deductCb) {
      deductCb.addEventListener('change', (e) => {
        this.deductStock = e.target.checked;
      });
    }

    const histSearch = document.getElementById('historySearchInput');
    if (histSearch) {
      histSearch.addEventListener('input', (e) => {
        this.historySearch = e.target.value;
        this.renderHistoryTab();
      });
    }

    const histTier = document.getElementById('historyTierFilter');
    if (histTier) {
      histTier.addEventListener('change', (e) => {
        this.historyTierFilter = e.target.value;
        this.renderHistoryTab();
      });
    }

    const giftSearch = document.getElementById('giftSearchInput');
    if (giftSearch) {
      giftSearch.addEventListener('input', (e) => {
        this.giftSearch = e.target.value;
        this.renderGiftsTab();
      });
    }

    const partSearch = document.getElementById('participantSearchInput');
    if (partSearch) {
      partSearch.addEventListener('input', (e) => {
        this.participantSearch = e.target.value;
        this.renderParticipantsTab();
      });
    }

    const partWg = document.getElementById('participantWgFilter');
    if (partWg) {
      partWg.addEventListener('change', (e) => {
        this.participantWgFilter = e.target.value;
        this.renderParticipantsTab();
      });
    }

    const partStatus = document.getElementById('participantStatusFilter');
    if (partStatus) {
      partStatus.addEventListener('change', (e) => {
        this.participantStatusFilter = e.target.value;
        this.renderParticipantsTab();
      });
    }
  },

  async loadState(showToast = false) {
    try {
      const data = await GachaponAPI.getState();
      this.applyState(data);
      if (showToast) this.toast('รีเฟรชข้อมูลตู้กาชาปองเรียบร้อย', 'success');
    } catch (err) {
      console.error('Gachapon load error:', err);
      this.toast('ไม่สามารถโหลดข้อมูลตู้กาชาปองได้', 'error');
    }
  },

  applyState(data) {
    this.state = data;
    if (data && data.theme) {
      this.machineStyle = data.theme.machine_style || this.machineStyle;
      this.capsuleStyle = data.theme.capsule_style || this.capsuleStyle;
      if (!this._themeCategoryInitialized) {
        this._themeCategoryInitialized = true;
        const mObj = GachaponSVG.getMachineStyle(this.machineStyle);
        this.themeCategory = (mObj && mObj.group === 'zodiac') ? 'zodiac' : 'standard';
      }
    }
    this.applyPageThemeVars();
    this.renderAuthBadge();
    this.renderKpis();
    this.populateSelects();
    this.renderThemeStudio();
    this.renderMachine();
    this.updateTierBadgesUI(false);
    this.renderHistoryTab();
    this.renderStageRecentWinners();
    this.renderGiftsTab();
    this.renderParticipantsTab();
    this.refreshIcons();
  },

  // ==========================================
  // GACHAPON THEME STUDIO (22 Machines x 22 Capsules + Stage Prize Tier Tab)
  // ==========================================
  applyPageThemeVars() {
    const ms = GachaponSVG.getMachineStyle(this.machineStyle);
    const mt = ms.modal || {};
    if (document.body) {
      if (mt.pageBgLight) document.body.style.setProperty('--gacha-page-bg-light', mt.pageBgLight);
      if (mt.pageBgDark) document.body.style.setProperty('--gacha-page-bg-dark', mt.pageBgDark);
    }
  },

  setThemeCategory(cat) {
    if (cat === 'tier') {
      this.themeCategory = 'tier';
    } else if (cat === 'zodiac') {
      this.themeCategory = 'zodiac';
    } else {
      this.themeCategory = 'standard';
    }
    this._themeCategoryInitialized = true;
    this.renderThemeStudio();
    this.refreshIcons();
    GachaponSound.playTick(this.themeCategory === 'tier' ? 900 : (this.themeCategory === 'zodiac' ? 820 : 640), 0.04);
  },

  async syncMatchingZodiacPair() {
    const ms = GachaponSVG.getMachineStyle(this.machineStyle);
    const cs = GachaponSVG.getCapsuleStyle(this.capsuleStyle);

    if (ms && ms.group === 'zodiac' && GachaponSVG.CAPSULE_STYLES[ms.key]) {
      this.capsuleStyle = ms.key;
    } else if (cs && cs.group === 'zodiac' && GachaponSVG.MACHINE_STYLES[cs.key]) {
      this.machineStyle = cs.key;
      this.applyPageThemeVars();
    } else {
      // Fallback: pick Rat zodiac pair if neither machine nor capsule is zodiac yet
      this.machineStyle = 'zodiac_rat';
      this.capsuleStyle = 'zodiac_rat';
      this.applyPageThemeVars();
    }

    this.renderThemeStudio();
    this.renderMachine();
    this.renderHistoryTab();
    this.renderStageRecentWinners();
    this.renderGiftsTab();
    this.refreshIcons();
    GachaponSound.playTick(880, 0.05);
    await this._persistAndBroadcastTheme();
  },

  renderStageTierPanel() {
    const panel = document.getElementById('stageTierPanel');
    if (!panel) return;
    const gifts = this.state?.gifts || [];
    const ctx = this.getSelectedTierContext();
    const totalRem = gifts.reduce((acc, g) => acc + Math.max(0, parseInt(g.remaining, 10) || 0), 0);
    const isAll = ctx.mode === 'all';

    const tiers = ['grand', 'special', 'standard', 'bonus'];
    const tierCardsHtml = tiers.map(tk => {
      const t = GachaponSVG.getTier(tk);
      const rem = gifts
        .filter(g => g.tier === tk)
        .reduce((acc, g) => acc + Math.max(0, parseInt(g.remaining, 10) || 0), 0);
      const isFocused = (ctx.mode !== 'all' && ctx.tier === tk);
      const isDim = (ctx.mode !== 'all' && !isFocused) || rem === 0;
      const stateCls = isFocused ? 'tier-active-focus' : (isDim ? 'tier-inactive' : 'tier-active-all');

      return `
        <button type="button" onclick="GachaponApp.selectStageTier('${tk}')" title="กรองสุ่มเฉพาะ${this.escapeHtml(t.label)}"
          class="stage-tier-card gacha-tier-pill ${stateCls} w-full p-2.5 rounded-md ${t.badgeClass} flex items-center justify-between gap-2.5 text-left">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="w-10 h-10 rounded-md bg-white/90 border border-black/15 inline-flex items-center justify-center shrink-0">
              ${GachaponSVG.renderMiniCapsule(tk, 'w-8 h-8', this.capsuleStyle)}
            </span>
            <div class="min-w-0">
              <div class="text-sm font-bold leading-tight truncate">${this.escapeHtml(t.label)}</div>
              <div class="text-[11px] font-bold opacity-85 mt-0.5">คงเหลือ ${rem} ชิ้น</div>
            </div>
          </div>
          ${isFocused ? '<i data-lucide="check-circle-2" class="w-5 h-5 shrink-0"></i>' : ''}
        </button>
      `;
    }).join('');

    panel.innerHTML = `
      <button type="button" onclick="GachaponApp.selectStageTier('auto')" title="สุ่มทุกรางวัลที่เหลือตามสัดส่วนจริง"
        class="stage-tier-card w-full p-2.5 rounded-md border-2 transition flex items-center justify-between gap-2 ${isAll
        ? 'bg-[#FF3558] text-white border-[#840017]'
        : 'bg-white dark:bg-[#1C1219] text-[#840017] dark:text-[#FF8DA1] border-[#FF8DA1] dark:border-[#B0001F] hover:bg-[#FFF0F3]'}">
        <div class="flex items-center gap-2 min-w-0">
          <i data-lucide="dices" class="w-4 h-4 shrink-0"></i>
          <span class="text-xs font-bold truncate">สุ่มทุกรางวัลทั้งหมด</span>
        </div>
        <span class="px-2 py-0.5 rounded text-[11px] font-bold shrink-0 ${isAll ? 'bg-white text-[#840017]' : 'bg-[#FFDCE2] text-[#840017]'}">${totalRem} ชิ้น</span>
      </button>
      <div class="space-y-2.5">
        ${tierCardsHtml}
      </div>
    `;
  },

  selectStageTier(target) {
    if (target === 'auto') {
      this.selectedGiftId = 'auto';
      const giftSel = document.getElementById('gachaGiftSelect');
      if (giftSel) {
        giftSel.value = 'auto';
        this.setupSearchableSelect('gachaGiftSelect', 'ค้นหาชื่อของขวัญหรือระดับรางวัล...');
      }
      this.updateTierBadgesUI(true);
      this.refreshIcons();
      GachaponSound.playTick(720, 0.045);
      return;
    }
    this.toggleTierBadge(target);
    GachaponSound.playTick(840, 0.045);
  },

  renderStageRecentWinners() {
    const listEl = document.getElementById('stageRecentList');
    const countEl = document.getElementById('stageRecentCount');
    const badgeEl = document.getElementById('stageRecentCountBadge');
    const confirmed = (this.state?.history || []).filter(h => h.status === 'confirmed');

    if (countEl) countEl.textContent = `${confirmed.length} รางวัล`;
    if (badgeEl) badgeEl.textContent = String(confirmed.length);
    if (!listEl) return;

    if (!confirmed.length) {
      listEl.innerHTML = `
        <div class="h-full min-h-[220px] flex flex-col items-center justify-center text-center px-3 py-8 rounded-md bg-[#FFF9FA] dark:bg-[#241520] border-2 border-dashed border-[#FFDCE2] dark:border-[#3D2231] space-y-2.5">
          ${GachaponSVG.renderMiniCapsule('grand', 'w-14 h-14', this.capsuleStyle)}
          <div class="text-sm font-bold text-[#840017] dark:text-[#FF8DA1]">รอผลการสุ่มรางวัล</div>
          <p class="text-xs text-slate-500 dark:text-pink-200/70">เมื่อหมุนตู้กาชาปอง รายชื่อผู้โชคดีและของขวัญล่าสุดจะแสดงที่นี่ทันที</p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = confirmed.slice(0, 30).map((h, idx) => {
      const gt = GachaponSVG.getTier(h.gift?.tier);
      const isLatest = idx === 0;
      const winnerName = h.winner ? h.winner.display_name : 'สุ่มของขวัญจากตู้';
      const winnerDept = h.winner ? (h.winner.department || h.winner.workgroup_name || '') : 'รับรางวัลกับเจ้าหน้าที่';

      return `
        <article class="stage-recent-card p-3 rounded-md border-2 ${gt.cardBg} flex items-start gap-2.5 transition">
          <div class="w-12 h-12 rounded-md bg-white/90 dark:bg-[#1C1219]/90 border border-[#FFDCE2] dark:border-[#3D2231] flex items-center justify-center shrink-0 mt-0.5">
            ${GachaponSVG.renderMiniCapsule(h.gift?.tier, 'w-10 h-10', this.capsuleStyle)}
          </div>
          <div class="min-w-0 flex-1 space-y-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="px-1.5 py-0.5 rounded bg-white dark:bg-[#1C1219] border border-[#FF8DA1] dark:border-[#B0001F] text-[#840017] dark:text-[#FF8DA1] text-[11px] font-bold leading-none">#${h.round_no}</span>
              <span class="px-2 py-0.5 rounded text-[11px] font-bold leading-none ${gt.badgeClass}">${this.escapeHtml(gt.label)}</span>
              ${isLatest ? '<span class="px-1.5 py-0.5 rounded bg-[#DAFF8D] text-[#840017] border border-[#840017]/40 text-[10px] font-bold leading-none">ล่าสุด</span>' : ''}
            </div>
            <div class="text-base xl:text-lg font-bold text-slate-900 dark:text-white leading-snug break-words">
              ${this.escapeHtml(winnerName)}
            </div>
            ${winnerDept ? `<div class="text-xs font-semibold text-emerald-800 dark:text-[#8DFFB2] truncate">${this.escapeHtml(winnerDept)}</div>` : ''}
            <div class="pt-1 border-t border-black/10 dark:border-white/10 text-sm xl:text-base font-bold text-[#840017] dark:text-[#FFDCE2] leading-snug flex items-start gap-1.5">
              <i data-lucide="gift" class="w-4 h-4 text-[#FF3558] shrink-0 mt-0.5"></i>
              <span class="break-words">${this.escapeHtml(h.gift?.name || '-')}</span>
            </div>
          </div>
        </article>
      `;
    }).join('');
  },

  renderThemeStudio() {
    const mWrap = document.getElementById('machineStylePicker');
    const cWrap = document.getElementById('capsuleStylePicker');
    const divEl = document.getElementById('themeStudioDivider');
    const tierPanel = document.getElementById('stageTierPanel');
    const lbl = document.getElementById('themeActiveLabel');
    const btnStd = document.getElementById('btnCatStandard');
    const btnZod = document.getElementById('btnCatZodiac');
    const btnTier = document.getElementById('btnCatTier');
    const btnMatch = document.getElementById('btnMatchZodiacPair');

    const curM = GachaponSVG.getMachineStyle(this.machineStyle);
    const curC = GachaponSVG.getCapsuleStyle(this.capsuleStyle);
    const cat = (this.themeCategory === 'tier' && this.isStageMode)
      ? 'tier'
      : (this.themeCategory === 'zodiac' ? 'zodiac' : 'standard');

    if (lbl) {
      lbl.textContent = curM.name === curC.name ? curM.name : `${curM.name} | ${curC.short}`;
    }

    if (btnStd && btnZod) {
      const actCls = 'gacha-cat-btn active px-2.5 py-1.5 rounded-md text-[11px] font-bold border-2 border-[#840017] bg-[#FF3558] text-white transition flex items-center justify-center gap-1.5 whitespace-nowrap';
      const idleCls = 'gacha-cat-btn px-2.5 py-1.5 rounded-md text-[11px] font-bold border-2 border-[#FFDCE2] dark:border-[#3D2231] bg-white dark:bg-[#1C1219] text-[#840017] dark:text-[#FF8DA1] hover:border-[#FF8DA1] transition flex items-center justify-center gap-1.5 whitespace-nowrap';
      btnStd.className = cat === 'standard' ? actCls : idleCls;
      btnZod.className = cat === 'zodiac' ? actCls : idleCls;
      if (btnTier) {
        btnTier.className = `stage-only-inline ${cat === 'tier' ? actCls : idleCls}`;
      }
    }

    if (btnMatch) {
      const isPaired = curM.group === 'zodiac' && this.capsuleStyle === curM.key;
      const showPairBtn = this.isStageMode
        ? (cat === 'zodiac' || curM.group === 'zodiac')
        : (curM.group === 'zodiac' && !isPaired);

      btnMatch.classList.toggle('hidden', !showPairBtn);
      btnMatch.classList.toggle('inline-flex', showPairBtn);
      if (this.isStageMode) {
        btnMatch.title = isPaired ? 'จับคู่ลูกนักษัตรตรงกับตู้แล้ว' : 'จับคู่ลูกกาชาปองให้ตรงกับตู้นักษัตรเดียวกัน';
        btnMatch.className = `${showPairBtn ? 'inline-flex' : 'hidden'} px-2 py-1 rounded-md text-[10px] font-bold border transition items-center justify-center gap-1 whitespace-nowrap ${isPaired
          ? 'bg-[#FFDCE2] text-[#840017] border-[#FF3558]'
          : 'bg-[#8DFFB2] hover:bg-[#DAFF8D] text-emerald-950 border-emerald-700'}`;
      }
    }

    // Tab 3 (Stage/TV Mode Only): Show Prize Tier Badge Panel and hide theme pickers
    const isTierTab = cat === 'tier';
    if (mWrap) mWrap.classList.toggle('hidden', isTierTab);
    if (cWrap) cWrap.classList.toggle('hidden', isTierTab);
    if (divEl) divEl.classList.toggle('hidden', isTierTab);
    if (tierPanel) tierPanel.classList.toggle('hidden', !isTierTab);

    if (isTierTab) {
      this.renderStageTierPanel();
      return;
    }

    const machinesList = GachaponThemes.getMachinesByGroup(cat);
    const capsulesList = GachaponThemes.getCapsulesByGroup(cat);

    if (mWrap) {
      mWrap.className = cat === 'zodiac'
        ? 'grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-1.5'
        : 'grid grid-cols-2 sm:grid-cols-5 gap-1.5';

      mWrap.innerHTML = machinesList.map(ms => {
        const isAct = ms.key === this.machineStyle;
        const shortLbl = ms.short || ms.name;
        if (ms.zodiacAsset) {
          const imgUrl = GachaponThemes.zodiacUrl(ms.zodiacAsset);
          return `
            <button type="button" onclick="GachaponApp.setMachineStyle('${ms.key}')" title="ตู้กาชาปอง ${this.escapeHtml(ms.name)}"
              class="gacha-swatch-btn ${isAct ? 'active' : ''} flex flex-col items-center justify-center gap-1 p-1.5 rounded-md bg-white dark:bg-[#1C1219] border-2 border-[#FFDCE2] dark:border-[#3D2231]">
              <span class="swatch-zodiac-chip w-full h-9 rounded-sm border border-[#840017]/25 flex items-center justify-center overflow-hidden" style="background:${ms.zodiacBg || '#FFF0F3'}">
                <img src="${imgUrl}" alt="${this.escapeHtml(ms.name)}" class="swatch-zodiac-img w-8 h-8 object-contain block"/>
              </span>
              <span class="swatch-text-label text-[10.5px] font-bold leading-tight text-slate-800 dark:text-slate-200 w-full text-center whitespace-nowrap">${this.escapeHtml(shortLbl)}</span>
            </button>
          `;
        }
        return `
          <button type="button" onclick="GachaponApp.setMachineStyle('${ms.key}')" title="${this.escapeHtml(ms.name)} (${this.escapeHtml(ms.tag)})"
            class="gacha-swatch-btn ${isAct ? 'active' : ''} flex flex-col items-center gap-1 p-1.5 rounded-md bg-white dark:bg-[#1C1219] border-2 border-[#FFDCE2] dark:border-[#3D2231]">
            <span class="swatch-color-chip w-full h-5 rounded-sm border border-[#840017]/50 block" style="background:${ms.swatch}">
              <span class="stage-crest-overlay items-center justify-center">${GachaponSVG.renderThemeCrest(ms.key, 'w-8 h-8')}</span>
            </span>
            <span class="swatch-text-label text-[10px] font-bold leading-tight text-slate-800 dark:text-slate-200 w-full text-center">${this.escapeHtml(shortLbl)}</span>
          </button>
        `;
      }).join('');
    }

    if (cWrap) {
      cWrap.className = cat === 'zodiac'
        ? 'grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-1.5'
        : 'grid grid-cols-2 sm:grid-cols-5 gap-1.5';

      cWrap.innerHTML = capsulesList.map(cs => {
        const isAct = cs.key === this.capsuleStyle;
        const sizeCls = cs.zodiacAsset ? 'w-7 h-7' : 'w-6 h-6';
        return `
          <button type="button" onclick="GachaponApp.setCapsuleStyle('${cs.key}')" title="รูปแบบลูกกาชาปอง: ${this.escapeHtml(cs.name)}"
            class="gacha-swatch-btn ${isAct ? 'active' : ''} flex flex-col items-center justify-center gap-1 px-1.5 py-1.5 rounded-md bg-white dark:bg-[#1C1219] border-2 border-[#FFDCE2] dark:border-[#3D2231]">
            ${GachaponSVG.renderMiniCapsule('grand', sizeCls, cs.key)}
            <span class="swatch-text-label text-[10.5px] font-bold leading-tight text-slate-800 dark:text-slate-200 w-full text-center whitespace-nowrap">${this.escapeHtml(cs.short)}</span>
          </button>
        `;
      }).join('');
    }
  },

  async setMachineStyle(styleKey) {
    if (!GachaponSVG.MACHINE_STYLES[styleKey]) return;
    this.machineStyle = styleKey;
    this.applyPageThemeVars();
    this.renderThemeStudio();
    this.renderMachine();
    GachaponSound.playTick(680, 0.05);
    await this._persistAndBroadcastTheme();
  },

  async setCapsuleStyle(styleKey) {
    if (!GachaponSVG.CAPSULE_STYLES[styleKey]) return;
    this.capsuleStyle = styleKey;
    this.renderThemeStudio();
    this.renderMachine();
    this.renderHistoryTab();
    this.renderStageRecentWinners();
    this.renderGiftsTab();
    this.refreshIcons();
    GachaponSound.playTick(760, 0.05);
    await this._persistAndBroadcastTheme();
  },

  async _persistAndBroadcastTheme() {
    const themePayload = { machine_style: this.machineStyle, capsule_style: this.capsuleStyle };
    GachaponAPI.postLocalSync({ type: 'theme_update', theme: themePayload });

    try {
      const res = await GachaponAPI.saveTheme(this.machineStyle, this.capsuleStyle);
      if (res.state) this.state = res.state;
      if (!this.isStageMode) {
        this.toast(`เปลี่ยนธีมเป็น ${GachaponSVG.getMachineStyle(this.machineStyle).name} แล้ว`, 'success');
      }
    } catch (err) {
      if (!this.isStageMode) {
        this.toast(err.message || 'ไม่สามารถบันทึกธีมได้', 'warning');
      }
    }
  },

  // ==========================================
  // PUBLIC OPEN MODE (NO PIN LOCK)
  // ==========================================
  renderAuthBadge() {
    const lockBanner = document.getElementById('hostLockNotice');
    if (lockBanner) lockBanner.classList.add('hidden');
  },

  async promptHostAuth(onSuccessCallback = null) {
    if (typeof onSuccessCallback === 'function') {
      onSuccessCallback();
    }
  },

  // ==========================================
  // KPI & MACHINE RENDERING
  // ==========================================
  renderKpis() {
    const s = this.state?.summary;
    if (!s) return;

    const setEl = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    setEl('kpiGiftsRemaining', `${s.total_gifts_remaining} ชิ้น`);
    setEl('kpiGiftsSub', `จากทั้งหมด ${s.total_gifts_initial} ชิ้น (${s.total_gift_types} รายการ)`);
    setEl('kpiDrawsDone', `${s.total_draws_confirmed} รางวัล`);
    setEl('kpiDrawsSub', `อัปเดตล่าสุด ${this.state.updated_at || '-'}`);
    const exclTxt = s.manual_excluded_count > 0 ? ` • งดสิทธิ์ ${s.manual_excluded_count}` : '';
    setEl('kpiEligiblePool', `${s.eligible_participants} คน`);
    setEl('kpiEligibleSub', `ทั้งหมด ${s.total_participants} คน (ได้รางวัลแล้ว ${s.won_or_forfeited_participants}${exclTxt})`);
    setEl('kpiGrandRemaining', `${s.grand_remaining} ชิ้น`);
    setEl('kpiGrandSub', `รางวัลพิเศษคงเหลือ ${s.special_remaining} ชิ้น`);
  },

  getSelectedTierContext() {
    const gifts = this.state?.gifts || [];
    const sel = this.selectedGiftId || 'auto';

    if (sel === 'auto') {
      const totalRem = gifts.reduce((acc, g) => acc + Math.max(0, parseInt(g.remaining, 10) || 0), 0);
      return { mode: 'all', tier: null, remaining: totalRem, label: totalRem > 0 ? 'READY' : 'EMPTY' };
    }

    if (sel.startsWith('tier:')) {
      const tier = sel.slice(5);
      const tierRem = gifts
        .filter(g => g.tier === tier)
        .reduce((acc, g) => acc + Math.max(0, parseInt(g.remaining, 10) || 0), 0);
      return { mode: 'tier', tier, remaining: tierRem, label: tier.toUpperCase() };
    }

    const found = gifts.find(g => g.id === sel);
    if (found) {
      const rem = Math.max(0, parseInt(found.remaining, 10) || 0);
      return { mode: 'gift', tier: found.tier || 'standard', remaining: rem, label: (found.tier || 'GIFT').toUpperCase() };
    }

    const totalRem = gifts.reduce((acc, g) => acc + Math.max(0, parseInt(g.remaining, 10) || 0), 0);
    return { mode: 'all', tier: null, remaining: totalRem, label: totalRem > 0 ? 'READY' : 'EMPTY' };
  },

  updateTierBadgesUI(broadcast = true) {
    if (!this.state) return;
    const gifts = this.state.gifts || [];
    const ctx = this.getSelectedTierContext();
    const tiers = ['grand', 'special', 'standard', 'bonus'];

    tiers.forEach(t => {
      const el = document.getElementById(`tierBadge-${t}`);
      if (!el) return;
      const checkIcon = el.querySelector('.tier-check-icon');
      const tierRem = gifts
        .filter(g => g.tier === t)
        .reduce((acc, g) => acc + Math.max(0, parseInt(g.remaining, 10) || 0), 0);

      el.classList.remove('tier-active-focus', 'tier-active-all', 'tier-inactive');

      if (ctx.mode === 'all') {
        if (tierRem > 0) {
          el.classList.add('tier-active-all');
        } else {
          el.classList.add('tier-inactive');
        }
        el.setAttribute('aria-pressed', 'false');
        if (checkIcon) checkIcon.classList.add('hidden');
      } else {
        const isMatched = (ctx.tier === t);
        if (isMatched) {
          el.classList.add('tier-active-focus');
          el.setAttribute('aria-pressed', 'true');
          if (checkIcon) checkIcon.classList.remove('hidden');
        } else {
          el.classList.add('tier-inactive');
          el.setAttribute('aria-pressed', 'false');
          if (checkIcon) checkIcon.classList.add('hidden');
        }
      }
    });

    // Keep Stage Mode Tab 3 Prize Tier Panel in sync
    if (this.isStageMode && this.themeCategory === 'tier') {
      this.renderStageTierPanel();
    }

    // Keep Machine LED display synced with currently selected gift/tier
    if (!this.isDrawing) {
      const ledEl = document.getElementById('gachaLedText');
      if (ledEl) {
        ledEl.textContent = `ของขวัญพร้อมสุ่ม ${ctx.remaining} รางวัล`;
      }
    }
    if (broadcast) {
      GachaponAPI.postLocalSync({ type: 'stage_command', command: 'selection_sync', gift_id: this.selectedGiftId });
      if (this.state?.authenticated && !this.isDedicatedStageWindow) {
        GachaponAPI.sendStageCommand('selection_sync', { gift_id: this.selectedGiftId }).catch(() => { });
      }
    }
  },

  toggleTierBadge(tier) {
    const targetVal = `tier:${tier}`;
    const nextVal = (this.selectedGiftId === targetVal) ? 'auto' : targetVal;
    this.selectedGiftId = nextVal;

    const giftSel = document.getElementById('gachaGiftSelect');
    if (giftSel) {
      giftSel.value = nextVal;
      this.setupSearchableSelect('gachaGiftSelect', 'ค้นหาชื่อของขวัญหรือระดับรางวัล...');
    }
    this.updateTierBadgesUI();
    this.refreshIcons();
  },

  renderMachine(dispensedTier = 'grand', ledOverride = null) {
    const mount = document.getElementById('gachaMachineMount');
    if (!mount) return;
    const ctx = this.getSelectedTierContext();
    const ledText = ledOverride || `ของขวัญพร้อมสุ่ม ${ctx.remaining} รางวัล`;
    mount.innerHTML = GachaponSVG.renderMachine(
      this.state?.gifts || [],
      dispensedTier,
      ledText,
      this.machineStyle,
      this.capsuleStyle
    );
  },

  populateSelects() {
    if (!this.state) return;
    const gifts = this.state.gifts || [];
    const wgs = this.state.workgroups || [];

    // 1. Target Gift Selector
    const giftSel = document.getElementById('gachaGiftSelect');
    if (giftSel) {
      const prev = this.selectedGiftId || 'auto';
      const opts = [
        '<option value="auto">สุ่มอัตโนมัติ (ทุกรางวัลที่เหลือตามสัดส่วนจริง)</option>',
        '<option value="tier:grand">สุ่มเฉพาะระดับ รางวัลใหญ่</option>',
        '<option value="tier:special">สุ่มเฉพาะระดับ รางวัลพิเศษ</option>',
        '<option value="tier:standard">สุ่มเฉพาะระดับ รางวัลทั่วไป</option>',
        '<option value="tier:bonus">สุ่มเฉพาะระดับ ขวัญถุง</option>'
      ];
      gifts.forEach(g => {
        const tierObj = GachaponSVG.getTier(g.tier);
        const rem = parseInt(g.remaining, 10) || 0;
        const label = `[${tierObj.shortLabel}] ${g.name} (เหลือ ${rem}/${g.quantity})`;
        opts.push(`<option value="${this.escapeHtml(g.id)}">${this.escapeHtml(label)}</option>`);
      });
      giftSel.innerHTML = opts.join('');
      const hasPrev = Array.from(giftSel.options).some(o => o.value === prev);
      giftSel.value = hasPrev ? prev : 'auto';
      this.selectedGiftId = giftSel.value;
      this.setupSearchableSelect('gachaGiftSelect', 'ค้นหาชื่อของขวัญหรือระดับรางวัล...');
    }

    // 2. Workgroup Target Filter (for Prize + Staff Draw)
    const wgSel = document.getElementById('gachaWgSelect');
    if (wgSel) {
      const prev = this.selectedWorkgroup || 'all';
      const opts = [`<option value="all">ทุกกลุ่มงานทั้งหมด (${wgs.length} กลุ่มงาน)</option>`];
      wgs.forEach(w => {
        opts.push(`<option value="${this.escapeHtml(w)}">${this.escapeHtml(w)}</option>`);
      });
      wgSel.innerHTML = opts.join('');
      const hasPrev = Array.from(wgSel.options).some(o => o.value === prev);
      wgSel.value = hasPrev ? prev : 'all';
      this.selectedWorkgroup = wgSel.value;
      this.setupSearchableSelect('gachaWgSelect', 'ค้นหากลุ่มงานเป้าหมาย...');
    }

    // 3. History Tier Filter
    const histTier = document.getElementById('historyTierFilter');
    if (histTier && !histTier.dataset.initialized) {
      histTier.dataset.initialized = '1';
      this.setupSearchableSelect('historyTierFilter', 'ค้นหาระดับรางวัล...');
    }

    // 4. Participant Workgroup Filter (Tab 3)
    const partWg = document.getElementById('participantWgFilter');
    if (partWg) {
      const prev = this.participantWgFilter || 'all';
      const opts = [`<option value="all">ทุกกลุ่มงาน (${wgs.length} กลุ่ม)</option>`];
      wgs.forEach(w => {
        opts.push(`<option value="${this.escapeHtml(w)}">${this.escapeHtml(w)}</option>`);
      });
      partWg.innerHTML = opts.join('');
      const hasPrev = Array.from(partWg.options).some(o => o.value === prev);
      partWg.value = hasPrev ? prev : 'all';
      this.participantWgFilter = partWg.value;
      this.setupSearchableSelect('participantWgFilter', 'ค้นหาชื่อกลุ่มงาน...');
    }

    // 5. Participant Status Filter (Tab 3)
    const partStatus = document.getElementById('participantStatusFilter');
    if (partStatus && !partStatus.dataset.initialized) {
      partStatus.dataset.initialized = '1';
      this.setupSearchableSelect('participantStatusFilter', 'ค้นหาสถานะสิทธิ์...');
    }
  },

  setDrawMode(mode) {
    this.drawMode = mode;
    const btnBoth = document.getElementById('btnModePrizeStaff');
    const btnGift = document.getElementById('btnModeGiftOnly');
    const wgWrap = document.getElementById('workgroupSelectWrap');
    const noDupWrap = document.getElementById('noDupRuleWrap');

    if (mode === 'prize_and_staff') {
      if (btnBoth) btnBoth.className = 'flex-1 py-2 px-3 rounded-md text-xs font-bold bg-[#FF3558] text-white border border-[#840017] transition flex items-center justify-center gap-1.5 whitespace-nowrap';
      if (btnGift) btnGift.className = 'flex-1 py-2 px-3 rounded-md text-xs font-bold bg-[#FFF0F3] dark:bg-zinc-800 text-[#840017] dark:text-[#FF8DA1] border border-[#FF8DA1] dark:border-pink-900 hover:bg-[#FFDCE2] transition flex items-center justify-center gap-1.5 whitespace-nowrap';
      if (wgWrap) wgWrap.classList.remove('hidden');
      if (noDupWrap) noDupWrap.classList.remove('hidden');
    } else {
      if (btnGift) btnGift.className = 'flex-1 py-2 px-3 rounded-md text-xs font-bold bg-[#FF3558] text-white border border-[#840017] transition flex items-center justify-center gap-1.5 whitespace-nowrap';
      if (btnBoth) btnBoth.className = 'flex-1 py-2 px-3 rounded-md text-xs font-bold bg-[#FFF0F3] dark:bg-zinc-800 text-[#840017] dark:text-[#FF8DA1] border border-[#FF8DA1] dark:border-pink-900 hover:bg-[#FFDCE2] transition flex items-center justify-center gap-1.5 whitespace-nowrap';
      if (wgWrap) wgWrap.classList.add('hidden');
      if (noDupWrap) noDupWrap.classList.add('hidden');
    }
    this.refreshIcons();
  },

  switchTab(tabName) {
    this.currentTab = tabName;
    ['history', 'gifts', 'participants'].forEach(t => {
      const btn = document.getElementById(`gtab-${t}`);
      const panel = document.getElementById(`panel-${t}`);
      if (panel) panel.classList.toggle('hidden', t !== tabName);
      if (btn) {
        if (t === tabName) {
          btn.className = 'w-full py-2.5 px-3 rounded-md text-xs font-bold transition text-white bg-flat-pink-primary flex items-center justify-center gap-1.5 whitespace-nowrap';
        } else {
          btn.className = 'w-full py-2.5 px-3 rounded-md text-xs font-bold transition text-slate-700 dark:text-slate-300 hover:bg-[#FFF0F3] dark:hover:bg-zinc-800 flex items-center justify-center gap-1.5 whitespace-nowrap';
        }
      }
    });
    this.refreshIcons();
  },

  // ==========================================
  // 4-TIER ESCALATING SUSPENSE GACHAPON DRAW ENGINE
  // ==========================================
  async handleDraw(count = 1) {
    if (this.isDrawing) return;
    if (this.isDedicatedStageWindow) return;

    if (!this.state?.authenticated) {
      await this.promptHostAuth(() => this.handleDraw(count));
      return;
    }

    this.isDrawing = true;
    this.setDrawButtonsDisabled(true);

    try {
      // 1. Fetch authoritative CSPRNG draw immediately so animation speed & effects match exact prize tier
      const apiRes = await GachaponAPI.draw({
        mode: this.drawMode,
        count,
        gift_id: this.selectedGiftId,
        workgroup_filter: this.selectedWorkgroup,
        no_duplicate: this.noDuplicate,
        deduct_stock: this.deductStock
      });

      const drawn = apiRes.drawn || [];
      this.lastHandledBatchId = apiRes.batch_id || null;

      // Sync instantly to any open Dual-Screen Stage tab on same PC
      GachaponAPI.postLocalSync({
        type: 'draw_event',
        batch_id: apiRes.batch_id,
        drawn,
        state: apiRes.state
      });

      // Run tiered visual + audio choreography
      await this.playDrawChoreography(drawn, apiRes.state);
    } catch (err) {
      const wrap = document.getElementById('gachaMachineMount');
      if (wrap) {
        wrap.classList.remove(
          'machine-spinning', 'machine-dropping',
          'spin-tier-grand', 'spin-tier-special', 'spin-tier-standard', 'spin-tier-bonus'
        );
      }
      this.renderMachine();
      if (err.status === 403) {
        GachaponAPI.setPin('');
        await this.loadState(false);
      }
      Swal.fire({
        title: '<span class="text-base font-bold text-[#840017]">ไม่สามารถสุ่มได้</span>',
        text: err.message || 'เกิดข้อผิดพลาดในการสุ่มรางวัล',
        icon: 'warning',
        confirmButtonText: 'ตกลง',
        confirmButtonColor: '#FF3558'
      });
      this.isDrawing = false;
      this.setDrawButtonsDisabled(false);
    }
  },

  async playDrawChoreography(drawnItems, nextState) {
    if (!drawnItems || !drawnItems.length) return;
    this.isDrawing = true;
    this.setDrawButtonsDisabled(true);

    const wrap = document.getElementById('gachaMachineMount');
    const tierPriority = { grand: 0, special: 1, standard: 2, bonus: 3 };
    const topRecord = [...drawnItems].sort(
      (a, b) => (tierPriority[a.gift?.tier] ?? 9) - (tierPriority[b.gift?.tier] ?? 9)
    )[0];
    const topTier = topRecord?.gift?.tier || 'standard';
    const profile = this.TIER_EFFECT_PROFILES[topTier] || this.TIER_EFFECT_PROFILES.standard;

    try {
      // STAGE 1: Tier-Paced Crank Spin & Vigorous Capsule Tumbling
      const ledEl = document.getElementById('gachaLedText');
      if (ledEl) {
        ledEl.textContent = drawnItems.length > 1 ? `SPINNING x${drawnItems.length}...` : profile.ledSpin;
      }
      if (wrap) {
        wrap.classList.remove(
          'machine-dropping', 'machine-spinning',
          'spin-tier-grand', 'spin-tier-special', 'spin-tier-standard', 'spin-tier-bonus'
        );
        void wrap.offsetWidth;
        wrap.classList.add('machine-spinning', profile.spinClass);
      }
      GachaponSound.playCrank(topTier);

      await new Promise(r => setTimeout(r, profile.spinMs));

      // STAGE 2: Chute Flap Swing Open & Exact Tier Capsule Bounce Drop
      if (nextState) {
        this.state = nextState;
      }
      this.renderMachine(topTier, profile.ledDrop);
      if (wrap) {
        wrap.classList.remove(
          'machine-spinning',
          'spin-tier-grand', 'spin-tier-special', 'spin-tier-standard', 'spin-tier-bonus'
        );
        void wrap.offsetWidth;
        wrap.classList.add('machine-dropping');
      }
      GachaponSound.playDrop(topTier);

      await new Promise(r => setTimeout(r, profile.dropMs));

      // Update dashboard panels behind modal & launch Stage 3-4 Tiered Reveal Modal
      if (nextState) {
        this.applyState(nextState);
      }
      this.openRevealModal(drawnItems, topTier);
    } finally {
      this.isDrawing = false;
      this.setDrawButtonsDisabled(false);
    }
  },

  setDrawButtonsDisabled(disabled) {
    ['btnDraw1', 'btnDraw3', 'btnDraw5', 'btnDraw10'].forEach(id => {
      const btn = document.getElementById(id);
      if (btn) {
        btn.disabled = disabled;
        btn.classList.toggle('opacity-60', disabled);
        btn.classList.toggle('cursor-not-allowed', disabled);
      }
    });
  },

  _clearRevealTimers() {
    (this.activeRevealTimers || []).forEach(id => clearTimeout(id));
    this.activeRevealTimers = [];
    if (this.activeSlotInterval) {
      clearInterval(this.activeSlotInterval);
      this.activeSlotInterval = null;
    }
  },

  openRevealModal(drawnItems, topTier = 'standard') {
    this._clearRevealTimers();
    const overlay = document.getElementById('gachaRevealOverlay');
    const content = document.getElementById('gachaRevealContent');
    if (!overlay || !content || !drawnItems.length) return;

    const isSingle = drawnItems.length === 1;
    const t = GachaponSVG.getTier(topTier);
    const ms = GachaponSVG.getMachineStyle(this.machineStyle);
    const cs = GachaponSVG.getCapsuleStyle(this.capsuleStyle);
    const mt = ms.modal || {};
    const profile = this.TIER_EFFECT_PROFILES[topTier] || this.TIER_EFFECT_PROFILES.standard;
    const isGrand = topTier === 'grand';

    const modalVarsStyle = [
      `border-color:${mt.border || '#FF3558'}`,
      `--modal-border:${mt.border || '#FF3558'}`,
      `--modal-stage-light:${mt.stageBgLight || '#FFF9FA'}`,
      `--modal-stage-dark:${mt.stageBgDark || '#241520'}`,
      `--modal-stage-border:${mt.stageBorder || '#FFDCE2'}`,
      `--modal-suspense-light:${mt.suspenseBgLight || '#FFF0F3'}`,
      `--modal-suspense-dark:${mt.suspenseBgDark || '#281722'}`,
      `--modal-accent-light:${mt.accentTextLight || '#840017'}`,
      `--modal-accent-dark:${mt.accentTextDark || '#FF8DA1'}`
    ].join(';');

    const headerStyle = `background:${mt.headerGrad || 'linear-gradient(90deg, #DC0027 0%, #FF3558 100%)'};color:${mt.headerText || '#FFFFFF'};`;
    const primaryBtnStyle = `background:${mt.btnBg || '#FF3558'};color:${mt.btnText || '#FFFFFF'};border:2px solid ${mt.btnBorder || '#840017'};`;
    const themeCrestHtml = GachaponSVG.renderThemeCrest(this.machineStyle, 'w-8 h-8 sm:w-9 sm:h-9');
    const themeTagText = ms.name === cs.name ? ms.name : `${ms.name} | ${cs.name}`;

    if (isSingle) {
      const item = drawnItems[0];
      const gt = GachaponSVG.getTier(item.gift?.tier);
      const hasWinner = Boolean(item.winner);

      content.innerHTML = `
        <div class="gacha-reveal-card pure-stage-single w-full max-w-xl bg-white dark:bg-[#1C1219] rounded-md border-2 ${isGrand ? 'gacha-grand-spotlight' : ''} overflow-hidden" style="${modalVarsStyle}">
          <div class="px-5 py-3.5 flex items-center justify-between gap-2" style="${headerStyle}">
            <div class="flex items-center gap-2.5 font-bold text-sm sm:text-base min-w-0">
              ${themeCrestHtml}
              <span class="truncate">ยินดีด้วย! ผลการสุ่มรอบที่ #${item.round_no}</span>
            </div>
            <span class="px-3 py-1 rounded-md text-xs font-bold shrink-0 ${gt.badgeClass}">${this.escapeHtml(gt.label)}</span>
          </div>

          <div class="p-5 sm:p-7 text-center space-y-4">
            <!-- Dedicated Theme-Harmonized Zero-Overlap Sparkling Capsule Showcase Stage -->
            <div class="gacha-capsule-stage">
              <div id="revealCrackBox" class="gacha-crack-wrap pure-stage-crack ${profile.suspenseClass}">
                ${GachaponSVG.renderCrackCapsule(item.gift?.tier, this.capsuleStyle, this.machineStyle)}
              </div>
              <div class="pure-stage-hide-btn gacha-modal-theme-chip inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-white/90 dark:bg-[#1C1219]/90 border text-[10px] font-bold gacha-theme-accent-text" style="border-color:${mt.stageBorder || '#FFDCE2'};">
                <span>${this.escapeHtml(themeTagText)}</span>
              </div>
            </div>

            <!-- Suspense Teaser Banner (Visible during Pre-Crack Drumroll) -->
            <div id="revealSuspenseBanner" class="gacha-suspense-box py-3 px-4 rounded-md">
              <div class="text-sm sm:text-base font-bold gacha-theme-accent-text">
                ${this.escapeHtml(profile.suspenseTitle)}
              </div>
              <div class="text-xs text-slate-600 dark:text-slate-300 mt-1">
                ${isGrand ? 'เตรียมรับชมรางวัลใหญ่ประจำงานปีใหม่!' : 'กำลังเปิดเผยผลรางวัล...'}
              </div>
            </div>

            <!-- Final Result Body (Revealed dramatically right as capsule cracks open!) -->
            <div id="revealFinalBody" class="hidden space-y-4 fade-in">
              <!-- Gift Title Box -->
              <div class="p-4 sm:p-5 rounded-md border-2 ${gt.cardBg}">
                <div class="text-xs font-bold gacha-theme-accent-text uppercase tracking-wide">ของขวัญปีใหม่ที่ได้รับ</div>
                <div class="text-2xl sm:text-3xl font-bold text-[#1E1B24] dark:text-white mt-1.5 leading-snug">
                  ${this.escapeHtml(item.gift?.name)}
                </div>
                ${item.gift?.description ? `<p class="text-xs sm:text-sm text-slate-600 dark:text-pink-200/70 mt-1">${this.escapeHtml(item.gift.description)}</p>` : ''}
              </div>

              ${hasWinner ? `
                <!-- Winner Spotlight Box -->
                <div id="revealWinnerCard" class="p-5 rounded-md bg-[#EAFFEF] dark:bg-[#13241C] border-2 border-[#10B981]">
                  <div class="text-xs sm:text-sm font-bold text-emerald-800 dark:text-[#8DFFB2] flex items-center justify-center gap-1.5">
                    <i data-lucide="award" class="w-4 h-4"></i>
                    <span>ผู้โชคดีที่ได้รับรางวัล</span>
                  </div>
                  <div id="revealWinnerName" class="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mt-2 leading-tight">
                    ${this.escapeHtml(item.winner.display_name)}
                  </div>
                  <div id="revealWinnerDept" class="text-sm sm:text-base font-semibold text-emerald-900 dark:text-[#8DFFB2] mt-1.5">
                    ${this.escapeHtml(item.winner.department)} • ${this.escapeHtml(item.winner.workgroup_name)}
                  </div>
                  <div id="revealWinnerMeta" class="text-xs text-slate-600 dark:text-slate-400 mt-1">
                    รหัส: ${this.escapeHtml(item.winner.code || '-')} | ตำแหน่ง: ${this.escapeHtml(item.winner.position || '-')}
                  </div>
                </div>
              ` : `
                <div class="text-xs sm:text-sm font-semibold text-slate-500 dark:text-pink-200/70">
                  โหมดสุ่มของขวัญจากตู้ • แสดงหน้าจอนี้เพื่อรับของขวัญกับเจ้าหน้าที่
                </div>
              `}

              <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t text-xs text-slate-500 dark:text-slate-400" style="border-color:${mt.stageBorder || '#FFDCE2'};">
                <span>เวลาสุ่ม: ${this.escapeHtml(item.drawn_at)}</span>
                <span class="font-mono font-bold gacha-theme-accent-text">VERIFY #${this.escapeHtml(item.draw_hash)}</span>
              </div>

              <!-- Action Buttons (Automatically Hidden 100% in Pure Fullscreen Stage Mode) -->
              <div class="pure-stage-hide-btn grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <button type="button" onclick="GachaponApp.closeRevealModal()" style="${primaryBtnStyle}"
                  class="gacha-reveal-btn w-full py-2.5 px-4 hover:opacity-90 rounded-md text-xs sm:text-sm font-bold transition flex items-center justify-center gap-1.5">
                  <i data-lucide="check-circle-2" class="w-4 h-4"></i>
                  <span>ยืนยันรับรางวัล / หมุนรอบถัดไป</span>
                </button>
                <button type="button" onclick="GachaponApp.promptUndoFromReveal('${this.escapeHtml(item.draw_id)}')"
                  class="gacha-reveal-btn w-full py-2.5 px-4 bg-[#FFF0F3] dark:bg-zinc-800 hover:bg-[#FFDCE2] text-[#840017] dark:text-[#FF8DA1] border-2 rounded-md text-xs sm:text-sm font-bold transition flex items-center justify-center gap-1.5" style="border-color:${mt.border || '#FF8DA1'};">
                  <i data-lucide="rotate-ccw" class="w-4 h-4"></i>
                  <span>ไม่อยู่ในงาน / สละสิทธิ์</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
    } else {
      // Multi-draw grid (x3 / x5 / x10) — Fully Theme-Synchronized
      const cardsHtml = drawnItems.map(item => {
        const gt = GachaponSVG.getTier(item.gift?.tier);
        return `
          <div class="p-3 rounded-md border-2 ${gt.cardBg} text-left flex items-start gap-2.5">
            ${GachaponSVG.renderMiniCapsule(item.gift?.tier, 'w-10 h-10', this.capsuleStyle)}
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-1.5">
                <span class="text-[11px] font-bold gacha-theme-accent-text">รอบ #${item.round_no}</span>
                <span class="px-1.5 py-0.5 rounded text-[10px] font-bold ${gt.badgeClass}">${this.escapeHtml(gt.shortLabel)}</span>
              </div>
              <div class="text-xs sm:text-sm font-bold text-[#1E1B24] dark:text-white truncate mt-0.5">
                ${this.escapeHtml(item.gift?.name)}
              </div>
              ${item.winner ? `
                <div class="text-xs sm:text-sm font-bold text-emerald-800 dark:text-[#8DFFB2] mt-1 truncate">
                  ${this.escapeHtml(item.winner.display_name)}
                </div>
                <div class="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                  ${this.escapeHtml(item.winner.department)}
                </div>
              ` : ''}
            </div>
          </div>
        `;
      }).join('');

      content.innerHTML = `
        <div class="gacha-reveal-card w-full max-w-4xl bg-white dark:bg-[#1C1219] rounded-md border-2 ${isGrand ? 'gacha-grand-spotlight' : ''} overflow-hidden" style="${modalVarsStyle}">
          <div class="px-5 py-3.5 flex items-center justify-between gap-2" style="${headerStyle}">
            <div class="flex items-center gap-2.5 font-bold text-sm sm:text-base min-w-0">
              ${themeCrestHtml}
              <span class="truncate">ยินดีด้วย! ผลการสุ่มชุด ${drawnItems.length} รางวัล</span>
            </div>
            <span class="px-2.5 py-0.5 rounded-md text-xs font-bold shrink-0 ${t.badgeClass}">สูงสุด: ${this.escapeHtml(t.shortLabel)}</span>
          </div>
          <div class="p-5 sm:p-6 space-y-4">
            <div class="gacha-capsule-stage gacha-capsule-stage-row gap-3 sm:gap-5 px-4 py-2.5">
              <div id="revealCrackBox" class="gacha-crack-wrap ${profile.suspenseClass}" style="width:168px;height:142px;margin:0;">
                ${GachaponSVG.renderCrackCapsule(topTier, this.capsuleStyle, this.machineStyle)}
              </div>
              <div class="text-center sm:text-left">
                <div id="revealSuspenseBanner" class="text-base sm:text-lg font-bold gacha-theme-accent-text">
                  ${this.escapeHtml(profile.suspenseTitle)}
                </div>
                <div class="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  เปิดลูกกาชาปองพร้อมกัน ${drawnItems.length} รางวัล • ${this.escapeHtml(themeTagText)}
                </div>
              </div>
            </div>
            <div id="revealFinalBody" class="hidden space-y-4 fade-in">
              <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[54vh] overflow-y-auto custom-scroll pr-1">
                ${cardsHtml}
              </div>
              <div class="pure-stage-hide-btn flex justify-end pt-2 border-t" style="border-color:${mt.stageBorder || '#FFDCE2'};">
                <button type="button" onclick="GachaponApp.closeRevealModal()" style="${primaryBtnStyle}"
                  class="gacha-reveal-btn w-full sm:w-auto py-2.5 px-6 hover:opacity-90 rounded-md text-xs sm:text-sm font-bold transition flex items-center justify-center gap-1.5">
                  <i data-lucide="check-circle-2" class="w-4 h-4"></i>
                  <span>รับทราบและดำเนินการต่อ</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    overlay.classList.remove('hidden');
    this.refreshIcons();

    // STAGE 3: Pre-Crack Suspense Drumroll (Grand / Special)
    if (profile.drumrollIntensity > 0) {
      GachaponSound.playDrumroll(profile.preCrackMs / 1000, profile.drumrollIntensity);
    }

    // STAGE 4: Crack Open -> Sunburst -> Fanfare -> Multi-Wave Confetti -> Slot-Roll Winner Reveal
    const crackTimer = setTimeout(() => {
      const box = document.getElementById('revealCrackBox');
      if (box) {
        box.classList.remove(profile.suspenseClass);
        box.classList.add('gacha-cracking');
      }
      const susp = document.getElementById('revealSuspenseBanner');
      if (susp && isSingle) {
        susp.classList.add('hidden');
      } else if (susp) {
        susp.textContent = `เปิดลูกกาชาปองครบทั้ง ${drawnItems.length} ลูกแล้ว!`;
      }

      const finalBody = document.getElementById('revealFinalBody');
      if (finalBody) finalBody.classList.remove('hidden');

      GachaponSound.playCrack(topTier);
      GachaponSound.playFanfare(topTier);

      // Spawn multi-wave flat confetti according to tier profile
      const waves = profile.confettiWaves || [24];
      this.spawnFlatConfetti(waves[0], false);
      if (waves.length > 1) {
        const wave2Timer = setTimeout(() => {
          this.spawnFlatConfetti(waves[1], true);
        }, 560);
        this.activeRevealTimers.push(wave2Timer);
      }

      // Dramatic Slot-Roll Winner Name Teaser for Grand & Special Single Draws
      if (isSingle && profile.slotRollMs > 0 && drawnItems[0].winner) {
        this._runWinnerSlotRoll(drawnItems[0].winner, profile.slotRollMs);
      }
    }, profile.preCrackMs);

    this.activeRevealTimers.push(crackTimer);
  },

  _runWinnerSlotRoll(trueWinner, durationMs) {
    const nameEl = document.getElementById('revealWinnerName');
    const deptEl = document.getElementById('revealWinnerDept');
    const metaEl = document.getElementById('revealWinnerMeta');
    if (!nameEl) return;

    const wgs = (this.state?.workgroups || []).length
      ? this.state.workgroups
      : ['กลุ่มงานการพยาบาล', 'กลุ่มงานการแพทย์', 'กลุ่มงานสุขภาพดิจิทัล', 'กลุ่มงานบริหารงานทั่วไป', 'กลุ่มงานเภสัชกรรม'];

    const teasers = [
      'กำลังสุ่มรายชื่อผู้โชคดี...',
      'ลุ้นระทึก! ใครจะเป็นผู้โชคดี...',
      'ขอแสดงความยินดีด้วย...',
      'กำลังล็อกรายชื่อผู้โชคดี...'
    ];

    if (deptEl) deptEl.classList.add('opacity-40');
    if (metaEl) metaEl.classList.add('opacity-40');

    let step = 0;
    const start = Date.now();
    this.activeSlotInterval = setInterval(() => {
      const elapsed = Date.now() - start;
      if (elapsed >= durationMs) {
        clearInterval(this.activeSlotInterval);
        this.activeSlotInterval = null;
        nameEl.textContent = trueWinner.display_name;
        if (deptEl) {
          deptEl.textContent = `${trueWinner.department} • ${trueWinner.workgroup_name}`;
          deptEl.classList.remove('opacity-40');
        }
        if (metaEl) metaEl.classList.remove('opacity-40');
        GachaponSound.playTick(1174.66, 0.16, 0, 'triangle', 0.15);
        return;
      }
      nameEl.textContent = teasers[step % teasers.length];
      if (deptEl) deptEl.textContent = wgs[step % wgs.length];
      GachaponSound.playSlotTick();
      step++;
    }, 85);
  },

  closeRevealModal(syncToStage = true) {
    this._clearRevealTimers();
    const overlay = document.getElementById('gachaRevealOverlay');
    if (overlay) overlay.classList.add('hidden');
    this.clearConfetti();

    if (syncToStage && !this.isDedicatedStageWindow) {
      GachaponAPI.postLocalSync({ type: 'stage_command', command: 'close_modal' });
      if (this.state?.authenticated) {
        GachaponAPI.sendStageCommand('close_modal').catch(() => { });
      }
    }
  },

  spawnFlatConfetti(count = 30, append = false) {
    let layer = document.getElementById('gachaConfettiLayer');
    if (!append || !layer) {
      this.clearConfetti();
      layer = document.createElement('div');
      layer.id = 'gachaConfettiLayer';
      layer.className = 'gacha-confetti-layer';
      document.body.appendChild(layer);
    }
    const ms = GachaponSVG.getMachineStyle(this.machineStyle);
    const colors = (ms.modal && Array.isArray(ms.modal.confetti) && ms.modal.confetti.length)
      ? ms.modal.confetti
      : ['#FF0934', '#FF3558', '#FF8DA1', '#8DFFB2', '#8DDAFF', '#FFB28D', '#B28DFF', '#DAFF8D'];

    for (let i = 0; i < count; i++) {
      const piece = document.createElement('div');
      piece.className = 'gacha-confetti-piece';
      const w = 8 + Math.floor(Math.random() * 8);
      const h = 8 + Math.floor(Math.random() * 11);
      piece.style.width = `${w}px`;
      piece.style.height = `${h}px`;
      if (i % 4 === 0) piece.style.borderRadius = '9999px';
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.backgroundColor = colors[i % colors.length];
      piece.style.setProperty('--cf-dur', `${1.9 + Math.random() * 1.5}s`);
      piece.style.setProperty('--cf-delay', `${Math.random() * 0.45}s`);
      piece.style.setProperty('--cf-drift', `${(Math.random() - 0.5) * 160}px`);
      piece.style.setProperty('--cf-rot', `${360 + Math.floor(Math.random() * 540)}deg`);
      layer.appendChild(piece);
    }

    const cleanupTimer = setTimeout(() => this.clearConfetti(), 4200);
    this.activeRevealTimers.push(cleanupTimer);
  },

  clearConfetti() {
    const old = document.getElementById('gachaConfettiLayer');
    if (old) old.remove();
  },

  async promptUndoFromReveal(drawId) {
    this.closeRevealModal();
    await this.promptUndoDraw(drawId);
  },

  async promptUndoDraw(drawId = null) {
    if (!this.state?.authenticated) {
      await this.promptHostAuth(() => this.promptUndoDraw(drawId));
      return;
    }

    const res = await Swal.fire({
      title: '<span class="text-base font-bold text-[#840017]">ยกเลิก / สละสิทธิ์ผลรางวัล</span>',
      html: `
        <p class="text-xs text-slate-600 mb-2">เลือกรูปแบบการจัดการสิทธิ์ (ระบบจะคืนของขวัญ 1 ชิ้นกลับเข้าตู้ให้อัตโนมัติ):</p>
        <div class="text-left text-xs space-y-2 mt-3">
          <label class="flex items-start gap-2 p-2.5 rounded-md border border-[#FF8DA1] bg-[#FFF0F3] cursor-pointer">
            <input type="radio" name="undoAction" value="forfeit" checked class="mt-0.5 accent-[#FF0934]"/>
            <span><strong class="text-[#840017]">ไม่อยู่ในงาน (สละสิทธิ์):</strong> คืนของขวัญเข้าตู้ และไม่นำชื่อนี้กลับมาสุ่มซ้ำ</span>
          </label>
          <label class="flex items-start gap-2 p-2.5 rounded-md border border-[#8DDAFF] bg-[#F0F9FF] cursor-pointer">
            <input type="radio" name="undoAction" value="undo" class="mt-0.5 accent-[#FF0934]"/>
            <span><strong class="text-slate-900">กดผิด / ทดสอบ (คืนสิทธิ์):</strong> คืนทั้งของขวัญเข้าตู้ และคืนสิทธิ์ชื่อนี้ให้ลุ้นใหม่ได้</span>
          </label>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'ยืนยันดำเนินการ',
      cancelButtonText: 'ปิด',
      confirmButtonColor: '#FF3558',
      cancelButtonColor: '#64748b'
    });

    if (!res.isConfirmed) return;
    const chosen = document.querySelector('input[name="undoAction"]:checked')?.value || 'forfeit';

    try {
      const apiRes = await GachaponAPI.undoDraw(drawId, chosen);
      this.applyState(apiRes.state);
      this.toast(apiRes.message, 'success');
    } catch (err) {
      this.toast(err.message || 'ไม่สามารถยกเลิกรายการได้', 'error');
    }
  },

  // ==========================================
  // TAB 1: DRAW HISTORY & AUDIT LOG
  // ==========================================
  renderHistoryTab() {
    const tbody = document.getElementById('historyTableBody');
    const countEl = document.getElementById('historyMatchedCount');
    if (!tbody || !this.state) return;

    const q = (this.historySearch || '').toLowerCase().trim();
    const tierF = this.historyTierFilter || 'all';

    const list = (this.state.history || []).filter(h => {
      if (tierF !== 'all' && h.gift?.tier !== tierF) return false;
      if (q) {
        const hay = `${h.round_no} ${h.gift?.name || ''} ${h.winner?.display_name || ''} ${h.winner?.department || ''} ${h.winner?.workgroup_name || ''} ${h.draw_hash || ''}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });

    if (countEl) countEl.textContent = list.length;

    if (!list.length) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="py-10 px-4 text-center text-xs text-slate-400">
            ยังไม่มีประวัติการสุ่มของขวัญ — กดหมุนตู้กาชาปองด้านซ้ายเพื่อเริ่มต้นกิจกรรมปีใหม่ได้เลย!
          </td>
        </tr>
      `;
      return;
    }

    const isHost = Boolean(this.state.authenticated);

    tbody.innerHTML = list.map(h => {
      const t = GachaponSVG.getTier(h.gift?.tier);
      let statusBadge = '<span class="inline-block w-full px-2 py-1 rounded-md text-[11px] font-bold bg-[#8DFFB2] text-emerald-950 text-center">รับรางวัลแล้ว</span>';
      if (h.status === 'forfeited') {
        statusBadge = '<span class="inline-block w-full px-2 py-1 rounded-md text-[11px] font-bold bg-[#FFB28D] text-[#840017] text-center">สละสิทธิ์</span>';
      } else if (h.status === 'undone') {
        statusBadge = '<span class="inline-block w-full px-2 py-1 rounded-md text-[11px] font-bold bg-slate-200 dark:bg-zinc-700 text-slate-700 dark:text-slate-200 text-center">ยกเลิกแล้ว</span>';
      }

      const winnerHtml = h.winner
        ? `<div class="font-bold text-slate-900 dark:text-white">${this.escapeHtml(h.winner.display_name)}</div>
           <div class="text-[11px] text-slate-500 dark:text-slate-400">${this.escapeHtml(h.winner.department)}</div>`
        : `<span class="text-slate-400 text-xs">โหมดสุ่มของขวัญอย่างเดียว</span>`;

      const actionHtml = (isHost && h.status === 'confirmed')
        ? `<button type="button" onclick="GachaponApp.promptUndoDraw('${this.escapeHtml(h.draw_id)}')"
            class="px-2.5 py-1 rounded-md bg-[#FFF0F3] dark:bg-zinc-800 hover:bg-[#FFDCE2] text-[#840017] dark:text-[#FF8DA1] border border-[#FF8DA1] text-[11px] font-bold transition whitespace-nowrap">
            สละสิทธิ์/คืน
          </button>`
        : `<span class="text-[11px] font-mono text-slate-400">#${this.escapeHtml(h.draw_hash)}</span>`;

      return `
        <tr class="border-b border-[#FFDCE2] dark:border-[#3D2231] hover:bg-[#FFF9FA] dark:hover:bg-[#241520] transition ${h.status !== 'confirmed' ? 'opacity-65' : ''}">
          <td class="py-3 px-3 text-center font-bold text-[#840017] dark:text-[#FF8DA1] whitespace-nowrap">#${h.round_no}</td>
          <td class="py-3 px-3 whitespace-nowrap">
            <div class="flex items-center gap-2">
              ${GachaponSVG.renderMiniCapsule(h.gift?.tier, 'w-7 h-7', this.capsuleStyle)}
              <div>
                <div class="font-bold text-slate-900 dark:text-white text-xs">${this.escapeHtml(h.gift?.name)}</div>
                <span class="inline-block mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold ${t.badgeClass}">${this.escapeHtml(t.shortLabel)}</span>
              </div>
            </div>
          </td>
          <td class="py-3 px-3 whitespace-nowrap text-xs">${winnerHtml}</td>
          <td class="py-3 px-3 whitespace-nowrap text-[11px] text-slate-600 dark:text-slate-300">${this.escapeHtml(h.drawn_at)}</td>
          <td class="py-3 px-3 whitespace-nowrap w-28">${statusBadge}</td>
          <td class="py-3 px-3 text-center whitespace-nowrap no-print">${actionHtml}</td>
        </tr>
      `;
    }).join('');
  },

  // ==========================================
  // TAB 2: GIFT POOL MANAGEMENT (CRUD)
  // ==========================================
  renderGiftsTab() {
    const tbody = document.getElementById('giftsTableBody');
    if (!tbody || !this.state) return;

    const q = (this.giftSearch || '').toLowerCase().trim();
    const list = (this.state.gifts || []).filter(g => {
      if (!q) return true;
      return `${g.name} ${g.tier} ${g.description || ''}`.toLowerCase().includes(q);
    });

    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="py-10 text-center text-xs text-slate-400">ไม่พบรายการของขวัญ</td></tr>';
      return;
    }

    const isHost = Boolean(this.state.authenticated);

    tbody.innerHTML = list.map(g => {
      const t = GachaponSVG.getTier(g.tier);
      const qty = Math.max(1, parseInt(g.quantity, 10) || 1);
      const rem = Math.max(0, parseInt(g.remaining, 10) || 0);
      const pct = Math.round((rem / qty) * 100);

      return `
        <tr class="border-b border-[#FFDCE2] dark:border-[#3D2231] hover:bg-[#FFF9FA] dark:hover:bg-[#241520] transition">
          <td class="py-3 px-3 whitespace-nowrap">
            <div class="flex items-center gap-2.5">
              ${GachaponSVG.renderMiniCapsule(g.tier, 'w-8 h-8', this.capsuleStyle)}
              <div>
                <div class="font-bold text-slate-900 dark:text-white text-xs">${this.escapeHtml(g.name)}</div>
                <div class="text-[11px] text-slate-500 dark:text-slate-400">${this.escapeHtml(g.description || '-')}</div>
              </div>
            </div>
          </td>
          <td class="py-3 px-3 text-center whitespace-nowrap">
            <span class="inline-block px-2.5 py-1 rounded-md text-[11px] font-bold ${t.badgeClass}">${this.escapeHtml(t.shortLabel)}</span>
          </td>
          <td class="py-3 px-3 text-center font-bold whitespace-nowrap ${rem > 0 ? 'text-[#FF0934] dark:text-[#FF8DA1]' : 'text-slate-400'}">
            ${rem} / ${qty}
          </td>
          <td class="py-3 px-3 min-w-[160px] whitespace-nowrap">
            <div class="flex items-center gap-2">
              <div class="flex-1 bg-slate-100 dark:bg-zinc-800 rounded-md h-2.5 overflow-hidden">
                <div class="${t.barClass} h-2.5 rounded-md transition-all duration-300" style="width:${pct}%"></div>
              </div>
              <span class="text-[11px] font-bold text-slate-700 dark:text-slate-300 w-9 text-right">${pct}%</span>
            </div>
          </td>
          <td class="py-3 px-3 text-center whitespace-nowrap">
            ${isHost ? `
              <div class="inline-flex items-center gap-1.5">
                <button type="button" onclick="GachaponApp.openGiftModal('${this.escapeHtml(g.id)}')"
                  class="px-2.5 py-1 rounded-md bg-[#8DDAFF] hover:bg-[#8DA1FF] text-slate-900 text-[11px] font-bold transition">แก้ไข</button>
                <button type="button" onclick="GachaponApp.deleteGift('${this.escapeHtml(g.id)}', '${this.escapeHtml(g.name)}')"
                  class="px-2.5 py-1 rounded-md bg-[#FFDCE2] hover:bg-[#FF8DA1] text-[#840017] text-[11px] font-bold transition">ลบ</button>
              </div>
            ` : '<span class="text-[11px] text-slate-400">ล็อกผู้ดูแล</span>'}
          </td>
        </tr>
      `;
    }).join('');
  },

  async openGiftModal(editId = null) {
    if (!this.state?.authenticated) {
      await this.promptHostAuth(() => this.openGiftModal(editId));
      return;
    }

    const existing = editId ? (this.state.gifts || []).find(g => g.id === editId) : null;

    const res = await Swal.fire({
      title: `<span class="text-base font-bold text-[#840017]">${existing ? 'แก้ไขรายการของขวัญปีใหม่' : 'เพิ่มของขวัญปีใหม่เข้าตู้'}</span>`,
      html: `
        <div class="text-left space-y-3 text-xs mt-2">
          <div>
            <label class="font-bold text-slate-700 block mb-1">ชื่อของขวัญ *</label>
            <input id="swalGiftName" type="text" value="${this.escapeHtml(existing?.name || '')}" placeholder="เช่น Smart TV 55 นิ้ว"
              class="w-full px-3 py-2 rounded-md border-2 border-[#FF8DA1] outline-none text-slate-900 font-semibold"/>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div>
              <label class="font-bold text-slate-700 block mb-1">ระดับลูกกาชาปอง</label>
              <select id="swalGiftTier" class="w-full px-2.5 py-2 rounded-md border-2 border-[#FF8DA1] outline-none text-slate-900 font-semibold bg-white">
                <option value="grand" ${existing?.tier === 'grand' ? 'selected' : ''}>รางวัลใหญ่</option>
                <option value="special" ${existing?.tier === 'special' ? 'selected' : ''}>รางวัลพิเศษ</option>
                <option value="standard" ${!existing || existing?.tier === 'standard' ? 'selected' : ''}>รางวัลทั่วไป</option>
                <option value="bonus" ${existing?.tier === 'bonus' ? 'selected' : ''}>ขวัญถุง</option>
              </select>
            </div>
            <div>
              <label class="font-bold text-slate-700 block mb-1">จำนวนทั้งหมด (ชิ้น)</label>
              <input id="swalGiftQty" type="number" min="1" max="9999" value="${existing ? existing.quantity : 5}"
                class="w-full px-3 py-2 rounded-md border-2 border-[#FF8DA1] outline-none text-slate-900 font-semibold"/>
            </div>
          </div>
          ${existing ? `
            <div>
              <label class="font-bold text-slate-700 block mb-1">จำนวนคงเหลือในตู้ (ชิ้น)</label>
              <input id="swalGiftRem" type="number" min="0" max="9999" value="${existing.remaining}"
                class="w-full px-3 py-2 rounded-md border-2 border-[#FF8DA1] outline-none text-slate-900 font-semibold"/>
            </div>
          ` : ''}
          <div>
            <label class="font-bold text-slate-700 block mb-1">รายละเอียดเพิ่มเติม</label>
            <input id="swalGiftDesc" type="text" value="${this.escapeHtml(existing?.description || '')}" placeholder="เช่น สนับสนุนโดยคณะกรรมการจัดงานปีใหม่"
              class="w-full px-3 py-2 rounded-md border-2 border-[#FFDCE2] outline-none text-slate-900"/>
          </div>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'บันทึกของขวัญ',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#FF3558',
      cancelButtonColor: '#64748b',
      preConfirm: () => {
        const name = document.getElementById('swalGiftName')?.value.trim();
        const tier = document.getElementById('swalGiftTier')?.value || 'standard';
        const quantity = parseInt(document.getElementById('swalGiftQty')?.value, 10) || 1;
        const remEl = document.getElementById('swalGiftRem');
        const remaining = remEl ? parseInt(remEl.value, 10) : quantity;
        const description = document.getElementById('swalGiftDesc')?.value.trim() || '';
        if (!name) {
          Swal.showValidationMessage('กรุณาระบุชื่อของขวัญ');
          return false;
        }
        return { id: existing?.id || '', name, tier, quantity, remaining, description };
      }
    });

    if (!res.isConfirmed || !res.value) return;
    try {
      const apiRes = await GachaponAPI.saveGift(res.value);
      this.applyState(apiRes.state);
      this.toast(apiRes.message, 'success');
    } catch (err) {
      this.toast(err.message || 'บันทึกของขวัญไม่สำเร็จ', 'error');
    }
  },

  async deleteGift(id, name) {
    if (!this.state?.authenticated) {
      await this.promptHostAuth(() => this.deleteGift(id, name));
      return;
    }
    const res = await Swal.fire({
      title: '<span class="text-base font-bold text-[#840017]">ยืนยันลบรายการของขวัญ?</span>',
      text: `ต้องการลบ "${name}" ออกจากตู้กาชาปองใช่หรือไม่?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'ลบรายการ',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#DC0027',
      cancelButtonColor: '#64748b'
    });
    if (!res.isConfirmed) return;
    try {
      const apiRes = await GachaponAPI.deleteGift(id);
      this.applyState(apiRes.state);
      this.toast(apiRes.message, 'success');
    } catch (err) {
      this.toast(err.message || 'ลบของขวัญไม่สำเร็จ', 'error');
    }
  },

  // ==========================================
  // TAB 3: PARTICIPANT POOL (PDPA SAFE + ELIGIBILITY TOGGLE & CUSTOM CRUD)
  // ==========================================
  renderParticipantsTab() {
    const lockedBox = document.getElementById('participantsLockedBox');
    const unlockedBox = document.getElementById('participantsUnlockedBox');
    const tbody = document.getElementById('participantsTableBody');
    const srcHospitalBtn = document.getElementById('btnSrcHospital');
    const srcCustomBtn = document.getElementById('btnSrcCustom');
    const clearCustomBtn = document.getElementById('btnClearCustomParticipants');
    const exclBadge = document.getElementById('participantExcludedBadge');
    const restoreBtn = document.getElementById('btnRestoreAllEligibility');
    if (!this.state) return;

    const isHost = Boolean(this.state.authenticated);
    const src = this.state.participant_source || 'hospital_active';
    const isCustom = src === 'custom';
    const customCnt = this.state.summary?.custom_participants_count ?? 0;
    const manualExclCnt = this.state.summary?.manual_excluded_count ?? 0;

    if (srcHospitalBtn && srcCustomBtn) {
      srcCustomBtn.textContent = customCnt > 0 ? `รายชื่อกำหนดเอง / หางบัตร (${customCnt})` : 'รายชื่อกำหนดเอง / หางบัตร';
      if (src === 'hospital_active') {
        srcHospitalBtn.className = 'px-3 py-2 rounded-md text-xs font-bold bg-[#FF3558] text-white border border-[#840017] transition whitespace-nowrap';
        srcCustomBtn.className = 'px-3 py-2 rounded-md text-xs font-bold bg-[#FFF0F3] dark:bg-zinc-800 text-[#840017] dark:text-[#FF8DA1] border border-[#FF8DA1] transition whitespace-nowrap';
      } else {
        srcCustomBtn.className = 'px-3 py-2 rounded-md text-xs font-bold bg-[#FF3558] text-white border border-[#840017] transition whitespace-nowrap';
        srcHospitalBtn.className = 'px-3 py-2 rounded-md text-xs font-bold bg-[#FFF0F3] dark:bg-zinc-800 text-[#840017] dark:text-[#FF8DA1] border border-[#FF8DA1] transition whitespace-nowrap';
      }
    }

    if (clearCustomBtn) {
      clearCustomBtn.classList.toggle('hidden', customCnt === 0);
    }

    if (lockedBox) lockedBox.classList.toggle('hidden', isHost);
    if (unlockedBox) unlockedBox.classList.toggle('hidden', !isHost);
    if (!isHost || !tbody) return;

    if (exclBadge) {
      exclBadge.classList.toggle('hidden', manualExclCnt === 0);
      exclBadge.textContent = `ไม่มีสิทธิ์ลุ้น (งดสิทธิ์) ${manualExclCnt} คน`;
    }
    if (restoreBtn) {
      restoreBtn.classList.toggle('hidden', manualExclCnt === 0);
    }

    const q = (this.participantSearch || '').toLowerCase().trim();
    const wgF = this.participantWgFilter || 'all';
    const stF = this.participantStatusFilter || 'all';

    const list = (this.state.participants || []).filter(p => {
      if (wgF !== 'all' && p.workgroup_name !== wgF) return false;
      if (stF !== 'all' && p.draw_status !== stF) return false;
      if (q) {
        const hay = `${p.code} ${p.display_name} ${p.position} ${p.department} ${p.workgroup_name}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });

    const cntEl = document.getElementById('participantMatchedCount');
    if (cntEl) cntEl.textContent = list.length;

    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="6" class="py-10 text-center text-xs text-slate-400">${isCustom && customCnt === 0 ? 'ยังไม่มีรายชื่อกำหนดเอง / หางบัตร — กดปุ่ม เพิ่มรายคน, วางรายชื่อ หรือ สร้างเลขหางบัตร ด้านบนได้เลย' : 'ไม่พบรายชื่อผู้มีสิทธิ์ตามเงื่อนไขที่ค้นหา'}</td></tr>`;
      return;
    }

    tbody.innerHTML = list.map(p => {
      let badge = '<span class="inline-block w-full px-2 py-1 rounded-md text-[11px] font-bold bg-[#8DFFB2] text-emerald-950 text-center">มีสิทธิ์ลุ้น</span>';
      let toggleBtn = `<button type="button" onclick="GachaponApp.toggleParticipantEligibility('${this.escapeHtml(p.id)}')"
        class="px-2.5 py-1 rounded-md bg-[#FFF0F3] dark:bg-zinc-800 hover:bg-[#FFDCE2] text-[#840017] dark:text-[#FF8DA1] border border-[#FF8DA1] text-[11px] font-bold transition whitespace-nowrap" title="สลับเป็นไม่มีสิทธิ์ลุ้น (เช่น ย้ายออก/ไม่เข้าร่วมงาน)">
        งดสิทธิ์
      </button>`;

      if (p.draw_status === 'ineligible') {
        badge = '<span class="inline-block w-full px-2 py-1 rounded-md text-[11px] font-bold bg-slate-200 dark:bg-zinc-700 text-slate-700 dark:text-slate-200 text-center">ไม่มีสิทธิ์ลุ้น</span>';
        toggleBtn = `<button type="button" onclick="GachaponApp.toggleParticipantEligibility('${this.escapeHtml(p.id)}')"
          class="px-2.5 py-1 rounded-md bg-[#8DFFB2] hover:bg-[#DAFF8D] text-emerald-950 border border-emerald-700 text-[11px] font-bold transition whitespace-nowrap" title="สลับกลับเป็นมีสิทธิ์ลุ้นรางวัล">
          เปิดสิทธิ์
        </button>`;
      } else if (p.draw_status === 'confirmed') {
        badge = '<span class="inline-block w-full px-2 py-1 rounded-md text-[11px] font-bold bg-[#FFDCE2] text-[#840017] text-center">ได้รางวัลแล้ว</span>';
        toggleBtn = '<span class="text-[11px] text-slate-400">รับรางวัลแล้ว</span>';
      } else if (p.draw_status === 'forfeited') {
        badge = '<span class="inline-block w-full px-2 py-1 rounded-md text-[11px] font-bold bg-[#FFB28D] text-[#840017] text-center">สละสิทธิ์</span>';
        toggleBtn = '<span class="text-[11px] text-slate-400">สละสิทธิ์แล้ว</span>';
      }

      const customCrudBtns = isCustom
        ? `<button type="button" onclick="GachaponApp.openCustomParticipantModal('${this.escapeHtml(p.id)}')"
              class="px-2 py-1 rounded-md bg-[#8DDAFF] hover:bg-[#8DA1FF] text-slate-900 text-[11px] font-bold transition whitespace-nowrap">แก้ไข</button>
           <button type="button" onclick="GachaponApp.deleteCustomParticipant('${this.escapeHtml(p.id)}', '${this.escapeHtml(p.display_name)}')"
              class="px-2 py-1 rounded-md bg-[#FFDCE2] hover:bg-[#FF8DA1] text-[#840017] text-[11px] font-bold transition whitespace-nowrap">ลบ</button>`
        : '';

      return `
        <tr class="border-b border-[#FFDCE2] dark:border-[#3D2231] hover:bg-[#FFF9FA] dark:hover:bg-[#241520] transition ${p.draw_status === 'ineligible' ? 'opacity-60' : ''}">
          <td class="py-2.5 px-3 font-mono text-xs font-bold text-[#840017] dark:text-[#FF8DA1] whitespace-nowrap">${this.escapeHtml(p.code || '-')}</td>
          <td class="py-2.5 px-3 text-xs font-bold text-slate-900 dark:text-white whitespace-nowrap">${this.escapeHtml(p.display_name)}</td>
          <td class="py-2.5 px-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">${this.escapeHtml(p.department)}</td>
          <td class="py-2.5 px-3 text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">${this.escapeHtml(p.workgroup_name)}</td>
          <td class="py-2.5 px-3 w-28 whitespace-nowrap">${badge}</td>
          <td class="py-2.5 px-3 text-center whitespace-nowrap">
            <div class="inline-flex items-center justify-center gap-1.5">
              ${toggleBtn}
              ${customCrudBtns}
            </div>
          </td>
        </tr>
      `;
    }).join('');
  },

  async toggleParticipantEligibility(participantId) {
    if (!this.state?.authenticated) {
      await this.promptHostAuth(() => this.toggleParticipantEligibility(participantId));
      return;
    }
    try {
      const apiRes = await GachaponAPI.updateParticipants({
        action: 'toggle_eligibility',
        participant_id: participantId
      });
      this.applyState(apiRes.state);
      this.toast(apiRes.message, apiRes.eligible ? 'success' : 'info');
    } catch (err) {
      this.toast(err.message || 'ไม่สามารถสลับสถานะสิทธิ์ได้', 'error');
    }
  },

  async promptRestoreAllEligibility() {
    if (!this.state?.authenticated) {
      await this.promptHostAuth(() => this.promptRestoreAllEligibility());
      return;
    }
    const res = await Swal.fire({
      title: '<span class="text-base font-bold text-[#840017]">คืนสิทธิ์ลุ้นรางวัลทั้งหมด?</span>',
      text: 'ต้องการเปลี่ยนสถานะรายชื่อที่งดสิทธิ์ไว้ทั้งหมดกลับมาเป็น "มีสิทธิ์ลุ้น" ใช่หรือไม่?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'คืนสิทธิ์ทั้งหมด',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#FF3558',
      cancelButtonColor: '#64748b'
    });
    if (!res.isConfirmed) return;
    try {
      const apiRes = await GachaponAPI.updateParticipants({ action: 'restore_all_eligibility' });
      this.applyState(apiRes.state);
      this.toast(apiRes.message, 'success');
    } catch (err) {
      this.toast(err.message || 'คืนสิทธิ์ไม่สำเร็จ', 'error');
    }
  },

  async openCustomParticipantModal(editId = null) {
    if (!this.state?.authenticated) {
      await this.promptHostAuth(() => this.openCustomParticipantModal(editId));
      return;
    }
    const existing = editId ? (this.state.participants || []).find(p => p.id === editId) : null;
    const res = await Swal.fire({
      title: `<span class="text-base font-bold text-[#840017]">${existing ? 'แก้ไขรายชื่อกำหนดเอง / หางบัตร' : 'เพิ่มรายชื่อกำหนดเอง / หางบัตร'}</span>`,
      html: `
        <div class="text-left text-xs space-y-3 mt-1">
          <div class="grid grid-cols-3 gap-2">
            <div>
              <label class="font-bold text-slate-700 block mb-1">รหัส/เลขบัตร</label>
              <input id="swalCustomCode" type="text" value="${this.escapeHtml(existing?.code || '')}" placeholder="เช่น C001"
                class="w-full px-2.5 py-2 rounded-md border-2 border-[#FF8DA1] outline-none text-slate-900 font-bold"/>
            </div>
            <div class="col-span-2">
              <label class="font-bold text-slate-700 block mb-1">ชื่อ-สกุล หรือ หมายเลขหางบัตร *</label>
              <input id="swalCustomName" type="text" value="${this.escapeHtml(existing?.display_name || '')}" placeholder="เช่น นางสาวสมหญิง ใจดี"
                class="w-full px-2.5 py-2 rounded-md border-2 border-[#FF8DA1] outline-none text-slate-900 font-bold"/>
            </div>
          </div>
          <div>
            <label class="font-bold text-slate-700 block mb-1">หน่วยงาน / แผนก</label>
            <input id="swalCustomDept" type="text" value="${this.escapeHtml(existing?.department || '')}" placeholder="เช่น งานสุขภาพดิจิทัล"
              class="w-full px-2.5 py-2 rounded-md border-2 border-[#FFDCE2] outline-none text-slate-900"/>
          </div>
          <div>
            <label class="font-bold text-slate-700 block mb-1">กลุ่มงาน / กลุ่มผู้ร่วมงาน</label>
            <input id="swalCustomWg" type="text" value="${this.escapeHtml(existing?.workgroup_name || '')}" placeholder="เช่น ผู้เข้าร่วมงานปีใหม่"
              class="w-full px-2.5 py-2 rounded-md border-2 border-[#FFDCE2] outline-none text-slate-900"/>
          </div>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: existing ? 'บันทึกการแก้ไข' : 'เพิ่มรายชื่อ',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#FF3558',
      cancelButtonColor: '#64748b',
      preConfirm: () => {
        const code = document.getElementById('swalCustomCode')?.value.trim() || '';
        const display_name = document.getElementById('swalCustomName')?.value.trim() || '';
        const department = document.getElementById('swalCustomDept')?.value.trim() || '';
        const workgroup_name = document.getElementById('swalCustomWg')?.value.trim() || '';
        if (!display_name) {
          Swal.showValidationMessage('กรุณาระบุชื่อ-สกุล หรือหมายเลขหางบัตร');
          return false;
        }
        return {
          action: existing ? 'edit_custom' : 'add_custom',
          id: existing?.id || '',
          code,
          display_name,
          department,
          workgroup_name
        };
      }
    });
    if (!res.isConfirmed || !res.value) return;
    try {
      const apiRes = await GachaponAPI.updateParticipants(res.value);
      this.applyState(apiRes.state);
      this.toast(apiRes.message, 'success');
    } catch (err) {
      this.toast(err.message || 'บันทึกรายชื่อไม่สำเร็จ', 'error');
    }
  },

  async deleteCustomParticipant(id, name) {
    if (!this.state?.authenticated) {
      await this.promptHostAuth(() => this.deleteCustomParticipant(id, name));
      return;
    }
    const res = await Swal.fire({
      title: '<span class="text-base font-bold text-[#840017]">ยืนยันลบรายชื่อ?</span>',
      text: `ต้องการลบ "${name}" ออกจากรายชื่อกำหนดเองใช่หรือไม่?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'ลบรายชื่อ',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#DC0027',
      cancelButtonColor: '#64748b'
    });
    if (!res.isConfirmed) return;
    try {
      const apiRes = await GachaponAPI.updateParticipants({ action: 'delete_custom', id });
      this.applyState(apiRes.state);
      this.toast(apiRes.message, 'success');
    } catch (err) {
      this.toast(err.message || 'ลบรายชื่อไม่สำเร็จ', 'error');
    }
  },

  async promptClearCustomParticipants() {
    if (!this.state?.authenticated) {
      await this.promptHostAuth(() => this.promptClearCustomParticipants());
      return;
    }
    const cnt = this.state.summary?.custom_participants_count ?? 0;
    if (!cnt) {
      this.toast('ยังไม่มีรายชื่อกำหนดเองให้ล้าง', 'info');
      return;
    }
    const res = await Swal.fire({
      title: '<span class="text-base font-bold text-[#840017]">ล้างรายชื่อกำหนดเอง / หางบัตรทั้งหมด?</span>',
      text: `ต้องการลบรายชื่อกำหนดเองทั้งหมด ${cnt} รายการใช่หรือไม่? (ไม่กระทบรายชื่อพนักงาน Demo 60 คน)`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'ยืนยันล้างทั้งหมด',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#DC0027',
      cancelButtonColor: '#64748b'
    });
    if (!res.isConfirmed) return;
    try {
      const apiRes = await GachaponAPI.updateParticipants({ action: 'clear_custom' });
      this.applyState(apiRes.state);
      this.toast(apiRes.message, 'success');
    } catch (err) {
      this.toast(err.message || 'ล้างรายชื่อกำหนดเองไม่สำเร็จ', 'error');
    }
  },

  async switchParticipantSource(source) {
    if (!this.state?.authenticated) {
      await this.promptHostAuth(() => this.switchParticipantSource(source));
      return;
    }
    try {
      const apiRes = await GachaponAPI.updateParticipants({ action: 'switch', source });
      this.applyState(apiRes.state);
      this.toast(apiRes.message, 'success');
    } catch (err) {
      this.toast(err.message || 'สลับแหล่งรายชื่อไม่สำเร็จ', 'error');
    }
  },

  async openBulkImportModal() {
    if (!this.state?.authenticated) {
      await this.promptHostAuth(() => this.openBulkImportModal());
      return;
    }
    const res = await Swal.fire({
      title: '<span class="text-base font-bold text-[#840017]">นำเข้ารายชื่อผู้เข้าร่วมงาน (Bulk Paste)</span>',
      html: `
        <div class="text-left text-xs space-y-2 mt-1">
          <p class="text-slate-600">วางรายชื่อทีละบรรทัด รองรับรูปแบบ <code>ชื่อ-สกุล</code> หรือ <code>ชื่อ-สกุล, หน่วยงาน</code>:</p>
          <textarea id="swalBulkText" rows="7" placeholder="ตัวอย่าง:&#10;นางสาวสมหญิง ใจดี, งานการพยาบาลผู้ป่วยใน&#10;นายสมชาย รักงาน, งานสุขภาพดิจิทัล"
            class="w-full p-2.5 rounded-md border-2 border-[#FF8DA1] outline-none text-slate-900 font-medium"></textarea>
          <label class="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
            <input id="swalBulkReplace" type="checkbox" checked class="accent-[#FF0934]"/>
            <span>แทนที่รายชื่อกำหนดเองเดิมทั้งหมด</span>
          </label>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'นำเข้ารายชื่อ',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#FF3558',
      cancelButtonColor: '#64748b',
      preConfirm: () => {
        const text = document.getElementById('swalBulkText')?.value.trim();
        const replace = document.getElementById('swalBulkReplace')?.checked;
        if (!text) {
          Swal.showValidationMessage('กรุณาวางรายชื่ออย่างน้อย 1 บรรทัด');
          return false;
        }
        return { action: replace ? 'bulk_replace' : 'bulk_add', text };
      }
    });
    if (!res.isConfirmed || !res.value) return;
    try {
      const apiRes = await GachaponAPI.updateParticipants(res.value);
      this.applyState(apiRes.state);
      this.toast(apiRes.message, 'success');
    } catch (err) {
      this.toast(err.message || 'นำเข้ารายชื่อไม่สำเร็จ', 'error');
    }
  },

  async openTicketGeneratorModal() {
    if (!this.state?.authenticated) {
      await this.promptHostAuth(() => this.openTicketGeneratorModal());
      return;
    }
    const res = await Swal.fire({
      title: '<span class="text-base font-bold text-[#840017]">สร้างหมายเลขหางบัตรอัตโนมัติ</span>',
      html: `
        <div class="text-left text-xs space-y-3 mt-1">
          <div>
            <label class="font-bold text-slate-700 block mb-1">คำนำหน้าหมายเลข (Prefix)</label>
            <input id="swalTicketPrefix" type="text" value="DEMO-" class="w-full px-3 py-2 rounded-md border-2 border-[#FF8DA1] outline-none text-slate-900 font-bold"/>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div>
              <label class="font-bold text-slate-700 block mb-1">เลขเริ่มต้น</label>
              <input id="swalTicketStart" type="number" min="1" value="1" class="w-full px-3 py-2 rounded-md border-2 border-[#FF8DA1] outline-none text-slate-900 font-bold"/>
            </div>
            <div>
              <label class="font-bold text-slate-700 block mb-1">เลขสิ้นสุด</label>
              <input id="swalTicketEnd" type="number" min="1" value="60" class="w-full px-3 py-2 rounded-md border-2 border-[#FF8DA1] outline-none text-slate-900 font-bold"/>
            </div>
          </div>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'สร้างหางบัตร',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#FF3558',
      cancelButtonColor: '#64748b',
      preConfirm: () => {
        const prefix = document.getElementById('swalTicketPrefix')?.value ?? '';
        const start = parseInt(document.getElementById('swalTicketStart')?.value, 10) || 1;
        const end = parseInt(document.getElementById('swalTicketEnd')?.value, 10) || 100;
        if (end < start) {
          Swal.showValidationMessage('เลขสิ้นสุดต้องมากกว่าหรือเท่ากับเลขเริ่มต้น');
          return false;
        }
        return { action: 'generate_tickets', prefix, start, end };
      }
    });
    if (!res.isConfirmed || !res.value) return;
    try {
      const apiRes = await GachaponAPI.updateParticipants(res.value);
      this.applyState(apiRes.state);
      this.toast(apiRes.message, 'success');
    } catch (err) {
      this.toast(err.message || 'สร้างหมายเลขหางบัตรไม่สำเร็จ', 'error');
    }
  },

  // ==========================================
  // CLEAR HISTORY, RESET, EXPORT CSV & PRINT
  // ==========================================
  async promptClearHistory() {
    if (!this.state?.authenticated) {
      await this.promptHostAuth(() => this.promptClearHistory());
      return;
    }
    const histCount = (this.state?.history || []).length;
    if (!histCount) {
      this.toast('ยังไม่มีประวัติการสุ่มให้ล้าง', 'info');
      return;
    }

    const res = await Swal.fire({
      title: '<span class="text-base font-bold text-[#840017]">ล้างประวัติการสุ่มกาชาปอง</span>',
      html: `
        <p class="text-xs text-slate-600 mb-2">พบประวัติการสุ่มทั้งหมด <strong>${histCount} รายการ</strong> เลือกรูปแบบที่ต้องการดำเนินการ:</p>
        <div class="text-left text-xs space-y-2 mt-3">
          <label class="flex items-start gap-2 p-2.5 rounded-md border border-[#FF8DA1] bg-[#FFF0F3] cursor-pointer">
            <input type="radio" name="clearHistMode" value="with_stock" checked class="mt-0.5 accent-[#FF0934]"/>
            <span><strong class="text-[#840017]">ล้างประวัติทั้งหมด + คืนสต็อกของขวัญเต็มจำนวน</strong><br/>เหมาะสำหรับหลังทดสอบระบบ เพื่อเริ่มงานจริงใหม่ (คงรายการของขวัญที่ตั้งค่าไว้)</span>
          </label>
          <label class="flex items-start gap-2 p-2.5 rounded-md border border-[#8DDAFF] bg-[#F0F9FF] cursor-pointer">
            <input type="radio" name="clearHistMode" value="history_only" class="mt-0.5 accent-[#FF0934]"/>
            <span><strong class="text-slate-900">ล้างเฉพาะตารางประวัติ (คงจำนวนของขวัญคงเหลือเดิม)</strong><br/>ล้างรายการในตารางประวัติและคืนสิทธิ์รายชื่อ โดยไม่เปลี่ยนจำนวนของขวัญที่เหลือในตู้</span>
          </label>
        </div>
      `,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'ยืนยันล้างประวัติ',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#DC0027',
      cancelButtonColor: '#64748b'
    });

    if (!res.isConfirmed) return;
    const mode = document.querySelector('input[name="clearHistMode"]:checked')?.value || 'with_stock';
    const restoreStock = (mode === 'with_stock');

    try {
      const apiRes = await GachaponAPI.resetEvent(false, restoreStock);
      this.applyState(apiRes.state);
      this.toast(apiRes.message, 'success');
    } catch (err) {
      this.toast(err.message || 'ล้างประวัติการสุ่มไม่สำเร็จ', 'error');
    }
  },

  async promptResetEvent() {
    if (!this.state?.authenticated) {
      await this.promptHostAuth(() => this.promptResetEvent());
      return;
    }
    const res = await Swal.fire({
      title: '<span class="text-base font-bold text-[#840017]">รีเซ็ตกิจกรรมกาชาปอง?</span>',
      html: `
        <p class="text-xs text-slate-600 mb-3">การรีเซ็ตจะล้างประวัติผู้โชคดีทั้งหมด และเติมสต็อกของขวัญทุกชิ้นกลับมาเต็มจำนวนเริ่มต้น</p>
        <label class="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
          <input id="swalRestoreDefaults" type="checkbox" class="accent-[#FF0934]"/>
          <span>คืนค่ารายการของขวัญเริ่มต้นของระบบด้วย</span>
        </label>
      `,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'ยืนยันรีเซ็ตทั้งหมด',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#DC0027',
      cancelButtonColor: '#64748b'
    });
    if (!res.isConfirmed) return;
    const restoreDefaults = Boolean(document.getElementById('swalRestoreDefaults')?.checked);
    try {
      const apiRes = await GachaponAPI.resetEvent(restoreDefaults);
      this.applyState(apiRes.state);
      this.toast(apiRes.message, 'success');
    } catch (err) {
      this.toast(err.message || 'รีเซ็ตไม่สำเร็จ', 'error');
    }
  },

  exportHistoryCSV() {
    const hist = this.state?.history || [];
    if (!hist.length) {
      this.toast('ยังไม่มีประวัติผลรางวัลสำหรับส่งออก', 'info');
      return;
    }

    const rows = [
      ['รอบที่', 'ระดับรางวัล', 'ของขวัญที่ได้รับ', 'รหัสผู้โชคดี', 'ชื่อผู้โชคดี', 'หน่วยงาน', 'กลุ่มงาน', 'สถานะ', 'เวลาที่สุ่ม', 'รหัสตรวจสอบ']
    ];

    [...hist].reverse().forEach(h => {
      const t = GachaponSVG.getTier(h.gift?.tier);
      const st = h.status === 'confirmed' ? 'รับรางวัลแล้ว' : (h.status === 'forfeited' ? 'สละสิทธิ์' : 'ยกเลิก');
      rows.push([
        h.round_no,
        t.label,
        h.gift?.name || '',
        h.winner?.code || '-',
        h.winner?.display_name || 'โหมดสุ่มของขวัญ',
        h.winner?.department || '-',
        h.winner?.workgroup_name || '-',
        st,
        h.drawn_at || '',
        h.draw_hash || ''
      ]);
    });

    const csv = '\uFEFF' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `KMLS_NewYear_Gachapon_Winners_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    this.toast('ส่งออกรายชื่อผู้โชคดี (CSV) เรียบร้อย', 'success');
  },

  printSummary() {
    this.switchTab('history');
    this.toast('กำลังเตรียมใบสรุปผลรางวัลสำหรับพิมพ์...', 'info');
    setTimeout(() => window.print(), 350);
  }
};

document.addEventListener('DOMContentLoaded', () => GachaponApp.init());

