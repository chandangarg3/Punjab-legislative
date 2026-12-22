'use strict';
const $ = id => document.getElementById(id);
const labels = {
  skip: ['Skip to records','ਰਿਕਾਰਡ ਵੇਖੋ'],
  library: ['Source library','ਸਰੋਤ'],
  findQuestions: ['Search questions & replies','ਸਵਾਲ ਅਤੇ ਜਵਾਬ ਖੋਜੋ'],
  directory: ['Members','ਮੈਂਬਰ'],
  questions: ['Questions','ਸਵਾਲ'],
  statistics: ['Sitting statistics','ਬੈਠਕ ਦੇ ਅੰਕੜੇ'],
  method: ['Methodology','ਖੋਜ ਵਿਧੀ'],
  assembly: ['Punjab Vidhan Sabha · India','ਪੰਜਾਬ ਵਿਧਾਨ ਸਭਾ · ਭਾਰਤ'],
  archive: ['Archive','ਪੁਰਾਲੇਖ'],
  term: ['Assembly','ਵਿਧਾਨ ਸਭਾ'],
  business: ['Legislative business','ਵਿਧਾਨਕ ਕੰਮਕਾਜ'],
  figures: ['Session question figures','ਇਜਲਾਸ ਦੇ ਸਵਾਲਾਂ ਦੇ ਅੰਕੜੇ'],
  punjabi_bulletin: ['Punjabi bulletin','ਪੰਜਾਬੀ ਬੁਲੇਟਿਨ'],
  english_bulletin: ['English bulletin','ਅੰਗਰੇਜ਼ੀ ਬੁਲੇਟਿਨ'],
  papers: ['Papers laid before the House','ਸਦਨ ਵਿੱਚ ਪੇਸ਼ ਕਾਗਜ਼ਾਤ'],
  address: ['Governor’s address','ਰਾਜਪਾਲ ਦਾ ਭਾਸ਼ਣ'],
  rehabilitation: ['Discussion on rehabilitation in Punjab','ਪੰਜਾਬ ਵਿੱਚ ਮੁੜ ਵਸੇਬੇ ਬਾਰੇ ਚਰਚਾ'],
  confidence: ['Confidence motion','ਭਰੋਸੇ ਦਾ ਮਤਾ'],
  resolution: ['Official resolution','ਸਰਕਾਰੀ ਮਤਾ'],
  session_report: ['Session report','ਇਜਲਾਸ ਦੀ ਰਿਪੋਰਟ'],
  title: ['Assembly records','ਵਿਧਾਨ ਸਭਾ ਦੇ ਰਿਕਾਰਡ'],
  lead: ['Explore questions, government replies and bulletins from selected sittings of the Punjab Legislative Assembly.','ਪੰਜਾਬ ਵਿਧਾਨ ਸਭਾ ਦੀਆਂ ਚੋਣਵੀਆਂ ਬੈਠਕਾਂ ਦੇ ਸਵਾਲ, ਸਰਕਾਰੀ ਜਵਾਬ ਅਤੇ ਬੁਲੇਟਿਨ ਵੇਖੋ।'],
  search: ['Search dates, topics or sections','ਮਿਤੀ, ਵਿਸ਼ਾ ਜਾਂ ਭਾਗ ਲੱਭੋ'],
  years: ['All years','ਸਾਰੇ ਸਾਲ'],
  sections: ['All sections','ਸਾਰੇ ਭਾਗ'],
  saved: ['Saved','ਸਾਂਭੇ'],
  results: ['Sitting documents','ਬੈਠਕਾਂ ਦੇ ਦਸਤਾਵੇਜ਼'],
  reset: ['Clear filters','ਫ਼ਿਲਟਰ ਹਟਾਓ'],
  topics: ['Explore by topic','ਵਿਸ਼ੇ ਅਨੁਸਾਰ ਵੇਖੋ'],
  topicHint: ['Topic links point to selected pages. They do not measure how often an issue was raised.','ਵਿਸ਼ੇ ਸਿਰਫ਼ ਚੋਣਵੇਂ ਪੰਨਿਆਂ ਨਾਲ ਜੁੜੇ ਹਨ। ਇਨ੍ਹਾਂ ਤੋਂ ਸਵਾਲਾਂ ਦੀ ਕੁੱਲ ਗਿਣਤੀ ਨਹੀਂ ਪਤਾ ਲੱਗਦੀ।'],
  use: ['Reading the record','ਰਿਕਾਰਡ ਪੜ੍ਹਨ ਦਾ ਤਰੀਕਾ'],
  useText: ['Check the printed page when citing a reply. Save a page to add your own follow-up notes.','ਜਵਾਬ ਦਾ ਹਵਾਲਾ ਦੇਣ ਵੇਲੇ ਛਪਿਆ ਪੰਨਾ ਵੇਖੋ। ਆਪਣੇ ਨੋਟ ਲਿਖਣ ਲਈ ਪੰਨਾ ਸਾਂਭੋ।'],
  learn: ['How to verify a source','ਸਰੋਤ ਦੀ ਜਾਂਚ ਕਿਵੇਂ ਕਰੀਏ'],
  what: ['Source coverage','ਸਰੋਤਾਂ ਦਾ ਦਾਇਰਾ'],
  coverage: ['Selected documents from the 15th and 16th Assemblies. Unedited debates are for research only. Check the archive for coverage by year. A missing record does not establish that no business took place.','15ਵੀਂ ਤੇ 16ਵੀਂ ਵਿਧਾਨ ਸਭਾ ਦੇ ਚੁਣੇ ਦਸਤਾਵੇਜ਼। ਅਣਸੋਧੀ ਬਹਿਸ ਸਿਰਫ਼ ਖੋਜ ਲਈ ਹੈ। ਸਾਲ ਅਨੁਸਾਰ ਰਿਕਾਰਡ ਪੁਰਾਲੇਖ ਵਿੱਚ ਵੇਖੋ। ਰਿਕਾਰਡ ਦੀ ਘਾਟ ਦਾ ਮਤਲਬ ਇਹ ਨਹੀਂ ਕਿ ਕਾਰਵਾਈ ਨਹੀਂ ਹੋਈ।'],
  how: ['Checking a reply','ਜਵਾਬ ਦੀ ਜਾਂਚ'],
  explain: ['Open the PDF at the linked page. Compare the question with the reply, including any annexure. A government statement alone cannot establish an outcome. Check a later report for the same place, period and unit.','ਦਿੱਤੇ ਪੰਨੇ ਉੱਤੇ ਪੀਡੀਐੱਫ ਖੋਲ੍ਹੋ। ਸਵਾਲ, ਜਵਾਬ ਅਤੇ ਅੰਤਿਕਾ ਦੀ ਤੁਲਨਾ ਕਰੋ। ਸਰਕਾਰੀ ਬਿਆਨ ਨਾਲ ਹੀ ਨਤੀਜਾ ਸਾਬਤ ਨਹੀਂ ਹੁੰਦਾ। ਉਸੇ ਥਾਂ, ਸਮੇਂ ਅਤੇ ਇਕਾਈ ਦੀ ਬਾਅਦ ਦੀ ਰਿਪੋਰਟ ਵੇਖੋ।'],
  why: ['Reuse & corrections','ਮੁੜ ਵਰਤੋਂ ਅਤੇ ਸੁਧਾਰ'],
  rights: ['The documents open on NeVA in a new tab. Reproduction requires permission. To report an incorrect link, include the date and both page numbers. Please omit personal details.','ਦਸਤਾਵੇਜ਼ ਨੀਵਾ ਉੱਤੇ ਨਵੀਂ ਟੈਬ ਵਿੱਚ ਖੁੱਲ੍ਹਦੇ ਹਨ। ਨਕਲ ਲਈ ਇਜਾਜ਼ਤ ਚਾਹੀਦੀ ਹੈ। ਗ਼ਲਤ ਲਿੰਕ ਬਾਰੇ ਦੱਸਣ ਲਈ ਮਿਤੀ ਅਤੇ ਦੋਵੇਂ ਪੰਨਾ ਨੰਬਰ ਲਿਖੋ। ਨਿੱਜੀ ਜਾਣਕਾਰੀ ਨਾ ਦਿਓ।'],
  policy: ['NeVA policies','ਨੀਵਾ ਦੀਆਂ ਨੀਤੀਆਂ'],
  correction: ['Report a link error','ਲਿੰਕ ਦੀ ਗ਼ਲਤੀ ਦੱਸੋ'],
  independent: ['Punjab Legislative · Independent, non-partisan research project','ਪੰਜਾਬ ਲੈਜਿਸਲੇਟਿਵ · ਸੁਤੰਤਰ, ਨਿਰਪੱਖ ਖੋਜ ਪ੍ਰੋਜੈਕਟ'],
  neva: ['Punjab NeVA','ਪੰਜਾਬ ਨੀਵਾ'],
  follow: ['Research notes','ਖੋਜ ਨੋਟ'],
  close: ['Close','ਬੰਦ ਕਰੋ'],
  statement: ['What does the source say?','ਸਰੋਤ ਕੀ ਕਹਿੰਦਾ ਹੈ?'],
  next: ['What still needs checking?','ਹੋਰ ਕੀ ਜਾਂਚਣਾ ਹੈ?'],
  more: ['Supporting document (optional HTTPS link)','ਸਹਾਇਕ ਦਸਤਾਵੇਜ਼ (ਵਿਕਲਪਿਕ HTTPS ਲਿੰਕ)'],
  local: ['Saved in this browser only. Avoid sensitive information on shared devices.','ਸਿਰਫ਼ ਇਸ ਬ੍ਰਾਊਜ਼ਰ ਵਿੱਚ ਸਾਂਭਿਆ ਜਾਵੇਗਾ। ਸਾਂਝੇ ਜੰਤਰ ਉੱਤੇ ਨਿੱਜੀ ਜਾਣਕਾਰੀ ਨਾ ਲਿਖੋ।'],
  save: ['Save notes','ਨੋਟ ਸਾਂਭੋ'],
  starred: ['Starred questions','ਤਾਰਾ ਲੱਗੇ ਸਵਾਲ'],
  unstarred: ['Unstarred questions','ਬਿਨਾਂ ਤਾਰੇ ਵਾਲੇ ਸਵਾਲ'],
  rule38: ['Written replies under Rule 38','ਨਿਯਮ 38 ਅਧੀਨ ਲਿਖਤੀ ਜਵਾਬ'],
  bulletin: ['Sitting bulletin','ਬੈਠਕ ਦਾ ਬੁਲੇਟਿਨ'],
  annexure: ['Question annexure','ਸਵਾਲਾਂ ਦੀ ਅੰਤਿਕਾ'],
  budget: ['Budget estimates 2026–27','ਬਜਟ ਅਨੁਮਾਨ 2026–27'],
  guide: ['Topic pages','ਵਿਸ਼ਿਆਂ ਦੇ ਪੰਨੇ'],
  official_report: ['Official report','ਸਰਕਾਰੀ ਰਿਪੋਰਟ'],
  unedited: ['Unedited','ਬਿਨਾਂ ਸੰਪਾਦਨ'],
  session: ['Session','ਇਜਲਾਸ'], sitting: ['Sitting','ਬੈਠਕ'], pages: ['pages','ਪੰਨੇ'],
  pdf: ['PDF p.','ਪੀਡੀਐੱਫ ਪੰਨਾ'], printed: ['Print p.','ਛਪਿਆ ਪੰਨਾ'],
  open: ['Open full PDF','ਪੂਰੀ ਪੀਡੀਐੱਫ ਖੋਲ੍ਹੋ'], cite: ['Copy citation','ਹਵਾਲਾ ਕਾਪੀ ਕਰੋ'],
  copied: ['Citation copied','ਹਵਾਲਾ ਕਾਪੀ ਹੋ ਗਿਆ'],
  bookmark: ['Save page','ਪੰਨਾ ਸਾਂਭੋ'], remove: ['Remove saved page','ਸਾਂਭਿਆ ਪੰਨਾ ਹਟਾਓ'],
  confirm: ['Remove this page and its notes?','ਇਹ ਪੰਨਾ ਅਤੇ ਨੋਟ ਹਟਾਉਣੇ ਹਨ?'],
  added: ['Page saved. Open Saved to add notes.','ਪੰਨਾ ਸਾਂਭਿਆ ਗਿਆ। ਨੋਟ ਲਈ ਸਾਂਭੇ ਪੰਨੇ ਵੇਖੋ।'],
  removed: ['Page removed','ਪੰਨਾ ਹਟਾਇਆ ਗਿਆ'],
  addNote: ['Add notes','ਨੋਟ ਲਿਖੋ'], editNote: ['Edit notes','ਨੋਟ ਸੋਧੋ'],
  download: ['Download notes and citations (CSV)','ਨੋਟ ਅਤੇ ਹਵਾਲੇ ਡਾਊਨਲੋਡ ਕਰੋ (CSV)'],
  empty: ['No matching documents. Try another topic, year or section.','ਕੋਈ ਦਸਤਾਵੇਜ਼ ਨਹੀਂ ਮਿਲਿਆ। ਹੋਰ ਵਿਸ਼ਾ, ਸਾਲ ਜਾਂ ਭਾਗ ਅਜ਼ਮਾਓ।'],
  noSaved: ['No saved pages yet. Use the bookmark beside any page to save it here.','ਕੋਈ ਪੰਨਾ ਨਹੀਂ ਸਾਂਭਿਆ। ਪੰਨੇ ਦੇ ਨਾਲ ਲੱਗੇ ਬੁੱਕਮਾਰਕ ਨੂੰ ਦਬਾਓ।'],
  failure: ['The source library could not load. Please reload the page.','ਸਰੋਤ ਨਹੀਂ ਖੁੱਲ੍ਹੇ। ਮੁੜ ਕੋਸ਼ਿਸ਼ ਕਰੋ।'],
  storage: ['Browser storage unavailable. Export before leaving.','ਬ੍ਰਾਊਜ਼ਰ ਵਿੱਚ ਸਾਂਭਿਆ ਨਹੀਂ ਜਾ ਸਕਦਾ। ਪਹਿਲਾਂ ਡਾਊਨਲੋਡ ਕਰੋ।']
};
const paths = {
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
  calendar:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16M8 14h1m3 0h1m3 0h1m-9 3h1m3 0h1',
  filter:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  bookmark:'M6 21V4q0-1 1-1h10q1 0 1 1v17l-6-4z',
  down:'M6 9l6 6 6-6', right:'M9 6l6 6-6 6', external:'M6 18 18 6M7 6h11v11', x:'M5 5l14 14M19 5 5 19',
  book:'M12 6q-6-3-10-1v14q4-2 10 1 6-3 10-1V5q-4-2-10 1v14',
  file:'M5 2h9l5 5v15H5zM14 2v6h5M8 12h8M8 16h6',
  copy:'M9 9h12v12H9zM15 6V3H3v12h3',
  star:'m12 2 3 6.4 7 1-5 5 1 7-6-3.3-6 3.3 1-7-5-5 7-1Z',
  school:'m2 9 10-5 10 5-10 5zM6 12v5q6 4 12 0v-5m4-2v6',
  health:'M12 21C10 19 2 14 2 8a5 5 0 0 1 10-1A5 5 0 0 1 22 8c0 6-8 11-10 13M8 12h8m-4-4v8',
  water:'M12 2C8 8 5 11 5 15a7 7 0 0 0 14 0c0-4-3-7-7-13M9 15q0 3 3 3',
  road:'M8 3 3 21M16 3l5 18M12 3v3m0 4v3m0 4v4',
  cash:'M3 9h18L12 3zM5 12v6m5-6v6m4-6v6m5-6v6M2 21h20',
  wheat:'M3 21 17 7M6 18q-5-3-3-8 5 2 3 8m5-5q-5-3-3-8 5 2 3 8m-5 5q3 5 8 3-2-5-8-3m5-5q3 5 8 3-2-5-8-3m5-5q-1-6 6-6-1 6-6 6'
};
// Original research prompts and selected page pointers. No question or answer text.
const guides = {
  agriculture: {icon:'wheat', name:['Agriculture','ਖੇਤੀਬਾੜੀ'], ask:['Which market or crop is covered? Look for a dated order and the corresponding market records.','ਕਿਹੜੀ ਮੰਡੀ ਜਾਂ ਫ਼ਸਲ ਦੀ ਗੱਲ ਹੋਈ? ਮਿਤੀ ਵਾਲਾ ਹੁਕਮ ਅਤੇ ਮੰਡੀ ਦਾ ਰਿਕਾਰਡ ਵੇਖੋ।'],
    links:[['2026-03-12',16,10,'Grain markets','ਅਨਾਜ ਮੰਡੀਆਂ'],['2024-09-04',45,38,'Livestock services','ਪਸ਼ੂ ਪਾਲਣ ਸੇਵਾਵਾਂ']]},
  education: {icon:'school',name:['Education','ਸਿੱਖਿਆ'],ask:['Does the reply describe sanctioned posts or teachers in place? Check the staffing return for the same school year.','ਜਵਾਬ ਵਿੱਚ ਮਨਜ਼ੂਰ ਅਸਾਮੀਆਂ ਹਨ ਜਾਂ ਤਾਇਨਾਤ ਅਧਿਆਪਕ? ਉਸੇ ਸਕੂਲੀ ਸਾਲ ਦਾ ਰਿਕਾਰਡ ਵੇਖੋ।'],
    links:[['2026-03-12',7,1,'School facilities','ਸਕੂਲਾਂ ਦੀਆਂ ਸਹੂਲਤਾਂ'],['2026-03-08',40,35,'Scholarships','ਵਜ਼ੀਫ਼ੇ'],['2024-09-04',43,36,'Teacher staffing','ਅਧਿਆਪਕਾਂ ਦੀ ਤਾਇਨਾਤੀ']]},
  health: {icon:'health',name:['Health','ਸਿਹਤ'],ask:['Who is counted and for what period? Check whether the two sources use the same population and definition.','ਕਿਹੜੀ ਅਬਾਦੀ ਅਤੇ ਕਿਹੜਾ ਸਮਾਂ ਗਿਣਿਆ ਗਿਆ? ਦੋਵਾਂ ਸਰੋਤਾਂ ਦੀਆਂ ਪਰਿਭਾਸ਼ਾਵਾਂ ਮਿਲਾਓ।'],
    links:[['2026-03-08',20,15,'Cancer data','ਕੈਂਸਰ ਦੇ ਅੰਕੜੇ'],['2026-03-08',58,53,'Hospital services','ਹਸਪਤਾਲਾਂ ਦੀਆਂ ਸੇਵਾਵਾਂ'],['2024-09-04',41,34,'Health centre vacancies','ਸਿਹਤ ਕੇਂਦਰ ਦੀਆਂ ਖ਼ਾਲੀ ਅਸਾਮੀਆਂ']]},
  finance: {icon:'cash',name:['Public finance','ਸਰਕਾਰੀ ਵਿੱਤ'],ask:['Is the amount an estimate, a release or actual expenditure? Match the financial year and budget head before comparing.','ਰਕਮ ਅਨੁਮਾਨ ਹੈ, ਜਾਰੀ ਕੀਤੀ ਗਈ ਹੈ ਜਾਂ ਖ਼ਰਚੀ ਗਈ ਹੈ? ਵਿੱਤੀ ਸਾਲ ਅਤੇ ਬਜਟ ਮੱਦ ਮਿਲਾਓ।'],
    links:[['2026-03-08',63,58,'Budget estimates 2026–27','ਬਜਟ ਅਨੁਮਾਨ 2026–27'],['2024-09-04',38,31,'Grants and project costs','ਗ੍ਰਾਂਟਾਂ ਅਤੇ ਪ੍ਰੋਜੈਕਟਾਂ ਦੀ ਲਾਗਤ']]},
  transport: {icon:'road',name:['Transport & roads','ਆਵਾਜਾਈ ਅਤੇ ਸੜਕਾਂ'],ask:['Is there a proposed route, an approval or an operating service? Check a later timetable or completion record.','ਕੀ ਰੂਟ ਦੀ ਤਜਵੀਜ਼, ਮਨਜ਼ੂਰੀ ਜਾਂ ਚੱਲ ਰਹੀ ਸੇਵਾ ਦਾ ਜ਼ਿਕਰ ਹੈ? ਬਾਅਦ ਦੀ ਸਮਾਂ ਸਾਰਣੀ ਜਾਂ ਕੰਮ ਪੂਰਾ ਹੋਣ ਦਾ ਰਿਕਾਰਡ ਵੇਖੋ।'],
    links:[['2026-03-16',42,36,'Road works','ਸੜਕਾਂ ਦੇ ਕੰਮ'],['2026-03-08',6,1,'Bus services','ਬੱਸ ਸੇਵਾਵਾਂ'],['2024-09-04',8,1,'Rural roads','ਪੇਂਡੂ ਸੜਕਾਂ']]},
  water: {icon:'water',name:['Water & sanitation','ਪਾਣੀ ਅਤੇ ਸਫ਼ਾਈ'],ask:['Which locality and project stage are named? Compare the reply with a later municipal works register.','ਕਿਹੜੀ ਥਾਂ ਅਤੇ ਕੰਮ ਦੇ ਕਿਹੜੇ ਪੜਾਅ ਦਾ ਜ਼ਿਕਰ ਹੈ? ਜਵਾਬ ਨੂੰ ਨਗਰ ਕੌਂਸਲ ਦੇ ਬਾਅਦ ਦੇ ਰਿਕਾਰਡ ਨਾਲ ਮਿਲਾਓ।'],
    links:[['2026-03-16',51,45,'Sewerage works','ਸੀਵਰੇਜ ਦੇ ਕੰਮ'],['2026-03-08',110,105,'Wastewater and drains','ਗੰਦਾ ਪਾਣੀ ਅਤੇ ਨਾਲੇ'],['2024-09-04',39,32,'Storm drainage','ਬਰਸਾਤੀ ਪਾਣੀ ਦੀ ਨਿਕਾਸੀ']]}
};
const storeKey = 'punjab-legislative:notes:v1';
let pa = Number(new URLSearchParams(location.search).get('lang')==='pa'), topic = '', savedOnly = false, docs = [], editKey, timeout, failed = false;
let saved = new Map();
try { saved = new Map(JSON.parse(localStorage.getItem(storeKey) || '[]')); } catch { /* memory only */ }
const t = key => labels[key][pa];
const months = ['ਜਨਵਰੀ','ਫ਼ਰਵਰੀ','ਮਾਰਚ','ਅਪ੍ਰੈਲ','ਮਈ','ਜੂਨ','ਜੁਲਾਈ','ਅਗਸਤ','ਸਤੰਬਰ','ਅਕਤੂਬਰ','ਨਵੰਬਰ','ਦਸੰਬਰ'];
function dateText(doc, lang = pa) {
  const [y,m,d] = doc.sitting_date.split('-').map(Number);
  if (lang) return [d,months[m-1],y].join(' ');
  return new Intl.DateTimeFormat('en-GB', {day:'numeric', month:'long', year:'numeric', timeZone:'UTC'}).format(new Date(doc.sitting_date));
}
const pageText = s => t('pdf') + ' ' + s.pdf_page + (s.printed_page ? ' · ' + t('printed') + ' ' + s.printed_page : '');
const title = item => item.sitting_date ? t(item.type)+' '+item.sitting+' · '+dateText(item) : item.name ? item.name[pa] : t(item.type);
const documentLabel = (doc, lang=pa) => doc.bulletins
  ? dateText(doc.bulletins[0],lang)+' – '+dateText(doc,lang) : dateText(doc,lang);
