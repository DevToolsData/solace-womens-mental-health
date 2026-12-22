import {
  AFFIRMATIONS,
  MOODS,
  ENERGY_LABELS,
  PHASE_LABELS,
  BREATH_PATTERNS,
  GROUNDING_STEPS,
  SOMATIC_AREAS,
  SYMPTOM_SIGNALS,
  PHASE_GUIDES,
  PROMPT_THEMES,
  THINKING_TRAPS,
  BOUNDARY_SCRIPTS,
  createStarterState
} from './data.js';
import { initSafetyShield } from './safety-shield.js';
import { mountSafetyFeatures } from './safety-features.js';

const STORAGE_KEY = 'solace_womens_mental_health_v1';
const VALID_LIFE_STAGES = new Set(['cycle', 'perimenopause', 'postpartum', 'general']);
const VALID_NERVOUS_STATES = new Set(['regulated', 'tender', 'activated', 'overwhelmed', 'depleted']);
const VALID_PHASES = new Set(Object.keys(PHASE_LABELS));
const VALID_BUCKETS = new Set(['today', 'wait', 'delegate', 'letgo']);

function createEmptyState() {
  return {
    lifeStage: 'cycle',
    checkins: [],
    rhythmLogs: [],
    journal: [],
    mentalLoad: [],
    carePlan: { signals: '', anchors: '', people: '', professionals: '' }
  };
}

function isValidIsoDate(val) {
  return typeof val === 'string' && !Number.isNaN(new Date(val).getTime());
}

function sanitizeImportedState(parsed, { requireRecognizedKey = false } = {}) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Invalid backup structure');
  }

  const recognizedKeys = ['lifeStage', 'checkins', 'rhythmLogs', 'journal', 'mentalLoad', 'carePlan'];
  if (requireRecognizedKey && !recognizedKeys.some((k) => Object.prototype.hasOwnProperty.call(parsed, k))) {
    throw new Error('File does not appear to be a Solace backup');
  }

  const lifeStage = VALID_LIFE_STAGES.has(parsed.lifeStage) ? parsed.lifeStage : 'cycle';

  const checkins = Array.isArray(parsed.checkins)
    ? parsed.checkins
        .filter((item) => item && typeof item === 'object')
        .map((item) => ({
          id: typeof item.id === 'string' && item.id.trim() ? item.id.slice(0, 64) : uid('chk'),
          createdAt: isValidIsoDate(item.createdAt) ? item.createdAt : new Date().toISOString(),
          moods: Array.isArray(item.moods)
            ? item.moods.filter((m) => typeof m === 'string' && m.trim()).slice(0, 20)
            : ['Grounded'],
          energy: Math.max(1, Math.min(5, Math.round(Number(item.energy) || 3))),
          nervousState: VALID_NERVOUS_STATES.has(item.nervousState) ? item.nervousState : 'regulated',
          phase: VALID_PHASES.has(item.phase) ? item.phase : 'general',
          note: typeof item.note === 'string' ? item.note.slice(0, 300) : ''
        }))
    : [];

  const rhythmLogs = Array.isArray(parsed.rhythmLogs)
    ? parsed.rhythmLogs
        .filter((item) => item && typeof item === 'object')
        .map((item) => ({
          id: typeof item.id === 'string' && item.id.trim() ? item.id.slice(0, 64) : uid('rhy'),
          createdAt: isValidIsoDate(item.createdAt) ? item.createdAt : new Date().toISOString(),
          phase: VALID_PHASES.has(item.phase) ? item.phase : 'general',
          signals: Array.isArray(item.signals)
            ? item.signals.filter((s) => typeof s === 'string' && s.trim()).slice(0, 20)
            : ['General observation'],
          note: typeof item.note === 'string' ? item.note.slice(0, 1000) : ''
        }))
    : [];

  const journal = Array.isArray(parsed.journal)
    ? parsed.journal
        .filter((item) => item && typeof item === 'object')
        .map((item) => {
          const base = {
            id: typeof item.id === 'string' && item.id.trim() ? item.id.slice(0, 64) : uid('jrn'),
            type: item.type === 'reframe' ? 'reframe' : 'reflection',
            createdAt: isValidIsoDate(item.createdAt) ? item.createdAt : new Date().toISOString(),
            theme: typeof item.theme === 'string' ? item.theme.slice(0, 120) : 'Reflection'
          };
          if (base.type === 'reframe') {
            return {
              ...base,
              heavy: typeof item.heavy === 'string' ? item.heavy.slice(0, 2000) : '',
              traps: Array.isArray(item.traps)
                ? item.traps.filter((t) => typeof t === 'string' && t.trim()).slice(0, 12)
                : [],
              kind: typeof item.kind === 'string' ? item.kind.slice(0, 2000) : ''
            };
          }
          return {
            ...base,
            prompt: typeof item.prompt === 'string' ? item.prompt.slice(0, 500) : '',
            body: typeof item.body === 'string' ? item.body.slice(0, 5000) : ''
          };
        })
    : [];

  const mentalLoad = Array.isArray(parsed.mentalLoad)
    ? parsed.mentalLoad
        .filter((item) => item && typeof item === 'object' && typeof item.text === 'string' && item.text.trim())
        .map((item) => ({
          id: typeof item.id === 'string' && item.id.trim() ? item.id.slice(0, 64) : uid('ml'),
          text: item.text.trim().slice(0, 300),
          bucket: VALID_BUCKETS.has(item.bucket) ? item.bucket : 'today',
          done: Boolean(item.done)
        }))
    : [];

  const rawCp = parsed.carePlan && typeof parsed.carePlan === 'object' ? parsed.carePlan : {};
  const carePlan = {
    signals: typeof rawCp.signals === 'string' ? rawCp.signals.slice(0, 2000) : '',
    anchors: typeof rawCp.anchors === 'string' ? rawCp.anchors.slice(0, 2000) : '',
    people: typeof rawCp.people === 'string' ? rawCp.people.slice(0, 2000) : '',
    professionals: typeof rawCp.professionals === 'string' ? rawCp.professionals.slice(0, 2000) : ''
  };

  return { lifeStage, checkins, rhythmLogs, journal, mentalLoad, carePlan };
}

// State Management
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createStarterState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    return sanitizeImportedState(parsed);
  } catch {
    return createStarterState();
  }
}

let state = loadState();
let safetyShield = null;
let safetyFeaturesApi = null;

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Could not save Solace state:', err);
  }
}

// Runtime UI state
let activeView = 'home';
let affirmationIndex = 0;
let selectedMoods = new Set(['Grounded']);
let selectedSymptoms = new Set();
let selectedTraps = new Set();
let activePhaseGuide = 'luteal';
let activePromptTheme = 'load';
let activePromptIdx = 0;
let activeScriptFilter = 'All';

// Breathing pacer state
let currentPatternKey = 'sigh';
let breathRunning = false;
let breathPaused = false;
let breathStepIdx = 0;
let breathSecondsLeft = 0;
let breathCycles = 0;
let breathIntervalId = null;

// Focus restoration & trapping for modals
let lastFocusedBeforeModal = null;
let activeModalEl = null;

// Helpers
function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatShortDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function formatDateTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

