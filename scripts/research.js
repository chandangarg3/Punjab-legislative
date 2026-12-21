'use strict';
// Included only on the owner's question index. No source text is sent to this client.
const lookupParams=new URLSearchParams(location.search);
const detailId=lookupParams.get('id');
const scope=lookupParams.get('scope');
const isRef=r=>r.flags.includes('reference_only');
const workKey=r=>'pl:read:'+r.sha256+':'+r.id;
function marked(r){
  try{return localStorage.getItem(workKey(r))==='1';}catch{return false;}
}
function bookmark(r){
  const b=element('button','markQuestion');
  function change(){
    const on=marked(r);
    b.textContent=on?say('★ Saved','★ ਸੰਭਾਲਿਆ'):say('☆ Save','☆ ਸੰਭਾਲੋ');
    b.setAttribute('aria-pressed',on);
  }
  change();
  b.onclick=()=>{
    try{
      if(marked(r))localStorage.removeItem(workKey(r));
      else localStorage.setItem(workKey(r),'1');
      change();
      if($('stage')?.value==='saved')display();
    }catch{b.textContent=say('Storage unavailable','ਸੰਭਾਲ ਨਹੀਂ ਸਕੇ');}
  };
  return b;
}
function browse(params,label,cls=''){
  const a=element('a',cls,label),query=new URLSearchParams(params);
  if(pa)query.set('lang','pa');
  a.href='questions.html'+(query.toString()?'?'+query:'');
  return a;
}
function recordLink(row,label,cls=''){
  return browse({id:row.id},label,cls);
}
function topicName(r){
  return r.subject?.[pa] || (isRef(r)?say('Procedural reference','ਕਾਰਵਾਈ ਦਾ ਹਵਾਲਾ'):say('Question','ਸਵਾਲ'))+' '+r.question_number;
}
function matchRows(r){
  return available.filter(s=>s.id!==r.id && s.doc.assembly===r.doc.assembly && s.doc.session===r.doc.session &&
     s.question_type===r.question_type && s.question_number===r.question_number);
}
function raiseSelect(id,options){
  let sel=$(id);
  if(!sel){
    sel=element('select');sel.id=id;
    $('relations').insertBefore(sel,$('relations').querySelector('a'));
    sel.onchange=display;
  }
  const value=sel.options.length?sel.value:(lookupParams.get(id)||(id==='day'&&lookupParams.get('date')));
  sel.replaceChildren(...options.map(([v,en,pj])=>new Option(say(en,pj),v)));
  sel.setAttribute('aria-label',sel.options[0].textContent);
  if(options.some(([v])=>v===value))sel.value=value;
  const u=new URL(location.href);
  if(sel.value)u.searchParams.set(id,sel.value);
  else u.searchParams.delete(id);
  history.replaceState(null,'',u);
}
// Term checks remain on the server. Only record IDs, field names and page numbers return.
let hitMap=new Map(), resultKey='', queryTimer, queryRun=0;
const peopleFor=r=>[r.candidate,...(r.co_candidates||[])].filter(Boolean);
const partyName=x=>x==='AAAP'?'AAP':x;
function schemeOptions(){
  const tags=new Map();
  for(const r of available)for(const {label} of r.schemes||[]){
    if(!tags.has(label[0]))tags.set(label[0],{label,ids:new Set()});
    tags.get(label[0]).ids.add(r.id);
  }
  return [...tags.values()].sort((a,b)=>b.ids.size-a.ids.size||a.label[pa].localeCompare(b.label[pa]));
}
function schemeLinks(row,box){
  for(const tag of row.schemes||[]){
    const line=element('div','schemeLine');
    const a=link(row.doc.url+'#page='+tag.pdf_page);
    a.textContent=(tag.field==='question'?say('Question','ਸਵਾਲ'):say('Opening reply','ਮੁੱਢਲਾ ਜਵਾਬ'))+' · '+t('pdf')+' '+tag.pdf_page+' →';
    line.append(browse({scheme:tag.label[0]},tag.label[pa]),a);
    box.append(line);
  }
}
function filterSetup(){
  const parties=[...new Set(available.flatMap(peopleFor).map(m=>m.party))].sort();
  raiseSelect('party',[['','All parties · 2022 election','ਸਾਰੀਆਂ ਪਾਰਟੀਆਂ · 2022 ਚੋਣ'],
    ...parties.map(k=>[k,partyName(k)+' · 2022',partyName(k)+' · 2022'])]);
  const names=new Map(available.filter(r=>r.respondent).map(r=>r.respondent));
  raiseSelect('respondent',[['','All reply speakers','ਸਾਰੇ ਜਵਾਬ ਦੇਣ ਵਾਲੇ'],
    ...[...names].sort(([a],[b])=>a.localeCompare(b)).map(([en,pj])=>[en,en,pj])]);
  const dates=[...new Set(available.map(r=>r.sitting_date))].sort().reverse();
  raiseSelect('day',[['','All sitting dates','ਸਾਰੀਆਂ ਮਿਤੀਆਂ'],
    ...dates.map(d=>[d,dateText({sitting_date:d},0),dateText({sitting_date:d},1)])]);
  const sessions=[...new Set(available.map(r=>String(r.doc.session)))].sort((a,b)=>b-a);
  raiseSelect('session',[['','All sessions','ਸਾਰੇ ਇਜਲਾਸ'],
    ...sessions.map(n=>[n,'Session '+n,'ਇਜਲਾਸ '+n])]);
  raiseSelect('field',[['','Index & notes','ਸੂਚੀ ਤੇ ਸਾਰ'],['question','Question text','ਸਵਾਲ ਦੀ ਲਿਖਤ'],
    ['reply','Opening reply','ਮੁੱਢਲਾ ਜਵਾਬ'],['both','Question or reply','ਸਵਾਲ ਜਾਂ ਜਵਾਬ']]);
  const tags=schemeOptions();
  raiseSelect('scheme',[['','All schemes & programmes','ਸਾਰੀਆਂ ਸਕੀਮਾਂ ਅਤੇ ਪ੍ਰੋਗਰਾਮ'],
    ...tags.map(t=>[t.label[0],...t.label])]);
  if(!$('fieldHelp')){
    const help=element('p','fieldHelp');help.id='fieldHelp';
    const row=element('div','schemeBar');
    const details=browse({scope:'topics'},'','schemeList');
    details.id='schemeList';
    row.append($('scheme'),details);
    $('relations').after(row,help);
    $('explore').querySelector('.tools').prepend($('field'));
    $('q').setAttribute('aria-describedby','fieldHelp');
    const copy=button('',async()=>{
      const url=location.href;
      try{await navigator.clipboard.writeText(url);$('copiedQuery').textContent=say('Copied','ਕਾਪੀ ਹੋ ਗਿਆ');}
      catch{$('copiedQuery').textContent=url;}
    });
    copy.id='copyQuery';
    const notice=element('small');notice.id='copiedQuery';notice.setAttribute('role','status');
    $('csv').before(copy);$('results').before(notice);
  }
  $('schemeList').textContent=tags.length+say(' selected programme tags →',' ਚੁਣੇ ਪ੍ਰੋਗਰਾਮ ਟੈਗ →');
  $('scheme').parentElement.hidden=!tags.length;
  $('copiedQuery').textContent='';
  $('copyQuery').textContent=say('Copy search link','ਖੋਜ ਦਾ ਲਿੰਕ ਕਾਪੀ ਕਰੋ');
  const textMode=Boolean($('field').value);
  $('fieldHelp').textContent=textMode?say(
    'Use words from the original report, e.g. ਪਾਣੀ. All words must occur in one question or one opening reply. Later discussion is excluded where detected. Machine readings may miss words or misidentify speakers.',
    'ਮੂਲ ਰਿਪੋਰਟ ਦੇ ਸ਼ਬਦ ਲਿਖੋ, ਜਿਵੇਂ ਪਾਣੀ। ਸਾਰੇ ਸ਼ਬਦ ਇੱਕੋ ਸਵਾਲ ਜਾਂ ਮੁੱਢਲੇ ਜਵਾਬ ਵਿੱਚ ਹੋਣੇ ਚਾਹੀਦੇ ਹਨ। ਬਾਅਦ ਦੀ ਪਛਾਣੀ ਗਈ ਚਰਚਾ ਸ਼ਾਮਲ ਨਹੀਂ। ਮਸ਼ੀਨੀ ਪੜ੍ਹਤ ਵਿੱਚ ਗ਼ਲਤੀਆਂ ਹੋ ਸਕਦੀਆਂ ਹਨ।'):
    say('Choose Question text or Opening reply to search the report. Party and seat filters use the 2022 election results.',
        'ਰਿਪੋਰਟ ਖੋਜਣ ਲਈ ਸਵਾਲ ਦੀ ਲਿਖਤ ਜਾਂ ਮੁੱਢਲਾ ਜਵਾਬ ਚੁਣੋ। ਪਾਰਟੀ ਅਤੇ ਹਲਕਾ 2022 ਦੀਆਂ ਚੋਣਾਂ ਮੁਤਾਬਕ ਹਨ।');
  if(textMode){
    $('q').placeholder=say('Search report words or numbers','ਰਿਪੋਰਟ ਦੇ ਸ਼ਬਦ ਜਾਂ ਅੰਕ ਲੱਭੋ');
    $('q').setAttribute('aria-label',$('q').placeholder);
  }
  $('q').maxLength=160;
}
function waitForText(term){
  clearTimeout(queryTimer);
  const field=$('field').value, run=++queryRun;
  if(!field||!term){resultKey='';hitMap.clear();return false;}
  const key=JSON.stringify({field,term});
  if(resultKey===key)return false;
  $('csv').hidden=true;$('figures').replaceChildren();
  $('status').textContent=say('Searching…','ਖੋਜ ਜਾਰੀ ਹੈ…');
  queryTimer=setTimeout(async()=>{
    try{
      const res=await fetch('/review/exchanges',{method:'POST',headers:{'Content-Type':'application/json'},body:key});
      if(!res.ok)throw Error();
      const data=await res.json();
      if(run!==queryRun)return;
      hitMap=new Map(data.map(h=>[h.id,h.matches]));resultKey=key;display();
    }catch{if(run===queryRun)$('status').textContent=say('Search unavailable. Retry with up to 160 characters.','ਖੋਜ ਉਪਲਬਧ ਨਹੀਂ। 160 ਅੱਖਰਾਂ ਤੱਕ ਲਿਖ ਕੇ ਮੁੜ ਕੋਸ਼ਿਸ਼ ਕਰੋ।');}
  },200);
  return true;
}
function hitLinks(row,box){
  if(row.respondent){
    const names=element('p','rel',say('Possible reply speaker · ','ਜਵਾਬ ਦੇਣ ਵਾਲੇ ਦਾ ਮੁੱਢਲਾ ਮੇਲ · '));
    names.append(browse({respondent:row.respondent[0]},row.respondent[pa]));
    box.append(names);
  }
  for(const [field,nums] of Object.entries(hitMap.get(row.id)||{})){
    const line=element('div','hitLine',field==='reply'?say('Opening reply · PDF','ਮੁੱਢਲਾ ਜਵਾਬ · PDF'):say('Question · PDF','ਸਵਾਲ · PDF'));
    for(const n of nums){
      const a=link(row.doc.url+'#page='+n);a.textContent=String(n);
      a.setAttribute('aria-label',t('pdf')+' '+n);line.append(a);
    }
    box.append(line);
  }
}
function hitExport(r){
  const hits=hitMap.get(r.id);
  return {scheme_draft_en:r.schemes?.map(s=>s.label[0]).join(' | '),scheme_draft_pa:r.schemes?.map(s=>s.label[1]).join(' | '),
    scheme_evidence:r.schemes?.map(s=>s.field+' '+r.doc.url+'#page='+s.pdf_page).join(' | '),
    speaker_draft_en:r.respondent?.[0],speaker_draft_pa:r.respondent?.[1],
    party_at_election_2022:r.candidate?.party,co_parties_2022:r.co_candidates.map(m=>m.party).join(' / '),
    question_match_pages:hits?.question?.join(' | '),opening_reply_match_pages:hits?.reply?.join(' | ')};
}
function includeEntry(r){
  const party=$('party').value, member=$('member').value;
  if((party||member)&&!peopleFor(r).some(m=>(!party||m.party===party)&&(!member||String(m.seat)===member)))return false;
  if($('scheme').value&&!r.schemes?.some(t=>t.label[0]===$('scheme').value))return false;
  if($('day').value&&r.sitting_date!==$('day').value)return false;
  if($('session').value&&String(r.doc.session)!==$('session').value)return false;
  if($('respondent').value&&r.respondent?.[0]!==$('respondent').value)return false;
  if($('field').value&&(!r.response_pdf_page||($('q').value.trim()&&!hitMap.has(r.id))))return false;
  const test=$('stage').value,edition=$('edition').value;
  return (!edition||r.doc.edition===edition) && (!test||
    (test==='notes' && r.note)||(test==='ref' && isRef(r))||(test==='reply' && r.response_pdf_page)||
    (test==='annex' && r.reference_pdf_page)||(test==='saved' && marked(r))||(test==='again' && matchRows(r).length));
}
function totals(rows){
  const strip=$('figures');
  strip.replaceChildren();
  for(const [name,n] of [
    [say('Sittings','ਬੈਠਕਾਂ'),new Set(rows.map(r=>r.sitting_date)).size],
    [say('Numbered entries','ਨੰਬਰ ਵਾਲੇ ਹਵਾਲੇ'),rows.length],
    [say('Possible reply links','ਸੰਭਾਵੀ ਜਵਾਬ ਦੇ ਲਿੰਕ'),rows.filter(r=>r.response_pdf_page).length],
    [say('References only','ਸਿਰਫ਼ ਹਵਾਲੇ'),rows.filter(isRef).length]
  ]){
    const tile=element('div');
    tile.append(element('strong','',n),element('span','',name));strip.append(tile);
  }
}
function enhanceEntry(row,box){
  const h=box.querySelector('h3');
  h.replaceChildren(recordLink(row,topicName(row)));
  const badge=element('div','editionLine');
  badge.append(element('span','badge'+(row.doc.edition==='unedited'?' draft':''),t(row.doc.edition)),bookmark(row));
  box.prepend(badge);
  const rel=box.querySelector('.rel');
  if(row.named||row.co_candidates?.length){
    const line=element('p','rel',row.named?say('Name in report · ','ਰਿਪੋਰਟ ਵਿੱਚ ਨਾਂ · ')+row.named[pa]:say('Co-asker match · ','ਸਹਿ-ਮੈਂਬਰ ਦਾ ਮੇਲ · '));
    for(const m of row.co_candidates)line.append(browse({member:m.seat},m.name+' ('+m.place+')'));
    if(rel)rel.after(line);else box.append(line);
  }
  schemeLinks(row,box);
  hitLinks(row,box);
  if(row.note)box.append(element('p','analysisLine',row.note[pa]));
  if(row.reference_pdf_page)box.append(element('p','flag',say('The full entry is in an annexure.','ਪੂਰਾ ਵੇਰਵਾ ਅੰਤਿਕਾ ਵਿੱਚ ਹੈ।')));
  const same=matchRows(row);
  if(same.length)box.append(browse({q:row.question_number,stage:'again'},say('Compare entries on other dates','ਹੋਰ ਮਿਤੀਆਂ ਨਾਲ ਮਿਲਾਓ'),'compare'));
}
function recordDetail(row,host){
  if(!row){
    host.append(element('h2','',say('Record unavailable','ਰਿਕਾਰਡ ਨਹੀਂ ਮਿਲਿਆ')),browse({},say('Return to all questions','ਸਾਰੇ ਸਵਾਲ ਵੇਖੋ')));
    return;
  }
  const d=row.doc,heading=topicName(row);
  document.title=heading+' · Punjab Legislative';
  const wrap=element('div','detailView'),main=element('article','mainNote'),side=element('aside','caseFile');
  const dated=element('div','kicker',dateText(d)+'  /  '+t(row.question_type)+' '+row.question_number);
  main.append(dated,element('h1','',heading));
  const tags=element('div','topicTags');
  tags.append(element('span','badge'+(d.edition==='unedited'?' draft':''),t(d.edition)));
  if(row.category)tags.append(browse({category:row.category},categories[row.category][pa]));
  if(row.portfolio)tags.append(browse({portfolio:row.portfolio[0]},row.portfolio[pa]));
  tags.append(bookmark(row));main.append(tags);
  if(row.note){
    const summary=element('section','noteText');
    summary.append(element('h2','',isRef(row)||row.disposition?say('Procedure','ਕਾਰਵਾਈ'):say('Reply in brief','ਜਵਾਬ ਦਾ ਸਾਰ')),
      element('p','',row.note[pa]));
    const evidence=link(d.url+'#page='+row.evidence_page);
    evidence.textContent=say('Check this note on PDF page ','ਸਾਰ ਦਾ ਸਰੋਤ · ਪੀਡੀਐਫ਼ ਪੰਨਾ ')+row.evidence_page+' →';
    summary.append(evidence,element('small','',say('Draft research note. Check the original for exact language and figures.','ਮੁੱਢਲਾ ਸਾਰ। ਸਹੀ ਸ਼ਬਦ ਅਤੇ ਅੰਕੜੇ ਮੂਲ ਦਸਤਾਵੇਜ਼ ਵਿੱਚ ਵੇਖੋ।')));
    main.append(summary);
  }else{
    main.append(element('p','briefEmpty',say('No summary has been prepared. Use the page links to read the exchange in context.','ਹਾਲੇ ਸਾਰ ਤਿਆਰ ਨਹੀਂ ਹੋਇਆ। ਪੂਰੀ ਚਰਚਾ ਪੜ੍ਹਨ ਲਈ ਮੂਲ ਪੰਨੇ ਵੇਖੋ।')));
  }
  if(row.flags.includes('star_absent_in_starred_section'))main.append(element('p','flag',say('No star is visible beside this number. The classification follows the section heading.','ਨੰਬਰ ਨਾਲ ਤਾਰਾ ਨਹੀਂ ਦਿਸਦਾ। ਕਿਸਮ ਭਾਗ ਦੇ ਸਿਰਲੇਖ ਅਨੁਸਾਰ ਹੈ।')));
  schemeLinks(row,main);
  hitLinks(row,main);
  if(row.candidate||row.named){
    const people=element('div','memberList');
    people.append(element('h3','',say('Members to check','ਮੈਂਬਰਾਂ ਦੀ ਜਾਂਚ')));
    if(row.named)people.append(element('p','',row.named[pa]+' · '+say('No seat assigned','ਹਲਕਾ ਨਹੀਂ ਜੋੜਿਆ')));
    for(const m of [row.candidate,...row.co_candidates].filter(Boolean)){
      const entry=element('div');
      const directory=element('a','',say('Seat history','ਹਲਕੇ ਦਾ ਇਤਿਹਾਸ'));
      directory.href='archive.html?tab=members&year=2022&seat='+m.seat+(pa?'&lang=pa':'');
      entry.append(browse({member:m.seat},m.name+' · '+m.place+' · '+partyName(m.party)+' (2022)'),directory);
      people.append(entry);
    }
    if(row.candidate)people.append(element('small','',say('Possible match to the 2022 election directory. Membership may have changed since then.','2022 ਦੀ ਚੋਣ ਸੂਚੀ ਨਾਲ ਮੁੱਢਲਾ ਮੇਲ। ਇਸ ਤੋਂ ਬਾਅਦ ਮੈਂਬਰੀ ਬਦਲ ਸਕਦੀ ਹੈ।')));
    main.append(people);
  }
  const matches=matchRows(row);
  if(matches.length){
    const group=element('div','related');
    group.append(element('h3','',say('Same number in this session','ਇਸ ਇਜਲਾਸ ਵਿੱਚ ਇਹੀ ਨੰਬਰ')),
      element('small','',say('Compare the dates and subject before combining entries.','ਹਵਾਲੇ ਜੋੜਨ ਤੋਂ ਪਹਿਲਾਂ ਮਿਤੀ ਤੇ ਵਿਸ਼ਾ ਮਿਲਾਓ।')));
    for(const m of matches)group.append(recordLink(m,dateText(m)+'  ·  '+topicName(m)+' →'));
    main.append(group);
  }
  const guide=guides[row.category];
  if(guide)main.append(element('p','follow',guide.ask[pa]));
  side.append(element('h2','',say('Source pages','ਮੂਲ ਪੰਨੇ')),
    element('p','',say('Punjab Vidhan Sabha','ਪੰਜਾਬ ਵਿਧਾਨ ਸਭਾ')+' · '+d.assembly+' / '+say('Session ','ਇਜਲਾਸ ')+d.session));
  const steps=[
    [row.reference_pdf_page,say('Initial reference','ਪਹਿਲਾ ਹਵਾਲਾ')],
    [row.pdf_page,isRef(row)?say('Reference','ਹਵਾਲਾ'):row.reference_pdf_page?say('Annexure','ਅੰਤਿਕਾ'):say('Question','ਸਵਾਲ')],
    [row.response_pdf_page,say('Possible reply','ਸੰਭਾਵੀ ਜਵਾਬ')],
    [row.evidence_page!==row.response_pdf_page&&row.evidence_page!==row.pdf_page?row.evidence_page:null,say('Note evidence','ਸਾਰ ਦਾ ਸਰੋਤ')],
    [d.bulletin_pdf_page,t('bulletin')]
  ].filter(([n])=>n);
  for(const [n,label] of steps){
    const a=link(d.url+'#page='+n);
    a.append(element('span','',label),element('b','',t('pdf')+' '+n+' →'));side.append(a);
  }
  if(row.printed_page)side.append(element('small','',say('Printed question page ','ਛਪਿਆ ਪੰਨਾ ')+row.printed_page));
  side.append(element('small','',d.edition==='unedited'?say('Unedited debate. Research use only. Do not rely on this version for official or legal purposes.','ਬਿਨਾਂ ਸੰਪਾਦਨ ਦੀ ਬਹਿਸ। ਸਿਰਫ਼ ਖੋਜ ਲਈ। ਕਾਨੂੰਨੀ ਜਾਂ ਸਰਕਾਰੀ ਵਰਤੋਂ ਲਈ ਨਹੀਂ।'):say('Open the original report on NeVA. Use PDF page numbers if the link opens at the cover.','ਨੇਵਾ ’ਤੇ ਮੂਲ ਰਿਪੋਰਟ ਵੇਖੋ। ਜੇ ਪਹਿਲਾ ਪੰਨਾ ਖੁੱਲ੍ਹੇ ਤਾਂ ਪੀਡੀਐਫ਼ ਪੰਨਾ ਨੰਬਰ ਭਰੋ।')));
  const citationText=['Punjab Vidhan Sabha',dateText(d,0),t(d.edition),t(row.question_type)+' '+row.question_number,
    ...steps.map(([n,label])=>label+' · '+d.url+'#page='+n)].join('\n');
  const copied=element('p','copyStatus');copied.setAttribute('role','status');
  const copy=button(say('Copy citation','ਹਵਾਲਾ ਕਾਪੀ ਕਰੋ'),async()=>{
    try{await navigator.clipboard.writeText(citationText);copied.textContent=say('Copied','ਕਾਪੀ ਹੋ ਗਿਆ');}
    catch{copied.textContent=citationText;}
  });
  copy.className='primary';
  const check=element('a','',say('Review this record','ਰਿਕਾਰਡ ਦੀ ਜਾਂਚ ਕਰੋ'));
  check.href='/review/?id='+encodeURIComponent(row.id);
  side.append(copy,copied,check,browse({date:row.sitting_date},say('All entries for this day','ਇਸ ਦਿਨ ਦੇ ਸਾਰੇ ਹਵਾਲੇ')));
  wrap.append(main,side);host.append(wrap);
}

