import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  formatIncidentExport,
  encryptVaultPayload,
  decryptVaultPayload,
  formatSafetyPlanExport
} from '../public/safety-features.js';

describe('formatIncidentExport', () => {
  const sampleEntries = [
    {
      id: 'inc-2',
      occurredAt: '2026-03-15T18:30:00.000Z',
      contextTag: 'workplace',
      contextLabel: 'Workplace',
      location: 'Slack DM',
      facts: 'Manager wrote: "You are being way too sensitive about the shift change."',
      evidenceNote: 'Screenshot saved in external cloud folder.',
      privateNotes: 'My hands were shaking and I cried in the bathroom afterward.'
    },
    {
      id: 'inc-1',
      occurredAt: '2026-03-10T09:15:00.000Z',
      contextTag: 'street-transit',
      contextLabel: 'Public & Transit',
      location: 'Green Line platform',
      facts: 'Stranger followed me for two blocks after I declined to give my number.',
      evidenceNote: 'Texted Maya timestamp at 9:20 AM.',
      privateNotes: 'Felt frozen and guilty for not yelling at him.'
    }
  ];

  it('strictly omits private emotional notes when includePrivate is false (default) while preserving chronological order, timestamps, facts, and quotes', () => {
    const output = formatIncidentExport(sampleEntries);

    assert.match(output, /FACTS-ONLY EXPORT/i);
    // Chronological order: March 10 entry comes before March 15 entry
    const firstIdx = output.indexOf('2026-03-10 09:15:00 UTC');
    const secondIdx = output.indexOf('2026-03-15 18:30:00 UTC');
    assert.ok(firstIdx !== -1, 'Expected earlier timestamp in export');
    assert.ok(secondIdx !== -1, 'Expected later timestamp in export');
    assert.ok(firstIdx < secondIdx, 'Entries must be sorted chronologically');

    // Observable facts, quotes, location, and evidence notes preserved
    assert.match(output, /Green Line platform/);
    assert.match(output, /Stranger followed me for two blocks/);
    assert.match(output, /You are being way too sensitive about the shift change/);
    assert.match(output, /Screenshot saved in external cloud folder/);

    // Private feelings strictly omitted
    assert.doesNotMatch(output, /hands were shaking/i);
    assert.doesNotMatch(output, /cried in the bathroom/i);
    assert.doesNotMatch(output, /Felt frozen and guilty/i);
    assert.doesNotMatch(output, /Private Emotional \/ Body Notes/i);
  });

  it('includes both facts and clearly labeled private notes when includePrivate is true', () => {
    const output = formatIncidentExport(sampleEntries, { includePrivate: true });

    assert.match(output, /FULL PERSONAL COPY/i);
    assert.match(output, /Observable Facts & Verbatim Quotes:/);
    assert.match(output, /You are being way too sensitive about the shift change/);
    assert.match(output, /Private Emotional \/ Body Notes \(Personal\):/);
    assert.match(output, /My hands were shaking and I cried in the bathroom afterward\./);
    assert.match(output, /Felt frozen and guilty for not yelling at him\./);
  });

  it('handles empty entries gracefully', () => {
    const output = formatIncidentExport([]);
    assert.match(output, /Total entries: 0/);
    assert.match(output, /No incident entries recorded\./);
  });
});

describe('encryptVaultPayload and decryptVaultPayload (Web Crypto PBKDF2 + AES-GCM)', () => {
  it('round-trips plaintext with the right passphrase and produces random salt/IV bundles', async () => {
    const secret = JSON.stringify([
      { id: 'inc-1', facts: 'Exact quote recorded at 14:05', privateNotes: 'Deep breath.' }
    ]);
    const passphrase = 'quiet-meadow-passphrase-2026';

    const bundleA = await encryptVaultPayload(secret, passphrase);
    const bundleB = await encryptVaultPayload(secret, passphrase);

    assert.equal(bundleA.alg, 'AES-GCM');
    assert.equal(bundleA.kdf, 'PBKDF2');
    assert.equal(bundleA.hash, 'SHA-256');
    assert.equal(bundleA.iterations, 150000);
    assert.notEqual(bundleA.salt, bundleB.salt, 'Salt must be random per encryption');
    assert.notEqual(bundleA.iv, bundleB.iv, 'IV must be random per encryption');
    assert.notEqual(bundleA.ciphertext, bundleB.ciphertext);
    assert.doesNotMatch(JSON.stringify(bundleA), /Exact quote recorded/);

    const decryptedFromObj = await decryptVaultPayload(bundleA, passphrase);
    assert.equal(decryptedFromObj, secret);

    const decryptedFromJson = await decryptVaultPayload(JSON.stringify(bundleB), passphrase);
    assert.equal(decryptedFromJson, secret);
  });

  it('rejects decryption when given the wrong passphrase', async () => {
    const bundle = await encryptVaultPayload('sensitive reality anchor', 'correct-passphrase');
    await assert.rejects(
      () => decryptVaultPayload(bundle, 'wrong-passphrase'),
      /decrypt|passphrase/i
    );
  });
});

describe('formatSafetyPlanExport', () => {
  const fields = [
    { id: 'safe_people', label: 'Safe People & Code Word' },
    { id: 'digital_ally', label: 'Trusted Digital Ally' },
    { id: 'safe_device', label: 'Unmonitored Device & Safe Place Plan' }
  ];

  it('formats populated fields cleanly and skips blank fields', () => {
    const text = formatSafetyPlanExport(
      {
        safe_people: 'Elena (sister) — leaf emoji means call with an excuse to leave.',
        digital_ally: '',
        safe_device: 'Public library computer on Oak St + spare Proton email.'
      },
      fields
    );

    assert.match(text, /PERSONAL SAFETY PLAN/i);
    assert.match(text, /Safe People & Code Word:/);
    assert.match(text, /leaf emoji means call with an excuse to leave/);
    assert.match(text, /Unmonitored Device & Safe Place Plan:/);
    assert.match(text, /Public library computer on Oak St/);
    assert.doesNotMatch(text, /Trusted Digital Ally:/);
  });

  it('uses PERSONAL_SAFETY_PLAN_FIELDS defaults cleanly when fields arg is omitted', () => {
    const text = formatSafetyPlanExport({
      'safe-people': 'Maya (sister)',
      'code-word': 'Green tea emoji'
    });
    assert.match(text, /Trusted People & Safe Contacts:/);
    assert.match(text, /Maya \(sister\)/);
    assert.match(text, /Discreet Code Word or Emoji Signal:/);
    assert.match(text, /Green tea emoji/);
  });

  it('handles an empty or missing safety plan gracefully', () => {
    const emptyText = formatSafetyPlanExport({}, fields);
    assert.match(emptyText, /PERSONAL SAFETY PLAN/i);
    assert.match(emptyText, /No safety plan sections have been filled in yet\./);

    const nullText = formatSafetyPlanExport(null, fields);
    assert.match(nullText, /No safety plan sections have been filled in yet\./);
  });
});
