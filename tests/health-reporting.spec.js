import { test, expect } from '@playwright/test';
import { healthQuestionnaire as source } from '../src/content/health-questionnaire.js';
import { createQuestionnaireState, HEALTH_CONSENT_TEXT } from '../src/health-questionnaire-state.js';
import { buildHealthSubmission } from '../src/health-questionnaire-submission.js';
import { buildHealthRecord, completedHealthHtml } from '../src/health-questionnaire-record.js';
function sample() {
  const state = createQuestionnaireState();
  state.details = { name: 'Sample Participant', email: 'sample@example.com', mobile: '07700 900123', interests: ['Movement'], support: 'Sample support' };
  state.answers = Object.fromEntries(source.general.map(q => [q.id, 'NO']));
  state.declaration = { ...state.declaration, signature: 'Sample Participant', acknowledged: true, healthConsent: true };
  return state;
}
test('PDF records preserve required contact details and retry references without a spreadsheet payload', () => {
  const state = sample();
  state.answers.F1a = 'YES';
  state.answers.unknown = 'Do not export';
  const first = buildHealthSubmission(state);
  expect(buildHealthSubmission(state).toString()).toBe(first.toString());
  const record = JSON.parse(first.get('response-data'));
  expect(record.details.mobile).toBe('07700 900123');
  expect(first.get('mobile')).toBe('07700 900123');
  expect(first.get('questionnaire-results')).toContain('Mobile: 07700 900123');
  expect(record).not.toHaveProperty('excelRow');
  expect(record.answers.F1a).toBeUndefined();
  expect(record.answers.unknown).toBeUndefined();
  expect(record.consentWording).toBe(HEALTH_CONSENT_TEXT);
  expect(record.consentWording).toContain('enquiries@boan.uk');
});
test('completed documents retain applicable questions and escaped contact details', () => {
  const state = sample();
  state.details.support = '<script>window.injected=true</script>';
  state.answers.G1 = 'YES';
  state.answers['G1-details'] = ['High blood pressure'];
  for (const c of source.conditions) { state.answers[c.id] = 'YES'; for (const q of c.questions) state.answers[q.id] = 'NO'; }
  state.answers['F10-details'] = 'Sample medication';
  const record = buildHealthRecord(state, state.submission);
  const html = completedHealthHtml(record);
  for (const q of [...source.general, ...source.conditions.flatMap(c => [c.gate, ...c.questions])]) expect(html).toContain(`<h3>${q.id}.`);
  expect(html).toContain('07700 900123');
  expect(html).toContain('&lt;script&gt;');
  expect(html).not.toContain('<script>');
});
test('public document downloads have no spreadsheet downloads', async ({ page, request }) => {
  await page.goto('/downloads/');
  await expect(page.locator('a[href$=".xlsx"]')).toHaveCount(0);
  await expect(page.locator('main')).toContainText('enquiries@boan.uk');
  const pdf = await request.get('/downloads/boan-completed-questionnaire-SAMPLE.pdf');
  expect(pdf.ok()).toBe(true);
  expect((await pdf.body()).subarray(0, 5).toString()).toBe('%PDF-');
  const schema = await (await request.get('/downloads/boan-health-response-schema.json')).json();
  expect(schema.properties).not.toHaveProperty('excelRow');
});
