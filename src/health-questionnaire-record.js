import { healthQuestionnaire as source } from './content/health-questionnaire.js';
import { HEALTH_CONSENT_TEXT, clearInapplicableAnswers, guidanceFor, needsFollowups } from './health-questionnaire-state.js';

const clinicalColumns = [
  ...source.general.flatMap(q => [{ key: q.id, label: q.text }, ...(q.detail ? [{ key: q.detail.id.replace('-details', 'Details'), answerKey: q.detail.id, label: q.detail.text }] : [])]),
  ...source.conditions.flatMap(c => [{ key: c.id, label: c.gate.text }, ...c.questions.map(q => ({ key: q.id, label: q.text })), ...(c.detail ? [{ key: c.detail.id.replace('-details', 'Details'), answerKey: c.detail.id, label: c.detail.text }] : [])]),
];

export const healthResponseColumns = [
  { key: 'SubmissionID', label: 'Unique reference for this questionnaire; repeated delivery attempts use the same reference.' },
  { key: 'SubmittedAtUTC', label: 'Date and time the questionnaire was first sent, in UTC.' },
  { key: 'Name', label: 'Participant name' }, { key: 'Email', label: 'Participant email address' },
  { key: 'ProgrammeInterests', label: 'Programme interests' }, { key: 'ParticipationSupport', label: 'What would help you take part?' },
  ...clinicalColumns,
  { key: 'Guidance', label: 'Recommendations shown to the participant; not an assessment by BOAN.' },
  { key: 'DeclarationDate', label: 'Date entered for the participant declaration' },
  { key: 'TypedAcknowledgement', label: 'Participant typed acknowledgement; not an identity-verified electronic signature.' },
  { key: 'Witness', label: 'Optional witness' }, { key: 'GuardianNeeded', label: 'Parent, guardian or care provider acknowledgement required' },
  { key: 'GuardianAcknowledgement', label: 'Parent, guardian or care provider typed acknowledgement, when applicable' },
  { key: 'DeclarationUnderstood', label: 'Participant confirmed they read and understood the declaration' },
  { key: 'HealthConsent', label: 'Explicit health-information consent given' },
  { key: 'ConsentWording', label: 'The consent wording agreed to by the participant' },
  { key: 'QuestionnaireVersion', label: 'PAR-Q+ source version' },
];

const display = value => Array.isArray(value) ? value.join(', ') : value === 'YES' ? 'Yes' : value === 'NO' ? 'No' : String(value ?? '');
// Keep input as text when Excel receives it; never evaluate participant input
// as a spreadsheet formula. The PDF retains the original, unprefixed wording.
export const excelText = value => /^[\t\r\n]|^\s*[=+@-]/.test(String(value ?? '')) ? `'${value}` : String(value ?? '');
const escape = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

export function buildHealthRecord(state, metadata) {
  const active = structuredClone(state);
  clearInapplicableAnswers(active);
  const values = {
    SubmissionID: metadata.id, SubmittedAtUTC: metadata.submittedAt,
    Name: active.details.name.trim(), Email: active.details.email.trim(),
    ProgrammeInterests: display(active.details.interests), ParticipationSupport: active.details.support,
    Guidance: guidanceFor(active).join('\n\n'), DeclarationDate: active.declaration.date,
    TypedAcknowledgement: active.declaration.signature, Witness: active.declaration.witness,
    GuardianNeeded: active.declaration.needsGuardian ? 'Yes' : 'No',
    GuardianAcknowledgement: active.declaration.needsGuardian ? active.declaration.guardianSignature : 'Not applicable',
    DeclarationUnderstood: active.declaration.acknowledged ? 'Yes' : 'No',
    HealthConsent: active.declaration.healthConsent ? 'Yes' : 'No', ConsentWording: HEALTH_CONSENT_TEXT,
    QuestionnaireVersion: 'PAR-Q+ © 2025; source date 01-11-2024',
  };
  const applicable = new Set(source.general.map(q => q.id));
  for (const q of source.general) if (q.detail && active.answers[q.id] === 'YES') applicable.add(q.detail.id);
  if (needsFollowups(active)) {
    for (const condition of source.conditions) {
      applicable.add(condition.id);
      if (active.answers[condition.id] === 'YES') {
        for (const q of condition.questions) applicable.add(q.id);
        if (condition.detail) applicable.add(condition.detail.id);
      }
    }
  }
  for (const column of clinicalColumns) {
    const answerKey = column.answerKey || column.key;
    values[column.key] = applicable.has(answerKey) ? display(active.answers[answerKey]) : 'Not asked';
  }
  // Explicitly select known answers; no hidden, stale or unknown state keys.
  const answers = Object.fromEntries([...applicable].map(key => [key, active.answers[key]]));
  return {
    schemaVersion: 1, submissionId: metadata.id, submittedAt: metadata.submittedAt,
    details: { name: values.Name, email: values.Email, interests: [...active.details.interests], support: active.details.support },
    answers, declaration: { ...active.declaration }, consentWording: HEALTH_CONSENT_TEXT,
    excelRow: Object.fromEntries(healthResponseColumns.map(column => [column.key, excelText(values[column.key])])),
  };
}