let toastTimer = null;
function hideToast() {
  clearTimeout(toastTimer);
  toastTimer = null;
  const toast = document.getElementById('toast');
  if (toast) {
    toast.hidden = true;
    toast.textContent = '';
  }
}

function showToast(message) {
  const veil = document.getElementById('privacy-veil');
  if (veil && !veil.hidden) return;
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
    toast.textContent = '';
  }, 3000);
}

function announce(message) {
  const el = document.getElementById('sr-announcer');
  if (!el || !message) return;
  el.textContent = '';
  requestAnimationFrame(() => {
    el.textContent = String(message);
  });
}

// Navigation & Greeting
function initHeaderAndGreeting() {
  const now = new Date();
  const hour = now.getHours();
  let greeting = 'Good evening';
  if (hour < 12) greeting = 'Good morning';
  else if (hour < 17) greeting = 'Good afternoon';

  const eyebrow = document.getElementById('greeting-eyebrow');
  if (eyebrow) eyebrow.textContent = `${greeting} · Your Private Sanctuary`;

  const dateLabel = document.getElementById('topbar-date-label');
  if (dateLabel) {
    dateLabel.textContent = now.toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric'
    });
  }

  document.getElementById('btn-new-affirmation')?.addEventListener('click', () => {
    affirmationIndex = (affirmationIndex + 1) % AFFIRMATIONS.length;
    const el = document.getElementById('daily-affirmation');
    if (el) el.textContent = AFFIRMATIONS[affirmationIndex];
  });

  document.getElementById('btn-focus-checkin')?.addEventListener('click', () => {
    const firstChip = document.querySelector('#mood-chip-grid .chip');
    firstChip?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    firstChip?.focus();
  });
}

function switchView(viewName, { updateHash = true, scrollTop = true } = {}) {
  const validViews = ['home', 'breathe', 'rhythm', 'reflect', 'boundaries', 'support'];
  const target = validViews.includes(viewName) ? viewName : 'home';
  activeView = target;

  if (target !== 'breathe' && breathRunning) {
    pauseBreathing();
  }

  document.querySelectorAll('.view').forEach((section) => {
    const isMatch = section.id === `view-${target}`;
    section.hidden = !isMatch;
    section.classList.toggle('is-active', isMatch);
  });

  document.querySelectorAll('[data-view]').forEach((btn) => {
    const isMatch = btn.dataset.view === target;
    btn.classList.toggle('is-active', isMatch);
    if (isMatch) {
      btn.setAttribute('aria-current', 'page');
    } else {
      btn.removeAttribute('aria-current');
    }
  });

  if (updateHash) {
    history.replaceState(null, '', `#${target}`);
  }

  const activeSection = document.getElementById(`view-${target}`);
  const heading = activeSection?.querySelector('h1');
  if (heading?.textContent) {
    announce(`Switched to ${heading.textContent.trim()}`);
  }

  const main = document.getElementById('main-content');
  if (main && scrollTop) {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    main.scrollTop = 0;
  }
}

function navigateTo(viewName, targetSelectorOrOpts) {
  const targetSelector =
    typeof targetSelectorOrOpts === 'string'
      ? targetSelectorOrOpts
      : targetSelectorOrOpts?.targetSelector || targetSelectorOrOpts?.focusSelector || '';

  switchView(viewName, { scrollTop: !targetSelector });

  if (targetSelector) {
    requestAnimationFrame(() => {
      const targetEl = document.querySelector(targetSelector);
      if (targetEl) {
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        targetEl.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        if (!targetEl.hasAttribute('tabindex')) {
          targetEl.setAttribute('tabindex', '-1');
        }
        targetEl.focus({ preventScroll: true });
      }
    });
  }
}

function initNavigation() {
  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  document.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.jump));
  });

  const initialHash = window.location.hash.replace('#', '');
  if (initialHash) {
    switchView(initialHash, { updateHash: false });
  }
}

// ==========================================
// MODULE 1: TODAY / EMOTIONAL CHECK-IN
// ==========================================
function syncMoodChips() {
  const grid = document.getElementById('mood-chip-grid');
  if (!grid) return;
  grid.querySelectorAll('.chip').forEach((btn) => {
    const selected = selectedMoods.has(btn.dataset.mood);
    btn.classList.toggle('is-selected', selected);
    btn.setAttribute('aria-pressed', String(selected));
  });
}

function renderMoodChips() {
  const grid = document.getElementById('mood-chip-grid');
  if (!grid) return;
  grid.innerHTML = MOODS.map((mood) => {
    const selected = selectedMoods.has(mood);
    return `<button type="button" class="chip ${selected ? 'is-selected' : ''}" data-mood="${escapeHtml(mood)}" aria-pressed="${selected}">${escapeHtml(mood)}</button>`;
  }).join('');

  grid.querySelectorAll('.chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = btn.dataset.mood;
      if (selectedMoods.has(m)) {
        if (selectedMoods.size > 1) selectedMoods.delete(m);
      } else {
        selectedMoods.add(m);
      }
      syncMoodChips();
    });
  });
}

