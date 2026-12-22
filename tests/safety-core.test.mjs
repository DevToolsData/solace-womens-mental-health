import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

import {
  DISGUISE_PRESETS,
  ACUTE_RESET_FLOW,
  ARMOR_CHECKIN_DATA,
  PATTERN_DECODER_DOMAINS,
  INCIDENT_CONTEXT_TAGS,
  SAFETY_BOUNDARY_SCRIPTS,
  DIGITAL_HYGIENE_AUDITS,
  PERSONAL_SAFETY_PLAN_FIELDS,
  REGIONAL_CRISIS_DIRECTORY
} from '../public/data-safety.js';

import {
  STORAGE_PREFIX,
  isTripleShiftPress,
  getSavedTheme
} from '../public/safety-shield.js';

import { createSolaceServer } from '../server.mjs';

function rawHttpRequest({ port, method = 'GET', path = '/' }) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        method,
        path
      },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks).toString('utf8')
          });
        });
      }
    );
    req.on('error', reject);
    req.end();
  });
}

test('data-safety: DISGUISE_PRESETS are neutral and never mention Solace', () => {
  assert.ok(Array.isArray(DISGUISE_PRESETS) && DISGUISE_PRESETS.length >= 3);

  const serialized = JSON.stringify(DISGUISE_PRESETS);
  assert.equal(/solace/i.test(serialized), false, 'DISGUISE_PRESETS must not contain "solace"');

  assert.equal(DISGUISE_PRESETS[0].exitUrl, 'https://www.weather.gov');

  for (const preset of DISGUISE_PRESETS) {
    assert.ok(preset.id && preset.label && preset.title && preset.coverHeading);
    assert.ok(preset.coverSubtext);
    assert.ok(Array.isArray(preset.coverLines) && preset.coverLines.length >= 3);
    assert.ok(preset.faviconSvgDataUri.startsWith('data:image/svg+xml,'));
    assert.ok(preset.exitUrl.startsWith('https://'));
    assert.ok(preset.exitLabel);
  }
});

test('data-safety: PATTERN_DECODER_DOMAINS covers all 5 non-diagnostic domains', () => {
  const expectedIds = [
    'darvo-gaslighting',
    'boundary-testing',
    'isolation-control',
    'financial-reproductive',
    'digital-coercion'
  ];

  assert.equal(PATTERN_DECODER_DOMAINS.length, 5);
  assert.deepEqual(
    PATTERN_DECODER_DOMAINS.map((d) => d.id),
    expectedIds
  );

  for (const domain of PATTERN_DECODER_DOMAINS) {
    assert.ok(domain.title.length > 0);
    assert.ok(domain.contentWarning.length > 0);
    assert.ok(domain.summary.length > 0);
    assert.ok(Array.isArray(domain.examples) && domain.examples.length >= 3);
    assert.ok(Array.isArray(domain.bodySignals) && domain.bodySignals.length >= 2);
    assert.ok(domain.realityAnchor.length > 0);
    assert.ok(Array.isArray(domain.gentleNextSteps) && domain.gentleNextSteps.length >= 2);
    assert.equal(/\bscore\b|\b\d+%\b/i.test(domain.summary), false);
  }
});

test('data-safety: DIGITAL_HYGIENE_AUDITS includes 5 audits each with non-empty safetyTimingWarning', () => {
  assert.equal(DIGITAL_HYGIENE_AUDITS.length, 5);

  for (const audit of DIGITAL_HYGIENE_AUDITS) {
    assert.ok(audit.id && audit.title);
    assert.equal(typeof audit.safetyTimingWarning, 'string');
    assert.ok(
      audit.safetyTimingWarning.trim().length > 30,
      `Audit ${audit.id} must have a substantive safetyTimingWarning`
    );
    assert.ok(Array.isArray(audit.items) && audit.items.length >= 3);
    for (const item of audit.items) {
      assert.ok(item.id && item.label && item.detail);
    }
  }
});

