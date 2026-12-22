'use strict';
Object.assign(labels,{
  era:['Punjab Vidhan Sabha · 2002–2026','ਪੰਜਾਬ ਵਿਧਾਨ ਸਭਾ · 2002–2026'],
  inventory:['Document inventory','ਦਸਤਾਵੇਜ਼ਾਂ ਦੀ ਸੂਚੀ'],
  historyTitle:['Assembly archive','ਵਿਧਾਨ ਸਭਾ ਪੁਰਾਲੇਖ'],
  members:['Members','ਮੈਂਬਰ'], sessions:['Sessions','ਇਜਲਾਸ'], acts:['Acts','ਕਾਨੂੰਨ'],
  bills:['Bills','ਬਿੱਲ'], yearsTab:['Coverage','ਉਪਲਬਧਤਾ'],
  export:['Export CSV','ਸੀਐੱਸਵੀ ਲਓ']
});
const say = (en,punjabi)=>pa ? punjabi : en;
const terms = [2002,2007,2012,2017,2022];
const owner = document.body.dataset.private==='true';
const params = new URLSearchParams(location.search);
const tabs = ['members','sessions','bills','acts','yearsTab'];
const form = document.querySelector('#browse .tools');
const catalog = {};
let tab = 'yearsTab', seat = '', page = 1, questions = [], loaded = false;
const size = 15;
const parties = {AAAP:'Aam Aadmi Party',SAD:'Shiromani Akali Dal',INC:'Indian National Congress',
  BJP:'Bharatiya Janata Party',IND:'Independent',CPI:'Communist Party of India',
  BSP:'Bahujan Samaj Party',LIP:'Lok Insaaf Party'};