function renderDashboardAnalytics() {
  const streakBadge = document.getElementById('checkin-streak-badge');
  const count = state.checkins.length;
  if (streakBadge) {
    streakBadge.textContent = `${count} ${count === 1 ? 'check-in' : 'check-ins'}`;
  }

  // 7-day SVG chart (oldest -> newest left-to-right; list newest-first)
  const sortedDesc = [...state.checkins].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const chartBox = document.getElementById('mood-chart-container');
  const recent = sortedDesc.slice(0, 7).reverse();

  if (chartBox) {
    if (recent.length === 0) {
      chartBox.innerHTML = '<div class="empty-state">Log your first check-in to see your 7-day energy &amp; mood rhythm here.</div>';
    } else {
      const width = 360;
      const height = 128;
      const padX = 24;
      const barAreaW = width - padX * 2;
      const step = barAreaW / Math.max(recent.length, 1);
      const barW = Math.min(34, step * 0.56);

      const bars = recent.map((entry, idx) => {
        const energy = Math.max(1, Math.min(5, Number(entry.energy) || 3));
        const barH = (energy / 5) * 74;
        const x = padX + idx * step + (step - barW) / 2;
        const y = 92 - barH;
        const fill =
          entry.nervousState === 'activated' || entry.nervousState === 'overwhelmed'
            ? 'var(--terracotta)'
            : entry.nervousState === 'depleted'
              ? 'var(--plum)'
              : 'var(--sage)';
        const label = formatShortDate(entry.createdAt);
        const moodsList = Array.isArray(entry.moods) ? entry.moods.join(', ') : '';
        return `
          <g>
            <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="7" fill="${fill}" fill-opacity="0.88">
              <title>${escapeHtml(label)}: Energy ${energy}/5 (${escapeHtml(moodsList)})</title>
            </rect>
            <text x="${(x + barW / 2).toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="600" fill="var(--text)">${energy}</text>
            <text x="${(x + barW / 2).toFixed(1)}" y="114" text-anchor="middle" font-size="10" fill="var(--text-muted)">${escapeHtml(label)}</text>
          </g>
        `;
      }).join('');

      chartBox.innerHTML = `
        <svg viewBox="0 0 ${width} ${height}" width="100%" height="128" role="img" aria-label="Energy levels across your last ${recent.length} check-ins">
          <line x1="16" y1="92" x2="${width - 16}" y2="92" stroke="var(--border)" stroke-width="1"/>
          ${bars}
        </svg>
      `;
    }
  }

  // Gentle compassionate insight
  const insightEl = document.getElementById('insight-callout');
  if (insightEl) {
    const latest = sortedDesc[0];
    if (!latest) {
      insightEl.textContent = 'Checking in for 10 seconds a day helps you spot emotional and hormonal patterns with compassion instead of guesswork.';
    } else if (latest.nervousState === 'activated' || latest.nervousState === 'overwhelmed') {
      insightEl.innerHTML = '<strong>Gentle nudge:</strong> Your nervous system signaled high activation recently. A 60-second <em>Physiological Sigh</em> in Breathe &amp; Ground can help downshift adrenaline right now.';
    } else if (latest.energy <= 2) {
      insightEl.innerHTML = '<strong>Gentle nudge:</strong> Your battery has been running low. Consider moving non-essential tasks to <em>Can Gently Wait</em> in Load &amp; Boundaries today.';
    } else if (latest.phase === 'luteal' || latest.phase === 'perimenopause' || latest.phase === 'postpartum') {
      insightEl.innerHTML = `<strong>Hormonal lens:</strong> You logged a <em>${escapeHtml(PHASE_LABELS[latest.phase])}</em> window. Extra sensitivity or lower stamina during this transition is real biology—be extra kind to yourself.`;
    } else {
      const recentSeven = sortedDesc.slice(0, 7);
      const avg = (recentSeven.reduce((s, c) => s + (Number(c.energy) || 3), 0) / Math.max(recentSeven.length, 1)).toFixed(1);
      insightEl.innerHTML = `<strong>Pattern note:</strong> Your recent average energy is <strong>${avg} / 5</strong>. Notice which small habits helped you feel steadier on your calmer days.`;
    }
  }

  // Latest check-in list
  const listEl = document.getElementById('recent-checkins-list');
  if (listEl) {
    const latestItems = sortedDesc.slice(0, 4);
    if (latestItems.length === 0) {
      listEl.innerHTML = '<li class="empty-state">No check-ins logged yet.</li>';
    } else {
      listEl.innerHTML = latestItems.map((c) => `
        <li class="timeline-item">
          <div class="timeline-top">
            <span>${escapeHtml(formatDateTime(c.createdAt))}</span>
            <span>Energy ${escapeHtml(c.energy)}/5 · ${escapeHtml(PHASE_LABELS[c.phase] || 'General')}</span>
          </div>
          <p class="timeline-moods">${escapeHtml((c.moods || []).join(', '))}</p>
          ${c.note ? `<p class="timeline-note">${escapeHtml(c.note)}</p>` : ''}
        </li>
      `).join('');
    }
  }
}

function initCheckinForm() {
  renderMoodChips();
  renderDashboardAnalytics();

  const energyInput = document.getElementById('energy-range');
  const energyLabel = document.getElementById('energy-label');
  energyInput?.addEventListener('input', () => {
    if (energyLabel) energyLabel.textContent = ENERGY_LABELS[energyInput.value] || `${energyInput.value} / 5`;
  });

  document.getElementById('checkin-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const energy = Number(document.getElementById('energy-range').value) || 3;
    const nervousState = document.getElementById('nervous-state').value;
    const phase = document.getElementById('checkin-phase').value;
    const note = document.getElementById('checkin-note').value.trim();

    const entry = {
      id: uid('chk'),
      createdAt: new Date().toISOString(),
      moods: Array.from(selectedMoods),
      energy,
      nervousState,
      phase,
      note
    };

    state.checkins.unshift(entry);
    saveState();
    renderDashboardAnalytics();

    document.getElementById('checkin-note').value = '';
    const feedback = document.getElementById('checkin-feedback');
    if (feedback) feedback.textContent = 'Check-in saved privately on your device.';
    showToast('Daily check-in saved');
  });
}

// ==========================================
// MODULE 2: BREATHE & GROUND
// ==========================================
function updateBreathUI(cue, timer, cls, guidanceText, durationSec = null) {
  const orb = document.getElementById('breath-orb');
  const cueEl = document.getElementById('breath-cue');
  const timerEl = document.getElementById('breath-timer');
  const guideEl = document.getElementById('breath-guidance');
  const badge = document.getElementById('breath-cycle-badge');

  if (orb) {
    if (durationSec !== null) {
      orb.style.setProperty('--orb-dur', `${Math.max(0.2, durationSec)}s`);
    } else if (!cls) {
      orb.style.removeProperty('--orb-dur');
    }
    orb.classList.remove('phase-inhale', 'phase-inhale2', 'phase-hold', 'phase-exhale');
    if (cls) orb.classList.add(cls);
  }
  if (cueEl) cueEl.textContent = cue;
  if (timerEl) timerEl.textContent = timer;
  if (guideEl && guidanceText) guideEl.textContent = guidanceText;
  if (badge) badge.textContent = `${breathCycles} ${breathCycles === 1 ? 'cycle' : 'cycles'} completed`;
}

function pauseBreathing() {
  if (!breathRunning) return;
  breathRunning = false;
  breathPaused = true;
  clearInterval(breathIntervalId);
  breathIntervalId = null;
  const toggleBtn = document.getElementById('btn-breath-toggle');
  if (toggleBtn) toggleBtn.textContent = 'Resume Breathing';
  const pattern = BREATH_PATTERNS[currentPatternKey];
  const step = pattern?.steps[breathStepIdx];
  updateBreathUI(
    'Paused',
    breathSecondsLeft > 0 ? `${breathSecondsLeft}s left` : 'Take your time',
    step?.cls || '',
    'Paused — resume whenever you are ready.'
  );
}

function stopBreathing() {
  breathRunning = false;
  breathPaused = false;
  breathStepIdx = 0;
  breathSecondsLeft = 0;
  clearInterval(breathIntervalId);
  breathIntervalId = null;
  const toggleBtn = document.getElementById('btn-breath-toggle');
  if (toggleBtn) toggleBtn.textContent = 'Start Breathing';
}

function runBreathStep(secondsOverride = null) {
  const pattern = BREATH_PATTERNS[currentPatternKey];
  const step = pattern.steps[breathStepIdx];
  const dur = secondsOverride !== null ? secondsOverride : step.seconds;
  breathSecondsLeft = dur;
  updateBreathUI(step.cue, `${breathSecondsLeft}s`, step.cls, step.note, dur);
}

function startBreathing() {
  if (breathRunning) return;
  const resuming = breathPaused && breathSecondsLeft > 0;
  breathRunning = true;
  breathPaused = false;
  if (!resuming) {
    breathStepIdx = 0;
  }
  const toggleBtn = document.getElementById('btn-breath-toggle');
  if (toggleBtn) toggleBtn.textContent = 'Pause Breathing';

  runBreathStep(resuming ? breathSecondsLeft : null);

  breathIntervalId = setInterval(() => {
    breathSecondsLeft -= 1;
    const pattern = BREATH_PATTERNS[currentPatternKey];
    if (breathSecondsLeft <= 0) {
      breathStepIdx += 1;
      if (breathStepIdx >= pattern.steps.length) {
        breathStepIdx = 0;
        breathCycles += 1;
      }
      runBreathStep();
    } else {
      const step = pattern.steps[breathStepIdx];
      updateBreathUI(step.cue, `${breathSecondsLeft}s`, step.cls);
    }
  }, 1000);
}

