import { timingSafeEqual } from 'node:crypto';
import { healthQuestionnaire as source } from '../../src/content/health-questionnaire.js';
import { HEALTH_CONSENT_TEXT, createQuestionnaireState, questionnaireSteps, clearInapplicableAnswers, validateQuestionnaireStep } from '../../src/health-questionnaire-state.js';
import { buildHealthRecord, completedHealthHtml } from '../../src/health-questionnaire-record.js';

const object = value => value && typeof value === 'object' && !Array.isArray(value);
const text = (value, max = 3000) => typeof value === 'string' && value.length <= max;
const response = (statusCode, data) => ({ statusCode, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }, body: JSON.stringify(data) });

function normalise(input) {
  if (!object(input) || input.schemaVersion !== 1 || !object(input.details) || !object(input.answers) || !object(input.declaration)) throw new Error('Invalid record');
  if (typeof input.submissionId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.submissionId)) throw new Error('Invalid reference');
  if (!text(input.submittedAt, 30) || !Number.isFinite(Date.parse(input.submittedAt)) || new Date(input.submittedAt).toISOString() !== input.submittedAt) throw new Error('Invalid timestamp');
  if (input.consentWording !== HEALTH_CONSENT_TEXT) throw new Error('Current consent required');
  const { details, answers, declaration } = input;
  if (!text(details.name, 300) || !text(details.email, 254) || !text(details.mobile, 32) || !text(details.support) || !Array.isArray(details.interests) || details.interests.length > 4 || details.interests.some(value => !['Movement', 'Workshops', 'Creative', 'Retreats'].includes(value))) throw new Error('Invalid details');
  if (!text(declaration.date, 10) || !text(declaration.signature, 300) || !text(declaration.witness, 300) || !text(declaration.guardianSignature, 300) || typeof declaration.needsGuardian !== 'boolean' || declaration.acknowledged !== true || declaration.healthConsent !== true) throw new Error('Invalid declaration');
  const state = createQuestionnaireState();
  state.details = { name: details.name, email: details.email, mobile: details.mobile, interests: [...new Set(details.interests)], support: details.support };
  state.declaration = { date: declaration.date, signature: declaration.signature, witness: declaration.witness, guardianSignature: declaration.guardianSignature, needsGuardian: declaration.needsGuardian, acknowledged: true, healthConsent: true };
  for (const question of [...source.general, ...source.conditions.flatMap(c => [c.gate, ...c.questions])]) {
    if (answers[question.id] !== undefined) {
      if (!['YES', 'NO'].includes(answers[question.id])) throw new Error('Invalid clinical answer');
      state.answers[question.id] = answers[question.id];
    }
  }
  for (const detail of [...source.general.filter(q => q.detail).map(q => q.detail), ...source.conditions.filter(c => c.detail).map(c => c.detail)]) {
    const value = answers[detail.id];
    if (value === undefined) continue;
    if (detail.type === 'multiple') {
      if (!Array.isArray(value) || value.length > detail.options.length || value.some(item => !detail.options.includes(item))) throw new Error('Invalid condition selection');
      state.answers[detail.id] = [...new Set(value)];
    } else {
      if (!text(value)) throw new Error('Invalid condition details');
      state.answers[detail.id] = value;
    }
  }
  clearInapplicableAnswers(state);
  for (const step of questionnaireSteps(state)) if (Object.keys(validateQuestionnaireStep({ ...state, step })).length) throw new Error('Incomplete questionnaire');
  // Rebuild from the validated clinical answers. Never trust browser-supplied
  // HTML, copied consent wording or extra object keys.
  return buildHealthRecord(state, { id: input.submissionId, submittedAt: input.submittedAt });
}

export function createReportHandler(getSecret = () => process.env.HEALTH_REPORTING_SECRET) {
  return async event => {
    if (event.httpMethod !== 'POST') return response(405, { error: 'POST required' });
    const secret = getSecret();
    if (typeof secret !== 'string' || secret.length < 32) return response(503, { error: 'Reporting connection is not configured' });
    const headers = Object.fromEntries(Object.entries(event.headers || {}).map(([key, value]) => [key.toLowerCase(), value]));
    const supplied = Buffer.from(String(headers.authorization || ''));
    const expected = Buffer.from(`Bearer ${secret}`);
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return response(401, { error: 'Unauthorised' });
    if (!String(headers['content-type'] || '').toLowerCase().startsWith('application/json')) return response(415, { error: 'JSON required' });
    const body = event.isBase64Encoded ? Buffer.from(event.body || '', 'base64').toString('utf8') : event.body || '';
    if (Buffer.byteLength(body) > 128 * 1024) return response(413, { error: 'Record is too large' });
    try {
      const record = normalise(JSON.parse(body));
      return response(200, { record, completedHtml: completedHealthHtml(record), attachmentName: `BOAN-questionnaire-${record.submissionId}.pdf` });
    } catch {
      return response(422, { error: 'Invalid or incomplete questionnaire. Check that it uses the current form and consent.' });
    }
  };
}

export const handler = createReportHandler();
