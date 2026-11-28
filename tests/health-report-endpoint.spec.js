import { test, expect } from '@playwright/test';
import { createReportHandler } from '../netlify/functions/prepare-health-report.mjs';
import { createQuestionnaireState } from '../src/health-questionnaire-state.js';
import { healthQuestionnaire as source } from '../src/content/health-questionnaire.js';
import { buildHealthRecord } from '../src/health-questionnaire-record.js';

const testSecret = 'TEST-ONLY-NOT-A-REAL-CREDENTIAL-'.repeat(2);
const handler = createReportHandler(() => testSecret);
const event = record => ({ httpMethod: 'POST', headers: { authorization: `Bearer ${testSecret}`, 'content-type': 'application/json' }, body: JSON.stringify(record) });
function sample() {
  const state = createQuestionnaireState();
  state.details = { name: 'Sample Participant', email: 'sample@example.com', interests: ['Movement'], support: 'Fictional support note' };
  state.answers = Object.fromEntries(source.general.map(q => [q.id, 'NO']));
  state.declaration = { ...state.declaration, signature: 'Sample Participant', acknowledged: true, healthConsent: true };
  return buildHealthRecord(state, { id: state.submission.id, submittedAt: '2026-11-28T12:00:00.000Z' });
}

test('report processing is unavailable without configuration and rejects unauthorised requests', async () => {
  expect((await createReportHandler(() => '')(event(sample()))).statusCode).toBe(503);
  expect((await handler({ ...event(sample()), httpMethod: 'GET' })).statusCode).toBe(405);
  const unauthorised = await handler({ ...event(sample()), headers: { authorization: 'Bearer incorrect' } });
  expect(unauthorised.statusCode).toBe(401);
  expect(unauthorised.body).not.toContain('Sample Participant');
  expect(unauthorised.headers['Cache-Control']).toBe('no-store');
});

test('the protected endpoint rebuilds spreadsheet cells and escaped HTML from checked answers', async () => {
  const input = sample();
  input.details.name = '=HYPERLINK("https://example.invalid","sample")';
  input.details.support = '<script>alert(1)</script><img src="https://example.invalid/example">';
  input.excelRow.Name = '=ATTACKER_FORMULA()';
  input.excelRow.G1 = 'Yes';
  input.completedHtml = '<script>attacker markup</script>';
  input.answers.unknown = 'Never export this';
  input.answers.F1a = 'YES';
  const result = await handler(event(input));
  expect(result.statusCode).toBe(200);
  const output = JSON.parse(result.body);
  expect(output.record.excelRow.Name.slice(0, 2)).toBe("'=");
  expect(output.record.excelRow.G1).toBe('No');
  expect(output.record.excelRow.F1a).toBe('Not asked');
  expect(output.record.answers.unknown).toBeUndefined();
  expect(output.completedHtml).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  expect(output.completedHtml).not.toContain('<script>');
  expect(output.completedHtml).not.toContain('<img ');
  expect(output.completedHtml).not.toContain('attacker markup');
  expect(output.attachmentName).toBe(`BOAN-questionnaire-${input.submissionId}.pdf`);
});

test('missing branch details, old consent and incorrectly typed answers cannot produce a report', async () => {
  const missing = sample();
  missing.answers.G1 = 'YES';
  expect((await handler(event(missing))).statusCode).toBe(422);
  const consent = sample();
  consent.consentWording = 'Different wording';
  expect((await handler(event(consent))).statusCode).toBe(422);
  const malformed = sample();
  malformed.details.name = { invalid: true };
  expect((await handler(event(malformed))).statusCode).toBe(422);
  const noConsent = sample();
  noConsent.declaration.healthConsent = false;
  expect((await handler(event(noConsent))).statusCode).toBe(422);
});

test('report requests reject unexpected content types, excessive input and malformed JSON', async () => {
  expect((await handler({ ...event(sample()), headers: { authorization: `Bearer ${testSecret}`, 'content-type': 'text/plain' } })).statusCode).toBe(415);
  expect((await handler({ ...event(sample()), body: 'x'.repeat(128 * 1024 + 1) })).statusCode).toBe(413);
  expect((await handler({ ...event(sample()), body: '{broken' })).statusCode).toBe(422);
  const encoded = event(sample());
  expect((await handler({ ...encoded, isBase64Encoded: true, body: Buffer.from(encoded.body).toString('base64') })).statusCode).toBe(200);
});