test('data-safety: REGIONAL_CRISIS_DIRECTORY covers all 5 regions with verified key resources', () => {
  const regions = ['US', 'UK', 'CA', 'AU', 'GLOBAL'];
  assert.deepEqual(Object.keys(REGIONAL_CRISIS_DIRECTORY), regions);

  for (const region of regions) {
    const entries = REGIONAL_CRISIS_DIRECTORY[region];
    assert.ok(Array.isArray(entries) && entries.length >= 2, `Region ${region} should have entries`);
    for (const entry of entries) {
      assert.ok(entry.id && entry.name && entry.focus && entry.url && entry.availability);
      assert.ok(entry.url.startsWith('https://'));
      assert.equal(typeof entry.phone, 'string');
      assert.equal(typeof entry.sms, 'string');
      assert.equal(typeof entry.smsBody, 'string');
      assert.equal(typeof entry.note, 'string');
    }
  }

  const allEntries = Object.values(REGIONAL_CRISIS_DIRECTORY).flat();
  const allUrls = allEntries.map((e) => e.url);
  const allPhones = allEntries.map((e) => e.phone);

  assert.ok(allPhones.includes('1-800-799-7233'), 'Includes NDVH phone');
  assert.ok(allPhones.includes('1-800-656-4673'), 'Includes RAINN phone');
  assert.ok(allPhones.includes('1-844-878-2274'), 'Includes CCRI phone');
  assert.ok(allPhones.includes('988'), 'Includes 988');
  assert.ok(allPhones.includes('0808 2000 247'), 'Includes Refuge UK phone');
  assert.ok(allPhones.includes('0808 802 0300'), 'Includes National Stalking Helpline');
  assert.ok(allPhones.includes('0345 6000 459'), 'Includes Revenge Porn Helpline');
  assert.ok(allPhones.includes('1800 737 732'), 'Includes 1800RESPECT');
  assert.ok(allUrls.includes('https://takeitdown.ftc.gov'), 'Includes FTC TAKE IT DOWN portal');
  assert.ok(allUrls.includes('https://stopncii.org'), 'Includes StopNCII.org');
  assert.ok(allUrls.includes('https://www.sheltersafe.ca'), 'Includes ShelterSafe');
  assert.ok(allUrls.includes('https://www.esafety.gov.au'), 'Includes eSafety Australia');
  assert.ok(allUrls.includes('https://chayn.co/global-directory'), 'Includes Chayn');
  assert.ok(allUrls.includes('https://findahelpline.com'), 'Includes Find A Helpline');
});

test('data-safety: acute reset, armor check-in, context tags, boundary scripts & safety plan exports are complete', () => {
  assert.ok(ACUTE_RESET_FLOW.title && ACUTE_RESET_FLOW.subtitle && ACUTE_RESET_FLOW.validationNote);
  assert.ok(ACUTE_RESET_FLOW.steps.length >= 4);
  for (const step of ACUTE_RESET_FLOW.steps) {
    assert.ok(step.id && step.title && step.durationSec > 0 && step.cue && step.somaticAction && step.reducedMotionNote);
  }
  const targetActions = new Set(ACUTE_RESET_FLOW.postActions.map((a) => a.targetAction));
  assert.deepEqual(targetActions, new Set(['log', 'scripts', 'breathe', 'rest']));

  assert.ok(ARMOR_CHECKIN_DATA.loadTags.length >= 6);
  assert.ok(ARMOR_CHECKIN_DATA.releasePrompts.length >= 4);
  assert.ok(ARMOR_CHECKIN_DATA.fierceCompassionPrompts.length >= 4);

  assert.deepEqual(
    INCIDENT_CONTEXT_TAGS.map((t) => t.id),
    ['street-transit', 'workplace', 'intimate-home', 'digital-online', 'institutional', 'other']
  );

  assert.ok(SAFETY_BOUNDARY_SCRIPTS.length >= 9);
  const tiers = new Set(SAFETY_BOUNDARY_SCRIPTS.map((s) => s.tier));
  assert.deepEqual(tiers, new Set(['public', 'workplace', 'high-conflict']));
  for (const script of SAFETY_BOUNDARY_SCRIPTS) {
    assert.ok(script.id && script.tierLabel && script.title && script.situation && script.script && script.safetyNote);
  }

  assert.ok(PERSONAL_SAFETY_PLAN_FIELDS.length >= 5);
  for (const field of PERSONAL_SAFETY_PLAN_FIELDS) {
    assert.ok(field.id && field.label && field.placeholder && field.hint);
  }
});