let searchRun=0;
async function pageView(host){
  const job=++searchRun;
  const params=new URLSearchParams(location.search);
  const group=params.get('collection'),collection=['reports','acts'].includes(group)?group:'questions';
  const laws=collection==='acts', groups=element('div','collections');
  for(const [value,en,pj] of [['questions','Question pages','ਸਵਾਲਾਂ ਦੇ ਪੰਨੇ'],['reports','Entire reports','ਪੂਰੀਆਂ ਰਿਪੋਰਟਾਂ'],['acts','Acts since 2002','2002 ਤੋਂ ਕਾਨੂੰਨ']]){
    const a=browse({scope:'pages',collection:value,q:params.get('q')||''},say(en,pj));
    if(value===collection)a.setAttribute('aria-current','page');
    groups.append(a);
  }
  let library=docs;
  if(laws){
    try{
      const data=await (await fetch('/review/history.json')).json();
      library=(data.acts||[]).filter(a=>/^https:\/\/(prsindia\.org|www\.chitkara\.edu\.in)\//.test(a.url)).sort((a,b)=>b.year-a.year);
    }catch{host.append(element('p','',t('failure')));return;}
  }
  if(job!==searchRun)return;
  const h=element('h1','',laws?say('Search inside Acts','ਕਾਨੂੰਨਾਂ ਵਿੱਚ ਲੱਭੋ'):say('Search inside reports','ਰਿਪੋਰਟਾਂ ਵਿੱਚ ਲੱਭੋ'));
  const explain=element('p','scopeNote',say(
    'Enter Punjabi words or numbers. Results contain every word on the same PDF page, in any order. A page can contain several speakers, tables or another item of business. Check the original before attributing a statement.',
    'ਪੰਜਾਬੀ ਵਿੱਚ ਸ਼ਬਦ ਜਾਂ ਨੰਬਰ ਭਰੋ। ਸਾਰੇ ਸ਼ਬਦ ਇੱਕੋ ਪੰਨੇ ’ਤੇ ਕਿਸੇ ਵੀ ਕ੍ਰਮ ਵਿੱਚ ਹੋ ਸਕਦੇ ਹਨ। ਇੱਕ ਪੰਨੇ ’ਤੇ ਕਈ ਬੁਲਾਰੇ, ਸਾਰਣੀਆਂ ਜਾਂ ਹੋਰ ਕਾਰਵਾਈ ਹੋ ਸਕਦੀ ਹੈ। ਹਵਾਲਾ ਦੇਣ ਤੋਂ ਪਹਿਲਾਂ ਮੂਲ ਪੰਨਾ ਵੇਖੋ।'));
  document.title=h.textContent+' · Punjab Legislative';
  const form=element('form','pageForm'),term=element('input'),when=element('select'),go=element('button','primary',say('Search','ਖੋਜੋ'));
  term.type='search';term.maxLength=160;term.placeholder=say('Try ਪਾਣੀ, ਸੜਕ or 1662','ਪਾਣੀ, ਸੜਕ ਜਾਂ 1662 ਲੱਭੋ');term.setAttribute('aria-label',h.textContent);
  term.value=new URLSearchParams(location.search).get('q')||'';
  const options=laws?library.map(r=>String(r.year)):(collection==='questions'?available:library)
    .flatMap(r=>r.bulletins?r.bulletins.map(b=>b.sitting_date):[r.sitting_date]).sort().reverse();
  const dates=[...new Set(options)];
  when.append(new Option(laws?t('years'):say('All sittings','ਸਾਰੀਆਂ ਬੈਠਕਾਂ'),''),
    ...dates.map(d=>new Option(laws?d:dateText({sitting_date:d}),d)));
  when.setAttribute('aria-label',when.options[0].textContent);
  when.value=new URLSearchParams(location.search).get('on')||'';
  form.append(term,when,go);
  const picks=element('div','examples');
  const examples=laws?['infrastructure','education','water','agriculture','welfare']:['ਪਾਣੀ','ਹਸਪਤਾਲ','ਸੜਕ','ਕਿਸਾਨ','ਸਰਕਾਰੀ ਬੱਸ'];
  for(const word of examples){
    picks.append(button(word,()=>{term.value=word;run();}));
  }
  const meta=element('p','scopeNote'),status=element('h2','found'),matches=element('div','pageMatches');
  status.setAttribute('role','status');
  meta.textContent=say('Selected Question Hour pages and annexures. OCR can miss or misread words. Links open Punjab Vidhan Sabha reports on NeVA.','ਚੁਣੇ ਪੰਨੇ ਅਤੇ ਅੰਤਿਕਾਵਾਂ। ਮਸ਼ੀਨੀ ਪੜ੍ਹਤ ਵਿੱਚ ਸ਼ਬਦ ਗ਼ਲਤ ਜਾਂ ਗੁੰਮ ਹੋ ਸਕਦੇ ਹਨ। ਲਿੰਕ ਨੇਵਾ ਉੱਤੇ ਪੰਜਾਬ ਵਿਧਾਨ ਸਭਾ ਦੀਆਂ ਰਿਪੋਰਟਾਂ ਖੋਲ੍ਹਦੇ ਹਨ।');
  if(collection==='reports')meta.textContent=say('Dates filter daily bulletins within session reports. Clear the date to include the full session. OCR covers selected pages. Links open NeVA.','ਮਿਤੀ ਚੁਣਨ ਉੱਤੇ ਇਜਲਾਸ ਦੀ ਰਿਪੋਰਟ ਵਿੱਚੋਂ ਉਸ ਦਿਨ ਦਾ ਬੁਲੇਟਿਨ ਮਿਲੇਗਾ। ਪੂਰੇ ਇਜਲਾਸ ਲਈ ਮਿਤੀ ਹਟਾਓ। ਮਸ਼ੀਨੀ ਪੜ੍ਹਤ ਚੋਣਵੇਂ ਪੰਨਿਆਂ ਉੱਤੇ ਹੈ। ਲਿੰਕ ਨੇਵਾ ’ਤੇ ਖੁੱਲ੍ਹਣਗੇ।');
  if(laws){
    explain.textContent=say('Search the English wording of selected Acts by keyword or number. All search terms must occur on the same page. For legal use, check the Gazette and subsequent amendments.','ਚੁਣੇ ਕਾਨੂੰਨਾਂ ਵਿੱਚ ਅੰਗਰੇਜ਼ੀ ਸ਼ਬਦ ਜਾਂ ਨੰਬਰ ਲੱਭੋ। ਸਾਰੇ ਸ਼ਬਦ ਇੱਕੋ ਪੰਨੇ ’ਤੇ ਹੋਣੇ ਚਾਹੀਦੇ ਹਨ। ਕਾਨੂੰਨੀ ਵਰਤੋਂ ਲਈ ਗਜ਼ਟ ਤੇ ਸੋਧਾਂ ਵੇਖੋ।');
    term.placeholder=say('Try education, infrastructure or water','education, infrastructure ਜਾਂ water ਲੱਭੋ');
    meta.textContent=say('Selected editions from PRS Legislative Research and a university Gazette copy. Years follow the catalogue or Gazette. Scanned pages may have incomplete readings.','ਪੀ.ਆਰ.ਐੱਸ. ਅਤੇ ਯੂਨੀਵਰਸਿਟੀ ਦੀ ਗਜ਼ਟ ਕਾਪੀ ਵਿੱਚੋਂ ਚੁਣੇ ਦਸਤਾਵੇਜ਼। ਸਾਲ ਸੂਚੀ ਜਾਂ ਗਜ਼ਟ ਮੁਤਾਬਕ ਹੈ। ਸਕੈਨ ਦੀ ਪੜ੍ਹਤ ਅਧੂਰੀ ਹੋ ਸਕਦੀ ਹੈ।');
  }
  host.append(groups,h,explain,form,picks,status,meta,matches);
  let sequence=0;
  async function run(){
    const revision=++sequence, value=term.value.trim(),date=when.value;
    const url=new URL(location.href);
    for(const [k,v] of [['q',value],['on',date]]){if(v)url.searchParams.set(k,v);else url.searchParams.delete(k);}
    history.replaceState(null,'',url);
    matches.replaceChildren();status.textContent='…';
    try{
      const res=await fetch('/review/search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({collection,term:value})});
      if(!res.ok)throw Error();
      const rows=await res.json();
      if(job!==searchRun||sequence!==revision)return;
      let total=0,sittings=0;
      const index=new Map();
      for(const row of rows){
        if(!index.has(row.sha256))index.set(row.sha256,[]);
        index.get(row.sha256).push(row);
      }
      for(const d of library){
        const section=date&&d.bulletins?.find(b=>b.sitting_date===date);
        if(date&&!section&&(laws?String(d.year):d.sitting_date)!==date)continue;
        let found=index.get(d.sha256)||[];
        if(section)found=found.filter(f=>f.pdf_page>=section.pdf_page&&f.pdf_page<=section.last_pdf_page);
        if(!found.length)continue;
        total+=found.length;sittings++;
        const box=element('article','pageResult'),head=element('div'),nums=element('div','numbers');
        const title=laws?d.title:section?dateText(section):documentLabel(d);
        head.append(element('h3','',title),element('small','',(laws?d.year:t(d.edition))+' · '+found.length+' '+say(found.length===1?'page':'pages','ਪੰਨੇ')));
        if(!laws&&available.some(row=>row.source_id===d.id))head.append(browse({date:d.sitting_date},say('Look up questions →','ਇਸ ਬੈਠਕ ਦੇ ਸਵਾਲ →')));
        if(laws){
          const source=link(d.listing||d.url);source.textContent=d.listing?'PRS →':say('Gazette copy →','ਗਜ਼ਟ →');head.append(source);
          box.classList.add('law');
        }
        for(const f of found){
          const a=link(d.url+'#page='+f.pdf_page);
          a.textContent=String(f.pdf_page);
          a.title=title+' · '+t('pdf')+' '+f.pdf_page;a.setAttribute('aria-label',a.title);
          nums.append(a);
        }
        box.append(head,nums);matches.append(box);
      }
      status.textContent=total+' '+say(total===1?'PDF page':'PDF pages','ਪੀਡੀਐਫ਼ ਪੰਨੇ')+'  ·  '+sittings+' '+(collection!=='questions'?say(sittings===1?'document':'documents','ਦਸਤਾਵੇਜ਼'):say(sittings===1?'sitting':'sittings','ਬੈਠਕਾਂ'));
      if(!total)matches.append(element('p','empty',say('No matches here. Try one word or another spelling.','ਕੋਈ ਮੇਲ ਨਹੀਂ ਮਿਲਿਆ। ਇੱਕ ਸ਼ਬਦ ਜਾਂ ਹੋਰ ਸ਼ਬਦ ਜੋੜ ਵਰਤੋ।')));
    }catch{if(sequence===revision&&job===searchRun)status.textContent=t('failure');}
  }
  form.onsubmit=e=>{e.preventDefault();run();};when.onchange=run;
  term.addEventListener('search',()=>{if(!term.value)run();});
  run();
}
function collectionView(host){
  host.append(element('h1','',say('Browse by topic','ਵਿਸ਼ੇ ਅਨੁਸਾਰ ਵੇਖੋ')),
    element('p','scopeNote',say('Counts describe this selection only. Topics are draft labels. A repeated entry can appear on several dates.','ਗਿਣਤੀ ਇਸ ਸੰਗ੍ਰਹਿ ਦੀ ਹੈ। ਵਿਸ਼ੇ ਮੁੱਢਲੇ ਹਨ। ਇੱਕ ਸਵਾਲ ਦਾ ਹਵਾਲਾ ਕਈ ਮਿਤੀਆਂ ਉੱਤੇ ਹੋ ਸਕਦਾ ਹੈ।')));
  const schemes=schemeOptions();
  if(schemes.length){
    const cloud=element('div','topicTags');
    for(const tag of schemes)cloud.append(browse({scheme:tag.label[0]},tag.label[pa]+' · '+tag.ids.size));
    host.append(element('h2','',say('Schemes & programmes','ਸਕੀਮਾਂ ਅਤੇ ਪ੍ਰੋਗਰਾਮ')),
      element('p','scopeNote',say('Selected mentions in a question or opening reply. Each tag links to dated entries with a source page. Untagged records may also refer to a scheme.',
        'ਸਵਾਲ ਜਾਂ ਮੁੱਢਲੇ ਜਵਾਬ ਵਿੱਚ ਚੁਣੇ ਹਵਾਲੇ। ਹਰ ਟੈਗ ਤੋਂ ਮਿਤੀ ਅਤੇ ਸਰੋਤ ਪੰਨਾ ਵੇਖੋ। ਹੋਰ ਰਿਕਾਰਡਾਂ ਵਿੱਚ ਵੀ ਸਕੀਮ ਦਾ ਜ਼ਿਕਰ ਹੋ ਸਕਦਾ ਹੈ।')),
      cloud,element('h2','',t('topics')));
  }
  const group=element('div','topicGrid');
  for(const [name,labels] of Object.entries(categories)){
    const found=available.filter(v=>v.category===name);
    if(!found.length)continue;
    const a=browse({category:name},'','topicCard');
    a.append(element('h2','',labels[pa]),element('strong','',found.length));
    const meter=element('meter');meter.max=available.length;meter.value=found.length;meter.setAttribute('aria-label',labels[pa]);
    a.append(meter,element('span','',new Set(found.map(r=>r.sitting_date)).size+say(' sittings',' ਬੈਠਕਾਂ')+'  →'));
    group.append(a);
  }
  host.append(group);
  const filters=element('div','topicTags');
  for(const [key,label] of [...new Map(available.filter(r=>r.portfolio).map(r=>[r.portfolio[0],r.portfolio[pa]]))].sort((a,b)=>a[1].localeCompare(b[1]))){
    filters.append(browse({portfolio:key},label));
  }
  host.append(element('h2','',say('Portfolios','ਵਿਭਾਗ')),filters);
}
function researchView(){
  const sub=Boolean(detailId||scope==='pages'||scope==='topics'||scope==='coverage');
  if(!$('workTabs')){
    const tabs=element('div','workTabs'),host=element('section'),figs=element('div');
    tabs.id='workTabs';host.id='workView';figs.id='figures';
    $('explore').prepend(tabs);
    $('mode').after(host);
    $('relations').after(figs);
  }
  const tabs=$('workTabs'),host=$('workView');
  tabs.replaceChildren();host.replaceChildren();
  for(const [key,en,pj] of [['','Question index','ਸਵਾਲ ਸੂਚੀ'],['pages','Search PDF pages','ਪੰਨੇ ਲੱਭੋ'],['topics','Topics & portfolios','ਵਿਸ਼ੇ ਅਤੇ ਵਿਭਾਗ'],['coverage','Coverage','ਦਾਇਰਾ']]){
    const a=browse(key?{scope:key}:{},say(en,pj));
    if(key===(scope||'')&&!detailId)a.setAttribute('aria-current','page');
    tabs.append(a);
  }
  if(document.body.dataset.localReader){
    const local=element('a','',say('Search your PDFs','ਆਪਣੀਆਂ ਫਾਈਲਾਂ ਲੱਭੋ'));
    local.href='/review/local/'+(pa?'?lang=pa':'');tabs.append(local);
  }
  if(sub){
    for(const child of $('explore').children)child.hidden=![tabs,host,$('mode')].includes(child);
    if(detailId)recordDetail(available.find(x=>x.id===detailId),host);
    else if(scope==='pages')pageView(host);
    else if(scope==='coverage')coverageView(host);
    else collectionView(host);
    return true;
  }
  $('relations').hidden=false;
  raiseSelect('edition',[['','All editions','ਸਾਰੇ ਅੰਕ'],['official_report','Official report','ਸਰਕਾਰੀ ਰਿਪੋਰਟ'],['unedited','Unedited','ਬਿਨਾਂ ਸੰਪਾਦਨ']]);
  raiseSelect('stage',[['','All entries','ਸਾਰੇ ਹਵਾਲੇ'],['reply','Possible reply','ਸੰਭਾਵੀ ਜਵਾਬ'],['ref','Reference only','ਸਿਰਫ਼ ਹਵਾਲਾ'],
    ['annex','Annexure','ਅੰਤਿਕਾ'],['notes','With research note','ਸਾਰ ਵਾਲੇ'],['again','Repeated numbers','ਦੁਹਰਾਏ ਨੰਬਰ'],['saved','Saved here','ਇੱਥੇ ਸੰਭਾਲੇ']]);
  filterSetup();
  $('intro').textContent=say('Explore selected sittings by subject, member or number. Open a title for its source pages, research notes and related dates.','ਵਿਸ਼ਾ, ਮੈਂਬਰ ਜਾਂ ਨੰਬਰ ਲੱਭੋ। ਮੂਲ ਪੰਨੇ, ਸਾਰ ਅਤੇ ਹੋਰ ਮਿਤੀਆਂ ਲਈ ਸਿਰਲੇਖ ਖੋਲ੍ਹੋ।');
  return false;
}

let ledgerRequest;
async function coverageView(host){
  const page=element('div','coverage');
  host.append(page);
  const heading=say('Question coverage','ਸਵਾਲਾਂ ਦਾ ਦਾਇਰਾ');
  document.title=heading+' · Punjab Legislative';
  page.append(element('div','kicker',say('16th Assembly · 2022 onwards','16ਵੀਂ ਵਿਧਾਨ ਸਭਾ · 2022 ਤੋਂ')),
    element('h1','',heading),
    element('p','scopeNote',say('Compare indexed dates with available session figures. Missing files and unchecked days do not indicate zero questions. Earlier assemblies are outside this question index.',
      'ਸੂਚੀ ਦੀਆਂ ਮਿਤੀਆਂ ਦੀ ਤੁਲਨਾ ਇਜਲਾਸ ਦੇ ਉਪਲਬਧ ਅੰਕੜਿਆਂ ਨਾਲ ਕਰੋ। ਫਾਈਲਾਂ ਜਾਂ ਜਾਂਚ ਦੀ ਘਾਟ ਦਾ ਮਤਲਬ ਸਿਫ਼ਰ ਸਵਾਲ ਨਹੀਂ। ਪਹਿਲੀਆਂ ਵਿਧਾਨ ਸਭਾਵਾਂ ਇਸ ਸੂਚੀ ਵਿੱਚ ਸ਼ਾਮਲ ਨਹੀਂ।')));
  const group=element('div','collections');
  const download=element('a','',say('Download coverage CSV','ਦਾਇਰੇ ਦੀ ਸੀਐੱਸਵੀ ਲਓ'));
  download.href='/review/coverage.csv';
  const historyLink=element('a','',say('Earlier years →','ਪਹਿਲੇ ਸਾਲ →'));
  historyLink.href='archive.html?tab=yearsTab'+(pa?'&lang=pa':'');
  group.append(download,historyLink);page.append(group);
  try{
    ledgerRequest??=fetch('/review/coverage.json').then(r=>{if(!r.ok)throw Error();return r.json();});
    const entries=await ledgerRequest;
    if(!page.isConnected)return;
    const n=entries.some(s=>String(s.session)===lookupParams.get('session'))?lookupParams.get('session'):'12';
    for(const s of entries){
      const card=element('details','ledger'),summary=element('summary');
      card.open=String(s.session)===n;
      const total=k=>s.days.reduce((v,d)=>v+d[k],0);
      const count=total('starred')+total('unstarred');
      summary.append(element('strong','',t('session')+' '+s.session+' · '+s.year),
        element('span','',count?count+say(' entries',' ਹਵਾਲੇ'):say('No indexed questions','ਸਵਾਲ ਸੂਚੀ ਵਿੱਚ ਨਹੀਂ')));
      card.append(summary);
      const body=element('div','ledgerBody');
      if(count){
        const stats=element('div','ledgerStats');
        for(const [label,val] of [[t('starred'),total('starred')],[t('unstarred'),total('unstarred')],
          [say('Distinct type + number pairs','ਵੱਖਰੇ ਕਿਸਮ ਤੇ ਨੰਬਰ ਦੇ ਜੋੜੇ'),s.distinct],
          [say('Possible reply links','ਸੰਭਾਵੀ ਜਵਾਬ ਦੇ ਲਿੰਕ'),total('links')]]){
          const tile=element('div');tile.append(element('b','',val),element('span','',label));stats.append(tile);
        }
        body.append(stats);
        const navigation=element('div','topicTags');
        navigation.append(browse({session:s.session},say('Browse entries →','ਹਵਾਲੇ ਵੇਖੋ →')));
        if(s.distinct<count)navigation.append(browse({session:s.session,stage:'again'},say('Check repeated numbers →','ਦੁਹਰਾਏ ਨੰਬਰ ਵੇਖੋ →')));
        body.append(navigation);
      }
      if(s.url?.startsWith('https://prsindia.org/')){
        const p=element('p','bench');
        const a=link(s.url);a.textContent=say('PRS session figures','ਪੀ.ਆਰ.ਐੱਸ. ਇਜਲਾਸ ਅੰਕੜੇ');
        p.append(a,' · '+say('Accepted starred ','ਪ੍ਰਵਾਨਿਤ ਤਾਰੇ ਵਾਲੇ ')+(s.accepted_starred??'—')+
          ' · '+say('Accepted unstarred ','ਪ੍ਰਵਾਨਿਤ ਬਿਨਾਂ ਤਾਰੇ ਵਾਲੇ ')+(s.accepted_unstarred??'—')+
          ' · '+say('Oral answers ','ਜ਼ੁਬਾਨੀ ਜਵਾਬ ')+(s.oral??'—'));
        p.append(element('small','',say('Admission, listing and oral reply are separate stages. A dash means no figure is available here.',
          'ਪ੍ਰਵਾਨਗੀ, ਸੂਚੀ ਅਤੇ ਜ਼ੁਬਾਨੀ ਜਵਾਬ ਵੱਖਰੇ ਪੜਾਅ ਹਨ। ਡੈਸ਼ ਦਾ ਮਤਲਬ ਇੱਥੇ ਅੰਕੜਾ ਉਪਲਬਧ ਨਹੀਂ।')));
        body.append(p);
      }
      if(!s.days.length)body.append(element('p','scopeNote',say('No sitting document in this register yet.','ਇਸ ਸੂਚੀ ਵਿੱਚ ਹਾਲੇ ਬੈਠਕ ਦਾ ਦਸਤਾਵੇਜ਼ ਨਹੀਂ।')));
      for(const d of s.days){
        const line=element('div','dayEvidence'+(d.scheduled?' scheduled':''));
        const label=dateText({sitting_date:d.day}),indexed=d.starred+d.unstarred;
        line.append(indexed?browse({day:d.day},label):element('strong','',label));
        const note=indexed?indexed+say(' entries',' ਹਵਾਲੇ')+' · '+d.references+say(' references only',' ਸਿਰਫ਼ ਹਵਾਲੇ'):
          d.scheduled?say('Scheduled · report needed','ਮਿਥੀ ਮਿਤੀ · ਰਿਪੋਰਟ ਲੋੜੀਂਦੀ'):say('Documents only','ਸਿਰਫ਼ ਦਸਤਾਵੇਜ਼');
        line.append(element('span','',note));
        const links=element('div');
        for(const src of d.scheduled?[d.scheduled]:d.evidence){
          const source=docs.find(doc=>doc.id===src.id);
          const a=link(source.url+'#page='+src.page);
          a.textContent=(d.scheduled?say('Prior sitting','ਪਿਛਲੀ ਬੈਠਕ'):t(src.edition))+' · '+t('pdf')+' '+src.page;
          links.append(a);
        }
        line.append(links);body.append(line);
      }
      card.append(body);page.append(card);
    }
  }catch{ledgerRequest=null;page.append(element('p','empty',t('failure')));}
}
