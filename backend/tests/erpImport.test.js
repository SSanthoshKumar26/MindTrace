const test = require('node:test');
const assert = require('node:assert/strict');
const { parseCsv, detectMapping, normalizeRow, sourceRecordKey, uniqueRows } = require('../src/services/erpAdapters/normalize');

test('imports valid CSV with quoted commas and detects vendor-specific headers', () => {
  const rows = parseCsv('Assessment Title,Exam Date,Subject Name,Score,Out Of\n"Unit 1, Algebra",31/12/2026,Math,72,100');
  const mapping = detectMapping(Object.keys(rows[0]));
  assert.deepEqual(mapping, { id: '', name: 'Assessment Title', date: 'Exam Date', subject: 'Subject Name', marks: 'Score', maxMarks: 'Out Of' });
  const result = normalizeRow(rows[0], mapping);
  assert.equal(result.name, 'Unit 1, Algebra');
  assert.equal(result.date.toISOString().slice(0, 10), '2026-12-31');
  assert.equal(result.marks, 72);
});

test('rejects malformed CSV files', () => {
  assert.throws(() => parseCsv('exam_name,exam_date\n"unfinished,2027-01-01'), /unclosed quoted field/);
  assert.throws(() => parseCsv(''), /header row/);
});

test('reports missing exam name and date separately', () => {
  const map = { name: 'exam', date: 'date', subject: 'subject' };
  assert.equal(normalizeRow({ exam: '', date: '2027-01-01' }, map).error, 'Exam name is missing.');
  assert.equal(normalizeRow({ exam: 'Unit test', date: '' }, map).error, 'Exam date is missing or invalid.');
});

test('uses stable duplicate keys for repeated records and explicit IDs', () => {
  const mapping = { name: 'exam', date: 'date', subject: 'subject' };
  const row = { exam: 'Term Exam', date: '2027-01-15', subject: 'Math' };
  const value = normalizeRow(row, mapping);
  assert.equal(sourceRecordKey(row, value, mapping), sourceRecordKey({ ...row }, value, mapping));
  assert.equal(sourceRecordKey(row, value, mapping), 'term exam|2027-01-15|math');
  const idMapping = { ...mapping, id: 'school_id' };
  assert.equal(sourceRecordKey({ ...row, school_id: 'abc-1' }, value, idMapping), 'abc-1');
  const result = uniqueRows([{ row, value }, { row: { ...row }, value: normalizeRow({ ...row }, mapping) }], mapping);
  assert.equal(result.unique.length, 1);
  assert.equal(result.skipped, 1);
});

test('validates Indian date formats and marks bounds', () => {
  const mapping = { name: 'exam', date: 'date', subject: 'subject', marks: 'marks', maxMarks: 'max' };
  const valid = normalizeRow({ exam: 'Final', date: '05/02/2027', subject: 'Math', marks: '82', max: '100' }, mapping);
  assert.equal(valid.date.toISOString().slice(0, 10), '2027-02-05');
  assert.match(normalizeRow({ exam: 'Final', date: '2027-02-05', marks: '105', max: '100' }, mapping).error, /cannot exceed/);
  assert.match(normalizeRow({ exam: 'Final', date: 'not-a-date', marks: '-3', max: '0' }, mapping).error, /date is missing or invalid/);
});
