/**
 * Always-On Safety Shield for Solace.
 * Implements instant Quick Exit (triple-Shift, never Escape), neutral Disguise Cover,
 * Evening / Day low-glare theme persistence, and complete local Safe Wipe.
 * Zero external dependencies.
 */

import { DISGUISE_PRESETS } from './data-safety.js';

export const STORAGE_PREFIX = 'solace_';
const DISGUISE_STORAGE_KEY = `${STORAGE_PREFIX}disguise_preset_v1`;
const THEME_STORAGE_KEY = `${STORAGE_PREFIX}theme_v1`;
const DEFAULT_TRIPLE_SHIFT_WINDOW_MS = 1200;

/**
 * Pure helper: determines whether at least 3 Shift press timestamps occurred
 * within `windowMs` ending at `nowMs`.
 *
 * @param {number[]} timestamps
 * @param {number} nowMs
 * @param {number} [windowMs=1200]
 * @returns {boolean}
 */
export function isTripleShiftPress(timestamps, nowMs, windowMs = DEFAULT_TRIPLE_SHIFT_WINDOW_MS) {
  if (!Array.isArray(timestamps) || !Number.isFinite(nowMs) || !Number.isFinite(windowMs) || windowMs <= 0) {
    return false;
  }
  const cutoff = nowMs - windowMs;
  let count = 0;
  for (let i = 0; i < timestamps.length; i += 1) {
    const ts = timestamps[i];
    if (Number.isFinite(ts) && ts >= cutoff && ts <= nowMs) {
      count += 1;
      if (count >= 3) return true;
    }
  }
  return false;
}

/**
 * Pure helper: reads the saved theme preference ('light' | 'evening') safely.
 *
 * @param {Pick<Storage, 'getItem'> | null | undefined} storage
 * @returns {'light' | 'evening'}
 */
export function getSavedTheme(storage) {
  const store = storage === undefined ? safeGetLocalStorage() : storage;
  if (!store || typeof store.getItem !== 'function') {
    return 'light';
  }
  try {
    const raw = store.getItem(THEME_STORAGE_KEY);
    return raw === 'evening' ? 'evening' : 'light';
  } catch {
    return 'light';
  }
}

function safeGetLocalStorage() {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}

function getPresetById(id) {
  return DISGUISE_PRESETS.find((preset) => preset.id === id) || DISGUISE_PRESETS[0];
}

function readSavedPresetId(storage) {
  if (!storage) return DISGUISE_PRESETS[0].id;
  try {
    const saved = storage.getItem(DISGUISE_STORAGE_KEY);
    return getPresetById(saved).id;
  } catch {
    return DISGUISE_PRESETS[0].id;
  }
}

function getOrCreateFaviconLink(doc) {
  let link = doc.querySelector('link[rel="icon"]');
  if (!link && doc.head) {
    link = doc.createElement('link');
    link.setAttribute('rel', 'icon');
    link.setAttribute('type', 'image/svg+xml');
    doc.head.appendChild(link);
  }
  return link;
}

function buildQuickExitShieldEl(doc, preset) {
  let shield = doc.getElementById('quick-exit-shield');
  if (!shield) {
    shield = doc.createElement('div');
    shield.id = 'quick-exit-shield';
    shield.className = 'quick-exit-shield';
    shield.setAttribute('aria-live', 'off');
    shield.style.position = 'fixed';
    shield.style.inset = '0';
    shield.style.zIndex = '2147483647';
    shield.style.backgroundColor = '#ffffff';
    shield.style.color = '#1f2722';
    shield.style.display = 'flex';
    shield.style.alignItems = 'center';
    shield.style.justifyContent = 'center';
    shield.style.padding = '24px';
    shield.style.fontFamily = 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    doc.body.appendChild(shield);
  }

  // Neutral loading cover — zero mention of Solace
  shield.textContent = '';
  const box = doc.createElement('div');
  box.style.maxWidth = '420px';
  box.style.textAlign = 'center';

  const heading = doc.createElement('p');
  heading.style.margin = '0 0 8px';
  heading.style.fontSize = '1.125rem';
  heading.style.fontWeight = '600';
  heading.textContent = preset.coverHeading;

  const sub = doc.createElement('p');
  sub.style.margin = '0';
  sub.style.fontSize = '0.95rem';
  sub.style.color = '#4b5650';
  sub.textContent = `Opening ${preset.exitLabel}...`;

  box.append(heading, sub);
  shield.appendChild(box);
  shield.hidden = false;
  return shield;
}