function initBreatheAndGround() {
  // Pattern selection
  document.querySelectorAll('.pattern-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentPatternKey = btn.dataset.pattern;
      document.querySelectorAll('.pattern-btn').forEach((b) => {
        const selected = b.dataset.pattern === currentPatternKey;
        b.classList.toggle('is-selected', selected);
        b.setAttribute('aria-pressed', String(selected));
      });
      stopBreathing();
      const pat = BREATH_PATTERNS[currentPatternKey];
      updateBreathUI('Ready', 'Press Start', '', pat.guidance);
    });
  });

  document.getElementById('btn-breath-toggle')?.addEventListener('click', () => {
    if (breathRunning) {
      pauseBreathing();
    } else {
      startBreathing();
    }
  });

  document.getElementById('btn-breath-reset')?.addEventListener('click', () => {
    stopBreathing();
    breathCycles = 0;
    const pat = BREATH_PATTERNS[currentPatternKey];
    updateBreathUI('Ready', 'Press Start', '', pat.guidance);
  });

  // 5-4-3-2-1 Grounding
  const groundingWrap = document.getElementById('grounding-steps');
  function renderGrounding() {
    if (!groundingWrap) return;
    groundingWrap.innerHTML = GROUNDING_STEPS.map((step, idx) => `
      <div class="grounding-card" data-g-idx="${idx}">
        <input type="checkbox" class="grounding-check" id="ground-check-${idx}" aria-label="Mark ${step.count} ${escapeHtml(step.sense)} complete">
        <div class="grounding-body">
          <label class="grounding-title" for="ground-input-${idx}">${step.count} — ${escapeHtml(step.sense)}</label>
          <input type="text" id="ground-input-${idx}" class="grounding-input" placeholder="${escapeHtml(step.placeholder)}">
        </div>
      </div>
    `).join('');

    const updateProgress = () => {
      const checks = groundingWrap.querySelectorAll('.grounding-check');
      let doneCount = 0;
      checks.forEach((chk) => {
        const card = chk.closest('.grounding-card');
        if (chk.checked) doneCount += 1;
        card?.classList.toggle('is-done', chk.checked);
      });
      const prog = document.getElementById('grounding-progress');
      if (prog) {
        prog.textContent =
          doneCount === 5
            ? '5 of 5 senses anchored — take one gentle breath here.'
            : `${doneCount} of 5 senses anchored`;
      }
    };

    groundingWrap.querySelectorAll('.grounding-check').forEach((chk) => {
      chk.addEventListener('change', updateProgress);
    });
    updateProgress();
  }

  renderGrounding();
  document.getElementById('btn-reset-grounding')?.addEventListener('click', renderGrounding);

  // Somatic body tension check
  const somaticGrid = document.getElementById('somatic-grid');
  if (somaticGrid) {
    somaticGrid.innerHTML = SOMATIC_AREAS.map((area) => `
      <button type="button" class="somatic-btn" data-somatic="${area.id}" aria-pressed="false">
        <strong>${escapeHtml(area.title)}</strong>
        <span>${escapeHtml(area.cue)}</span>
      </button>
    `).join('');

    somaticGrid.querySelectorAll('.somatic-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pressed = btn.getAttribute('aria-pressed') === 'true';
        btn.setAttribute('aria-pressed', String(!pressed));
        btn.classList.toggle('is-softened', !pressed);
      });
    });
  }
}

// ==========================================
// MODULE 3: CYCLE, HORMONES & RHYTHM
// ==========================================
function syncSymptomChips() {
  const grid = document.getElementById('symptom-chip-grid');
  if (!grid) return;
  grid.querySelectorAll('.chip').forEach((btn) => {
    const selected = selectedSymptoms.has(btn.dataset.symptom);
    btn.classList.toggle('is-selected', selected);
    btn.setAttribute('aria-pressed', String(selected));
  });
}

function renderSymptomChips() {
  const grid = document.getElementById('symptom-chip-grid');
  if (!grid) return;
  grid.innerHTML = SYMPTOM_SIGNALS.map((sig) => {
    const selected = selectedSymptoms.has(sig);
    return `<button type="button" class="chip chip-plum ${selected ? 'is-selected' : ''}" data-symptom="${escapeHtml(sig)}" aria-pressed="${selected}">${escapeHtml(sig)}</button>`;
  }).join('');

  grid.querySelectorAll('.chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const s = btn.dataset.symptom;
      if (selectedSymptoms.has(s)) selectedSymptoms.delete(s);
      else selectedSymptoms.add(s);
      syncSymptomChips();
    });
  });
}

function updatePhaseGuidePanel() {
  const tabsWrap = document.getElementById('phase-guide-tabs');
  const panel = document.getElementById('phase-guide-content');
  if (!tabsWrap || !panel) return;

  tabsWrap.querySelectorAll('[data-guide]').forEach((btn) => {
    const isSelected = btn.dataset.guide === activePhaseGuide;
    btn.classList.toggle('is-selected', isSelected);
    btn.setAttribute('aria-selected', String(isSelected));
    btn.setAttribute('tabindex', isSelected ? '0' : '-1');
  });

  const current = PHASE_GUIDES[activePhaseGuide] || PHASE_GUIDES.general;
  panel.setAttribute('aria-labelledby', `phase-tab-${activePhaseGuide}`);
  panel.innerHTML = `
    <div>
      <span class="pill pill-plum">${escapeHtml(current.badge)}</span>
    </div>
    <h3>${escapeHtml(current.label)} Window</h3>
    <p>${escapeHtml(current.biology)}</p>
    <div>
      <p class="field-label">Compassionate Adjustments</p>
      <ul>
        ${current.care.map((tip) => `<li>${escapeHtml(tip)}</li>`).join('')}
      </ul>
    </div>
  `;
}

function renderPhaseGuide() {
  const tabsWrap = document.getElementById('phase-guide-tabs');
  const panel = document.getElementById('phase-guide-content');
  if (!tabsWrap || !panel) return;

  const keys = Object.keys(PHASE_GUIDES);
  if (!tabsWrap.dataset.initialized) {
    tabsWrap.innerHTML = keys.map((k) => {
      const g = PHASE_GUIDES[k];
      const isSelected = k === activePhaseGuide;
      return `<button type="button" role="tab" id="phase-tab-${k}" aria-controls="phase-guide-content" aria-selected="${isSelected}" tabindex="${isSelected ? '0' : '-1'}" class="chip chip-plum ${isSelected ? 'is-selected' : ''}" data-guide="${k}">${escapeHtml(g.label)}</button>`;
    }).join('');

    const tabButtons = Array.from(tabsWrap.querySelectorAll('[data-guide]'));
    tabButtons.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        activePhaseGuide = btn.dataset.guide;
        updatePhaseGuidePanel();
      });
      btn.addEventListener('keydown', (e) => {
        let nextIdx = null;
        if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabButtons.length;
        else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabButtons.length) % tabButtons.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = tabButtons.length - 1;
        if (nextIdx !== null) {
          e.preventDefault();
          const nextBtn = tabButtons[nextIdx];
          activePhaseGuide = nextBtn.dataset.guide;
          updatePhaseGuidePanel();
          nextBtn.focus();
        }
      });
    });
    tabsWrap.dataset.initialized = 'true';
  }

  updatePhaseGuidePanel();
}

