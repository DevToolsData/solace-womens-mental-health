# AGENTS.md — Contributor & AI Coding Agent Guide for Solace

## 1. Project Mission & Research Foundation

**Solace** is a private, local-first, trauma-informed web application supporting women's mental health, nervous system stabilization, hormonal/life-stage awareness, and everyday emotional and digital safety.

All product design, copy tone, safety mechanisms, and support resources are grounded in empirical research documented in [`docs/DEEP_RESEARCH.md`](./docs/DEEP_RESEARCH.md). Read the relevant sections of `docs/DEEP_RESEARCH.md` before changing crisis copy, safety flows, privacy controls, or clinical/somatic tools.

---

## 2. Repository Architecture & Zero-Dependency Stack

- **Runtime:** Node.js `>=18.0.0`, native ES modules (`"type": "module"`).
- **Dependencies:** **Zero** runtime or dev npm packages. Do not add `node_modules`, bundlers, or external CDNs.
- **Build step:** **None.** Files under `public/` are served directly by `server.mjs` and deployed statically via GitHub Pages (`.github/workflows/deploy-pages.yml`) and Vercel (`vercel.json`).
- **Asset paths:** All links and ES imports in `public/` must stay relative (`./styles.css`, `./app.js`, `./favicon.svg`) so subpath static hosting (e.g., GitHub Pages) never breaks.

### File Map

| Path | Responsibility |
| :--- | :--- |
| `server.mjs` | Zero-dependency Node HTTP server (`127.0.0.1:4173` default), `SECURITY_HEADERS`, `GET`/`HEAD`-only enforcement, `Cache-Control: no-store` on `.html`/`.js`/`.mjs`, path-traversal blocking, SPA fallback. |
| `public/index.html` | 6-view SPA shell (`Today`, `Breathe & Ground`, `Cycle & Rhythm`, `Journal & Reframe`, `Load & Boundaries`, `Support & Care Plan`), persistent Quick Exit / Cover Screen / Evening Theme chrome, `#privacy-veil`, Privacy & Data modal, `#toast`, `#sr-announcer`. |
| `public/app.js` | Core local state (`solace_womens_mental_health_v1`), navigation, daily check-in, breathing pacer, cycle/rhythm tracker, CBT journal/reframer, mental load triage, care plan, accessible modal/toast helpers, and bootstrap for `initSafetyShield` & `mountSafetyFeatures`. |
| `public/data.js` | Core wellness datasets (check-in options, breathing protocols, life-stage guides, reflection prompts, boundary scripts, starter state). |
| `public/data-safety.js` | Trauma-informed safety datasets: `DISGUISE_PRESETS`, `ACUTE_RESET_FLOW`, `ARMOR_CHECKIN_DATA`, `PATTERN_DECODER_DOMAINS`, `INCIDENT_CONTEXT_TAGS`, `SAFETY_BOUNDARY_SCRIPTS`, `DIGITAL_HYGIENE_AUDITS`, `PERSONAL_SAFETY_PLAN_FIELDS`, `REGIONAL_CRISIS_DIRECTORY`. |
| `public/safety-shield.js` | Always-On Safety Shield (`STORAGE_PREFIX`, `isTripleShiftPress`, `getSavedTheme`, `initSafetyShield`): Quick Exit, neutral `#privacy-veil`, Evening/Daylight theme, and `executeSafeWipe()`. |
| `public/safety-features.js` | In-view safety modules mounted into `#solace-armor-checkin`, `#solace-acute-reset`, `#solace-reality-anchor` (Web Crypto PBKDF2/AES-GCM vault + `formatIncidentExport`), `#solace-safety-scripts`, and `#solace-safety-hub` (`formatSafetyPlanExport`). |
| `public/styles.css` | Core layout, typography, semantic design tokens, modal/veil/toast layering, and reduced-motion rules. |
| `public/styles-safety.css` | Evening/Low-Glare theme (`:root[data-theme="evening"]`), Quick Exit shield, disguise veil, and safety module styles. |
| `tests/safety-core.test.mjs` | `node:test` assertions for `data-safety.js`, `safety-shield.js`, and `server.mjs` headers/security. |
| `tests/safety-features.test.mjs` | `node:test` assertions for `formatIncidentExport`, Web Crypto vault round-trip/rejection, and `formatSafetyPlanExport`. |
| `vercel.json` | Static `public` output directory and mirrored HTTP security headers. |
| `.github/workflows/deploy-pages.yml` | GitHub Actions workflow deploying `public/` to GitHub Pages on pushes to `main`. |

---

## 3. Non-Negotiable Safety, Privacy & Trauma-Informed Invariants

Never weaken, bypass, or regress any of the following invariants:

1. **Zero External Network Calls & Strict CSP**
   - Preserve `Content-Security-Policy` with `connect-src 'none'`, `default-src 'self'`, `script-src 'self'`, `frame-ancestors 'none'`, `base-uri 'self'`, and `form-action 'self'`, plus `Referrer-Policy: no-referrer`, `Permissions-Policy: geolocation=(), microphone=(), camera=()`, `X-Content-Type-Options: nosniff`, and `X-Frame-Options: DENY`.
   - Keep security headers synchronized in both `server.mjs` (`SECURITY_HEADERS`) and `vercel.json`.
   - Never introduce analytics, telemetry, error beacons, external fonts, third-party scripts, or inline `<script>` / `on*=` handlers.

