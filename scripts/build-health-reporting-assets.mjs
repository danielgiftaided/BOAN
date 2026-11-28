import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { healthQuestionnaire as source } from '../src/content/health-questionnaire.js';
import { createQuestionnaireState } from '../src/health-questionnaire-state.js';
import { healthResponseColumns, buildHealthRecord, completedHealthHtml } from '../src/health-questionnaire-record.js';

const out = resolve('public/downloads');
await mkdir(out, { recursive: true });
execFileSync('python3', ['scripts/build-health-response-workbook.py', resolve(out, 'boan-health-responses-template.xlsx')], { input: JSON.stringify(healthResponseColumns), stdio: ['pipe', 'inherit', 'inherit'] });
const state = createQuestionnaireState();
state.details = { name: 'SAMPLE — Fictional Participant', email: 'sample@example.com', interests: ['Movement', 'Creative'], support: 'Fictional example: a welcoming introduction before my first session.' };
state.answers = Object.fromEntries(source.general.map(q => [q.id, 'NO']));
state.answers.G1 = 'YES';
state.answers['G1-details'] = ['High blood pressure'];
for (const c of source.conditions) state.answers[c.id] = 'NO';
state.answers.F4 = 'YES';
state.answers.F4a = 'NO';
state.answers.F4b = 'NO';
state.declaration = { ...state.declaration, date: '2026-11-28', signature: 'SAMPLE — Fictional Participant', acknowledged: true, healthConsent: true };
const record = buildHealthRecord(state, { id: 'SAMPLE-00000000-0000-4000-8000-000000000000', submittedAt: '2026-11-28T12:00:00.000Z' });
const html = completedHealthHtml(record).replace('<body>', '<body><p style="background:#ffe6f5;padding:12px;font-weight:bold">SAMPLE ONLY — fictional answers, not a participant record.</p>');
await writeFile(resolve(out, 'boan-completed-questionnaire-SAMPLE.html'), html);
const escape = text => text.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const markup = text => escape(text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>');
let inCode = false;
const guideBody = (await readFile(resolve(out, 'boan-reporting-setup.md'), 'utf8')).split('\n').map(line => {
  if (line.startsWith('```')) { inCode = !inCode; return inCode ? '<pre>' : '</pre>'; }
  if (inCode) return escape(line) + '\n';
  const heading = line.match(/^(#{1,3}) (.*)$/);
  if (heading) return `<h${heading[1].length}>${markup(heading[2])}</h${heading[1].length}>`;
  if (!line.trim()) return '';
  return `<p>${markup(line.replace(/^- /, '• '))}</p>`;
}).join('\n');
const guideHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>BOAN reporting setup guide</title><style>@page{size:A4;margin:18mm}body{font:11pt/1.6 Arial,sans-serif;color:#010a4f;max-width:850px;margin:auto;padding:25px}h1{font-size:24pt;line-height:1.2;border-bottom:6px solid #77d200;padding-bottom:18px}h2{background:#ffe6f5;padding:10px;font-size:17pt}h3{font-size:13pt}h1,h2,h3{break-after:avoid}pre{font:9pt/1.5 monospace;white-space:pre-wrap;overflow-wrap:anywhere;padding:12px;background:#f2f8e9;break-inside:avoid}code{font:10pt monospace;overflow-wrap:anywhere}p{overflow-wrap:anywhere}@media print{body{padding:0}}</style></head><body>${guideBody}</body></html>`;
await writeFile(resolve(out, 'boan-reporting-setup.html'), guideHtml);
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
const browser = await chromium.launch({ executablePath });
try {
  const page = await browser.newPage();
  await page.route('**/*', route => route.abort()); // Completed records have no external fonts, images or requests.
  await page.setContent(html);
  await page.pdf({ path: resolve(out, 'boan-completed-questionnaire-SAMPLE.pdf'), format: 'A4', printBackground: true, displayHeaderFooter: true,
    headerTemplate: '<div style="font:9px Arial;color:#010a4f;margin:auto">BOAN — SAMPLE ONLY</div>',
    footerTemplate: '<div style="font:9px Arial;color:#010a4f;margin:auto">Sample completed questionnaire · <span class="pageNumber"></span> / <span class="totalPages"></span></div>',
    margin: { top: '20mm', bottom: '20mm', left: '18mm', right: '18mm' } });
  await page.setContent(guideHtml);
  await page.pdf({ path: resolve(out, 'boan-reporting-setup.pdf'), format: 'A4', printBackground: true, displayHeaderFooter: true,
    headerTemplate: '<div style="font:9px Arial;color:#010a4f;margin:auto">BOAN — reporting setup</div>',
    footerTemplate: '<div style="font:9px Arial;color:#010a4f;margin:auto">Setup required in BOAN accounts · <span class="pageNumber"></span> / <span class="totalPages"></span></div>',
    margin: { top: '20mm', bottom: '20mm', left: '18mm', right: '18mm' } });
} finally { await browser.close(); }
const schema = {
  type: 'object', required: ['schemaVersion', 'submissionId', 'submittedAt', 'excelRow'],
  properties: {
    schemaVersion: { type: 'integer', enum: [1] }, submissionId: { type: 'string' }, submittedAt: { type: 'string' },
    excelRow: { type: 'object', required: healthResponseColumns.map(c => c.key), additionalProperties: false,
      properties: Object.fromEntries(healthResponseColumns.map(c => [c.key, { type: 'string' }])) },
  },
};
await writeFile(resolve(out, 'boan-health-response-schema.json'), JSON.stringify(schema, null, 2) + '\n');
await writeFile(resolve(out, 'boan-excel-column-mapping.json'), JSON.stringify(Object.fromEntries(healthResponseColumns.map(c => [c.key, `body('Parse_response')?['excelRow']?['${c.key}']`])), null, 2) + '\n');
console.log('Wrote sample completed PDF/HTML, response schema and Excel column mapping. No live answers are included.');
