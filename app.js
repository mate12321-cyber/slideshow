(() => {
  'use strict';

  const DB_NAME = 'memorialSlideshowDB';
  const DB_VERSION = 1;
  const DEFAULT_BGM_SRC = 'audio/memorial-bgm.m4a';
  const STORAGE_KEY = 'memorial_slideshow_settings_v1';
  const GRID_PAGE_SIZE = 36;
  const GROUP_PAGE_SIZE = 15;
  const SLIDE_URL_CACHE_LIMIT = 10;
  const UPLOAD_BATCH_SIZE = 15;
  const IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif|avif|bmp)$/i;

  const manifestConfig = window.MEMORIAL_CONFIG || {};
  const manifestPhotos = Array.isArray(window.MEMORIAL_PHOTOS) ? window.MEMORIAL_PHOTOS : [];

  const defaultSettings = {
    title: manifestConfig.title || '故 고정하 님을 기억하며',
    years: manifestConfig.years || '1938 – 2026',
    subtitle: manifestConfig.subtitle || '함께했던 따뜻한 기억을 영원히 간직하겠습니다',
    intervalMs: manifestConfig.intervalMs || 8000,
    kenBurns: manifestConfig.kenBurns !== false,
    showHeader: manifestConfig.showHeader !== false,
    showMeta: manifestConfig.showMeta !== false,
    bgBrightness: typeof manifestConfig.bgBrightness === 'number' ? manifestConfig.bgBrightness : 0.16,
    photoSort: 'created',
    shuffle: false,
    volume: 0.45,
    muted: false,
    hiddenStaticIds: [],
    staticMetaOverrides: {},
  };

  // DOM Elements
  const stage = document.getElementById('stage');
  const bgLayerA = document.getElementById('bgLayerA');
  const bgLayerB = document.getElementById('bgLayerB');
  const slideA = document.getElementById('slideA');
  const slideB = document.getElementById('slideB');
  const imgA = document.getElementById('imgA');
  const imgB = document.getElementById('imgB');

  const memorialHeader = document.getElementById('memorialHeader');
  const displayYears = document.getElementById('displayYears');
  const displayTitle = document.getElementById('displayTitle');
  const displaySubtitle = document.getElementById('displaySubtitle');
  const captionBox = document.getElementById('captionBox');
  const captionDate = document.getElementById('captionDate');
  const captionLocation = document.getElementById('captionLocation');
  const captionText = document.getElementById('captionText');

  const emptyState = document.getElementById('emptyState');
  const emptyAddBtn = document.getElementById('emptyAddBtn');
  const emptyManageBtn = document.getElementById('emptyManageBtn');
  const audioPrompt = document.getElementById('audioPrompt');

  const uploadToast = document.getElementById('uploadToast');
  const uploadToastText = document.getElementById('uploadToastText');
  const uploadToastBar = document.getElementById('uploadToastBar');

  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const playPauseBtn = document.getElementById('playPauseBtn');
  const playIcon = document.getElementById('playIcon');
  const pauseIcon = document.getElementById('pauseIcon');
  const slideCounter = document.getElementById('slideCounter');
  const intervalSlider = document.getElementById('intervalSlider');
  const intervalValueBtn = document.getElementById('intervalValueBtn');
  const intervalDropdown = document.getElementById('intervalDropdown');
  const muteBtn = document.getElementById('muteBtn');
  const soundOnIcon = document.getElementById('soundOnIcon');
  const soundOffIcon = document.getElementById('soundOffIcon');
  const volumeSlider = document.getElementById('volumeSlider');
  const manageBtn = document.getElementById('manageBtn');
  const fullscreenBtn = document.getElementById('fullscreenBtn');
  const fsEnterIcon = document.getElementById('fsEnterIcon');
  const fsExitIcon = document.getElementById('fsExitIcon');
  const fullscreenLabel = document.getElementById('fullscreenLabel');
  const progressBar = document.getElementById('progressBar');

  const dropOverlay = document.getElementById('dropOverlay');
  const manageModal = document.getElementById('manageModal');
  const modalBackdrop = document.getElementById('modalBackdrop');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');
  const photoCountTab = document.getElementById('photoCountTab');

  const modalUploadZone = document.getElementById('modalUploadZone');
  const photoFileInput = document.getElementById('photoFileInput');
  const photoFolderInput = document.getElementById('photoFolderInput');
  const selectPhotosBtn = document.getElementById('selectPhotosBtn');
  const selectFolderBtn = document.getElementById('selectFolderBtn');
  const modalUploadProgress = document.getElementById('modalUploadProgress');
  const modalUploadText = document.getElementById('modalUploadText');
  const modalUploadBar = document.getElementById('modalUploadBar');

  const shuffleToggle = document.getElementById('shuffleToggle');
  const viewModeGridBtn = document.getElementById('viewModeGridBtn');
  const viewModeGroupBtn = document.getElementById('viewModeGroupBtn');
  const photoSearchInput = document.getElementById('photoSearchInput');
  const photoSortSelect = document.getElementById('photoSortSelect');
  const photoFilterSelect = document.getElementById('photoFilterSelect');
  const selectModeBtn = document.getElementById('selectModeBtn');
  const bulkActionBar = document.getElementById('bulkActionBar');
  const selectedCountText = document.getElementById('selectedCountText');
  const selectPageBtn = document.getElementById('selectPageBtn');
  const clearSelectionBtn = document.getElementById('clearSelectionBtn');
  const bulkEditCaptionBtn = document.getElementById('bulkEditCaptionBtn');
  const bulkDeleteBtn = document.getElementById('bulkDeleteBtn');
  const restoreStaticBtn = document.getElementById('restoreStaticBtn');
  const clearUserPhotosBtn = document.getElementById('clearUserPhotosBtn');
  const photoGrid = document.getElementById('photoGrid');
  const photoPagination = document.getElementById('photoPagination');
  const prevPageBtn = document.getElementById('prevPageBtn');
  const nextPageBtn = document.getElementById('nextPageBtn');
  const pageInfo = document.getElementById('pageInfo');
  const pageJumpInput = document.getElementById('pageJumpInput');
  const pageJumpBtn = document.getElementById('pageJumpBtn');

  const settingsForm = document.getElementById('settingsForm');
  const previewYears = document.getElementById('previewYears');
  const previewTitle = document.getElementById('previewTitle');
  const previewSubtitle = document.getElementById('previewSubtitle');
  const settingsPreview = previewTitle.closest('.settings-preview');
  const inputTitle = document.getElementById('inputTitle');
  const inputYears = document.getElementById('inputYears');
  const inputSubtitle = document.getElementById('inputSubtitle');
  const showHeaderToggle = document.getElementById('showHeaderToggle');
  const settingsIntervalSlider = document.getElementById('settingsIntervalSlider');
  const settingsIntervalValue = document.getElementById('settingsIntervalValue');
  const bgBrightnessSlider = document.getElementById('bgBrightnessSlider');
  const bgBrightnessValue = document.getElementById('bgBrightnessValue');
  const kenBurnsToggle = document.getElementById('kenBurnsToggle');
  const showMetaToggle = document.getElementById('showMetaToggle');
  const settingsShuffleToggle = document.getElementById('settingsShuffleToggle');
  const bgmStatusText = document.getElementById('bgmStatusText');
  const settingsVolumeSlider = document.getElementById('settingsVolumeSlider');
  const settingsVolumeValue = document.getElementById('settingsVolumeValue');
  const settingsMuteToggle = document.getElementById('settingsMuteToggle');
  const bgmFileInput = document.getElementById('bgmFileInput');
  const selectBgmBtn = document.getElementById('selectBgmBtn');
  const resetBgmBtn = document.getElementById('resetBgmBtn');
  const resetSettingsBtn = document.getElementById('resetSettingsBtn');
  const settingsSavedMsg = document.getElementById('settingsSavedMsg');
  const exportManifestBtn = document.getElementById('exportManifestBtn');
  const bgmAudio = document.getElementById('bgmAudio');

  // App State
  let db = null;
  let settings = loadSettings();
  let userPhotoMeta = []; // Lightweight metadata only: { id, name, date, caption, createdAt }
  let activeSlides = []; // Combined static + user slide metadata
  let currentIndex = 0;
  let activeBuffer = 'A';
  let isPlaying = true;
  let slideTimer = null;
  let progressRaf = null;
  let slideStartTime = 0;
  let idleTimer = null;
  let slideRequestId = 0;
  let currentGridPage = 1;
  let photoViewMode = 'grid'; // 'grid' | 'group'
  let photoFilterMode = 'all'; // 'all' | 'noCaption' | 'noMeta'
  let isSelectMode = false;
  const selectedPhotoIds = new Set();
  let photoSearchQuery = '';
  let isUploading = false;
  let wakeLockSentinel = null;

  // Bounded LRU cache for slideshow ObjectURLs so we never keep 1000+ URLs alive
  const slideUrlCache = new Map(); // id -> objectUrl
  let gridThumbUrls = []; // ObjectURLs only for the currently visible modal page

  let customBgmUrl = null;
  let audioStarted = false;

  // --- IndexedDB Helpers ---
  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const database = e.target.result;
        if (!database.objectStoreNames.contains('photos')) {
          database.createObjectStore('photos', { keyPath: 'id' });
        }
        if (!database.objectStoreNames.contains('assets')) {
          database.createObjectStore('assets', { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function dbGetAllPhotoMeta() {
    return new Promise((resolve, reject) => {
      const tx = db.transaction('photos', 'readonly');
      const store = tx.objectStore('photos');
      const list = [];
      const req = store.openCursor();
      req.onsuccess = (e) => {
        const cursor = e.target.result;
        if (cursor) {
          const v = cursor.value;
          list.push({
            id: v.id,
            name: v.name || '',
            fileKey: v.fileKey || '',
            date: v.date || '',
            location: v.location || '',
            gps: v.gps || null,
            locationResolved: Boolean(v.locationResolved),
            caption: v.caption || '',
            createdAt: v.createdAt || 0,
          });
          cursor.continue();
        } else {
          resolve(list);
        }
      };
      req.onerror = () => reject(req.error);
    });
  }

  function dbGet(storeName, key) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  function dbPut(storeName, item) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const req = tx.objectStore(storeName).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || req.error);
      tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
    });
  }

  function dbPutBatch(storeName, items) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      for (const item of items) {
        store.put(item);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('IndexedDB batch aborted'));
    });
  }

  function dbDelete(storeName, key) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  function dbDeleteBatch(storeName, keys) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      for (const k of keys) {
        store.delete(k);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  function dbClear(storeName) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  // --- Settings ---
  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...defaultSettings };
      const parsed = JSON.parse(raw);
      if (
        parsed.title === '사랑하는 외할아버지를 기억하며' ||
        parsed.title === '사랑하는 고인을 기억하며'
      ) {
        parsed.title = defaultSettings.title;
      }
      return { ...defaultSettings, ...parsed };
    } catch {
      return { ...defaultSettings };
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch (err) {
      console.warn('Failed to save settings:', err);
    }
  }

  function updateSettingsPreview() {
    const t = inputTitle.value.trim();
    const y = inputYears.value.trim();
    const s = inputSubtitle.value.trim();
    previewTitle.textContent = t || '제목 없음';
    previewYears.textContent = y;
    previewSubtitle.textContent = s;
    previewYears.classList.toggle('hidden', !y);
    previewSubtitle.classList.toggle('hidden', !s);
    settingsPreview.classList.toggle('is-hidden-preview', !showHeaderToggle.checked);
  }

  function applySettingsToUI() {
    displayTitle.textContent = settings.title;
    displayYears.textContent = settings.years;
    displaySubtitle.textContent = settings.subtitle;
    displayYears.classList.toggle('hidden', !settings.years.trim());
    displaySubtitle.classList.toggle('hidden', !settings.subtitle.trim());
    memorialHeader.classList.toggle('hidden', settings.showHeader === false);
    document.title = settings.title ? `추모 사진첩 — ${settings.title}` : '추모 사진첩';

    inputTitle.value = settings.title;
    inputYears.value = settings.years;
    inputSubtitle.value = settings.subtitle;
    showHeaderToggle.checked = settings.showHeader !== false;
    updateSettingsPreview();

    const intervalSec = Math.max(2, Math.min(30, Math.round((settings.intervalMs / 1000) * 2) / 2));
    settings.intervalMs = Math.round(intervalSec * 1000);
    intervalSlider.value = String(intervalSec);
    intervalValueBtn.textContent = `${intervalSec.toFixed(1)}초`;
    settingsIntervalSlider.value = String(intervalSec);
    settingsIntervalValue.textContent = `${intervalSec.toFixed(1)}초`;

    const bgPct = Math.max(0, Math.min(40, Math.round((settings.bgBrightness ?? 0.16) * 100)));
    bgBrightnessSlider.value = String(bgPct);
    bgBrightnessValue.textContent = `${bgPct}%`;
    document.documentElement.style.setProperty('--bg-brightness', String(bgPct / 100));

    shuffleToggle.checked = Boolean(settings.shuffle);
    settingsShuffleToggle.checked = Boolean(settings.shuffle);
    photoSortSelect.value = settings.photoSort || 'created';
    kenBurnsToggle.checked = Boolean(settings.kenBurns);
    showMetaToggle.checked = settings.showMeta !== false;

    document.documentElement.style.setProperty(
      '--slide-duration',
      `${settings.intervalMs / 1000}s`
    );

    bgmAudio.volume = settings.volume;
    bgmAudio.muted = settings.muted;
    volumeSlider.value = String(settings.volume);
    settingsVolumeSlider.value = String(settings.volume);
    settingsVolumeValue.textContent = `${Math.round(settings.volume * 100)}%`;
    settingsMuteToggle.checked = Boolean(settings.muted);
    updateMuteIcon();

    if (activeSlides[currentIndex]) {
      renderCaption(activeSlides[currentIndex]);
    }
  }

  // --- Image Processing ---
  function isImageFile(file) {
    if (!file) return false;
    if (file.type && file.type.startsWith('image/')) return true;
    return IMAGE_EXT_RE.test(file.name || '');
  }

  function drawScaledToBlob(source, srcWidth, srcHeight, maxDim, quality) {
    return new Promise((resolve) => {
      const scale = Math.min(1, maxDim / Math.max(srcWidth, srcHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(srcWidth * scale));
      canvas.height = Math.max(1, Math.round(srcHeight * scale));
      const ctx = canvas.getContext('2d');
      ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => resolve(blob), 'image/jpeg', quality);
    });
  }

  async function processImageForStorage(file) {
    // Prefer createImageBitmap for lower memory overhead and faster decoding on bulk uploads
    if (typeof createImageBitmap === 'function') {
      let bitmap = null;
      try {
        bitmap = await createImageBitmap(file);
        const { width, height } = bitmap;
        const needsResize = width > 1920 || height > 1920 || file.size > 900 * 1024;
        const blob = needsResize
          ? (await drawScaledToBlob(bitmap, width, height, 1920, 0.85)) || file
          : file;
        const thumbBlob = (await drawScaledToBlob(bitmap, width, height, 320, 0.75)) || blob;
        return { blob, thumbBlob };
      } catch {
        // Fall through to Image() fallback
      } finally {
        if (bitmap) bitmap.close();
      }
    }

    return new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = async () => {
        try {
          const { width, height } = img;
          const needsResize = width > 1920 || height > 1920 || file.size > 900 * 1024;
          const blob = needsResize
            ? (await drawScaledToBlob(img, width, height, 1920, 0.85)) || file
            : file;
          const thumbBlob = (await drawScaledToBlob(img, width, height, 320, 0.75)) || blob;
          resolve({ blob, thumbBlob });
        } finally {
          URL.revokeObjectURL(url);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve({ blob: file, thumbBlob: file });
      };
      img.src = url;
    });
  }

  // --- EXIF & Location Helpers ---
  const OFFLINE_REGIONS = [
    { name: '서울', lat: 37.5665, lon: 126.978, r: 0.22 },
    { name: '인천', lat: 37.4563, lon: 126.7052, r: 0.25 },
    { name: '수원 · 경기 남부', lat: 37.2636, lon: 127.0286, r: 0.35 },
    { name: '고양 · 경기 북부', lat: 37.6584, lon: 126.832, r: 0.38 },
    { name: '성남 · 용인', lat: 37.35, lon: 127.12, r: 0.25 },
    { name: '춘천 · 강원', lat: 37.8813, lon: 127.7298, r: 0.6 },
    { name: '강릉 · 동해안', lat: 37.7519, lon: 128.8761, r: 0.6 },
    { name: '대전 · 세종', lat: 36.3504, lon: 127.3845, r: 0.35 },
    { name: '청주 · 충북', lat: 36.6424, lon: 127.489, r: 0.45 },
    { name: '천안 · 충남', lat: 36.8151, lon: 127.1139, r: 0.55 },
    { name: '전주 · 전북', lat: 35.8242, lon: 127.148, r: 0.55 },
    { name: '광주 · 전남', lat: 35.1595, lon: 126.8526, r: 0.55 },
    { name: '여수 · 순천', lat: 34.85, lon: 127.6, r: 0.45 },
    { name: '대구 · 경북', lat: 35.8714, lon: 128.6014, r: 0.55 },
    { name: '포항 · 경주', lat: 35.95, lon: 129.3, r: 0.45 },
    { name: '부산', lat: 35.1796, lon: 129.0756, r: 0.28 },
    { name: '울산', lat: 35.5384, lon: 129.3114, r: 0.28 },
    { name: '창원 · 경남', lat: 35.228, lon: 128.6811, r: 0.5 },
    { name: '제주', lat: 33.38, lon: 126.55, r: 0.45 },
  ];

  const geocodeCache = new Map(); // "lat,lon" (2 decimals) -> place string
  let lastGeocodeAt = 0;

  function approximateRegionFromGps(lat, lon) {
    let best = null;
    let bestDist = Infinity;
    for (const reg of OFFLINE_REGIONS) {
      const d = Math.hypot(lat - reg.lat, lon - reg.lon);
      if (d <= reg.r && d < bestDist) {
        best = reg.name;
        bestDist = d;
      }
    }
    if (best) return best;
    if (lat >= 33 && lat <= 38.7 && lon >= 124.5 && lon <= 131.9) return '대한민국';
    if (lat >= 24 && lat <= 46 && lon >= 123 && lon <= 146) return '일본';
    if (lat >= 24 && lat <= 50 && lon >= -125 && lon <= -66) return '미국';
    if (lat >= 35 && lat <= 60 && lon >= -10 && lon <= 30) return '유럽';
    return '';
  }

  async function resolvePlaceNameOnline(item) {
    if (!item || !item.gps || item.locationResolved || !navigator.onLine) return;
    const { lat, lon } = item.gps;
    const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;

    let place = geocodeCache.get(key);
    if (place === undefined) {
      const now = Date.now();
      if (now - lastGeocodeAt < 1200) return; // Respect Nominatim 1 req/s rate limit
      lastGeocodeAt = now;
      try {
        const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
          lat
        )}&lon=${encodeURIComponent(lon)}&zoom=12&accept-language=ko`;
        const res = await fetch(url, { headers: { Accept: 'application/json' } });
        if (!res.ok) return;
        const data = await res.json();
        const addr = data.address || {};
        const city =
          addr.city || addr.town || addr.county || addr.province || addr.state || '';
        const district =
          addr.borough || addr.suburb || addr.city_district || addr.village || '';
        const country = addr.country_code && addr.country_code !== 'kr' ? addr.country || '' : '';
        const parts = [country, city, district].filter(Boolean);
        // Deduplicate adjacent identical parts
        place = parts.filter((p, idx) => idx === 0 || p !== parts[idx - 1]).join(' ');
        if (!place) return;
        geocodeCache.set(key, place);
      } catch {
        return;
      }
    }

    item.location = place;
    item.locationResolved = true;

    if (item.source === 'user') {
      const record = await dbGet('photos', item.id);
      if (record) {
        record.location = place;
        record.locationResolved = true;
        await dbPut('photos', record);
      }
    }

    if (activeSlides[currentIndex] && activeSlides[currentIndex].id === item.id) {
      renderCaption(item);
    }
  }

  function formatExifDate(raw) {
    if (!raw || typeof raw !== 'string') return '';
    const m = raw.trim().match(/^(\d{4}):(\d{2}):(\d{2})/);
    if (!m) return '';
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    if (y < 1900 || mo < 1 || mo > 12 || d < 1 || d > 31) return '';
    return `${y}년 ${mo}월 ${d}일`;
  }

  function readAscii(view, offset, length) {
    let out = '';
    const end = Math.min(view.byteLength, offset + length);
    for (let i = offset; i < end; i++) {
      const code = view.getUint8(i);
      if (code === 0) break;
      out += String.fromCharCode(code);
    }
    return out;
  }

  function readRational(view, offset, littleEndian) {
    if (offset + 8 > view.byteLength) return NaN;
    const num = view.getUint32(offset, littleEndian);
    const den = view.getUint32(offset + 4, littleEndian);
    return den ? num / den : NaN;
  }

  function parseExifFromBuffer(buffer) {
    const view = new DataView(buffer);
    if (view.byteLength < 12 || view.getUint16(0, false) !== 0xffd8) {
      return { date: '', gps: null };
    }

    let offset = 2;
    let tiffStart = -1;

    while (offset + 4 <= view.byteLength) {
      const marker = view.getUint16(offset, false);
      offset += 2;
      if (marker === 0xffe1) {
        if (offset + 8 <= view.byteLength && readAscii(view, offset + 2, 4) === 'Exif') {
          tiffStart = offset + 8;
          break;
        }
      }
      if ((marker & 0xff00) !== 0xff00) break;
      if (marker === 0xffda || marker === 0xffd9) break;
      const segLen = view.getUint16(offset, false);
      if (segLen < 2) break;
      offset += segLen;
    }

    if (tiffStart < 0 || tiffStart + 8 > view.byteLength) {
      return { date: '', gps: null };
    }

    const endianTag = view.getUint16(tiffStart, false);
    const le = endianTag === 0x4949;
    if (!le && endianTag !== 0x4d4d) return { date: '', gps: null };

    const firstIfdOffset = view.getUint32(tiffStart + 4, le);
    let exifIfdOffset = 0;
    let gpsIfdOffset = 0;
    let rawDate = '';

    function readIfd(relOffset, onEntry) {
      const dirStart = tiffStart + relOffset;
      if (dirStart + 2 > view.byteLength) return;
      const count = view.getUint16(dirStart, le);
      for (let i = 0; i < count; i++) {
        const entry = dirStart + 2 + i * 12;
        if (entry + 12 > view.byteLength) break;
        const tag = view.getUint16(entry, le);
        const type = view.getUint16(entry + 2, le);
        const valCount = view.getUint32(entry + 4, le);
        const valOffsetField = entry + 8;
        const typeSize = type === 2 ? 1 : type === 3 ? 2 : type === 4 ? 4 : type === 5 ? 8 : 1;
        const byteCount = valCount * typeSize;
        const dataOffset =
          byteCount <= 4 ? valOffsetField : tiffStart + view.getUint32(valOffsetField, le);
        onEntry(tag, type, valCount, dataOffset, valOffsetField);
      }
    }

    readIfd(firstIfdOffset, (tag, type, valCount, dataOffset, valOffsetField) => {
      if (tag === 0x8769) exifIfdOffset = view.getUint32(valOffsetField, le);
      else if (tag === 0x8825) gpsIfdOffset = view.getUint32(valOffsetField, le);
      else if (tag === 0x0132 && type === 2 && !rawDate) {
        rawDate = readAscii(view, dataOffset, valCount);
      }
    });

    if (exifIfdOffset) {
      readIfd(exifIfdOffset, (tag, type, valCount, dataOffset) => {
        if ((tag === 0x9003 || tag === 0x9004) && type === 2) {
          const dt = readAscii(view, dataOffset, valCount);
          if (dt && (!rawDate || tag === 0x9003)) rawDate = dt;
        }
      });
    }

    let gps = null;
    if (gpsIfdOffset) {
      let latRef = 'N';
      let lonRef = 'E';
      let latDms = null;
      let lonDms = null;

      readIfd(gpsIfdOffset, (tag, type, valCount, dataOffset) => {
        if (tag === 0x0001 && type === 2) {
          latRef = readAscii(view, dataOffset, valCount).toUpperCase() || 'N';
        } else if (tag === 0x0003 && type === 2) {
          lonRef = readAscii(view, dataOffset, valCount).toUpperCase() || 'E';
        } else if (tag === 0x0002 && type === 5 && valCount >= 3) {
          latDms = [
            readRational(view, dataOffset, le),
            readRational(view, dataOffset + 8, le),
            readRational(view, dataOffset + 16, le),
          ];
        } else if (tag === 0x0004 && type === 5 && valCount >= 3) {
          lonDms = [
            readRational(view, dataOffset, le),
            readRational(view, dataOffset + 8, le),
            readRational(view, dataOffset + 16, le),
          ];
        }
      });

      if (
        latDms &&
        lonDms &&
        latDms.every((n) => Number.isFinite(n)) &&
        lonDms.every((n) => Number.isFinite(n))
      ) {
        let lat = latDms[0] + latDms[1] / 60 + latDms[2] / 3600;
        let lon = lonDms[0] + lonDms[1] / 60 + lonDms[2] / 3600;
        if (latRef === 'S') lat = -lat;
        if (lonRef === 'W') lon = -lon;
        if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && (lat !== 0 || lon !== 0)) {
          gps = { lat, lon };
        }
      }
    }

    return { date: formatExifDate(rawDate), gps };
  }

  async function extractExifMeta(file) {
    try {
      const head = file.slice(0, 128 * 1024);
      const buffer = await head.arrayBuffer();
      const parsed = parseExifFromBuffer(buffer);
      const location = parsed.gps ? approximateRegionFromGps(parsed.gps.lat, parsed.gps.lon) : '';
      return {
        date: parsed.date,
        gps: parsed.gps,
        location,
      };
    } catch {
      return { date: '', gps: null, location: '' };
    }
  }

  function updateUploadProgressUI(done, total, active) {
    if (!active) {
      uploadToast.classList.add('hidden');
      modalUploadProgress.classList.add('hidden');
      return;
    }
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    const label = `사진 처리 및 저장 중... ${done.toLocaleString()} / ${total.toLocaleString()} (${pct}%)`;
    uploadToastText.textContent = label;
    uploadToastBar.style.width = `${pct}%`;
    uploadToast.classList.remove('hidden');

    modalUploadText.textContent = label;
    modalUploadBar.style.width = `${pct}%`;
    modalUploadProgress.classList.remove('hidden');
  }

  async function addPhotoFiles(fileList) {
    const rawFiles = Array.from(fileList).filter(isImageFile);
    if (!rawFiles.length) return;
    if (isUploading) {
      alert('현재 사진 업로드가 진행 중입니다. 완료 후 다시 추가해 주세요.');
      return;
    }

    // Deduplicate against already stored photos and within this upload batch
    const existingKeys = new Set(userPhotoMeta.map((m) => m.fileKey).filter(Boolean));
    const files = [];
    let skippedDupes = 0;
    for (const f of rawFiles) {
      const fk = `${f.name}_${f.size}`;
      if (existingKeys.has(fk)) {
        skippedDupes++;
        continue;
      }
      existingKeys.add(fk);
      files.push(f);
    }

    if (!files.length) {
      alert(`선택한 ${skippedDupes.toLocaleString()}장은 이미 등록된 사진입니다.`);
      return;
    }

    isUploading = true;
    let wasEmpty = activeSlides.length === 0;
    const total = files.length;
    let processed = 0;
    let batch = [];
    let quotaHit = false;

    updateUploadProgressUI(0, total, true);

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const [exifMeta, { blob, thumbBlob }] = await Promise.all([
          extractExifMeta(file),
          processImageForStorage(file),
        ]);
        const uid =
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID().slice(0, 8)
            : Math.random().toString(36).slice(2, 10);
        const id = `user_${Date.now()}_${i}_${uid}`;
        const baseName = (file.name || 'photo').replace(/\.[^.]+$/, '');

        batch.push({
          id,
          fileKey: `${file.name}_${file.size}`,
          blob,
          thumbBlob,
          name: baseName,
          date: exifMeta.date || '',
          location: exifMeta.location || '',
          gps: exifMeta.gps || null,
          locationResolved: false,
          caption: '',
          createdAt: Date.now() + i,
        });

        processed++;
        if (batch.length >= UPLOAD_BATCH_SIZE || i === files.length - 1) {
          try {
            await dbPutBatch('photos', batch);
          } catch (err) {
            if (err && (err.name === 'QuotaExceededError' || /quota/i.test(err.message || ''))) {
              quotaHit = true;
              break;
            }
            throw err;
          }
          batch = [];
          updateUploadProgressUI(processed, total, true);

          // Start showing photos right away after the first batch if stage was empty
          if (wasEmpty) {
            await reloadPhotos({ preserveCurrentSlide: true });
            if (activeSlides.length > 0) {
              wasEmpty = false;
              currentIndex = 0;
              showSlide(0);
              startPlayback();
            }
          }
        } else if (processed % 5 === 0) {
          updateUploadProgressUI(processed, total, true);
        }
      }

      await reloadPhotos({ preserveCurrentSlide: true });
      if (wasEmpty && activeSlides.length > 0) {
        currentIndex = 0;
        showSlide(0);
        startPlayback();
      } else if (isPlaying && activeSlides.length > 1 && !slideTimer) {
        resetSlideTimer();
      }

      if (quotaHit) {
        alert(
          `브라우저 저장 공간이 부족하여 ${processed.toLocaleString()}장까지만 저장되었습니다.\n불필요한 사진을 삭제하거나 폴더 사진(manifest) 방식을 이용해 주세요.`
        );
      } else if (skippedDupes > 0) {
        uploadToastText.textContent = `${processed.toLocaleString()}장 추가 완료 (중복 ${skippedDupes.toLocaleString()}장 제외)`;
        uploadToastBar.style.width = '100%';
        uploadToast.classList.remove('hidden');
        setTimeout(() => {
          if (!isUploading) uploadToast.classList.add('hidden');
        }, 3000);
      }
    } catch (err) {
      console.error('Upload failed:', err);
      alert('사진을 저장하는 중 오류가 발생했습니다.');
    } finally {
      isUploading = false;
      updateUploadProgressUI(0, 0, false);
    }
  }

  // Recursively extract files when folders are dropped
  async function extractFilesFromDataTransfer(dataTransfer) {
    const items = dataTransfer?.items ? Array.from(dataTransfer.items) : [];
    const entries = items
      .map((item) => (typeof item.webkitGetAsEntry === 'function' ? item.webkitGetAsEntry() : null))
      .filter(Boolean);

    if (!entries.length) {
      return Array.from(dataTransfer?.files || []);
    }

    const collected = [];
    async function walkEntry(entry) {
      if (entry.isFile) {
        await new Promise((resolve) => {
          entry.file(
            (file) => {
              collected.push(file);
              resolve();
            },
            () => resolve()
          );
        });
      } else if (entry.isDirectory) {
        const reader = entry.createReader();
        while (true) {
          const batch = await new Promise((resolve) => {
            reader.readEntries(
              (res) => resolve(res || []),
              () => resolve([])
            );
          });
          if (!batch.length) break;
          for (const child of batch) {
            await walkEntry(child);
          }
        }
      }
    }

    for (const entry of entries) {
      await walkEntry(entry);
    }
    return collected;
  }

  // --- Slideshow URL Cache (bounded) ---
  function isUrlInUseOnStage(url) {
    if (!url) return false;
    if (imgA.src === url || imgB.src === url) return true;
    const bgA = bgLayerA.style.backgroundImage || '';
    const bgB = bgLayerB.style.backgroundImage || '';
    return bgA.includes(url) || bgB.includes(url);
  }

  function pruneSlideUrlCache() {
    if (slideUrlCache.size <= SLIDE_URL_CACHE_LIMIT) return;
    for (const [id, url] of slideUrlCache.entries()) {
      if (slideUrlCache.size <= SLIDE_URL_CACHE_LIMIT) break;
      if (!isUrlInUseOnStage(url)) {
        URL.revokeObjectURL(url);
        slideUrlCache.delete(id);
      }
    }
  }

  function clearSlideUrlCache() {
    for (const [id, url] of slideUrlCache.entries()) {
      if (!isUrlInUseOnStage(url)) {
        URL.revokeObjectURL(url);
        slideUrlCache.delete(id);
      }
    }
  }

  async function resolveSlideSrc(item) {
    if (!item) return null;
    if (item.source === 'static') return item.src;

    if (slideUrlCache.has(item.id)) {
      const existing = slideUrlCache.get(item.id);
      // Refresh LRU order
      slideUrlCache.delete(item.id);
      slideUrlCache.set(item.id, existing);
      return existing;
    }

    const record = await dbGet('photos', item.id);
    if (!record || !record.blob) return null;
    const url = URL.createObjectURL(record.blob);
    slideUrlCache.set(item.id, url);
    pruneSlideUrlCache();
    return url;
  }

  function preloadAndDecode(src) {
    return new Promise((resolve) => {
      if (!src) {
        resolve(false);
        return;
      }
      const probe = new Image();
      probe.onload = async () => {
        if (typeof probe.decode === 'function') {
          try {
            await probe.decode();
          } catch {
            // decode() may reject on some formats even when onload succeeded
          }
        }
        resolve(true);
      };
      probe.onerror = () => resolve(false);
      probe.src = src;
    });
  }

  function parseDateKey(dateStr, fallback) {
    if (dateStr) {
      const m = dateStr.match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
      if (m) {
        return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
      }
      const y = dateStr.match(/(\d{4})/);
      if (y) return Date.UTC(Number(y[1]), 0, 1);
    }
    return fallback || 0;
  }

  async function reloadPhotos({ preserveCurrentSlide = false } = {}) {
    const prevCurrentId =
      preserveCurrentSlide && activeSlides[currentIndex] ? activeSlides[currentIndex].id : null;

    clearSlideUrlCache();
    userPhotoMeta = await dbGetAllPhotoMeta();
    userPhotoMeta.sort((a, b) => a.createdAt - b.createdAt);

    const hiddenSet = new Set(settings.hiddenStaticIds || []);
    const staticItems = manifestPhotos
      .map((item, idx) => {
        const id = item.id || `static_${idx}_${item.src}`;
        const override = (settings.staticMetaOverrides && settings.staticMetaOverrides[id]) || {};
        return {
          id,
          source: 'static',
          src: item.src,
          date: override.date !== undefined ? override.date : (item.date || ''),
          location: override.location !== undefined ? override.location : (item.location || ''),
          gps: null,
          locationResolved: true,
          caption: override.caption !== undefined ? override.caption : (item.caption || ''),
        };
      })
      .filter((item) => !hiddenSet.has(item.id));

    const userItems = userPhotoMeta.map((item) => ({
      id: item.id,
      source: 'user',
      src: '',
      name: item.name || '',
      date: item.date || '',
      location: item.location || '',
      gps: item.gps || null,
      locationResolved: Boolean(item.locationResolved),
      caption: item.caption || '',
      createdAt: item.createdAt || 0,
    }));

    activeSlides = [...staticItems, ...userItems];
    if (settings.shuffle && activeSlides.length > 1) {
      for (let i = activeSlides.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [activeSlides[i], activeSlides[j]] = [activeSlides[j], activeSlides[i]];
      }
    } else if (settings.photoSort === 'dateAsc') {
      activeSlides.sort((a, b) => parseDateKey(a.date, a.createdAt) - parseDateKey(b.date, b.createdAt));
    } else if (settings.photoSort === 'dateDesc') {
      activeSlides.sort((a, b) => parseDateKey(b.date, b.createdAt) - parseDateKey(a.date, a.createdAt));
    }

    if (prevCurrentId) {
      const foundIdx = activeSlides.findIndex((s) => s.id === prevCurrentId);
      currentIndex = foundIdx >= 0 ? foundIdx : Math.min(currentIndex, Math.max(0, activeSlides.length - 1));
    } else if (currentIndex >= activeSlides.length) {
      currentIndex = Math.max(0, activeSlides.length - 1);
    }

    const totalPages = Math.max(1, Math.ceil(activeSlides.length / GRID_PAGE_SIZE));
    if (currentGridPage > totalPages) currentGridPage = totalPages;

    restoreStaticBtn.classList.toggle('hidden', (settings.hiddenStaticIds || []).length === 0);
    clearUserPhotosBtn.classList.toggle('hidden', userPhotoMeta.length === 0);
    if (!manageModal.classList.contains('hidden')) {
      renderPhotoGrid();
    }
    updateEmptyState();
    updateCounter();
  }

  function updateEmptyState() {
    const isEmpty = activeSlides.length === 0;
    emptyState.classList.toggle('hidden', !isEmpty);
    captionBox.classList.toggle('hidden', isEmpty);
    if (isEmpty) {
      imgA.removeAttribute('src');
      imgB.removeAttribute('src');
      bgLayerA.style.backgroundImage = '';
      bgLayerB.style.backgroundImage = '';
      progressBar.style.width = '0%';
      stopPlayback();
    }
  }

  function renderCaption(item) {
    const showMeta = settings.showMeta !== false;
    const dateStr = showMeta ? (item?.date || '') : '';
    const locStr = showMeta ? (item?.location || '') : '';
    const capStr = item?.caption || '';

    captionDate.textContent = dateStr;
    captionDate.classList.toggle('hidden', !dateStr);
    captionLocation.textContent = locStr;
    captionLocation.classList.toggle('hidden', !locStr);
    captionText.textContent = capStr;
    captionBox.classList.toggle('hidden', !dateStr && !locStr && !capStr);
  }

  function updateCounter() {
    if (activeSlides.length === 0) {
      slideCounter.textContent = '0 / 0';
    } else {
      slideCounter.textContent = `${(currentIndex + 1).toLocaleString()} / ${activeSlides.length.toLocaleString()}`;
    }
    photoCountTab.textContent = activeSlides.length.toLocaleString();
  }

  // --- Slideshow Engine ---
  async function showSlide(index, attempt = 0) {
    if (activeSlides.length === 0) return;
    if (attempt >= activeSlides.length) return; // All images failed to load

    const reqId = ++slideRequestId;
    const targetIndex = ((index % activeSlides.length) + activeSlides.length) % activeSlides.length;
    const item = activeSlides[targetIndex];

    const src = await resolveSlideSrc(item);
    if (reqId !== slideRequestId) return;

    const loaded = await preloadAndDecode(src);
    if (reqId !== slideRequestId) return;

    if (!loaded) {
      // Skip broken/unsupported image instead of showing a black screen
      console.warn('Skipping unreadable image:', item.id);
      showSlide(targetIndex + 1, attempt + 1);
      return;
    }

    currentIndex = targetIndex;

    const nextBuffer = activeBuffer === 'A' ? 'B' : 'A';
    const nextSlide = nextBuffer === 'A' ? slideA : slideB;
    const prevSlide = activeBuffer === 'A' ? slideB : slideA;
    const nextImg = nextBuffer === 'A' ? imgA : imgB;
    const nextBg = nextBuffer === 'A' ? bgLayerA : bgLayerB;
    const prevBg = activeBuffer === 'A' ? bgLayerB : bgLayerA;

    nextImg.src = src;
    nextImg.alt = item.caption || '추모 사진';
    nextBg.style.backgroundImage = `url("${src}")`;

    stage.classList.toggle('single-slide', activeSlides.length <= 1);

    // Restart slide fade & Ken Burns animations cleanly from 0%
    nextSlide.classList.remove('active', 'ken-burns');
    nextBg.classList.remove('active');
    prevSlide.classList.remove('active');
    prevBg.classList.remove('active');
    void nextSlide.offsetWidth;

    if (settings.kenBurns) {
      nextSlide.classList.add('ken-burns');
    }

    nextSlide.style.zIndex = '2';
    prevSlide.style.zIndex = '0';
    nextBg.style.zIndex = '2';
    prevBg.style.zIndex = '0';

    nextSlide.classList.add('active');
    nextBg.classList.add('active');

    activeBuffer = nextBuffer;

    renderCaption(item);
    if (item.gps && !item.locationResolved) {
      resolvePlaceNameOnline(item).catch(() => {});
    }

    updateCounter();
    resetSlideTimer();

    // Warm up next slide in background so transitions are instant
    if (activeSlides.length > 1) {
      const nextItem = activeSlides[(currentIndex + 1) % activeSlides.length];
      resolveSlideSrc(nextItem).catch(() => {});
    }
  }

  function resetSlideTimer() {
    clearTimeout(slideTimer);
    slideTimer = null;
    cancelAnimationFrame(progressRaf);
    progressBar.style.width = '0%';

    if (!isPlaying || activeSlides.length <= 1) return;

    slideStartTime = performance.now();
    const duration = settings.intervalMs;

    const tick = (now) => {
      if (!isPlaying) return;
      const elapsed = now - slideStartTime;
      const pct = Math.min(100, (elapsed / duration) * 100);
      progressBar.style.width = `${pct}%`;
      if (elapsed < duration) {
        progressRaf = requestAnimationFrame(tick);
      }
    };
    progressRaf = requestAnimationFrame(tick);

    slideTimer = setTimeout(() => {
      showSlide(currentIndex + 1);
    }, duration);
  }

  async function requestWakeLock() {
    if (!('wakeLock' in navigator) || wakeLockSentinel || !isPlaying || activeSlides.length === 0) {
      return;
    }
    try {
      wakeLockSentinel = await navigator.wakeLock.request('screen');
      wakeLockSentinel.addEventListener('release', () => {
        wakeLockSentinel = null;
      });
    } catch {
      // Wake lock may be denied on low battery or unsupported contexts
    }
  }

  function releaseWakeLock() {
    if (wakeLockSentinel) {
      wakeLockSentinel.release().catch(() => {});
      wakeLockSentinel = null;
    }
  }

  function startPlayback() {
    isPlaying = true;
    stage.classList.remove('is-paused');
    playIcon.classList.add('hidden');
    pauseIcon.classList.remove('hidden');
    resetSlideTimer();
    requestWakeLock();
  }

  function stopPlayback() {
    isPlaying = false;
    stage.classList.add('is-paused');
    playIcon.classList.remove('hidden');
    pauseIcon.classList.add('hidden');
    clearTimeout(slideTimer);
    slideTimer = null;
    cancelAnimationFrame(progressRaf);
    releaseWakeLock();
  }

  function togglePlayback() {
    if (activeSlides.length === 0) return;
    if (isPlaying) {
      stopPlayback();
    } else {
      startPlayback();
    }
  }

  // --- Audio / BGM ---
  async function loadBgm() {
    if (customBgmUrl) {
      URL.revokeObjectURL(customBgmUrl);
      customBgmUrl = null;
    }
    const savedBgm = await dbGet('assets', 'customBgm');
    if (savedBgm && savedBgm.blob) {
      customBgmUrl = URL.createObjectURL(savedBgm.blob);
      bgmAudio.src = customBgmUrl;
      bgmStatusText.textContent = `사용자 음악: ${savedBgm.name}`;
      resetBgmBtn.classList.remove('hidden');
    } else {
      bgmAudio.src = DEFAULT_BGM_SRC;
      bgmStatusText.textContent = '기본 추모 피아노 연주곡이 설정되어 있습니다.';
      resetBgmBtn.classList.add('hidden');
    }
    tryStartAudio();
  }

  function tryStartAudio() {
    if (settings.muted) {
      audioPrompt.classList.add('hidden');
      return;
    }
    const playPromise = bgmAudio.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          audioStarted = true;
          audioPrompt.classList.add('hidden');
        })
        .catch(() => {
          audioStarted = false;
          audioPrompt.classList.remove('hidden');
        });
    }
  }

  function updateMuteIcon() {
    const isMuted = settings.muted || settings.volume === 0;
    soundOnIcon.classList.toggle('hidden', isMuted);
    soundOffIcon.classList.toggle('hidden', !isMuted);
  }

  function toggleMute() {
    settings.muted = !settings.muted;
    bgmAudio.muted = settings.muted;
    saveSettings();
    updateMuteIcon();
    if (!settings.muted && !audioStarted) {
      tryStartAudio();
    } else if (settings.muted) {
      audioPrompt.classList.add('hidden');
    }
  }

  // --- Photo Management Grid (Paginated) ---
  function revokeGridThumbUrls() {
    for (const url of gridThumbUrls) {
      URL.revokeObjectURL(url);
    }
    gridThumbUrls = [];
  }

  function getFilteredEntries() {
    const q = photoSearchQuery.trim().toLowerCase();
    return activeSlides
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => {
        if (photoFilterMode === 'noCaption' && item.caption && item.caption.trim()) return false;
        if (photoFilterMode === 'noMeta' && (item.date || item.location)) return false;
        if (!q) return true;
        return (
          (item.date && item.date.toLowerCase().includes(q)) ||
          (item.location && item.location.toLowerCase().includes(q)) ||
          (item.caption && item.caption.toLowerCase().includes(q)) ||
          (item.name && item.name.toLowerCase().includes(q)) ||
          (item.src && item.src.toLowerCase().includes(q))
        );
      });
  }

  function updateBulkSelectionUI() {
    const count = selectedPhotoIds.size;
    selectedCountText.textContent = `${count.toLocaleString()}장 선택됨`;
    bulkEditCaptionBtn.disabled = count === 0;
    bulkDeleteBtn.disabled = count === 0;
    bulkActionBar.classList.toggle('hidden', !isSelectMode || photoViewMode !== 'grid');
    selectModeBtn.classList.toggle('btn-accent', isSelectMode);
    selectModeBtn.classList.toggle('btn-ghost', !isSelectMode);
    selectModeBtn.textContent = isSelectMode ? '선택 완료' : '선택 모드';
  }

  function attachThumbSrc(img, item) {
    if (item.source === 'static') {
      img.src = item.src;
    } else {
      dbGet('photos', item.id)
        .then((record) => {
          if (!record) return;
          const blob = record.thumbBlob || record.blob;
          if (!blob) return;
          const url = URL.createObjectURL(blob);
          gridThumbUrls.push(url);
          img.src = url;
        })
        .catch(() => {});
    }
  }

  async function applyGroupBulkMeta(entries, dateVal, locationVal, captionVal) {
    const newDate = dateVal.trim();
    const newLocation = locationVal.trim();
    const newCaption = captionVal.trim();

    const userBatch = [];
    for (const { item } of entries) {
      item.date = newDate;
      item.location = newLocation;
      item.locationResolved = true;
      item.caption = newCaption;

      if (item.source === 'user') {
        const record = await dbGet('photos', item.id);
        if (record) {
          record.date = newDate;
          record.location = newLocation;
          record.locationResolved = true;
          record.caption = newCaption;
          userBatch.push(record);
        }
      } else {
        if (!settings.staticMetaOverrides) settings.staticMetaOverrides = {};
        settings.staticMetaOverrides[item.id] = {
          date: newDate,
          location: newLocation,
          caption: newCaption,
        };
      }
    }

    if (userBatch.length) {
      await dbPutBatch('photos', userBatch);
    }
    saveSettings();
    if (activeSlides[currentIndex]) renderCaption(activeSlides[currentIndex]);
    await reloadPhotos({ preserveCurrentSlide: true });
  }

  async function deletePhotoEntries(entries) {
    const userKeys = [];
    const hidden = new Set(settings.hiddenStaticIds || []);
    for (const { item } of entries) {
      if (item.source === 'user') {
        userKeys.push(item.id);
        if (slideUrlCache.has(item.id)) {
          const url = slideUrlCache.get(item.id);
          slideUrlCache.delete(item.id);
          if (!isUrlInUseOnStage(url)) URL.revokeObjectURL(url);
        }
      } else {
        hidden.add(item.id);
      }
      selectedPhotoIds.delete(item.id);
    }
    if (userKeys.length) {
      await dbDeleteBatch('photos', userKeys);
    }
    settings.hiddenStaticIds = Array.from(hidden);
    saveSettings();
    await reloadPhotos({ preserveCurrentSlide: true });
    if (activeSlides.length > 0) showSlide(currentIndex);
  }

  async function renderGroupView(indexedSlides) {
    photoGrid.classList.add('group-list');
    selectModeBtn.classList.add('hidden');
    bulkActionBar.classList.add('hidden');

    const groupMap = new Map();
    for (const entry of indexedSlides) {
      const d = entry.item.date || '';
      const l = entry.item.location || '';
      const key = `${d}||${l}`;
      if (!groupMap.has(key)) {
        groupMap.set(key, { key, date: d, location: l, entries: [] });
      }
      groupMap.get(key).entries.push(entry);
    }

    const groups = Array.from(groupMap.values());
    const totalPages = Math.max(1, Math.ceil(groups.length / GROUP_PAGE_SIZE));
    if (currentGridPage > totalPages) currentGridPage = totalPages;
    if (currentGridPage < 1) currentGridPage = 1;

    const start = (currentGridPage - 1) * GROUP_PAGE_SIZE;
    const pageGroups = groups.slice(start, start + GROUP_PAGE_SIZE);

    photoPagination.classList.toggle('hidden', totalPages <= 1);
    pageInfo.textContent = `${currentGridPage} / ${totalPages} 페이지 (총 ${groups.length.toLocaleString()}개 그룹 · ${indexedSlides.length.toLocaleString()}장)`;
    pageJumpInput.max = String(totalPages);
    prevPageBtn.disabled = currentGridPage <= 1;
    nextPageBtn.disabled = currentGridPage >= totalPages;

    const fragment = document.createDocumentFragment();
    for (const grp of pageGroups) {
      const card = document.createElement('div');
      card.className = 'group-card';

      const header = document.createElement('div');
      header.className = 'group-header';

      const titleWrap = document.createElement('div');
      titleWrap.className = 'group-title-wrap';
      const titleEl = document.createElement('h4');
      titleEl.className = 'group-title';
      const dateLabel = grp.date || '날짜 미상';
      const locLabel = grp.location || '장소 미상';
      titleEl.textContent = `${dateLabel} · ${locLabel}`;

      const countBadge = document.createElement('span');
      countBadge.className = 'group-count-badge';
      countBadge.textContent = `${grp.entries.length.toLocaleString()}장`;
      titleWrap.append(titleEl, countBadge);

      const actions = document.createElement('div');
      actions.className = 'group-header-actions';

      const playGroupBtn = document.createElement('button');
      playGroupBtn.type = 'button';
      playGroupBtn.className = 'btn btn-sm btn-accent';
      playGroupBtn.textContent = '이 그룹부터 재생';
      playGroupBtn.addEventListener('click', () => {
        closeModal();
        showSlide(grp.entries[0].idx);
      });

      const filterGroupBtn = document.createElement('button');
      filterGroupBtn.type = 'button';
      filterGroupBtn.className = 'btn btn-sm btn-ghost';
      filterGroupBtn.textContent = '개별 사진 보기';
      filterGroupBtn.addEventListener('click', () => {
        photoViewMode = 'grid';
        viewModeGridBtn.classList.add('active');
        viewModeGroupBtn.classList.remove('active');
        const q = grp.location || grp.date;
        if (q) {
          photoSearchInput.value = q;
          photoSearchQuery = q;
        }
        currentGridPage = 1;
        renderPhotoGrid();
      });

      const delGroupBtn = document.createElement('button');
      delGroupBtn.type = 'button';
      delGroupBtn.className = 'btn btn-sm btn-danger-ghost';
      delGroupBtn.textContent = '그룹 삭제';
      delGroupBtn.addEventListener('click', async () => {
        if (!confirm(`"${dateLabel} · ${locLabel}" 그룹의 사진 ${grp.entries.length}장을 모두 삭제하시겠습니까?`)) {
          return;
        }
        await deletePhotoEntries(grp.entries);
      });

      actions.append(playGroupBtn, filterGroupBtn, delGroupBtn);
      header.append(titleWrap, actions);

      const thumbs = document.createElement('div');
      thumbs.className = 'group-thumbs';
      for (const { item } of grp.entries.slice(0, 6)) {
        const tWrap = document.createElement('div');
        tWrap.className = 'group-thumb-item';
        const img = document.createElement('img');
        img.alt = item.caption || '추모 사진';
        img.loading = 'lazy';
        attachThumbSrc(img, item);
        tWrap.appendChild(img);
        thumbs.appendChild(tWrap);
      }

      const editRow = document.createElement('div');
      editRow.className = 'group-edit-row';

      const dateInput = document.createElement('input');
      dateInput.type = 'text';
      dateInput.placeholder = '날짜 일괄 변경';
      dateInput.value = grp.date;

      const locInput = document.createElement('input');
      locInput.type = 'text';
      locInput.placeholder = '장소 일괄 변경';
      locInput.value = grp.location;

      const firstCaption = grp.entries.find((e) => e.item.caption)?.item.caption || '';
      const capInput = document.createElement('input');
      capInput.type = 'text';
      capInput.placeholder = '그룹 공통 메모 / 코멘트 입력';
      capInput.value = firstCaption;

      const applyBtn = document.createElement('button');
      applyBtn.type = 'button';
      applyBtn.className = 'btn btn-sm btn-primary';
      applyBtn.textContent = '일괄 적용';
      applyBtn.addEventListener('click', async () => {
        applyBtn.disabled = true;
        applyBtn.textContent = '적용 중...';
        await applyGroupBulkMeta(grp.entries, dateInput.value, locInput.value, capInput.value);
      });

      editRow.append(dateInput, locInput, capInput, applyBtn);
      card.append(header, thumbs, editRow);
      fragment.appendChild(card);
    }
    photoGrid.appendChild(fragment);
  }

  async function renderPhotoGrid() {
    revokeGridThumbUrls();
    photoGrid.innerHTML = '';

    if (activeSlides.length === 0) {
      photoGrid.classList.remove('group-list');
      photoPagination.classList.add('hidden');
      selectModeBtn.classList.add('hidden');
      bulkActionBar.classList.add('hidden');
      photoGrid.innerHTML =
        '<p style="color: var(--text-muted); grid-column: 1/-1; text-align:center; padding: 24px 0;">등록된 사진이 없습니다.</p>';
      return;
    }

    const indexedSlides = getFilteredEntries();

    if (indexedSlides.length === 0) {
      photoGrid.classList.remove('group-list');
      photoPagination.classList.add('hidden');
      selectModeBtn.classList.toggle('hidden', photoViewMode !== 'grid');
      updateBulkSelectionUI();
      photoGrid.innerHTML =
        '<p style="color: var(--text-muted); grid-column: 1/-1; text-align:center; padding: 24px 0;">조건에 맞는 사진이 없습니다.</p>';
      return;
    }

    if (photoViewMode === 'group') {
      await renderGroupView(indexedSlides);
      return;
    }

    photoGrid.classList.remove('group-list');
    selectModeBtn.classList.remove('hidden');
    updateBulkSelectionUI();

    const totalPages = Math.max(1, Math.ceil(indexedSlides.length / GRID_PAGE_SIZE));
    if (currentGridPage > totalPages) currentGridPage = totalPages;
    if (currentGridPage < 1) currentGridPage = 1;

    const start = (currentGridPage - 1) * GRID_PAGE_SIZE;
    const pageEntries = indexedSlides.slice(start, start + GRID_PAGE_SIZE);

    photoPagination.classList.toggle('hidden', totalPages <= 1);
    pageInfo.textContent = `${currentGridPage} / ${totalPages} 페이지 (총 ${indexedSlides.length.toLocaleString()}장)`;
    pageJumpInput.max = String(totalPages);
    prevPageBtn.disabled = currentGridPage <= 1;
    nextPageBtn.disabled = currentGridPage >= totalPages;

    const fragment = document.createDocumentFragment();

    for (const { item, idx } of pageEntries) {
      const card = document.createElement('div');
      card.className = 'photo-card';
      if (isSelectMode && selectedPhotoIds.has(item.id)) {
        card.classList.add('is-selected');
      }

      const thumbWrap = document.createElement('div');
      thumbWrap.className = 'photo-thumb-wrap';

      const img = document.createElement('img');
      img.alt = item.caption || '추모 사진';
      img.title = isSelectMode ? '클릭해 선택/해제' : '클릭하면 이 사진부터 재생합니다';
      img.loading = 'lazy';
      img.addEventListener('click', () => {
        if (isSelectMode) {
          if (selectedPhotoIds.has(item.id)) selectedPhotoIds.delete(item.id);
          else selectedPhotoIds.add(item.id);
          card.classList.toggle('is-selected', selectedPhotoIds.has(item.id));
          if (checkbox) checkbox.checked = selectedPhotoIds.has(item.id);
          updateBulkSelectionUI();
        } else {
          closeModal();
          showSlide(idx);
        }
      });

      attachThumbSrc(img, item);

      const badge = document.createElement('span');
      badge.className = 'photo-badge';
      badge.textContent = item.source === 'static' ? '폴더 사진' : '추가한 사진';

      const delBtn = document.createElement('button');
      delBtn.className = 'photo-delete-btn';
      delBtn.type = 'button';
      delBtn.textContent = '삭제';
      delBtn.addEventListener('click', () => deletePhoto(item));

      let checkbox = null;
      if (isSelectMode) {
        checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'photo-select-check';
        checkbox.checked = selectedPhotoIds.has(item.id);
        checkbox.addEventListener('change', () => {
          if (checkbox.checked) selectedPhotoIds.add(item.id);
          else selectedPhotoIds.delete(item.id);
          card.classList.toggle('is-selected', checkbox.checked);
          updateBulkSelectionUI();
        });
        thumbWrap.append(img, badge, delBtn, checkbox);
      } else {
        thumbWrap.append(img, badge, delBtn);
      }

      const meta = document.createElement('div');
      meta.className = 'photo-meta';

      const dateInput = document.createElement('input');
      dateInput.type = 'text';
      dateInput.placeholder = '촬영일 (예: 2023년 5월 14일)';
      dateInput.value = item.date || '';
      dateInput.addEventListener('change', () =>
        updatePhotoMeta(item, dateInput.value, locationInput.value, captionInput.value)
      );

      const locationInput = document.createElement('input');
      locationInput.type = 'text';
      locationInput.placeholder = '장소 (예: 서울, 제주 등)';
      locationInput.value = item.location || '';
      locationInput.addEventListener('change', () =>
        updatePhotoMeta(item, dateInput.value, locationInput.value, captionInput.value)
      );

      const captionInput = document.createElement('input');
      captionInput.type = 'text';
      captionInput.placeholder = '사진 설명 / 추억 메모';
      captionInput.value = item.caption || '';
      captionInput.addEventListener('change', () =>
        updatePhotoMeta(item, dateInput.value, locationInput.value, captionInput.value)
      );

      meta.append(dateInput, locationInput, captionInput);
      card.append(thumbWrap, meta);
      fragment.appendChild(card);
    }

    photoGrid.appendChild(fragment);
  }

  async function deletePhoto(item) {
    if (item.source === 'user') {
      await dbDelete('photos', item.id);
      if (slideUrlCache.has(item.id)) {
        const url = slideUrlCache.get(item.id);
        slideUrlCache.delete(item.id);
        if (!isUrlInUseOnStage(url)) URL.revokeObjectURL(url);
      }
    } else {
      const hidden = new Set(settings.hiddenStaticIds || []);
      hidden.add(item.id);
      settings.hiddenStaticIds = Array.from(hidden);
      saveSettings();
    }
    await reloadPhotos({ preserveCurrentSlide: true });
    if (activeSlides.length > 0) {
      showSlide(currentIndex);
    }
  }

  async function updatePhotoMeta(item, dateVal, locationVal, captionVal) {
    item.date = dateVal.trim();
    item.location = locationVal.trim();
    item.locationResolved = true;
    item.caption = captionVal.trim();

    if (item.source === 'user') {
      const record = await dbGet('photos', item.id);
      if (record) {
        record.date = item.date;
        record.location = item.location;
        record.locationResolved = true;
        record.caption = item.caption;
        await dbPut('photos', record);
      }
    } else {
      if (!settings.staticMetaOverrides) settings.staticMetaOverrides = {};
      settings.staticMetaOverrides[item.id] = {
        date: item.date,
        location: item.location,
        caption: item.caption,
      };
      saveSettings();
    }

    if (activeSlides[currentIndex] && activeSlides[currentIndex].id === item.id) {
      renderCaption(item);
    }
  }

  // --- Idle Auto-Hide Controls ---
  function wakeControls() {
    stage.classList.remove('controls-hidden');
    clearTimeout(idleTimer);
    if (!manageModal.classList.contains('hidden')) return;
    idleTimer = setTimeout(() => {
      if (isPlaying && activeSlides.length > 0 && manageModal.classList.contains('hidden')) {
        stage.classList.add('controls-hidden');
      }
    }, 3200);
  }

  // --- Modal Controls ---
  function openModal(tabId = 'photosTab') {
    manageModal.classList.remove('hidden');
    stage.classList.remove('controls-hidden');
    clearTimeout(idleTimer);
    switchTab(tabId);
    if (tabId === 'photosTab') {
      renderPhotoGrid();
    }
  }

  function closeModal() {
    manageModal.classList.add('hidden');
    revokeGridThumbUrls();
    photoGrid.innerHTML = '';
    wakeControls();
  }

  function switchTab(tabId) {
    tabBtns.forEach((btn) => {
      const active = btn.dataset.tab === tabId;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    tabPanels.forEach((panel) => {
      panel.classList.toggle('active', panel.id === tabId);
    });
    if (tabId === 'photosTab' && !manageModal.classList.contains('hidden')) {
      renderPhotoGrid();
    }
  }

  // --- Export manifest.js ---
  function exportManifestJs() {
    const hiddenSet = new Set(settings.hiddenStaticIds || []);
    const staticEntries = manifestPhotos
      .map((item, idx) => {
        const id = item.id || `static_${idx}_${item.src}`;
        if (hiddenSet.has(id)) return null;
        const override = (settings.staticMetaOverrides && settings.staticMetaOverrides[id]) || {};
        return {
          src: item.src,
          date: override.date !== undefined ? override.date : (item.date || ''),
          location: override.location !== undefined ? override.location : (item.location || ''),
          caption: override.caption !== undefined ? override.caption : (item.caption || ''),
        };
      })
      .filter(Boolean);

    const configObj = {
      title: settings.title,
      years: settings.years,
      subtitle: settings.subtitle,
      intervalMs: settings.intervalMs,
      kenBurns: settings.kenBurns,
    };

    const content =
      `// GitHub Pages 및 로컬 실행용 추모 사진첩 설정 파일\n` +
      `window.MEMORIAL_CONFIG = ${JSON.stringify(configObj, null, 2)};\n\n` +
      `window.MEMORIAL_PHOTOS = ${JSON.stringify(staticEntries, null, 2)};\n`;

    const blob = new Blob([content], { type: 'application/javascript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'manifest.js';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // --- Event Listeners ---
  function bindEvents() {
    prevBtn.addEventListener('click', () => showSlide(currentIndex - 1));
    nextBtn.addEventListener('click', () => showSlide(currentIndex + 1));
    playPauseBtn.addEventListener('click', togglePlayback);

    function restartCurrentSlideAnimation() {
      if (activeSlides.length === 0) return;
      const curSlide = activeBuffer === 'A' ? slideA : slideB;
      const otherSlide = activeBuffer === 'A' ? slideB : slideA;
      const curBg = activeBuffer === 'A' ? bgLayerA : bgLayerB;
      const otherBg = activeBuffer === 'A' ? bgLayerB : bgLayerA;

      otherSlide.classList.remove('active', 'ken-burns');
      otherBg.classList.remove('active');
      otherSlide.style.zIndex = '0';
      otherBg.style.zIndex = '0';

      curSlide.classList.remove('active', 'ken-burns');
      curBg.classList.remove('active');
      void curSlide.offsetWidth;
      if (settings.kenBurns) curSlide.classList.add('ken-burns');
      curSlide.style.zIndex = '2';
      curBg.style.zIndex = '2';
      curSlide.classList.add('active');
      curBg.classList.add('active');
    }

    function renderIntervalDropdown() {
      intervalDropdown.innerHTML = '';
      const currentSec = settings.intervalMs / 1000;
      for (let sec = 5; sec <= 30; sec++) {
        const opt = document.createElement('button');
        opt.type = 'button';
        opt.className = 'interval-option';
        opt.setAttribute('role', 'option');
        const isSelected = Math.abs(currentSec - sec) < 0.01;
        opt.classList.toggle('selected', isSelected);
        opt.setAttribute('aria-selected', String(isSelected));
        opt.textContent = `${sec}초`;
        opt.addEventListener('click', () => {
          updateIntervalSec(sec, true, true);
          closeIntervalDropdown();
        });
        intervalDropdown.appendChild(opt);
      }
    }

    function openIntervalDropdown() {
      renderIntervalDropdown();
      intervalDropdown.classList.remove('hidden');
      intervalValueBtn.setAttribute('aria-expanded', 'true');
      const selected = intervalDropdown.querySelector('.selected');
      if (selected) selected.scrollIntoView({ block: 'nearest' });
    }

    function closeIntervalDropdown() {
      intervalDropdown.classList.add('hidden');
      intervalValueBtn.setAttribute('aria-expanded', 'false');
    }

    const updateIntervalSec = (sec, persist, restartAnim = false) => {
      settings.intervalMs = Math.round(sec * 1000);
      const label = `${sec.toFixed(1)}초`;
      intervalSlider.value = String(sec);
      intervalValueBtn.textContent = label;
      settingsIntervalSlider.value = String(sec);
      settingsIntervalValue.textContent = label;
      document.documentElement.style.setProperty('--slide-duration', `${sec}s`);
      if (persist) saveSettings();
      if (restartAnim) {
        restartCurrentSlideAnimation();
        resetSlideTimer();
      }
    };

    intervalValueBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (intervalDropdown.classList.contains('hidden')) {
        openIntervalDropdown();
      } else {
        closeIntervalDropdown();
      }
    });

    document.addEventListener('click', (e) => {
      if (!intervalDropdown.classList.contains('hidden') && !e.target.closest('.interval-dropdown-wrap')) {
        closeIntervalDropdown();
      }
    });

    intervalSlider.addEventListener('input', () => updateIntervalSec(Number(intervalSlider.value), false, false));
    intervalSlider.addEventListener('change', () => updateIntervalSec(Number(intervalSlider.value), true, true));
    settingsIntervalSlider.addEventListener('input', () =>
      updateIntervalSec(Number(settingsIntervalSlider.value), false, false)
    );
    settingsIntervalSlider.addEventListener('change', () =>
      updateIntervalSec(Number(settingsIntervalSlider.value), true, true)
    );

    const updateVolume = (vol) => {
      settings.volume = vol;
      if (vol > 0 && settings.muted) {
        settings.muted = false;
        bgmAudio.muted = false;
        settingsMuteToggle.checked = false;
      }
      bgmAudio.volume = vol;
      volumeSlider.value = String(vol);
      settingsVolumeSlider.value = String(vol);
      settingsVolumeValue.textContent = `${Math.round(vol * 100)}%`;
      saveSettings();
      updateMuteIcon();
    };

    muteBtn.addEventListener('click', () => {
      toggleMute();
      settingsMuteToggle.checked = Boolean(settings.muted);
    });
    settingsMuteToggle.addEventListener('change', () => {
      if (settingsMuteToggle.checked !== settings.muted) {
        toggleMute();
      }
    });
    volumeSlider.addEventListener('input', () => updateVolume(Number(volumeSlider.value)));
    settingsVolumeSlider.addEventListener('input', () =>
      updateVolume(Number(settingsVolumeSlider.value))
    );

    audioPrompt.addEventListener('click', () => {
      if (settings.muted) {
        settings.muted = false;
        bgmAudio.muted = false;
        saveSettings();
        updateMuteIcon();
      }
      tryStartAudio();
    });

    const unlockOnce = () => {
      if (!audioStarted && !settings.muted) {
        tryStartAudio();
      }
    };
    document.addEventListener('pointerdown', unlockOnce, { once: true });

    function getFullscreenElement() {
      return document.fullscreenElement || document.webkitFullscreenElement || null;
    }

    function updateFullscreenUI() {
      const isFs = Boolean(getFullscreenElement());
      stage.classList.toggle('is-fullscreen', isFs);
      fsEnterIcon.classList.toggle('hidden', isFs);
      fsExitIcon.classList.toggle('hidden', !isFs);
      fullscreenLabel.textContent = isFs ? '창 모드' : '전체 화면';
      fullscreenBtn.setAttribute('aria-label', isFs ? '전체 화면 종료' : '전체 화면');
    }

    async function toggleFullscreen() {
      const el = document.documentElement;
      if (!getFullscreenElement()) {
        try {
          if (el.requestFullscreen) {
            await el.requestFullscreen({ navigationUI: 'hide' }).catch(() => el.requestFullscreen());
          } else if (el.webkitRequestFullscreen) {
            el.webkitRequestFullscreen();
          }
        } catch {
          // Ignore if browser blocks fullscreen
        }
      } else {
        try {
          if (document.exitFullscreen) {
            await document.exitFullscreen();
          } else if (document.webkitExitFullscreen) {
            document.webkitExitFullscreen();
          }
        } catch {
          // Ignore
        }
      }
    }

    fullscreenBtn.addEventListener('click', toggleFullscreen);
    document.addEventListener('fullscreenchange', updateFullscreenUI);
    document.addEventListener('webkitfullscreenchange', updateFullscreenUI);

    stage.addEventListener('dblclick', (e) => {
      if (
        e.target.closest('#controlsBar') ||
        e.target.closest('#emptyState') ||
        e.target.closest('#audioPrompt')
      ) {
        return;
      }
      toggleFullscreen();
    });

    manageBtn.addEventListener('click', () => openModal('photosTab'));
    emptyAddBtn.addEventListener('click', () => photoFileInput.click());
    emptyManageBtn.addEventListener('click', () => openModal('settingsTab'));
    closeModalBtn.addEventListener('click', closeModal);
    modalBackdrop.addEventListener('click', closeModal);

    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    selectPhotosBtn.addEventListener('click', () => photoFileInput.click());
    photoFileInput.addEventListener('change', (e) => {
      if (e.target.files?.length) {
        addPhotoFiles(e.target.files);
        e.target.value = '';
      }
    });

    selectFolderBtn.addEventListener('click', () => photoFolderInput.click());
    photoFolderInput.addEventListener('change', (e) => {
      if (e.target.files?.length) {
        addPhotoFiles(e.target.files);
        e.target.value = '';
      }
    });

    slideCounter.addEventListener('click', () => {
      if (activeSlides.length === 0) return;
      const input = prompt(
        `이동할 사진 번호를 입력하세요 (1 ~ ${activeSlides.length.toLocaleString()})`,
        String(currentIndex + 1)
      );
      if (!input) return;
      const num = Number(input.trim());
      if (Number.isFinite(num) && num >= 1 && num <= activeSlides.length) {
        showSlide(Math.floor(num) - 1);
      }
    });

    prevPageBtn.addEventListener('click', () => {
      if (currentGridPage > 1) {
        currentGridPage--;
        renderPhotoGrid();
      }
    });
    nextPageBtn.addEventListener('click', () => {
      currentGridPage++;
      renderPhotoGrid();
    });

    const jumpToPage = () => {
      const target = Number(pageJumpInput.value);
      if (!Number.isFinite(target) || target < 1) return;
      currentGridPage = Math.floor(target);
      pageJumpInput.value = '';
      renderPhotoGrid();
    };
    pageJumpBtn.addEventListener('click', jumpToPage);
    pageJumpInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        jumpToPage();
      }
    });

    viewModeGridBtn.addEventListener('click', () => {
      photoViewMode = 'grid';
      viewModeGridBtn.classList.add('active');
      viewModeGroupBtn.classList.remove('active');
      currentGridPage = 1;
      renderPhotoGrid();
    });

    viewModeGroupBtn.addEventListener('click', () => {
      photoViewMode = 'group';
      viewModeGroupBtn.classList.add('active');
      viewModeGridBtn.classList.remove('active');
      isSelectMode = false;
      currentGridPage = 1;
      renderPhotoGrid();
    });

    photoSortSelect.addEventListener('change', async () => {
      settings.photoSort = photoSortSelect.value;
      saveSettings();
      await reloadPhotos({ preserveCurrentSlide: true });
    });

    photoFilterSelect.addEventListener('change', () => {
      photoFilterMode = photoFilterSelect.value;
      currentGridPage = 1;
      renderPhotoGrid();
    });

    selectModeBtn.addEventListener('click', () => {
      isSelectMode = !isSelectMode;
      if (!isSelectMode) selectedPhotoIds.clear();
      renderPhotoGrid();
    });

    selectPageBtn.addEventListener('click', () => {
      const entries = getFilteredEntries();
      const start = (currentGridPage - 1) * GRID_PAGE_SIZE;
      for (const { item } of entries.slice(start, start + GRID_PAGE_SIZE)) {
        selectedPhotoIds.add(item.id);
      }
      renderPhotoGrid();
    });

    clearSelectionBtn.addEventListener('click', () => {
      selectedPhotoIds.clear();
      renderPhotoGrid();
    });

    bulkEditCaptionBtn.addEventListener('click', async () => {
      if (selectedPhotoIds.size === 0) return;
      const text = prompt(`선택한 ${selectedPhotoIds.size.toLocaleString()}장의 사진에 공통으로 넣을 메모를 입력하세요:`);
      if (text === null) return;
      const trimmed = text.trim();
      const userBatch = [];
      for (const item of activeSlides) {
        if (!selectedPhotoIds.has(item.id)) continue;
        item.caption = trimmed;
        if (item.source === 'user') {
          const rec = await dbGet('photos', item.id);
          if (rec) {
            rec.caption = trimmed;
            userBatch.push(rec);
          }
        } else {
          if (!settings.staticMetaOverrides) settings.staticMetaOverrides = {};
          settings.staticMetaOverrides[item.id] = {
            date: item.date,
            location: item.location,
            caption: trimmed,
          };
        }
      }
      if (userBatch.length) await dbPutBatch('photos', userBatch);
      saveSettings();
      if (activeSlides[currentIndex]) renderCaption(activeSlides[currentIndex]);
      await reloadPhotos({ preserveCurrentSlide: true });
    });

    bulkDeleteBtn.addEventListener('click', async () => {
      if (selectedPhotoIds.size === 0) return;
      if (!confirm(`선택한 ${selectedPhotoIds.size.toLocaleString()}장의 사진을 삭제하시겠습니까?`)) return;
      const entries = activeSlides
        .map((item, idx) => ({ item, idx }))
        .filter(({ item }) => selectedPhotoIds.has(item.id));
      await deletePhotoEntries(entries);
    });

    photoSearchInput.addEventListener('input', () => {
      photoSearchQuery = photoSearchInput.value;
      currentGridPage = 1;
      renderPhotoGrid();
    });

    const applyShuffle = async (checked) => {
      settings.shuffle = checked;
      shuffleToggle.checked = checked;
      settingsShuffleToggle.checked = checked;
      saveSettings();
      await reloadPhotos();
      if (activeSlides.length > 0) showSlide(0);
    };

    shuffleToggle.addEventListener('change', () => applyShuffle(shuffleToggle.checked));
    settingsShuffleToggle.addEventListener('change', () => applyShuffle(settingsShuffleToggle.checked));

    [inputTitle, inputYears, inputSubtitle].forEach((el) =>
      el.addEventListener('input', updateSettingsPreview)
    );
    showHeaderToggle.addEventListener('change', updateSettingsPreview);

    bgBrightnessSlider.addEventListener('input', () => {
      const pct = Number(bgBrightnessSlider.value);
      settings.bgBrightness = pct / 100;
      bgBrightnessValue.textContent = `${pct}%`;
      document.documentElement.style.setProperty('--bg-brightness', String(settings.bgBrightness));
    });
    bgBrightnessSlider.addEventListener('change', () => saveSettings());

    showMetaToggle.addEventListener('change', () => {
      settings.showMeta = showMetaToggle.checked;
      saveSettings();
      if (activeSlides[currentIndex]) renderCaption(activeSlides[currentIndex]);
    });

    restoreStaticBtn.addEventListener('click', async () => {
      settings.hiddenStaticIds = [];
      saveSettings();
      await reloadPhotos({ preserveCurrentSlide: true });
      if (activeSlides.length > 0) showSlide(currentIndex);
    });

    clearUserPhotosBtn.addEventListener('click', async () => {
      if (!confirm(`추가한 사진 ${userPhotoMeta.length.toLocaleString()}장을 모두 삭제하시겠습니까?`)) {
        return;
      }
      await dbClear('photos');
      for (const url of slideUrlCache.values()) {
        URL.revokeObjectURL(url);
      }
      slideUrlCache.clear();
      currentGridPage = 1;
      await reloadPhotos();
      if (activeSlides.length > 0) showSlide(0);
    });

    settingsForm.addEventListener('submit', (e) => {
      e.preventDefault();
      settings.title = inputTitle.value.trim();
      settings.years = inputYears.value.trim();
      settings.subtitle = inputSubtitle.value.trim();
      settings.showHeader = showHeaderToggle.checked;
      settings.kenBurns = kenBurnsToggle.checked;
      settings.showMeta = showMetaToggle.checked;
      saveSettings();
      applySettingsToUI();
      settingsSavedMsg.classList.remove('hidden');
      setTimeout(() => settingsSavedMsg.classList.add('hidden'), 2200);
    });

    resetSettingsBtn.addEventListener('click', async () => {
      if (!confirm('추모 문구와 연출 설정을 기본값으로 되돌리시겠습니까? (사진 목록은 유지됩니다)')) {
        return;
      }
      const preservedHidden = settings.hiddenStaticIds || [];
      const preservedOverrides = settings.staticMetaOverrides || {};
      settings = {
        ...defaultSettings,
        hiddenStaticIds: preservedHidden,
        staticMetaOverrides: preservedOverrides,
      };
      saveSettings();
      applySettingsToUI();
      await reloadPhotos({ preserveCurrentSlide: true });
      if (activeSlides.length > 0) showSlide(currentIndex);
    });

    selectBgmBtn.addEventListener('click', () => bgmFileInput.click());
    bgmFileInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      await dbPut('assets', { key: 'customBgm', name: file.name, blob: file });
      e.target.value = '';
      await loadBgm();
    });

    resetBgmBtn.addEventListener('click', async () => {
      await dbDelete('assets', 'customBgm');
      await loadBgm();
    });

    exportManifestBtn.addEventListener('click', exportManifestJs);

    // Drag & drop on stage (supports multiple files & folders)
    let dragCounter = 0;
    window.addEventListener('dragenter', (e) => {
      if (e.dataTransfer?.types?.includes('Files')) {
        dragCounter++;
        dropOverlay.classList.remove('hidden');
      }
    });
    window.addEventListener('dragleave', () => {
      dragCounter = Math.max(0, dragCounter - 1);
      if (dragCounter === 0) dropOverlay.classList.add('hidden');
    });
    window.addEventListener('dragover', (e) => e.preventDefault());
    window.addEventListener('drop', async (e) => {
      e.preventDefault();
      dragCounter = 0;
      dropOverlay.classList.add('hidden');
      const files = await extractFilesFromDataTransfer(e.dataTransfer);
      if (files.length) {
        addPhotoFiles(files);
      }
    });

    modalUploadZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      modalUploadZone.classList.add('drag-over');
    });
    modalUploadZone.addEventListener('dragleave', () => {
      modalUploadZone.classList.remove('drag-over');
    });
    modalUploadZone.addEventListener('drop', () => {
      modalUploadZone.classList.remove('drag-over');
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && isPlaying && activeSlides.length > 0) {
        requestWakeLock();
      }
    });

    // Touch swipe navigation for mobile/tablet
    let touchStartX = 0;
    let touchStartY = 0;
    stage.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length !== 1) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      },
      { passive: true }
    );
    stage.addEventListener(
      'touchend',
      (e) => {
        if (e.changedTouches.length !== 1 || !manageModal.classList.contains('hidden')) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          showSlide(dx < 0 ? currentIndex + 1 : currentIndex - 1);
        }
      },
      { passive: true }
    );

    const syncViewportHeight = () => {
      const h = window.visualViewport ? window.visualViewport.height : window.innerHeight;
      document.documentElement.style.setProperty('--app-height', `${Math.round(h)}px`);
    };
    syncViewportHeight();
    window.addEventListener('resize', syncViewportHeight, { passive: true });
    window.visualViewport?.addEventListener('resize', syncViewportHeight, { passive: true });
    window.visualViewport?.addEventListener('scroll', syncViewportHeight, { passive: true });

    ['mousemove', 'mousedown', 'touchstart', 'keydown'].forEach((evt) => {
      window.addEventListener(evt, wakeControls, { passive: true });
    });

    window.addEventListener('keydown', (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        if (e.key === 'Escape') closeModal();
        return;
      }
      if (e.key === 'Escape' && !manageModal.classList.contains('hidden')) {
        closeModal();
        return;
      }
      if (!manageModal.classList.contains('hidden')) return;

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlayback();
      } else if (e.key === 'ArrowRight') {
        showSlide(currentIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        showSlide(currentIndex - 1);
      } else if (e.key === 'f' || e.key === 'F') {
        fullscreenBtn.click();
      } else if (e.key === 'a' || e.key === 'A') {
        toggleMute();
      } else if (e.key === 'm' || e.key === 'M') {
        openModal('photosTab');
      }
    });
  }

  // --- Bootstrap ---
  async function init() {
    applySettingsToUI();
    bindEvents();
    db = await openDB();
    await loadBgm();
    await reloadPhotos();
    if (activeSlides.length > 0) {
      showSlide(0);
      startPlayback();
    }
    wakeControls();
  }

  init().catch((err) => console.error('Initialization failed:', err));
})();
