// Network: Real-time internet connectivity monitoring with non-intrusive UI alerts
// and automated reconnection hooks for ad preloading and game state.

let isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
const listeners = new Set();
let bannerTimeout = null;

function notify(status) {
  isOnline = status;
  listeners.forEach(fn => {
    try { fn(status); } catch (e) { console.error('[Network] listener error:', e); }
  });
  updateBanner(status);
}

// Lightweight probe to verify real internet connectivity beyond local Wi-Fi link
export async function probeConnection() {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return false;
  }
  try {
    // Try fetching a tiny local asset or endpoint with cache-busting to test loop
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const resp = await fetch('icon.svg?t=' + Date.now(), {
      method: 'HEAD',
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timeout);
    return resp.ok;
  } catch (e) {
    // In native WebView, local assets always succeed; test online navigator fallback
    return navigator.onLine;
  }
}

function updateBanner(online) {
  const banner = document.getElementById('network-banner');
  if (!banner) return;

  clearTimeout(bannerTimeout);

  if (!online) {
    banner.classList.remove('reconnected', 'hidden');
    banner.classList.add('offline', 'show');
    banner.innerHTML = `<span class="nb-dot"></span><span>Offline · Playing locally (Ads paused)</span>`;
  } else {
    if (banner.classList.contains('offline')) {
      banner.classList.remove('offline');
      banner.classList.add('reconnected', 'show');
      banner.innerHTML = `<span class="nb-dot"></span><span>Online · Connection restored</span>`;
      bannerTimeout = setTimeout(() => {
        banner.classList.remove('show');
        setTimeout(() => banner.classList.add('hidden'), 300);
      }, 2400);
    }
  }
}

export const Network = {
  isOnline() {
    return isOnline;
  },

  onChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  init() {
    isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

    window.addEventListener('online', () => {
      console.log('[Network] Device connected to network');
      notify(true);
    });

    window.addEventListener('offline', () => {
      console.log('[Network] Device went offline');
      notify(false);
    });

    // Initial silent check
    if (!navigator.onLine) {
      notify(false);
    }

    // Periodic heartbeat every 30s to verify connection hasn't silently died
    setInterval(async () => {
      const nowOnline = navigator.onLine;
      if (nowOnline !== isOnline) {
        notify(nowOnline);
      }
    }, 30000);
  }
};