function renderNeutralVeil(veilEl, preset) {
  if (!veilEl) return;

  veilEl.textContent = '';

  const card = document.createElement('div');
  card.className = 'veil-card';

  const eyebrow = document.createElement('p');
  eyebrow.className = 'eyebrow';
  eyebrow.textContent = preset.label;

  const title = document.createElement('h2');
  title.id = 'veil-title';
  title.className = 'view-title';
  title.textContent = preset.coverHeading;

  const subtext = document.createElement('p');
  subtext.className = 'card-desc';
  subtext.textContent = preset.coverSubtext;

  const list = document.createElement('ul');
  list.className = 'veil-notes-list';
  preset.coverLines.forEach((line) => {
    const li = document.createElement('li');
    li.textContent = line;
    list.appendChild(li);
  });

  const footer = document.createElement('div');
  footer.className = 'veil-actions';

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'btn btn-secondary';
  closeBtn.id = 'btn-close-privacy-veil';
  closeBtn.dataset.closeDisguise = 'true';
  closeBtn.textContent = 'Close Cover';

  footer.appendChild(closeBtn);
  card.append(eyebrow, title, subtext, list, footer);
  veilEl.appendChild(card);
}

/**
 * Initializes the Always-On Safety Shield in the browser document.
 */
export function initSafetyShield({
  onBeforeHide,
  onAfterRestore,
  onWipeComplete,
  announce,
  showToast
} = {}) {
  const storage = safeGetLocalStorage();
  const doc = globalThis.document;
  const win = globalThis.window;

  let currentPreset = getPresetById(readSavedPresetId(storage));
  let currentTheme = getSavedTheme(storage);
  let isDisguised = false;
  let shiftTimestamps = [];
  let lastFocusedBeforeVeil = null;

  const originalTitle = doc ? doc.title : '';
  const faviconLink = doc ? getOrCreateFaviconLink(doc) : null;
  const originalFaviconHref = faviconLink ? faviconLink.getAttribute('href') || './favicon.svg' : './favicon.svg';

  function swapTabIdentity(preset) {
    if (!doc) return;
    doc.title = preset.title;
    const link = getOrCreateFaviconLink(doc);
    if (link) {
      link.setAttribute('href', preset.faviconSvgDataUri);
    }
  }

  function restoreTabIdentity() {
    if (!doc) return;
    doc.title = originalTitle;
    const link = getOrCreateFaviconLink(doc);
    if (link) {
      link.setAttribute('href', originalFaviconHref);
    }
  }

  function syncThemeControls(theme) {
    if (!doc) return;
    const isEvening = theme === 'evening';
    doc.querySelectorAll('[data-toggle-theme]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(isEvening));
      btn.setAttribute(
        'aria-label',
        isEvening ? 'Switch to soft daylight theme' : 'Switch to evening low-glare theme'
      );
      const labelEl = btn.querySelector('[data-theme-label]');
      if (labelEl) {
        labelEl.textContent = isEvening ? 'Daylight' : 'Evening';
      }
    });

    const themeMeta = doc.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', isEvening ? '#1b171c' : '#FAF7F2');
    }
  }

  function applyTheme(theme, { persist = true } = {}) {
    const normalized = theme === 'evening' ? 'evening' : 'light';
    currentTheme = normalized;
    if (doc && doc.documentElement) {
      doc.documentElement.dataset.theme = normalized;
    }
    syncThemeControls(normalized);
    if (persist && storage) {
      try {
        storage.setItem(THEME_STORAGE_KEY, normalized);
      } catch {
        // Ignore storage quota or private-mode restrictions
      }
    }
    return normalized;
  }

  function getTheme() {
    return currentTheme;
  }

  function getDisguisePreset() {
    return currentPreset;
  }

  function syncPresetSelector() {
    if (!doc) return;
    const select = doc.getElementById('disguise-preset-select');
    if (!select) return;

    if (select.options.length === 0) {
      DISGUISE_PRESETS.forEach((preset) => {
        const opt = doc.createElement('option');
        opt.value = preset.id;
        opt.textContent = preset.label;
        select.appendChild(opt);
      });
    }
    select.value = currentPreset.id;
  }

  function setDisguisePreset(id) {
    currentPreset = getPresetById(id);
    if (storage) {
      try {
        storage.setItem(DISGUISE_STORAGE_KEY, currentPreset.id);
      } catch {
        // Ignore storage write errors
      }
    }
    syncPresetSelector();
    if (doc) {
      const veilEl = doc.getElementById('privacy-veil');
      if (veilEl) {
        renderNeutralVeil(veilEl, currentPreset);
      }
      if (isDisguised) {
        swapTabIdentity(currentPreset);
      }
    }
    return currentPreset;
  }

  function triggerQuickExit() {
    // 1. Synchronously inject/reveal an opaque neutral blanking screen (<16ms)
    if (doc && doc.body) {
      buildQuickExitShieldEl(doc, currentPreset);
    }

    // 2. Pause active timers / sensitive views cleanly
    try {
      onBeforeHide?.();
    } catch {
      // Never block Quick Exit on callback error
    }

    // 3. Swap tab title and favicon immediately to neutral cover
    swapTabIdentity(currentPreset);

    // 4. Replace active history entry with neutral exit URL
    if (win && win.location && typeof win.location.replace === 'function') {
      try {
        win.location.replace(currentPreset.exitUrl);
      } catch {
        // Fallback if location.replace is restricted in non-browser environment
      }
    }
  }

  function toggleDisguise(forceState) {
    const nextState = typeof forceState === 'boolean' ? forceState : !isDisguised;
    if (!doc) {
      isDisguised = nextState;
      return isDisguised;
    }

    const veilEl = doc.getElementById('privacy-veil');
    const appShell = doc.querySelector('.app-shell');

    if (nextState) {
      lastFocusedBeforeVeil = doc.activeElement;
      try {
        onBeforeHide?.();
      } catch {
        // Ignore callback failure
      }

      if (veilEl) {
        renderNeutralVeil(veilEl, currentPreset);
        veilEl.hidden = false;
      }
      if (appShell && 'inert' in appShell) {
        appShell.inert = true;
      }

      swapTabIdentity(currentPreset);
      isDisguised = true;

      doc.querySelectorAll('[data-toggle-disguise]').forEach((btn) => {
        btn.setAttribute('aria-pressed', 'true');
      });

      const closeBtn = veilEl ? veilEl.querySelector('#btn-close-privacy-veil') : null;
      if (closeBtn && typeof closeBtn.focus === 'function') {
        closeBtn.focus();
      }
    } else {
      if (veilEl) {
        veilEl.hidden = true;
      }
      if (appShell && 'inert' in appShell) {
        appShell.inert = false;
      }

      restoreTabIdentity();
      isDisguised = false;

      doc.querySelectorAll('[data-toggle-disguise]').forEach((btn) => {
        btn.setAttribute('aria-pressed', 'false');
      });

      try {
        onAfterRestore?.();
      } catch {
        // Ignore callback failure
      }

      if (
        lastFocusedBeforeVeil &&
        typeof lastFocusedBeforeVeil.focus === 'function' &&
        doc.contains(lastFocusedBeforeVeil)
      ) {
        lastFocusedBeforeVeil.focus();
      }
      lastFocusedBeforeVeil = null;
    }

    return isDisguised;
  }

  function executeSafeWipe({ andExit = false } = {}) {
    if (storage) {
      try {
        const keysToRemove = [];
        for (let i = 0; i < storage.length; i += 1) {
          const key = storage.key(i);
          if (key && key.startsWith(STORAGE_PREFIX)) {
            keysToRemove.push(key);
          }
        }
        keysToRemove.forEach((key) => storage.removeItem(key));
      } catch {
        // Ignore storage errors
      }
    }

    try {
      globalThis.sessionStorage?.clear();
    } catch {
      // Ignore sessionStorage errors
    }

    try {
      if (globalThis.caches && typeof globalThis.caches.keys === 'function') {
        globalThis.caches.keys().then((names) =>
          Promise.all(names.map((name) => globalThis.caches.delete(name)))
        ).catch(() => {});
      }
    } catch {
      // Ignore Cache API errors
    }

    currentPreset = DISGUISE_PRESETS[0];
    applyTheme('light', { persist: false });
    syncPresetSelector();

    try {
      onWipeComplete?.();
    } catch {
      // Never block wipe or exit if callback fails
    }

    if (andExit) {
      triggerQuickExit();
      return;
    }

    const msg = 'All local Solace data on this browser has been cleared.';
    showToast?.(msg);
    announce?.(msg);
  }

  // Apply initial persisted state immediately
  applyTheme(currentTheme, { persist: false });
  syncPresetSelector();

  if (doc) {
    const veilEl = doc.getElementById('privacy-veil');
    if (veilEl) {
      renderNeutralVeil(veilEl, currentPreset);
    }

    // Delegated click handlers for persistent and dynamically mounted controls
    doc.addEventListener('click', (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;

      if (target.closest('[data-quick-exit]')) {
        event.preventDefault();
        triggerQuickExit();
        return;
      }

      if (target.closest('[data-toggle-disguise]')) {
        event.preventDefault();
        toggleDisguise();
        return;
      }

      if (target.closest('[data-close-disguise]') || target.closest('#btn-close-privacy-veil')) {
        event.preventDefault();
        toggleDisguise(false);
        return;
      }

      if (target.closest('[data-toggle-theme]')) {
        event.preventDefault();
        const next = applyTheme(currentTheme === 'evening' ? 'light' : 'evening');
        const msg =
          next === 'evening' ? 'Evening low-glare theme enabled.' : 'Soft daylight theme enabled.';
        announce?.(msg);
        showToast?.(msg);
        return;
      }

      if (target.closest('[data-open-privacy]')) {
        // Fallback open if app.js did not already reveal #data-modal
        const modal = doc.getElementById('data-modal');
        if (modal && modal.hidden) {
          modal.hidden = false;
          const firstFocusable = modal.querySelector('button, [href], input, select, textarea');
          if (firstFocusable && typeof firstFocusable.focus === 'function') {
            firstFocusable.focus();
          }
        }
      }
    });

    // Disguise preset selector listener (delegated so it works even if rendered later)
    doc.addEventListener('change', (event) => {
      const target = event.target;
      if (target && target.id === 'disguise-preset-select') {
        const chosen = setDisguisePreset(target.value);
        const msg = `Cover screen preset set to ${chosen.label}.`;
        announce?.(msg);
        showToast?.(msg);
      }
    });

    // Triple-Shift Quick Exit shortcut (NEVER bind Quick Exit to Escape!)
    doc.addEventListener('keydown', (event) => {
      if (event.key === 'Shift') {
        if (event.repeat) return;
        const now = Date.now();
        shiftTimestamps = shiftTimestamps.filter((ts) => now - ts <= DEFAULT_TRIPLE_SHIFT_WINDOW_MS);
        shiftTimestamps.push(now);
        if (isTripleShiftPress(shiftTimestamps, now, DEFAULT_TRIPLE_SHIFT_WINDOW_MS)) {
          shiftTimestamps = [];
          triggerQuickExit();
        }
        return;
      }

      // Any non-Shift keypress resets the consecutive Shift sequence to prevent accidental typing triggers
      shiftTimestamps = [];

      // Escape only closes the local cover veil if open — NEVER triggers Quick Exit
      if (event.key === 'Escape' && isDisguised) {
        event.preventDefault();
        toggleDisguise(false);
      }
    });
  }

  return {
    triggerQuickExit,
    toggleDisguise,
    applyTheme,
    executeSafeWipe,
    getDisguisePreset,
    setDisguisePreset,
    getTheme
  };
}
