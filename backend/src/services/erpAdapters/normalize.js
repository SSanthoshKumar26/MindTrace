const { AppError } = require('../../utils/AppError');

function parseCsv(text) {
  const rows = [];
  let row = []; let value = ''; let quoted = false;
  const input = String(text || '').replace(/^\uFEFF/, '');
  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    if (char === '"' && quoted && input[i + 1] === '"') { value += '"'; i += 1; }
    else if (char === '"') quoted = !quoted;
    else if (char === ',' && !quoted) { row.push(value.trim()); value = ''; }
    else if ((char === '\n' || char === '\r') && !quoted) { row.push(value.trim()); value = ''; if (row.some(Boolean)) rows.push(row); row = []; if (char === '\r' && input[i + 1] === '\n') i += 1; }
    else value += char;
  }
  row.push(value.trim()); if (row.some(Boolean)) rows.push(row);
  if (quoted) throw new AppError(422, 'The CSV contains an unclosed quoted field.', 'INVALID_CSV');
  const headers = rows.shift()?.map((header) => header.trim()) || [];
  if (!headers.length) throw new AppError(422, 'The CSV must include a header row.', 'INVALID_CSV');
  return rows.map((cells) => Object.fromEntries(headers.map((header, index) => [header, cells[index] ?? ''])));
}

const HEADER_ALIASES = {
  id: ['id', 'record_id', 'exam_id', 'assessment_id'],
  name: ['exam_name', 'exam', 'assessment', 'assessment_name', 'assessment_title', 'test_name', 'title'],
  date: ['exam_date', 'date', 'assessment_date', 'test_date'],
  subject: ['subject_name', 'subject', 'paper'],
  marks: ['marks_obtained', 'marks', 'score', 'obtained_marks', 'marks_scored'],
  maxMarks: ['marks_total', 'max_marks', 'maximum_marks', 'total_marks', 'out_of'],
};
const normalizedHeader = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
function detectMapping(headers) {
  const byNormalized = new Map(headers.map((header) => [normalizedHeader(header), header]));
  return Object.fromEntries(Object.entries(HEADER_ALIASES).map(([field, aliases]) => [field, aliases.map(normalizedHeader).map((alias) => byNormalized.get(alias)).find(Boolean) || '']));
}
function parseDate(raw) {
  if (raw instanceof Date) return raw;
  if (typeof raw === 'number' && raw > 20000 && raw < 100000) return new Date(Date.UTC(1899, 11, 30) + raw * 86400000);
  const value = String(raw ?? '').trim();
  if (!value) return new Date(NaN);
  const match = value.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
  if (match) {
    const [, first, second, year] = match;
    const day = Number(first), month = Number(second);
    if (day > 12) return new Date(Date.UTC(Number(year), month - 1, day));
    if (month > 12) return new Date(Date.UTC(Number(year), day - 1, month));
    // Ambiguous local dates use the common Indian DD/MM/YYYY convention.
    return new Date(Date.UTC(Number(year), month - 1, day));
  }
  return new Date(value);
}
function normalizeRow(row, mapping) {
  const get = (field) => mapping[field] ? row[mapping[field]] : '';
  const name = String(get('name') || '').trim();
  const date = parseDate(get('date'));
  if (!name) return { error: 'Exam name is missing.' };
  if (Number.isNaN(date.getTime())) return { error: 'Exam date is missing or invalid.' };
  const marksRaw = get('marks');
  const maxMarksRaw = get('maxMarks');
  const marks = marksRaw === '' || marksRaw == null ? null : Number(String(marksRaw).replace(/,/g, '').trim());
  const maxMarks = maxMarksRaw === '' || maxMarksRaw == null ? null : Number(String(maxMarksRaw).replace(/,/g, '').trim());
  if ((marks != null && (!Number.isFinite(marks) || marks < 0)) || (maxMarks != null && (!Number.isFinite(maxMarks) || maxMarks <= 0)) || (marks != null && maxMarks != null && marks > maxMarks)) return { error: 'Marks must be non-negative, maximum marks must be positive, and obtained marks cannot exceed the maximum.' };
  return { name, date, subject: String(get('subject') || '').trim(), marks, maxMarks, source: 'erp_import' };
}
function sourceRecordKey(row, value, mapping) {
  const explicit = mapping.id ? row[mapping.id] : '';
  return String(explicit || `${value.name.toLowerCase()}|${value.date.toISOString().slice(0, 10)}|${value.subject.toLowerCase()}`).slice(0, 180);
}
function uniqueRows(items, mapping) {
  const seen = new Set(); const unique = []; let skipped = 0;
  for (const item of items) {
    if (item.value.error) continue;
    const key = sourceRecordKey(item.row, item.value, mapping);
    if (seen.has(key)) { skipped += 1; continue; }
    seen.add(key); unique.push({ ...item, sourceRecordId: key });
  }
  return { unique, skipped };
}
function uniqueNormalizedRows(normalized) {
  const seen = new Set(); const unique = []; let skipped = 0;
  for (const item of normalized) {
    if (item.value.error) continue;
    const key = sourceRecordKey(item.row, item.value, item.mapping);
    if (seen.has(key)) { skipped += 1; continue; }
    seen.add(key); unique.push({ ...item, sourceRecordId: key });
  }
  return { unique, skipped };
}

const DEMO_ROWS = Object.freeze([
  { exam_name: 'Demo Mathematics Assessment', exam_date: '2027-02-10', subject_name: 'Mathematics', marks_obtained: '72', marks_total: '100' },
  { exam_name: 'Demo Science Assessment', exam_date: '2027-02-17', subject_name: 'Science', marks_obtained: '81', marks_total: '100' },
]);

module.exports = { parseCsv, normalizeRow, detectMapping, sourceRecordKey, uniqueRows, DEMO_ROWS };