test('safety-shield: STORAGE_PREFIX, isTripleShiftPress edge cases, and getSavedTheme', () => {
  assert.equal(STORAGE_PREFIX, 'solace_');

  // Triple Shift edge cases
  assert.equal(isTripleShiftPress([], 2000), false);
  assert.equal(isTripleShiftPress([1500, 1900], 2000), false);
  assert.equal(isTripleShiftPress([800, 1400, 2000], 2000, 1200), true, 'exact 1200ms boundary triggers');
  assert.equal(isTripleShiftPress([799, 1400, 2000], 2000, 1200), false, '1201ms oldest press does not trigger');
  assert.equal(isTripleShiftPress([100, 200, 1200, 1600, 2000], 2000, 1200), true, 'stale plus 3 recent triggers');
  assert.equal(isTripleShiftPress([1000, 1500, 2500], 2000, 1200), false, 'future timestamp ignored');
  assert.equal(isTripleShiftPress(null, 2000), false);
  assert.equal(isTripleShiftPress([1000, 1100, 1200], Number.NaN), false);

  // getSavedTheme edge cases
  const makeMockStorage = (val) => ({
    getItem(key) {
      return key === 'solace_theme_v1' ? val : null;
    }
  });
  assert.equal(getSavedTheme(null), 'light');
  assert.equal(getSavedTheme(makeMockStorage(null)), 'light');
  assert.equal(getSavedTheme(makeMockStorage('light')), 'light');
  assert.equal(getSavedTheme(makeMockStorage('evening')), 'evening');
  assert.equal(getSavedTheme(makeMockStorage('neon-invalid')), 'light');
  assert.equal(
    getSavedTheme({
      getItem() {
        throw new Error('SecurityError');
      }
    }),
    'light'
  );
});

test('server.mjs: security headers, GET/HEAD/405 enforcement, and path traversal blocking', async () => {
  const server = createSolaceServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    // 1. GET / returns 200 + strict security/privacy headers
    const home = await rawHttpRequest({ port, method: 'GET', path: '/' });
    assert.equal(home.statusCode, 200);
    assert.match(home.headers['content-type'], /^text\/html/);
    assert.equal(home.headers['x-content-type-options'], 'nosniff');
    assert.equal(home.headers['referrer-policy'], 'no-referrer');
    assert.equal(home.headers['cache-control'], 'no-store');
    assert.equal(home.headers['permissions-policy'], 'geolocation=(), microphone=(), camera=()');

    const csp = home.headers['content-security-policy'];
    assert.ok(csp, 'CSP header must be present');
    assert.match(csp, /default-src 'self'/);
    assert.match(csp, /script-src 'self'/);
    assert.match(csp, /style-src 'self' 'unsafe-inline'/);
    assert.match(csp, /img-src 'self' data:/);
    assert.match(csp, /connect-src 'none'/);
    assert.match(csp, /frame-ancestors 'none'/);
    assert.match(csp, /base-uri 'self'/);
    assert.match(csp, /form-action 'self'/);

    // 2. JS file served with Cache-Control: no-store
    const jsRes = await rawHttpRequest({ port, method: 'GET', path: '/data-safety.js' });
    assert.equal(jsRes.statusCode, 200);
    assert.equal(jsRes.headers['cache-control'], 'no-store');

    // 3. HEAD / returns 200 with empty body
    const headRes = await rawHttpRequest({ port, method: 'HEAD', path: '/' });
    assert.equal(headRes.statusCode, 200);
    assert.equal(headRes.body, '');

    // 4. POST / returns 405 Method Not Allowed
    const postRes = await rawHttpRequest({ port, method: 'POST', path: '/' });
    assert.equal(postRes.statusCode, 405);
    assert.equal(postRes.headers['allow'], 'GET, HEAD');

    // 5. Path traversal attempts blocked (403/404) and never leak package.json
    const traversalRaw = await rawHttpRequest({ port, method: 'GET', path: '/../package.json' });
    assert.ok([403, 404].includes(traversalRaw.statusCode), `Expected 403/404, got ${traversalRaw.statusCode}`);
    assert.equal(traversalRaw.body.includes('"name"'), false);

    const traversalEncoded = await rawHttpRequest({ port, method: 'GET', path: '/%2e%2e/package.json' });
    assert.equal(traversalEncoded.statusCode, 403);
    assert.equal(traversalEncoded.body.includes('"name"'), false);

    // 6. Malformed percent-encoding returns 400
    const badUri = await rawHttpRequest({ port, method: 'GET', path: '/%E0%A4%A' });
    assert.equal(badUri.statusCode, 400);

    // 7. Missing static file returns 404
    const missing = await rawHttpRequest({ port, method: 'GET', path: '/nonexistent-asset.js' });
    assert.equal(missing.statusCode, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