export function completedHealthHtml(record) {
  const state = { details: record.details, answers: record.answers, declaration: record.declaration };
  const row = (label, value) => `<tr><th scope="row">${escape(label)}</th><td>${escape(display(value) || 'Not provided')}</td></tr>`;
  const question = q => `<div class="question"><h3>${escape(q.id)}. ${escape(q.text)}</h3>${q.note ? `<p class="note">${escape(q.note)}</p>` : ''}<p><strong>Answer: ${escape(display(record.answers[q.id]) || 'Not provided')}</strong></p>${q.detail && record.answers[q.id] === 'YES' ? `<p>${escape(q.detail.text)}<br>${escape(display(record.answers[q.detail.id]))}</p>` : ''}</div>`;
  const conditions = needsFollowups(state) ? source.conditions.map(condition => `<section><h2>${escape(condition.title)}</h2>${question(condition.gate)}${record.answers[condition.id] === 'YES' ? condition.questions.map(question).join('') + (condition.detail ? `<p>${escape(condition.detail.text)}<br>${escape(display(record.answers[condition.detail.id]))}</p>` : '') : ''}</section>`).join('') : '';
  const declaration = needsFollowups(state) ? source.declarations.followup : source.declarations.general;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>BOAN completed health questionnaire</title><style>
@page{size:A4;margin:18mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#010a4f;font-size:11pt;line-height:1.5;margin:0}header{border-bottom:5px solid #77d200;padding-bottom:15px;margin-bottom:25px}.brand{font-size:25pt;font-weight:bold;color:#010a4f}.brand span{color:#c02d87}h1{font-size:23pt;line-height:1.2;margin:15px 0}h2{font-size:16pt;padding:9px 12px;background:#ffe6f5;border-left:5px solid #77d200;break-after:avoid}h3{font-size:11pt;margin:0 0 7px}p{white-space:pre-wrap;overflow-wrap:anywhere}.meta{font-size:9pt}.question{margin:18px 0;break-inside:avoid}.note{font-size:10pt;background:#fff6fb;padding:8px}.question p{margin:6px 0}table{width:100%;border-collapse:collapse;table-layout:fixed;margin:15px 0}tr{break-inside:avoid}th,td{text-align:left;vertical-align:top;border-bottom:1px solid #ddd;padding:9px;overflow-wrap:anywhere;white-space:pre-wrap}th{width:34%;background:#f5faee}footer{border-top:1px solid #010a4f;margin-top:25px;padding-top:10px;font-size:9pt}
</style></head><body><header><div class="brand">BO<span>AN</span></div><p>Builders Of A Nation CIC</p><h1>Completed health questionnaire</h1><p class="meta">Reference: ${escape(record.submissionId)}<br>Submitted (UTC): ${escape(record.submittedAt)}</p></header>
<h2>Your details</h2><table>${row('Name', record.details.name)}${row('Email', record.details.email)}${row('Programme interests', record.details.interests)}${row('What would help participation', record.details.support)}</table>
<section><h2>General health</h2><p>${escape(source.title)}</p>${source.general.map(question).join('')}</section>${conditions}
<section><h2>Guidance shown to the participant</h2>${guidanceFor(state).map(value => `<p>${escape(value)}</p>`).join('')}</section>
<section><h2>Participant declaration</h2><p>${escape(declaration)}</p><p>${escape(source.guardianNote)}</p><table>${row('Date', record.declaration.date)}${row('Typed acknowledgement', record.declaration.signature)}${row('Witness', record.declaration.witness)}${row('Guardian required', record.declaration.needsGuardian ? 'Yes' : 'No')}${record.declaration.needsGuardian ? row('Guardian typed acknowledgement', record.declaration.guardianSignature) : ''}${row('Declaration read and understood', record.declaration.acknowledged ? 'Yes' : 'No')}</table></section>
<section><h2>Health-information consent</h2><p>${escape(record.consentWording)}</p><p><strong>Consent given: ${record.declaration.healthConsent ? 'Yes' : 'No'}</strong></p></section>
<footer>Private participant information — for BOAN’s authorised team.<br>PAR-Q+ © 2025 PAR-Q+ Collaboration; source date 01-11-2024. Typed acknowledgements are recorded as supplied; this document does not verify identity or provide medical clearance.</footer></body></html>`;
}