function defaultPhaseForLifeStage(stage) {
  if (stage === 'perimenopause') return 'perimenopause';
  if (stage === 'postpartum') return 'postpartum';
  if (stage === 'general') return 'general';
  return 'luteal';
}

function syncLifeStageUI(stage) {
  const resolved = VALID_LIFE_STAGES.has(stage) ? stage : 'cycle';
  document.querySelectorAll('#life-stage-selector .seg-btn').forEach((btn) => {
    const selected = btn.dataset.stage === resolved;
    btn.classList.toggle('is-selected', selected);
    btn.setAttribute('aria-pressed', String(selected));
  });

  const mappedPhase = defaultPhaseForLifeStage(resolved);
  activePhaseGuide = mappedPhase;

  const rhythmSelect = document.getElementById('rhythm-phase-select');
  if (rhythmSelect) rhythmSelect.value = mappedPhase;

  const checkinPhase = document.getElementById('checkin-phase');
  if (checkinPhase) checkinPhase.value = resolved === 'general' ? 'general' : mappedPhase;

  renderPhaseGuide();
}

function renderRhythmHistory() {
  const list = document.getElementById('rhythm-history-list');
  if (!list) return;
  if (state.rhythmLogs.length === 0) {
    list.innerHTML = '<div class="empty-state span-full">No hormonal or body signal logs saved yet.</div>';
    return;
  }

  list.innerHTML = state.rhythmLogs.slice(0, 9).map((entry) => `
    <article class="rhythm-entry-card">
      <div class="timeline-top">
        <span class="pill pill-plum">${escapeHtml(PHASE_LABELS[entry.phase] || entry.phase)}</span>
        <span>${escapeHtml(formatShortDate(entry.createdAt))}</span>
      </div>
      <p class="timeline-moods">${escapeHtml((entry.signals || []).join(' · ') || 'General check-in')}</p>
      ${entry.note ? `<p class="timeline-note">${escapeHtml(entry.note)}</p>` : ''}
    </article>
  `).join('');
}

function buildVisitSummaryText() {
  const lines = [
    'SOLACE — PERSONAL EMOTIONAL & HORMONAL RHYTHM SUMMARY',
    `Generated: ${new Date().toLocaleDateString()}`,
    '------------------------------------------------------------',
    ''
  ];

  lines.push('RECENT EMOTIONAL CHECK-INS:');
  if (state.checkins.length === 0) {
    lines.push('  (None recorded yet)');
  } else {
    state.checkins.slice(0, 14).forEach((c) => {
      lines.push(`  • ${formatDateTime(c.createdAt)} | Phase: ${PHASE_LABELS[c.phase] || c.phase} | Energy: ${c.energy}/5 | State: ${c.nervousState}`);
      lines.push(`    Moods: ${(c.moods || []).join(', ')}${c.note ? ` | Note: ${c.note}` : ''}`);
    });
  }

  lines.push('', 'HORMONAL & BODY SIGNAL LOGS:');
  if (state.rhythmLogs.length === 0) {
    lines.push('  (None recorded yet)');
  } else {
    state.rhythmLogs.slice(0, 14).forEach((r) => {
      lines.push(`  • ${formatShortDate(r.createdAt)} | Window: ${PHASE_LABELS[r.phase] || r.phase} | Signals: ${(r.signals || []).join(', ')}`);
      if (r.note) lines.push(`    What helped / needed: ${r.note}`);
    });
  }

  lines.push('', 'PERSONAL CARE PLAN NOTES:');
  if (state.carePlan.signals) lines.push(`  Early warning signs: ${state.carePlan.signals}`);
  if (state.carePlan.anchors) lines.push(`  Helpful anchors: ${state.carePlan.anchors}`);
  if (state.carePlan.professionals) lines.push(`  Care team: ${state.carePlan.professionals}`);

  return lines.join('\n');
}

function initRhythmModule() {
  const stageBtns = document.querySelectorAll('#life-stage-selector .seg-btn');
  stageBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.lifeStage = btn.dataset.stage;
      saveState();
      syncLifeStageUI(state.lifeStage);
    });
  });

  renderSymptomChips();
  syncLifeStageUI(state.lifeStage);
  renderRhythmHistory();

  document.getElementById('rhythm-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const phase = document.getElementById('rhythm-phase-select').value;
    const note = document.getElementById('rhythm-support-note').value.trim();
    const signals = Array.from(selectedSymptoms);

    state.rhythmLogs.unshift({
      id: uid('rhy'),
      createdAt: new Date().toISOString(),
      phase,
      signals: signals.length ? signals : ['General observation'],
      note
    });
    saveState();

    selectedSymptoms.clear();
    syncSymptomChips();
    renderRhythmHistory();
    document.getElementById('rhythm-support-note').value = '';
    const feedback = document.getElementById('rhythm-feedback');
    if (feedback) feedback.textContent = 'Rhythm log saved locally.';
    showToast('Rhythm entry saved');
  });

  document.getElementById('btn-print-doctor-summary')?.addEventListener('click', async () => {
    const text = buildVisitSummaryText();
    try {
      await navigator.clipboard.writeText(text);
      showToast('Doctor & therapy summary copied to clipboard');
    } catch {
      downloadTextFile('solace-visit-summary.txt', text);
      showToast('Downloaded visit summary (.txt)');
    }
  });
}

// ==========================================
// MODULE 4: JOURNAL & CBT REFRAMING
// ==========================================
function syncPromptThemes() {
  const row = document.getElementById('prompt-theme-row');
  if (!row) return;
  row.querySelectorAll('[data-theme]').forEach((btn) => {
    const selected = btn.dataset.theme === activePromptTheme;
    btn.classList.toggle('is-selected', selected);
    btn.setAttribute('aria-pressed', String(selected));
  });
}

function renderPromptThemes() {
  const row = document.getElementById('prompt-theme-row');
  if (!row) return;
  row.innerHTML = Object.entries(PROMPT_THEMES).map(([key, obj]) => {
    const selected = key === activePromptTheme;
    return `<button type="button" class="chip chip-terracotta ${selected ? 'is-selected' : ''}" data-theme="${key}" aria-pressed="${selected}">${escapeHtml(obj.label)}</button>`;
  }).join('');

  row.querySelectorAll('[data-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activePromptTheme = btn.dataset.theme;
      activePromptIdx = 0;
      syncPromptThemes();
      renderActivePrompt();
    });
  });
}