2. **Neutral Cover Screen (`#privacy-veil`) & `DISGUISE_PRESETS`**
   - The string `"Solace"` (case-insensitive) must **never** appear anywhere inside `DISGUISE_PRESETS`, `#privacy-veil`, `#quick-exit-shield`, cover-mode `<title>`, or cover favicons.
   - Disguise presets must use mundane, non-personalized cover content and HTTPS neutral exit destinations (default `https://www.weather.gov`).

3. **Triple-`Shift` Quick Exit — NEVER `Escape`**
   - Quick Exit keyboard activation is **triple-press `Shift`** within `1200ms` (`isTripleShiftPress`).
   - **Never bind Quick Exit to `Escape`.** Browsers reserve `Escape` to abort page loads, which can cancel a redirect and trap a user on the sensitive page.
   - `triggerQuickExit()` must synchronously blank the viewport with an opaque neutral cover (`<16ms`), invoke `onBeforeHide()` (pausing timers and hiding toasts), swap tab title/favicon, and call `window.location.replace(...)`.

4. **Overlay Z-Index & Toast Dismissal Hygiene**
   - `.toast` (`z-index: 300`) and `.modal-backdrop` (`z-index: 150`) must always remain strictly below `#privacy-veil` (`z-index: 400`) and `#quick-exit-shield` (`z-index: 99999` / `2147483647`).
   - Entering disguise or Quick Exit (`onBeforeHide`) must call `hideToast()`, clear `#sr-announcer`, and pause active breathing/reset timers. `showToast()` must suppress new toasts while `#privacy-veil` is open.

5. **Unified `solace_` Storage Prefix for Complete Safe Wipe**
   - Every `localStorage` key created anywhere in the app **must** start with `STORAGE_PREFIX` (`'solace_'`) so `executeSafeWipe()` reliably deletes all Solace keys alongside `sessionStorage.clear()` and Cache Storage.
   - Keep two-step confirmation for destructive local wipes and preserve **Erase Everything & Quick Exit**.

6. **Safety-Timing Warnings Before Digital Hygiene Checklists**
   - Every audit in `DIGITAL_HYGIENE_AUDITS` must include a substantive `safetyTimingWarning` displayed *before* actionable checklist steps. Abruptly changing shared passwords, turning off location sharing, or removing stalkerware can alert a monitoring abuser and escalate physical danger.

7. **Facts-vs-Private-Feelings Separation in Reality-Anchor Vault**
   - Strictly separate observable facts/verbatim quotes from private emotional/body notes.
   - `formatIncidentExport(entries)` must default to `includePrivate: false` (Facts-Only `.txt` export omitting private notes) so survivors can export clean chronological timelines for HR, legal advocates, or platforms without exposing vulnerable personal notes.
   - Preserve client-side Web Crypto encryption (`PBKDF2` / `SHA-256` / `150000` iterations + `AES-GCM` with fresh random salt and IV per encryption).

8. **Non-Diagnostic Pattern Decoder with Opt-In Content Warnings**
   - Each domain in `PATTERN_DECODER_DOMAINS` must keep an explicit opt-in `contentWarning`, concrete examples, body signals, and a grounding reality anchor.
   - Never add abuse "scores," percentages, clinical diagnoses, or prescriptive commands telling a user to "leave immediately."

9. **Zero Streaks or Guilt-Driven Gamification**
   - Never add daily streaks, missed-day counters, shame badges, countdown pressure, or manipulative re-engagement prompts. Keep microcopy warm, optional, agency-centered, and Stage 1 stabilization-focused.

10. **WCAG 2.2 AA/AAA Accessibility & Reduced Motion**
    - Preserve semantic landmarks, skip link, keyboard focus management, focus restoration when closing modals or `#privacy-veil` (with `appShell.inert = true` while veiled), ≥44×44px touch targets on primary/safety controls, Evening/Low-Glare contrast compliance, and full `@media (prefers-reduced-motion: reduce)` support.

11. **Honest Browser-History & Stalkerware Threat-Model Disclosure**
    - Never claim that Solace erases global browser history, URL bar autocomplete, synced cloud history, or detects/removes device-level spyware or stalkerware. Keep honest disclosures visible in the Privacy modal, Digital Hygiene guidance, and `README.md`.

---

## 4. Development & Verification Commands

```bash
# Start local development server at http://127.0.0.1:4173
npm start

# Run the built-in zero-dependency test suite (15 tests)
npm test

# Syntax-check server and client ES modules (one file per node --check invocation)
node --check server.mjs
node --check public/app.js
node --check public/data.js
node --check public/data-safety.js
node --check public/safety-shield.js
node --check public/safety-features.js
```

---

## 5. Editing Boundaries & Pre-Commit Requirements

- **Keep it static & dependency-free:** Do not introduce build tooling, npm dependencies, server-side persistence, or external network requests.
- **Avoid innerHTML injection risks:** Escape all user-supplied content (or use `textContent` / DOM builders) before rendering into the DOM.
- **Verify crisis & legal contacts:** Do not alter phone numbers, SMS shortcodes, or official takedown URLs in `public/data-safety.js` or `public/index.html` without verifying against official primary sources and updating `tests/safety-core.test.mjs`.
- **Required checks before committing:**
  1. Run `node --check` on every modified `.js` / `.mjs` file.
  2. Run `npm test` (`node --test tests/*.test.mjs`) and confirm all tests pass.
  3. Add or update unit/security tests in `tests/*.test.mjs` whenever modifying security headers, storage/wipe behavior, vault encryption/exports, disguise presets, pattern domains, digital hygiene audits, or crisis directory entries.
  4. Verify via `git diff` that no `"Solace"` strings leaked into disguise/veil code, no non-`solace_` `localStorage` keys were introduced, and `server.mjs` + `vercel.json` headers remain aligned.
