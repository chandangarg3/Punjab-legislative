import {loadReturns,loadProfiles,handbook,electionSource,years} from './elections.mjs';

const say=(en,pj)=>pa?pj:en;
const initial=new URLSearchParams(location.hash.slice(1));
const state={q:(initial.get('q')||'').slice(0,100),year:initial.get('year')||'',
  party:initial.get('party')||'',kind:initial.get('kind')==='by'?'by':'general',
  seat:/^[34]-[1-9]\d{0,2}$/.test(initial.get('seat'))?initial.get('seat'):''};
const codes={AAAP:'AAP',INC:'INC',SAD:'SAD',BJP:'BJP',BSP:'BSP',IND:'Independent',CPI:'CPI',LIP:'LIP'};
const partyName=code=>code==='IND'?say('Independent','ਆਜ਼ਾਦ'):codes[code]||code;
const title=v=>v.toUpperCase()===v?v.toLowerCase().replace(/\b[a-z]/g,x=>x.toUpperCase()):v;
const key=r=>r.delim+'-'+r.seat;
const numbers=new Intl.NumberFormat('en-IN');
let rows=[],pages,loading=false,loadingBook=false,page=1,problem=false,bookProblem=false;
const limit=12;
const label=(id,en,pj)=>{$(id).textContent=say(en,pj);};
const firstYears=[...years].reverse();
function choose(id,options,value){
  const node=$(id);
  node.replaceChildren(...options.map(([v,text])=>new Option(text,v)));
  node.value=value;
  if(node.selectedIndex<0)node.selectedIndex=0;
  return node.value;
}
function paint(){
  commonLabels();
  document.title=t('directory')+' · Punjab Legislative';
  label('era','Punjab Vidhan Sabha · Elections since 2002','ਪੰਜਾਬ ਵਿਧਾਨ ਸਭਾ · 2002 ਤੋਂ ਚੋਣਾਂ');
  label('memberTitle','Members & constituencies','ਮੈਂਬਰ ਅਤੇ ਹਲਕੇ');
  label('memberLead','Look up election winners, follow a constituency across elections and open the Assembly’s 2022 member profiles.',
    'ਚੋਣਾਂ ਦੇ ਜੇਤੂ ਲੱਭੋ, ਇੱਕ ਹਲਕੇ ਦੇ ਵੱਖ-ਵੱਖ ਚੋਣ ਨਤੀਜੇ ਵੇਖੋ ਅਤੇ 2022 ਦੀ ਮੈਂਬਰ ਜਾਣਕਾਰੀ ਖੋਲ੍ਹੋ।');
  label('loadTitle','Explore election results','ਚੋਣ ਨਤੀਜੇ ਵੇਖੋ');
  label('loadNote','Choose a year or load all five elections. Your browser reads a 0.4 MB file directly from TCPD’s Lok Dhaba archive for non-commercial research.',
    'ਇੱਕ ਸਾਲ ਜਾਂ ਸਾਰੀਆਂ ਪੰਜ ਚੋਣਾਂ ਚੁਣੋ। ਬ੍ਰਾਊਜ਼ਰ ਗ਼ੈਰ-ਵਪਾਰਕ ਖੋਜ ਲਈ TCPD ਦੇ ਲੋਕ ਢਾਬਾ ਪੁਰਾਲੇਖ ਤੋਂ 0.4 MB ਦੀ ਫ਼ਾਈਲ ਪੜ੍ਹਦਾ ਹੈ।');
  $('loadPoll').textContent=loading?say('Reading results…','ਨਤੀਜੇ ਪੜ੍ਹ ਰਹੇ ਹਾਂ…'):
    state.seat||state.q||state.party||state.year||state.kind==='by'?say('Load selected results','ਚੁਣੇ ਨਤੀਜੇ ਖੋਲ੍ਹੋ'):say('Load election results','ਚੋਣ ਨਤੀਜੇ ਖੋਲ੍ਹੋ');
  $('loadPoll').disabled=loading;
  const selected=[state.q,state.year,state.kind==='by'?say('By-elections','ਜ਼ਿਮਨੀ ਚੋਣਾਂ'):'',state.seat?say('Seat ','ਸੀਟ ')+state.seat.split('-')[1]:'',state.party].filter(Boolean);
  $('selection').textContent=selected.join(' · ');
  $('firstYears').replaceChildren(...firstYears.map(y=>{
    const b=button(String(y),()=>{reset();state.year=String(y);load();});
    b.append(element('small','',t('term')+' '+(years.indexOf(y)+12)),icon('right'));
    b.disabled=loading;
    return b;
  }));
  label('profiles','2022 Assembly handbook','2022 ਵਿਧਾਨ ਸਭਾ ਪੁਸਤਿਕਾ');
  label('profileNote','The handbook covers the 16th Assembly at the time of publication. Use the profile links to check the original.',
    'ਪੁਸਤਿਕਾ ਛਪਣ ਵੇਲੇ ਦੀ 16ਵੀਂ ਵਿਧਾਨ ਸਭਾ ਬਾਰੇ ਹੈ। ਮੂਲ ਜਾਣਕਾਰੀ ਲਈ ਪ੍ਰੋਫ਼ਾਈਲ ਦੇ ਲਿੰਕ ਵੇਖੋ।');
  $('bookSource').href=handbook;
  label('bookSource','Open original PDF on NeVA','NeVA ਉੱਤੇ ਮੂਲ PDF ਖੋਲ੍ਹੋ');
  $('bookSource').append(icon('external'));
  $('pollSource').href=electionSource;
  label('pollSource','View TCPD’s Punjab source file','TCPD ਦੀ ਪੰਜਾਬ ਫ਼ਾਈਲ ਵੇਖੋ');
  $('pollSource').append(icon('external'));
  label('why','How to compare seats','ਹਲਕਿਆਂ ਦੀ ਤੁਲਨਾ');
  label('yearNote','Constituency boundaries changed between 2007 and 2012. Seat histories stay within the same boundary period. A party label describes the election result.',
    '2007 ਅਤੇ 2012 ਵਿਚਕਾਰ ਹੱਦਬੰਦੀ ਬਦਲੀ ਸੀ। ਇੱਕ ਹਲਕੇ ਦਾ ਇਤਿਹਾਸ ਉਸੇ ਹੱਦਬੰਦੀ ਤੱਕ ਸੀਮਤ ਹੈ। ਪਾਰਟੀ ਦਾ ਨਾਮ ਚੋਣ ਵੇਲੇ ਦਾ ਹੈ।');
  label('gapNote','The June 2023 file omits Beas in the 2007 general election. By-elections are listed separately. Later changes in membership may be missing.',
    'ਜੂਨ 2023 ਦੀ ਫ਼ਾਈਲ ਵਿੱਚ 2007 ਦੀ ਆਮ ਚੋਣ ਲਈ ਬਿਆਸ ਦਾ ਨਤੀਜਾ ਨਹੀਂ ਹੈ। ਜ਼ਿਮਨੀ ਚੋਣਾਂ ਵੱਖਰੀਆਂ ਹਨ। ਬਾਅਦ ਦੀਆਂ ਤਬਦੀਲੀਆਂ ਰਹਿ ਸਕਦੀਆਂ ਹਨ।');
  const gap=link('https://in.rediff.com/news/report/punpoll/20070314.htm');
  gap.textContent=say('Beas poll coverage · Rediff','ਬਿਆਸ ਦੀ ਚੋਣ ਬਾਰੇ · Rediff');
  gap.append(icon('external'));
  $('gapNote').append(' ',gap);
  $('roster').hidden=!rows.length;
  $('acquire').hidden=!!rows.length;
  $('pollStatus').textContent=problem?say('Could not load or check the original election file. Retry in a current browser or open the source below.',
    'ਚੋਣ ਫ਼ਾਈਲ ਲੋਡ ਜਾਂ ਜਾਂਚੀ ਨਹੀਂ ਜਾ ਸਕੀ। ਨਵੇਂ ਬ੍ਰਾਊਜ਼ਰ ਵਿੱਚ ਮੁੜ ਕੋਸ਼ਿਸ਼ ਕਰੋ ਜਾਂ ਹੇਠਾਂ ਸਰੋਤ ਖੋਲ੍ਹੋ।'):'';
  $('loadBook').hidden=!rows.length||!!pages;
  $('loadBook').disabled=loadingBook;
  label('loadBook','Find profile pages · 10.6 MB','ਪ੍ਰੋਫ਼ਾਈਲ ਪੰਨੇ ਲੱਭੋ · 10.6 MB');
  if(pages)label('profileStatus','117 profile links ready','117 ਪ੍ਰੋਫ਼ਾਈਲ ਲਿੰਕ ਤਿਆਰ ਹਨ');
  else if(bookProblem)label('profileStatus','Check failed. Open the handbook directly or try again.','ਜਾਂਚ ਅਸਫ਼ਲ। ਮੂਲ ਪੁਸਤਿਕਾ ਖੋਲ੍ਹੋ ਜਾਂ ਮੁੜ ਕੋਸ਼ਿਸ਼ ਕਰੋ।');
  if(!rows.length)return;
  $('term').value=state.q;
  $('term').placeholder=say('Member, constituency or seat number','ਮੈਂਬਰ, ਹਲਕਾ ਜਾਂ ਸੀਟ ਨੰਬਰ');
  $('term').setAttribute('aria-label',$('term').placeholder);
  $('electionKind').setAttribute('aria-label',say('Election type','ਚੋਣ ਦੀ ਕਿਸਮ'));
  $('electionYear').setAttribute('aria-label',t('years'));
  $('affiliation').setAttribute('aria-label',say('Party at election','ਚੋਣ ਵੇਲੇ ਪਾਰਟੀ'));
  choose('electionKind',[['general',say('General elections','ਆਮ ਚੋਣਾਂ')],['by',say('By-elections','ਜ਼ਿਮਨੀ ਚੋਣਾਂ')]],state.kind);
  const source=rows.filter(r=>r.poll===Number(state.kind==='by'));
  const available=[...new Set(source.map(r=>r.year))].sort((a,b)=>b-a);
  state.year=choose('electionYear',[['',t('years')],...available.map(y=>[y,y])],state.year);
  state.party=choose('affiliation',[['',say('All parties','ਸਾਰੀਆਂ ਪਾਰਟੀਆਂ')],
    ...[...new Set(source.map(r=>r.party))].sort().map(p=>[p,partyName(p)])],state.party);
  label('copyMember','Copy search','ਖੋਜ ਲਿੰਕ ਕਾਪੀ ਕਰੋ');
  show();
}
function reset(){
  Object.assign(state,{q:'',year:'',party:'',seat:'',kind:'general'});page=1;
}
async function load(){
  if(loading)return;
  loading=true;problem=false;paint();
  try{rows=await loadReturns(AbortSignal.timeout(30000));}
  catch{problem=true;}
  finally{loading=false;paint();}
}
async function profiles(){
  if(loadingBook||pages)return;
  loadingBook=true;bookProblem=false;
  label('profileStatus','Reading handbook…','ਪੁਸਤਿਕਾ ਪੜ੍ਹ ਰਹੇ ਹਾਂ…');
  paint();
  try{
    pages=await loadProfiles(AbortSignal.timeout(90000),(n,total)=>{
      $('profileStatus').textContent=say('Checking pages','ਪੰਨੇ ਜਾਂਚ ਰਹੇ ਹਾਂ')+' · '+n+' / '+total;
      $('caveat').textContent=$('profileStatus').textContent;
    });
  }catch{bookProblem=true;}
  finally{loadingBook=false;paint();}
}
function filtered(){
  const tokens=state.q.toLowerCase().replace(/[੦-੯]/gu,c=>String(c.charCodeAt(0)-0xa66)).trim().split(/\s+/);
  return rows.filter(r=>r.poll===Number(state.kind==='by')&&(!state.party||state.party===r.party)&&
    (!state.seat||state.seat===key(r))&&tokens.every(w=>/^\d+$/.test(w)?String(r.seat)===w:
      (r.name+' '+r.place).toLowerCase().includes(w)));
}
function entry(r){
  const row=element('article','elect');
  const id=element('div','elect-id');
  id.append(element('strong','',String(r.year)),element('span','',t('term')+' '+r.term));
  const left=element('div','elect-main');
  left.append(element('h3','',title(r.name)),element('p','',title(r.place)+' · '+say('Seat ','ਸੀਟ ')+r.seat+' · '+partyName(r.party)));
  const actions=element('div','elect-actions');
  if(!state.seat)actions.append(button(say('Seat history','ਹਲਕੇ ਦਾ ਇਤਿਹਾਸ'),()=>{
    reset();state.seat=key(r);paint();$('roster').scrollIntoView();
  }));
  if(r.year===2022){
    const a=element('a','',say('Find question headings','ਸਵਾਲਾਂ ਦੇ ਸਿਰਲੇਖ ਲੱਭੋ'));
    a.href='questions.html'+(pa?'?lang=pa':'')+'#seat='+r.seat;
    actions.append(a);
    if(pages){
      const profile=link(handbook+'#page='+pages.get(r.seat));
      profile.textContent=say('Profile','ਪ੍ਰੋਫ਼ਾਈਲ')+' · '+t('pdf')+' '+pages.get(r.seat)+'';
      profile.append(icon('external'));actions.append(profile);
    }else{
      const b=button(say('Locate profiles · 10.6 MB','ਪ੍ਰੋਫ਼ਾਈਲਾਂ ਲੱਭੋ · 10.6 MB'),profiles);
      b.disabled=loadingBook;actions.append(b);
    }
  }
  left.append(actions);
  const result=element('div','elect-result');
  result.append(element('strong','',numbers.format(r.votes)+say(' votes',' ਵੋਟਾਂ')),
    element('span','',r.share.toFixed(2)+'% · '+say('Margin ','ਫ਼ਰਕ ')+numbers.format(r.margin)));
  row.append(id,left,result);
  return row;
}
function show(){
  const source=filtered();
  const hits=source.filter(r=>!state.year||String(r.year)===state.year);
  const focus=$('focusSeat');focus.hidden=!state.seat;focus.replaceChildren();
  if(state.seat){
    const r=rows.find(r=>key(r)===state.seat);
    focus.append(element('strong','',r?title(r.place)+' · '+r.seat+' · '+(r.delim===3?'2002–2007':'2012–2022'):say('Unknown seat','ਅਣਪਛਾਤੀ ਸੀਟ')),
      button(say('All constituencies','ਸਾਰੇ ਹਲਕੇ'),()=>{state.seat='';page=1;paint();},'x'));
  }
  const stats=$('memberStats');stats.replaceChildren();
  for(const o of [...$('electionYear').options].slice(1)){
    const n=source.filter(r=>String(r.year)===o.value).length;
    const b=button(o.value,()=>{state.year=state.year===o.value?'':o.value;page=1;paint();});
    b.setAttribute('aria-pressed',String(state.year===o.value));
    b.append(element('span','',String(n)));
    stats.append(b);
  }
  $('memberCount').textContent=numbers.format(hits.length)+' '+(hits.length===1?
    (state.kind==='by'?say('by-election result','ਜ਼ਿਮਨੀ ਚੋਣ ਨਤੀਜਾ'):say('general election result','ਆਮ ਚੋਣ ਨਤੀਜਾ')):
    state.kind==='by'?say('by-election results','ਜ਼ਿਮਨੀ ਚੋਣ ਨਤੀਜੇ'):say('general election results','ਆਮ ਚੋਣ ਨਤੀਜੇ'));
  const gap=state.kind==='general'&&(!state.year||state.year==='2007')?say(' The 2007 file lacks Beas.',' 2007 ਵਿੱਚ ਬਿਆਸ ਦਾ ਨਤੀਜਾ ਨਹੀਂ ਹੈ।'):'';
  $('caveat').textContent=say('Counts refer to results. One person can appear in several elections.','ਗਿਣਤੀ ਚੋਣ ਨਤੀਜਿਆਂ ਦੀ ਹੈ। ਇੱਕ ਵਿਅਕਤੀ ਕਈ ਚੋਣਾਂ ਵਿੱਚ ਹੋ ਸਕਦਾ ਹੈ।')+gap;
  if(loadingBook||bookProblem)$('caveat').textContent+=' '+$('profileStatus').textContent;
  const list=$('memberRows');
  const total=Math.max(1,Math.ceil(hits.length/limit));
  page=Math.min(total,page);
  list.replaceChildren(...hits.slice((page-1)*limit,page*limit).map(entry));
  if(!hits.length)list.append(element('p','empty',say('No results in this selection. Try another election type or spelling.','ਕੋਈ ਨਤੀਜਾ ਨਹੀਂ। ਹੋਰ ਚੋਣ ਕਿਸਮ ਜਾਂ ਹਿੱਜੇ ਅਜ਼ਮਾਓ।')));
  const pager=$('memberPager');pager.replaceChildren();
  if(total>1){
    const move=step=>{page+=step;show();$('memberHeading').scrollIntoView();};
    const prev=button(say('Previous','ਪਿਛਲਾ'),()=>move(-1)),next=button(say('Next','ਅੱਗੇ'),()=>move(1));
    prev.disabled=page===1;next.disabled=page===total;
    pager.append(prev,page+' / '+total,next);
  }
}
$('loadPoll').onclick=load;
$('loadBook').onclick=profiles;
$('language').onclick=()=>{pa=1-pa;paint();};
$('allSeats').onclick=()=>{reset();paint();};
$('term').oninput=e=>{state.q=e.target.value;page=1;show();};
for(const [id,k] of [['electionYear','year'],['electionKind','kind'],['affiliation','party']]){
  $(id).onchange=e=>{
    state[k]=e.target.value;
    if(k==='kind'){state.year='';state.party='';}
    page=1;paint();
  };
}
$('copyMember').onclick=async()=>{
  const url=new URL(location.href);
  url.hash=new URLSearchParams(Object.entries(state).filter(([,v])=>v)).toString();
  try{await navigator.clipboard.writeText(url.href);label('copyMember','Copied','ਕਾਪੀ ਹੋਇਆ');}
  catch{window.prompt(say('Copy search','ਖੋਜ ਲਿੰਕ ਕਾਪੀ ਕਰੋ'),url.href);}
};
paint();
