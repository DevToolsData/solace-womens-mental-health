import {
  ACUTE_RESET_FLOW,
  ARMOR_CHECKIN_DATA,
  PATTERN_DECODER_DOMAINS,
  INCIDENT_CONTEXT_TAGS,
  SAFETY_BOUNDARY_SCRIPTS,
  DIGITAL_HYGIENE_AUDITS,
  PERSONAL_SAFETY_PLAN_FIELDS,
  REGIONAL_CRISIS_DIRECTORY
} from './data-safety.js';

const STORAGE_KEYS = {
  vault: 'solace_safety_vault_v1',
  vaultMeta: 'solace_safety_vault_meta_v1',
  hygiene: 'solace_safety_hygiene_v1',
  plan: 'solace_safety_plan_v1',
  customScripts: 'solace_custom_scripts_v1',
  armorLog: 'solace_armor_log_v1'
};

const PBKDF2_ITERATIONS = 150000;

/* -------------------------------------------------------------------------- */
/* Pure Helpers & Web Crypto                                                  */
/* -------------------------------------------------------------------------- */

function defaultEscapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function bytesToBase64(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < arr.length; i += chunkSize) {
    binary += String.fromCharCode(...arr.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToBytes(base64) {
  const binary = atob(String(base64));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveAesGcmKey(passphrase, saltBytes, iterations = PBKDF2_ITERATIONS) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto API is unavailable in this environment.');
  }
  const encoder = new TextEncoder();
  const baseKey = await subtle.importKey(
    'raw',
    encoder.encode(passphrase),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );
  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations,
      hash: 'SHA-256'
    },
    baseKey,
    {
      name: 'AES-GCM',
      length: 256
    },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypts a UTF-8 plaintext string using PBKDF2 (SHA-256, 150,000 iterations)
 * and AES-GCM (256-bit) with random 16-byte salt and 12-byte IV.
 * Returns a JSON-serializable bundle with base64-encoded binary fields.
 */
export async function encryptVaultPayload(plaintext, passphrase) {
  if (typeof plaintext !== 'string') {
    throw new TypeError('Plaintext must be a string.');
  }
  if (typeof passphrase !== 'string' || passphrase.length === 0) {
    throw new Error('Passphrase is required.');
  }
  const cryptoObj = globalThis.crypto;
  if (!cryptoObj?.subtle || typeof cryptoObj.getRandomValues !== 'function') {
    throw new Error('Web Crypto API is unavailable in this environment.');
  }

  const salt = cryptoObj.getRandomValues(new Uint8Array(16));
  const iv = cryptoObj.getRandomValues(new Uint8Array(12));
  const key = await deriveAesGcmKey(passphrase, salt, PBKDF2_ITERATIONS);

  const encoded = new TextEncoder().encode(plaintext);
  const cipherBuffer = await cryptoObj.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded
  );

  return {
    v: 1,
    alg: 'AES-GCM',
    kdf: 'PBKDF2',
    hash: 'SHA-256',
    iterations: PBKDF2_ITERATIONS,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(cipherBuffer))
  };
}

/**
 * Decrypts a bundle returned by encryptVaultPayload (accepts object or JSON string).
 * Rejects if the passphrase is incorrect or the payload is corrupted.
 */
export async function decryptVaultPayload(bundle, passphrase) {
  if (typeof passphrase !== 'string' || passphrase.length === 0) {
    throw new Error('Passphrase is required.');
  }
  const parsed = typeof bundle === 'string' ? JSON.parse(bundle) : bundle;
  if (!parsed || typeof parsed !== 'object' || !parsed.salt || !parsed.iv || !parsed.ciphertext) {
    throw new Error('Invalid encrypted vault bundle.');
  }

  const cryptoObj = globalThis.crypto;
  if (!cryptoObj?.subtle) {
    throw new Error('Web Crypto API is unavailable in this environment.');
  }

  const salt = base64ToBytes(parsed.salt);
  const iv = base64ToBytes(parsed.iv);
  const ciphertext = base64ToBytes(parsed.ciphertext);
  const iterations = Number(parsed.iterations) || PBKDF2_ITERATIONS;

  const key = await deriveAesGcmKey(passphrase, salt, iterations);
  try {
    const plainBuffer = await cryptoObj.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      ciphertext
    );
    return new TextDecoder().decode(plainBuffer);
  } catch {
    throw new Error('Could not decrypt vault payload. Please check your passphrase.');
  }
}

function getEntryTimestamp(entry) {
  const raw = entry?.occurredAt || entry?.timestamp || entry?.createdAt || '';
  const ms = Date.parse(raw);
  return { raw: String(raw), ms: Number.isNaN(ms) ? 0 : ms };
}

function formatExportTimestamp(raw) {
  if (!raw) return 'Unspecified time';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw);
  return d.toISOString().replace('T', ' ').replace(/\.\d{3}Z$/, ' UTC');
}

function resolveContextLabel(entry) {
  if (entry?.contextLabel) return String(entry.contextLabel).trim();
  const tagId = entry?.contextTag || entry?.context || '';
  if (!tagId) return 'General';
  const found = Array.isArray(INCIDENT_CONTEXT_TAGS)
    ? INCIDENT_CONTEXT_TAGS.find((t) => t.id === tagId)
    : null;
  return found ? found.label : String(tagId);
}

/**
 * Formats incident vault entries into a clean chronological .txt timeline.
 * When includePrivate is false (default), strictly includes ONLY timestamp,
 * context tag, location/channel, observable facts & verbatim quotes, and
 * evidence note — NEVER private emotional/body notes.
 */
export function formatIncidentExport(entries, { includePrivate = false } = {}) {
  const safeEntries = Array.isArray(entries) ? entries.filter(Boolean) : [];
  const sorted = [...safeEntries].sort((a, b) => getEntryTimestamp(a).ms - getEntryTimestamp(b).ms);

  const lines = [
    '============================================================',
    includePrivate
      ? 'REALITY-ANCHOR TIMELINE — FULL PERSONAL COPY'
      : 'REALITY-ANCHOR TIMELINE — FACTS-ONLY EXPORT',
    '============================================================',
    `Exported: ${formatExportTimestamp(new Date().toISOString())}`,
    `Total entries: ${sorted.length}`,
    includePrivate
      ? 'Scope: Includes observable facts AND private emotional/body notes.'
      : 'Scope: Observable facts, timestamps, context, and evidence notes only.',
    '------------------------------------------------------------',
    ''
  ];

  if (sorted.length === 0) {
    lines.push('No incident entries recorded.');
    return lines.join('\n');
  }

  sorted.forEach((entry, idx) => {
    const ts = getEntryTimestamp(entry);
    const context = resolveContextLabel(entry);
    const location = String(entry.location ?? entry.channel ?? '').trim();
    const facts = String(entry.facts ?? entry.observableFacts ?? '').trim();
    const evidence = String(entry.evidenceNote ?? entry.evidence ?? '').trim();
    const privateNotes = String(entry.privateNotes ?? entry.privateFeelings ?? entry.feelings ?? '').trim();

    lines.push(`Entry ${idx + 1}`);
    lines.push(`Timestamp: ${formatExportTimestamp(ts.raw)}`);
    lines.push(`Context: ${context}`);
    if (location) {
      lines.push(`Location / Channel: ${location}`);
    }
    lines.push('Observable Facts & Verbatim Quotes:');
    lines.push(facts || '(None recorded)');
    if (evidence) {
      lines.push(`Evidence / Metadata Note: ${evidence}`);
    }

    if (includePrivate && privateNotes) {
      lines.push('Private Emotional / Body Notes (Personal):');
      lines.push(privateNotes);
    }

    lines.push('');
    lines.push('------------------------------------------------------------');
    lines.push('');
  });

  return lines.join('\n').trimEnd() + '\n';
}

/**
 * Formats a Personal Safety Plan into a clean, readable .txt document.
 * Handles populated fields cleanly and empty states gracefully.
 */
export function formatSafetyPlanExport(planData, fields = PERSONAL_SAFETY_PLAN_FIELDS) {
  const data = planData && typeof planData === 'object' ? planData : {};
  const safeFields = Array.isArray(fields) ? fields : [];

  const lines = [
    '============================================================',
    'PERSONAL SAFETY PLAN (LOCAL COPY)',
    '============================================================',
    `Exported: ${formatExportTimestamp(new Date().toISOString())}`,
    'Privacy reminder: Store this copy only in a place that feels safe for you.',
    '------------------------------------------------------------',
    ''
  ];

  let populatedCount = 0;

  safeFields.forEach((field) => {
    if (!field || !field.id) return;
    const value = String(data[field.id] ?? '').trim();
    if (!value) return;
    populatedCount += 1;
    lines.push(`${field.label || field.id}:`);
    lines.push(value);
    lines.push('');
  });

  if (populatedCount === 0) {
    lines.push('No safety plan sections have been filled in yet.');
    lines.push('You can add only the details that feel helpful whenever you have a calm moment.');
    lines.push('');
  }

  return lines.join('\n').trimEnd() + '\n';
}

/* -------------------------------------------------------------------------- */
/* Internal Browser Utilities                                                 */
/* -------------------------------------------------------------------------- */

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function readJsonStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function prefersReducedMotion() {
  return Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
}

function toDatetimeLocalValue(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatReadableDateTime(raw) {
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw || '');
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
}

function downloadTextFile(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return Boolean(ok);
  } catch {
    return false;
  }
}

function scrollAndFocus(selector) {
  requestAnimationFrame(() => {
    const el = document.querySelector(selector);
    if (!el) return;
    el.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start'
    });
    const heading = el.querySelector('h2, h3, [tabindex="-1"]') || el;
    if (!heading.hasAttribute('tabindex')) {
      heading.setAttribute('tabindex', '-1');
    }
    heading.focus({ preventScroll: true });
  });
}

function sanitizePhoneHref(rawPhone) {
  const cleaned = String(rawPhone || '').replace(/[^+\d]/g, '');
  return cleaned ? `tel:${cleaned}` : '';
}

