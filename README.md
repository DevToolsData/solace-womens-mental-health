# Solace — Women's Mental Health Sanctuary

Solace is a private, local-first, trauma-informed web application designed for women's mental health, nervous system care, hormonal rhythm awareness, and everyday emotional & digital safety. Everything stays in your browser's `localStorage` with zero accounts, zero analytics, and zero external tracking.

## Features

- **Always-On Safety Shield & Low-Glare Evening Mode**:
  - Persistent **Quick Exit** button + **triple-`Shift`** keyboard shortcut anywhere on the page (immediately blanks the screen with a neutral cover and redirects via `window.location.replace`).
  - Neutral **Cover Screen (Disguise)** toggle with selectable presets that swap the page content, browser tab `<title>`, and favicon with zero mention of Solace, while pausing active timers.
  - **Evening / Low-Glare Theme** toggle for nighttime, migraine, or sensory-overload comfort.
  - Mobile-accessible **Privacy & Data** controls, JSON backup/restore (with schema validation), and two-step confirmed **Erase All Local Data** / **Erase Everything & Quick Exit**.
- **Today / Sanctuary Dashboard**:
  - Daily emotional check-in, nervous system state, optional hormonal/life-stage context, 7-day SVG energy rhythm chart, and gentle insights.
  - **"Set Down the Armor"** vigilance-load & fierce self-compassion check-in with a one-tap **"Something Just Happened"** quick-launch button.
- **Breathe & Ground**:
  - **"Something Just Happened" 90-Second Acute Somatic Reset**: Zero-typing post-incident flow normalizing involuntary freeze/fawn reflexes with Cyclic Sighing, DBT TIPP cues, and 5-4-3-2-1 orienting.
  - Guided visual breathing pacer (Physiological Sigh, 4-7-8, Box Breath, Coherent 5-5) with phase-synced orb pacing and true pause/resume, interactive 5-4-3-2-1 sensory grounding, and a 2-minute somatic tension check.
- **Cycle & Emotional Rhythm**:
  - Inclusive life-stage lens (Menstrual Cycle / PMDD, Perimenopause & Menopause, Postpartum & Matrescence, General), daily signal tracker, compassionate biology guides, and copyable doctor/therapy summaries.
- **Journal & Gentle Reframing**:
  - **Reality-Anchor Incident Vault**: Timestamped factual logger separating observable facts/verbatim quotes from private emotional notes, with optional in-browser **Web Crypto AES-GCM passphrase lock**, **Facts-Only export (`.txt`)**, and **Export & Wipe**.
  - **Coercive Control & Manipulation Pattern Decoder**: Opt-in content-warning guide covering DARVO/gaslighting, boundary testing, isolation, financial/reproductive control, and digital coercion without diagnostic scoring.
  - Curated women's mental health prompts, 3-step CBT Thought Reframer, and searchable private archive.
- **Mental Load & Gentle Boundaries**:
  - 4-bucket mental load triage board (with a 3-item daily guardrail).
  - **Safety-Tiered Boundary & Script Studio** (Public & Transit de-escalation, Retaliation-Aware Workplace paper-trail, High-Conflict Grey Rock & BIFF) plus custom private script saving and copyable compassionate boundary scripts.
- **Immediate Support & Personal Care Plan**:
  - Clickable `tel:` / `sms:` 24/7 crisis & maternal mental health helplines and **Verified Regional Crisis & Takedown Hub** (`US`, `UK`, `CA`, `AU`, `GLOBAL`), including 48-hour NCII/deepfake takedown pathways (`takeitdown.ftc.gov`, `StopNCII.org`).
  - **Safety-Timed Digital Hygiene Checklists** (Accounts/Cloud, Location/AirTags, Smart Home, Anti-Doxxing, NCII Takedown), each prefixed with a safety-timing warning.
  - **Personal Safety Plan Builder** & **Personal Care Plan** with downloadable `.txt` exports.

## Honest Privacy & Threat-Model Disclosure

Solace runs 100% locally in your browser and sets a strict `Content-Security-Policy` (`connect-src 'none'`) so no data leaves your device. However, **no web page can erase your browser's global history/URL autocomplete or detect/remove device-level spyware or stalkerware**. If someone may inspect or monitor your device, consider using a private/incognito window on a safer device and review the **Safety-Timed Digital Hygiene** checklists inside *Support & Care Plan* before changing shared passwords or location settings.

## Research & Contributor Guidelines

- **Research Foundation:** Read [`docs/DEEP_RESEARCH.md`](./docs/DEEP_RESEARCH.md) for the empirical research synthesis on offline and digital predation, trauma neurobiology, Stage 1 stabilization interventions, safety-by-design UX standards, and verified global support directories that guide Solace.
- **Contributor & AI Agent Safety Guidelines:** Read [`AGENTS.md`](./AGENTS.md) before modifying code for the repository architecture, non-negotiable privacy/trauma-informed invariants, and verification workflow.

## Running Locally & Testing

Requires Node.js 18+.

```bash
npm start
```

Then open [http://127.0.0.1:4173](http://127.0.0.1:4173).

Run the built-in zero-dependency test suite:

```bash
npm test
```