function renderActivePrompt() {
  const theme = PROMPT_THEMES[activePromptTheme] || PROMPT_THEMES.load;
  const promptEl = document.getElementById('active-prompt-text');
  if (promptEl) {
    promptEl.textContent = theme.prompts[activePromptIdx % theme.prompts.length];
  }
}

function syncDistortionChips() {
  const grid = document.getElementById('distortion-chip-grid');
  if (!grid) return;
  grid.querySelectorAll('.chip').forEach((btn) => {
    const selected = selectedTraps.has(btn.dataset.trap);
    btn.classList.toggle('is-selected', selected);
    btn.setAttribute('aria-pressed', String(selected));
  });
}

function renderDistortionChips() {
  const grid = document.getElementById('distortion-chip-grid');
  if (!grid) return;
  grid.innerHTML = THINKING_TRAPS.map((trap) => {
    const selected = selectedTraps.has(trap);
    return `<button type="button" class="chip chip-terracotta ${selected ? 'is-selected' : ''}" data-trap="${escapeHtml(trap)}" aria-pressed="${selected}">${escapeHtml(trap)}</button>`;
  }).join('');

  grid.querySelectorAll('.chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const t = btn.dataset.trap;
      if (selectedTraps.has(t)) selectedTraps.delete(t);
      else selectedTraps.add(t);
      syncDistortionChips();
    });
  });
}

function renderJournalArchive(query = '') {
  const list = document.getElementById('journal-archive-list');
  if (!list) return;
  const q = query.trim().toLowerCase();
  const entries = state.journal.filter((item) => {
    if (!q) return true;
    const blob = [item.theme, item.prompt, item.body, item.heavy, item.kind, ...(item.traps || [])]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return blob.includes(q);
  });

  if (entries.length === 0) {
    list.innerHTML = '<div class="empty-state">No matching journal entries yet. Your private writing will appear here.</div>';
    return;
  }

  list.innerHTML = entries.map((item) => {
    if (item.type === 'reframe') {
      return `
        <article class="archive-card">
          <div class="archive-meta">
            <span class="pill pill-sage">CBT Thought Reframe</span>
            <span>${escapeHtml(formatDateTime(item.createdAt))}</span>
          </div>
          ${item.traps?.length ? `<p class="small-note">Noticed: ${escapeHtml(item.traps.join(' · '))}</p>` : ''}
          <div class="reframe-pair">
            <div class="reframe-box heavy"><strong>Heavy thought:</strong><br>${escapeHtml(item.heavy)}</div>
            <div class="reframe-box kind"><strong>Compassionate reframe:</strong><br>${escapeHtml(item.kind)}</div>
          </div>
          <div>
            <button type="button" class="mini-btn" data-delete-journal="${item.id}">Remove</button>
          </div>
        </article>
      `;
    }

    return `
      <article class="archive-card">
        <div class="archive-meta">
          <span class="pill pill-terracotta">${escapeHtml(item.theme || 'Reflection')}</span>
          <span>${escapeHtml(formatDateTime(item.createdAt))}</span>
        </div>
        ${item.prompt ? `<p class="small-note"><em>Prompt: ${escapeHtml(item.prompt)}</em></p>` : ''}
        <p>${escapeHtml(item.body)}</p>
        <div>
          <button type="button" class="mini-btn" data-delete-journal="${item.id}">Remove</button>
        </div>
      </article>
    `;
  }).join('');

  list.querySelectorAll('[data-delete-journal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.journal = state.journal.filter((j) => j.id !== btn.dataset.deleteJournal);
      saveState();
      renderJournalArchive(document.getElementById('journal-search')?.value || '');
      showToast('Entry removed');
    });
  });
}

function initReflectModule() {
  renderPromptThemes();
  renderActivePrompt();
  renderDistortionChips();
  renderJournalArchive();

  document.getElementById('btn-cycle-prompt')?.addEventListener('click', () => {
    activePromptIdx += 1;
    renderActivePrompt();
  });

  document.getElementById('journal-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const textarea = document.getElementById('journal-entry-text');
    const body = textarea.value.trim();
    if (!body) return;

    const themeObj = PROMPT_THEMES[activePromptTheme] || PROMPT_THEMES.load;
    const prompt = themeObj.prompts[activePromptIdx % themeObj.prompts.length];

    state.journal.unshift({
      id: uid('jrn'),
      type: 'reflection',
      createdAt: new Date().toISOString(),
      theme: themeObj.label,
      prompt,
      body
    });
    saveState();
    textarea.value = '';
    renderJournalArchive(document.getElementById('journal-search')?.value || '');
    const fb = document.getElementById('journal-feedback');
    if (fb) fb.textContent = 'Saved privately to your archive.';
    showToast('Reflection saved');
  });

  document.getElementById('reframe-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const heavyEl = document.getElementById('reframe-heavy');
    const kindEl = document.getElementById('reframe-kind');
    const heavy = heavyEl.value.trim();
    const kind = kindEl.value.trim();
    if (!heavy || !kind) return;

    state.journal.unshift({
      id: uid('ref'),
      type: 'reframe',
      createdAt: new Date().toISOString(),
      theme: 'CBT Thought Reframe',
      heavy,
      traps: Array.from(selectedTraps),
      kind
    });
    saveState();
    heavyEl.value = '';
    kindEl.value = '';
    selectedTraps.clear();
    syncDistortionChips();
    renderJournalArchive(document.getElementById('journal-search')?.value || '');
    const fb = document.getElementById('reframe-feedback');
    if (fb) fb.textContent = 'Compassionate reframe saved.';
    showToast('Thought reframe saved');
  });

  document.getElementById('journal-search')?.addEventListener('input', (e) => {
    renderJournalArchive(e.target.value);
  });
}

// ==========================================
// MODULE 5: MENTAL LOAD & BOUNDARIES
// ==========================================
const BUCKET_META = [
  { key: 'today', title: 'Must Do Today', pill: 'pill-terracotta', hint: 'Keep to 3 max' },
  { key: 'wait', title: 'Can Gently Wait', pill: 'pill-sage', hint: 'Later this week' },
  { key: 'delegate', title: 'Ask for Help / Share', pill: 'pill-plum', hint: 'Not yours alone' },
  { key: 'letgo', title: 'Let Go With Grace', pill: 'pill-amber', hint: 'Release guilt' }
];

