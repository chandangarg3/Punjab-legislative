'use strict';
// Owner previews present a separate working index while both approved datasets are empty.
const questions = document.body.dataset.view === 'questions';
const extraFilters = questions ? ['member','portfolio'] : [];
const categories = Object.fromEntries(Object.entries(guides).map(([key,g])=>[key,g.name]));
Object.assign(categories, {
  energy:['Electricity','ਬਿਜਲੀ'], land:['Land & local government','ਜ਼ਮੀਨ ਅਤੇ ਸਥਾਨਕ ਸਰਕਾਰ'],
  jobs:['Jobs & industry','ਰੁਜ਼ਗਾਰ ਅਤੇ ਉਦਯੋਗ'], welfare:['Welfare & public services','ਭਲਾਈ ਅਤੇ ਜਨਤਕ ਸੇਵਾਵਾਂ']
});
const personal = document.body.dataset.private === 'true';
const say = (en,punjabi) => pa ? punjabi : en;
let published = [], pointers = [], view = 'sources', available = [], error = false;

function heading() {
  commonLabels();
  const title = questions ? say('Questions & replies','ਸਵਾਲ ਅਤੇ ਜਵਾਬ') : t('statistics');
  document.title = title+' · Punjab Legislative';
  $('pageTitle').textContent = title;
  $('intro').textContent = questions
    ? say('Find questions by sitting and type. Check the original Punjabi pages for the exact wording of a reply.',
          'ਬੈਠਕ ਅਤੇ ਕਿਸਮ ਅਨੁਸਾਰ ਸਵਾਲ ਲੱਭੋ। ਜਵਾਬ ਦੇ ਸਹੀ ਸ਼ਬਦਾਂ ਲਈ ਮੂਲ ਪੰਜਾਬੀ ਪੰਨੇ ਵੇਖੋ।')
    : say('Compare how each sitting’s bulletin records starred questions. Unstarred and supplementary questions are counted separately.',
          'ਹਰ ਬੈਠਕ ਦੇ ਬੁਲੇਟਿਨ ਵਿੱਚ ਤਾਰਾ ਲੱਗੇ ਸਵਾਲਾਂ ਦੀ ਕਾਰਵਾਈ ਵੇਖੋ। ਬਿਨਾਂ ਤਾਰੇ ਵਾਲੇ ਅਤੇ ਪੂਰਕ ਸਵਾਲ ਵੱਖਰੇ ਗਿਣੇ ਜਾਂਦੇ ਹਨ।');
  $('mode').hidden = view === 'published';
  $('mode').textContent = view === 'review'
    ? say('Private review · Unpublished. Subjects, portfolios and links to 2022 election results are provisional. Check them against the originals. ',
          'ਨਿੱਜੀ ਸਮੀਖਿਆ · ਅਣਪ੍ਰਕਾਸ਼ਿਤ। ਵਿਸ਼ੇ, ਵਿਭਾਗ ਅਤੇ 2022 ਦੀਆਂ ਚੋਣਾਂ ਨਾਲ ਮੇਲ ਮੁੱਢਲੇ ਹਨ। ਮੂਲ ਦਸਤਾਵੇਜ਼ ਨਾਲ ਮਿਲਾਓ। ')
    : say('The public dataset is awaiting review. Browse the original documents below.','ਜਨਤਕ ਅੰਕੜੇ ਸਮੀਖਿਆ ਅਧੀਨ ਹਨ। ਹੇਠਾਂ ਮੂਲ ਦਸਤਾਵੇਜ਼ ਵੇਖੋ।');
  if (view === 'review') {
    const review = element('a','',say('Open review desk','ਸਮੀਖਿਆ ਪੰਨਾ ਖੋਲ੍ਹੋ'));
    review.href = '/review/';
    $('mode').append(review);
  }
  const y = $('year').value, kind = $('type').value;
  const years = [...new Set(available.map(r => r.sitting_date.slice(0,4)))];
  $('year').replaceChildren(new Option(t('years'),''),...years.map(v=>new Option(v,v)));
  $('year').value = y;
  $('typeLabel').hidden = !questions;
  $('type').setAttribute('aria-label',say('Question type','ਸਵਾਲ ਦੀ ਕਿਸਮ'));
  $('type').replaceChildren(new Option(say('Both types','ਦੋਵੇਂ ਕਿਸਮਾਂ'),''),
    new Option(t('starred'),'starred'),new Option(t('unstarred'),'unstarred'));
  $('type').value = kind;
  $('q').placeholder = !questions || view==='sources' ? say('Search by sitting date','ਬੈਠਕ ਦੀ ਮਿਤੀ ਲੱਭੋ')
    : view === 'review' ? say('Search topic, MLA, seat or number','ਵਿਸ਼ਾ, ਥਾਂ, ਮਿਤੀ ਜਾਂ ਨੰਬਰ ਲੱਭੋ')
    : say('Search number, text, member or topic','ਨੰਬਰ, ਸ਼ਬਦ, ਮੈਂਬਰ ਜਾਂ ਵਿਸ਼ਾ ਲੱਭੋ');
  $('q').setAttribute('aria-label',$('q').placeholder);
  const filter = $('category');
  const prev = filter.value;
  filter.hidden = !available.some(r => r.subject);
  filter.setAttribute('aria-label', t('topics'));
  filter.replaceChildren(new Option(say('All topics','ਸਾਰੇ ਵਿਸ਼ੇ'),''),
    ...Object.entries(categories).filter(([key])=>available.some(r=>r.category===key))
      .map(([key,name])=>new Option(name[pa], key)));
  filter.value = prev;
  if (questions) {
    const members = new Map(), portfolios = new Map();
    for (const r of available) {
      for(const m of [r.candidate,...(r.co_candidates||[])].filter(Boolean)) members.set(m.seat,m.name+' · '+m.place);
      if (r.portfolio) portfolios.set(r.portfolio[0], r.portfolio[pa]);
    }
    $('relations').hidden = !members.size && !portfolios.size;
    for (const [id,opts,label] of [['member',members,say('All member matches','ਸਾਰੇ ਮੈਂਬਰ')],
      ['portfolio',portfolios,say('All portfolios','ਸਾਰੇ ਵਿਭਾਗ')]]) {
      const el = $(id), last = el.value;
      el.setAttribute('aria-label',label);
      el.replaceChildren(new Option(label,''), ...[...opts].sort((a,b)=>a[1].localeCompare(b[1])).map(([k,v])=>new Option(v,k)));
      el.value = last;
    }
  }
  $('subset').textContent = view==='review' ? (questions ? say('Question index','ਸਵਾਲ ਸੂਚੀ') : say('Bulletin checks','ਬੁਲੇਟਿਨ ਦੀ ਜਾਂਚ'))
    : view === 'sources' ? t('results') : say('Approved records','ਮਨਜ਼ੂਰ ਰਿਕਾਰਡ');
  $('csv').textContent = say('Download filtered CSV','ਫ਼ਿਲਟਰ ਕੀਤੀ ਸੀਐੱਸਵੀ ਡਾਊਨਲੋਡ ਕਰੋ');
  $('limitations').textContent = questions
    ? say('A missing reply link does not establish non-response. A repeated number on another day may refer to the same question.',
          'ਜਵਾਬ ਦਾ ਲਿੰਕ ਨਾ ਹੋਣ ਦਾ ਮਤਲਬ ਇਹ ਨਹੀਂ ਕਿ ਜਵਾਬ ਨਹੀਂ ਦਿੱਤਾ ਗਿਆ। ਹੋਰ ਮਿਤੀ ਉੱਤੇ ਉਹੀ ਨੰਬਰ ਉਸੇ ਸਵਾਲ ਨਾਲ ਜੁੜਿਆ ਹੋ ਸਕਦਾ ਹੈ।')
    : say('Selected sittings only. A dash is retained as printed. An omitted figure is unknown. Counts cannot establish representative effectiveness.',
          'ਸਿਰਫ਼ ਚੋਣਵੀਆਂ ਬੈਠਕਾਂ। ਡੈਸ਼ ਜਿਵੇਂ ਛਪਿਆ ਹੈ ਉਵੇਂ ਰੱਖਿਆ ਹੈ। ਜੋ ਗਿਣਤੀ ਨਹੀਂ ਦਿੱਤੀ ਗਈ ਉਹ ਅਣਜਾਣ ਹੈ। ਇਨ੍ਹਾਂ ਤੋਂ ਮੈਂਬਰ ਦੀ ਕਾਰਗੁਜ਼ਾਰੀ ਨਹੀਂ ਪਤਾ ਲੱਗਦੀ।');
  if(questions&&!personal&&!error&&view==='sources'&&typeof finder!=='undefined'){
    $('mode').hidden=true;
    $('intro').textContent=say('Search inside selected Question Hour reports. Open the original page to check the wording.',
      'ਪ੍ਰਸ਼ਨ ਕਾਲ ਦੀਆਂ ਚੋਣਵੀਆਂ ਰਿਪੋਰਟਾਂ ਵਿੱਚ ਖੋਜੋ। ਸਹੀ ਸ਼ਬਦਾਂ ਲਈ ਮੂਲ ਪੰਨਾ ਖੋਲ੍ਹੋ।');
    finder.mount(docs.filter(d=>d.sections.starred));
  }
}
function docLink(box, d, n, name) {
  const a = link(d.url+'#page='+n);
  a.textContent = name + ' · '+t('pdf')+' '+n;
  box.append(a);
}
function questionEntry(row) {
  const d = row.doc;
  const box = element('article','entry'), pages = element('div','pages');
  box.append(element('div','meta',dateText(d)+' · '+t(row.question_type)));
  if (view === 'sources') {
    box.append(element('h3','',t(d.edition)));
    docLink(pages,d,row.pdf_page,say('Read section','ਭਾਗ ਪੜ੍ਹੋ'));
  } else {
    if (row.subject) {
      box.firstChild.append(' · '+row.question_number+' · '+categories[row.category][pa]);
      box.append(element('h3','',row.subject[pa]));
    } else box.append(element('h3','',say('Question ','ਸਵਾਲ ')+row.question_number));
    if (view==='published') {
      box.append(element('p','',row.question_text),
        element('p','',row.answer_text || say('Reply unavailable in this collection.','ਇਸ ਸੰਗ੍ਰਹਿ ਵਿੱਚ ਜਵਾਬ ਉਪਲਬਧ ਨਹੀਂ ਹੈ।')));
      docLink(pages,d,row.source_page,say('Original','ਮੂਲ ਪੰਨਾ'));
    } else {
      if (row.candidate || row.portfolio) {
        const line = element('p','rel',say('Draft match · ','ਮੁੱਢਲਾ ਮੇਲ · '));
        if (row.candidate) {
          const c = row.candidate, a = element('a','',c.name+' ('+c.place+')');
          a.href = 'archive.html?tab=members&year=2022&seat='+c.seat+(pa?'&lang=pa':'');
          line.append(a);
        }
        if (row.portfolio) line.append((row.candidate?' · ':'')+row.portfolio[pa]);
        box.append(line);
      }
      if (typeof enhanceEntry==='function') enhanceEntry(row,box);
      if (row.flags.includes('star_absent_in_starred_section')) box.append(element('p','flag',
        say('In the starred section. No star is visible beside the number.','ਤਾਰਾ ਲੱਗੇ ਭਾਗ ਵਿੱਚ ਨੰਬਰ ਦੇ ਨਾਲ ਤਾਰਾ ਨਹੀਂ ਦਿਸਦਾ।')));
      const ref = row.flags.includes('reference_only');
      if (ref && !row.note) box.append(element('p','flag',say('Reference only. Check for a later entry.','ਸਿਰਫ਼ ਹਵਾਲਾ। ਅਗਲੀ ਬੈਠਕ ਵੀ ਵੇਖੋ।')));
      if (row.reference_pdf_page) docLink(pages,d,row.reference_pdf_page,say('Earlier reference','ਪਹਿਲਾ ਹਵਾਲਾ'));
      docLink(pages,d,row.pdf_page,ref ? say('Reference','ਹਵਾਲਾ') : say('Question','ਸਵਾਲ'));
      if (row.response_pdf_page) docLink(pages,d,row.response_pdf_page,say('Possible reply','ਸੰਭਾਵੀ ਜਵਾਬ'));
      const a = element('a','',say('Check pages','ਪੰਨੇ ਜਾਂਚੋ'));
      a.href = '/review/?id='+encodeURIComponent(row.id);
      pages.append(a);
    }
  }
  box.append(pages);
  return box;
}
function sittingEntry(row) {
  const d = row.doc, box = element('article','entry'), pages = element('div','pages');
  box.append(element('div','meta',t('term')+' '+d.assembly+' · '+t('session')+' '+d.session+' · '+t('sitting')+' '+d.sitting),element('h3','',dateText(d)));
  if (view !== 'sources') {
    const cells = view === 'published' ? row : row.cells;
    const bars = element('div','bars'), legend = element('div','legend');
    const total = Number(cells.starred_listed);
    const types = [
      ['answered',say('Answered','ਜਵਾਬ ਦਿੱਤੇ'),'#285d49'],
      ['not_put',say('Not put','ਨਹੀਂ ਪੁੱਛੇ'),'#916139'],
      ['postponed',say('Postponed','ਮੁਲਤਵੀ'),'#c69f58'],
      ['rule38',say('Rule 38','ਨਿਯਮ 38'),'#4f7891']
    ];
    const count = value => /^[-–—]$/.test(value) ? 0 : Number(value);
    const reconciles = types.reduce((sum,[k])=>sum+count(cells[k]),0) === total;
    const value = key => cells[key] ?? say('Not stated','ਦਰਜ ਨਹੀਂ');
    box.append(element('p','',[
      say('Starred listed ','ਤਾਰਾ ਲੱਗੇ ਸਵਾਲ ')+total,
      t('unstarred')+' '+value('unstarred'),
      say('Supplementaries ','ਪੂਰਕ ਸਵਾਲ ')+value('supplementaries')].join('  ·  ')));
    for (const [field,name,color] of types) {
      const n = count(cells[field]), segment = element('div'), label = element('span'), dot = element('i');
      dot.style.background = segment.style.background = color;
      label.append(dot,name+' '+value(field));
      legend.append(label);
      if (total>0 && n>0) { segment.style.flex=String(n); bars.append(segment); }
    }
    if (reconciles && total>0) box.append(bars);
    else if (!reconciles) box.append(element('p','flag',say('Check totals before comparing.','ਤੁਲਨਾ ਤੋਂ ਪਹਿਲਾਂ ਗਿਣਤੀ ਜਾਂਚੋ।')));
    box.append(legend);
  }
  docLink(pages,d,d.bulletin_pdf_page,t('bulletin'));
  if (d.sections.starred) docLink(pages,d,d.sections.starred.pdf_page,t('starred'));
  if (d.sections.figures) docLink(pages,d,d.sections.figures.pdf_page,t('figures'));
  const byDate = element('a','',say('Questions from this sitting','ਇਸ ਬੈਠਕ ਦੇ ਸਵਾਲ'));
  byDate.href='questions.html?date='+d.sitting_date+(pa?'&lang=pa':'');
  if (d.sections.starred) pages.append(byDate);
  box.append(pages);
  return box;
}
function display() {
  $('results').replaceChildren();
  const url = new URL(location.href);
  if (view==='review' && questions && url.searchParams.get('scope')==='pages') $('q').value=url.searchParams.get('q')||'';
  url.searchParams.delete('date');
  for (const id of ['q','year','type','category',...extraFilters]) {
    if ($(id).value) url.searchParams.set(id,$(id).value);
    else url.searchParams.delete(id);
  }
  if (pa) url.searchParams.set('lang','pa');
  else url.searchParams.delete('lang');
  history.replaceState(null,'',url);
  if (error) {
    $('status').textContent = t('failure');
    return;
  }
  const research = questions && view==='review' && typeof researchView==='function';
  if (research && researchView()) return;
  const term = $('q').value.trim().normalize().toLowerCase();
  if (research && waitForText(term)) return;
  const rows = available.filter(r => r.sitting_date.startsWith($('year').value) &&
    (!questions || !$('member').value || [r.candidate,...(r.co_candidates||[])].some(m=>String(m?.seat)===$('member').value)) &&
    (!questions || !$('portfolio').value || r.portfolio?.[0]===$('portfolio').value) &&
    (!$('category').value || r.category === $('category').value) &&
    (!$('type').value || r.question_type === $('type').value) &&
    (!research || includeEntry(r)) &&
    ((research && $('field').value) ||
    [r.schemes?.map(tag=>tag.label.join(' ')).join(' '),r.respondent?.join(' '),r.question_number,r.sitting_date,dateText(r,0),dateText(r,1),r.subject?.join(' '),categories[r.category]?.join(' '),r.candidate?.name,r.candidate?.place,r.portfolio?.join(" "),r.note?.join(' '),r.named?.join(' '),r.co_candidates?.map(m=>m.name+' '+m.place).join(' '),r.member,r.topic,r.department,r.question_text,r.answer_text]
      .join(' ').normalize().toLowerCase().includes(term)));
  if (research) totals(rows);
  $('status').textContent = rows.length+' / '+available.length;
  $('csv').hidden = view==='sources' || !questions || !rows.length;
  if (view==='review') $('csv').textContent=say('Export results (CSV)','ਨਤੀਜੇ ਲਓ (CSV)');
  if (!rows.length) $('results').append(element('div','empty',t('empty')));
  for (const r of rows) $('results').append(questions ? questionEntry(r) : sittingEntry(r));
  $('insights').hidden = view!=='published' || !rows.length;
  $('insights').replaceChildren();
  if (view==='published' && rows.length) {
    const total = k => rows.reduce((n,r)=>n+r[k],0);
    const stats = questions ? [
      [t('starred'),rows.filter(r=>r.question_type==='starred').length],
      [t('unstarred'),rows.filter(r=>r.question_type==='unstarred').length],
      [say('Replies in collection','ਸੰਗ੍ਰਹਿ ਵਿੱਚ ਜਵਾਬ'),rows.filter(r=>r.answer_text?.trim()).length],
      ...[...new Set(rows.map(r=>r.sitting_date.slice(0,4)))].map(y=>[y,rows.filter(r=>r.sitting_date.startsWith(y)).length])
    ] : [[t('starred'),total('starred_listed')],[t('unstarred'),total('unstarred')],
      [say('Supplementaries','ਪੂਰਕ ਸਵਾਲ'),total('supplementaries')]];
    $('insights').append(element('h3','',say('Filtered totals','ਚੁਣੇ ਰਿਕਾਰਡਾਂ ਦਾ ਜੋੜ')));
    for (const [label,n] of stats) $('insights').append(element('p','',label+' · '+n));
  }
  $('csv').onclick = () => {
    const entries=view==='review' ? rows.map(r=>({
      ...(research ? hitExport(r) : {}),
      edition:r.doc.edition, review_status:'pending', reuse_status:'unknown', id:r.id, assembly:r.doc.assembly,
      sitting_date:r.sitting_date, question_number:r.question_number, question_type:r.question_type,
      subject_draft:r.subject?.[pa], portfolio_draft:r.portfolio?.[pa], member_draft:r.candidate?.name,
      other_member_drafts:r.co_candidates?.map(m=>m.name).join(' / '),unmatched_name:r.named?.[pa],
      note_en:r.note?.[0],note_pa:r.note?.[1],procedure_draft:r.disposition,
      note_evidence:r.evidence_page?r.doc.url+'#page='+r.evidence_page:'',
      first_reference:r.reference_pdf_page?r.doc.url+'#page='+r.reference_pdf_page:'',
      constituency_2022:r.candidate?.place, profile_2022:r.candidate?.profile, source_sha256:r.sha256,
      original:r.doc.url+'#page='+r.pdf_page, printed_page:r.printed_page,
      possible_reply:r.response_pdf_page?r.doc.url+'#page='+r.response_pdf_page:'',
      flags:r.flags.join(', ')
    })) : rows;
    const fields = view==='review' ? Object.keys(entries[0]) : ['id','assembly','sitting_date','question_number','question_type','question_text','answer_text','source_url','source_page','source_sha256'];
    const cell = v => {
      const s=String(v ?? '');
      return '"'+(/^[\s]*[=+@-]|^[\t\r\n]/.test(s) ? "'" : '')+s.replaceAll('"','""')+'"';
    };
    const csv = [fields.join(','),...entries.map(r => fields.map(k=>cell(r[k])).join(','))].join('\r\n');
    const a=element('a');
    a.download=view==='review'?'private-question-pointers.csv':'punjab-legislative-filtered.csv';
    a.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
}
async function initRecords() {
  try {
    const name = questions ? 'questions' : 'sittings';
    published = await loadApproved(name);
    docs = loadRegistry(await (await fetch('../data/sources.json')).json());
    if (published.length) {
      view = 'published';
      available = published.map(r => ({...r,doc:docs.find(d => d.url===r.source_url)}));
    } else if (personal) {
      pointers = await (await fetch(questions ? '/review/pages.json' : '/review/tables.json')).json();
      if (pointers.length) {
        view = 'review';
        available = pointers.map(p => {
          const doc = docs.find(d => d.id===p.source_id && d.sha256===p.sha256);
          return {...p,doc,sitting_date:doc.sitting_date};
        });
      }
    }
    if (view==='sources') for (const doc of docs) {
      const item = {doc,sitting_date:doc.sitting_date};
      if (questions) {
        for (const type of ['starred','unstarred']) {
          if (doc.sections[type]) available.push({...item,question_type:type,pdf_page:doc.sections[type].pdf_page});
        }
      } else if (doc.bulletin_pdf_page) available.push(item);
      else for(const b of doc.bulletins||[]){
        if(docs.some(other=>other.bulletin_pdf_page && other.sitting_date===b.sitting_date))continue;
        available.push({doc:{...doc,sitting:b.sitting,sitting_date:b.sitting_date,bulletin_pdf_page:b.pdf_page},sitting_date:b.sitting_date});
      }
    }
    available.sort((a,b)=>b.sitting_date.localeCompare(a.sitting_date));
  } catch { error = true; available = []; }
  const params = new URLSearchParams(location.search);
  $('q').value = (view==='review'&&questions?'':params.get('date')) || params.get('q') || '';
  heading();
  for (const id of ['year','type','category',...extraFilters]) {
    if ([...$(id).options].some(o=>o.value===params.get(id))) $(id).value = params.get(id);
  }
  display();
}
$('language').onclick = () => { pa = 1-pa; heading(); display(); };
$('category').onchange = $('q').oninput = $('year').onchange = $('type').onchange = display;
for (const key of extraFilters) $(key).onchange = display;
$('reset').onclick = () => { for(const sel of document.querySelectorAll('.records select:not(#finder select)')) sel.value=''; for (const key of extraFilters) $(key).value=''; $('category').value = $('year').value = $('q').value = $('type').value = ''; display(); };
initRecords();
