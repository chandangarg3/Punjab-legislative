'use strict';
// Supplement the release check for static previews. Never display a partial file.
async function loadApproved(name) {
  const read = async file => {
    const response = await fetch('../data/' + file + '.json');
    if (!response.ok) throw Error('Unavailable');
    return response.json();
  };
  const [rows, sources] = await Promise.all([read(name), read('sources')]);
  const ids = new Set(), keys = new Set();
  for (const row of rows) {
    const src = sources.find(s => s.url === row.source_url);
    const page = name === 'questions' ? row.source_page : row.pdf_page;
    const key = name === 'questions' ? [row.sitting_date, row.question_type, row.question_number.trim()].join('/') : row.sitting_date;
    const id = name === 'questions' ? row.id : row.sitting_date;
    if (!src || src.kind !== 'debate_with_bulletin' || src.assembly !== 16 || src.edition !== 'official_report' || src.reuse_status !== 'permitted' ||
        !/^https:\/\/cms\.neva\.gov\.in\/NeVA\/PB\/FileStructures\/Notices\/[a-f0-9-]{36}\.pdf$/.test(src.url) ||
        row.source_sha256 !== src.sha256 || !/^[a-f0-9]{64}$/.test(src.sha256) ||
        row.sitting_date !== src.sitting_date || row.review_status !== 'verified' ||
        row.editorial_status !== 'approved' || row.reuse_status !== 'permitted' ||
        ![row.reuse_evidence, row.approval_ref, id].every(v => typeof v === 'string' && v.trim()) ||
        !Number.isSafeInteger(page) || page < 1 || page > src.page_count ||
        (name === 'sittings' && page !== src.bulletin_pdf_page) ||
        (name === 'questions' && (row.assembly !== 16 || !row.question_number.trim() ||
          !['starred', 'unstarred'].includes(row.question_type) || !row.question_text.trim() ||
          (row.answer_text !== null && typeof row.answer_text !== 'string'))) ||
        keys.has(key) || ids.has(id)) throw Error('Unapproved or invalid record');
    keys.add(key);
    ids.add(id);
  }
  return rows;
}