const sourceHosts = new Set(['prsindia.org','cms.neva.gov.in','github.com','in.rediff.com','punjabassembly.gov.in','www.chitkara.edu.in']);
function external(url,title) {
  const u = new URL(url);
  if (u.protocol!=='https:' || !sourceHosts.has(u.host)) throw Error('Unexpected source');
  const a = link(url);
  a.append(title,icon('external'));
  return a;
}
function internal(url,title) {
  const a = element('a','',title), target = new URL(url, location.href);
  if (pa) target.searchParams.set('lang','pa');
  a.href = target;
  return a;
}
function showText(title,info) {
  const group = element('div');
  group.append(element('strong','',title));
  if (info) group.append(element('small','',info));
  return group;
}
function group(...items) {
  const links = element('div','actions');
  links.append(...items.filter(Boolean));
  return links;
}
function nice(v) {return v===v.toUpperCase() ? v.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase()) : v;}
const missing = ()=>element('span','dim',say('No figure','ਅੰਕੜਾ ਨਹੀਂ'));
const yearRows = (list,y)=>list.filter(r=>r.year===y);
const openTab = (name,year='')=>{
  tab=name;
  page=1;
  $('find').value=seat=$('party').value='';
  controls(String(year));
  render();
};
function controls(period='') {
  commonLabels();
  document.title=t('archive')+' · Punjab Legislative';
  $('description').textContent=loaded
    ? say('Trace a constituency across elections, read the laws and check what each session recorded.',
      'ਚੋਣਾਂ ਅਨੁਸਾਰ ਹਲਕੇ ਦਾ ਰਿਕਾਰਡ, ਕਾਨੂੰਨ ਅਤੇ ਇਜਲਾਸਾਂ ਦੇ ਵੇਰਵੇ ਵੇਖੋ।')
    : say('Follow the original sources for five Assemblies. Browse available reports and check gaps by year.',
      'ਪੰਜ ਵਿਧਾਨ ਸਭਾਵਾਂ ਦੇ ਮੂਲ ਸਰੋਤ ਅਤੇ ਸਾਲ ਅਨੁਸਾਰ ਉਪਲਬਧ ਰਿਪੋਰਟਾਂ ਵੇਖੋ।');
  $('tabs').hidden=!loaded;
  $('tabs').replaceChildren();
  if (loaded) for (const key of tabs) {
    const b = button(t(key),()=>{openTab(key);$('tabs').children[tabs.indexOf(key)].focus({preventScroll:true});});
    b.append(element('b','',catalog[key].length));
    b.setAttribute('aria-pressed',tab===key);
    $('tabs').append(b);
  }
  const notices={
    members:say('General election results only. Party and constituency are shown as recorded at the election. Mid-term changes are excluded.',
      'ਸਿਰਫ਼ ਆਮ ਚੋਣਾਂ ਦੇ ਨਤੀਜੇ। ਪਾਰਟੀ ਅਤੇ ਹਲਕਾ ਚੋਣ ਵੇਲੇ ਅਨੁਸਾਰ ਹਨ। ਮਿਆਦ ਦੌਰਾਨ ਤਬਦੀਲੀਆਂ ਸ਼ਾਮਲ ਨਹੀਂ ਹਨ।'),
    sessions:say('PRS lists questions for Assembly 15 and accepted questions for Assembly 16. Green bars show starred questions and ochre bars show unstarred questions. Gaps stay uncounted.',
      'ਪੀਆਰਐੱਸ ਅਨੁਸਾਰ 15ਵੀਂ ਸਭਾ ਦੇ ਸਵਾਲ ਅਤੇ 16ਵੀਂ ਦੇ ਪ੍ਰਵਾਨਿਤ ਸਵਾਲ। ਹਰੀ ਪੱਟੀ ਤਾਰੇ ਵਾਲੇ ਸਵਾਲ ਅਤੇ ਪੀਲੀ ਪੱਟੀ ਬਿਨਾਂ ਤਾਰੇ ਦੇ ਸਵਾਲ ਦਿਖਾਉਂਦੀ ਹੈ।'),
    bills:say('Bills in the PRS table for the 15th Assembly. Passage alone does not establish assent or commencement.',
      'ਪੀਆਰਐੱਸ ਸਾਰਣੀ ਅਨੁਸਾਰ 15ਵੀਂ ਸਭਾ ਦੇ ਬਿੱਲ। ਪਾਸ ਹੋਣ ਨਾਲ ਮਨਜ਼ੂਰੀ ਜਾਂ ਲਾਗੂ ਹੋਣ ਦੀ ਪੁਸ਼ਟੀ ਨਹੀਂ ਹੁੰਦੀ।'),
    acts:say('Each PDF counts once. Titles can repeat across editions. Years follow the PRS catalogue or the Gazette date and can differ from title years.',
      'ਹਰ ਪੀਡੀਐੱਫ ਇੱਕ ਵਾਰ ਗਿਣੀ ਹੈ। ਸਿਰਲੇਖ ਦੁਹਰਾਏ ਜਾ ਸਕਦੇ ਹਨ। ਸੂਚੀ ਜਾਂ ਗਜ਼ਟ ਦਾ ਸਾਲ ਸਿਰਲੇਖ ਤੋਂ ਵੱਖ ਹੋ ਸਕਦਾ ਹੈ।'),
    yearsTab:say('Each number counts records in this collection. An empty entry means the record is missing here. It tells us nothing about how much work took place.',
      'ਹਰ ਗਿਣਤੀ ਇਸ ਸੰਗ੍ਰਹਿ ਦੀ ਹੈ। ਖਾਲੀ ਥਾਂ ਦਾ ਮਤਲਬ ਸਿਰਫ਼ ਇਹ ਹੈ ਕਿ ਰਿਕਾਰਡ ਇੱਥੇ ਉਪਲਬਧ ਨਹੀਂ ਹੈ।')
  };
  $('advisory').replaceChildren();
  if (loaded) $('advisory').append(element('strong','',say('Private review · ','ਨਿੱਜੀ ਸਮੀਖਿਆ · ')));
  $('advisory').append(notices[tab]);
  form.hidden=tab==='yearsTab';
  const findLabel=tab==='members' ? say('Search by member or constituency','ਮੈਂਬਰ ਜਾਂ ਹਲਕਾ ਲੱਭੋ')
    : tab==='sessions' ? say('Search by session or year','ਇਜਲਾਸ ਜਾਂ ਸਾਲ ਲੱਭੋ')
    : say('Search titles or years','ਸਿਰਲੇਖ ਜਾਂ ਸਾਲ ਲੱਭੋ');
  $('find').placeholder=findLabel;
  $('find').setAttribute('aria-label',findLabel);
  const years=[...new Set(catalog[tab].map(r=>r.year))].sort((a,b)=>b-a);
  $('period').setAttribute('aria-label',t('years'));
  $('period').replaceChildren(new Option(t('years'),''),...years.map(y=>new Option(y,y)));
  $('period').hidden=tab==='members';
  $('period').value=years.includes(Number(period)) ? period : '';
  const before=$('party').value;
  const label=say('All parties','ਸਾਰੀਆਂ ਪਾਰਟੀਆਂ');
  $('party').hidden=tab!=='members';
  $('party').setAttribute('aria-label',label);
  $('party').replaceChildren(new Option(label,''),...Object.keys(parties).sort().map(k=>new Option(parties[k],k)));
  $('party').value=before;
}
function memberRow(r) {
  const match=()=> {
    seat=String(r.seat)+'-'+r.delim;
    $('period').value=$('find').value=$('party').value='';
    page=1;
    render();
    $('collection').focus();
  };
  const links=group(r.profile && external(r.profile,say('Profile','ਜਾਣਕਾਰੀ')),
    r.year===2022 && questions.some(q=>q.candidate?.seat===r.seat || q.co_candidates?.some(m=>m.seat===r.seat))
      && internal('questions.html?member='+r.seat,t('questions')),
    (!seat || $('period').value) && button(say('Seat history','ਹਲਕੇ ਦਾ ਇਤਿਹਾਸ'),match),
    external(r.url,r.year===2007 && r.seat===12 ? 'Rediff' : 'TCPD'));
  const party=element('span','tag',r.party==='AAAP'?'AAP':r.party);
  party.title=parties[r.party];
  return [showText(nice(r.name)),r.seat+' · '+nice(r.place),party,r.year+' · '+t('term')+' '+r.term,links];
}
function sessionRow(r) {
  const related=docs.filter(d=>d.assembly===r.term && d.session===r.session);
  const links=group(external(r.url,r.url.startsWith('https://prsindia.org/')?'PRS':'NeVA'));
  for (const d of related.filter(d=>d.sections.bulletin)) {
    links.append(external(d.url+'#page='+d.bulletin_pdf_page,t('bulletin')+' '+d.sitting));
  }
  for(const d of related)for(const b of d.bulletins||[]){
    if(!related.some(alt=>alt.sections.bulletin && alt.sitting_date===b.sitting_date))
      links.append(external(d.url+'#page='+b.pdf_page,t('bulletin')+' '+b.sitting));
  }
  const bars=element('span','bars2');
  for (const n of [r.starred,r.unstarred]) {
    const bar=element('i');
    bar.style.width=(n/180*100)+'%';
    bars.append(bar);
  }
  bars.setAttribute('aria-hidden','true');
  if (r.supplement) {
    links.append(external(r.supplement.url,say('Assembly report','ਵਿਧਾਨ ਸਭਾ ਰਿਪੋਰਟ')));
    links.append(element('small','',say('Admitted · ','ਪ੍ਰਵਾਨਿਤ · ')+t('starred')+' '+r.supplement.starred+
      ' · '+t('unstarred')+' '+r.supplement.unstarred));
  }
  const title=showText(say('Session ','ਇਜਲਾਸ ')+r.session+' · '+r.year,t('term')+' '+r.term);
  return [title,r.starred??missing(),r.unstarred??missing(),r.answered??missing(),bars,links];
}
function yearRow(r) {
  const y=r.year;
  const list=docs.filter(d=>d.sitting_date.startsWith(String(y)));
  const links=group(...list.map(d=>external(d.url,documentLabel(d)+(list.some(s=>s!==d&&s.sitting_date===d.sitting_date)?' · '+t(d.edition):''))));
  if (!list.length) links.append(element('span','dim',say('No report indexed','ਰਿਪੋਰਟ ਨਹੀਂ ਮਿਲੀ')));
  const counts=[];
  if (loaded) {
    for (const key of ['members','sessions','bills','acts']) {
      const n=yearRows(catalog[key],y).length;
      const b=button(String(n),()=>{openTab(key,y);$('collection').focus();$('browse').scrollIntoView();});
      b.setAttribute('aria-label',y+' · '+t(key)+' · '+n);
      counts.push(n ? b : '—');
    }
    const count=questions.filter(q=>list.some(d=>d.id===q.source_id && d.sha256===q.sha256)).length;
    counts.push(count ? internal('questions.html?year='+y,String(count)) : '—');
  }
  if(!loaded){
    counts.push(terms.includes(y)?internal('members.html#year='+y,say('Election results','ਚੋਣ ਨਤੀਜੇ')):'—');
    counts.push(list.some(d=>d.sections.starred)?internal('questions.html#date='+y,say('Search reports','ਰਿਪੋਰਟਾਂ ਖੋਜੋ')):'—');
  }
  return [String(y),...counts,links];
}
function row(r) {
  if (tab==='members') return memberRow(r);
  if (tab==='sessions') return sessionRow(r);
  if (tab==='acts') return [showText(r.title),r.year,group(external(r.url,r.listing?'PDF':say('Gazette PDF','ਗਜ਼ਟ ਪੀਡੀਐੱਫ')),r.listing && external(r.listing,say('Catalogue','ਸੂਚੀ')))];
  if (tab==='bills') return [showText(r.title),r.introduced,r.passed,external(r.url,'PRS · '+r.serial)];
  return yearRow(r);
}
function columns() {
  const source=say('Sources','ਸਰੋਤ'), year=say('Year','ਸਾਲ'), title=say('Title','ਸਿਰਲੇਖ');
  return {
    members:[say('Member','ਮੈਂਬਰ'),say('Constituency','ਹਲਕਾ'),say('Party','ਪਾਰਟੀ'),say('Election','ਚੋਣ'),source],
    sessions:[t('sessions'),t('starred'),t('unstarred'),say('Answered¹','ਜਵਾਬ¹'),say('Starred / unstarred','ਤਾਰੇ ਨਾਲ / ਬਿਨਾਂ'),source],
    acts:[title,say('Catalogue / Gazette year','ਸੂਚੀ / ਗਜ਼ਟ ਦਾ ਸਾਲ'),source],bills:[title,say('Introduced','ਪੇਸ਼'),say('Passed','ਪਾਸ'),source],
    yearsTab:[year,...(loaded?[t('members'),t('sessions'),t('bills'),t('acts'),t('questions')]:[t('members'),t('questions')]),say('Sitting documents','ਬੈਠਕ ਦੇ ਦਸਤਾਵੇਜ਼')]
  }[tab];
}
function download(rows) {
  if (tab==='sessions') rows=rows.map(({supplement,...r})=>({...r,
    measure:r.term===15?'questions':r.url.startsWith('https://prsindia.org/')?'accepted':'unavailable',
    assembly_starred_admitted:supplement?.starred, assembly_unstarred_admitted:supplement?.unstarred,
    assembly_source:supplement?.url}));
  const keys=Object.keys(rows[0]);
  const quote=value=>{
    const s=String(value??'');
    return '"'+(/^[\s]*[=+@-]|^[\t\r\n]/.test(s)?"'":'')+s.replaceAll('"','""')+'"';
  };
  const csv=[['review_status',...keys].join(','),...rows.map(r=>['draft',...keys.map(k=>quote(r[k]))].join(','))].join('\r\n');
  const a=element('a');
  a.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
  a.download='punjab-'+tab+'-review.csv';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function render() {
  const y=$('period').value, query=$('find').value.trim().toLowerCase(), party=$('party').value;
  const rows=catalog[tab].filter(r=>(!y || String(r.year)===y)
    && (!party || party===r.party) && (!seat || (seat===r.seat+'-'+r.delim))
    && [r.label,r.name,r.place,r.title,r.year,r.seat].join(' ').toLowerCase().includes(query));
  const headings={
    members:seat ? say('Seat history','ਹਲਕੇ ਦਾ ਇਤਿਹਾਸ') : say('Elected members','ਚੁਣੇ ਹੋਏ ਮੈਂਬਰ'),
    sessions:say('Questions by session','ਇਜਲਾਸ ਅਨੁਸਾਰ ਸਵਾਲ'),
    bills:say('Bills passed','ਪਾਸ ਹੋਏ ਬਿੱਲ'),acts:say('Act documents','ਕਾਨੂੰਨਾਂ ਦੇ ਦਸਤਾਵੇਜ਼'),
    yearsTab:say('Year by year','ਸਾਲ ਅਨੁਸਾਰ')
  };
  $('collection').textContent=headings[tab];
  $('total').textContent=rows.length+' / '+catalog[tab].length;
  $('download').hidden=!loaded || !rows.length || tab==='yearsTab';
  $('download').onclick=()=>download(rows);
  $('strip').hidden=tab!=='members';
  $('strip').replaceChildren();
  if (tab==='members') {
    for (const year of ['',...terms.map(String)]) {
      const b=button(year||t('years'),()=>{
        seat=''; $('period').value=year; page=1; render();
        $('strip').children[terms.indexOf(Number(year))+1].focus({preventScroll:true});
      });
      b.setAttribute('aria-pressed',!seat && y===year);
      $('strip').append(b);
    }
    if (seat) $('strip').append(element('span','meta',say('Same delimitation only','ਇੱਕੋ ਹੱਦਬੰਦੀ ਅਨੁਸਾਰ')));
  }
  $('table').replaceChildren();
  const table=element('table'), headingsRow=table.createTHead().insertRow(), tbody=table.createTBody();
  const cols=columns();
  for (const label of cols) {
    const th=element('th','',label);
    th.scope='col'; headingsRow.append(th);
  }
  const limit=tab==='yearsTab'?25:size;
  const pages=Math.ceil(rows.length/limit);
  page=Math.max(1,Math.min(pages,page));
  for (const item of rows.slice((page-1)*limit,page*limit)) {
    const tr=tbody.insertRow();
    row(item).forEach((value,i)=>{
      const cell=tr.insertCell();
      cell.dataset.col=cols[i];
      if (!i && ['bills','acts'].includes(tab)) cell.className='leading';
      cell.append(value);
    });
  }
  $('table').append(rows.length ? table : element('div','empty',t('empty')));
  $('pager').replaceChildren();
  if (pages>1) {
    const move=offset=>{ page+=offset; render(); $('collection').focus(); $('collection').scrollIntoView(); };
    const prev=button(say('Previous','ਪਿਛਲਾ'),()=>move(-1)),next=button(say('Next','ਅਗਲਾ'),()=>move(1));
    prev.disabled=page===1; next.disabled=page===pages;
    $('pager').append(prev,page+' / '+pages,next);
  }
  const address=new URL(location.href);
  for (const [k,v] of Object.entries({tab,year:y,q:$('find').value,party,seat,page:page>1?page:''})) {
    if (v) address.searchParams.set(k,v); else address.searchParams.delete(k);
  }
  history.replaceState(null,'',address);
  context();
}
function context() {
  const source=element('div'),guide=element('div');
  source.append(element('h3','',say('Source notes','ਸਰੋਤਾਂ ਬਾਰੇ')));
  guide.append(element('h3','',say('Reading the archive','ਪੁਰਾਲੇਖ ਦੀ ਵਰਤੋਂ')));
  if(tab==='members'){
    source.append(element('p','',say('TCPD Lok Dhaba, June 2023 snapshot. The deferred 2007 Beas result comes from Rediff. Profile links open the Assembly’s 2022 handbook.',
      'ਟੀਸੀਪੀਡੀ ਲੋਕ ਢਾਬਾ, ਜੂਨ 2023। ਬਿਆਸ ਦੀ ਮੁਲਤਵੀ 2007 ਚੋਣ ਲਈ ਰੈਡਿਫ਼ ਦਾ ਹਵਾਲਾ ਹੈ। ਮੈਂਬਰਾਂ ਲਈ 2022 ਦੀ ਵਿਧਾਨ ਸਭਾ ਡਾਇਰੈਕਟਰੀ ਵੇਖੋ।')),
      external(catalog.members[0].url,'TCPD'),external(catalog.members.find(m=>m.year===2007&&m.seat===12).url,'Rediff'));
    guide.append(element('p','',say('Seat history follows the constituency number within one boundary period. The 2002 and 2007 seats are kept separate from those used since 2012. Question links are provisional.',
      'ਹਲਕੇ ਦਾ ਨੰਬਰ ਇੱਕ ਹੱਦਬੰਦੀ ਅੰਦਰ ਹੀ ਜੋੜਿਆ ਹੈ। 2002 ਅਤੇ 2007 ਦੇ ਹਲਕੇ 2012 ਤੋਂ ਬਾਅਦ ਵਾਲਿਆਂ ਤੋਂ ਵੱਖਰੇ ਹਨ। ਸਵਾਲਾਂ ਦੇ ਮੇਲ ਮੁੱਢਲੇ ਹਨ।')));
  } else {
    source.append(element('p','',tab==='sessions'
      ? say('¹ PRS uses “Answered” for the 15th Assembly and “Orally Answered” for the 16th. See the 2018 session 6 bulletin and 2025 session 10 report for additional figures.',
        '¹ ਪੀਆਰਐੱਸ ਨੇ 15ਵੀਂ ਲਈ ਜਵਾਬ ਅਤੇ 16ਵੀਂ ਲਈ ਜ਼ਬਾਨੀ ਜਵਾਬ ਗਿਣੇ ਹਨ। 2018 ਦਾ 6ਵਾਂ ਅਤੇ 2025 ਦਾ 10ਵਾਂ ਇਜਲਾਸ ਵੀ ਵੇਖੋ।')
      : say('Sitting documents link to Punjab NeVA. PRS Legislative Research provides selected Bills, Acts and session tables. Check each source for its own coverage and reuse terms.',
        'ਬੈਠਕਾਂ ਦੇ ਮੂਲ ਦਸਤਾਵੇਜ਼ ਪੰਜਾਬ ਨੇਵਾ ਤੋਂ ਹਨ। ਚੁਣੇ ਬਿੱਲ, ਕਾਨੂੰਨ ਤੇ ਇਜਲਾਸ ਸਾਰਣੀਆਂ ਪੀਆਰਐੱਸ ਤੋਂ ਹਨ। ਹਰ ਸਰੋਤ ਦੀਆਂ ਸ਼ਰਤਾਂ ਵੇਖੋ।')),
      external('https://prsindia.org/acts/states?state=Punjab','PRS'),external('https://punjabassembly.gov.in/vidhan-search',say('Assembly search','ਸਭਾ ਖੋਜ')));
    guide.append(element('p','',say('The archive starts in 2002. Individual question links currently cover selected days in 2024 and 2026. Session figures and enacted laws cannot substitute for the original answers.',
      'ਪੁਰਾਲੇਖ 2002 ਤੋਂ ਹੈ। ਸਵਾਲਾਂ ਦੇ ਲਿੰਕ ਇਸ ਵੇਲੇ 2024 ਤੇ 2026 ਦੇ ਚੁਣੇ ਦਿਨਾਂ ਲਈ ਹਨ। ਮੂਲ ਜਵਾਬਾਂ ਲਈ ਬੈਠਕ ਦੇ ਦਸਤਾਵੇਜ਼ ਵੇਖੋ।')));
  }
  if (loaded) guide.append(internal('questions.html?scope=pages&collection=acts',say('Search inside Acts','ਕਾਨੂੰਨਾਂ ਵਿੱਚ ਲੱਭੋ')),
    internal('questions.html?scope=pages&collection=reports',say('Search sitting reports','ਬੈਠਕਾਂ ਦੀਆਂ ਰਿਪੋਰਟਾਂ ਲੱਭੋ')));
  guide.append(internal('questions.html',t('questions')),internal('sittings.html',t('statistics')),internal('index.html#method',t('method')));
  $('context').replaceChildren(source,guide);
}
async function start() {
  try {
    docs=loadRegistry(await (await fetch('../data/sources.json')).json());
    catalog.yearsTab=Array.from({length:25},(_,i)=>({year:2002+i}));
    if (owner) {
      const data=await (await fetch('/review/history.json')).json();
      if (data.members?.length) {
        Object.assign(catalog,data);
        questions=await (await fetch('/review/pages.json')).json();
        catalog.sessions.reverse();
        catalog.acts.sort((a,b)=>b.year-a.year);
        catalog.bills.reverse();
        loaded=true;
        tab=tabs.includes(params.get('tab')) ? params.get('tab') : 'members';
      }
    }
    controls(tab==='yearsTab'?'':params.get('year'));
    if (tab!=='yearsTab') {
      $('find').value=params.get('q')||'';
      page=parseInt(params.get('page'),10)||1;
    }
    if (tab==='members') {
      if (Object.hasOwn(parties,params.get('party'))) $('party').value=params.get('party');
      const raw=params.get('seat')||'';
      if (/^\d{1,3}-[34]$/.test(raw)) seat=raw;
      else if (/^\d{1,3}$/.test(raw)) seat=raw+'-'+(Number($('period').value)<2012?'3':'4');
    }
    render();
    $('language').onclick=()=>{pa=1-pa;controls($('period').value);render();};
    $('reset').onclick=()=>openTab(tab);
    $('find').oninput=$('period').onchange=$('party').onchange=()=>{page=1;render();};
  } catch(error) {
    console.error(error);
    $('advisory').textContent=t('failure');
  }
}
start();