const target = (doc, item) => doc.url + '#page=' + item.pdf_page;
const citation = (doc, item) => ['Punjab Vidhan Sabha', item?.sitting_date ? dateText(item) : documentLabel(doc), t(doc.edition),
  item && title(item), item && pageText(item), item ? target(doc,item) : doc.url].filter(Boolean).join(' · ');
function element(tag, cls = '', value = '') {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = value;
  return node;
}
function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns,'svg'), path = document.createElementNS(ns,'path');
  const attrs = {viewBox:'0 0 24 24', fill:'none', stroke:'currentColor', 'stroke-width':1.7,
    'stroke-linejoin':'round','stroke-linecap':'round', 'aria-hidden':true, class:'icon ' + name};
  for (const [attr, value] of Object.entries(attrs)) svg.setAttribute(attr, value);
  path.setAttribute('d',paths[name]);
  svg.append(path);
  return svg;
}
function link(url) {
  const a = element('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
}
function button(text, fn, symbol) {
  const b = element('button','',text);
  b.type = 'button';
  b.onclick = fn;
  if (symbol) b.prepend(icon(symbol));
  return b;
}
function notify(message) {
  clearTimeout(timeout);
  $('notice').textContent = message;
  timeout = setTimeout(() => $('notice').textContent = '', 3400);
}
function persist(message) {
  try {
    localStorage.setItem(storeKey, JSON.stringify([...saved]));
    if (message) notify(message);
  } catch { notify(t('storage')); }
}
function edit(doc, item) {
  editKey = item.key;
  $('reference').textContent = [item.sitting_date?dateText(item):documentLabel(doc),title(item),pageText(item)].join(' · ');
  for (const key of ['observation','followUp','evidence']) $(key).value = saved.get(editKey)?.[key] || '';
  $('editor').showModal();
}
function bindNotes() {
$('notes').onsubmit = event => {
  event.preventDefault();
  saved.set(editKey, Object.fromEntries(['observation','followUp','evidence'].map(k => [k,$(k).value])));
  persist(t('local'));
  $('editor').close();
  render(true);
};
$('close').onclick = () => $('editor').close();
}
function exportNotes() {
  const lines = [['sitting_date','edition','page_label','pdf_page','printed_page','source_url',
    'sha256','personal_observation','follow_up','supporting_url']];
  for (const d of docs) for (const s of d.items) {
    const note = saved.get(s.key);
    if (note) lines.push([s.sitting_date||d.sitting_date,d.edition,title(s),s.pdf_page,s.printed_page,target(d,s),d.sha256,
      note.observation,note.followUp,note.evidence]);
  }
  const cell = value => {
    const str = String(value ?? '');
    return '"' + (/^\s*[=+@-]|^[\t\r\n]/.test(str) ? "'" : '') + str.replaceAll('"','""') + '"';
  };
  const csv = lines.map(row => row.map(cell).join(',')).join('\r\n');
  const a = element('a');
  a.download = 'punjab-legislative-notes.csv';
  a.href = URL.createObjectURL(new Blob(['\ufeff',csv], {type:'text/csv;charset=utf-8'}));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href),1000);
}
function pageRow(doc,item) {
  const row = element('div','row'), a = link(target(doc,item));
  const symbol = item.type === 'starred' ? 'star' : item.topic ? guides[item.topic].icon : 'file';
  a.append(icon(symbol), element('span','name',title(item)), element('span','pages',pageText(item)), icon('external'));
  row.append(a);
  const active = saved.has(item.key);
  if (savedOnly) {
    const note = button('', () => edit(doc,item),'book');
    note.setAttribute('aria-label',t(Object.keys(saved.get(item.key)).length ? 'editNote' : 'addNote') + ' · ' + title(item));
    note.title = note.getAttribute('aria-label');
    row.append(note);
  }
  const toggle = button('', () => {
    if (saved.has(item.key)) {
      if (Object.values(saved.get(item.key)).some(Boolean) && !confirm(t('confirm'))) return;
      saved.delete(item.key);
      persist(t('removed'));
    } else {
      saved.set(item.key,{});
      persist(t('added'));
    }
    render(true);
    document.getElementById(toggle.id)?.focus({preventScroll:true});
  },'bookmark');
  toggle.id = item.key;
  toggle.title = t(active ? 'remove' : 'bookmark') + ' · ' + title(item) + ' · ' + dateText(doc);
  toggle.setAttribute('aria-label',toggle.title);
  toggle.setAttribute('aria-pressed',active);
  row.append(toggle);
  return row;
}
function card(doc,items,open) {
  const details = element('details'), summary = element('summary'), text = element('div');
  details.open = open;
  details.id = doc.id;
  const symbol = element('div','doc');
  symbol.append(icon('calendar'));
  const meta = [t('term')+' '+doc.assembly,t('session')+' '+doc.session,doc.sitting && t('sitting')+' '+doc.sitting,doc.page_count+' '+t('pages')];
  text.append(element('h3','',documentLabel(doc)), element('div','meta',meta.filter(Boolean).join(' · ')));
  summary.append(symbol,text,element('span','badge'+(doc.edition==='unedited'?' draft':''),t(doc.edition)),icon('down'));
  const rows = element('div','rows');
  for (const item of items) rows.append(pageRow(doc,item));
  const links = element('div','links'), source = link(doc.url);
  source.append(t('open'),icon('external'));
  links.append(source, button(t('cite'),async () => {
    const value = citation(doc,items.length === 1 ? items[0] : null);
    try { await navigator.clipboard.writeText(value); notify(t('copied')); }
    catch { window.prompt(t('cite'),value); }
  },'copy'));
  details.append(summary,rows,links);
  return details;
}
function matches(doc, item, q, section) {
  if (savedOnly && !saved.has(item.key)) return false;
  if (topic && topic !== item.topic) return false;
  if (section && section !== item.type) return false;
  if (item.topic && !topic && !q && !savedOnly && !section) return false;
  const rowDate=item.sitting_date?item:doc;
  const terms = [rowDate.sitting_date,dateText(rowDate,0),dateText(rowDate,1),...labels[doc.edition],
    ...labels[item.type],item.name?.join(' '),item.topic && guides[item.topic].name.join(' '),
    'assembly '+doc.assembly, 'session '+doc.session,doc.sitting && 'sitting '+doc.sitting, pageText(item)];
  const haystack = terms.join(' ').normalize().toLowerCase();
  if (item.type === 'unstarred' && /\bstarred\b/.test(q)) return false;
  return q.split(/\s+/).every(word => haystack.includes(word));
}
function render(keepOpen = false) {
  const query = $('query').value.normalize().trim().toLowerCase(), year = $('year').value, section = $('section').value;
  const filtering = !!(query || year || section || topic || savedOnly);
  const open = new Set([...document.querySelectorAll('details[open]')].map(e => e.id));
  $('list').replaceChildren();
  $('saved').setAttribute('aria-pressed',savedOnly);
  $('savedCount').textContent = saved.size;
  $('resultsTitle').textContent = topic ? guides[topic].name[pa] : t(savedOnly ? 'saved' : 'results');
  $('clear').hidden = !filtering;
  $('prompt').hidden = !(topic || savedOnly);
  $('prompt').replaceChildren();
  if (topic) $('prompt').append(element('p','',guides[topic].ask[pa]));
  if (savedOnly) {
    $('prompt').append(element('p','',t('local')));
    if (saved.size) $('prompt').append(button(t('download'),exportNotes));
  }
  for (const b of $('topics').children) b.setAttribute('aria-pressed',b.dataset.topic === topic);
  let count = 0;
  for (const doc of docs) {
    if (year && !doc.sitting_date.startsWith(year)) continue;
    const items = doc.items.filter(item => matches(doc,item,query,section));
    if (!items.length) continue;
    $('list').append(card(doc,items,keepOpen ? open.has(doc.id) : filtering || count === 0));
    count++;
  }
  $('count').textContent = count + (pa ? ' ਦਸਤਾਵੇਜ਼' : count === 1 ? ' document' : ' documents');
  if (!count) $('list').append(element('p','empty',t(failed ? 'failure' : savedOnly && !saved.size ? 'noSaved' : 'empty')));
  if (failed) $('count').textContent = '—';
}
function reset() {
  $('query').value = $('section').value = $('year').value = topic = '';
  savedOnly = false;
}
function commonLabels() {
  for (const a of document.querySelectorAll('header a[href*=".html"], .history-link, .question-link, #relations a')) {
    const url = new URL(a.href);
    if (pa) url.searchParams.set('lang','pa');
    else url.searchParams.delete('lang');
    a.href = url;
  }
  document.documentElement.lang = pa ? 'pa' : 'en';
  const address = new URL(location.href);
  if (pa) address.searchParams.set('lang','pa');
  else address.searchParams.delete('lang');
  history.replaceState(null,'',address);
  document.title = t('library') + ' · Punjab Legislative';
  $('language').lang = pa ? 'en' : 'pa';
  $('switch').textContent = pa ? 'English' : 'ਪੰਜਾਬੀ';
  document.querySelectorAll('[data-t]').forEach(el => el.textContent = t(el.dataset.t));
  document.querySelectorAll('[data-label]').forEach(el => el.setAttribute('aria-label',t(el.dataset.label)));
}
function translate() {
  commonLabels();
  $('query').placeholder = t('search');
  const year = $('year').value, section = $('section').value;
  const years = [...new Set(docs.map(d => d.sitting_date.slice(0,4)))];
  $('year').replaceChildren(new Option(t('years'),''), ...years.map(y => new Option(y,y)));
  $('year').value = year;
  const types = ['starred','unstarred','rule38','bulletin','annexure','budget','figures','business','address','papers','rehabilitation','confidence','resolution','guide'];
  $('section').replaceChildren(new Option(t('sections'),''), ...types.map(k => new Option(t(k),k)));
  $('section').value = section;
  $('topics').replaceChildren();
  for (const [key,g] of Object.entries(guides)) {
    const b = button(g.name[pa], () => {
      const previous = topic;
      reset();
      topic = previous === key ? '' : key;
      render();
    },g.icon);
    b.dataset.topic = key;
    b.append(icon('right'));
    $('topics').append(b);
  }
}
function loadRegistry(data) {
  const docs = data.filter(d => d.kind !== 'portal').sort((a,b) => b.sitting_date.localeCompare(a.sitting_date));
  for (const d of docs) {
    if (!/^https:\/\/cms\.neva\.gov\.in\/NeVA\/PB\/FileStructures\/Notices\/[a-f0-9-]{36}\.pdf$/.test(d.url)) throw Error('Unknown source');
    d.items = Object.entries(d.sections).map(([type,s]) => ({...s,type,key:d.sha256+'-'+type}));
    for(const b of d.bulletins||[])d.items.push({...b,type:'bulletin',key:d.sha256+'-bulletin-'+b.sitting_date});
  }
  for (const [topic,guide] of Object.entries(guides)) {
    for (const [date,pdf_page,printed_page,...name] of guide.links) {
      const d = docs.find(d => d.sitting_date === date);
      if (!d || pdf_page > d.page_count || pdf_page < 1) throw Error('Missing page');
      d.items.push({type:'guide',name,topic,pdf_page,printed_page,key:d.sha256+'-'+topic+'-'+pdf_page});
    }
  }
  return docs;
}
document.querySelectorAll('[data-icon]').forEach(node => node.append(icon(node.dataset.icon)));
if ($('library')) {
  bindNotes();
  $('language').onclick = () => { pa = 1-pa; translate(); render(true); };
  $('clear').onclick = () => { reset(); render(); };
  $('saved').onclick = () => { const before = savedOnly; reset(); savedOnly = !before; render(); };
  $('query').oninput = $('year').onchange = $('section').onchange = () => render();
  fetch('../data/sources.json').then(r => {
    if (!r.ok) throw Error('Unavailable');
    return r.json();
  }).then(data => { docs = loadRegistry(data); }).catch(() => { failed = true; })
    .finally(() => { translate(); render(); });
}
