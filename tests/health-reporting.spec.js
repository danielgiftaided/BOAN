import { test, expect } from '@playwright/test';
import { healthQuestionnaire as source } from '../src/content/health-questionnaire.js';
import { createQuestionnaireState, HEALTH_CONSENT_TEXT } from '../src/health-questionnaire-state.js';
import { buildHealthSubmission } from '../src/health-questionnaire-submission.js';
import { healthResponseColumns, buildHealthRecord, completedHealthHtml } from '../src/health-questionnaire-record.js';

function sample() {
  const state = createQuestionnaireState();
  state.details = { name: 'Sample Participant', email: 'sample@example.com', interests: ['Movement'], support: 'Sample support' };
  state.answers = Object.fromEntries(source.general.map(q => [q.id, 'NO']));
  state.declaration = { ...state.declaration, signature: 'Sample Participant', acknowledged: true, healthConsent: true };
  return state;
}

test('the Excel record has one column per answer, distinguishes skipped questions and preserves retry references', () => {
  const state = sample();
  state.answers.F1 = 'YES';
  state.answers.F1a = 'YES';
  state.answers['G1-details'] = ['Heart condition'];
  state.answers.unknown = 'Do not export';
  const first = buildHealthSubmission(state);
  const retry = buildHealthSubmission(state);
  expect(first.toString()).toBe(retry.toString());
  const record = JSON.parse(first.get('response-data'));
  expect(record.submissionId).toBe(first.get('submission-id'));
  expect(record.submittedAt).toBe(first.get('submitted-at'));
  expect(record.submittedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  expect(Object.keys(record.excelRow)).toEqual(healthResponseColumns.map(c => c.key));
  expect(new Set(healthResponseColumns.map(c => c.key)).size).toBe(69);
  expect(record.excelRow.G1).toBe('No');
  expect(record.excelRow.G1Details).toBe('Not asked');
  expect(record.excelRow.F1).toBe('Not asked');
  expect(record.excelRow.F1a).toBe('Not asked');
  expect(record.answers.F1a).toBeUndefined();
  expect(record.answers.unknown).toBeUndefined();
  expect(record.consentWording).toBe(HEALTH_CONSENT_TEXT);
  expect(record.excelRow.ConsentWording).toBe(HEALTH_CONSENT_TEXT);
  expect(first.has('completed-form-html')).toBe(false);
});

test('completed documents retain all applicable wording, escape HTML and keep spreadsheet inputs as text', () => {
  const state = sample();
  state.details.name = '=HYPERLINK("https://example.invalid","sample")';
  state.details.support = '<script>window.reportInjected=true</script><img src="https://example.invalid/sample">';
  state.answers.G1 = 'YES';
  state.answers['G1-details'] = ['High blood pressure'];
  for (const c of source.conditions) {
    state.answers[c.id] = 'YES';
    for (const q of c.questions) state.answers[q.id] = 'NO';
  }
  state.answers['F10-details'] = '+Sample medication note';
  state.declaration.signature = 'Zoë — Sample';
  state.declaration.needsGuardian = true;
  state.declaration.guardianSignature = '@Sample Guardian';
  const record = buildHealthRecord(state, { id: 'sample-id', submittedAt: '2026-11-28T12:00:00.000Z' });
  const html = completedHealthHtml(record);
  for (const q of [...source.general, ...source.conditions.flatMap(c => [c.gate, ...c.questions])]) expect(html).toContain(`<h3>${q.id}.`);
  expect(html).toContain('Zoë — Sample');
  expect(html).toContain('&lt;script&gt;window.reportInjected=true');
  expect(html).not.toContain('<script>');
  expect(html).not.toContain('<img ');
  expect(record.excelRow.Name.slice(0, 2)).toBe("'=");
  expect(record.excelRow.F10Details).toBe("'+Sample medication note");
  expect(record.excelRow.GuardianAcknowledgement).toBe("'@Sample Guardian");
  expect(html).toContain('+Sample medication note');
  state.answers.F1 = 'NO';
  const changed = buildHealthRecord(state, { id: 'sample-id', submittedAt: record.submittedAt });
  expect(changed.excelRow.F1).toBe('No');
  expect(changed.excelRow.F1a).toBe('Not asked');
  expect(completedHealthHtml(changed)).not.toContain('<h3>F1a.');
});

test('the public reporting downloads contain a blank workbook, fictional PDF and connection instructions', async ({ page, request }) => {
  await page.goto('/downloads/');
  const workbook = page.getByRole('link', { name: 'Download the blank Excel response sheet', exact: true });
  await expect(workbook).toHaveAttribute('download', 'BOAN-Health-Responses-Template.xlsx');
  const xlsx = await request.get('/downloads/boan-health-responses-template.xlsx');
  expect(xlsx.ok()).toBe(true);
  expect((await xlsx.body()).subarray(0, 2).toString()).toBe('PK');
  const pdf = await request.get('/downloads/boan-completed-questionnaire-SAMPLE.pdf');
  expect(pdf.ok()).toBe(true);
  expect((await pdf.body()).subarray(0, 5).toString()).toBe('%PDF-');
  const schema = await (await request.get('/downloads/boan-health-response-schema.json')).json();
  expect(Object.keys(schema.properties.excelRow.properties)).toEqual(healthResponseColumns.map(c => c.key));
  const guide = await (await request.get('/downloads/boan-reporting-setup.md')).text();
  expect(guide).toContain('The Microsoft flow is not installed or connected by this repository');
  await expect(page.locator('main')).toContainText('still require the Netlify and Microsoft connections');
});
