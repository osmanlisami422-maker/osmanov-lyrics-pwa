(() => {
  'use strict';

  const DEFAULT_COVER_SRC = document.getElementById('coverArt').getAttribute('src');

  // --- DOM REFERENCES ---
  const audioPlayer = document.getElementById('audioPlayer');
  const lyricsContainer = document.getElementById('lyricsContainer');
  const coverArt = document.getElementById('coverArt');
  const diskContainer = document.getElementById('diskContainer');
  const bgLayer1 = document.getElementById('bgLayer1');
  const bgLayer2 = document.getElementById('bgLayer2');
  const bgVideo = document.getElementById('bgVideo');
  const bgModeSelect = document.getElementById('bgModeSelect');
  const fontSelect = document.getElementById('fontSelect');
  const animSelect = document.getElementById('animSelect');
  const formatSelect = document.getElementById('formatSelect');
  const coverShapeSelect = document.getElementById('coverShapeSelect');
  const atmosphereSelect = document.getElementById('atmosphereSelect');
  const presetSelect = document.getElementById('presetSelect');
  const bgColorPicker = document.getElementById('bgColorPicker');
  const textColorPicker = document.getElementById('textColorPicker');
  const mobileParamsGroup = document.getElementById('mobileParamsGroup');
  const mobileDiskSize = document.getElementById('mobileDiskSize');
  const mobileLyricSize = document.getElementById('mobileLyricSize');

  const PLAY_SVG = '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  const PAUSE_SVG = '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6V5zm8 0h4v14h-4V5z"/></svg>';
  const MINI_PLAY_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  const MINI_PAUSE_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6V5zm8 0h4v14h-4V5z"/></svg>';

  const trackTitle = document.getElementById('trackTitle');
  const trackArtist = document.getElementById('trackArtist');
  const eqLines = document.querySelectorAll('.eq-line');

  const btnPlay = document.getElementById('btnPlay');
  const btnPrev = document.getElementById('btnPrev');
  const btnNext = document.getElementById('btnNext');
  const progressBar = document.getElementById('progressBar');
  const currentTimeEl = document.getElementById('currentTime');
  const durationTimeEl = document.getElementById('durationTime');

  const miniPlayer = document.getElementById('miniPlayer');
  const miniCover = document.getElementById('miniCover');
  const miniTitle = document.getElementById('miniTitle');
  const miniArtist = document.getElementById('miniArtist');
  const miniMeta = document.getElementById('miniMeta');
  const miniPrevBtn = document.getElementById('miniPrevBtn');
  const miniPlayBtn = document.getElementById('miniPlayBtn');
  const miniNextBtn = document.getElementById('miniNextBtn');

  const togglePanelBtn = document.getElementById('togglePanelBtn');
  const closeInspectorBtn = document.getElementById('closeInspectorBtn');
  const installAppBtn = document.getElementById('installAppBtn');
  const btnTiktokMode = document.getElementById('btnTiktokMode');
  const btnLyricsOnlyMode = document.getElementById('btnLyricsOnlyMode');
  const btnPureFullscreenMode = document.getElementById('btnPureFullscreenMode');
  const exitTiktokBtn = document.getElementById('exitTiktokBtn');
  const pwaToast = document.getElementById('pwaToast');

  const btnRecordSync = document.getElementById('btnRecordSync');
  const btnToggleSpaceSync = document.getElementById('btnToggleSpaceSync');
  const btnResetSync = document.getElementById('btnResetSync');
  const btnDownloadLrc = document.getElementById('btnDownloadLrc');
  const btnShiftMinus = document.getElementById('btnShiftMinus');
  const btnShiftPlus = document.getElementById('btnShiftPlus');
  const syncStatus = document.getElementById('syncStatus');
  const playlistInput = document.getElementById('playlistInput');
  const playlistStatus = document.getElementById('playlistStatus');

  const atmosphereCanvas = document.getElementById('atmosphereCanvas');
  const lightningFlash = document.getElementById('lightningFlash');
  const atmoCtx = atmosphereCanvas.getContext('2d');

  // Navigation & Views
  const viewNowPlaying = document.getElementById('viewNowPlaying');
  const viewLibrary = document.getElementById('viewLibrary');
  const navNowPlaying = document.getElementById('navNowPlaying');
  const navLibrary = document.getElementById('navLibrary');
  const navWriteLyrics = document.getElementById('navWriteLyrics');
  const navAutoSync = document.getElementById('navAutoSync');
  const navSaveTrack = document.getElementById('navSaveTrack');
  const navToggleInspector = document.getElementById('navToggleInspector');
  const sidebarCollections = document.getElementById('sidebarCollections');
  const libraryCountBadge = document.getElementById('libraryCountBadge');
  const librarySubtitle = document.getElementById('librarySubtitle');
  const librarySearchInput = document.getElementById('librarySearchInput');
  const libraryFilterPills = document.getElementById('libraryFilterPills');
  const libraryGrid = document.getElementById('libraryGrid');
  const libRefreshBtn = document.getElementById('libRefreshBtn');
  const libSaveCurrentBtn = document.getElementById('libSaveCurrentBtn');
  const topSaveBtn = document.getElementById('topSaveBtn');
  const inspectorSaveLibBtn = document.getElementById('inspectorSaveLibBtn');

  // Server status indicators
  const sidebarServerCard = document.getElementById('sidebarServerCard');
  const sidebarServerDot = document.getElementById('sidebarServerDot');
  const sidebarServerTitle = document.getElementById('sidebarServerTitle');
  const sidebarServerSub = document.getElementById('sidebarServerSub');
  const topServerPill = document.getElementById('topServerPill');
  const topServerDot = document.getElementById('topServerDot');
  const topServerText = document.getElementById('topServerText');

  // Lyrics editor modal
  const lyricsEditorBackdrop = document.getElementById('lyricsEditorBackdrop');
  const lyricsEditorTextarea = document.getElementById('lyricsEditorTextarea');
  const openLyricsEditorTopBtn = document.getElementById('openLyricsEditorTopBtn');
  const openLyricsEditorBarBtn = document.getElementById('openLyricsEditorBarBtn');
  const lyricsEditorApplyBtn = document.getElementById('lyricsEditorApplyBtn');
  const lyricsEditorAutoSyncBtn = document.getElementById('lyricsEditorAutoSyncBtn');
  const lyricsEditorClearBtn = document.getElementById('lyricsEditorClearBtn');
  const lyricsEditorCloseBtn = document.getElementById('lyricsEditorCloseBtn');

  // Save to library modal
  const saveLibraryBackdrop = document.getElementById('saveLibraryBackdrop');
  const saveTrackTitle = document.getElementById('saveTrackTitle');
  const saveTrackArtist = document.getElementById('saveTrackArtist');
  const saveTrackCollection = document.getElementById('saveTrackCollection');
  const collectionsDatalist = document.getElementById('collectionsDatalist');
  const saveTrackFavorite = document.getElementById('saveTrackFavorite');
  const saveLibraryStatus = document.getElementById('saveLibraryStatus');
  const confirmSaveLibraryBtn = document.getElementById('confirmSaveLibraryBtn');
  const saveAsNewLibraryBtn = document.getElementById('saveAsNewLibraryBtn');
  const closeSaveLibraryBtn = document.getElementById('closeSaveLibraryBtn');

  // Auto-sync modal
  const autoSyncBackdrop = document.getElementById('autoSyncBackdrop');
  const openAutoSyncBarBtn = document.getElementById('openAutoSyncBarBtn');
  const retrySyncStatusBtn = document.getElementById('retrySyncStatusBtn');
  const autoSyncCloseBtn = document.getElementById('autoSyncCloseBtn');
  const autoSyncAudioInfo = document.getElementById('autoSyncAudioInfo');
  const serverOfflineBanner = document.getElementById('serverOfflineBanner');
  const autoSyncTrackInput = document.getElementById('autoSyncTrackInput');
  const autoSyncArtistInput = document.getElementById('autoSyncArtistInput');
  const autoSyncLangSelect = document.getElementById('autoSyncLangSelect');
  const autoSyncModelSelect = document.getElementById('autoSyncModelSelect');
  const autoSyncUseExistingLyrics = document.getElementById('autoSyncUseExistingLyrics');
  const autoSyncStatus = document.getElementById('autoSyncStatus');
  const autoSyncCandidates = document.getElementById('autoSyncCandidates');
  const autoSyncHybridBtn = document.getElementById('autoSyncHybridBtn');
  const autoSyncGeminiBtn = document.getElementById('autoSyncGeminiBtn');
  const autoSyncWhisperOnlyBtn = document.getElementById('autoSyncWhisperOnlyBtn');
  const geminiBadgeText = document.getElementById('geminiBadgeText');
  const toggleGeminiKeyBtn = document.getElementById('toggleGeminiKeyBtn');
  const geminiKeyBox = document.getElementById('geminiKeyBox');
  const geminiKeyInput = document.getElementById('geminiKeyInput');
  const saveGeminiKeyBtn = document.getElementById('saveGeminiKeyBtn');
  const clearGeminiKeyBtn = document.getElementById('clearGeminiKeyBtn');

  // Install modal
  const installModalBackdrop = document.getElementById('installModalBackdrop');
  const installModalTitle = document.getElementById('installModalTitle');
  const installModalSub = document.getElementById('installModalSub');
  const installHttpsNote = document.getElementById('installHttpsNote');
  const installStepsList = document.getElementById('installStepsList');
  const installModalClose = document.getElementById('installModalClose');

  // --- APP STATE ---
  let parsedLyrics = [];
  let cachedLyricEls = [];
  let smoothVoiceAvg = 0;
  let currentActiveIndex = -1;
  let lyricsBelongsToCurrentTrack = false;
  let currentImgUrl = '';
  let currentVideoUrl = '';
  let currentAudioObjectUrl = '';
  let currentAudioFile = null;
  let currentCoverFile = null;
  let currentVideoFile = null;
  let currentLibraryId = '';
  let currentLibraryCollection = 'Ümumi';
  let currentLibraryFavorite = false;
  let currentView = 'now-playing';
  let activeCollectionFilter = '__ALL__';
  let libraryItems = [];
  let libraryCollections = ['Ümumi', 'Sevimlilər'];
  let libraryOnline = false;

  let recordCursor = 0;
  let spaceSyncEnabled = false;
  try {
    spaceSyncEnabled = localStorage.getItem('osmanovSpaceSyncMode') === '1';
  } catch {}
  let playlist = []; // array of { kind: 'file'|'library', file?, item? }
  let playlistIndex = -1;
  let shuffleMode = false;
  let repeatMode = false;

  let serverOnline = false;
  let geminiAvailable = false;
  let whisperAvailable = false;
  let isLocalClient = false;
  let toastTimer = null;

  function isMobileView() {
    return window.innerWidth <= 860;
  }

  function showToast(msg, duration = 3000) {
    if (!pwaToast) return;
    pwaToast.innerText = msg;
    pwaToast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => pwaToast.classList.remove('show'), duration);
  }

  function setStatusBox(el, msg, kind = '') {
    if (!el) return;
    if (!msg) {
      el.className = 'status-box';
      el.innerText = '';
      return;
    }
    el.innerText = msg;
    el.className = 'status-box show' + (kind ? ' ' + kind : '');
  }

  function formatTime(secs) {
    const sTotal = Math.max(0, Number(secs) || 0);
    const m = Math.floor(sTotal / 60);
    const s = Math.floor(sTotal % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  function buildLrcFromParsed(lines) {
    return (lines || []).map((l) => {
      const totalSec = Math.max(0, Number(l.time) || 0);
      let min = Math.floor(totalSec / 60);
      let sec = Math.floor(totalSec % 60);
      let ms = Math.round((totalSec - Math.floor(totalSec)) * 100);
      if (ms >= 100) { ms = 0; sec += 1; }
      if (sec >= 60) { sec = 0; min += 1; }
      return `[${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(ms).padStart(2, '0')}] ${l.text}`;
    }).join('\n');
  }

  function updateTrackBadges() {
    miniTitle.innerText = trackTitle.innerText;
    miniArtist.innerText = trackArtist.innerText;
    miniCover.src = coverArt.src || DEFAULT_COVER_SRC;
    miniPlayer.classList.toggle('visible', Boolean(audioPlayer.src));
  }

  async function fetchWithTimeout(url, options = {}, timeoutMs = 5500) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      return await fetch(url, { ...options, signal: ctrl.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  async function parseJsonSafe(resp) {
    const text = await resp.text();
    if (!text) return {};
    try {
      return JSON.parse(text);
    } catch {
      return { ok: false, error: `Server cavabı oxunmadı (HTTP ${resp.status}).` };
    }
  }

  function friendlyNetworkError(err) {
    const msg = String(err?.message || err || '');
    if (/failed to fetch|networkerror|load failed|abort/i.test(msg)) {
      return 'Serverlə əlaqə yoxdur (server bağlıdır). Kompüterdə «start-app.bat» faylını işə salın və «🔄 Yenidən yoxla» düyməsinə basın.';
    }
    return msg || 'Gözlənilməz xəta baş verdi.';
  }

  // --- INITIAL MOBILE STATE ---
  if (isMobileView()) {
    document.body.classList.add('inspector-closed');
  }

  // --- VIEW SWITCHING ---
  function switchView(viewName) {
    currentView = viewName;
    const isLib = viewName === 'library';
    viewNowPlaying.classList.toggle('active', !isLib);
    viewLibrary.classList.toggle('active', isLib);
    navNowPlaying.classList.toggle('active', !isLib);
    navLibrary.classList.toggle('active', isLib);
    document.body.classList.toggle('library-active', isLib);

    document.querySelectorAll('.mob-tab').forEach((btn) => {
      const m = btn.dataset.mob;
      btn.classList.toggle('active', (m === 'library' && isLib) || (m === 'now-playing' && !isLib));
    });

    if (isLib) {
      loadLibraryView();
    }
    updateTrackBadges();
  }

  navNowPlaying.addEventListener('click', () => switchView('now-playing'));
  navLibrary.addEventListener('click', () => switchView('library'));
  miniMeta.addEventListener('click', () => switchView('now-playing'));
  miniCover.addEventListener('click', () => switchView('now-playing'));

  // --- INSPECTOR & FULL-CLEAN TOGGLE ---
  function toggleAllPanels() {
    if (isMobileView()) {
      document.body.classList.toggle('panel-hidden');
      document.body.classList.add('inspector-closed');
    } else {
      document.body.classList.toggle('panel-hidden');
    }
  }

  togglePanelBtn.addEventListener('click', toggleAllPanels);
  navToggleInspector.addEventListener('click', () => {
    document.body.classList.toggle('inspector-closed');
  });
  closeInspectorBtn.addEventListener('click', () => {
    document.body.classList.add('inspector-closed');
  });

  // Mobile bottom navigation
  document.querySelectorAll('.mob-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.mob;
      if (target === 'now-playing') {
        document.body.classList.add('inspector-closed');
        switchView('now-playing');
      } else if (target === 'library') {
        document.body.classList.add('inspector-closed');
        switchView('library');
      } else if (target === 'write') {
        document.body.classList.add('inspector-closed');
        openLyricsEditor();
      } else if (target === 'ai') {
        document.body.classList.add('inspector-closed');
        openAutoSyncModal();
      } else if (target === 'studio') {
        document.body.classList.toggle('inspector-closed');
      }
    });
  });

  // Video / TikTok mode
  btnTiktokMode.addEventListener('click', () => {
    switchView('now-playing');
    document.body.classList.add('tiktok-mode');
    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  });
  exitTiktokBtn.addEventListener('click', () => {
    document.body.classList.remove('tiktok-mode', 'lyrics-only', 'pure-fullscreen');
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  });

  function toggleLyricsOnlyMode() {
    const entering = !document.body.classList.contains('lyrics-only');
    if (entering) {
      switchView('now-playing');
      document.body.classList.add('lyrics-only');
    } else {
      document.body.classList.remove('lyrics-only');
    }
  }

  if (btnLyricsOnlyMode) {
    btnLyricsOnlyMode.addEventListener('click', toggleLyricsOnlyMode);
  }
  if (btnPureFullscreenMode) {
    btnPureFullscreenMode.addEventListener('click', () => togglePureFullscreen());
  }

  // --- PWA INSTALL ---
  let deferredInstallPrompt = null;
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const isSecureOrigin = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';

  if (!isStandalone && (isIOS || isAndroid)) {
    installAppBtn.classList.add('visible');
  }

  function openInstallGuide() {
    installStepsList.innerHTML = '';
    setStatusBox(installHttpsNote, '');
    let steps = [];
    if (isIOS) {
      installModalTitle.innerText = 'iPhone / iPad-də quraşdır';
      installModalSub.innerText = 'Safari ilə Ana Ekrana əlavə et';
      steps = [
        '1. Bu səhifəni Safari brauzerində açın.',
        '2. Aşağıdakı Paylaş (Share ↑) ikonuna toxunun.',
        '3. «Ana Ekrana Əlavə Et» (Add to Home Screen) seçin.',
        '4. Yuxarı sağda «Əlavə Et» (Add) düyməsinə toxunun.'
      ];
      if (!isSecureOrigin) {
        setStatusBox(installHttpsNote, 'Qeyd: Hazırda HTTP (Wi-Fi) ünvanındasınız. İkon düşəcək, tam oflayn rejim üçün HTTPS lazımdır.', 'warn');
      }
    } else if (isAndroid) {
      installModalTitle.innerText = 'Android-də quraşdır';
      installModalSub.innerText = 'Chrome / Edge / Samsung Internet';
      steps = [
        '1. Brauzerin yuxarı sağındakı ⋮ menyusuna toxunun.',
        '2. «Tətbiqi quraşdır» və ya «Ana ekrana əlavə et» seçin.',
        '3. Təsdiqləyin — tətbiq ikonu ana ekrana düşəcək.'
      ];
      if (!isSecureOrigin) {
        setStatusBox(installHttpsNote, 'Qeyd: Tam PWA quraşdırılması üçün HTTPS lazımdır. Wi-Fi HTTP-də qısayol kimi əlavə edilir.', 'warn');
      }
    } else {
      installModalTitle.innerText = 'Tətbiq kimi quraşdır';
      installModalSub.innerText = 'Chrome / Edge / Safari';
      steps = [
        '1. Brauzerin ünvan sətrinin sağındakı Quraşdır (Install) ikonuna klikləyin.',
        '2. Təsdiqləyin — proqram ayrıca pəncərədə açılacaq.'
      ];
    }
    steps.forEach((t) => {
      const li = document.createElement('li');
      li.innerText = t;
      installStepsList.appendChild(li);
    });
    installModalBackdrop.classList.add('open');
  }

  installModalClose.addEventListener('click', () => installModalBackdrop.classList.remove('open'));
  installModalBackdrop.addEventListener('click', (e) => {
    if (e.target === installModalBackdrop) installModalBackdrop.classList.remove('open');
  });

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    if (!isStandalone) installAppBtn.classList.add('visible');
  });
  installAppBtn.addEventListener('click', async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const { outcome } = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      if (outcome === 'accepted') {
        installAppBtn.classList.remove('visible');
        showToast('Tətbiq quraşdırılır...');
      }
      return;
    }
    openInstallGuide();
  });
  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    installAppBtn.classList.remove('visible');
    installModalBackdrop.classList.remove('open');
    showToast('Osmanov Lyrics tətbiq kimi quraşdırıldı!');
  });

  if ('serviceWorker' in navigator && isSecureOrigin) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { scope: './' })
        .then((reg) => {
          reg.addEventListener('updatefound', () => {
            const nw = reg.installing;
            if (!nw) return;
            nw.addEventListener('statechange', () => {
              if (nw.state === 'installed' && navigator.serviceWorker.controller) {
                showToast('Yeniləmə hazırdır — səhifəni yeniləyin.', 4500);
              }
            });
          });
        })
        .catch(() => {});
    });
  }

  // --- VISUAL SETTINGS & PERSISTENCE ---
  function getCurrentSettingsObject() {
    return {
      title: trackTitle.innerText,
      artist: trackArtist.innerText,
      font: fontSelect.value,
      anim: animSelect.value,
      bgMode: bgModeSelect.value,
      preset: presetSelect.value,
      format: formatSelect.value,
      coverShape: coverShapeSelect.value,
      atmosphere: atmosphereSelect.value,
      bgColor: bgColorPicker.value,
      textColor: textColorPicker.value,
      mobileDiskSize: mobileDiskSize.value,
      mobileLyricSize: mobileLyricSize.value
    };
  }

  function applySettingsObject(s, skipTitle = false) {
    if (!s || typeof s !== 'object') return;
    if (!skipTitle && s.title) trackTitle.innerText = s.title;
    if (!skipTitle && s.artist) trackArtist.innerText = s.artist;
    if (s.font) { fontSelect.value = s.font; lyricsContainer.style.fontFamily = s.font; }
    if (s.anim) { animSelect.value = s.anim; lyricsContainer.className = `lyrics-container ${s.anim}`; }
    document.body.classList.remove('format-916', 'format-11', 'format-45');
    if (s.format && s.format !== 'free') {
      formatSelect.value = s.format;
      document.body.classList.add(s.format);
      mobileParamsGroup.style.display = 'flex';
    } else {
      formatSelect.value = 'free';
      mobileParamsGroup.style.display = 'none';
    }
    if (s.mobileDiskSize) {
      mobileDiskSize.value = s.mobileDiskSize;
      document.documentElement.style.setProperty('--mobile-disk-size', s.mobileDiskSize + 'px');
    }
    if (s.mobileLyricSize) {
      mobileLyricSize.value = s.mobileLyricSize;
      document.documentElement.style.setProperty('--mobile-lyric-size', s.mobileLyricSize + 'px');
    }
    coverShapeSelect.value = s.coverShape === 'vinyl' ? 'vinyl' : 'square';
    diskContainer.classList.toggle('shape-vinyl', s.coverShape === 'vinyl');
    atmosphereSelect.value = s.atmosphere || 'none';
    setAtmosphere(s.atmosphere || 'none');
    bgModeSelect.value = s.bgMode || 'fluid';
    presetSelect.value = s.preset || '';
    bgLayer1.classList.remove('preset-sunset', 'preset-ocean', 'preset-violet', 'preset-forest', 'preset-mono');
    bgLayer2.classList.remove('preset-sunset', 'preset-ocean', 'preset-violet', 'preset-forest', 'preset-mono');
    if (s.preset) {
      bgLayer1.classList.add(s.preset);
      bgLayer2.classList.add(s.preset);
      bgLayer1.style.display = 'block';
      bgLayer2.style.display = 'block';
      bgLayer1.style.backgroundImage = 'none';
      bgLayer2.style.backgroundImage = 'none';
    } else {
      updateBackground();
    }
    if (s.bgColor) { bgColorPicker.value = s.bgColor; document.body.style.backgroundColor = s.bgColor; }
    if (s.textColor) { textColorPicker.value = s.textColor; document.body.style.color = s.textColor; }
  }

  function saveSettings() {
    try { localStorage.setItem('osmanovLyricsSettings', JSON.stringify(getCurrentSettingsObject())); } catch {}
    updateTrackBadges();
  }

  function restoreSettings() {
    try {
      const s = JSON.parse(localStorage.getItem('osmanovLyricsSettings'));
      if (s) applySettingsObject(s, false);
    } catch {}
  }

  // --- FORMAT, SHAPE, PRESET, FONT, ANIM, COLORS ---
  formatSelect.addEventListener('change', (e) => {
    document.body.classList.remove('format-916', 'format-11', 'format-45');
    if (e.target.value !== 'free') document.body.classList.add(e.target.value);
    mobileParamsGroup.style.display = e.target.value !== 'free' ? 'flex' : 'none';
    saveSettings();
  });
  mobileDiskSize.addEventListener('input', (e) => {
    document.documentElement.style.setProperty('--mobile-disk-size', e.target.value + 'px');
    saveSettings();
  });
  mobileLyricSize.addEventListener('input', (e) => {
    document.documentElement.style.setProperty('--mobile-lyric-size', e.target.value + 'px');
    saveSettings();
  });
  coverShapeSelect.addEventListener('change', (e) => {
    diskContainer.classList.toggle('shape-vinyl', e.target.value === 'vinyl');
    if (e.target.value === 'vinyl' && !audioPlayer.paused) startDiskSpin();
    saveSettings();
  });
  fontSelect.addEventListener('change', (e) => {
    lyricsContainer.style.fontFamily = e.target.value;
    saveSettings();
  });
  animSelect.addEventListener('change', (e) => {
    lyricsContainer.className = `lyrics-container ${e.target.value}`;
    saveSettings();
  });
  bgColorPicker.addEventListener('input', (e) => { document.body.style.backgroundColor = e.target.value; saveSettings(); });
  textColorPicker.addEventListener('input', (e) => { document.body.style.color = e.target.value; saveSettings(); });
  [trackTitle, trackArtist].forEach((el) => el.addEventListener('blur', saveSettings));

  function startDiskSpin() {
    diskContainer.classList.remove('spin-idle');
    void coverArt.offsetWidth;
    diskContainer.classList.add('spin-once');
    diskContainer.classList.add('playing');
  }
  function stopDiskSpin() {
    diskContainer.classList.remove('spin-once', 'spin-idle', 'playing');
  }
  coverArt.addEventListener('animationend', (e) => {
    if (e.animationName === 'vinylSpin' && diskContainer.classList.contains('spin-once')) {
      diskContainer.classList.remove('spin-once');
      diskContainer.classList.add('spin-idle');
    }
  });

  function updateBackground() {
    const mode = bgModeSelect.value;
    if (presetSelect.value && mode === 'fluid') {
      bgVideo.style.display = 'none';
      bgVideo.pause();
      bgLayer1.style.display = 'block';
      bgLayer2.style.display = 'block';
      bgLayer1.style.backgroundImage = 'none';
      bgLayer2.style.backgroundImage = 'none';
      return;
    }
    if (mode === 'fluid') {
      bgVideo.style.display = 'none';
      bgVideo.pause();
      if (currentImgUrl) {
        bgLayer1.style.filter = '';
        bgLayer1.style.animationDuration = '';
        bgLayer1.style.backgroundImage = `url('${currentImgUrl}')`;
        bgLayer2.style.backgroundImage = `url('${currentImgUrl}')`;
        bgLayer1.style.display = 'block';
        bgLayer2.style.display = 'block';
        bgLayer1.style.animationPlayState = 'running';
        bgLayer2.style.animationPlayState = 'running';
      } else {
        bgLayer1.style.display = 'none';
        bgLayer2.style.display = 'none';
      }
    } else if (mode === 'video') {
      bgLayer1.style.display = 'none';
      bgLayer2.style.display = 'none';
      if (bgVideo.src) {
        bgVideo.style.display = 'block';
        bgVideo.play().catch(() => {});
      }
    } else if (mode === 'static') {
      bgVideo.style.display = 'none';
      bgVideo.pause();
      if (currentImgUrl) {
        bgLayer1.style.backgroundImage = `url('${currentImgUrl}')`;
        bgLayer1.style.display = 'block';
        bgLayer2.style.display = 'none';
        bgLayer1.style.animationPlayState = 'running';
        bgLayer1.style.animationDuration = isMobileView() ? '26s' : '22s';
        bgLayer1.style.filter = isMobileView()
          ? 'blur(26px) brightness(0.58) saturate(185%)'
          : 'blur(38px) brightness(0.55) saturate(200%) contrast(130%)';
      }
    } else {
      bgVideo.style.display = 'none';
      bgVideo.pause();
      bgLayer1.style.display = 'none';
      bgLayer2.style.display = 'none';
    }
  }

  bgModeSelect.addEventListener('change', () => { updateBackground(); saveSettings(); });
  presetSelect.addEventListener('change', (e) => {
    bgLayer1.classList.remove('preset-sunset', 'preset-ocean', 'preset-violet', 'preset-forest', 'preset-mono');
    bgLayer2.classList.remove('preset-sunset', 'preset-ocean', 'preset-violet', 'preset-forest', 'preset-mono');
    if (e.target.value) {
      bgModeSelect.value = 'fluid';
      bgLayer1.classList.add(e.target.value);
      bgLayer2.classList.add(e.target.value);
      bgLayer1.style.display = 'block';
      bgLayer2.style.display = 'block';
      bgLayer1.style.backgroundImage = 'none';
      bgLayer2.style.backgroundImage = 'none';
    } else {
      updateBackground();
    }
    saveSettings();
  });

  // Dominant color extraction from cover
  function extractDominantColor(imgEl) {
    try {
      const c = document.createElement('canvas');
      c.width = 40; c.height = 40;
      const ctx = c.getContext('2d');
      ctx.drawImage(imgEl, 0, 0, 40, 40);
      const data = ctx.getImageData(0, 0, 40, 40).data;
      let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < data.length; i += 4) { r += data[i]; g += data[i + 1]; b += data[i + 2]; n++; }
      r = Math.round(r / n); g = Math.round(g / n); b = Math.round(b / n);
      const tint = `rgb(${Math.round(r * 0.45)}, ${Math.round(g * 0.45)}, ${Math.round(b * 0.45)})`;
      document.body.style.backgroundColor = tint;
      bgColorPicker.value = '#' + [r, g, b].map((v) => Math.round(v * 0.45).toString(16).padStart(2, '0')).join('');
    } catch {}
  }
  coverArt.addEventListener('load', () => {
    if (currentImgUrl && !currentImgUrl.startsWith('data:')) extractDominantColor(coverArt);
  });

  // --- ATMOSPHERE PARTICLES ---
  let atmoParticles = [];
  let atmoMode = 'none';
  let atmoRunning = false;
  let lastLightning = 0;

  function resizeAtmoCanvas() {
    atmosphereCanvas.width = window.innerWidth;
    atmosphereCanvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resizeAtmoCanvas);
  resizeAtmoCanvas();

  function makeAtmoParticle(mode, randomY) {
    const w = atmosphereCanvas.width, h = atmosphereCanvas.height;
    if (mode === 'rain') {
      return { x: Math.random() * w, y: randomY ? Math.random() * h : -20, len: 14 + Math.random() * 18, speed: 9 + Math.random() * 7, alpha: 0.25 + Math.random() * 0.35 };
    }
    if (mode === 'embers') {
      return { x: Math.random() * w, y: randomY ? Math.random() * h : h + 10, r: 1.5 + Math.random() * 2.5, speed: 0.4 + Math.random() * 1.1, drift: (Math.random() - 0.5) * 0.6, alpha: 0.4 + Math.random() * 0.5, hue: 28 + Math.random() * 25 };
    }
    return { x: Math.random() * w, y: Math.random() * h, r: 0.6 + Math.random() * 1.6, phase: Math.random() * Math.PI * 2, speed: 0.15 + Math.random() * 0.3, driftY: (Math.random() - 0.5) * 0.15 };
  }

  function setAtmosphere(mode) {
    atmoMode = mode || 'none';
    const mobile = isMobileView();
    const counts = mobile ? { rain: 65, embers: 32, stardust: 50 } : { rain: 140, embers: 70, stardust: 110 };
    atmoParticles = atmoMode === 'none' ? [] : Array.from({ length: counts[atmoMode] || 0 }, () => makeAtmoParticle(atmoMode, true));
    if (atmoMode !== 'none' && !atmoRunning) { atmoRunning = true; requestAnimationFrame(atmoLoop); }
  }

  function atmoLoop(ts) {
    const w = atmosphereCanvas.width, h = atmosphereCanvas.height;
    const mobile = isMobileView();
    atmoCtx.clearRect(0, 0, w, h);
    if (atmoMode === 'rain') {
      atmoCtx.strokeStyle = 'rgba(200,220,255,0.5)';
      atmoCtx.lineWidth = 1.2;
      atmoParticles.forEach((p) => {
        atmoCtx.globalAlpha = p.alpha;
        atmoCtx.beginPath();
        atmoCtx.moveTo(p.x, p.y);
        atmoCtx.lineTo(p.x - 2, p.y + p.len);
        atmoCtx.stroke();
        p.y += p.speed; p.x -= 0.6;
        if (p.y > h) { p.y = -20; p.x = Math.random() * w; }
      });
      atmoCtx.globalAlpha = 1;
      if (!lastLightning || ts - lastLightning > 6000 + Math.random() * 9000) {
        lastLightning = ts;
        lightningFlash.style.transition = 'none';
        lightningFlash.style.opacity = '0.5';
        setTimeout(() => { lightningFlash.style.transition = 'opacity 0.6s ease'; lightningFlash.style.opacity = '0'; }, 90);
      }
    } else if (atmoMode === 'embers') {
      atmoParticles.forEach((p) => {
        if (!mobile) {
          atmoCtx.beginPath();
          atmoCtx.fillStyle = `hsla(${p.hue}, 95%, 60%, ${p.alpha})`;
          atmoCtx.shadowColor = `hsla(${p.hue}, 100%, 55%, 0.8)`;
          atmoCtx.shadowBlur = 6;
          atmoCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          atmoCtx.fill();
        } else {
          atmoCtx.beginPath();
          atmoCtx.fillStyle = `hsla(${p.hue}, 100%, 55%, ${p.alpha * 0.28})`;
          atmoCtx.arc(p.x, p.y, p.r * 2.2, 0, Math.PI * 2);
          atmoCtx.fill();
          atmoCtx.beginPath();
          atmoCtx.fillStyle = `hsla(${p.hue}, 95%, 65%, ${p.alpha})`;
          atmoCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          atmoCtx.fill();
        }
        p.y -= p.speed; p.x += p.drift;
        if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
      });
      if (!mobile) atmoCtx.shadowBlur = 0;
    } else if (atmoMode === 'stardust') {
      atmoParticles.forEach((p) => {
        p.phase += 0.03;
        const tw = 0.3 + Math.abs(Math.sin(p.phase)) * 0.7;
        atmoCtx.beginPath();
        atmoCtx.fillStyle = `rgba(255,255,255,${tw})`;
        atmoCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        atmoCtx.fill();
        p.y += p.driftY;
        if (p.y < 0) p.y = h;
        if (p.y > h) p.y = 0;
      });
    }
    if (atmoMode !== 'none') requestAnimationFrame(atmoLoop);
    else atmoRunning = false;
  }

  atmosphereSelect.addEventListener('change', (e) => { setAtmosphere(e.target.value); saveSettings(); });

  // --- WEB AUDIO EQUALIZER ---
  let audioCtx, analyser, sourceNode, dataArray;
  let isAudioCtxReady = false;
  function initAudioContext() {
    if (isAudioCtxReady) return;
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      sourceNode = audioCtx.createMediaElementSource(audioPlayer);
      sourceNode.connect(analyser);
      analyser.connect(audioCtx.destination);
      dataArray = new Uint8Array(analyser.frequencyBinCount);
      isAudioCtxReady = true;
    } catch {}
  }

  // --- FILE UPLOADS ---
  document.getElementById('imageInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (currentImgUrl && currentImgUrl.startsWith('blob:')) URL.revokeObjectURL(currentImgUrl);
    currentCoverFile = file;
    currentImgUrl = URL.createObjectURL(file);
    coverArt.src = currentImgUrl;
    presetSelect.value = '';
    bgLayer1.classList.remove('preset-sunset', 'preset-ocean', 'preset-violet', 'preset-forest', 'preset-mono');
    bgLayer2.classList.remove('preset-sunset', 'preset-ocean', 'preset-violet', 'preset-forest', 'preset-mono');
    updateBackground();
    updateTrackBadges();
  });

  document.getElementById('videoInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (currentVideoUrl && currentVideoUrl.startsWith('blob:')) URL.revokeObjectURL(currentVideoUrl);
    currentVideoFile = file;
    currentVideoUrl = URL.createObjectURL(file);
    bgVideo.muted = true;
    bgVideo.loop = true;
    bgVideo.playsInline = true;
    bgVideo.src = currentVideoUrl;
    bgVideo.load();
    bgModeSelect.value = 'video';
    updateBackground();
    const tryPlay = () => bgVideo.play().catch(() => {});
    bgVideo.addEventListener('loadeddata', tryPlay, { once: true });
    bgVideo.addEventListener('canplay', tryPlay, { once: true });
  });

  function setTitleFromFileName(name) {
    const fileName = String(name || '').replace(/\.[^/.]+$/, '');
    if (fileName.includes(' - ')) {
      const parts = fileName.split(' - ');
      trackArtist.innerText = parts[0].trim();
      trackTitle.innerText = parts.slice(1).join(' - ').trim();
    } else if (fileName) {
      trackTitle.innerText = fileName;
      trackArtist.innerText = 'İfaçı Adı';
    }
  }

  function clearCurrentLyrics() {
    parsedLyrics = [];
    recordCursor = 0;
    lyricsBelongsToCurrentTrack = false;
    lyricsEditorTextarea.value = '';
    autoSyncUseExistingLyrics.checked = false;
    syncStatus.classList.remove('active');
    syncStatus.innerText = '';
    renderLyrics([]);
    try { localStorage.removeItem('osmanovLyricsDraft'); } catch {}
  }

  document.getElementById('audioInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (currentAudioObjectUrl) URL.revokeObjectURL(currentAudioObjectUrl);
    currentAudioFile = file;
    currentAudioObjectUrl = URL.createObjectURL(file);
    currentLibraryId = '';
    currentLibraryFavorite = false;
    audioPlayer.src = currentAudioObjectUrl;
    clearCurrentLyrics();
    setTitleFromFileName(file.name);
    saveSettings();
    updateTrackBadges();
    showToast(`Yeni mahnı yükləndi: ${file.name} (əvvəlki sözlər təmizləndi)`);
  });

  // --- PLAYLIST ---
  playlistInput.addEventListener('change', (e) => {
    const files = Array.from(e.target.files || []);
    files.forEach((f) => playlist.push({ kind: 'file', file: f }));
    playlistStatus.innerText = `Növbə: ${playlist.length}`;
    if (playlistIndex === -1 && playlist.length) loadPlaylistIndex(0);
  });

  function loadPlaylistIndex(idx) {
    if (idx < 0 || idx >= playlist.length) return;
    playlistIndex = idx;
    const entry = playlist[idx];
    playlistStatus.innerText = `Növbə: ${idx + 1}/${playlist.length}`;
    if (entry.kind === 'library' && entry.item) {
      loadLibraryTrack(entry.item, true);
      return;
    }
    const file = entry.file;
    if (!file) return;
    if (currentAudioObjectUrl) URL.revokeObjectURL(currentAudioObjectUrl);
    currentAudioFile = file;
    currentAudioObjectUrl = URL.createObjectURL(file);
    currentLibraryId = '';
    clearCurrentLyrics();
    audioPlayer.src = currentAudioObjectUrl;
    setTitleFromFileName(file.name);
    initAudioContext();
    audioPlayer.play().catch(() => {});
    updateTrackBadges();
  }

  function playPrev() {
    if (playlist.length) {
      loadPlaylistIndex(Math.max(0, playlistIndex - 1));
    } else if (libraryItems.length && currentLibraryId) {
      const idx = libraryItems.findIndex((x) => x.id === currentLibraryId);
      if (idx > 0) loadLibraryTrack(libraryItems[idx - 1], true);
    }
  }

  function playNext() {
    if (playlist.length) {
      const next = shuffleMode
        ? Math.floor(Math.random() * playlist.length)
        : (playlistIndex + 1) % playlist.length;
      loadPlaylistIndex(next);
    } else if (libraryItems.length) {
      if (shuffleMode) {
        loadLibraryTrack(libraryItems[Math.floor(Math.random() * libraryItems.length)], true);
      } else if (currentLibraryId) {
        const idx = libraryItems.findIndex((x) => x.id === currentLibraryId);
        const nextIdx = (idx + 1) % libraryItems.length;
        loadLibraryTrack(libraryItems[nextIdx], true);
      }
    }
  }

  btnPrev.addEventListener('click', playPrev);
  btnNext.addEventListener('click', playNext);
  miniPrevBtn.addEventListener('click', playPrev);
  miniNextBtn.addEventListener('click', playNext);

  function togglePlay() {
    if (!audioPlayer.src) {
      showToast('Əvvəlcə mahnı seçin və ya Kitabxanadan açın.');
      return;
    }
    initAudioContext();
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    if (audioPlayer.paused) {
      audioPlayer.play().catch(() => {});
      if (bgModeSelect.value === 'video') bgVideo.play().catch(() => {});
    } else {
      audioPlayer.pause();
      if (bgModeSelect.value === 'video') bgVideo.pause();
    }
  }

  btnPlay.addEventListener('click', togglePlay);
  miniPlayBtn.addEventListener('click', togglePlay);

  audioPlayer.addEventListener('timeupdate', () => {
    if (Number.isFinite(audioPlayer.duration) && audioPlayer.duration > 0) {
      progressBar.value = (audioPlayer.currentTime / audioPlayer.duration) * 100;
      currentTimeEl.innerText = formatTime(audioPlayer.currentTime);
      durationTimeEl.innerText = '-' + formatTime(audioPlayer.duration - audioPlayer.currentTime);
    }
  });
  progressBar.addEventListener('input', () => {
    if (Number.isFinite(audioPlayer.duration) && audioPlayer.duration > 0) {
      audioPlayer.currentTime = (progressBar.value / 100) * audioPlayer.duration;
    }
  });

  // --- LYRICS PARSING, RENDER & MANUAL SYNC ---
  function parseLRC(lrcText) {
    const lines = String(lrcText || '').split(/\r?\n/);
    const result = [];
    const timeRegex = /\[(\d{2}):(\d{2})\.(\d{2,3})\]/g;
    lines.forEach((line) => {
      const matches = [...line.matchAll(timeRegex)];
      if (!matches.length) return;
      const text = line.replace(timeRegex, '').trim();
      if (!text) return;
      matches.forEach((match) => {
        const min = parseInt(match[1], 10);
        const sec = parseInt(match[2], 10);
        const ms = parseInt(match[3], 10);
        const total = min * 60 + sec + ms / (match[3].length === 3 ? 1000 : 100);
        result.push({ time: total, text });
      });
    });
    return result.sort((a, b) => a.time - b.time);
  }

  function renderLyrics(lyrics) {
    lyricsContainer.className = `lyrics-container ${animSelect.value}`;
    lyricsContainer.innerHTML = '';
    cachedLyricEls = [];
    currentActiveIndex = -1;
    if (!lyrics.length) {
      const p = document.createElement('p');
      p.className = 'lyric-line active';
      p.innerText = 'Sözləri «✍️ Söz Yaz» ilə yazın və ya «✨ Avto-Sinxron AI» istifadə edin...';
      lyricsContainer.appendChild(p);
      cachedLyricEls = [p];
      updateTrackBadges();
      return;
    }
    const frag = document.createDocumentFragment();
    lyrics.forEach((line, idx) => {
      const p = document.createElement('p');
      p.classList.add('lyric-line');
      if (idx === 0) p.classList.add('active');
      p.innerText = line.text;
      p.addEventListener('click', () => {
        if (!audioPlayer.src) return;
        initAudioContext();
        if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
        audioPlayer.currentTime = line.time || 0;
        audioPlayer.play().catch(() => {});
        if (bgModeSelect.value === 'video') bgVideo.play().catch(() => {});
      });
      frag.appendChild(p);
      cachedLyricEls.push(p);
    });
    lyricsContainer.appendChild(frag);
    updateTrackBadges();
  }

  function applyLyricsText(content, saveDraft = true) {
    const raw = String(content || '').trim();
    if (!raw) {
      parsedLyrics = [];
      recordCursor = 0;
      renderLyrics([]);
      if (saveDraft) {
        try { localStorage.removeItem('osmanovLyricsDraft'); } catch {}
      }
      return 0;
    }
    const hasTimestamps = /\[\d{2}:\d{2}\.\d{2,3}\]/.test(raw);
    if (hasTimestamps) {
      parsedLyrics = parseLRC(raw);
    } else {
      parsedLyrics = raw.split(/\r?\n/)
        .map((t) => t.trim())
        .filter(Boolean)
        .map((text) => ({ time: 0, text }));
      recordCursor = 0;
    }
    renderLyrics(parsedLyrics);
    if (saveDraft) {
      try { localStorage.setItem('osmanovLyricsDraft', raw); } catch {}
    }
    lyricsBelongsToCurrentTrack = true;
    return parsedLyrics.length;
  }

  function triggerRecordTimestamp() {
    if (audioPlayer.paused || !parsedLyrics.length) return;
    if (recordCursor < parsedLyrics.length) {
      parsedLyrics[recordCursor].time = audioPlayer.currentTime;
      const lineEls = lyricsContainer.querySelectorAll('.lyric-line');
      if (lineEls[recordCursor]) lineEls[recordCursor].classList.add('recorded');
      recordCursor++;
      syncStatus.innerText = `Qeyd olundu: ${recordCursor} / ${parsedLyrics.length}`;
      syncStatus.classList.add('active');
      updateTrackBadges();
      if (recordCursor >= parsedLyrics.length) {
        setTimeout(() => syncStatus.classList.remove('active'), 2200);
      }
    }
  }

  function updateSpaceSyncButton() {
    if (!btnToggleSpaceSync) return;
    btnToggleSpaceSync.classList.toggle('primary', spaceSyncEnabled);
    btnToggleSpaceSync.innerText = spaceSyncEnabled
      ? '🔴 Space: Sinxron Yaz (Açıq)'
      : '⎵ Space: Oxut / Dayandır';
  }
  updateSpaceSyncButton();

  if (btnToggleSpaceSync) {
    btnToggleSpaceSync.addEventListener('click', () => {
      spaceSyncEnabled = !spaceSyncEnabled;
      try { localStorage.setItem('osmanovSpaceSyncMode', spaceSyncEnabled ? '1' : '0'); } catch {}
      updateSpaceSyncButton();
      showToast(
        spaceSyncEnabled
          ? 'Space aktiv: mahnı oxuyanda vaxt qeyd edəcək'
          : 'Space: yalnız Oxut / Dayandır (sözlərə toxunmur)',
        2400
      );
    });
  }

  btnRecordSync.addEventListener('click', triggerRecordTimestamp);
  btnResetSync.addEventListener('click', () => {
    parsedLyrics.forEach((l) => { l.time = 0; });
    recordCursor = 0;
    document.querySelectorAll('.lyric-line').forEach((el) => el.classList.remove('recorded'));
    syncStatus.innerText = 'Sıfırlandı';
    syncStatus.classList.add('active');
    updateTrackBadges();
    setTimeout(() => syncStatus.classList.remove('active'), 1500);
  });
  btnShiftMinus.addEventListener('click', () => {
    parsedLyrics.forEach((l) => { l.time = Math.max(0, l.time - 0.5); });
    showToast('Sözlər 0.5s tezə çəkildi', 1400);
  });
  btnShiftPlus.addEventListener('click', () => {
    parsedLyrics.forEach((l) => { l.time += 0.5; });
    showToast('Sözlər 0.5s gecə çəkildi', 1400);
  });
  btnDownloadLrc.addEventListener('click', () => {
    if (!parsedLyrics.length) { showToast('Əvvəlcə söz əlavə edin.'); return; }
    const lrc = buildLrcFromParsed(parsedLyrics);
    const blob = new Blob([lrc + '\n'], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${trackTitle.innerText} - ${trackArtist.innerText}.lrc`;
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById('lyricsInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = String(evt.target.result || '');
      lyricsEditorTextarea.value = content;
      const n = applyLyricsText(content, true);
      showToast(`${n} sətir söz yükləndi`);
    };
    reader.readAsText(file);
  });

  function togglePureFullscreen() {
    const entering = !document.body.classList.contains('pure-fullscreen');
    if (entering) {
      switchView('now-playing');
      document.body.classList.remove('tiktok-mode');
      document.body.classList.add('pure-fullscreen');
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } else {
      document.body.classList.remove('pure-fullscreen');
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }
  }

  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && document.body.classList.contains('pure-fullscreen')) {
      document.body.classList.remove('pure-fullscreen');
    }
  });

  window.addEventListener('keydown', (e) => {
    const active = document.activeElement;
    const isTyping = active === trackTitle || active === trackArtist ||
      (active && (active.tagName === 'TEXTAREA' || active.tagName === 'INPUT' || active.isContentEditable));
    const modalOpen = Boolean(document.querySelector('.modal-backdrop.open'));
    if (e.code === 'Escape' && (document.body.classList.contains('pure-fullscreen') || document.body.classList.contains('lyrics-only'))) {
      e.preventDefault();
      document.body.classList.remove('pure-fullscreen', 'lyrics-only');
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      return;
    }
    if (e.code === 'KeyF' && !e.ctrlKey && !e.metaKey && !e.altKey && !isTyping && !modalOpen) {
      e.preventDefault();
      togglePureFullscreen();
      return;
    }
    if (e.code === 'KeyL' && !e.ctrlKey && !e.metaKey && !e.altKey && !isTyping && !modalOpen) {
      e.preventDefault();
      toggleLyricsOnlyMode();
      return;
    }
    if (e.code === 'Space' && !isTyping && !modalOpen) {
      e.preventDefault();
      if (spaceSyncEnabled && !audioPlayer.paused) {
        triggerRecordTimestamp();
      } else {
        togglePlay();
      }
    }
  });

  // --- LYRICS SYNC LOOP (SMOOTH 60FPS GPU COMPOSITED) ---
  let scrollRafId = null;
  function smoothScrollTo(element, target, duration = 560) {
    if (scrollRafId) cancelAnimationFrame(scrollRafId);
    const start = element.scrollTop;
    const change = target - start;
    if (Math.abs(change) < 2) {
      element.scrollTop = target;
      return;
    }
    const startTime = performance.now();
    function step(now) {
      const elapsed = now - startTime;
      if (elapsed < duration) {
        const p = elapsed / duration;
        // Smooth Apple-like easeInOutCubic for zero harsh jerk
        const eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        element.scrollTop = start + change * eased;
        scrollRafId = requestAnimationFrame(step);
      } else {
        element.scrollTop = target;
        scrollRafId = null;
      }
    }
    scrollRafId = requestAnimationFrame(step);
  }

  let lyricsRafId = null;
  let isLyricsLoopRunning = false;
  function stopLyricsLoop() {
    isLyricsLoopRunning = false;
    if (lyricsRafId) { cancelAnimationFrame(lyricsRafId); lyricsRafId = null; }
  }
  function startLyricsLoop() {
    if (isLyricsLoopRunning) return;
    isLyricsLoopRunning = true;
    lyricsRafId = requestAnimationFrame(voiceLyricsLoop);
  }

  function voiceLyricsLoop() {
    if (!isLyricsLoopRunning || audioPlayer.paused) { stopLyricsLoop(); return; }
    const t = audioPlayer.currentTime;
    if (parsedLyrics.length) {
      let activeIndex = -1;
      for (let i = 0; i < parsedLyrics.length; i++) {
        const nextT = parsedLyrics[i + 1] ? parsedLyrics[i + 1].time : Infinity;
        if (t >= parsedLyrics[i].time && t < nextT) { activeIndex = i; break; }
      }
      if (activeIndex !== currentActiveIndex && activeIndex !== -1) {
        const prevIndex = currentActiveIndex;
        currentActiveIndex = activeIndex;
        if (prevIndex >= 0 && cachedLyricEls[prevIndex]) {
          cachedLyricEls[prevIndex].classList.remove('active');
          cachedLyricEls[prevIndex].style.transform = '';
        }
        const activeEl = cachedLyricEls[activeIndex];
        if (activeEl) {
          activeEl.classList.add('active');
          const targetScroll = activeEl.offsetTop - (lyricsContainer.clientHeight / 2) + (activeEl.clientHeight / 2);
          smoothScrollTo(lyricsContainer, targetScroll, isMobileView() ? 460 : 580);
        }
      }
    }

    if (analyser) {
      analyser.getByteFrequencyData(dataArray);
      let sum = 0;
      for (let i = 2; i < 12; i++) sum += dataArray[i] || 0;
      const avg = sum / 10;
      smoothVoiceAvg += (avg - smoothVoiceAvg) * 0.14;

      // GPU-composited scaleY equalizer (zero layout reflow!)
      eqLines.forEach((line, idx) => {
        const val = dataArray[idx * 3] || 10;
        const scaleY = Math.max(0.18, Math.min(1, val / 255));
        line.style.transform = `scaleY(${scaleY.toFixed(3)})`;
      });
    }
    lyricsRafId = requestAnimationFrame(voiceLyricsLoop);
  }

  audioPlayer.addEventListener('play', () => {
    btnPlay.innerHTML = PAUSE_SVG;
    miniPlayBtn.innerHTML = MINI_PAUSE_SVG;
    startDiskSpin();
    startLyricsLoop();
  });
  audioPlayer.addEventListener('pause', () => {
    btnPlay.innerHTML = PLAY_SVG;
    miniPlayBtn.innerHTML = MINI_PLAY_SVG;
    stopDiskSpin();
    stopLyricsLoop();
  });
  audioPlayer.addEventListener('ended', () => {
    stopLyricsLoop();
    if (repeatMode) {
      audioPlayer.currentTime = 0;
      audioPlayer.play().catch(() => {});
      return;
    }
    playNext();
  });

  // --- LYRICS EDITOR MODAL ---
  function openLyricsEditor() {
    if (!lyricsEditorTextarea.value && parsedLyrics.length > 0) {
      const hasTimes = parsedLyrics.some((l) => l.time > 0);
      lyricsEditorTextarea.value = hasTimes
        ? buildLrcFromParsed(parsedLyrics)
        : parsedLyrics.map((l) => l.text).join('\n');
    }
    lyricsEditorBackdrop.classList.add('open');
    setTimeout(() => lyricsEditorTextarea.focus(), 60);
  }
  function closeLyricsEditor() { lyricsEditorBackdrop.classList.remove('open'); }

  openLyricsEditorTopBtn.addEventListener('click', openLyricsEditor);
  openLyricsEditorBarBtn.addEventListener('click', openLyricsEditor);
  navWriteLyrics.addEventListener('click', openLyricsEditor);
  lyricsEditorCloseBtn.addEventListener('click', closeLyricsEditor);
  lyricsEditorBackdrop.addEventListener('click', (e) => {
    if (e.target === lyricsEditorBackdrop) closeLyricsEditor();
  });
  lyricsEditorClearBtn.addEventListener('click', () => {
    lyricsEditorTextarea.value = '';
    try { localStorage.removeItem('osmanovLyricsDraft'); } catch {}
    lyricsEditorTextarea.focus();
  });
  lyricsEditorApplyBtn.addEventListener('click', () => {
    const n = applyLyricsText(lyricsEditorTextarea.value, true);
    closeLyricsEditor();
    showToast(n ? `${n} sətir söz əlavə edildi!` : 'Sözlər təmizləndi.');
  });
  lyricsEditorAutoSyncBtn.addEventListener('click', () => {
    closeLyricsEditor();
    openAutoSyncModal();
  });

  // --- PERMANENT LIBRARY (SERVER + INDEXEDDB) ---
  function renderLibraryCollections() {
    sidebarCollections.innerHTML = '';
    libraryFilterPills.innerHTML = '';
    collectionsDatalist.innerHTML = '';

    const allCols = [{ key: '__ALL__', label: 'Hamısı', icon: '🎶' }, { key: '__FAV__', label: 'Sevimlilər', icon: '❤️' }];
    libraryCollections.forEach((c) => {
      if (c && c !== 'Sevimlilər') {
        allCols.push({ key: c, label: c, icon: '📁' });
      }
      const opt = document.createElement('option');
      opt.value = c;
      collectionsDatalist.appendChild(opt);
    });

    allCols.forEach((col) => {
      const count = col.key === '__ALL__'
        ? libraryItems.length
        : col.key === '__FAV__'
          ? libraryItems.filter((x) => x.favorite).length
          : libraryItems.filter((x) => (x.collection || 'Ümumi') === col.key).length;

      // Sidebar item
      const sb = document.createElement('button');
      sb.className = 'nav-btn' + (currentView === 'library' && activeCollectionFilter === col.key ? ' active' : '');
      const iconSpan = document.createElement('span');
      iconSpan.className = 'nav-icon';
      iconSpan.innerText = col.icon;
      const lblSpan = document.createElement('span');
      lblSpan.innerText = col.label;
      const bdg = document.createElement('span');
      bdg.className = 'nav-badge';
      bdg.innerText = String(count);
      sb.append(iconSpan, lblSpan, bdg);
      sb.addEventListener('click', () => {
        activeCollectionFilter = col.key;
        switchView('library');
        renderLibraryGrid();
        renderLibraryCollections();
      });
      sidebarCollections.appendChild(sb);

      // Filter pill
      const pill = document.createElement('button');
      pill.className = 'pill-btn' + (activeCollectionFilter === col.key ? ' active' : '');
      pill.innerText = `${col.icon} ${col.label} (${count})`;
      pill.addEventListener('click', () => {
        activeCollectionFilter = col.key;
        renderLibraryGrid();
        renderLibraryCollections();
      });
      libraryFilterPills.appendChild(pill);
    });
  }

  function getFilteredLibraryItems() {
    const q = (librarySearchInput.value || '').trim().toLowerCase();
    return libraryItems.filter((item) => {
      if (activeCollectionFilter === '__FAV__' && !item.favorite) return false;
      if (activeCollectionFilter !== '__ALL__' && activeCollectionFilter !== '__FAV__') {
        if ((item.collection || 'Ümumi') !== activeCollectionFilter) return false;
      }
      if (!q) return true;
      const hay = `${item.title || ''} ${item.artist || ''} ${item.collection || ''} ${item.lrc || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }

  async function hydrateCardCover(item, imgEl) {
    if (!item.hasCover) {
      imgEl.src = DEFAULT_COVER_SRC;
      return;
    }
    const { url } = await LibraryStore.getFileUrl(item, 'cover');
    imgEl.src = url || DEFAULT_COVER_SRC;
  }

  function renderLibraryGrid() {
    libraryGrid.innerHTML = '';
    libraryCountBadge.innerText = String(libraryItems.length);
    const items = getFilteredLibraryItems();
    if (!items.length) {
      const empty = document.createElement('div');
      empty.className = 'lib-empty';
      const strong = document.createElement('strong');
      strong.innerText = libraryItems.length ? 'Axtarışa uyğun mahnı tapılmadı' : 'Kitabxananız hələ boşdur';
      const msg = document.createElement('div');
      msg.innerText = libraryItems.length
        ? 'Başqa söz yazın və ya kolleksiya filtrini dəyişin.'
        : 'Mahnı və sözləri hazırlayıb «💾 Saxla» düyməsinə basın — çıxış etsəniz də burada qalacaq!';
      const cta = document.createElement('button');
      cta.className = 'chip-btn save-btn';
      cta.innerText = '💾 Cari mahnını saxla';
      cta.addEventListener('click', openSaveLibraryModal);
      empty.append(strong, msg, cta);
      libraryGrid.appendChild(empty);
      return;
    }

    items.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'lib-card' + (currentLibraryId === item.id ? ' playing-now' : '');

      const coverWrap = document.createElement('div');
      coverWrap.className = 'lib-card-cover-wrap';
      const img = document.createElement('img');
      img.className = 'lib-card-cover';
      img.src = DEFAULT_COVER_SRC;
      img.alt = item.title || 'Cover';
      hydrateCardCover(item, img);

      const favBtn = document.createElement('button');
      favBtn.className = 'lib-card-fav';
      favBtn.title = 'Sevimli';
      favBtn.innerText = item.favorite ? '❤️' : '🤍';
      favBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        item.favorite = !item.favorite;
        await LibraryStore.save({ ...item, favorite: item.favorite }, {});
        if (currentLibraryId === item.id) currentLibraryFavorite = item.favorite;
        renderLibraryCollections();
        renderLibraryGrid();
      });

      const playOverlay = document.createElement('button');
      playOverlay.className = 'lib-card-play-overlay';
      playOverlay.innerText = currentLibraryId === item.id && !audioPlayer.paused ? '❚❚' : '▶';
      playOverlay.addEventListener('click', (e) => {
        e.stopPropagation();
        if (currentLibraryId === item.id) togglePlay();
        else loadLibraryTrack(item, true);
      });

      coverWrap.append(img, favBtn, playOverlay);

      const titleEl = document.createElement('div');
      titleEl.className = 'lib-card-title';
      titleEl.innerText = item.title || 'Adsız Mahnı';

      const artistEl = document.createElement('div');
      artistEl.className = 'lib-card-artist';
      artistEl.innerText = item.artist || 'İfaçı Adı';

      const metaEl = document.createElement('div');
      metaEl.className = 'lib-card-meta';
      const colSpan = document.createElement('span');
      colSpan.innerText = `📁 ${item.collection || 'Ümumi'}`;
      const rightSpan = document.createElement('span');
      const hasSync = /\[\d{2}:\d{2}\.\d{2,3}\]/.test(item.lrc || '');
      rightSpan.innerText = `${item.duration ? formatTime(item.duration) + ' · ' : ''}${hasSync ? 'LRC' : (item.lrc ? 'TXT' : '—')}`;
      metaEl.append(colSpan, rightSpan);

      const actions = document.createElement('div');
      actions.className = 'lib-card-actions';

      const openBtn = document.createElement('button');
      openBtn.className = 'lib-action-btn';
      openBtn.innerText = 'Aç';
      openBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        loadLibraryTrack(item, false);
        switchView('now-playing');
      });

      const lrcBtn = document.createElement('button');
      lrcBtn.className = 'lib-action-btn';
      lrcBtn.innerText = '.LRC';
      lrcBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!item.lrc) { showToast('Bu mahnıda söz yoxdur.'); return; }
        const blob = new Blob([item.lrc + '\n'], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${item.title || 'song'} - ${item.artist || 'artist'}.lrc`;
        a.click();
        URL.revokeObjectURL(url);
      });

      const delBtn = document.createElement('button');
      delBtn.className = 'lib-action-btn danger';
      delBtn.innerText = 'Sil';
      delBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (!window.confirm(`«${item.title}» kitabxanadan silinsin?`)) return;
        await LibraryStore.remove(item.id);
        if (currentLibraryId === item.id) {
          currentLibraryId = '';
          updateTrackBadges();
        }
        await loadLibraryView();
        showToast('Mahnı kitabxanadan silindi.');
      });

      actions.append(openBtn, lrcBtn, delBtn);
      card.append(coverWrap, titleEl, artistEl, metaEl, actions);
      card.addEventListener('click', () => {
        loadLibraryTrack(item, true);
        switchView('now-playing');
      });
      libraryGrid.appendChild(card);
    });
  }

  async function loadLibraryView() {
    const res = await LibraryStore.list();
    libraryItems = res.items;
    libraryCollections = res.collections;
    libraryOnline = res.online;
    librarySubtitle.innerText = libraryOnline
      ? `Daimi server + oflayn yaddaş aktivdir (${libraryItems.length} mahnı).`
      : `Oflayn rejim — cihazdakı keşdən göstərilir (${libraryItems.length} mahnı).`;
    renderLibraryCollections();
    renderLibraryGrid();
  }

  async function loadLibraryTrack(item, autoPlay = true) {
    currentLibraryId = item.id;
    currentLibraryCollection = item.collection || 'Ümumi';
    currentLibraryFavorite = Boolean(item.favorite);
    trackTitle.innerText = item.title || 'Mahnı Adı';
    trackArtist.innerText = item.artist || 'İfaçı Adı';

    // Reset active upload pointers to avoid overwriting new files accidentally
    currentAudioFile = null;
    currentCoverFile = null;
    currentVideoFile = null;

    if (item.hasCover) {
      const cov = await LibraryStore.getFileUrl(item, 'cover');
      if (cov.url) {
        if (currentImgUrl && currentImgUrl.startsWith('blob:')) URL.revokeObjectURL(currentImgUrl);
        currentImgUrl = cov.url;
        coverArt.src = cov.url;
        if (cov.blob) currentCoverFile = new File([cov.blob], `cover${item.coverExt || '.jpg'}`, { type: cov.blob.type || 'image/jpeg' });
      }
    } else {
      currentImgUrl = '';
      coverArt.src = DEFAULT_COVER_SRC;
    }

    if (item.hasVideo) {
      const vid = await LibraryStore.getFileUrl(item, 'video');
      if (vid.url) {
        if (currentVideoUrl && currentVideoUrl.startsWith('blob:')) URL.revokeObjectURL(currentVideoUrl);
        currentVideoUrl = vid.url;
        bgVideo.src = vid.url;
        if (vid.blob) currentVideoFile = new File([vid.blob], `video${item.videoExt || '.mp4'}`, { type: vid.blob.type || 'video/mp4' });
      }
    }

    if (item.settings) applySettingsObject(item.settings, true);
    else updateBackground();

    lyricsEditorTextarea.value = item.lrc || '';
    applyLyricsText(item.lrc || '', true);
    lyricsBelongsToCurrentTrack = Boolean(item.lrc && item.lrc.trim());

    if (item.hasAudio) {
      const aud = await LibraryStore.getFileUrl(item, 'audio');
      if (aud.url) {
        if (currentAudioObjectUrl) URL.revokeObjectURL(currentAudioObjectUrl);
        currentAudioObjectUrl = aud.isObjectUrl ? aud.url : '';
        audioPlayer.src = aud.url;
        if (aud.blob) {
          currentAudioFile = new File([aud.blob], item.audioName || `audio${item.audioExt || '.mp3'}`, { type: aud.blob.type || 'audio/mpeg' });
        } else {
          // Make server-backed audio usable by AI sync too (lazy fetch on demand via currentLibraryAudioItem)
          currentAudioFile = null;
        }
        if (autoPlay) {
          initAudioContext();
          if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
          audioPlayer.play().catch(() => {});
        }
      }
    }

    saveSettings();
    updateTrackBadges();
    if (currentView === 'library') renderLibraryGrid();
    showToast(`Açıldı: ${item.title}`);
  }

  // Save to library modal
  function openSaveLibraryModal() {
    saveTrackTitle.value = trackTitle.innerText === 'Mahnı Adı' ? '' : trackTitle.innerText.trim();
    saveTrackArtist.value = trackArtist.innerText === 'İfaçı Adı' ? '' : trackArtist.innerText.trim();
    saveTrackCollection.value = currentLibraryCollection || 'Ümumi';
    saveTrackFavorite.checked = Boolean(currentLibraryFavorite);
    saveAsNewLibraryBtn.style.display = currentLibraryId ? 'inline-block' : 'none';
    setStatusBox(saveLibraryStatus, '');
    saveLibraryBackdrop.classList.add('open');
  }
  function closeSaveLibraryModal() { saveLibraryBackdrop.classList.remove('open'); }

  topSaveBtn.addEventListener('click', openSaveLibraryModal);
  navSaveTrack.addEventListener('click', openSaveLibraryModal);
  inspectorSaveLibBtn.addEventListener('click', openSaveLibraryModal);
  libSaveCurrentBtn.addEventListener('click', openSaveLibraryModal);
  closeSaveLibraryBtn.addEventListener('click', closeSaveLibraryModal);
  saveLibraryBackdrop.addEventListener('click', (e) => {
    if (e.target === saveLibraryBackdrop) closeSaveLibraryModal();
  });

  async function performSaveLibrary(asNew = false) {
    const title = saveTrackTitle.value.trim() || trackTitle.innerText.trim() || 'Adsız Mahnı';
    const artist = saveTrackArtist.value.trim() || trackArtist.innerText.trim() || 'İfaçı Adı';
    const collection = saveTrackCollection.value.trim() || 'Ümumi';
    const favorite = saveTrackFavorite.checked;

    trackTitle.innerText = title;
    trackArtist.innerText = artist;
    saveSettings();

    const lrc = parsedLyrics.length
      ? (parsedLyrics.some((l) => l.time > 0) ? buildLrcFromParsed(parsedLyrics) : parsedLyrics.map((l) => l.text).join('\n'))
      : (lyricsEditorTextarea.value || '').trim();

    const metaInput = {
      id: asNew ? '' : currentLibraryId,
      title,
      artist,
      collection,
      favorite,
      duration: Number.isFinite(audioPlayer.duration) ? Math.round(audioPlayer.duration) : 0,
      lrc,
      settings: getCurrentSettingsObject()
    };

    confirmSaveLibraryBtn.disabled = true;
    saveAsNewLibraryBtn.disabled = true;
    setStatusBox(saveLibraryStatus, 'Mahnı, sözlər və ayarlar yadda saxlanılır...');
    try {
      const files = {};
      if (currentAudioFile) files.audio = currentAudioFile;
      if (currentCoverFile) files.cover = currentCoverFile;
      if (currentVideoFile) files.video = currentVideoFile;
      const result = await LibraryStore.save(metaInput, files);
      currentLibraryId = result.item.id;
      currentLibraryCollection = result.item.collection;
      currentLibraryFavorite = Boolean(result.item.favorite);
      updateTrackBadges();
      await loadLibraryView();
      setStatusBox(
        saveLibraryStatus,
        result.server
          ? 'Kitabxanaya daimi olaraq saxlanıldı! (Server + oflayn keş)'
          : 'Server bağlı deyil — cihazın lokal yaddaşına (IndexedDB) saxlanıldı!',
        result.server ? 'ok' : 'warn'
      );
      showToast(result.server ? 'Kitabxanaya saxlanıldı!' : 'Lokal oflayn kitabxanaya saxlanıldı!');
      setTimeout(closeSaveLibraryModal, 900);
    } catch (err) {
      setStatusBox(saveLibraryStatus, friendlyNetworkError(err), 'err');
    } finally {
      confirmSaveLibraryBtn.disabled = false;
      saveAsNewLibraryBtn.disabled = false;
    }
  }

  confirmSaveLibraryBtn.addEventListener('click', () => performSaveLibrary(false));
  saveAsNewLibraryBtn.addEventListener('click', () => performSaveLibrary(true));
  librarySearchInput.addEventListener('input', renderLibraryGrid);
  libRefreshBtn.addEventListener('click', () => {
    loadLibraryView();
    showToast('Kitabxana yeniləndi', 1400);
  });

  // --- SERVER HEALTH & AI AUTO-SYNC ---
  function updateServerIndicators(online, info = null) {
    serverOnline = online;
    const dotClass = 'status-dot ' + (online ? 'online' : 'offline');
    sidebarServerDot.className = dotClass;
    topServerDot.className = dotClass;

    if (!online) {
      sidebarServerTitle.innerText = 'Server bağlıdır';
      sidebarServerSub.innerText = 'AI & daimi kitabxana üçün start-app.bat açın';
      topServerText.innerText = 'Server Bağlı';
      geminiAvailable = false;
      whisperAvailable = false;
      geminiBadgeText.innerText = '🔴 Server bağlı deyil — AI işləməsi üçün start-app.bat faylını açın.';
      toggleGeminiKeyBtn.style.display = 'none';
      autoSyncGeminiBtn.disabled = true;
      autoSyncWhisperOnlyBtn.disabled = true;
      setStatusBox(
        serverOfflineBanner,
        'Serverlə əlaqə yoxdur! Kompüterinizdəki «start-app.bat» faylına iki dəfə klikləyin, sonra «🔄 Yenidən yoxla» düyməsinə basın.',
        'err'
      );
      return;
    }

    geminiAvailable = Boolean(info.gemini);
    whisperAvailable = Boolean(info.whisper);
    isLocalClient = Boolean(info.isLocalClient);
    setStatusBox(serverOfflineBanner, '');

    sidebarServerTitle.innerText = 'Server aktivdir';
    sidebarServerSub.innerText = `Gemini: ${geminiAvailable ? 'OK' : 'açar yox'} · Whisper: ${whisperAvailable ? 'OK' : 'yox'}`;
    topServerText.innerText = geminiAvailable ? 'AI Aktiv' : (whisperAvailable ? 'Whisper OK' : 'Onlayn');

    geminiBadgeText.innerText = geminiAvailable
      ? `✨ Gemini AI (${info.geminiModel || 'gemini-3.5-flash-lite'}): Aktivdir ✅`
      : '✨ Gemini AI: Açar qoşulmayıb (əlavə etsəniz ən dəqiq sinxron işləyəcək)';
    autoSyncGeminiBtn.disabled = !geminiAvailable;
    autoSyncWhisperOnlyBtn.disabled = !whisperAvailable;
    toggleGeminiKeyBtn.style.display = isLocalClient ? 'inline-block' : 'none';
    toggleGeminiKeyBtn.innerText = geminiAvailable ? '🔑 Açarı dəyiş' : '🔑 Açar quraşdır';

    if (Array.isArray(info.models) && info.models.length > 0) {
      autoSyncModelSelect.innerHTML = '';
      const labels = {
        tiny: 'Çox sürətli (tiny)',
        base: 'Sürətli (base)',
        small: 'Balanslı (small)',
        medium: 'Dəqiq (medium)'
      };
      const savedModel = (() => { try { return localStorage.getItem('osmanovSyncModel'); } catch { return ''; } })();
      info.models.forEach((m) => {
        const opt = document.createElement('option');
        opt.value = m;
        opt.textContent = labels[m] || m;
        if ((savedModel && info.models.includes(savedModel) && m === savedModel) || (!savedModel && m === info.defaultModel)) {
          opt.selected = true;
        }
        autoSyncModelSelect.appendChild(opt);
      });
    }
  }

  async function refreshSyncServerCapabilities(showFeedback = false) {
    try {
      const res = await fetchWithTimeout('./api/sync-status', { cache: 'no-store' }, 4500);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const info = await res.json();
      updateServerIndicators(true, info);
      if (showFeedback) showToast('Server və AI bağlantısı aktivdir!');
      return true;
    } catch {
      updateServerIndicators(false, null);
      if (showFeedback) showToast('Server bağlı deyil — start-app.bat faylını açın.');
      return false;
    }
  }

  sidebarServerCard.addEventListener('click', () => refreshSyncServerCapabilities(true));
  topServerPill.addEventListener('click', () => refreshSyncServerCapabilities(true));
  retrySyncStatusBtn.addEventListener('click', () => refreshSyncServerCapabilities(true));

  function getCurrentLyricsDraft() {
    const box = (lyricsEditorTextarea.value || '').trim();
    if (box) return box;
    if (parsedLyrics.length > 0) return parsedLyrics.map((l) => l.text).join('\n');
    return '';
  }

  async function getActiveAudioFileForAI() {
    if (currentAudioFile) return currentAudioFile;
    if (currentLibraryId) {
      const item = libraryItems.find((x) => x.id === currentLibraryId);
      if (item && item.hasAudio) {
        const res = await fetchWithTimeout(`./api/library/file/${encodeURIComponent(item.id)}/audio`, {}, 30000);
        if (!res.ok) throw new Error('Kitabxanadakı audio fayl oxunmadı.');
        const blob = await res.blob();
        return new File([blob], item.audioName || `audio${item.audioExt || '.mp3'}`, { type: blob.type || 'audio/mpeg' });
      }
    }
    return null;
  }

  // Remember user's preferred AI language & model
  try {
    const savedLang = localStorage.getItem('osmanovSyncLang');
    if (savedLang && Array.from(autoSyncLangSelect.options).some((o) => o.value === savedLang)) {
      autoSyncLangSelect.value = savedLang;
    }
  } catch {}
  autoSyncLangSelect.addEventListener('change', () => {
    try { localStorage.setItem('osmanovSyncLang', autoSyncLangSelect.value); } catch {}
  });
  autoSyncModelSelect.addEventListener('change', () => {
    try { localStorage.setItem('osmanovSyncModel', autoSyncModelSelect.value); } catch {}
  });

  function openAutoSyncModal() {
    autoSyncTrackInput.value = trackTitle.innerText === 'Mahnı Adı' ? '' : trackTitle.innerText.trim();
    autoSyncArtistInput.value = trackArtist.innerText === 'İfaçı Adı' ? '' : trackArtist.innerText.trim();
    autoSyncUseExistingLyrics.checked = lyricsBelongsToCurrentTrack && getCurrentLyricsDraft().length > 0;
    autoSyncCandidates.innerHTML = '';
    setStatusBox(autoSyncStatus, '');
    if (currentAudioFile) {
      const mb = (currentAudioFile.size / (1024 * 1024)).toFixed(1);
      autoSyncAudioInfo.innerText = `Seçilmiş mahnı: ${currentAudioFile.name} (${mb} MB). Hazırdır!`;
    } else if (currentLibraryId) {
      autoSyncAudioInfo.innerText = `Kitabxana mahnısı hazırdır: ${trackTitle.innerText}. AI sinxron işləyə bilər.`;
    } else {
      autoSyncAudioInfo.innerText = 'Mahnı (audio) hələ seçilməyib. LRCLIB ilə ad/ifaçı üzrə axtara bilərsiniz; AI üçün mahnı yükləyin.';
    }
    autoSyncBackdrop.classList.add('open');
    refreshSyncServerCapabilities(false);
  }

  function closeAutoSyncModal() { autoSyncBackdrop.classList.remove('open'); }
  openAutoSyncBarBtn.addEventListener('click', openAutoSyncModal);
  navAutoSync.addEventListener('click', openAutoSyncModal);
  autoSyncCloseBtn.addEventListener('click', closeAutoSyncModal);
  autoSyncBackdrop.addEventListener('click', (e) => {
    if (e.target === autoSyncBackdrop) closeAutoSyncModal();
  });

  toggleGeminiKeyBtn.addEventListener('click', () => {
    geminiKeyBox.classList.toggle('open');
    if (geminiKeyBox.classList.contains('open')) geminiKeyInput.focus();
  });

  saveGeminiKeyBtn.addEventListener('click', async () => {
    const apiKey = geminiKeyInput.value.trim();
    if (!apiKey) { setStatusBox(autoSyncStatus, 'API açarı boş ola bilməz.', 'err'); return; }
    try {
      const resp = await fetch('./api/gemini-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey })
      });
      const data = await parseJsonSafe(resp);
      if (!resp.ok || !data.ok) throw new Error(data.error || 'Açar saxlanılmadı.');
      geminiKeyInput.value = '';
      geminiKeyBox.classList.remove('open');
      setStatusBox(autoSyncStatus, 'Gemini API açarı lokal .env faylına təhlükəsiz saxlanıldı!', 'ok');
      await refreshSyncServerCapabilities(false);
    } catch (err) {
      setStatusBox(autoSyncStatus, friendlyNetworkError(err), 'err');
    }
  });

  clearGeminiKeyBtn.addEventListener('click', async () => {
    try {
      const resp = await fetch('./api/gemini-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: '' })
      });
      const data = await parseJsonSafe(resp);
      if (!resp.ok || !data.ok) throw new Error(data.error || 'Açar silinmədi.');
      geminiKeyInput.value = '';
      geminiKeyBox.classList.remove('open');
      setStatusBox(autoSyncStatus, 'Gemini API açarı silindi.', 'ok');
      await refreshSyncServerCapabilities(false);
    } catch (err) {
      setStatusBox(autoSyncStatus, friendlyNetworkError(err), 'err');
    }
  });

  function setAutoSyncBusy(busy) {
    autoSyncHybridBtn.disabled = busy;
    autoSyncGeminiBtn.disabled = busy || !geminiAvailable || !serverOnline;
    autoSyncWhisperOnlyBtn.disabled = busy || !whisperAvailable || !serverOnline;
  }

  function applySyncedLrcResult(lrcText, sourceLabel) {
    lyricsEditorTextarea.value = lrcText;
    const count = applyLyricsText(lrcText, true);
    showToast(`${sourceLabel}: ${count} sətir sinxronlaşdırıldı!`, 4000);
  }

  async function uploadLyricsIfNeeded(lyricsText) {
    if (!lyricsText || !lyricsText.trim()) return '';
    const lyrResp = await fetch('./api/whisper-lyrics', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      body: lyricsText
    });
    const lyrData = await parseJsonSafe(lyrResp);
    if (!lyrResp.ok || !lyrData.ok) throw new Error(lyrData.error || 'Sözlər göndərilə bilmədi.');
    return lyrData.id || '';
  }

  function renderLrclibCandidates(candidates) {
    autoSyncCandidates.innerHTML = '';
    if (!Array.isArray(candidates) || candidates.length <= 1) return;
    candidates.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cand-btn';
      const dur = item.duration ? ` (${formatTime(item.duration)})` : '';
      btn.appendChild(document.createTextNode(`${item.artistName} — ${item.trackName}${dur}`));
      const bdg = document.createElement('span');
      bdg.className = item.syncedLyrics ? 'cand-badge' : 'cand-badge plain';
      bdg.innerText = item.syncedLyrics ? 'Sinxron LRC' : 'Mətn';
      btn.appendChild(bdg);
      btn.addEventListener('click', async () => {
        if (item.trackName) trackTitle.innerText = item.trackName;
        if (item.artistName) trackArtist.innerText = item.artistName;
        saveSettings();
        if (item.syncedLyrics) {
          applySyncedLrcResult(item.syncedLyrics, 'LRCLIB');
          setStatusBox(autoSyncStatus, 'Seçilmiş sinxron sözlər tətbiq edildi!', 'ok');
        } else if (item.plainLyrics) {
          lyricsEditorTextarea.value = item.plainLyrics;
          applyLyricsText(item.plainLyrics, true);
          autoSyncUseExistingLyrics.checked = true;
          await runWhisperAlignment(item.plainLyrics);
        }
      });
      autoSyncCandidates.appendChild(btn);
    });
  }

  async function runGeminiAlignment(forcedLyrics = null) {
    if (!serverOnline) {
      setStatusBox(autoSyncStatus, 'Server bağlı deyil! «start-app.bat» faylını açın.', 'err');
      return false;
    }
    let audioFile;
    try { audioFile = await getActiveAudioFileForAI(); } catch (err) {
      setStatusBox(autoSyncStatus, friendlyNetworkError(err), 'err');
      return false;
    }
    if (!audioFile) {
      setStatusBox(autoSyncStatus, 'Gemini AI üçün əvvəlcə «🎵 Mahnı» seçin.', 'err');
      return false;
    }
    const lyricsToAlign = forcedLyrics !== null ? forcedLyrics : (autoSyncUseExistingLyrics.checked ? getCurrentLyricsDraft() : '');
    const language = autoSyncLangSelect.value || 'auto';
    const mb = (audioFile.size / (1024 * 1024)).toFixed(1);

    setAutoSyncBusy(true);
    autoSyncCandidates.innerHTML = '';
    setStatusBox(autoSyncStatus, `Gemini AI (${mb} MB) audionu birbaşa dinləyib sinxronlaşdırır...`);
    try {
      const lyricsId = await uploadLyricsIfNeeded(lyricsToAlign);
      const headers = {
        'Content-Type': 'application/octet-stream',
        'X-File-Name': encodeURIComponent(audioFile.name || 'audio.mp3'),
        'X-Language': language
      };
      if (lyricsId) headers['X-Lyrics-Id'] = lyricsId;
      const resp = await fetch('./api/gemini-align', { method: 'POST', headers, body: audioFile });
      const data = await parseJsonSafe(resp);
      if (!resp.ok || !data.ok) throw new Error(data.error || 'Gemini AI xətası baş verdi.');
      if (!data.lines || !data.lines.length) {
        setStatusBox(autoSyncStatus, 'Gemini audio-da söz tapa bilmədi.', 'err');
        return false;
      }
      applySyncedLrcResult(data.lrc, 'Gemini AI');
      setStatusBox(autoSyncStatus, `Hazırdır! ${data.lines.length} sətir sinxronlaşdırıldı (${data.engine}).`, 'ok');
      return true;
    } catch (err) {
      setStatusBox(autoSyncStatus, friendlyNetworkError(err), 'err');
      return false;
    } finally {
      setAutoSyncBusy(false);
    }
  }

  async function runWhisperAlignment(forcedLyrics = null) {
    if (!serverOnline) {
      setStatusBox(autoSyncStatus, 'Server bağlı deyil! «start-app.bat» faylını açın.', 'err');
      return false;
    }
    let audioFile;
    try { audioFile = await getActiveAudioFileForAI(); } catch (err) {
      setStatusBox(autoSyncStatus, friendlyNetworkError(err), 'err');
      return false;
    }
    if (!audioFile) {
      setStatusBox(autoSyncStatus, 'Whisper DP üçün əvvəlcə «🎵 Mahnı» seçin.', 'err');
      return false;
    }
    const lyricsToAlign = forcedLyrics !== null ? forcedLyrics : (autoSyncUseExistingLyrics.checked ? getCurrentLyricsDraft() : '');
    const model = autoSyncModelSelect.value || 'base';
    const language = autoSyncLangSelect.value || 'auto';
    const mb = (audioFile.size / (1024 * 1024)).toFixed(1);

    setAutoSyncBusy(true);
    autoSyncCandidates.innerHTML = '';
    setStatusBox(autoSyncStatus, lyricsToAlign
      ? `Audio (${mb} MB) analiz edilir: Whisper DP (${model}) sözləri səslə uyğunlaşdırır...`
      : `Audio (${mb} MB) analiz edilir: Whisper DP (${model}) sözləri çıxarıb vaxtlayır...`);
    try {
      const lyricsId = await uploadLyricsIfNeeded(lyricsToAlign);
      const headers = {
        'Content-Type': 'application/octet-stream',
        'X-File-Name': encodeURIComponent(audioFile.name || 'audio.mp3'),
        'X-Model': model,
        'X-Language': language
      };
      if (lyricsId) headers['X-Lyrics-Id'] = lyricsId;
      const resp = await fetch('./api/whisper-align', { method: 'POST', headers, body: audioFile });
      const data = await parseJsonSafe(resp);
      if (!resp.ok || !data.ok) throw new Error(data.error || 'Whisper DP xətası baş verdi.');
      if (!data.lines || !data.lines.length) {
        setStatusBox(autoSyncStatus, 'Audio-da söz tapılmadı. «medium» model və ya doğru dil seçib yenidən yoxlayın.', 'err');
        return false;
      }
      applySyncedLrcResult(data.lrc, 'Whisper DP');
      const pct = Math.round((data.matchedRatio || 0) * 100);
      const info = data.mode === 'align'
        ? `Uyğunlaşma: ${pct}% (${data.lines.length} sətir, dil: ${data.language || language})`
        : `${data.lines.length} sətir çıxarıldı (dil: ${data.language || language})`;
      setStatusBox(autoSyncStatus, `Hazırdır! ${info}.`, 'ok');
      return true;
    } catch (err) {
      setStatusBox(autoSyncStatus, friendlyNetworkError(err), 'err');
      return false;
    } finally {
      setAutoSyncBusy(false);
    }
  }

  autoSyncGeminiBtn.addEventListener('click', () => runGeminiAlignment());
  autoSyncWhisperOnlyBtn.addEventListener('click', () => runWhisperAlignment());

  // --- VIDEO → EXTRACT MP3 → LOAD PLAYER → AUTO-SYNC ---
  async function handleVideoToSync(videoFile) {
    if (!videoFile) return;
    autoSyncBackdrop.classList.add('open');
    autoSyncCandidates.innerHTML = '';
    const alive = await refreshSyncServerCapabilities(false);
    if (!alive) {
      setStatusBox(autoSyncStatus, 'Server bağlı deyil! «start-app.bat» faylını açın və yenidən yoxlayın.', 'err');
      return;
    }

    const mb = (videoFile.size / (1024 * 1024)).toFixed(1);
    setAutoSyncBusy(true);
    setStatusBox(autoSyncStatus, `1/2: Videodan (${mb} MB) səs çıxarılır (MP3)...`);
    try {
      const resp = await fetch('./api/extract-audio', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/octet-stream',
          'X-File-Name': encodeURIComponent(videoFile.name || 'video.mp4')
        },
        body: videoFile
      });
      if (!resp.ok) {
        const errData = await parseJsonSafe(resp);
        throw new Error(errData.error || `Videodan səs çıxarılmadı (HTTP ${resp.status}).`);
      }
      const mp3Blob = await resp.blob();
      const rawExtName = resp.headers.get('x-extracted-name') || '';
      let mp3Name = 'video-audio.mp3';
      try {
        mp3Name = rawExtName
          ? decodeURIComponent(rawExtName)
          : `${(videoFile.name || 'video').replace(/\.[^/.]+$/, '')}.mp3`;
      } catch {}

      const mp3File = new File([mp3Blob], mp3Name, { type: 'audio/mpeg' });
      if (currentAudioObjectUrl) URL.revokeObjectURL(currentAudioObjectUrl);
      currentAudioFile = mp3File;
      currentAudioObjectUrl = URL.createObjectURL(mp3File);
      currentLibraryId = '';
      currentLibraryFavorite = false;
      clearCurrentLyrics();
      audioPlayer.src = currentAudioObjectUrl;
      setTitleFromFileName(mp3Name);
      autoSyncTrackInput.value = trackTitle.innerText === 'Mahnı Adı' ? '' : trackTitle.innerText;
      autoSyncArtistInput.value = trackArtist.innerText === 'İfaçı Adı' ? '' : trackArtist.innerText;
      saveSettings();
      updateTrackBadges();
      autoSyncAudioInfo.innerText = `Videodan MP3 çıxarıldı: ${mp3Name} (${(mp3Blob.size / (1024 * 1024)).toFixed(1)} MB)`;
      showToast('Videodan səs çıxarıldı — sinxron başlayır...');

      setStatusBox(autoSyncStatus, '2/2: Səs hazırdır! AI ilə sözlər sinxronlaşdırılır...');
      setAutoSyncBusy(false);

      // Prefer Gemini if active, otherwise Whisper DP (always fresh transcription for new video)
      if (geminiAvailable) {
        const ok = await runGeminiAlignment('');
        if (ok) return;
      }
      if (whisperAvailable) {
        await runWhisperAlignment('');
      } else {
        setStatusBox(autoSyncStatus, 'MP3 pleyerə yükləndi! İndi sözləri yazıb və ya AI aktiv edib sinxron edə bilərsiniz.', 'ok');
      }
    } catch (err) {
      setStatusBox(autoSyncStatus, friendlyNetworkError(err), 'err');
      setAutoSyncBusy(false);
    }
  }

  ['videoSyncInput', 'videoSyncModalInput'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      el.value = '';
      if (f) handleVideoToSync(f);
    });
  });
  autoSyncHybridBtn.addEventListener('click', async () => {
    const alive = await refreshSyncServerCapabilities(false);
    if (!alive) {
      setStatusBox(autoSyncStatus, 'Server bağlı deyil! Kompüterdə «start-app.bat» faylını işə salın və «🔄 Yenidən yoxla» basın.', 'err');
      return;
    }

    const track = autoSyncTrackInput.value.trim();
    const artist = autoSyncArtistInput.value.trim();
    const dur = Number.isFinite(audioPlayer.duration) ? Math.round(audioPlayer.duration) : 0;
    if (track) trackTitle.innerText = track;
    if (artist) trackArtist.innerText = artist;
    saveSettings();
    autoSyncCandidates.innerHTML = '';

    // 1. Gemini aktivdirsə və mahnı varsa → Gemini
    if (geminiAvailable && (currentAudioFile || currentLibraryId)) {
      const ok = await runGeminiAlignment();
      if (ok) return;
      setStatusBox(autoSyncStatus, 'Gemini alınmadı — LRCLIB və lokal Whisper DP ilə davam edilir...');
    }

    // 2. LRCLIB axtarışı
    if (track || artist) {
      setAutoSyncBusy(true);
      setStatusBox(autoSyncStatus, 'LRCLIB bazasında hazır sinxron sözlər axtarılır...');
      try {
        const qs = new URLSearchParams({ track, artist });
        if (dur > 0) qs.set('duration', String(dur));
        const resp = await fetchWithTimeout(`./api/lrclib?${qs.toString()}`, { cache: 'no-store' }, 9000);
        const data = await parseJsonSafe(resp);
        if (data.ok && data.found && data.item) {
          renderLrclibCandidates(data.candidates);
          if (data.item.syncedLyrics) {
            applySyncedLrcResult(data.item.syncedLyrics, 'LRCLIB');
            setStatusBox(autoSyncStatus, `LRCLIB-dən sinxron sözlər tapıldı: ${data.item.artistName} — ${data.item.trackName}`, 'ok');
            setAutoSyncBusy(false);
            return;
          }
          if (data.item.plainLyrics && !getCurrentLyricsDraft()) {
            lyricsEditorTextarea.value = data.item.plainLyrics;
            applyLyricsText(data.item.plainLyrics, true);
            autoSyncUseExistingLyrics.checked = true;
            setAutoSyncBusy(false);
            await runWhisperAlignment(data.item.plainLyrics);
            return;
          }
        }
      } catch {}
      setAutoSyncBusy(false);
    }

    // 3. Fallback: Vocal-filtered Global DP Whisper
    await runWhisperAlignment();
  });

  // --- BOOTSTRAP ---
  restoreSettings();
  try {
    const savedDraft = localStorage.getItem('osmanovLyricsDraft');
    if (savedDraft) {
      lyricsEditorTextarea.value = savedDraft;
      applyLyricsText(savedDraft, false);
    }
  } catch {}
  updateTrackBadges();
  refreshSyncServerCapabilities(false);
  loadLibraryView();
})();
