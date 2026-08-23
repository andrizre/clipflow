/**
 * clipflow — High-Performance Media Suite Client
 * Dedicated to Instagram (igdl) and TikTok (ttdl) media streams
 * Architecture: Clean Modular Components (State, API Engine, Player, History, Batch, Utilities)
 */

import JSZip from 'jszip';

// --- Constants & Config ---
const CONFIG = Object.freeze({
  ENDPOINTS: {
    instagram: 'https://api.saipulanuar.eu.org/api/download/igdl',
    tiktok: 'https://api.saipulanuar.eu.org/api/download/ttdl',
    ping: 'https://api.saipulanuar.eu.org/api/download/ttdl'
  },
  MAX_HISTORY_ITEMS: 25,
  REQUEST_TIMEOUT_MS: 18000,
  DEBOUNCE_MS: 150
});

// --- State Management ---
const state = {
  theme: localStorage.getItem('clipflow_theme') || 'dark',
  activeMedia: null,
  carousel: {
    images: [],
    currentIndex: 0
  },
  processingTimerId: null,
  lastUrl: '',
  sessionCount: 0,
  history: []
};

// Initialize State from Storage
try {
  const storedHistory = localStorage.getItem('clipflow_history');
  if (storedHistory) state.history = JSON.parse(storedHistory);
} catch (e) {
  state.history = [];
}

// --- DOM Cache Helper ---
const $ = (id) => document.getElementById(id);

