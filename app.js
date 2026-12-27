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
  const IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif|avif|bmp|heic|heif)$/i;
  const VIDEO_EXT_RE = /\.(mp4|mov|m4v|webm|ogv|mkv|3gp|avi)$/i;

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
  const modalUploadResult = document.getElementById('modalUploadResult');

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
  const slideThumbUrlCache = new Map(); // id -> poster thumb objectUrl (for videos)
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
            mediaType: v.mediaType || 'image',
            duration: Number(v.duration) || 0,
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

  // --- Image & Video Processing ---
  function isImageFile(file) {
    if (!file) return false;
    if (file.type && file.type.startsWith('image/')) return true;
    return IMAGE_EXT_RE.test(file.name || '');
  }

  function isVideoFile(file) {
    if (!file) return false;
    if (file.type && file.type.startsWith('video/')) return true;
    return VIDEO_EXT_RE.test(file.name || '');
  }

  function isMediaFile(file) {
    return isImageFile(file) || isVideoFile(file);
  }

  function formatDurationLabel(seconds) {
    const total = Math.max(0, Math.round(Number(seconds) || 0));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    if (h > 0) {
      return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${m}:${String(s).padStart(2, '0')}`;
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

  function createVideoFallbackThumb() {
    return new Promise((resolve) => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 320;
        canvas.height = 180;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#18181d';
        ctx.fillRect(0, 0, 320, 180);
        ctx.fillStyle = 'rgba(201, 169, 110, 0.85)';
        ctx.beginPath();
        ctx.moveTo(142, 66);
        ctx.lineTo(142, 114);
        ctx.lineTo(186, 90);
        ctx.closePath();
        ctx.fill();
        canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.75);
      } catch {
        resolve(null);
      }
    });
  }

  function processVideoForStorage(file) {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const vid = document.createElement('video');
      vid.muted = true;
      vid.playsInline = true;
      vid.preload = 'metadata';

      let settled = false;
      const finish = async (duration, thumbBlob) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        vid.onloadedmetadata = null;
        vid.onseeked = null;
        vid.onerror = null;
        vid.removeAttribute('src');
        vid.load();
        URL.revokeObjectURL(url);
        const finalThumb = thumbBlob || (await createVideoFallbackThumb());
        resolve({
          blob: file,
          thumbBlob: finalThumb,
          duration: Number.isFinite(duration) && duration > 0 ? duration : 0,
        });
      };

      const timer = setTimeout(() => {
        finish(vid.duration, null);
      }, 6000);

      vid.onloadedmetadata = () => {
        const dur = Number.isFinite(vid.duration) ? vid.duration : 0;
        if (dur > 0.2) {
          try {
            vid.currentTime = Math.min(0.5, dur * 0.15);
            return;
          } catch {
            // Fall through
          }
        }
        if (vid.videoWidth > 0 && vid.videoHeight > 0) {
          drawScaledToBlob(vid, vid.videoWidth, vid.videoHeight, 320, 0.75)
            .then((tb) => finish(dur, tb))
            .catch(() => finish(dur, null));
        } else {
          finish(dur, null);
        }
      };

      vid.onseeked = () => {
        const dur = Number.isFinite(vid.duration) ? vid.duration : 0;
        if (vid.videoWidth > 0 && vid.videoHeight > 0) {
          drawScaledToBlob(vid, vid.videoWidth, vid.videoHeight, 320, 0.75)
            .then((tb) => finish(dur, tb))
            .catch(() => finish(dur, null));
        } else {
          finish(dur, null);
        }
      };

      vid.onerror = () => finish(0, null);
      vid.src = url;
    });
  }

  function parseVideoContainerMeta(buffer) {
    const view = new DataView(buffer);
    const bytes = new Uint8Array(buffer);
    const len = bytes.length;
    let date = '';
    let gps = null;

    for (let i = 4; i + 16 < len; i++) {
      // 'mvhd' box: [size(4)][mvhd][ver(1)][flags(3)][creation_time(4 or 8)]
      if (
        !date &&
        bytes[i] === 0x6d &&
        bytes[i + 1] === 0x76 &&
        bytes[i + 2] === 0x68 &&
        bytes[i + 3] === 0x64
      ) {
        const ver = bytes[i + 4];
        let macSec = 0;
        if (ver === 0 && i + 12 <= len) {
          macSec = view.getUint32(i + 8, false);
        } else if (ver === 1 && i + 16 <= len) {
          macSec = view.getUint32(i + 8, false) * 4294967296 + view.getUint32(i + 12, false);
        }
        // Mac epoch (1904-01-01) -> Unix epoch (1970-01-01) offset: 2082844800s
        const unixSec = macSec - 2082844800;
        if (unixSec > 0 && unixSec < 4102444800) {
          const d = new Date(unixSec * 1000);
          const y = d.getFullYear();
          const mo = d.getMonth() + 1;
          const day = d.getDate();
          if (y >= 1990 && y <= 2100) {
            date = `${y}년 ${mo}월 ${day}일`;
          }
        }
      }

      // QuickTime '©xyz' GPS atom: [size(4)][0xA9 'x' 'y' 'z'][strLen(2)][lang(2)][ISO6709]
      if (
        !gps &&
        bytes[i] === 0xa9 &&
        bytes[i + 1] === 0x78 &&
        bytes[i + 2] === 0x79 &&
        bytes[i + 3] === 0x7a &&
        i + 8 < len
      ) {
        const strLen = view.getUint16(i + 4, false);
        const start = i + 8;
        if (strLen > 4 && strLen < 80 && start + strLen <= len) {
          let iso = '';
          for (let k = start; k < start + strLen; k++) {
            iso += String.fromCharCode(bytes[k]);
          }
          const m = iso.match(/([+-]\d+(?:\.\d+)?)([+-]\d+(?:\.\d+)?)/);
          if (m) {
            const lat = Number(m[1]);
            const lon = Number(m[2]);
            if (isValidGps(lat, lon)) {
              gps = { lat, lon };
            }
          }
        }
      }

      if (date && gps) break;
    }

    return { date, gps };
  }

  async function extractVideoMeta(file) {
    try {
      const chunk = 512 * 1024;
      let parsed = { date: '', gps: null };
      if (file.size <= chunk * 2) {
        const buf = await file.arrayBuffer();
        parsed = parseVideoContainerMeta(buf);
      } else {
        const [headBuf, tailBuf] = await Promise.all([
          file.slice(0, chunk).arrayBuffer(),
          file.slice(file.size - chunk, file.size).arrayBuffer(),
        ]);
        const headMeta = parseVideoContainerMeta(headBuf);
        const tailMeta = parseVideoContainerMeta(tailBuf);
        parsed = {
          date: headMeta.date || tailMeta.date || '',
          gps: headMeta.gps || tailMeta.gps || null,
        };
      }
      const date = parsed.date || extractDateFromFilename(file.name);
      const location = parsed.gps ? approximateRegionFromGps(parsed.gps.lat, parsed.gps.lon) : '';
      return { date, gps: parsed.gps, location };
    } catch {
      return {
        date: extractDateFromFilename(file?.name),
        gps: null,
        location: '',
      };
    }
  }

  // --- EXIF & Location Helpers ---
  const OFFLINE_REGIONS = [
    // 대한민국 주요 지역
    { name: '서울', lat: 37.5665, lon: 126.978, r: 0.2 },
    { name: '인천', lat: 37.4563, lon: 126.7052, r: 0.24 },
    { name: '고양 · 파주', lat: 37.71, lon: 126.78, r: 0.26 },
    { name: '의정부 · 경기 북부', lat: 37.82, lon: 127.12, r: 0.32 },
    { name: '가평 · 양평', lat: 37.65, lon: 127.5, r: 0.3 },
    { name: '성남 · 용인', lat: 37.34, lon: 127.15, r: 0.24 },
    { name: '수원 · 화성', lat: 37.24, lon: 126.98, r: 0.26 },
    { name: '평택 · 안성', lat: 37.0, lon: 127.12, r: 0.28 },
    { name: '춘천 · 강원 영서', lat: 37.8813, lon: 127.7298, r: 0.45 },
    { name: '원주 · 횡성', lat: 37.38, lon: 127.95, r: 0.4 },
    { name: '속초 · 양양', lat: 38.18, lon: 128.58, r: 0.38 },
    { name: '강릉 · 동해안', lat: 37.7519, lon: 128.8761, r: 0.48 },
    { name: '대전 · 세종', lat: 36.38, lon: 127.36, r: 0.34 },
    { name: '청주 · 충북', lat: 36.6424, lon: 127.489, r: 0.42 },
    { name: '충주 · 제천', lat: 37.05, lon: 128.02, r: 0.42 },
    { name: '천안 · 충남', lat: 36.75, lon: 126.95, r: 0.55 },
    { name: '전주 · 전북', lat: 35.8242, lon: 127.148, r: 0.55 },
    { name: '광주 · 전남', lat: 35.1595, lon: 126.8526, r: 0.52 },
    { name: '목포 · 신안', lat: 34.81, lon: 126.39, r: 0.45 },
    { name: '여수 · 순천', lat: 34.85, lon: 127.6, r: 0.45 },
    { name: '안동 · 경북 북부', lat: 36.57, lon: 128.73, r: 0.5 },
    { name: '대구 · 경북', lat: 35.8714, lon: 128.6014, r: 0.5 },
    { name: '포항 · 경주', lat: 35.95, lon: 129.3, r: 0.45 },
    { name: '부산', lat: 35.1796, lon: 129.0756, r: 0.28 },
    { name: '울산', lat: 35.5384, lon: 129.3114, r: 0.28 },
    { name: '창원 · 경남', lat: 35.228, lon: 128.6811, r: 0.42 },
    { name: '진주 · 남해안', lat: 35.02, lon: 128.2, r: 0.45 },
    { name: '제주', lat: 33.38, lon: 126.55, r: 0.5 },
    // 주요 해외 여행지
    { name: '일본 도쿄', lat: 35.68, lon: 139.77, r: 0.8 },
    { name: '일본 오사카 · 교토', lat: 34.78, lon: 135.55, r: 0.8 },
    { name: '일본 후쿠오카', lat: 33.59, lon: 130.4, r: 0.7 },
    { name: '일본 삿포로', lat: 43.06, lon: 141.35, r: 0.9 },
    { name: '일본 오키나와', lat: 26.33, lon: 127.8, r: 0.8 },
    { name: '대만', lat: 23.7, lon: 121.0, r: 2.2 },
    { name: '홍콩 · 마카오', lat: 22.3, lon: 114.1, r: 0.7 },
    { name: '싱가포르', lat: 1.35, lon: 103.82, r: 0.5 },
    { name: '괌 · 사이판', lat: 14.3, lon: 145.2, r: 1.8 },
    { name: '하와이', lat: 20.8, lon: -156.8, r: 2.5 },
  ];

  const KR_REGION_SHORT = {
    서울특별시: '서울',
    부산광역시: '부산',
    대구광역시: '대구',
    인천광역시: '인천',
    광주광역시: '광주',
    대전광역시: '대전',
    울산광역시: '울산',
    세종특별자치시: '세종',
    경기도: '경기',
    강원특별자치도: '강원',
    강원도: '강원',
    충청북도: '충북',
    충청남도: '충남',
    전북특별자치도: '전북',
    전라북도: '전북',
    전라남도: '전남',
    경상북도: '경북',
    경상남도: '경남',
    제주특별자치도: '제주',
    제주도: '제주',
  };

  const geocodeCache = new Map(); // "lat,lon" (2 decimals) -> place string
  const geocodeFailedKeys = new Set();
  let lastGeocodeAt = 0;
  let geocodeWorkerActive = false;

  function gpsClusterKey(gps) {
    return `${gps.lat.toFixed(2)},${gps.lon.toFixed(2)}`;
  }

  function shortenKrRegion(name) {
    if (!name) return '';
    return KR_REGION_SHORT[name.trim()] || name.trim();
  }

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
    if (lat >= 18 && lat <= 54 && lon >= 73 && lon <= 135) return '중국';
    if (lat >= 8 && lat <= 23.5 && lon >= 102 && lon <= 110) return '베트남';
    if (lat >= 5.5 && lat <= 20.5 && lon >= 97 && lon <= 106) return '태국';
    if (lat >= 4.5 && lat <= 21 && lon >= 116 && lon <= 127) return '필리핀';
    if (lat >= -11 && lat <= 6 && lon >= 95 && lon <= 141) return '인도네시아';
    if (lat >= -44 && lat <= -10 && lon >= 112 && lon <= 154) return '호주';
    if (lat >= -47 && lat <= -34 && lon >= 166 && lon <= 179) return '뉴질랜드';
    if (lat >= 42 && lat <= 70 && lon >= -141 && lon <= -52) return '캐나다';
    if (lat >= 24 && lat <= 50 && lon >= -125 && lon <= -66) return '미국';
    if (lat >= 49.5 && lat <= 61 && lon >= -8.5 && lon <= 2) return '영국';
    if (lat >= 35 && lat <= 71 && lon >= -10 && lon <= 40) return '유럽';
    return '해외';
  }

  function formatNominatimPlace(data) {
    const addr = data?.address || {};
    const cc = (addr.country_code || '').toLowerCase();
    if (cc === 'kr') {
      const prov = shortenKrRegion(addr.province || addr.state || '');
      const city = shortenKrRegion(addr.city || addr.town || addr.county || '');
      const district = (addr.borough || addr.city_district || addr.suburb || addr.village || '').trim();
      const rawParts = [prov, city, district].filter(Boolean);
      const unique = rawParts.filter((p, idx) => idx === 0 || p !== rawParts[idx - 1]);
      return unique.slice(0, 2).join(' ');
    }
    const country = (addr.country || '').trim();
    const city = (addr.city || addr.town || addr.county || addr.state || addr.province || '').trim();
    const district = (addr.borough || addr.suburb || addr.village || '').trim();
    const rawParts = [country, city, district].filter(Boolean);
    const unique = rawParts.filter((p, idx) => idx === 0 || p !== rawParts[idx - 1]);
    return unique.slice(0, 2).join(' ');
  }

  async function applyResolvedPlaceToCluster(key, place) {
    const updatedUserIds = [];
    let currentUpdated = false;

    for (const slide of activeSlides) {
      if (slide.source === 'user' && slide.gps && !slide.locationResolved && gpsClusterKey(slide.gps) === key) {
        slide.location = place;
        slide.locationResolved = true;
        updatedUserIds.push(slide.id);
        if (activeSlides[currentIndex] && activeSlides[currentIndex].id === slide.id) {
          currentUpdated = true;
        }
      }
    }

    for (const meta of userPhotoMeta) {
      if (meta.gps && !meta.locationResolved && gpsClusterKey(meta.gps) === key) {
        meta.location = place;
        meta.locationResolved = true;
      }
    }

    if (updatedUserIds.length) {
      const records = [];
      for (const id of updatedUserIds) {
        const record = await dbGet('photos', id);
        if (record && !record.locationResolved) {
          record.location = place;
          record.locationResolved = true;
          records.push(record);
        }
      }
      if (records.length) {
        await dbPutBatch('photos', records);
      }
    }

    if (currentUpdated && activeSlides[currentIndex]) {
      renderCaption(activeSlides[currentIndex]);
    }

    if (
      updatedUserIds.length &&
      !manageModal.classList.contains('hidden') &&
      !(manageModal.contains(document.activeElement) && document.activeElement?.tagName === 'INPUT')
    ) {
      renderPhotoGrid();
    }
  }

  async function fetchPlaceNameOnline(gps) {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      gps.lat
    )}&lon=${encodeURIComponent(gps.lon)}&zoom=12&accept-language=ko`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) return null;
    const data = await res.json();
    const place = formatNominatimPlace(data);
    return place || null;
  }

  async function runLocationResolutionQueue(priorityGps = null) {
    if (geocodeWorkerActive || !navigator.onLine) return;
    geocodeWorkerActive = true;
    try {
      while (navigator.onLine) {
        // Pick next unresolved GPS cluster (prioritizing active slide if requested)
        let targetGps = null;
        if (priorityGps) {
          const pKey = gpsClusterKey(priorityGps);
          if (!geocodeFailedKeys.has(pKey)) {
            const hasUnresolved = activeSlides.some(
              (s) => s.source === 'user' && s.gps && !s.locationResolved && gpsClusterKey(s.gps) === pKey
            );
            if (hasUnresolved) targetGps = priorityGps;
          }
          priorityGps = null;
        }
        if (!targetGps) {
          const nextSlide = activeSlides.find(
            (s) => s.source === 'user' && s.gps && !s.locationResolved && !geocodeFailedKeys.has(gpsClusterKey(s.gps))
          );
          if (!nextSlide) break;
          targetGps = nextSlide.gps;
        }

        const key = gpsClusterKey(targetGps);
        let place = geocodeCache.get(key);
        if (place === undefined) {
          const waitMs = Math.max(0, 1250 - (Date.now() - lastGeocodeAt));
          if (waitMs > 0) {
            await new Promise((r) => setTimeout(r, waitMs));
          }
          if (!navigator.onLine) break;
          lastGeocodeAt = Date.now();
          try {
            place = await fetchPlaceNameOnline(targetGps);
            if (place) {
              geocodeCache.set(key, place);
            } else {
              geocodeFailedKeys.add(key);
              continue;
            }
          } catch {
            geocodeFailedKeys.add(key);
            continue;
          }
        }

        await applyResolvedPlaceToCluster(key, place);
      }
    } finally {
      geocodeWorkerActive = false;
    }
  }

  async function resolvePlaceNameOnline(item) {
    if (!item || !item.gps || item.locationResolved || !navigator.onLine) return;
    const key = gpsClusterKey(item.gps);
    const cached = geocodeCache.get(key);
    if (cached) {
      await applyResolvedPlaceToCluster(key, cached);
      return;
    }
    runLocationResolutionQueue(item.gps).catch(() => {});
  }

  function formatExifDate(raw) {
    if (!raw || typeof raw !== 'string') return '';
    const m = raw.trim().match(/^(\d{4})[:\-/](\d{1,2})[:\-/](\d{1,2})/);
    if (!m) return '';
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    if (y < 1900 || y > 2100 || mo < 1 || mo > 12 || d < 1 || d > 31) return '';
    return `${y}년 ${mo}월 ${d}일`;
  }

  function extractDateFromFilename(filename) {
    if (!filename || typeof filename !== 'string') return '';
    // Match patterns like 20230514_152310, IMG_20230514, KakaoTalk_20230514, 2023-05-14
    const m = filename.match(/(?:^|[^0-9])((?:19|20)\d{2})[-_.]?(0[1-9]|1[0-2])[-_.]?(0[1-9]|[12]\d|3[01])(?:[^0-9]|$)/);
    if (!m) return '';
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    if (y < 1950 || y > 2035) return '';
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

  function readRational(view, offset, littleEndian, signed = false) {
    if (offset < 0 || offset + 8 > view.byteLength) return NaN;
    const num = signed ? view.getInt32(offset, littleEndian) : view.getUint32(offset, littleEndian);
    const den = signed ? view.getInt32(offset + 4, littleEndian) : view.getUint32(offset + 4, littleEndian);
    if (den === 0) return num === 0 ? 0 : NaN;
    return num / den;
  }

  function isValidGps(lat, lon) {
    return (
      Number.isFinite(lat) &&
      Number.isFinite(lon) &&
      Math.abs(lat) <= 90 &&
      Math.abs(lon) <= 180 &&
      (Math.abs(lat) > 0.0001 || Math.abs(lon) > 0.0001)
    );
  }

  const TIFF_TYPE_SIZES = {
    1: 1, // BYTE
    2: 1, // ASCII
    3: 2, // SHORT
    4: 4, // LONG
    5: 8, // RATIONAL
    6: 1, // SBYTE
    7: 1, // UNDEFINED
    8: 2, // SSHORT
    9: 4, // SLONG
    10: 8, // SRATIONAL
    11: 4, // FLOAT
    12: 8, // DOUBLE
    13: 4, // IFD
  };

  function parseTiffExif(view, tiffStart) {
    if (tiffStart < 0 || tiffStart + 8 > view.byteLength) {
      return { date: '', gps: null };
    }

    const endianTag = view.getUint16(tiffStart, false);
    const le = endianTag === 0x4949;
    if (!le && endianTag !== 0x4d4d) return { date: '', gps: null };
    if (view.getUint16(tiffStart + 2, le) !== 0x002a) return { date: '', gps: null };

    const firstIfdOffset = view.getUint32(tiffStart + 4, le);
    let exifIfdOffset = 0;
    let gpsIfdOffset = 0;
    let rawDate = '';
    let gpsDateStamp = '';

    function readIfd(relOffset, onEntry) {
      const dirStart = tiffStart + relOffset;
      if (relOffset < 0 || dirStart + 2 > view.byteLength) return;
      const count = view.getUint16(dirStart, le);
      if (count > 512) return;
      for (let i = 0; i < count; i++) {
        const entry = dirStart + 2 + i * 12;
        if (entry + 12 > view.byteLength) break;
        const tag = view.getUint16(entry, le);
        const type = view.getUint16(entry + 2, le);
        const valCount = view.getUint32(entry + 4, le);
        const valOffsetField = entry + 8;
        const typeSize = TIFF_TYPE_SIZES[type] || 1;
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

      const readGpsCoordArray = (type, valCount, dataOffset) => {
        if (type !== 5 && type !== 10) return null;
        const signed = type === 10;
        const n = Math.min(valCount, 3);
        if (n < 1) return null;
        const arr = [];
        for (let i = 0; i < n; i++) {
          arr.push(readRational(view, dataOffset + i * 8, le, signed));
        }
        while (arr.length < 3) arr.push(0);
        return arr;
      };

      readIfd(gpsIfdOffset, (tag, type, valCount, dataOffset) => {
        if (tag === 0x0001 && type === 2) {
          latRef = readAscii(view, dataOffset, valCount).trim().toUpperCase() || 'N';
        } else if (tag === 0x0003 && type === 2) {
          lonRef = readAscii(view, dataOffset, valCount).trim().toUpperCase() || 'E';
        } else if (tag === 0x0002) {
          latDms = readGpsCoordArray(type, valCount, dataOffset);
        } else if (tag === 0x0004) {
          lonDms = readGpsCoordArray(type, valCount, dataOffset);
        } else if (tag === 0x001d && type === 2 && !gpsDateStamp) {
          gpsDateStamp = readAscii(view, dataOffset, valCount);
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
        if (latRef.startsWith('S') && lat > 0) lat = -lat;
        if (lonRef.startsWith('W') && lon > 0) lon = -lon;
        if (isValidGps(lat, lon)) {
          gps = { lat, lon };
        }
      }
    }

    return { date: formatExifDate(rawDate) || formatExifDate(gpsDateStamp), gps };
  }

  function parseXmpCoordinate(raw) {
    if (!raw) return NaN;
    const s = raw.trim().toUpperCase();
    const dirMatch = s.match(/([NSEW])$/);
    const dir = dirMatch ? dirMatch[1] : '';
    const body = dir ? s.slice(0, -1).trim() : s;
    const parts = body.split(',').map((p) => Number(p.trim()));
    if (!parts.length || parts.some((n) => !Number.isFinite(n))) return NaN;
    let val = 0;
    if (parts.length === 1) val = parts[0];
    else if (parts.length === 2) val = Math.abs(parts[0]) + parts[1] / 60;
    else val = Math.abs(parts[0]) + parts[1] / 60 + parts[2] / 3600;
    if (parts[0] < 0) val = -Math.abs(val);
    if ((dir === 'S' || dir === 'W') && val > 0) val = -val;
    return val;
  }

  function parseXmpText(xmp) {
    if (!xmp || typeof xmp !== 'string') return { date: '', gps: null };
    const grab = (tag) => {
      const attrRe = new RegExp(`${tag}\\s*=\\s*["']([^"']+)["']`, 'i');
      const m1 = xmp.match(attrRe);
      if (m1) return m1[1];
      const elRe = new RegExp(`<${tag}[^>]*>([^<]+)</${tag}>`, 'i');
      const m2 = xmp.match(elRe);
      return m2 ? m2[1] : '';
    };

    const latRaw = grab('exif:GPSLatitude');
    const lonRaw = grab('exif:GPSLongitude');
    let gps = null;
    if (latRaw && lonRaw) {
      const lat = parseXmpCoordinate(latRaw);
      const lon = parseXmpCoordinate(lonRaw);
      if (isValidGps(lat, lon)) gps = { lat, lon };
    }

    const rawDate =
      grab('exif:DateTimeOriginal') ||
      grab('photoshop:DateCreated') ||
      grab('xmp:CreateDate');
    return { date: formatExifDate(rawDate), gps };
  }

  function decodeBytesUtf8(view, start, length) {
    const end = Math.min(view.byteLength, start + length);
    if (end <= start) return '';
    const slice = new Uint8Array(view.buffer, view.byteOffset + start, end - start);
    if (typeof TextDecoder !== 'undefined') {
      return new TextDecoder('utf-8', { fatal: false }).decode(slice);
    }
    return readAscii(view, start, end - start);
  }

  function mergeMeta(base, extra) {
    return {
      date: base.date || extra.date || '',
      gps: base.gps || extra.gps || null,
    };
  }

  function parseJpegMeta(view) {
    let result = { date: '', gps: null };
    let offset = 2;
    const len = view.byteLength;

    while (offset + 2 <= len) {
      // Skip optional 0xFF fill bytes before marker
      if (view.getUint8(offset) !== 0xff) break;
      while (offset < len && view.getUint8(offset) === 0xff) offset++;
      if (offset >= len) break;

      const markerByte = view.getUint8(offset);
      offset++;

      // End of headers / image
      if (markerByte === 0xda || markerByte === 0xd9) break;
      // Standalone markers without a length field
      if (markerByte === 0x00 || markerByte === 0x01 || (markerByte >= 0xd0 && markerByte <= 0xd8)) {
        continue;
      }
      if (offset + 2 > len) break;

      const segLen = view.getUint16(offset, false);
      if (segLen < 2) break;
      const payloadStart = offset + 2;
      const payloadLen = segLen - 2;

      if (markerByte === 0xe1 && payloadStart + 6 <= len) {
        const header = readAscii(view, payloadStart, 6);
        if (header === 'Exif') {
          result = mergeMeta(result, parseTiffExif(view, payloadStart + 6));
        } else if (
          payloadLen > 29 &&
          readAscii(view, payloadStart, 29) === 'http://ns.adobe.com/xap/1.0/'
        ) {
          const xmp = decodeBytesUtf8(view, payloadStart + 29, payloadLen - 29);
          result = mergeMeta(result, parseXmpText(xmp));
        }
        if (result.date && result.gps) break;
      }

      offset += segLen;
    }

    return result;
  }

  function readUintBE(view, offset, byteCount) {
    if (byteCount === 0) return 0;
    if (offset + byteCount > view.byteLength) return NaN;
    let val = 0;
    for (let i = 0; i < byteCount; i++) {
      val = val * 256 + view.getUint8(offset + i);
    }
    return val;
  }

  function parseHeifMeta(view) {
    let result = { date: '', gps: null };
    const len = view.byteLength;

    function walkBoxes(start, end, onBox) {
      let pos = start;
      while (pos + 8 <= end) {
        let boxSize = view.getUint32(pos, false);
        const boxType = readAscii(view, pos + 4, 4);
        let headerSize = 8;
        if (boxSize === 1) {
          if (pos + 16 > end) break;
          boxSize = readUintBE(view, pos + 8, 8);
          headerSize = 16;
        } else if (boxSize === 0) {
          boxSize = end - pos;
        }
        if (!Number.isFinite(boxSize) || boxSize < headerSize || pos + boxSize > end) break;
        onBox(boxType, pos + headerSize, pos + boxSize);
        pos += boxSize;
      }
    }

    let exifItemIds = new Set();
    let xmpItemIds = new Set();
    let idatStart = -1;
    const itemLocations = new Map(); // itemId -> { constructionMethod, baseOffset, extents: [{ offset, length }] }

    function parseMetaBox(metaContentStart, metaEnd) {
      // meta is a FullBox (4-byte version + flags)
      if (metaContentStart + 4 > metaEnd) return;
      walkBoxes(metaContentStart + 4, metaEnd, (type, contentStart, boxEnd) => {
        if (type === 'idat') {
          idatStart = contentStart;
        } else if (type === 'iinf') {
          if (contentStart + 6 > boxEnd) return;
          const version = view.getUint8(contentStart);
          const countSize = version === 0 ? 2 : 4;
          const entriesStart = contentStart + 4 + countSize;
          walkBoxes(entriesStart, boxEnd, (subType, subStart, subEnd) => {
            if (subType !== 'infe' || subStart + 8 > subEnd) return;
            const infeVer = view.getUint8(subStart);
            if (infeVer === 2 && subStart + 12 <= subEnd) {
              const itemId = view.getUint16(subStart + 4, false);
              const itemType = readAscii(view, subStart + 8, 4);
              if (itemType === 'Exif') exifItemIds.add(itemId);
              else if (itemType === 'mime') {
                const mimeText = readAscii(view, subStart + 12, Math.min(64, subEnd - (subStart + 12)));
                if (/rdf\+xml|xmp/i.test(mimeText)) xmpItemIds.add(itemId);
              }
            } else if (infeVer >= 3 && subStart + 14 <= subEnd) {
              const itemId = view.getUint32(subStart + 4, false);
              const itemType = readAscii(view, subStart + 10, 4);
              if (itemType === 'Exif') exifItemIds.add(itemId);
              else if (itemType === 'mime') {
                const mimeText = readAscii(view, subStart + 14, Math.min(64, subEnd - (subStart + 14)));
                if (/rdf\+xml|xmp/i.test(mimeText)) xmpItemIds.add(itemId);
              }
            }
          });
        } else if (type === 'iloc') {
          if (contentStart + 8 > boxEnd) return;
          const version = view.getUint8(contentStart);
          const b1 = view.getUint8(contentStart + 4);
          const b2 = view.getUint8(contentStart + 5);
          const offsetSize = (b1 >> 4) & 0x0f;
          const lengthSize = b1 & 0x0f;
          const baseOffsetSize = (b2 >> 4) & 0x0f;
          const indexSize = version === 1 || version === 2 ? b2 & 0x0f : 0;
          let pos = contentStart + 6;
          const itemCount =
            version < 2 ? view.getUint16(pos, false) : view.getUint32(pos, false);
          pos += version < 2 ? 2 : 4;

          for (let i = 0; i < itemCount && pos < boxEnd; i++) {
            const itemId = version < 2 ? view.getUint16(pos, false) : view.getUint32(pos, false);
            pos += version < 2 ? 2 : 4;
            let constructionMethod = 0;
            if (version === 1 || version === 2) {
              if (pos + 2 > boxEnd) break;
              constructionMethod = view.getUint16(pos, false) & 0x0f;
              pos += 2;
            }
            if (pos + 2 + baseOffsetSize + 2 > boxEnd) break;
            pos += 2; // data_reference_index
            const baseOffset = readUintBE(view, pos, baseOffsetSize);
            pos += baseOffsetSize;
            const extentCount = view.getUint16(pos, false);
            pos += 2;
            const extents = [];
            for (let e = 0; e < extentCount; e++) {
              if (pos + indexSize + offsetSize + lengthSize > boxEnd) break;
              pos += indexSize;
              const extOffset = readUintBE(view, pos, offsetSize);
              pos += offsetSize;
              const extLength = readUintBE(view, pos, lengthSize);
              pos += lengthSize;
              extents.push({ offset: extOffset, length: extLength });
            }
            itemLocations.set(itemId, { constructionMethod, baseOffset, extents });
          }
        }
      });
    }

    walkBoxes(0, len, (type, contentStart, boxEnd) => {
      if (type === 'meta') {
        parseMetaBox(contentStart, boxEnd);
      }
    });

    for (const id of exifItemIds) {
      const loc = itemLocations.get(id);
      if (!loc || !loc.extents.length) continue;
      const ext = loc.extents[0];
      const base = loc.constructionMethod === 1 && idatStart >= 0 ? idatStart + loc.baseOffset : loc.baseOffset;
      const payloadStart = base + ext.offset;
      if (payloadStart < 0 || payloadStart + 12 > len) continue;
      // HEIF Exif item starts with 4-byte unsigned big-endian offset to TIFF header
      const tiffRelOffset = view.getUint32(payloadStart, false);
      const tiffStart = payloadStart + 4 + tiffRelOffset;
      if (tiffStart + 8 <= len) {
        result = mergeMeta(result, parseTiffExif(view, tiffStart));
      }
      if (!result.gps && readAscii(view, payloadStart, 4) === 'Exif') {
        result = mergeMeta(result, parseTiffExif(view, payloadStart + 6));
      }
    }

    for (const id of xmpItemIds) {
      const loc = itemLocations.get(id);
      if (!loc || !loc.extents.length) continue;
      const ext = loc.extents[0];
      const base = loc.constructionMethod === 1 && idatStart >= 0 ? idatStart + loc.baseOffset : loc.baseOffset;
      const payloadStart = base + ext.offset;
      if (payloadStart >= 0 && ext.length > 0 && payloadStart + ext.length <= len) {
        const xmp = decodeBytesUtf8(view, payloadStart, ext.length);
        result = mergeMeta(result, parseXmpText(xmp));
      }
    }

    return result;
  }

  function parsePngMeta(view) {
    let result = { date: '', gps: null };
    let offset = 8;
    const len = view.byteLength;

    while (offset + 12 <= len) {
      const chunkLen = view.getUint32(offset, false);
      const chunkType = readAscii(view, offset + 4, 4);
      const dataStart = offset + 8;
      if (dataStart + chunkLen > len) break;

      if (chunkType === 'eXIf') {
        const hasPrefix = chunkLen >= 6 && readAscii(view, dataStart, 4) === 'Exif';
        result = mergeMeta(result, parseTiffExif(view, hasPrefix ? dataStart + 6 : dataStart));
      } else if ((chunkType === 'iTXt' || chunkType === 'tEXt') && chunkLen > 20) {
        const text = decodeBytesUtf8(view, dataStart, chunkLen);
        if (text.includes('XML:com.adobe.xmp') || text.includes('exif:GPSLatitude')) {
          result = mergeMeta(result, parseXmpText(text));
        }
      }

      offset += 12 + chunkLen;
      if (chunkType === 'IEND' || (result.date && result.gps)) break;
    }

    return result;
  }

  function parseWebpMeta(view) {
    let result = { date: '', gps: null };
    let offset = 12;
    const len = view.byteLength;

    while (offset + 8 <= len) {
      const fourCC = readAscii(view, offset, 4);
      const chunkSize = view.getUint32(offset + 4, true);
      const dataStart = offset + 8;
      if (dataStart + chunkSize > len) break;

      if (fourCC === 'EXIF') {
        const hasPrefix = chunkSize >= 6 && readAscii(view, dataStart, 4) === 'Exif';
        result = mergeMeta(result, parseTiffExif(view, hasPrefix ? dataStart + 6 : dataStart));
      } else if (fourCC === 'XMP ') {
        const xmp = decodeBytesUtf8(view, dataStart, chunkSize);
        result = mergeMeta(result, parseXmpText(xmp));
      }

      offset += 8 + chunkSize + (chunkSize & 1);
      if (result.date && result.gps) break;
    }

    return result;
  }

  function scanExifFallback(view) {
    let result = { date: '', gps: null };
    const bytes = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
    const limit = bytes.length - 14;
    for (let i = 0; i < limit; i++) {
      if (
        bytes[i] === 0x45 && // E
        bytes[i + 1] === 0x78 && // x
        bytes[i + 2] === 0x69 && // i
        bytes[i + 3] === 0x66 && // f
        bytes[i + 4] === 0x00 &&
        bytes[i + 5] === 0x00
      ) {
        const parsed = parseTiffExif(view, i + 6);
        result = mergeMeta(result, parsed);
        if (result.gps) return result;
      }
    }
    return result;
  }

  function parseExifFromBuffer(buffer) {
    const view = new DataView(buffer);
    if (view.byteLength < 12) {
      return { date: '', gps: null };
    }

    let result = { date: '', gps: null };
    const magic2 = view.getUint16(0, false);

    if (magic2 === 0xffd8) {
      // JPEG
      result = parseJpegMeta(view);
    } else if (readAscii(view, 4, 4) === 'ftyp') {
      // HEIC / HEIF / AVIF (ISO BMFF)
      result = parseHeifMeta(view);
    } else if (
      view.getUint32(0, false) === 0x89504e47 &&
      view.getUint32(4, false) === 0x0d0a1a0a
    ) {
      // PNG
      result = parsePngMeta(view);
    } else if (
      readAscii(view, 0, 4) === 'RIFF' &&
      readAscii(view, 8, 4) === 'WEBP'
    ) {
      // WebP
      result = parseWebpMeta(view);
    } else if (magic2 === 0x4949 || magic2 === 0x4d4d) {
      // Raw TIFF
      result = parseTiffExif(view, 0);
    }

    if (!result.gps) {
      result = mergeMeta(result, scanExifFallback(view));
    }

    return result;
  }

  async function extractExifMeta(file) {
    try {
      // Read full file for normal photos (<= 50MB) so EXIF/XMP at any offset (e.g. WebP, HEIC, large JPEG) is never truncated
      const maxFullRead = 50 * 1024 * 1024;
      const source = file.size <= maxFullRead ? file : file.slice(0, 2 * 1024 * 1024);
      const buffer = await source.arrayBuffer();
      const parsed = parseExifFromBuffer(buffer);
      const date = parsed.date || extractDateFromFilename(file.name);
      const location = parsed.gps ? approximateRegionFromGps(parsed.gps.lat, parsed.gps.lon) : '';
      return {
        date,
        gps: parsed.gps,
        location,
      };
    } catch {
      return {
        date: extractDateFromFilename(file?.name),
        gps: null,
        location: '',
      };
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
    const rawFiles = Array.from(fileList).filter(isMediaFile);
    if (!rawFiles.length) return;
    if (isUploading) {
      alert('현재 미디어 업로드가 진행 중입니다. 완료 후 다시 추가해 주세요.');
      return;
    }

    // Deduplicate against already stored media and within this upload batch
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
      alert(`선택한 ${skippedDupes.toLocaleString()}개 파일은 이미 등록되어 있습니다.`);
      return;
    }

    isUploading = true;
    let wasEmpty = activeSlides.length === 0;
    const total = files.length;
    let processed = 0;
    let photoCount = 0;
    let videoCount = 0;
    let dateCount = 0;
    let gpsCount = 0;
    let batch = [];
    let quotaHit = false;
    let uploadError = false;

    if (modalUploadResult) {
      modalUploadResult.classList.add('hidden');
      modalUploadResult.classList.remove('is-warn');
    }
    updateUploadProgressUI(0, total, true);

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const isVideo = isVideoFile(file);
        const [exifMeta, mediaResult] = await Promise.all([
          isVideo ? extractVideoMeta(file) : extractExifMeta(file),
          isVideo ? processVideoForStorage(file) : processImageForStorage(file),
        ]);
        if (isVideo) videoCount++;
        else photoCount++;
        if (exifMeta.date) dateCount++;
        if (exifMeta.gps) gpsCount++;
        const uid =
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID().slice(0, 8)
            : Math.random().toString(36).slice(2, 10);
        const id = `user_${Date.now()}_${i}_${uid}`;
        const baseName = (file.name || 'media').replace(/\.[^.]+$/, '');

        batch.push({
          id,
          fileKey: `${file.name}_${file.size}`,
          mediaType: isVideo ? 'video' : 'image',
          duration: isVideo ? (mediaResult.duration || 0) : 0,
          blob: mediaResult.blob,
          thumbBlob: mediaResult.thumbBlob,
          name: baseName,
          date: exifMeta.date || '',
          location: exifMeta.location || '',
          gps: exifMeta.gps || null,
          locationResolved: false,
          caption: '',
          createdAt: Date.now() + i,
        });

        processed++;
        if (batch.length >= UPLOAD_BATCH_SIZE || isVideo || i === files.length - 1) {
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

          // Start showing slides right away after the first batch if stage was empty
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
        const curItem = activeSlides[currentIndex];
        if (!curItem || curItem.mediaType !== 'video') {
          resetSlideTimer();
        }
      }

      if (gpsCount > 0) {
        runLocationResolutionQueue().catch(() => {});
      }

      if (quotaHit) {
        alert(
          `브라우저 저장 공간이 부족하여 ${processed.toLocaleString()}개까지만 저장되었습니다.\n불필요한 항목을 삭제하거나 폴더(manifest) 방식을 이용해 주세요.`
        );
      }
    } catch (err) {
      uploadError = true;
      console.error('Upload failed:', err);
      alert('미디어를 저장하는 중 오류가 발생했습니다.');
    } finally {
      isUploading = false;
      updateUploadProgressUI(0, 0, false);
    }

    if (!uploadError && !quotaHit && processed > 0) {
      const dupePart = skippedDupes > 0 ? ` (중복 ${skippedDupes.toLocaleString()}개 제외)` : '';
      const countLabel =
        videoCount > 0 && photoCount > 0
          ? `사진 ${photoCount.toLocaleString()}장 · 동영상 ${videoCount.toLocaleString()}개`
          : videoCount > 0
          ? `동영상 ${videoCount.toLocaleString()}개`
          : `${photoCount.toLocaleString()}장`;
      let summaryText = `${countLabel} 추가 완료${dupePart} · 촬영일 ${dateCount.toLocaleString()}개, 위치 ${gpsCount.toLocaleString()}개 자동 인식`;
      let warn = false;
      if (gpsCount === 0 && photoCount > 0) {
        warn = true;
        const isAndroid = /Android/i.test(navigator.userAgent || '');
        const tip = isAndroid
          ? '안드로이드 기본 사진 선택기나 카카오톡 일반전송 사진은 GPS가 제거될 수 있습니다. 파일 선택 시 "파일 / 내 파일"에서 원본을 선택하거나, 아래 "날짜 · 장소 그룹"에서 장소를 일괄 입력해 주세요.'
          : '파일에 GPS 위치 정보가 포함되지 않아 "장소 미상"으로 표시됩니다. (카카오톡 일반전송·메신저 저장 사진이나 위치 꺼짐 촬영 사진은 GPS가 없으며, 아래 "날짜 · 장소 그룹"에서 장소를 일괄 입력할 수 있습니다.)';
        summaryText = `${countLabel} 추가 완료${dupePart} · 촬영일 ${dateCount.toLocaleString()}개 인식, 위치 정보 없음. ${tip}`;
      }

      if (modalUploadResult) {
        modalUploadResult.textContent = summaryText;
        modalUploadResult.classList.toggle('is-warn', warn);
        modalUploadResult.classList.remove('hidden');
      }

      uploadToastText.textContent =
        gpsCount > 0
          ? `${countLabel} 추가 완료${dupePart} (위치 ${gpsCount.toLocaleString()}개 인식)`
          : `${countLabel} 추가 완료${dupePart}`;
      uploadToastBar.style.width = '100%';
      uploadToast.classList.remove('hidden');
      setTimeout(() => {
        if (!isUploading) uploadToast.classList.add('hidden');
      }, 4000);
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
    if (imgA.src === url || imgB.src === url || videoA.src === url || videoB.src === url) return true;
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
    for (const [id, url] of slideThumbUrlCache.entries()) {
      if (!isUrlInUseOnStage(url)) {
        URL.revokeObjectURL(url);
        slideThumbUrlCache.delete(id);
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

  async function resolveSlideThumbSrc(item) {
    if (!item) return null;
    if (item.source === 'static') return item.src;
    if (slideThumbUrlCache.has(item.id)) {
      return slideThumbUrlCache.get(item.id);
    }
    const record = await dbGet('photos', item.id);
    const tb = record && record.thumbBlob;
    if (!tb) return null;
    const url = URL.createObjectURL(tb);
    slideThumbUrlCache.set(item.id, url);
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

  function preloadVideo(src) {
    return new Promise((resolve) => {
      if (!src) {
        resolve(false);
        return;
      }
      const probe = document.createElement('video');
      probe.preload = 'metadata';
      probe.muted = true;
      probe.playsInline = true;
      let done = false;
      const finish = (ok) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        probe.onloadedmetadata = null;
        probe.oncanplay = null;
        probe.onerror = null;
        probe.removeAttribute('src');
        probe.load();
        resolve(ok);
      };
      const timer = setTimeout(() => finish(true), 5000);
      probe.onloadedmetadata = () => finish(true);
      probe.oncanplay = () => finish(true);
      probe.onerror = () => finish(false);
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
        const isVid = item.mediaType === 'video' || VIDEO_EXT_RE.test(item.src || '');
        return {
          id,
          source: 'static',
          mediaType: isVid ? 'video' : 'image',
          duration: Number(item.duration) || 0,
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
      mediaType: item.mediaType || 'image',
      duration: Number(item.duration) || 0,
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

  function stopSlideVideo(videoEl) {
    if (!videoEl) return;
    videoEl.onended = null;
    videoEl.onerror = null;
    videoEl.pause();
    videoEl.removeAttribute('src');
    videoEl.load();
    videoEl.classList.add('hidden');
  }

  function getActiveVideo() {
    const item = activeSlides[currentIndex];
    if (!item || item.mediaType !== 'video') return null;
    const vid = activeBuffer === 'A' ? videoA : videoB;
    return vid && !vid.classList.contains('hidden') ? vid : null;
  }

  function updateEmptyState() {
    const isEmpty = activeSlides.length === 0;
    emptyState.classList.toggle('hidden', !isEmpty);
    captionBox.classList.toggle('hidden', isEmpty);
    if (isEmpty) {
      imgA.removeAttribute('src');
      imgB.removeAttribute('src');
      stopSlideVideo(videoA);
      stopSlideVideo(videoB);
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
    if (attempt >= activeSlides.length) return; // All items failed to load

    const reqId = ++slideRequestId;
    const targetIndex = ((index % activeSlides.length) + activeSlides.length) % activeSlides.length;
    const item = activeSlides[targetIndex];
    const isVideo = item.mediaType === 'video';

    const src = await resolveSlideSrc(item);
    if (reqId !== slideRequestId) return;

    const loaded = isVideo ? await preloadVideo(src) : await preloadAndDecode(src);
    if (reqId !== slideRequestId) return;

    if (!loaded) {
      // Skip broken/unsupported media instead of showing a black screen
      console.warn('Skipping unreadable media:', item.id);
      showSlide(targetIndex + 1, attempt + 1);
      return;
    }

    const posterUrl = isVideo ? await resolveSlideThumbSrc(item) : null;
    if (reqId !== slideRequestId) return;

    currentIndex = targetIndex;

    const nextBuffer = activeBuffer === 'A' ? 'B' : 'A';
    const nextSlide = nextBuffer === 'A' ? slideA : slideB;
    const prevSlide = activeBuffer === 'A' ? slideB : slideA;
    const nextImg = nextBuffer === 'A' ? imgA : imgB;
    const nextVideo = nextBuffer === 'A' ? videoA : videoB;
    const prevVideo = activeBuffer === 'A' ? videoB : videoA;
    const nextBg = nextBuffer === 'A' ? bgLayerA : bgLayerB;
    const prevBg = activeBuffer === 'A' ? bgLayerB : bgLayerA;

    // Pause any previous video cleanly
    if (prevVideo) {
      prevVideo.onended = null;
      prevVideo.onerror = null;
      prevVideo.pause();
    }

    if (isVideo) {
      nextImg.classList.add('hidden');
      nextImg.removeAttribute('src');
      nextVideo.classList.remove('hidden');
      nextVideo.src = src;
      nextVideo.currentTime = 0;
      nextVideo.muted = Boolean(settings.muted);
      nextVideo.volume = settings.volume;
      nextVideo.loop = activeSlides.length <= 1;

      nextBg.style.backgroundImage = posterUrl ? `url("${posterUrl}")` : '';
      nextSlide.classList.add('is-video');
      nextBg.classList.add('is-video');

      // Pause BGM while video plays so audio does not clash
      if (!bgmAudio.paused) {
        bgmAudio.pause();
      }
    } else {
      stopSlideVideo(nextVideo);
      nextImg.classList.remove('hidden');
      nextImg.src = src;
      nextImg.alt = item.caption || '추모 사진';
      nextBg.style.backgroundImage = `url("${src}")`;
      nextSlide.classList.remove('is-video');
      nextBg.classList.remove('is-video');

      // Resume BGM when returning to photos if not muted
      if (bgmAudio.paused && !settings.muted && audioStarted) {
        bgmAudio.play().catch(() => {});
      }
    }

    stage.classList.toggle('single-slide', activeSlides.length <= 1);

    // Restart slide fade & Ken Burns animations cleanly from 0%
    nextSlide.classList.remove('active', 'ken-burns');
    nextBg.classList.remove('active');
    prevSlide.classList.remove('active');
    prevBg.classList.remove('active');
    void nextSlide.offsetWidth;

    if (!isVideo && settings.kenBurns) {
      nextSlide.classList.add('ken-burns');
    }

    nextSlide.style.zIndex = '2';
    prevSlide.style.zIndex = '0';
    nextBg.style.zIndex = '2';
    prevBg.style.zIndex = '0';

    nextSlide.classList.add('active');
    nextBg.classList.add('active');

    activeBuffer = nextBuffer;

    if (isVideo) {
      nextVideo.onended = () => {
        if (isPlaying && activeSlides.length > 1 && activeSlides[currentIndex]?.id === item.id) {
          showSlide(currentIndex + 1);
        }
      };
      nextVideo.onerror = () => {
        if (activeSlides[currentIndex]?.id === item.id && activeSlides.length > 1) {
          showSlide(currentIndex + 1, attempt + 1);
        }
      };
      if (isPlaying) {
        nextVideo.play().catch(() => {
          // If unmuted autoplay is blocked before user gesture, retry muted
          nextVideo.muted = true;
          nextVideo.play().catch(() => {});
        });
      }
    }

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

    const activeVideo = getActiveVideo();
    if (activeVideo) {
      // Video slides play for their full original duration (never cut off by intervalMs)
      const tickVideo = () => {
        const curVid = getActiveVideo();
        if (!curVid) return;
        if (Number.isFinite(curVid.duration) && curVid.duration > 0) {
          const pct = Math.min(100, (curVid.currentTime / curVid.duration) * 100);
          progressBar.style.width = `${pct}%`;
        }
        if (isPlaying && !curVid.ended) {
          progressRaf = requestAnimationFrame(tickVideo);
        }
      };
      if (isPlaying) {
        progressRaf = requestAnimationFrame(tickVideo);
      }
      return;
    }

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
    const activeVideo = getActiveVideo();
    if (activeVideo) {
      activeVideo.play().catch(() => {
        activeVideo.muted = true;
        activeVideo.play().catch(() => {});
      });
    }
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
    const activeVideo = getActiveVideo();
    if (activeVideo) {
      activeVideo.pause();
    }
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
    if (getActiveVideo()) {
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
    videoA.muted = settings.muted;
    videoB.muted = settings.muted;
    saveSettings();
    updateMuteIcon();
    if (!settings.muted && !audioStarted && !getActiveVideo()) {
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
      if (item.mediaType === 'video') {
        badge.className = 'photo-badge is-video';
        badge.textContent =
          item.duration > 0 ? `동영상 · ${formatDurationLabel(item.duration)}` : '동영상';
      } else {
        badge.className = 'photo-badge';
        badge.textContent = item.source === 'static' ? '폴더 사진' : '추가한 사진';
      }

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
        videoA.muted = false;
        videoB.muted = false;
        settingsMuteToggle.checked = false;
      }
      bgmAudio.volume = vol;
      videoA.volume = vol;
      videoB.volume = vol;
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
      for (const url of slideThumbUrlCache.values()) {
        URL.revokeObjectURL(url);
      }
      slideThumbUrlCache.clear();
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
    // Android Photo Picker (triggered by accept="image/*") strips EXIF GPS for privacy.
    // Removing `accept` on Android opens the system file chooser so original GPS metadata is preserved.
    if (/Android/i.test(navigator.userAgent || '')) {
      photoFileInput.removeAttribute('accept');
    }

    window.addEventListener('online', () => {
      geocodeFailedKeys.clear();
      runLocationResolutionQueue().catch(() => {});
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
    runLocationResolutionQueue().catch(() => {});
    wakeControls();
  }

  init().catch((err) => console.error('Initialization failed:', err));
})();