function renderMentalLoadBoard() {
  const grid = document.getElementById('bucket-grid');
  if (!grid) return;

  const todayActiveCount = state.mentalLoad.filter((i) => i.bucket === 'today' && !i.done).length;
  const counter = document.getElementById('must-do-counter');
  if (counter) {
    counter.textContent =
      todayActiveCount > 3
        ? `${todayActiveCount} / 3 today — consider moving ${todayActiveCount - 3} to "Can Gently Wait"`
        : `${todayActiveCount} / 3 essential today`;
  }

  grid.innerHTML = BUCKET_META.map((b) => {
    const items = state.mentalLoad.filter((i) => i.bucket === b.key);
    return `
      <section class="bucket-col" aria-label="${escapeHtml(b.title)}">
        <div class="bucket-col-head">
          <h3>${escapeHtml(b.title)}</h3>
          <span class="pill ${b.pill}">${items.length}</span>
        </div>
        <p class="small-note">${escapeHtml(b.hint)}</p>
        <ul class="bucket-items">
          ${
            items.length === 0
              ? '<li class="small-note">Clear for now.</li>'
              : items.map((item) => `
                  <li class="bucket-item ${item.done ? 'is-done' : ''}">
                    <div class="bucket-item-top">
                      <input type="checkbox" class="grounding-check" id="ml-${item.id}" data-toggle-load="${item.id}" ${item.done ? 'checked' : ''} aria-label="Mark ${escapeHtml(item.text)} complete">
                      <label for="ml-${item.id}" class="bucket-item-text">${escapeHtml(item.text)}</label>
                    </div>
                    <div class="bucket-item-actions">
                      ${b.key === 'today' ? `<button type="button" class="mini-btn" data-move-wait="${item.id}">Move to Wait</button>` : '<span></span>'}
                      <button type="button" class="mini-btn" data-delete-load="${item.id}">Remove</button>
                    </div>
                  </li>
                `).join('')
          }
        </ul>
      </section>
    `;
  }).join('');

  grid.querySelectorAll('[data-toggle-load]').forEach((chk) => {
    chk.addEventListener('change', () => {
      const target = state.mentalLoad.find((i) => i.id === chk.dataset.toggleLoad);
      if (target) target.done = chk.checked;
      saveState();
      renderMentalLoadBoard();
    });
  });

  grid.querySelectorAll('[data-move-wait]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = state.mentalLoad.find((i) => i.id === btn.dataset.moveWait);
      if (target) target.bucket = 'wait';
      saveState();
      renderMentalLoadBoard();
      showToast('Moved to "Can Gently Wait"');
    });
  });

  grid.querySelectorAll('[data-delete-load]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mentalLoad = state.mentalLoad.filter((i) => i.id !== btn.dataset.deleteLoad);
      saveState();
      renderMentalLoadBoard();
    });
  });
}

function syncScriptFilterButtons() {
  const filterRow = document.getElementById('script-filter-row');
  if (!filterRow) return;
  filterRow.querySelectorAll('[data-script-cat]').forEach((btn) => {
    const selected = btn.dataset.scriptCat === activeScriptFilter;
    btn.classList.toggle('is-selected', selected);
    btn.setAttribute('aria-pressed', String(selected));
  });
}

function renderBoundaryScripts() {
  const filterRow = document.getElementById('script-filter-row');
  const grid = document.getElementById('boundary-scripts-grid');
  if (!filterRow || !grid) return;

  if (!filterRow.dataset.initialized) {
    const categories = ['All', 'Work', 'Home & Load', 'Social', 'Family', 'Healthcare'];
    filterRow.innerHTML = categories.map((cat) => {
      const selected = cat === activeScriptFilter;
      return `<button type="button" class="seg-btn ${selected ? 'is-selected' : ''}" data-script-cat="${escapeHtml(cat)}" aria-pressed="${selected}">${escapeHtml(cat)}</button>`;
    }).join('');

    filterRow.querySelectorAll('[data-script-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeScriptFilter = btn.dataset.scriptCat;
        syncScriptFilterButtons();
        renderBoundaryScripts();
      });
    });
    filterRow.dataset.initialized = 'true';
  } else {
    syncScriptFilterButtons();
  }

  const filtered = activeScriptFilter === 'All'
    ? BOUNDARY_SCRIPTS
    : BOUNDARY_SCRIPTS.filter((s) => s.category === activeScriptFilter);

  grid.innerHTML = filtered.map((s) => `
    <article class="script-card">
      <div class="timeline-top">
        <span class="pill pill-sage">${escapeHtml(s.category)}</span>
      </div>
      <h3>${escapeHtml(s.title)}</h3>
      <p class="card-desc">${escapeHtml(s.context)}</p>
      <blockquote class="script-quote">“${escapeHtml(s.script)}”</blockquote>
      <div>
        <button type="button" class="btn btn-secondary btn-sm" data-copy-script="${s.id}">Copy Script</button>
      </div>
    </article>
  `).join('');

  grid.querySelectorAll('[data-copy-script]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const found = BOUNDARY_SCRIPTS.find((s) => s.id === btn.dataset.copyScript);
      if (!found) return;
      try {
        await navigator.clipboard.writeText(found.script);
        showToast('Boundary script copied');
      } catch {
        showToast('Copy unavailable in this browser context');
      }
    });
  });
}

function initBoundariesModule() {
  renderMentalLoadBoard();
  renderBoundaryScripts();

  document.getElementById('load-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('load-item-text');
    const bucket = document.getElementById('load-bucket').value;
    const text = input.value.trim();
    if (!text) return;

    state.mentalLoad.unshift({
      id: uid('ml'),
      text,
      bucket,
      done: false
    });
    saveState();
    input.value = '';
    renderMentalLoadBoard();
    showToast('Added to mental load board');
  });
}

// ==========================================
// MODULE 6: SUPPORT & PERSONAL CARE PLAN
// ==========================================
function downloadTextFile(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function initCarePlanModule() {
  const fields = {
    signals: document.getElementById('cp-signals'),
    anchors: document.getElementById('cp-anchors'),
    people: document.getElementById('cp-people'),
    professionals: document.getElementById('cp-professionals')
  };

  Object.entries(fields).forEach(([k, el]) => {
    if (el) el.value = state.carePlan[k] || '';
  });

  document.getElementById('careplan-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    state.carePlan = {
      signals: fields.signals?.value.trim() || '',
      anchors: fields.anchors?.value.trim() || '',
      people: fields.people?.value.trim() || '',
      professionals: fields.professionals?.value.trim() || ''
    };
    saveState();
    const fb = document.getElementById('careplan-feedback');
    if (fb) fb.textContent = 'Your personal care plan is saved safely on this device.';
    showToast('Care plan saved');
  });

  document.getElementById('btn-export-visit-summary')?.addEventListener('click', () => {
    downloadTextFile(`solace-visit-summary-${new Date().toISOString().slice(0, 10)}.txt`, buildVisitSummaryText());
    showToast('Visit summary downloaded');
  });
}

// ==========================================
// PRIVACY VEIL & DATA MODAL (ACCESSIBLE DIALOGS)
// ==========================================
const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(', ');

function getFocusableElements(container) {
  if (!container) return [];
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (el) => !el.closest('[hidden]') && el.offsetParent !== null
  );
}

function setBackgroundInert(isInert) {
  document.querySelectorAll('.app-shell, .mobile-nav').forEach((node) => {
    if ('inert' in node) {
      node.inert = isInert;
    }
    if (isInert) {
      node.setAttribute('aria-hidden', 'true');
    } else {
      node.removeAttribute('aria-hidden');
    }
  });
}

function handleModalFocusTrap(e) {
  if (e.key !== 'Tab' || !activeModalEl || activeModalEl.hidden) return;
  const focusables = getFocusableElements(activeModalEl);
  if (focusables.length === 0) return;

  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (e.shiftKey) {
    if (document.activeElement === first || !activeModalEl.contains(document.activeElement)) {
      e.preventDefault();
      last.focus();
    }
  } else if (document.activeElement === last || !activeModalEl.contains(document.activeElement)) {
    e.preventDefault();
    first.focus();
  }
}