document.addEventListener('DOMContentLoaded', () => {
  // --- UI Element References ---
  const UI = {
    themeToggleBtn: $('themeToggleBtn'),
    singleModeTab: $('singleModeTab'),
    batchModeTab: $('batchModeTab'),
    singleView: $('singleView'),
    batchView: $('batchView'),
    batchTabCount: $('batchTabCount'),

    // Input Form
    urlInput: $('urlInput'),
    clearBtn: $('clearBtn'),
    pasteBtn: $('pasteBtn'),
    downloadBtn: $('downloadBtn'),
    btnSpinner: $('btnSpinner'),
    btnLabel: $('btnLabel'),
    serviceBadge: $('serviceBadge'),
    serviceName: $('serviceName'),
    audioOnlyCheckbox: $('audioOnlyCheckbox'),
    autoPreviewCheckbox: $('autoPreviewCheckbox'),

    // Progress & Results
    processingCard: $('processingCard'),
    processingStatusText: $('processingStatusText'),
    processingTimer: $('processingTimer'),
    progressBar: $('progressBar'),
    processingDetails: $('processingDetails'),

    resultCard: $('resultCard'),
    resPlatformName: $('resPlatformName'),
    resQualityBadge: $('resQualityBadge'),
    resFormatBadge: $('resFormatBadge'),
    resItemsBadge: $('resItemsBadge'),
    mediaTitle: $('mediaTitle'),
    mediaAuthor: $('mediaAuthor'),
    downloadItemsContainer: $('downloadItemsContainer'),
    newLinkBtn: $('newLinkBtn'),
    saveFeedback: $('saveFeedback'),

    // Players
    videoWrapper: $('videoWrapper'),
    liveVideoPlayer: $('liveVideoPlayer'),
    audioWrapper: $('audioWrapper'),
    liveAudioPlayer: $('liveAudioPlayer'),
    audioTrackName: $('audioTrackName'),
    carouselWrapper: $('carouselWrapper'),
    carouselActiveImg: $('carouselActiveImg'),
    slideIndicator: $('slideIndicator'),
    carouselPrevBtn: $('carouselPrevBtn'),
    carouselNextBtn: $('carouselNextBtn'),
    carouselThumbStrip: $('carouselThumbStrip'),
    staticThumbWrapper: $('staticThumbWrapper'),
    mediaThumbnail: $('mediaThumbnail'),
    resDuration: $('resDuration'),

    // Quick Tools
    qrCodeBtn: $('qrCodeBtn'),
    frameGrabberBtn: $('frameGrabberBtn'),
    copyTagsBtn: $('copyTagsBtn'),
    nativeShareBtn: $('nativeShareBtn'),
    zipDownloadBlock: $('zipDownloadBlock'),
    downloadZipBtn: $('downloadZipBtn'),
    zipBtnText: $('zipBtnText'),
    zipProgressTrack: $('zipProgressTrack'),
    zipProgressBar: $('zipProgressBar'),

    // Error Card
    errorCard: $('errorCard'),
    errorTitle: $('errorTitle'),
    errorDesc: $('errorDesc'),
    retryBtn: $('retryBtn'),
    dismissErrorBtn: $('dismissErrorBtn'),

    // Batch Elements
    batchInput: $('batchInput'),
    batchLinksCount: $('batchLinksCount'),
    processBatchBtn: $('processBatchBtn'),
    batchSpinner: $('batchSpinner'),
    clearBatchQueueBtn: $('clearBatchQueueBtn'),
    batchQueueList: $('batchQueueList'),

    // Modals
    qrModal: $('qrModal'),
    qrCodeImg: $('qrCodeImg'),
    qrDirectUrl: $('qrDirectUrl'),
    copyQrUrlBtn: $('copyQrUrlBtn'),
    closeQrModal: $('closeQrModal'),
    doneQrBtn: $('doneQrBtn'),

    historyBtn: $('historyBtn'),
    historyModal: $('historyModal'),
    historyModalCount: $('historyModalCount'),
    historyCountBadge: $('historyCountBadge'),
    historyListContainer: $('historyListContainer'),
    clearAllHistoryBtn: $('clearAllHistoryBtn'),
    closeHistoryModal: $('closeHistoryModal'),
    closeHistoryBtn: $('closeHistoryBtn'),

    shortcutsBtn: $('shortcutsBtn'),
    shortcutsModal: $('shortcutsModal'),
    closeShortcutsModal: $('closeShortcutsModal'),
    closeShortcutsBtn: $('closeShortcutsBtn'),

    servicesModal: $('servicesModal'),
    servicesModalTrigger: $('servicesModalTrigger'),
    closeServicesModal: $('closeServicesModal'),
    closeServicesBtn: $('closeServicesBtn'),

    termsModal: $('termsModal'),
    termsLink: $('termsLink'),
    ethicsLink: $('ethicsLink'),
    closeTermsModal: $('closeTermsModal'),
    acceptTermsBtn: $('acceptTermsBtn'),

    // Metrics
    statsCount: $('statsCount'),
    latencyText: $('latencyText')
  };

  // --- Initialize Application ---
  initTheme();
  initHistoryBadge();
  initLatencyCheck();

  // --- Theme Management ---
  function initTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    if (UI.themeToggleBtn) {
      UI.themeToggleBtn.addEventListener('click', () => {
        state.theme = state.theme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', state.theme);
        try {
          localStorage.setItem('clipflow_theme', state.theme);
        } catch (e) {}
      });
    }
  }

  // --- Latency Ping (WPO & Health Indicator) ---
  function initLatencyCheck() {
    if (!UI.latencyText) return;
    const startPing = performance.now();
    fetch(CONFIG.ENDPOINTS.ping, { method: 'HEAD', mode: 'no-cors' })
      .then(() => {
        const latency = Math.round(performance.now() - startPing);
        UI.latencyText.textContent = `${latency}ms • ready`;
      })
      .catch(() => {
        UI.latencyText.textContent = 'api ready';
      });
  }

  // --- Platform Auto-Detection ---
  function detectPlatform(url) {
    if (!url || typeof url !== 'string') return null;
    const u = url.toLowerCase().trim();
    if (u.includes('instagram.com') || u.includes('instagr.am')) return 'instagram';
    if (u.includes('tiktok.com') || u.includes('douyin.com') || u.includes('tiktokv.com') || u.includes('vt.tiktok') || u.includes('vm.tiktok')) return 'tiktok';
    return null;
  }

  // Debounced input handler for CPU efficiency
  let debounceTimeout = null;
  function handleInputDebounced() {
    if (debounceTimeout) clearTimeout(debounceTimeout);
    debounceTimeout = setTimeout(() => {
      const val = UI.urlInput.value.trim();
      if (val.length > 0) {
        UI.clearBtn.style.display = 'block';
      } else {
        UI.clearBtn.style.display = 'none';
        UI.serviceBadge.style.display = 'none';
        return;
      }

      const detected = detectPlatform(val);
      if (detected) {
        UI.serviceName.textContent = detected;
        UI.serviceBadge.style.display = 'inline-flex';
      } else {
        UI.serviceBadge.style.display = 'none';
      }
    }, CONFIG.DEBOUNCE_MS);
  }

  UI.urlInput.addEventListener('input', handleInputDebounced);

  UI.clearBtn.addEventListener('click', () => {
    UI.urlInput.value = '';
    UI.clearBtn.style.display = 'none';
    UI.serviceBadge.style.display = 'none';
    UI.urlInput.focus();
    hideAllCards();
  });

  UI.pasteBtn.addEventListener('click', async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text) {
          UI.urlInput.value = text.trim();
          handleInputDebounced();
          UI.pasteBtn.style.backgroundColor = 'var(--color-accent-soft)';
          setTimeout(() => { UI.pasteBtn.style.backgroundColor = ''; }, 300);
        }
      } else {
        UI.urlInput.focus();
      }
    } catch (e) {
      UI.urlInput.focus();
    }
  });

  // --- View Mode Tabs Switcher ---
  UI.singleModeTab.addEventListener('click', () => {
    UI.singleModeTab.classList.add('active');
    UI.singleModeTab.setAttribute('aria-selected', 'true');
    UI.batchModeTab.classList.remove('active');
    UI.batchModeTab.setAttribute('aria-selected', 'false');
    UI.singleView.classList.add('active');
    UI.batchView.style.display = 'none';
  });

  UI.batchModeTab.addEventListener('click', () => {
    UI.batchModeTab.classList.add('active');
    UI.batchModeTab.setAttribute('aria-selected', 'true');
    UI.singleModeTab.classList.remove('active');
    UI.singleModeTab.setAttribute('aria-selected', 'false');
    UI.singleView.classList.remove('active');
    UI.batchView.style.display = 'flex';
  });

  // --- State Reset Helper ---
  function hideAllCards() {
    if (state.processingTimerId) clearInterval(state.processingTimerId);
    UI.processingCard.style.display = 'none';
    UI.resultCard.style.display = 'none';
    UI.errorCard.style.display = 'none';
    UI.downloadBtn.disabled = false;
    UI.btnSpinner.style.display = 'none';
    UI.btnLabel.textContent = 'fetch';

    // Free media streams
    UI.liveVideoPlayer.pause();
    UI.liveVideoPlayer.src = '';
    UI.liveAudioPlayer.pause();
    UI.liveAudioPlayer.src = '';
  }

  function showToast(msg) {
    UI.saveFeedback.textContent = msg;
    UI.saveFeedback.style.display = 'block';
    setTimeout(() => { UI.saveFeedback.style.display = 'none'; }, 3200);
  }

  // --- Main Extraction Process ---
  async function startDownload() {
    const rawUrl = UI.urlInput.value.trim();
    if (!rawUrl) {
      UI.urlInput.focus();
      UI.urlInput.style.borderColor = 'var(--color-error)';
      setTimeout(() => { UI.urlInput.style.borderColor = ''; }, 450);
      return;
    }

    const platform = detectPlatform(rawUrl);
    if (!platform) {
      showError(
        'Unsupported Link Format',
        'Please provide a valid Instagram (Reels, Post, Story) or TikTok link.'
      );
      return;
    }

    state.lastUrl = rawUrl;
    hideAllCards();

    const endpoint = CONFIG.ENDPOINTS[platform];
    const apiUrl = `${endpoint}?url=${encodeURIComponent(rawUrl)}`;

    UI.downloadBtn.disabled = true;
    UI.btnSpinner.style.display = 'inline-block';
    UI.btnLabel.textContent = 'fetching';
    UI.processingCard.style.display = 'flex';
    UI.progressBar.style.width = '20%';

    const startTime = performance.now();
    UI.processingTimer.textContent = '0.0s';
    UI.processingStatusText.textContent = `resolving ${platform.toUpperCase()} stream...`;
    UI.processingDetails.textContent = `connecting to ${platform === 'instagram' ? 'igdl' : 'ttdl'} gateway`;

    let progress = 20;
    state.processingTimerId = setInterval(() => {
      const elapsed = ((performance.now() - startTime) / 1000).toFixed(1);
      UI.processingTimer.textContent = `${elapsed}s`;
      if (progress < 85) {
        progress += 8;
        UI.progressBar.style.width = `${progress}%`;
      }
    }, 200);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), CONFIG.REQUEST_TIMEOUT_MS);

      const response = await fetch(apiUrl, {
        signal: controller.signal,
        headers: { 'Accept': 'application/json' }
      });
      clearTimeout(timeoutId);
      clearInterval(state.processingTimerId);

      if (!response.ok) throw new Error(`Server returned HTTP ${response.status}`);

      const data = await response.json();
      UI.progressBar.style.width = '100%';
      UI.processingStatusText.textContent = 'ready';

      setTimeout(() => {
        renderApiResponse(platform, rawUrl, data);
      }, 120);

    } catch (err) {
      clearInterval(state.processingTimerId);
      console.error('Fetch error:', err);
      showError(
        'Extraction Failed',
        err.name === 'AbortError'
          ? 'Request timed out after 18 seconds. Please check link availability and retry.'
          : (err.message || 'Unable to connect to downloader API. Check that the post is public.')
      );
    }
  }

  // --- Render Response ---
  function renderApiResponse(platform, originalUrl, json) {
    UI.processingCard.style.display = 'none';
    UI.downloadBtn.disabled = false;
    UI.btnSpinner.style.display = 'none';
    UI.btnLabel.textContent = 'fetch';

    if (json.status === false) {
      showError('Extraction Error', json.message || json.error || 'The API could not parse media from this link.');
      return;
    }

    const items = extractMediaItems(platform, json);
    if (!items || items.length === 0) {
      showError('No Streams Found', 'No downloadable media stream was located in the API response.');
      return;
    }

    state.activeMedia = {
      platform,
      originalUrl,
      items,
      title: extractTitle(json) || `${platform.toUpperCase()} Media Stream`,
      author: extractAuthor(json) || `${platform} creator`,
      thumb: extractThumbnail(json) || (platform === 'instagram'
        ? 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=400&auto=format&fit=crop&q=80'
        : 'https://images.unsplash.com/photo-1546182990-dffeafbe841d?w=400&auto=format&fit=crop&q=80')
    };

    // Session Metrics
    state.sessionCount++;
    if (UI.statsCount) UI.statsCount.textContent = state.sessionCount;

    // Save to History
    addToHistory(state.activeMedia);

    // Populate Top Badges
    UI.resPlatformName.textContent = platform.toUpperCase();
    UI.resQualityBadge.textContent = items[0].quality || 'HD';
    UI.resFormatBadge.textContent = items[0].format || (platform === 'tiktok' ? 'MP4' : 'Media');
    UI.resItemsBadge.textContent = `${items.length} ${items.length === 1 ? 'Item' : 'Items'}`;

    UI.mediaTitle.textContent = state.activeMedia.title;
    UI.mediaAuthor.textContent = state.activeMedia.author;
    UI.mediaThumbnail.src = state.activeMedia.thumb;

    // Configure In-App Player Stage
    setupMediaStage(platform, items);

    // Render Download Items
    UI.downloadItemsContainer.innerHTML = '';
    const filterAudioOnly = UI.audioOnlyCheckbox && UI.audioOnlyCheckbox.checked;

    items.forEach((item, idx) => {
      if (filterAudioOnly && item.type !== 'audio' && item.format !== 'MP3') return;

      const row = document.createElement('div');
      row.className = 'download-item-row';
      const isAudio = item.type === 'audio' || item.format === 'MP3';
      const label = item.label || (items.length > 1 ? `Item #${idx + 1} (${item.type.toUpperCase()})` : (isAudio ? 'Audio (MP3)' : 'Video (MP4)'));

      row.innerHTML = `
        <div class="item-info-col">
          <span class="item-label">${label}</span>
          <span class="item-type-badge">${item.format} • ${item.quality || 'Original'}</span>
        </div>
        <div style="display: flex; gap: 6px;">
          <a href="${item.url}" target="_blank" rel="noopener noreferrer" class="item-download-btn" download="${item.filename}">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="7 10 12 15 17 10"></polyline>
              <line x1="12" y1="15" x2="12" y2="3"></line>
            </svg>
            <span>save</span>
          </a>
          <button type="button" class="item-secondary-btn copy-item-link" data-url="${item.url}" title="Copy Direct Stream Link">
            copy
          </button>
        </div>
      `;

      row.querySelector('.copy-item-link').addEventListener('click', (e) => {
        navigator.clipboard.writeText(item.url).then(() => {
          e.target.textContent = 'copied!';
          setTimeout(() => { e.target.textContent = 'copy'; }, 1800);
        });
      });

      UI.downloadItemsContainer.appendChild(row);
    });

    // ZIP Batch Button Visibility
    if (items.length > 1 && platform === 'instagram') {
      UI.zipDownloadBlock.style.display = 'flex';
      UI.zipBtnText.textContent = `download all ${items.length} items as .zip package`;
    } else {
      UI.zipDownloadBlock.style.display = 'none';
    }

    UI.resultCard.style.display = 'flex';
  }

  // --- In-App Player Setup ---
  function setupMediaStage(platform, items) {
    UI.videoWrapper.style.display = 'none';
    UI.audioWrapper.style.display = 'none';
    UI.carouselWrapper.style.display = 'none';
    UI.staticThumbWrapper.style.display = 'none';

    const wantsAudioOnly = UI.audioOnlyCheckbox && UI.audioOnlyCheckbox.checked;
    const shouldAutoPlay = UI.autoPreviewCheckbox && UI.autoPreviewCheckbox.checked;

    const firstVideo = items.find(i => i.type === 'video');
    const firstAudio = items.find(i => i.type === 'audio' || i.format === 'MP3');
    const imageItems = items.filter(i => i.type === 'image');

    if (wantsAudioOnly && firstAudio) {
      UI.audioWrapper.style.display = 'flex';
      UI.liveAudioPlayer.src = firstAudio.url;
      UI.audioTrackName.textContent = `${state.activeMedia.title} (MP3)`;
      if (shouldAutoPlay) UI.liveAudioPlayer.play().catch(() => {});
    } else if (firstVideo) {
      UI.videoWrapper.style.display = 'flex';
      UI.liveVideoPlayer.src = firstVideo.url;
      if (shouldAutoPlay) {
        UI.liveVideoPlayer.muted = true;
        UI.liveVideoPlayer.play().catch(() => {});
      }
    } else if (imageItems.length > 1) {
      UI.carouselWrapper.style.display = 'flex';
      state.carousel.images = imageItems;
      state.carousel.currentIndex = 0;
      updateCarouselSlide();
      renderCarouselThumbStrip();
    } else if (firstAudio) {
      UI.audioWrapper.style.display = 'flex';
      UI.liveAudioPlayer.src = firstAudio.url;
      UI.audioTrackName.textContent = `${state.activeMedia.title} (MP3)`;
      if (shouldAutoPlay) UI.liveAudioPlayer.play().catch(() => {});
    } else {
      UI.staticThumbWrapper.style.display = 'flex';
    }
  }

  // --- Carousel Slide Management ---
  function updateCarouselSlide() {
    if (!state.carousel.images || state.carousel.images.length === 0) return;
    const item = state.carousel.images[state.carousel.currentIndex];
    UI.carouselActiveImg.src = item.url;
    UI.slideIndicator.textContent = `${state.carousel.currentIndex + 1} / ${state.carousel.images.length}`;

    document.querySelectorAll('.carousel-thumb-item').forEach((thumb, idx) => {
      thumb.classList.toggle('active', idx === state.carousel.currentIndex);
    });
  }

  function renderCarouselThumbStrip() {
    UI.carouselThumbStrip.innerHTML = '';
    const fragment = document.createDocumentFragment();
    state.carousel.images.forEach((img, idx) => {
      const t = document.createElement('img');
      t.className = `carousel-thumb-item ${idx === 0 ? 'active' : ''}`;
      t.src = img.url;
      t.alt = `Slide ${idx + 1}`;
      t.loading = 'lazy';
      t.addEventListener('click', () => {
        state.carousel.currentIndex = idx;
        updateCarouselSlide();
      });
      fragment.appendChild(t);
    });
    UI.carouselThumbStrip.appendChild(fragment);
  }

  UI.carouselPrevBtn.addEventListener('click', () => {
    state.carousel.currentIndex = state.carousel.currentIndex > 0
      ? state.carousel.currentIndex - 1
      : state.carousel.images.length - 1;
    updateCarouselSlide();
  });

  UI.carouselNextBtn.addEventListener('click', () => {
    state.carousel.currentIndex = state.carousel.currentIndex < state.carousel.images.length - 1
      ? state.carousel.currentIndex + 1
      : 0;
    updateCarouselSlide();
  });

  // --- JSZip Client-side Batch Packaging ---
  UI.downloadZipBtn.addEventListener('click', async () => {
    if (!state.activeMedia || !state.activeMedia.items || state.activeMedia.items.length === 0) return;

    UI.downloadZipBtn.disabled = true;
    UI.zipBtnText.textContent = 'bundling .zip package...';
    UI.zipProgressTrack.style.display = 'block';
    UI.zipProgressBar.style.width = '10%';

    const zip = new JSZip();
    const folder = zip.folder('clipflow_media');
    const items = state.activeMedia.items;

    try {
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        UI.zipBtnText.textContent = `downloading ${i + 1}/${items.length}...`;
        UI.zipProgressBar.style.width = `${Math.round(((i + 1) / items.length) * 80)}%`;

        try {
          const res = await fetch(item.url);
          const blob = await res.blob();
          folder.file(item.filename || `item_${i + 1}.${item.type === 'video' ? 'mp4' : 'jpg'}`, blob);
        } catch (err) {
          folder.file(`link_${i + 1}.url`, `[InternetShortcut]\nURL=${item.url}`);
        }
      }

      UI.zipBtnText.textContent = 'compressing zip...';
      UI.zipProgressBar.style.width = '92%';

      const content = await zip.generateAsync({ type: 'blob' });
      UI.zipProgressBar.style.width = '100%';

      const a = document.createElement('a');
      const blobUrl = URL.createObjectURL(content);
      a.href = blobUrl;
      a.download = `clipflow_carousel_${Date.now()}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);

      showToast('✓ ZIP package downloaded successfully!');
      setTimeout(() => {
        UI.downloadZipBtn.disabled = false;
        UI.zipBtnText.textContent = `download all ${items.length} items as .zip package`;
        UI.zipProgressTrack.style.display = 'none';
      }, 1500);

    } catch (e) {
      console.error(e);
      showToast('✕ Error packaging ZIP, please download items individually');
      UI.downloadZipBtn.disabled = false;
      UI.zipBtnText.textContent = 'download all as .zip';
      UI.zipProgressTrack.style.display = 'none';
    }
  });

  // --- Frame Grabber Tool ---
  UI.frameGrabberBtn.addEventListener('click', () => {
    if (UI.liveVideoPlayer.src && UI.liveVideoPlayer.videoWidth > 0) {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = UI.liveVideoPlayer.videoWidth;
        canvas.height = UI.liveVideoPlayer.videoHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(UI.liveVideoPlayer, 0, 0, canvas.width, canvas.height);

        const dataUrl = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = `clipflow_frame_${Date.now()}.png`;
        a.click();
        showToast('✓ High-res frame captured!');
      } catch (err) {
        showToast('✕ Frame capture blocked by CORS');
      }
    } else {
      showToast('Play or load a video to capture frames');
    }
  });

  // --- Hashtag Extractor ---
  UI.copyTagsBtn.addEventListener('click', () => {
    if (!state.activeMedia || !state.activeMedia.title) return;
    const tags = state.activeMedia.title.match(/#[a-zA-Z0-9_]+/g);
    if (tags && tags.length > 0) {
      navigator.clipboard.writeText(tags.join(' ')).then(() => {
        showToast(`✓ Copied ${tags.length} hashtags to clipboard!`);
      });
    } else {
      showToast('No hashtags found in post caption');
    }
  });

  // --- Native Share ---
  UI.nativeShareBtn.addEventListener('click', async () => {
    if (!state.activeMedia) return;
    const shareUrl = state.activeMedia.items[0]?.url || state.activeMedia.originalUrl;
    if (navigator.share) {
      try {
        await navigator.share({
          title: state.activeMedia.title,
          text: `Download from ${state.activeMedia.platform}: ${state.activeMedia.title}`,
          url: shareUrl
        });
      } catch (e) {}
    } else {
      navigator.clipboard.writeText(shareUrl).then(() => {
        showToast('✓ Link copied to clipboard!');
      });
    }
  });

  // --- QR Code Transfer ---
  UI.qrCodeBtn.addEventListener('click', () => {
    if (!state.activeMedia || !state.activeMedia.items[0]) return;
    const directUrl = state.activeMedia.items[0].url;
    UI.qrCodeImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(directUrl)}`;
    UI.qrDirectUrl.value = directUrl;
    openModal(UI.qrModal);
  });

  UI.copyQrUrlBtn.addEventListener('click', () => {
    if (UI.qrDirectUrl.value) {
      navigator.clipboard.writeText(UI.qrDirectUrl.value).then(() => {
        showToast('✓ Stream link copied!');
      });
    }
  });

  UI.closeQrModal.addEventListener('click', () => closeModal(UI.qrModal));
  UI.doneQrBtn.addEventListener('click', () => closeModal(UI.qrModal));

  // --- History Management ---
  function addToHistory(media) {
    const entry = {
      id: Date.now(),
      platform: media.platform,
      title: media.title,
      thumb: media.thumb,
      url: media.items[0]?.url || media.originalUrl,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    state.history.unshift(entry);
    if (state.history.length > CONFIG.MAX_HISTORY_ITEMS) state.history.pop();

    try {
      localStorage.setItem('clipflow_history', JSON.stringify(state.history));
    } catch (e) {}

    initHistoryBadge();
  }

  function initHistoryBadge() {
    if (state.history.length > 0) {
      UI.historyCountBadge.textContent = state.history.length;
      UI.historyCountBadge.style.display = 'inline-block';
      if (UI.historyModalCount) UI.historyModalCount.textContent = `${state.history.length} items`;
    } else {
      UI.historyCountBadge.style.display = 'none';
      if (UI.historyModalCount) UI.historyModalCount.textContent = '0 items';
    }
  }

  function renderHistoryList() {
    UI.historyListContainer.innerHTML = '';
    if (state.history.length === 0) {
      UI.historyListContainer.innerHTML = `<div style="text-align: center; color: var(--text-muted); padding: 20px; font-size: 12px;">No conversion history yet.</div>`;
      return;
    }

    const fragment = document.createDocumentFragment();
    state.history.forEach(item => {
      const row = document.createElement('div');
      row.className = 'history-item-row';
      row.innerHTML = `
        <div class="history-left">
          <img src="${item.thumb}" class="history-thumb" alt="Thumbnail" loading="lazy" />
          <div>
            <div class="history-title">${item.title}</div>
            <div class="history-meta">${item.platform.toUpperCase()} • ${item.time}</div>
          </div>
        </div>
        <div style="display: flex; gap: 6px;">
          <a href="${item.url}" target="_blank" rel="noopener noreferrer" class="item-download-btn" download>save</a>
          <button type="button" class="item-secondary-btn copy-hist-link" data-url="${item.url}">copy</button>
        </div>
      `;

      row.querySelector('.copy-hist-link').addEventListener('click', (e) => {
        navigator.clipboard.writeText(item.url).then(() => {
          e.target.textContent = '✓';
          setTimeout(() => { e.target.textContent = 'copy'; }, 1500);
        });
      });

      fragment.appendChild(row);
    });
    UI.historyListContainer.appendChild(fragment);
  }

  UI.historyBtn.addEventListener('click', () => {
    renderHistoryList();
    openModal(UI.historyModal);
  });

  UI.clearAllHistoryBtn.addEventListener('click', () => {
    state.history = [];
    try {
      localStorage.removeItem('clipflow_history');
    } catch (e) {}
    initHistoryBadge();
    renderHistoryList();
  });

  UI.closeHistoryModal.addEventListener('click', () => closeModal(UI.historyModal));
  UI.closeHistoryBtn.addEventListener('click', () => closeModal(UI.historyModal));

  // --- Batch Processing Queue ---
  UI.batchInput.addEventListener('input', () => {
    const lines = UI.batchInput.value.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    UI.batchLinksCount.textContent = `${lines.length} links detected`;
    UI.batchTabCount.textContent = lines.length;
  });

  UI.clearBatchQueueBtn.addEventListener('click', () => {
    UI.batchInput.value = '';
    UI.batchLinksCount.textContent = '0 links detected';
    UI.batchTabCount.textContent = '0';
    UI.batchQueueList.innerHTML = '';
  });

  UI.processBatchBtn.addEventListener('click', async () => {
    const rawLines = UI.batchInput.value.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    if (rawLines.length === 0) return;

    UI.processBatchBtn.disabled = true;
    UI.batchSpinner.style.display = 'inline-block';
    UI.batchQueueList.innerHTML = '';

    for (let i = 0; i < rawLines.length; i++) {
      const url = rawLines[i];
      const platform = detectPlatform(url);

      const row = document.createElement('div');
      row.className = 'batch-queue-item';
      row.innerHTML = `
        <span class="batch-item-url">${url}</span>
        <span class="batch-item-status pending" id="batchStatus_${i}">fetching...</span>
      `;
      UI.batchQueueList.appendChild(row);

      if (!platform) {
        const s = document.getElementById(`batchStatus_${i}`);
        if (s) {
          s.className = 'batch-item-status error';
          s.textContent = 'unsupported';
        }
        continue;
      }

      try {
        const endpoint = CONFIG.ENDPOINTS[platform];
        const res = await fetch(`${endpoint}?url=${encodeURIComponent(url)}`);
        const data = await res.json();

        if (data.status === false) throw new Error(data.message || 'API error');

        const items = extractMediaItems(platform, data);
        if (items.length === 0) throw new Error('No streams');

        const firstItem = items[0];
        const s = document.getElementById(`batchStatus_${i}`);
        if (s) {
          s.className = 'batch-item-status done';
          s.innerHTML = `
            <a href="${firstItem.url}" target="_blank" rel="noopener noreferrer" download="${firstItem.filename}" class="item-download-btn" style="padding: 3px 8px; font-size: 11px;">save</a>
          `;
        }
      } catch (err) {
        const s = document.getElementById(`batchStatus_${i}`);
        if (s) {
          s.className = 'batch-item-status error';
          s.textContent = 'failed';
        }
      }
    }

    UI.processBatchBtn.disabled = false;
    UI.batchSpinner.style.display = 'none';
  });

  // --- Media Extraction Engine ---
  function extractMediaItems(platform, json) {
    const items = [];
    const rawData = json.data || json.result || json;

    if (platform === 'tiktok') {
      const videoUrl = rawData.nowm || rawData.nowatermark || rawData.video || rawData.play || rawData.download_url || (Array.isArray(rawData) ? rawData[0]?.url : null);
      const audioUrl = rawData.music || rawData.audio || rawData.sound || rawData.audio_url;
      const hdUrl = rawData.hd || rawData.video_hd || rawData.hdplay;

      if (videoUrl) {
        items.push({
          label: 'Video (No Watermark)',
          url: videoUrl,
          type: 'video',
          format: 'MP4',
          quality: 'No Watermark',
          filename: 'tiktok_video_nowm.mp4'
        });
      }
      if (hdUrl && hdUrl !== videoUrl) {
        items.push({
          label: 'Video (HD Quality)',
          url: hdUrl,
          type: 'video',
          format: 'MP4 HD',
          quality: 'Original Master',
          filename: 'tiktok_video_hd.mp4'
        });
      }
      if (audioUrl) {
        items.push({
          label: 'Audio Track (MP3)',
          url: audioUrl,
          type: 'audio',
          format: 'MP3',
          quality: '320kbps',
          filename: 'tiktok_audio.mp3'
        });
      }
    } else if (platform === 'instagram') {
      if (Array.isArray(rawData)) {
        rawData.forEach((entry, i) => {
          const u = typeof entry === 'string' ? entry : (entry.url || entry.download_url || entry.link);
          const t = (entry.type || (u && u.includes('.mp4') ? 'video' : 'image')).toLowerCase();
          if (u) {
            items.push({
              label: `${t === 'video' ? 'Video' : 'Photo'} #${i + 1}`,
              url: u,
              type: t,
              format: t === 'video' ? 'MP4' : 'JPEG',
              quality: 'HD',
              filename: `instagram_${i + 1}.${t === 'video' ? 'mp4' : 'jpg'}`
            });
          }
        });
      } else if (typeof rawData === 'object' && rawData !== null) {
        const mainUrl = rawData.url || rawData.video || rawData.image || rawData.link;
        if (mainUrl) {
          const isVid = (rawData.type === 'video' || mainUrl.includes('.mp4'));
          items.push({
            label: isVid ? 'Video' : 'Photo',
            url: mainUrl,
            type: isVid ? 'video' : 'image',
            format: isVid ? 'MP4' : 'JPEG',
            quality: 'HD',
            filename: `instagram_media.${isVid ? 'mp4' : 'jpg'}`
          });
        }
      }
    }

    if (items.length === 0) {
      function searchUrls(obj) {
        if (!obj) return;
        if (typeof obj === 'string' && (obj.startsWith('http://') || obj.startsWith('https://'))) {
          const isV = obj.includes('.mp4') || obj.includes('video');
          const isA = obj.includes('.mp3') || obj.includes('audio');
          items.push({
            label: isA ? 'Audio Stream' : (isV ? 'Video Stream' : 'Media Stream'),
            url: obj,
            type: isA ? 'audio' : (isV ? 'video' : 'media'),
            format: isA ? 'MP3' : (isV ? 'MP4' : 'FILE'),
            quality: 'Direct',
            filename: `download_${Date.now()}.${isA ? 'mp3' : (isV ? 'mp4' : 'bin')}`
          });
        } else if (typeof obj === 'object') {
          for (const k in obj) {
            if (k !== 'thumbnail' && k !== 'cover' && k !== 'avatar') searchUrls(obj[k]);
          }
        }
      }
      searchUrls(rawData);
    }

    return items;
  }

  function extractTitle(json) {
    const raw = json.data || json.result || json;
    return raw.title || raw.desc || raw.description || raw.caption || null;
  }

  function extractAuthor(json) {
    const raw = json.data || json.result || json;
    if (raw.author) {
      return typeof raw.author === 'string' ? raw.author : (raw.author.nickname || raw.author.username || raw.author.name);
    }
    return raw.username || null;
  }

  function extractThumbnail(json) {
    const raw = json.data || json.result || json;
    return raw.thumbnail || raw.cover || raw.avatar || raw.thumb || (Array.isArray(raw) && raw[0]?.thumbnail ? raw[0].thumbnail : null);
  }

  function showError(title, message) {
    hideAllCards();
    UI.errorTitle.textContent = title;
    UI.errorDesc.textContent = message;
    UI.errorCard.style.display = 'flex';
  }

  UI.retryBtn.addEventListener('click', () => {
    if (state.lastUrl) {
      UI.urlInput.value = state.lastUrl;
      startDownload();
    }
  });

  UI.dismissErrorBtn.addEventListener('click', () => {
    UI.errorCard.style.display = 'none';
  });

  UI.newLinkBtn.addEventListener('click', () => {
    hideAllCards();
    UI.urlInput.value = '';
    UI.clearBtn.style.display = 'none';
    UI.serviceBadge.style.display = 'none';
    UI.urlInput.focus();
  });

  UI.downloadBtn.addEventListener('click', (e) => {
    e.preventDefault();
    startDownload();
  });

  // --- Modal Helpers ---
  function openModal(modal) {
    if (!modal) return;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }

  UI.servicesModalTrigger.addEventListener('click', () => openModal(UI.servicesModal));
  UI.closeServicesModal.addEventListener('click', () => closeModal(UI.servicesModal));
  UI.closeServicesBtn.addEventListener('click', () => closeModal(UI.servicesModal));

  UI.shortcutsBtn.addEventListener('click', () => openModal(UI.shortcutsModal));
  UI.closeShortcutsModal.addEventListener('click', () => closeModal(UI.shortcutsModal));
  UI.closeShortcutsBtn.addEventListener('click', () => closeModal(UI.shortcutsModal));

  UI.termsLink.addEventListener('click', () => openModal(UI.termsModal));
  UI.ethicsLink.addEventListener('click', () => openModal(UI.termsModal));
  UI.closeTermsModal.addEventListener('click', () => closeModal(UI.termsModal));
  UI.acceptTermsBtn.addEventListener('click', () => closeModal(UI.termsModal));

  [UI.servicesModal, UI.shortcutsModal, UI.qrModal, UI.historyModal, UI.termsModal].forEach(modal => {
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal(modal);
      });
    }
  });

  // --- Power Keyboard Shortcuts ---
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      [UI.servicesModal, UI.shortcutsModal, UI.qrModal, UI.historyModal, UI.termsModal].forEach(m => closeModal(m));
      if (UI.urlInput.value) {
        UI.urlInput.value = '';
        UI.clearBtn.style.display = 'none';
        UI.serviceBadge.style.display = 'none';
      }
    }

    if ((e.key === '/' || (e.ctrlKey && e.key.toLowerCase() === 'l')) && document.activeElement !== UI.urlInput && document.activeElement !== UI.batchInput) {
      e.preventDefault();
      UI.urlInput.focus();
      UI.urlInput.select();
    }

    if (e.key === '?' && document.activeElement !== UI.urlInput && document.activeElement !== UI.batchInput) {
      e.preventDefault();
      openModal(UI.shortcutsModal);
    }

    if (e.altKey && e.key.toLowerCase() === 'a') {
      e.preventDefault();
      UI.audioOnlyCheckbox.checked = !UI.audioOnlyCheckbox.checked;
      showToast(`Audio only mode: ${UI.audioOnlyCheckbox.checked ? 'ON' : 'OFF'}`);
    }

    if (e.altKey && e.key.toLowerCase() === 'h') {
      e.preventDefault();
      renderHistoryList();
      openModal(UI.historyModal);
    }

    if (e.key === 'Enter' && document.activeElement === UI.urlInput) {
      e.preventDefault();
      startDownload();
    }
  });
});