function sanitizeSmsHref(rawSms, smsBody) {
  const cleaned = String(rawSms || '').replace(/[^+\d]/g, '');
  if (!cleaned) return '';
  if (smsBody) {
    return `sms:${cleaned}?body=${encodeURIComponent(String(smsBody))}`;
  }
  return `sms:${cleaned}`;
}

function bindTablistKeyboard(tablistEl, onSelectTab) {
  tablistEl.addEventListener('keydown', (e) => {
    const tabs = Array.from(tablistEl.querySelectorAll('[role="tab"]'));
    const idx = tabs.indexOf(document.activeElement);
    if (idx === -1) return;

    let nextIdx = idx;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = tabs.length - 1;
    else return;

    e.preventDefault();
    const nextTab = tabs[nextIdx];
    nextTab.focus();
    onSelectTab(nextTab);
  });
}

/* -------------------------------------------------------------------------- */
/* Main Mount Entrypoint                                                      */
/* -------------------------------------------------------------------------- */

export function mountSafetyFeatures({
  containers = {},
  navigateTo = () => {},
  showToast = () => {},
  announce = () => {},
  escapeHtml = defaultEscapeHtml,
  getShield = () => null
} = {}) {
  const esc = typeof escapeHtml === 'function' ? escapeHtml : defaultEscapeHtml;
  const notify = (msg) => {
    showToast?.(msg);
    announce?.(msg);
  };

  const resetCallbacks = [];
  let activateVaultTabFn = null;
  let activateSupportTabFn = null;

  /* ------------------------------------------------------------------------ */
  /* 1. TODAY VIEW: "Set Down the Armor" & "Something Just Happened" Launcher */
  /* ------------------------------------------------------------------------ */
  if (containers.todayArmor) {
    const container = containers.todayArmor;
    const selectedTags = new Set();
    let promptMode = 'release'; // 'release' | 'compassion'
    let promptIdx = 0;

    const releasePrompts = Array.isArray(ARMOR_CHECKIN_DATA?.releasePrompts)
      ? ARMOR_CHECKIN_DATA.releasePrompts
      : [];
    const compassionPrompts = Array.isArray(ARMOR_CHECKIN_DATA?.fierceCompassionPrompts)
      ? ARMOR_CHECKIN_DATA.fierceCompassionPrompts
      : [];
    const loadTags = Array.isArray(ARMOR_CHECKIN_DATA?.loadTags)
      ? ARMOR_CHECKIN_DATA.loadTags
      : [];

    function getActivePrompts() {
      return promptMode === 'compassion' ? compassionPrompts : releasePrompts;
    }

    function getCurrentPromptText() {
      const list = getActivePrompts();
      if (list.length === 0) return '';
      return list[promptIdx % list.length];
    }

    container.innerHTML = `
      <div class="safety-stack">
        <article class="card armor-hero-callout" aria-labelledby="acute-launch-heading">
          <div class="armor-hero-copy">
            <span class="pill pill-terracotta">Zero-Typing Somatic Relief</span>
            <h2 id="acute-launch-heading" class="card-title">Something Just Happened</h2>
            <p class="card-desc">
              Had a jarring encounter on transit, at work, online, or at home? Pause for 90 seconds to steady your body first—no forms, no explaining required.
            </p>
          </div>
          <div class="armor-hero-actions">
            <button type="button" class="btn btn-terracotta" id="btn-launch-acute-reset">
              Start 90-Second Acute Reset
            </button>
          </div>
        </article>

        <article class="card card-elevated armor-card" aria-labelledby="armor-heading">
          <div class="card-header">
            <div>
              <span class="pill pill-plum">No Streaks &middot; Zero Guilt</span>
              <h2 id="armor-heading" class="card-title">${esc(ARMOR_CHECKIN_DATA?.title || 'Set Down the Armor')}</h2>
              <p class="card-desc">${esc(ARMOR_CHECKIN_DATA?.subtitle || 'Vigilance is real, invisible labor. Acknowledge what you carried today so your nervous system can stand down.')}</p>
            </div>
          </div>

          <form id="armor-checkin-form" class="stack-md">
            <fieldset class="fieldset">
              <legend class="field-label">What safety work did your nervous system carry today? <span class="hint">(tap any that fit)</span></legend>
              <div class="chip-grid" id="armor-load-tags" role="group" aria-label="Daily safety work tags">
                ${loadTags.map((tag) => `
                  <button
                    type="button"
                    class="chip chip-plum"
                    data-armor-tag="${esc(tag.id)}"
                    aria-pressed="false"
                  >${esc(tag.label)}</button>
                `).join('')}
              </div>
            </fieldset>

            <div class="armor-prompt-box">
              <div class="armor-prompt-head">
                <div class="segmented-control" role="group" aria-label="Decompression cue style">
                  <button type="button" class="seg-btn is-selected" data-armor-mode="release" aria-pressed="true">
                    Somatic Release Cue
                  </button>
                  <button type="button" class="seg-btn" data-armor-mode="compassion" aria-pressed="false">
                    Fierce Self-Compassion
                  </button>
                </div>
                <button type="button" class="btn btn-ghost btn-sm" id="btn-cycle-armor-prompt">
                  Show Another Cue
                </button>
              </div>
              <p class="armor-prompt-text" id="armor-prompt-text" aria-live="polite">${esc(getCurrentPromptText())}</p>
            </div>

            <div class="field">
              <label class="field-label" for="armor-note-input">
                One quiet line to set down tonight <span class="hint">(completely optional)</span>
              </label>
              <input
                type="text"
                id="armor-note-input"
                class="text-input"
                maxlength="240"
                placeholder="e.g., I made it home safely; my jaw can unclench now."
              >
            </div>

            <div class="form-footer">
              <button type="submit" class="btn btn-primary">Save Evening Check-In</button>
              <p class="form-feedback" id="armor-feedback" role="status" aria-live="polite"></p>
            </div>
          </form>

          <div class="armor-history-wrap" id="armor-history-wrap"></div>
        </article>
      </div>
    `;

    const promptTextEl = container.querySelector('#armor-prompt-text');
    const feedbackEl = container.querySelector('#armor-feedback');
    const noteInput = container.querySelector('#armor-note-input');
    const historyWrap = container.querySelector('#armor-history-wrap');

    function renderArmorHistory() {
      const logs = readJsonStorage(STORAGE_KEYS.armorLog, []);
      if (!Array.isArray(logs) || logs.length === 0) {
        historyWrap.innerHTML = '';
        return;
      }
      const recent = logs.slice(0, 3);
      historyWrap.innerHTML = `
        <div class="armor-history-head">
          <h3 class="subheading">Recent Decompressions</h3>
          <span class="small-note">Stored locally only</span>
        </div>
        <ul class="timeline-list">
          ${recent.map((item) => {
            const labels = (item.loadTags || [])
              .map((id) => loadTags.find((t) => t.id === id)?.label || id)
              .join(' · ');
            return `
              <li class="timeline-item armor-history-item">
                <div class="timeline-top">
                  <span>${esc(formatReadableDateTime(item.createdAt))}</span>
                  <button type="button" class="mini-btn" data-delete-armor="${esc(item.id)}" aria-label="Remove evening check-in">
                    Remove
                  </button>
                </div>
                ${labels ? `<p class="timeline-moods">${esc(labels)}</p>` : ''}
                ${item.note ? `<p class="timeline-note">${esc(item.note)}</p>` : ''}
              </li>
            `;
          }).join('')}
        </ul>
      `;
    }

    container.querySelector('#btn-launch-acute-reset')?.addEventListener('click', () => {
      navigateTo('breathe');
      scrollAndFocus('#solace-acute-reset');
      announce('Opened 90-second acute somatic reset.');
    });

    // Focus-preserving tag toggles
    container.querySelector('#armor-load-tags')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-armor-tag]');
      if (!btn) return;
      const id = btn.dataset.armorTag;
      if (selectedTags.has(id)) {
        selectedTags.delete(id);
        btn.classList.remove('is-selected');
        btn.setAttribute('aria-pressed', 'false');
      } else {
        selectedTags.add(id);
        btn.classList.add('is-selected');
        btn.setAttribute('aria-pressed', 'true');
      }
    });

    // Focus-preserving mode toggles
    container.querySelectorAll('[data-armor-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        promptMode = btn.dataset.armorMode;
        promptIdx = 0;
        container.querySelectorAll('[data-armor-mode]').forEach((b) => {
          const active = b.dataset.armorMode === promptMode;
          b.classList.toggle('is-selected', active);
          b.setAttribute('aria-pressed', String(active));
        });
        promptTextEl.textContent = getCurrentPromptText();
      });
    });

    container.querySelector('#btn-cycle-armor-prompt')?.addEventListener('click', () => {
      const list = getActivePrompts();
      if (list.length === 0) return;
      promptIdx = (promptIdx + 1) % list.length;
      promptTextEl.textContent = getCurrentPromptText();
    });

    container.querySelector('#armor-checkin-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const note = noteInput.value.trim();
      const tagsArr = Array.from(selectedTags);
      if (tagsArr.length === 0 && !note) {
        feedbackEl.textContent = 'Tap at least one load tag or add a brief line whenever you are ready.';
        return;
      }
      const logs = readJsonStorage(STORAGE_KEYS.armorLog, []);
      const next = [
        {
          id: uid('armor'),
          createdAt: new Date().toISOString(),
          loadTags: tagsArr,
          promptMode,
          promptText: getCurrentPromptText(),
          note
        },
        ...(Array.isArray(logs) ? logs : [])
      ].slice(0, 30);

      writeJsonStorage(STORAGE_KEYS.armorLog, next);
      selectedTags.clear();
      container.querySelectorAll('[data-armor-tag]').forEach((b) => {
        b.classList.remove('is-selected');
        b.setAttribute('aria-pressed', 'false');
      });
      noteInput.value = '';
      feedbackEl.textContent = 'Saved locally. You carried enough today—it is okay to soften now.';
      renderArmorHistory();
      notify('Evening armor check-in saved.');
    });

    historyWrap.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-delete-armor]');
      if (!btn) return;
      const id = btn.dataset.deleteArmor;
      const logs = readJsonStorage(STORAGE_KEYS.armorLog, []);
      const filtered = (Array.isArray(logs) ? logs : []).filter((item) => item.id !== id);
      writeJsonStorage(STORAGE_KEYS.armorLog, filtered);
      renderArmorHistory();
      notify('Evening check-in removed.');
    });

    renderArmorHistory();
    resetCallbacks.push(() => {
      selectedTags.clear();
      container.querySelectorAll('[data-armor-tag]').forEach((b) => {
        b.classList.remove('is-selected');
        b.setAttribute('aria-pressed', 'false');
      });
      noteInput.value = '';
      feedbackEl.textContent = '';
      renderArmorHistory();
    });
  }

  /* ------------------------------------------------------------------------ */
  /* 2. BREATHE VIEW: "Something Just Happened" 90-Second Acute Somatic Reset */
  /* ------------------------------------------------------------------------ */
  if (containers.breatheAcute) {
    const container = containers.breatheAcute;
    const steps = Array.isArray(ACUTE_RESET_FLOW?.steps) ? ACUTE_RESET_FLOW.steps : [];
    const postActions = Array.isArray(ACUTE_RESET_FLOW?.postActions) ? ACUTE_RESET_FLOW.postActions : [];

    let currentStepIdx = 0;
    let remainingSec = steps[0]?.durationSec || 30;
    let running = false;
    let timerId = null;

    container.innerHTML = `
      <article class="card card-elevated acute-reset-card" aria-labelledby="acute-reset-heading">
        <div class="card-header">
          <div>
            <span class="pill pill-terracotta">90-Second Somatic Stabilizer</span>
            <h2 id="acute-reset-heading" class="card-title">${esc(ACUTE_RESET_FLOW?.title || 'Something Just Happened — Acute Reset')}</h2>
            <p class="card-desc">${esc(ACUTE_RESET_FLOW?.subtitle || 'One gentle step at a time. No typing needed—skip or pause whenever you choose.')}</p>
          </div>
          <span class="pill pill-sage" id="acute-step-counter">Step 1 of ${Math.max(steps.length, 1)}</span>
        </div>

        <div class="callout acute-validation-banner" role="note">
          <strong>Your nervous system did its job:</strong>
          <span>${esc(ACUTE_RESET_FLOW?.validationNote || 'Shaking, freezing, going quiet, or smiling politely during threat are involuntary survival reflexes—never consent or weakness.')}</span>
        </div>

        <div class="acute-step-pills" id="acute-step-pills" role="group" aria-label="Acute reset steps">
          ${steps.map((step, i) => `
            <button
              type="button"
              class="acute-step-pill ${i === 0 ? 'is-active' : ''}"
              data-acute-step="${i}"
              aria-pressed="${i === 0 ? 'true' : 'false'}"
            >
              <span class="acute-pill-num">${i + 1}</span>
              <span>${esc(String(step.title || '').replace(/^\d+\.\s*/, ''))}</span>
            </button>
          `).join('')}
        </div>

        <div class="acute-stage" id="acute-stage">
          <div class="acute-timer-visual" id="acute-timer-visual" aria-hidden="true">
            <div class="acute-timer-ring" id="acute-timer-ring">
              <span class="acute-timer-value" id="acute-timer-value">${esc(String(remainingSec))}s</span>
            </div>
            <div class="acute-progress-track">
              <div class="acute-progress-fill" id="acute-progress-fill" style="width: 0%"></div>
            </div>
          </div>

          <div class="acute-copy">
            <h3 class="acute-step-title" id="acute-step-title"></h3>
            <p class="acute-step-cue" id="acute-step-cue" aria-live="polite"></p>
            <p class="acute-step-action" id="acute-step-action"></p>
            <p class="small-note acute-reduced-note" id="acute-reduced-note"></p>

            <div class="acute-controls">
              <button type="button" class="btn btn-primary" id="btn-acute-toggle">Start This Step</button>
              <button type="button" class="btn btn-secondary" id="btn-acute-next">Next Step</button>
              <button type="button" class="btn btn-ghost btn-sm" id="btn-acute-restart">Start Over</button>
            </div>
          </div>
        </div>

        <div class="acute-post-section">
          <h3 class="subheading">When your breathing softens, choose only what feels helpful:</h3>
          <div class="acute-post-grid" id="acute-post-grid">
            ${postActions.map((act) => `
              <button
                type="button"
                class="acute-post-card"
                data-acute-action="${esc(act.targetAction)}"
              >
                <strong>${esc(act.label)}</strong>
                <span>${esc(act.description)}</span>
              </button>
            `).join('')}
          </div>
          <div class="callout callout-sage acute-rest-card" id="acute-rest-card" hidden>
            <strong>Permission to just rest.</strong>
            <p>You do not have to reply, explain, confront anyone, or log details right now. Drinking water, sitting still, or closing this tab is completely enough.</p>
          </div>
        </div>
      </article>
    `;

    const counterEl = container.querySelector('#acute-step-counter');
    const titleEl = container.querySelector('#acute-step-title');
    const cueEl = container.querySelector('#acute-step-cue');
    const actionEl = container.querySelector('#acute-step-action');
    const reducedNoteEl = container.querySelector('#acute-reduced-note');
    const timerValEl = container.querySelector('#acute-timer-value');
    const progressFillEl = container.querySelector('#acute-progress-fill');
    const timerRingEl = container.querySelector('#acute-timer-ring');
    const toggleBtn = container.querySelector('#btn-acute-toggle');
    const nextBtn = container.querySelector('#btn-acute-next');
    const restCard = container.querySelector('#acute-rest-card');

    function pauseTimer() {
      running = false;
      clearInterval(timerId);
      timerId = null;
      timerRingEl.classList.remove('is-running');
      toggleBtn.textContent = remainingSec > 0 ? 'Resume Step' : 'Start This Step';
    }

    function renderAcuteStep() {
      const step = steps[currentStepIdx];
      if (!step) return;
      counterEl.textContent = `Step ${currentStepIdx + 1} of ${steps.length}`;
      titleEl.textContent = step.title;
      cueEl.textContent = step.cue;
      actionEl.textContent = step.somaticAction;
      reducedNoteEl.textContent = step.reducedMotionNote || '';
      timerValEl.textContent = `${remainingSec}s`;

      const total = Math.max(step.durationSec || 30, 1);
      const pct = Math.min(100, Math.max(0, Math.round(((total - remainingSec) / total) * 100)));
      progressFillEl.style.width = `${pct}%`;

      nextBtn.textContent = currentStepIdx < steps.length - 1 ? 'Next Step' : 'Finish Reset';

      container.querySelectorAll('[data-acute-step]').forEach((btn) => {
        const idx = Number(btn.dataset.acuteStep);
        const active = idx === currentStepIdx;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    }

    function selectStep(idx, autoStart = false) {
      pauseTimer();
      currentStepIdx = Math.max(0, Math.min(idx, steps.length - 1));
      remainingSec = steps[currentStepIdx]?.durationSec || 30;
      renderAcuteStep();
      toggleBtn.textContent = 'Start This Step';
      if (autoStart) startTimer();
    }

    function startTimer() {
      if (steps.length === 0) return;
      if (remainingSec <= 0) {
        remainingSec = steps[currentStepIdx]?.durationSec || 30;
      }
      running = true;
      toggleBtn.textContent = 'Pause';
      if (!prefersReducedMotion()) {
        timerRingEl.classList.add('is-running');
      }
      clearInterval(timerId);
      timerId = setInterval(() => {
        remainingSec -= 1;
        if (remainingSec <= 0) {
          remainingSec = 0;
          renderAcuteStep();
          if (currentStepIdx < steps.length - 1) {
            selectStep(currentStepIdx + 1, true);
            announce(`Moving to step ${currentStepIdx + 1}: ${steps[currentStepIdx].title}`);
          } else {
            pauseTimer();
            toggleBtn.textContent = 'Repeat Step';
            announce('90-second acute reset complete. Take your time.');
          }
          return;
        }
        renderAcuteStep();
      }, 1000);
    }

    container.querySelector('#acute-step-pills')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-acute-step]');
      if (!btn) return;
      selectStep(Number(btn.dataset.acuteStep), false);
    });

    toggleBtn?.addEventListener('click', () => {
      if (running) pauseTimer();
      else startTimer();
    });

    nextBtn?.addEventListener('click', () => {
      if (currentStepIdx < steps.length - 1) {
        selectStep(currentStepIdx + 1, false);
      } else {
        pauseTimer();
        restCard.hidden = false;
        announce('You have completed the acute reset steps.');
      }
    });

    container.querySelector('#btn-acute-restart')?.addEventListener('click', () => {
      restCard.hidden = true;
      selectStep(0, false);
    });

    container.querySelector('#acute-post-grid')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-acute-action]');
      if (!btn) return;
      const target = btn.dataset.acuteAction;
      pauseTimer();
      if (target === 'log') {
        navigateTo('reflect');
        activateVaultTabFn?.('vault');
        scrollAndFocus('#solace-reality-anchor');
      } else if (target === 'scripts') {
        navigateTo('boundaries');
        scrollAndFocus('#solace-safety-scripts');
      } else if (target === 'breathe') {
        scrollAndFocus('#pacer-heading');
      } else {
        restCard.hidden = false;
        announce('Permission to rest. Nothing else is required right now.');
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && running) pauseTimer();
    });

    renderAcuteStep();
    resetCallbacks.push(() => {
      pauseTimer();
      restCard.hidden = true;
      selectStep(0, false);
    });
  }

  /* ------------------------------------------------------------------------ */
  /* 3. JOURNAL VIEW: Reality-Anchor Incident Vault & Pattern Decoder         */
  /* ------------------------------------------------------------------------ */
  if (containers.journalVault) {
    const container = containers.journalVault;
    const domains = Array.isArray(PATTERN_DECODER_DOMAINS) ? PATTERN_DECODER_DOMAINS : [];
    const contextTags = Array.isArray(INCIDENT_CONTEXT_TAGS) ? INCIDENT_CONTEXT_TAGS : [];

    let activeSubTab = 'vault'; // 'vault' | 'decoder'
    let vaultEntries = [];
    let vaultPassphrase = null; // Held in memory only while unlocked
    let isEncryptedStored = false;
    let isLocked = false;
    let confirmWipeStep = false;
    let confirmForgotStep = false;
    let decoderRevealed = false;
    let activeDomainId = domains[0]?.id || '';

    function syncVaultFromStorage() {
      const stored = readJsonStorage(STORAGE_KEYS.vault, null);
      if (stored && stored.encrypted === true && stored.bundle) {
        isEncryptedStored = true;
        isLocked = !vaultPassphrase;
        if (isLocked) vaultEntries = [];
      } else if (stored && Array.isArray(stored.entries)) {
        isEncryptedStored = false;
        isLocked = false;
        vaultEntries = stored.entries;
      } else {
        isEncryptedStored = false;
        isLocked = false;
        vaultEntries = [];
      }
    }

    async function persistVault() {
      const meta = {
        locked: isEncryptedStored,
        entryCount: vaultEntries.length,
        updatedAt: new Date().toISOString()
      };
      if (isEncryptedStored && vaultPassphrase) {
        const bundle = await encryptVaultPayload(JSON.stringify(vaultEntries), vaultPassphrase);
        writeJsonStorage(STORAGE_KEYS.vault, { encrypted: true, bundle });
        writeJsonStorage(STORAGE_KEYS.vaultMeta, meta);
      } else {
        writeJsonStorage(STORAGE_KEYS.vault, { encrypted: false, entries: vaultEntries });
        writeJsonStorage(STORAGE_KEYS.vaultMeta, meta);
      }
    }

    container.innerHTML = `
      <article class="card card-elevated safety-vault-shell" aria-labelledby="reality-anchor-heading">
        <div class="card-header">
          <div>
            <span class="pill pill-sage">Private Reality Anchor</span>
            <h2 id="reality-anchor-heading" class="card-title">Reality-Anchor Vault &amp; Pattern Decoder</h2>
            <p class="card-desc">
              Capture objective facts before self-doubt sets in—or explore common manipulation patterns at your own pace.
            </p>
          </div>
        </div>

        <div class="safety-tablist" role="tablist" aria-label="Reality anchor tools" id="vault-tablist">
          <button
            type="button"
            role="tab"
            id="tab-reality-vault"
            class="safety-tab is-active"
            aria-selected="true"
            aria-controls="panel-reality-vault"
            data-vault-tab="vault"
          >Reality-Anchor Incident Vault</button>
          <button
            type="button"
            role="tab"
            id="tab-pattern-decoder"
            class="safety-tab"
            aria-selected="false"
            aria-controls="panel-pattern-decoder"
            data-vault-tab="decoder"
          >Coercive Control &amp; Pattern Decoder</button>
        </div>

        <!-- Sub-panel A: Incident Vault -->
        <div id="panel-reality-vault" role="tabpanel" aria-labelledby="tab-reality-vault" class="safety-tabpanel">
          <div id="vault-dynamic-region"></div>
        </div>

        <!-- Sub-panel B: Pattern Decoder -->
        <div id="panel-pattern-decoder" role="tabpanel" aria-labelledby="tab-pattern-decoder" class="safety-tabpanel" hidden>
          <div id="decoder-curtain" class="decoder-curtain">
            <span class="pill pill-amber">Content Notice &middot; Opt-In</span>
            <h3 class="subheading">Coercive Control &amp; Manipulation Pattern Decoder</h3>
            <p class="card-desc">
              This guide contains plain-language descriptions of gaslighting, DARVO, boundary pushing, and coercion.
              There are no diagnostic scores or labels—just calm reality anchors you can read one pattern at a time and hide anytime.
            </p>
            <button type="button" class="btn btn-primary" id="btn-show-decoder">
              Show Pattern Decoder
            </button>
          </div>

          <div id="decoder-content-wrap" hidden>
            <div class="decoder-top-row">
              <p class="small-note">Zero scores, zero pressure. Select one pattern at a time.</p>
              <button type="button" class="btn btn-soft btn-sm" id="btn-hide-decoder">
                Hide Pattern Decoder
              </button>
            </div>

            <div class="decoder-domain-pills" id="decoder-domain-pills" role="group" aria-label="Manipulation pattern domains">
              ${domains.map((dom, idx) => `
                <button
                  type="button"
                  class="chip chip-plum ${idx === 0 ? 'is-selected' : ''}"
                  data-decoder-domain="${esc(dom.id)}"
                  aria-pressed="${idx === 0 ? 'true' : 'false'}"
                >${esc(dom.title)}</button>
              `).join('')}
            </div>

            <div id="decoder-domain-detail" class="decoder-detail-card" aria-live="polite"></div>
          </div>
        </div>
      </article>
    `;

    const tablist = container.querySelector('#vault-tablist');
    const vaultPanel = container.querySelector('#panel-reality-vault');
    const decoderPanel = container.querySelector('#panel-pattern-decoder');
    const vaultRegion = container.querySelector('#vault-dynamic-region');
    const decoderCurtain = container.querySelector('#decoder-curtain');
    const decoderWrap = container.querySelector('#decoder-content-wrap');
    const decoderDetail = container.querySelector('#decoder-domain-detail');

    function setActiveVaultSubTab(tabKey) {
      activeSubTab = tabKey;
      tablist.querySelectorAll('[role="tab"]').forEach((t) => {
        const active = t.dataset.vaultTab === tabKey;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
        t.tabIndex = active ? 0 : -1;
      });
      vaultPanel.hidden = tabKey !== 'vault';
      decoderPanel.hidden = tabKey !== 'decoder';
    }
    activateVaultTabFn = setActiveVaultSubTab;

    tablist.addEventListener('click', (e) => {
      const tab = e.target.closest('[role="tab"]');
      if (!tab) return;
      setActiveVaultSubTab(tab.dataset.vaultTab);
    });
    bindTablistKeyboard(tablist, (tab) => setActiveVaultSubTab(tab.dataset.vaultTab));

    function renderDecoderDomain() {
      const dom = domains.find((d) => d.id === activeDomainId) || domains[0];
      if (!dom) return;
      decoderDetail.innerHTML = `
        ${dom.contentWarning ? `<p class="small-note decoder-cw"><strong>Topic note:</strong> ${esc(dom.contentWarning)}</p>` : ''}
        <h3 class="card-title">${esc(dom.title)}</h3>
        <p class="decoder-summary">${esc(dom.summary)}</p>

        <div class="decoder-columns">
          <div class="decoder-box">
            <h4>Recognizable Examples</h4>
            <ul>
              ${(dom.examples || []).map((ex) => `<li>${esc(ex)}</li>`).join('')}
            </ul>
          </div>
          <div class="decoder-box">
            <h4>Common Body &amp; Nervous-System Signals</h4>
            <ul>
              ${(dom.bodySignals || []).map((sig) => `<li>${esc(sig)}</li>`).join('')}
            </ul>
          </div>
        </div>

        <div class="callout callout-sage decoder-reality-anchor">
          <strong>Reality Anchor:</strong>
          <p>${esc(dom.realityAnchor)}</p>
        </div>

        <div class="decoder-next-steps">
          <h4>Gentle, Non-Prescriptive Options</h4>
          <ul>
            ${(dom.gentleNextSteps || []).map((step) => `<li>${esc(step)}</li>`).join('')}
          </ul>
          <div class="decoder-action-row">
            <button type="button" class="btn btn-secondary btn-sm" data-decoder-jump="breathe">Steady My Body First</button>
            <button type="button" class="btn btn-soft btn-sm" data-decoder-jump="vault">Log Observable Facts</button>
          </div>
        </div>
      `;
    }

    container.querySelector('#btn-show-decoder')?.addEventListener('click', () => {
      decoderRevealed = true;
      decoderCurtain.hidden = true;
      decoderWrap.hidden = false;
      renderDecoderDomain();
      container.querySelector('#btn-hide-decoder')?.focus();
    });

    container.querySelector('#btn-hide-decoder')?.addEventListener('click', () => {
      decoderRevealed = false;
      decoderWrap.hidden = true;
      decoderCurtain.hidden = false;
      container.querySelector('#btn-show-decoder')?.focus();
    });

    // Focus-preserving domain selection
    container.querySelector('#decoder-domain-pills')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-decoder-domain]');
      if (!btn) return;
      activeDomainId = btn.dataset.decoderDomain;
      container.querySelectorAll('[data-decoder-domain]').forEach((b) => {
        const active = b.dataset.decoderDomain === activeDomainId;
        b.classList.toggle('is-selected', active);
        b.setAttribute('aria-pressed', String(active));
      });
      renderDecoderDomain();
    });

    decoderDetail.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-decoder-jump]');
      if (!btn) return;
      if (btn.dataset.decoderJump === 'breathe') {
        navigateTo('breathe');
        scrollAndFocus('#solace-acute-reset');
      } else {
        setActiveVaultSubTab('vault');
        container.querySelector('#tab-reality-vault')?.focus();
      }
    });

    function renderVaultRegion() {
      syncVaultFromStorage();
      const meta = readJsonStorage(STORAGE_KEYS.vaultMeta, { entryCount: vaultEntries.length });

      if (isLocked) {
        vaultRegion.innerHTML = `
          <div class="vault-lock-panel">
            <span class="pill pill-plum">AES-GCM 256-Bit Encrypted &middot; Locked</span>
            <h3 class="subheading">Your Reality-Anchor Vault is locked</h3>
            <p class="card-desc">
              Enter your passphrase to view, add, or export entries (${esc(String(meta.entryCount ?? 0))} saved locally).
              Your passphrase stays only in memory and locks automatically if you hide this tab.
            </p>
            <form id="vault-unlock-form" class="vault-pass-form">
              <div class="field">
                <label class="field-label" for="vault-unlock-pass">Vault Passphrase</label>
                <input type="password" id="vault-unlock-pass" class="text-input" autocomplete="current-password" required>
              </div>
              <div class="form-footer">
                <button type="submit" class="btn btn-primary">Unlock Vault</button>
                <p class="form-feedback" id="vault-unlock-feedback" role="status" aria-live="polite"></p>
              </div>
            </form>

            <div class="vault-forgot-wrap">
              ${confirmForgotStep ? `
                <p class="small-note"><strong>Are you sure?</strong> Clearing removes encrypted entries permanently from this browser.</p>
                <div class="vault-inline-actions">
                  <button type="button" class="btn btn-terracotta btn-sm" id="btn-confirm-clear-locked">Yes, Clear Locked Vault</button>
                  <button type="button" class="btn btn-soft btn-sm" id="btn-cancel-clear-locked">Cancel</button>
                </div>
              ` : `
                <button type="button" class="btn btn-ghost btn-sm" id="btn-forgot-vault">
                  Forgot passphrase? Clear locked vault
                </button>
              `}
            </div>
          </div>
        `;
        return;
      }

      const sortedEntries = [...vaultEntries].sort(
        (a, b) => getEntryTimestamp(b).ms - getEntryTimestamp(a).ms
      );

      vaultRegion.innerHTML = `
        <div class="vault-status-bar">
          <div class="vault-status-info">
            <span class="pill ${isEncryptedStored ? 'pill-plum' : 'pill-sage'}">
              ${isEncryptedStored ? 'Passphrase Lock Active (AES-GCM)' : 'Local Browser Storage'}
            </span>
            <span class="small-note">${sortedEntries.length} ${sortedEntries.length === 1 ? 'entry' : 'entries'}</span>
          </div>
          <div class="vault-status-actions">
            ${isEncryptedStored ? `
              <button type="button" class="btn btn-secondary btn-sm" id="btn-lock-vault-now">Lock Vault Now</button>
              <button type="button" class="btn btn-ghost btn-sm" id="btn-remove-vault-lock">Remove Lock</button>
            ` : `
              <button type="button" class="btn btn-secondary btn-sm" id="btn-toggle-pass-setup" aria-expanded="false" aria-controls="vault-pass-setup">
                Protect with Passphrase (AES-GCM)
              </button>
            `}
          </div>
        </div>

        <form id="vault-pass-setup" class="vault-pass-setup" hidden>
          <p class="small-note">
            Encrypts your incident vault locally using Web Crypto PBKDF2 + AES-GCM (256-bit). Remember this passphrase—there is no cloud recovery.
          </p>
          <div class="two-col">
            <div class="field">
              <label class="field-label" for="vault-new-pass">Choose Passphrase (min 6 characters)</label>
              <input type="password" id="vault-new-pass" class="text-input" minlength="6" autocomplete="new-password" required>
            </div>
            <div class="field">
              <label class="field-label" for="vault-confirm-pass">Confirm Passphrase</label>
              <input type="password" id="vault-confirm-pass" class="text-input" minlength="6" autocomplete="new-password" required>
            </div>
          </div>
          <div class="form-footer">
            <button type="submit" class="btn btn-primary btn-sm">Encrypt &amp; Enable Lock</button>
            <button type="button" class="btn btn-ghost btn-sm" id="btn-cancel-pass-setup">Cancel</button>
            <p class="form-feedback" id="vault-pass-feedback" role="status" aria-live="polite"></p>
          </div>
        </form>

        <form id="vault-entry-form" class="stack-md vault-entry-form">
          <div class="two-col">
            <div class="field">
              <label class="field-label" for="vault-timestamp">Date &amp; Time</label>
              <input type="datetime-local" id="vault-timestamp" class="text-input" value="${esc(toDatetimeLocalValue())}" required>
            </div>
            <div class="field">
              <label class="field-label" for="vault-context">Context</label>
              <select id="vault-context" class="select-input">
                ${contextTags.map((tag) => `<option value="${esc(tag.id)}">${esc(tag.label)}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="field">
            <label class="field-label" for="vault-location">Location or Digital Channel <span class="hint">(optional)</span></label>
            <input type="text" id="vault-location" class="text-input" maxlength="140" placeholder="e.g., Bus route 14, Teams DM, kitchen, Instagram DMs">
          </div>

          <div class="vault-facts-section">
            <div class="field">
              <label class="field-label" for="vault-facts">
                What happened (observable facts &amp; verbatim quotes)
              </label>
              <textarea
                id="vault-facts"
                class="textarea-input"
                rows="3"
                placeholder="Who was present, exact words used, dates, and concrete actions..."
                required
              ></textarea>
            </div>

            <div class="field">
              <label class="field-label" for="vault-evidence">Evidence reminder <span class="hint">(optional)</span></label>
              <input
                type="text"
                id="vault-evidence"
                class="text-input"
                maxlength="200"
                placeholder="e.g., Saved screenshot #4 in encrypted drive; witness Maya was nearby"
              >
              <p class="small-note vault-evidence-tip">
                <strong>Metadata tip:</strong> If safe, save original uncropped screenshots showing timestamps, handles, and URLs outside this browser—HR, platforms, and courts often require original files.
              </p>
            </div>
          </div>

          <div class="vault-private-section">
            <div class="vault-private-head">
              <label class="field-label" for="vault-private">How I felt / body reaction</label>
              <span class="pill pill-plum">Private &mdash; Excluded from Factual Exports</span>
            </div>
            <textarea
              id="vault-private"
              class="textarea-input"
              rows="2"
              placeholder="e.g., Chest tightened, froze up, doubted myself afterward..."
            ></textarea>
          </div>

          <div class="form-footer">
            <button type="submit" class="btn btn-primary">Save Reality Anchor</button>
            <p class="form-feedback" id="vault-form-feedback" role="status" aria-live="polite"></p>
          </div>
        </form>

        <div class="vault-export-bar">
          <div class="vault-export-buttons">
            <button type="button" class="btn btn-secondary btn-sm" id="btn-export-facts" ${sortedEntries.length === 0 ? 'disabled' : ''}>
              Export Facts Only (.txt)
            </button>
            <button type="button" class="btn btn-soft btn-sm" id="btn-export-full" ${sortedEntries.length === 0 ? 'disabled' : ''}>
              Export Full Copy (.txt)
            </button>
            ${confirmWipeStep ? `
              <span class="vault-confirm-wipe" role="group" aria-label="Confirm export and wipe">
                <button type="button" class="btn btn-terracotta btn-sm" id="btn-confirm-export-wipe">
                  Confirm: Export Facts &amp; Wipe Vault
                </button>
                <button type="button" class="btn btn-ghost btn-sm" id="btn-cancel-export-wipe">Cancel</button>
              </span>
            ` : `
              <button type="button" class="btn btn-danger-outline btn-sm" id="btn-start-export-wipe" ${sortedEntries.length === 0 ? 'disabled' : ''}>
                Export Facts &amp; Wipe Vault
              </button>
            `}
          </div>
        </div>

        <div class="vault-entries-list" id="vault-entries-list">
          ${sortedEntries.length === 0
            ? `<div class="empty-state">No reality-anchor entries saved yet. Your notes stay strictly on this device.</div>`
            : sortedEntries.map((entry) => `
              <article class="vault-entry-card">
                <div class="vault-entry-meta">
                  <div>
                    <span class="pill pill-sage">${esc(resolveContextLabel(entry))}</span>
                    <span class="small-note">${esc(formatReadableDateTime(entry.occurredAt || entry.createdAt))}</span>
                    ${entry.location ? `<span class="small-note">&middot; ${esc(entry.location)}</span>` : ''}
                  </div>
                  <button type="button" class="mini-btn" data-delete-vault-entry="${esc(entry.id)}" aria-label="Delete incident entry">
                    Remove
                  </button>
                </div>
                <p class="vault-entry-facts">${esc(entry.facts)}</p>
                ${entry.evidenceNote ? `<p class="small-note"><strong>Evidence note:</strong> ${esc(entry.evidenceNote)}</p>` : ''}
                ${entry.privateNotes ? `
                  <div class="vault-entry-private">
                    <span class="small-note"><strong>Private body/emotional note (excluded from factual exports):</strong></span>
                    <p>${esc(entry.privateNotes)}</p>
                  </div>
                ` : ''}
              </article>
            `).join('')
          }
        </div>
      `;
    }

    // Event delegation for Vault region
    vaultRegion.addEventListener('click', async (e) => {
      const target = e.target;

      if (target.closest('#btn-toggle-pass-setup')) {
        const btn = target.closest('#btn-toggle-pass-setup');
        const form = vaultRegion.querySelector('#vault-pass-setup');
        if (form) {
          const opening = form.hidden;
          form.hidden = !opening;
          btn.setAttribute('aria-expanded', String(opening));
          if (opening) form.querySelector('#vault-new-pass')?.focus();
        }
        return;
      }

      if (target.closest('#btn-cancel-pass-setup')) {
        const form = vaultRegion.querySelector('#vault-pass-setup');
        const btn = vaultRegion.querySelector('#btn-toggle-pass-setup');
        if (form) form.hidden = true;
        if (btn) {
          btn.setAttribute('aria-expanded', 'false');
          btn.focus();
        }
        return;
      }

      if (target.closest('#btn-lock-vault-now')) {
        vaultPassphrase = null;
        vaultEntries = [];
        isLocked = true;
        confirmWipeStep = false;
        renderVaultRegion();
        notify('Reality-Anchor Vault locked.');
        return;
      }

      if (target.closest('#btn-remove-vault-lock')) {
        isEncryptedStored = false;
        vaultPassphrase = null;
        await persistVault();
        renderVaultRegion();
        notify('Passphrase lock removed. Entries remain local to this browser.');
        return;
      }

      if (target.closest('#btn-forgot-vault')) {
        confirmForgotStep = true;
        renderVaultRegion();
        return;
      }

      if (target.closest('#btn-cancel-clear-locked')) {
        confirmForgotStep = false;
        renderVaultRegion();
        return;
      }

      if (target.closest('#btn-confirm-clear-locked')) {
        localStorage.removeItem(STORAGE_KEYS.vault);
        localStorage.removeItem(STORAGE_KEYS.vaultMeta);
        vaultPassphrase = null;
        vaultEntries = [];
        isEncryptedStored = false;
        isLocked = false;
        confirmForgotStep = false;
        renderVaultRegion();
        notify('Locked vault cleared from this browser.');
        return;
      }

      if (target.closest('#btn-export-facts')) {
        const content = formatIncidentExport(vaultEntries, { includePrivate: false });
        const stamp = new Date().toISOString().slice(0, 10);
        downloadTextFile(`solace-factual-timeline-${stamp}.txt`, content);
        notify('Downloaded facts-only timeline (private feelings excluded).');
        return;
      }

      if (target.closest('#btn-export-full')) {
        const content = formatIncidentExport(vaultEntries, { includePrivate: true });
        const stamp = new Date().toISOString().slice(0, 10);
        downloadTextFile(`solace-full-timeline-${stamp}.txt`, content);
        notify('Downloaded full personal timeline copy.');
        return;
      }

      if (target.closest('#btn-start-export-wipe')) {
        confirmWipeStep = true;
        renderVaultRegion();
        vaultRegion.querySelector('#btn-confirm-export-wipe')?.focus();
        return;
      }

      if (target.closest('#btn-cancel-export-wipe')) {
        confirmWipeStep = false;
        renderVaultRegion();
        vaultRegion.querySelector('#btn-start-export-wipe')?.focus();
        return;
      }

      if (target.closest('#btn-confirm-export-wipe')) {
        const content = formatIncidentExport(vaultEntries, { includePrivate: false });
        const stamp = new Date().toISOString().slice(0, 10);
        downloadTextFile(`solace-factual-timeline-${stamp}.txt`, content);
        localStorage.removeItem(STORAGE_KEYS.vault);
        localStorage.removeItem(STORAGE_KEYS.vaultMeta);
        vaultEntries = [];
        vaultPassphrase = null;
        isEncryptedStored = false;
        isLocked = false;
        confirmWipeStep = false;
        renderVaultRegion();
        notify('Facts-only timeline exported and vault wiped from this browser.');
        return;
      }

      const delBtn = target.closest('[data-delete-vault-entry]');
      if (delBtn) {
        const id = delBtn.dataset.deleteVaultEntry;
        vaultEntries = vaultEntries.filter((item) => item.id !== id);
        await persistVault();
        renderVaultRegion();
        notify('Entry removed from vault.');
      }
    });

    vaultRegion.addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.target;

      if (form.id === 'vault-unlock-form') {
        const passInput = form.querySelector('#vault-unlock-pass');
        const fb = form.querySelector('#vault-unlock-feedback');
        const pass = passInput?.value || '';
        const stored = readJsonStorage(STORAGE_KEYS.vault, null);
        if (!stored?.bundle) return;
        try {
          const plaintext = await decryptVaultPayload(stored.bundle, pass);
          const parsed = JSON.parse(plaintext);
          vaultEntries = Array.isArray(parsed) ? parsed : [];
          vaultPassphrase = pass;
          isLocked = false;
          confirmForgotStep = false;
          renderVaultRegion();
          notify('Reality-Anchor Vault unlocked.');
        } catch {
          if (fb) fb.textContent = 'That passphrase did not unlock the vault. Please try again.';
        }
        return;
      }

      if (form.id === 'vault-pass-setup') {
        const p1 = form.querySelector('#vault-new-pass')?.value || '';
        const p2 = form.querySelector('#vault-confirm-pass')?.value || '';
        const fb = form.querySelector('#vault-pass-feedback');
        if (p1.length < 6) {
          if (fb) fb.textContent = 'Please use at least 6 characters.';
          return;
        }
        if (p1 !== p2) {
          if (fb) fb.textContent = 'Passphrases do not match yet.';
          return;
        }
        try {
          vaultPassphrase = p1;
          isEncryptedStored = true;
          await persistVault();
          renderVaultRegion();
          notify('Vault encrypted locally with AES-GCM.');
        } catch {
          if (fb) fb.textContent = 'Could not encrypt right now in this browser.';
        }
        return;
      }

      if (form.id === 'vault-entry-form') {
        const tsVal = form.querySelector('#vault-timestamp')?.value;
        const contextTag = form.querySelector('#vault-context')?.value || 'other';
        const location = form.querySelector('#vault-location')?.value.trim() || '';
        const facts = form.querySelector('#vault-facts')?.value.trim() || '';
        const evidenceNote = form.querySelector('#vault-evidence')?.value.trim() || '';
        const privateNotes = form.querySelector('#vault-private')?.value.trim() || '';
        const fb = form.querySelector('#vault-form-feedback');

        if (!facts) {
          if (fb) fb.textContent = 'Add even one brief factual line before saving.';
          return;
        }

        const occurredAt = tsVal ? new Date(tsVal).toISOString() : new Date().toISOString();
        const tagLabel = contextTags.find((t) => t.id === contextTag)?.label || contextTag;

        vaultEntries.unshift({
          id: uid('inc'),
          occurredAt,
          createdAt: new Date().toISOString(),
          contextTag,
          contextLabel: tagLabel,
          location,
          facts,
          evidenceNote,
          privateNotes
        });

        await persistVault();
        renderVaultRegion();
        const newFb = vaultRegion.querySelector('#vault-form-feedback');
        if (newFb) newFb.textContent = 'Saved locally as a reality anchor.';
        notify('Reality anchor saved locally.');
      }
    });

    // Auto-lock encrypted vault if tab is hidden for physical/shoulder-surfing privacy
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && isEncryptedStored && vaultPassphrase) {
        vaultPassphrase = null;
        vaultEntries = [];
        isLocked = true;
        renderVaultRegion();
      }
    });

    renderVaultRegion();
    resetCallbacks.push(() => {
      vaultEntries = [];
      vaultPassphrase = null;
      isEncryptedStored = false;
      isLocked = false;
      confirmWipeStep = false;
      confirmForgotStep = false;
      decoderRevealed = false;
      decoderWrap.hidden = true;
      decoderCurtain.hidden = false;
      renderVaultRegion();
    });
  }

  /* ------------------------------------------------------------------------ */
  /* 4. BOUNDARIES VIEW: Safety-Tiered Boundary & Script Studio               */
  /* ------------------------------------------------------------------------ */
  if (containers.boundariesStudio) {
    const container = containers.boundariesStudio;
    const baseScripts = Array.isArray(SAFETY_BOUNDARY_SCRIPTS) ? SAFETY_BOUNDARY_SCRIPTS : [];
    let activeTier = 'all';

    const tierMeta = {
      public: { label: 'Public & Transit', pill: 'pill-amber' },
      workplace: { label: 'Workplace Paper-Trail', pill: 'pill-plum' },
      'high-conflict': { label: 'High-Conflict / Grey Rock & BIFF', pill: 'pill-terracotta' }
    };

    container.innerHTML = `
      <article class="card card-elevated safety-scripts-card" aria-labelledby="safety-scripts-heading">
        <div class="section-header-row">
          <div>
            <span class="pill pill-amber">Power- &amp; Safety-Aware</span>
            <h2 id="safety-scripts-heading" class="card-title">Safety-Tiered Boundary &amp; De-Escalation Studio</h2>
            <p class="card-desc">
              Standard assertiveness advice can increase risk when power is unequal. Choose scripts matched to your actual safety context—and adapt freely.
            </p>
          </div>
          <div class="segmented-control safety-tier-filters" id="safety-tier-filters" role="group" aria-label="Filter scripts by safety tier">
            <button type="button" class="seg-btn is-selected" data-script-tier="all" aria-pressed="true">All</button>
            <button type="button" class="seg-btn" data-script-tier="public" aria-pressed="false">Public &amp; Transit</button>
            <button type="button" class="seg-btn" data-script-tier="workplace" aria-pressed="false">Workplace Paper-Trail</button>
            <button type="button" class="seg-btn" data-script-tier="high-conflict" aria-pressed="false">High-Conflict / Grey Rock &amp; BIFF</button>
          </div>
        </div>

        <div id="safety-scripts-grid" class="scripts-grid"></div>

        <details class="custom-script-details" id="custom-script-details">
          <summary class="custom-script-summary">Save My Own Private Script</summary>
          <form id="custom-script-form" class="stack-md custom-script-form">
            <div class="two-col">
              <div class="field">
                <label class="field-label" for="custom-script-tier">Safety Tier</label>
                <select id="custom-script-tier" class="select-input">
                  <option value="public">Public &amp; Transit</option>
                  <option value="workplace">Workplace Paper-Trail</option>
                  <option value="high-conflict">High-Conflict / Grey Rock &amp; BIFF</option>
                </select>
              </div>
              <div class="field">
                <label class="field-label" for="custom-script-title">Script Title</label>
                <input type="text" id="custom-script-title" class="text-input" maxlength="100" placeholder="e.g., Short reply to co-parent schedule change" required>
              </div>
            </div>
            <div class="field">
              <label class="field-label" for="custom-script-situation">When I'll use it <span class="hint">(optional)</span></label>
              <input type="text" id="custom-script-situation" class="text-input" maxlength="160" placeholder="e.g., When pressured to explain myself over text">
            </div>
            <div class="field">
              <label class="field-label" for="custom-script-body">Exact words to keep ready</label>
              <textarea id="custom-script-body" class="textarea-input" rows="3" placeholder="Write the exact short message or spoken line..." required></textarea>
            </div>
            <div class="field">
              <label class="field-label" for="custom-script-note">Personal safety reminder <span class="hint">(optional)</span></label>
              <input type="text" id="custom-script-note" class="text-input" maxlength="180" placeholder="e.g., Send once and mute notifications for 2 hours">
            </div>
            <div class="form-footer">
              <button type="submit" class="btn btn-primary btn-sm">Save Private Script</button>
              <p class="form-feedback" id="custom-script-feedback" role="status" aria-live="polite"></p>
            </div>
          </form>
        </details>
      </article>
    `;

    const scriptsGrid = container.querySelector('#safety-scripts-grid');
    const customFeedback = container.querySelector('#custom-script-feedback');

    function getAllScripts() {
      const custom = readJsonStorage(STORAGE_KEYS.customScripts, []);
      const validCustom = Array.isArray(custom) ? custom.map((s) => ({ ...s, isCustom: true })) : [];
      return [...validCustom, ...baseScripts];
    }

    function renderScripts() {
      const all = getAllScripts();
      const filtered = activeTier === 'all'
        ? all
        : all.filter((s) => s.tier === activeTier);

      if (filtered.length === 0) {
        scriptsGrid.innerHTML = `<div class="empty-state">No scripts in this tier yet.</div>`;
        return;
      }

      scriptsGrid.innerHTML = filtered.map((item) => {
        const meta = tierMeta[item.tier] || { label: item.tierLabel || 'Safety Script', pill: 'pill-sage' };
        const badgeLabel = item.tierLabel || meta.label;
        return `
          <article class="script-card safety-script-card">
            <div class="safety-script-top">
              <span class="pill ${meta.pill}">${esc(badgeLabel)}</span>
              ${item.isCustom ? `<span class="pill pill-sage">My Script</span>` : ''}
            </div>
            <h3 class="subheading">${esc(item.title)}</h3>
            ${item.situation ? `<p class="small-note">${esc(item.situation)}</p>` : ''}
            <blockquote class="script-quote">${esc(item.script)}</blockquote>
            ${item.safetyNote ? `
              <div class="script-safety-note" role="note">
                <strong>Safety context:</strong> ${esc(item.safetyNote)}
              </div>
            ` : ''}
            <div class="safety-script-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-copy-safety-script="${esc(item.id)}">
                Copy Script
              </button>
              ${item.isCustom ? `
                <button type="button" class="mini-btn" data-delete-custom-script="${esc(item.id)}">Remove</button>
              ` : ''}
            </div>
          </article>
        `;
      }).join('');
    }

    // Focus-preserving filter clicks
    container.querySelector('#safety-tier-filters')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-script-tier]');
      if (!btn) return;
      activeTier = btn.dataset.scriptTier;
      container.querySelectorAll('[data-script-tier]').forEach((b) => {
        const active = b.dataset.scriptTier === activeTier;
        b.classList.toggle('is-selected', active);
        b.setAttribute('aria-pressed', String(active));
      });
      renderScripts();
    });

    scriptsGrid.addEventListener('click', async (e) => {
      const copyBtn = e.target.closest('[data-copy-safety-script]');
      if (copyBtn) {
        const id = copyBtn.dataset.copySafetyScript;
        const found = getAllScripts().find((s) => s.id === id);
        if (!found) return;
        const ok = await copyText(found.script);
        if (ok) {
          const orig = copyBtn.textContent;
          copyBtn.textContent = 'Copied';
          notify(`Copied script: ${found.title}`);
          setTimeout(() => {
            if (copyBtn.isConnected) copyBtn.textContent = orig;
          }, 1800);
        } else {
          notify('Could not access clipboard—you can select and copy the text directly.');
        }
        return;
      }

      const delBtn = e.target.closest('[data-delete-custom-script]');
      if (delBtn) {
        const id = delBtn.dataset.deleteCustomScript;
        const custom = readJsonStorage(STORAGE_KEYS.customScripts, []);
        writeJsonStorage(
          STORAGE_KEYS.customScripts,
          (Array.isArray(custom) ? custom : []).filter((s) => s.id !== id)
        );
        renderScripts();
        notify('Custom script removed.');
      }
    });

    container.querySelector('#custom-script-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const tier = container.querySelector('#custom-script-tier').value;
      const title = container.querySelector('#custom-script-title').value.trim();
      const situation = container.querySelector('#custom-script-situation').value.trim();
      const script = container.querySelector('#custom-script-body').value.trim();
      const safetyNote = container.querySelector('#custom-script-note').value.trim();
      if (!title || !script) return;

      const custom = readJsonStorage(STORAGE_KEYS.customScripts, []);
      const next = [
        {
          id: uid('cscript'),
          tier,
          tierLabel: tierMeta[tier]?.label || tier,
          title,
          situation,
          script,
          safetyNote,
          createdAt: new Date().toISOString()
        },
        ...(Array.isArray(custom) ? custom : [])
      ];
      writeJsonStorage(STORAGE_KEYS.customScripts, next);
      e.target.reset();
      customFeedback.textContent = 'Saved locally to your script studio.';
      renderScripts();
      notify('Private script saved.');
    });

    renderScripts();
    resetCallbacks.push(() => {
      customFeedback.textContent = '';
      renderScripts();
    });
  }

  /* ------------------------------------------------------------------------ */
  /* 5. SUPPORT VIEW: Digital Hygiene, Personal Safety Plan & Crisis Hub      */
  /* ------------------------------------------------------------------------ */
  if (containers.supportHub) {
    const container = containers.supportHub;
    const audits = Array.isArray(DIGITAL_HYGIENE_AUDITS) ? DIGITAL_HYGIENE_AUDITS : [];
    const planFields = Array.isArray(PERSONAL_SAFETY_PLAN_FIELDS) ? PERSONAL_SAFETY_PLAN_FIELDS : [];
    const regionKeys = ['US', 'UK', 'CA', 'AU', 'GLOBAL'];
    const regionLabels = {
      US: 'United States',
      UK: 'United Kingdom',
      CA: 'Canada',
      AU: 'Australia',
      GLOBAL: 'Global & Takedown Tools'
    };

    let activeHubTab = 'hygiene'; // 'hygiene' | 'plan' | 'crisis'
    let activeRegion = 'US';
    let planAutosaveTimer = null;

    function getCheckedMap() {
      const saved = readJsonStorage(STORAGE_KEYS.hygiene, { checked: {} });
      return saved && typeof saved.checked === 'object' && saved.checked ? saved.checked : {};
    }

    function getPlanValues() {
      const saved = readJsonStorage(STORAGE_KEYS.plan, { values: {} });
      return saved && typeof saved.values === 'object' && saved.values ? saved.values : {};
    }

    function getRegionEntries(regionCode) {
      const entry = REGIONAL_CRISIS_DIRECTORY?.[regionCode];
      if (Array.isArray(entry)) return entry;
      if (entry && Array.isArray(entry.resources)) return entry.resources;
      if (entry && Array.isArray(entry.items)) return entry.items;
      return [];
    }

    const checkedMap = getCheckedMap();
    const initialPlanValues = getPlanValues();

    container.innerHTML = `
      <article class="card card-elevated safety-hub-card" aria-labelledby="safety-hub-heading">
        <div class="card-header">
          <div>
            <span class="pill pill-sage">Safety-Timed &amp; Verified</span>
            <h2 id="safety-hub-heading" class="card-title">Digital Safety, Personal Plan &amp; Regional Support Hub</h2>
            <p class="card-desc">
              Practical tech-hygiene checklists with safety-timing warnings, a local safety plan builder, and verified regional crisis &amp; image-takedown resources.
            </p>
          </div>
        </div>

        <div class="safety-tablist" role="tablist" aria-label="Safety support sections" id="support-hub-tablist">
          <button
            type="button"
            role="tab"
            id="safety-hub-tab-hygiene"
            class="safety-tab is-active"
            aria-selected="true"
            aria-controls="safety-hub-panel-hygiene"
            data-hub-tab="hygiene"
          >Safety-Timed Digital Hygiene</button>
          <button
            type="button"
            role="tab"
            id="safety-hub-tab-plan"
            class="safety-tab"
            aria-selected="false"
            aria-controls="safety-hub-panel-plan"
            data-hub-tab="plan"
          >Personal Safety Plan</button>
          <button
            type="button"
            role="tab"
            id="safety-hub-tab-crisis"
            class="safety-tab"
            aria-selected="false"
            aria-controls="safety-hub-panel-crisis"
            data-hub-tab="crisis"
          >Regional Crisis &amp; Takedown Hub</button>
        </div>

        <!-- Tab 1: Safety-Timed Digital Hygiene -->
        <div id="safety-hub-panel-hygiene" role="tabpanel" aria-labelledby="safety-hub-tab-hygiene" class="safety-tabpanel">
          <p class="small-note hygiene-intro">
            Move strictly at your own pace. Leaving items unchecked is completely valid—safety timing always comes before checking boxes.
          </p>
          <div class="hygiene-audits-stack" id="hygiene-audits-stack">
            ${audits.map((audit, idx) => {
              const items = Array.isArray(audit.items) ? audit.items : [];
              const doneCount = items.filter((it) => checkedMap[it.id]).length;
              return `
                <details class="hygiene-audit" data-audit-id="${esc(audit.id)}" ${idx === 0 ? 'open' : ''}>
                  <summary class="hygiene-audit-summary">
                    <span class="hygiene-audit-title">${esc(audit.title)}</span>
                    <span class="pill pill-sage" data-audit-progress="${esc(audit.id)}">${doneCount} of ${items.length} reviewed</span>
                  </summary>
                  <div class="hygiene-audit-body">
                    <div class="safety-timing-warning" role="note">
                      <strong>Safety-Timing Check First:</strong>
                      <p>${esc(audit.safetyTimingWarning)}</p>
                    </div>
                    <ul class="hygiene-items-list">
                      ${items.map((item) => `
                        <li class="hygiene-item">
                          <label class="hygiene-item-label">
                            <input
                              type="checkbox"
                              class="grounding-check"
                              data-hygiene-item="${esc(item.id)}"
                              data-parent-audit="${esc(audit.id)}"
                              ${checkedMap[item.id] ? 'checked' : ''}
                            >
                            <span class="hygiene-item-text">
                              <strong>${esc(item.label)}</strong>
                              ${item.detail ? `<span class="small-note">${esc(item.detail)}</span>` : ''}
                            </span>
                          </label>
                        </li>
                      `).join('')}
                    </ul>
                  </div>
                </details>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Tab 2: Personal Safety Plan Builder -->
        <div id="safety-hub-panel-plan" role="tabpanel" aria-labelledby="safety-hub-tab-plan" class="safety-tabpanel" hidden>
          <div class="safety-plan-header">
            <p class="card-desc">
              Fill in only the sections that feel useful to you. Everything saves automatically in this browser and can be exported anytime.
            </p>
            <div class="safety-plan-actions">
              <span class="autosave-indicator" id="safety-plan-autosave" role="status" aria-live="polite">Saved locally on this device</span>
              <button type="button" class="btn btn-secondary btn-sm" id="btn-download-safety-plan">
                Download Safety Plan (.txt)
              </button>
            </div>
          </div>

          <form id="personal-safety-plan-form" class="safety-plan-grid">
            ${planFields.map((field) => `
              <div class="field">
                <label class="field-label" for="sp-${esc(field.id)}">${esc(field.label)}</label>
                ${field.hint ? `<p class="small-note">${esc(field.hint)}</p>` : ''}
                <textarea
                  id="sp-${esc(field.id)}"
                  class="textarea-input"
                  rows="3"
                  data-plan-field="${esc(field.id)}"
                  placeholder="${esc(field.placeholder || '')}"
                >${esc(initialPlanValues[field.id] || '')}</textarea>
              </div>
            `).join('')}
          </form>
        </div>

        <!-- Tab 3: Verified Regional Crisis & Takedown Hub -->
        <div id="safety-hub-panel-crisis" role="tabpanel" aria-labelledby="safety-hub-tab-crisis" class="safety-tabpanel" hidden>
          <div class="takedown-highlight" role="note">
            <div>
              <span class="pill pill-terracotta">NCII &amp; AI Deepfake Rapid Takedown</span>
              <h3 class="subheading">Non-Consensual Intimate Images &amp; Deepfakes</h3>
              <p class="small-note">
                You can block intimate images from spreading using free on-device hashing (your photo never leaves your device) and report platforms that fail to honor the 48-hour U.S. TAKE IT DOWN Act removal rule.
              </p>
            </div>
            <div class="takedown-links">
              <a class="btn btn-primary btn-sm" href="https://stopncii.org" target="_blank" rel="noopener noreferrer">StopNCII.org (Global 18+)</a>
              <a class="btn btn-terracotta btn-sm" href="https://takeitdown.ftc.gov" target="_blank" rel="noopener noreferrer">FTC TAKE IT DOWN (48h Report)</a>
            </div>
          </div>

          <div class="segmented-control crisis-region-tabs" id="crisis-region-tabs" role="group" aria-label="Select country or region">
            ${regionKeys.map((code) => `
              <button
                type="button"
                class="seg-btn ${code === activeRegion ? 'is-selected' : ''}"
                data-crisis-region="${esc(code)}"
                aria-pressed="${code === activeRegion ? 'true' : 'false'}"
              >${esc(regionLabels[code] || code)}</button>
            `).join('')}
          </div>

          <div id="regional-crisis-grid" class="helpline-grid regional-crisis-grid"></div>
        </div>
      </article>
    `;

    const hubTablist = container.querySelector('#support-hub-tablist');
    const panelMap = {
      hygiene: container.querySelector('#safety-hub-panel-hygiene'),
      plan: container.querySelector('#safety-hub-panel-plan'),
      crisis: container.querySelector('#safety-hub-panel-crisis')
    };
    const autosaveEl = container.querySelector('#safety-plan-autosave');
    const regionalGrid = container.querySelector('#regional-crisis-grid');

    function setActiveHubTab(tabKey) {
      if (!panelMap[tabKey]) return;
      activeHubTab = tabKey;
      hubTablist.querySelectorAll('[role="tab"]').forEach((t) => {
        const active = t.dataset.hubTab === tabKey;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
        t.tabIndex = active ? 0 : -1;
      });
      Object.entries(panelMap).forEach(([k, el]) => {
        el.hidden = k !== tabKey;
      });
    }
    activateSupportTabFn = setActiveHubTab;

    hubTablist.addEventListener('click', (e) => {
      const tab = e.target.closest('[role="tab"]');
      if (!tab) return;
      setActiveHubTab(tab.dataset.hubTab);
    });
    bindTablistKeyboard(hubTablist, (tab) => setActiveHubTab(tab.dataset.hubTab));

    // Digital hygiene checkbox persistence (never replaces DOM -> focus preserved)
    container.querySelector('#hygiene-audits-stack')?.addEventListener('change', (e) => {
      const cb = e.target.closest('[data-hygiene-item]');
      if (!cb) return;
      const itemId = cb.dataset.hygieneItem;
      const auditId = cb.dataset.parentAudit;
      const map = getCheckedMap();
      if (cb.checked) map[itemId] = true;
      else delete map[itemId];
      writeJsonStorage(STORAGE_KEYS.hygiene, { checked: map, updatedAt: new Date().toISOString() });

      const audit = audits.find((a) => a.id === auditId);
      const badge = container.querySelector(`[data-audit-progress="${CSS.escape(auditId)}"]`);
      if (audit && badge) {
        const total = (audit.items || []).length;
        const done = (audit.items || []).filter((it) => map[it.id]).length;
        badge.textContent = `${done} of ${total} reviewed`;
      }
    });

    // Personal safety plan autosave
    function savePlanValuesNow() {
      const values = {};
      container.querySelectorAll('[data-plan-field]').forEach((ta) => {
        values[ta.dataset.planField] = ta.value;
      });
      writeJsonStorage(STORAGE_KEYS.plan, { values, updatedAt: new Date().toISOString() });
      if (autosaveEl) {
        autosaveEl.textContent = `Saved locally at ${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
      }
      return values;
    }

    container.querySelector('#personal-safety-plan-form')?.addEventListener('input', () => {
      if (autosaveEl) autosaveEl.textContent = 'Saving locally...';
      clearTimeout(planAutosaveTimer);
      planAutosaveTimer = setTimeout(savePlanValuesNow, 300);
    });

    container.querySelector('#personal-safety-plan-form')?.addEventListener('focusout', () => {
      clearTimeout(planAutosaveTimer);
      savePlanValuesNow();
    });

    container.querySelector('#btn-download-safety-plan')?.addEventListener('click', () => {
      const values = savePlanValuesNow();
      const content = formatSafetyPlanExport(values, planFields);
      const stamp = new Date().toISOString().slice(0, 10);
      downloadTextFile(`solace-personal-safety-plan-${stamp}.txt`, content);
      notify('Personal Safety Plan downloaded.');
    });

    // Regional Crisis Directory rendering
    function renderRegionalCrisis() {
      const list = getRegionEntries(activeRegion);
      if (list.length === 0) {
        regionalGrid.innerHTML = `<div class="empty-state">No resources listed for this region yet.</div>`;
        return;
      }

      regionalGrid.innerHTML = list.map((res) => {
        const telHref = sanitizePhoneHref(res.phone);
        const smsHref = sanitizeSmsHref(res.sms, res.smsBody);
        return `
          <article class="helpline-card regional-resource-card">
            ${res.availability ? `<span class="regional-meta-badge">${esc(res.availability)}</span>` : ''}
            <h3 class="helpline-name">${esc(res.name)}</h3>
            ${res.focus ? `<p class="regional-focus">${esc(res.focus)}</p>` : ''}
            ${res.note ? `<p class="helpline-desc">${esc(res.note)}</p>` : ''}
            <div class="crisis-action-row">
              ${telHref ? `
                <a class="btn btn-primary btn-sm crisis-action-btn" href="${esc(telHref)}">
                  Call ${esc(res.phone)}
                </a>
              ` : ''}
              ${smsHref ? `
                <a class="btn btn-secondary btn-sm crisis-action-btn" href="${esc(smsHref)}">
                  ${res.smsBody ? `Text ${esc(res.smsBody)} to ${esc(res.sms)}` : `Text ${esc(res.sms)}`}
                </a>
              ` : ''}
              ${res.url ? `
                <a class="btn btn-soft btn-sm crisis-action-btn" href="${esc(res.url)}" target="_blank" rel="noopener noreferrer">
                  Visit Website
                </a>
              ` : ''}
            </div>
          </article>
        `;
      }).join('');
    }

    // Focus-preserving region selector
    container.querySelector('#crisis-region-tabs')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-crisis-region]');
      if (!btn) return;
      activeRegion = btn.dataset.crisisRegion;
      container.querySelectorAll('[data-crisis-region]').forEach((b) => {
        const active = b.dataset.crisisRegion === activeRegion;
        b.classList.toggle('is-selected', active);
        b.setAttribute('aria-pressed', String(active));
      });
      renderRegionalCrisis();
    });

    renderRegionalCrisis();
    resetCallbacks.push(() => {
      container.querySelectorAll('[data-hygiene-item]').forEach((cb) => {
        cb.checked = false;
      });
      audits.forEach((audit) => {
        const badge = container.querySelector(`[data-audit-progress="${CSS.escape(audit.id)}"]`);
        if (badge) badge.textContent = `0 of ${(audit.items || []).length} reviewed`;
      });
      container.querySelectorAll('[data-plan-field]').forEach((ta) => {
        ta.value = '';
      });
      if (autosaveEl) autosaveEl.textContent = 'Local plan cleared';
    });
  }

  function resetAll() {
    resetCallbacks.forEach((fn) => {
      try {
        fn();
      } catch {
        // Keep other resets running
      }
    });
  }

  if (typeof globalThis.window?.addEventListener === 'function') {
    globalThis.window.addEventListener('solace:wiped', resetAll);
  }

  // Also support shield reference if needed for external orchestration
  void getShield;

  return {
    resetAll,
    openVaultTab: () => activateVaultTabFn?.('vault'),
    openDecoderTab: () => activateVaultTabFn?.('decoder'),
    openSupportTab: (tabKey) => activateSupportTabFn?.(tabKey)
  };
}