function openDialog(el, focusTarget) {
  if (!el || !el.hidden) return;
  lastFocusedBeforeModal = document.activeElement;
  activeModalEl = el;
  el.hidden = false;
  setBackgroundInert(true);
  document.addEventListener('keydown', handleModalFocusTrap);
  const target = focusTarget || getFocusableElements(el)[0];
  target?.focus();
}

function closeDialog(el) {
  if (!el || el.hidden) return;
  el.hidden = true;
  if (activeModalEl === el) {
    activeModalEl = null;
  }
  document.removeEventListener('keydown', handleModalFocusTrap);
  setBackgroundInert(false);
  if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
    lastFocusedBeforeModal.focus();
  }
  lastFocusedBeforeModal = null;
}

function resetEraseConfirmation() {
  const panel = document.getElementById('erase-confirm-panel');
  const trigger = document.getElementById('btn-clear-all-data');
  if (panel) panel.hidden = true;
  if (trigger) trigger.setAttribute('aria-expanded', 'false');
}

function initPrivacyAndDataControls() {
  const veil = document.getElementById('privacy-veil');
  const dataModal = document.getElementById('data-modal');
  const closeDataBtn = document.getElementById('btn-close-data-modal');

  const openDataModal = () => {
    resetEraseConfirmation();
    openDialog(dataModal, closeDataBtn);
  };

  document.querySelectorAll('[data-open-privacy]').forEach((btn) => {
    btn.addEventListener('click', openDataModal);
  });

  closeDataBtn?.addEventListener('click', () => {
    resetEraseConfirmation();
    closeDialog(dataModal);
  });
  dataModal?.addEventListener('click', (e) => {
    if (e.target === dataModal) {
      resetEraseConfirmation();
      closeDialog(dataModal);
    }
  });

  document.getElementById('btn-jump-digital-hygiene')?.addEventListener('click', () => {
    resetEraseConfirmation();
    closeDialog(dataModal);
    safetyFeaturesApi?.openSupportTab?.('hygiene');
    navigateTo('support', '#solace-safety-hub');
  });

  // Escape closes #data-modal ONLY (safety-shield.js handles Escape for #privacy-veil, NEVER Quick Exit)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && dataModal && !dataModal.hidden) {
      resetEraseConfirmation();
      closeDialog(dataModal);
    }
  });

  document.getElementById('btn-export-json')?.addEventListener('click', () => {
    const filename = `solace-backup-${new Date().toISOString().slice(0, 10)}.json`;
    downloadTextFile(filename, JSON.stringify(state, null, 2), 'application/json');
    const fb = document.getElementById('data-modal-feedback');
    if (fb) fb.textContent = 'Backup downloaded.';
    announce('Backup downloaded');
  });

  document.getElementById('input-import-json')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      state = sanitizeImportedState(parsed, { requireRecognizedKey: true });
      saveState();
      refreshAllViews();
      const fb = document.getElementById('data-modal-feedback');
      if (fb) fb.textContent = 'Backup restored successfully.';
      showToast('Backup restored');
      announce('Backup restored successfully');
    } catch {
      const fb = document.getElementById('data-modal-feedback');
      if (fb) fb.textContent = 'Could not read that JSON file. Please choose a valid Solace backup.';
    }
    e.target.value = '';
  });

  // Two-step confirmed local erase + Erase & Quick Exit
  const clearBtn = document.getElementById('btn-clear-all-data');
  const confirmPanel = document.getElementById('erase-confirm-panel');
  const cancelEraseBtn = document.getElementById('btn-cancel-erase');
  const confirmEraseBtn = document.getElementById('btn-confirm-erase');
  const confirmEraseExitBtn = document.getElementById('btn-confirm-erase-exit');

  clearBtn?.addEventListener('click', () => {
    if (!confirmPanel) return;
    const isOpening = confirmPanel.hidden;
    confirmPanel.hidden = !isOpening;
    clearBtn.setAttribute('aria-expanded', String(isOpening));
    if (isOpening) {
      cancelEraseBtn?.focus();
    }
  });

  cancelEraseBtn?.addEventListener('click', () => {
    resetEraseConfirmation();
    clearBtn?.focus();
  });

  confirmEraseBtn?.addEventListener('click', async () => {
    resetEraseConfirmation();
    if (safetyShield?.executeSafeWipe) {
      await safetyShield.executeSafeWipe({ andExit: false });
    } else {
      localStorage.removeItem(STORAGE_KEY);
      state = createEmptyState();
      refreshAllViews();
      showToast('All local data erased');
      announce('All local data erased');
    }
    const fb = document.getElementById('data-modal-feedback');
    if (fb) fb.textContent = 'All local entries and safety logs have been erased from this browser.';
  });

  confirmEraseExitBtn?.addEventListener('click', async () => {
    resetEraseConfirmation();
    if (safetyShield?.executeSafeWipe) {
      await safetyShield.executeSafeWipe({ andExit: true });
    } else {
      localStorage.removeItem(STORAGE_KEY);
      state = createEmptyState();
      window.location.replace('https://www.weather.gov');
    }
  });
}

function refreshAllViews() {
  renderDashboardAnalytics();
  syncLifeStageUI(state.lifeStage);
  renderRhythmHistory();
  renderJournalArchive(document.getElementById('journal-search')?.value || '');
  renderMentalLoadBoard();
  const cpFields = ['signals', 'anchors', 'people', 'professionals'];
  cpFields.forEach((k) => {
    const el = document.getElementById(`cp-${k}`);
    if (el) el.value = state.carePlan[k] || '';
  });
}

function mountSafetySuite() {
  safetyShield = initSafetyShield({
    onBeforeHide: () => {
      hideToast();
      const announcer = document.getElementById('sr-announcer');
      if (announcer) announcer.textContent = '';
      if (breathRunning) {
        pauseBreathing();
      }
      const dataModal = document.getElementById('data-modal');
      if (dataModal && !dataModal.hidden) {
        resetEraseConfirmation();
        closeDialog(dataModal);
      }
      const veil = document.getElementById('privacy-veil');
      if (veil) {
        setBackgroundInert(true);
      }
    },
    onAfterRestore: () => {
      setBackgroundInert(false);
    },
    onWipeComplete: () => {
      state = createEmptyState();
      refreshAllViews();
      safetyFeaturesApi?.resetAll?.();
    },
    announce,
    showToast
  });

  safetyFeaturesApi = mountSafetyFeatures({
    containers: {
      todayArmor: document.getElementById('solace-armor-checkin'),
      breatheAcute: document.getElementById('solace-acute-reset'),
      journalVault: document.getElementById('solace-reality-anchor'),
      boundariesStudio: document.getElementById('solace-safety-scripts'),
      supportHub: document.getElementById('solace-safety-hub')
    },
    navigateTo,
    showToast,
    announce,
    escapeHtml,
    getShield: () => safetyShield
  });
}

// Boot
initHeaderAndGreeting();
initNavigation();
initCheckinForm();
initBreatheAndGround();
initRhythmModule();
initReflectModule();
initBoundariesModule();
initCarePlanModule();
initPrivacyAndDataControls();
mountSafetySuite();
