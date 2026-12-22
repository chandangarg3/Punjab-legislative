import {address} from './portfolios.mjs';
export {portfolios} from './portfolios.mjs';
// This module contains extraction rules, not records. Run only on a matching
// edition in the reader's tab. All page numbers below are one-based PDF pages.
const stop=/^(?:MATTERS RAISED DURING ZERO HOUR|FELICITATING ALL WOMEN|ANNOUNCEMENT BY THE SECRETARY)/;
const heading=/^([*\uf02a]?)\s*(\d{3,4})\s*([.H]?)\s*(?=(?:1[.]\s*)?[\u0a00-\u0a7f])/u;
const reference=/^[\u0a00-\u0a7f ]{1,44}(?:ਸ਼|ਸ਼)੍?[ਨਿ]\s+[ਨਿ][\u0a00-\u0a7f.: ]{1,12}[*\uf02a]?(\d{3,4})[*\uf02a]?$/u;
const speaker=/^[\u0a00-\u0a7f][^:]{1,100}:/u;
const reply=/^(?:ਸਰਦ|ਸਰ ਾ|ਸ਼|ਡਾਕ|ਿਾਕ|ਸਥਾ|ਥਦ|ਵਦ|ਵਿੱ|ਖੇਤ|ਸਵੱ|ਸਰੀ|ਸ਼|ਸਦ|ਸੰ ਸ|ਜਵਾਬ:|ਸ੍)/u;
const sep=/^[-_–—]{3,}/;

export function pageLines(items,p){
  const groups=[];
  for(const {str,transform,width} of items){
    if(!str?.trim())continue;
    const [x,y]=transform.slice(4).map(v=>Number(v.toFixed(1)));
    let group=groups.find(g=>Math.abs(g.y-y)<3.3);
    if(!group){group={y,list:[]};groups.push(group);}
    group.list.push({str,x,width:Number(width.toFixed(1))});
  }
  return groups.sort((a,b)=>b.y-a.y).map(g=>{
    let end=0,text='';
    for(const {str,x,width} of g.list.sort((a,b)=>a.x-b.x)){
      if(end && x-end>1.6)text+=' ';
      text+=str;
      end=x+width;
    }
    return {p,x:g.list[0].x,t:text.trim().replace(/\s+/gu,' ')};
  });
}
export const endsBusiness=lines=>lines.some(l=>stop.test(l.t));

function extract(lines,doc,annex){
  const rows=[];
  let active=false,ended=false,type='starred',row=null,phase='',prev=[];
  const close=()=>{phase='';row=null;prev=[];};
  for(const {p,x,t} of lines){
    if(stop.test(t)){ended=true;break;}
    if(/^UNSTARRED QUESTIONS? AND ANSWER/.test(t)){
      close();type='unstarred';active=true;continue;
    }
    if(/^STARRED QUESTIONS? AND ANSWER/.test(t)){active=true;prev=[];continue;}
    if(!active||!t||/Punjab Vidhan Sabha|PUNJAB VIDHAN SABHA|Unedited Version|^\d+$|^For (?:Un)?[Ss]tarred Question/.test(t))continue;
    const m=heading.exec(t),ref=reference.exec(t);
    if(ref||(m&&(m[1]||m[3]))){
      const number=ref?ref[1]:m[2];
      const title=ref?'':prev.slice(-2).filter(l=>l.x>80&&!/[।:?!]/.test(l.t)&&/[\u0a00-\u0a7f]/.test(l.t)).map(l=>l.t).join(' ');
      const head=ref?'':t.slice(m[0].length);
      const who=head.split(':')[0].trim();
      row={doc,number,type,p,ref:!!ref,annex,title,asker:head.includes(':')&&who.length<=75?who:'',
           question:ref?[]:[{p,t:head}],answer:[],replyPage:null};
      rows.push(row);
      phase=ref?'':'question';prev=[];continue;
    }
    if(t==='*'||t==='\uf02a')continue;
    prev.push({x,t});if(prev.length>2)prev.shift();
    if(!phase)continue;
    if(phase==='question'&&/^\d[.]\s*[^:]{2,64}:/.test(t))row.asker+=' '+t.split(':')[0];
    if(phase==='question'&&speaker.test(t)&&reply.test(t)&&!t.includes('ਮਾਈਕ ਤੋਂ')){
      row.replyPage=p;
      phase='answer';
    }else if(phase==='answer'&&(speaker.test(t)||sep.test(t)||/^WRITTEN ANSWER/.test(t))){
      phase='';
    }
    if(phase&&!sep.test(t))row[phase].push({p,t});
  }
  if(!rows.length||(!annex&&!ended))throw Error('Question section incomplete');
  return rows;
}

export function indexReport(doc,pages){
  const rows=extract(pages.main,doc,false);
  const key=r=>r.type+'-'+r.number;
  const result=new Map(rows.map(r=>[key(r),r]));
  if(result.size!==rows.length)throw Error('Ambiguous numbering');
  if(pages.annex?.length){
    for(const r of extract(pages.annex,doc,true)){
      const prior=result.get(key(r));
      if(!prior?.ref||r.ref)throw Error('Unmatched annexure');
      r.earlier=prior.p;
      result.set(key(r),r);
    }
  }
  return [...result.values()];
}

// A browser reads only the registered edition. No report, query, or extracted text
// is sent to the site or written to browser storage by this tool.
export async function digest(buffer){
  const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',buffer));
  return Array.from(bytes,v=>v.toString(16).padStart(2,'0')).join('');
}
export async function readEdition(doc,buffer,signal){
  if(await digest(buffer)!==doc.sha256)throw Error('Edition changed');
  signal.throwIfAborted();
  const pdfjs=await import('./pdfjs/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc=new URL('./pdfjs/pdf.worker.min.mjs',import.meta.url).href;
  const task=pdfjs.getDocument({data:new Uint8Array(buffer),isEvalSupported:false,
    disableFontFace:true,useWorkerFetch:false,enableXfa:false,useWasm:false,verbosity:0});
  try{
    const pdf=await task.promise;
    if(pdf.numPages!==doc.page_count)throw Error('Page count changed');
    async function read(p){
      signal.throwIfAborted();
      const page=await pdf.getPage(p);
      const lines=pageLines((await page.getTextContent()).items,p);
      page.cleanup();
      return lines;
    }
    const pages={main:[],annex:[]};
    for(let p=doc.sections.starred.pdf_page;p<=pdf.numPages;p++){
      const lines=await read(p);
      pages.main.push(...lines);
      if(endsBusiness(lines))break;
    }
    if(doc.sections.annexure)pages.annex=await read(doc.sections.annexure.pdf_page);
    return indexReport(doc,pages).map(prepare);
  }finally{await task.destroy();}
}

// Bilingual lookup terms include common variants in the PDFs' embedded fonts.
// A word match is a navigation aid. It does not assign a subject or department.
export const terms=[
  ['Roads','ਸੜਕਾਂ','road roads','ਸੜਕ ਫਿਰਨੀ ਵਫਰਨੀ'],
  ['Bridges','ਪੁਲ','bridge bridges flyover','ਪੁਲਾਂ ਪੁਲਾ ਪੁਲੁ ਫਲਾਈਓਵਰ ਬ੍ਰਿਜ ਵਬਿਜ'],
  ['Buses','ਬੱਸਾਂ','bus buses','ਬੱਸ ਬਿੱਸ ਬੁੱਸ ਬੈੱਸ ਬੱਸਾਂ ਬਿੱਸਾਂ ਬੁੱਸਾਂ ਬੈੱਸਾਂ'],
  ['Transport','ਆਵਾਜਾਈ','transport traffic','ਟਰਾਂਸਪੋਰਟ ਟਰਾਸਪੋਰਟ ਟ੍ਰਾਂਸਪੋਰਟ ਆਵਾਜਾਈ'],
  ['Water','ਪਾਣੀ','water','ਵਾਟਰ ਪਾਣੀ ਪਾਨੀ ਜਲਸਪਲਾਈ ਜਲਸਰੋਤ'],
  ['Canals','ਨਹਿਰਾਂ','canals canal irrigation','ਨਹਿਰ ਨਹਰ ਨਿਹਰ ਨਹੀਰੀ ਸਿੰਚਾਈ ਸਸੰਚਾਈ'],
  ['Drainage','ਨਿਕਾਸੀ','drain drains drainage sewage sewerage','ਡਰੇਨ ਿਰੇਨ ਸੀਵਰੇਜ ਨਿਕਾਸੀ'],
  ['Schools','ਸਕੂਲ','school schools','ਸਕੂਲ'],
  ['Colleges','ਕਾਲਜ','college colleges university','ਕਾਲਜ ਯੂਨੀਵਰਸਿਟੀ'],
  ['Teachers','ਅਧਿਆਪਕ','teacher teachers','ਅਧਿਆਪਕ ਅਵਧਆਪਕ ਅਸਧਆਪਕ'],
  ['Education','ਸਿੱਖਿਆ','education','ਸਿੱਖਿਆ ਹਸੁੱਹਖਆ ਹਸੱਖਿਆ ਸਸੱਸਿਆ ਵਸੱਵਖਆ ਨਸੱਨਖਆ'],
  ['Hospitals','ਹਸਪਤਾਲ','hospital hospitals','ਹਸਪਤ ਹਸਿਤ ਿਸਪਤ ਹਸਪ੍ਤ'],
  ['Health','ਸਿਹਤ','health healthcare medical doctor','ਸਿਹਤ ਹਸਹਤ ਹਸਿਤ ਸਸਹਤ ਵਸਹਤ ਮੈਡੀਕਲ ਡਾਕਟਰਾਂ'],
  ['Electricity','ਬਿਜਲੀ','energy power electricity','ਬਿਜਲੀ ਹਬਜਲੀ ਵਬਜਲੀ ਸਬਜਲੀ ਨਬਜਲੀ ਪਾਵਰਕਾਮ'],
  ['Agriculture','ਖੇਤੀਬਾੜੀ','agriculture farming farmers farmer crops crop','ਖੇਤੀ ਖੇਤੀਂ ਕਿਸਾਨ ਖਕਸਾਨ ਵਕਸਾਨ ਹਕਸਾਨ ਫਸਲ'],
  ['Markets','ਮੰਡੀਆਂ','mandi mandis market markets','ਮੰਡੀ ਮੰਡੀਆਂ ਮਾਰਕੀਟ'],
  ['Employment','ਰੁਜ਼ਗਾਰ','employment jobs recruitment vacancies','ਕਰਮਚਾਰੀ ਕਾਮਿਆਂ ਸਟਾਫ ਪਦਉਨਤੀ ਭਰਤੀ ਰੋਜ਼ਗਾਰ ਰੁਜ਼ਗਾਰ ਅਸਾਮੀ ਅਸਾਮੀਆਂ'],
  ['Industry','ਉਦਯੋਗ','industry industrial industries','ਉਦਯੋਗ ਸਨਅਤ ਇੰਡਸਟਰੀ'],
  ['Pensions','ਪੈਨਸ਼ਨ','pensions pension','ਪੈਨਸ਼ਨ ਪੈਨਸ਼ਨ'],
  ['Housing','ਮਕਾਨ','housing homes houses','ਮਕਾਨ ਰਿਹਾਇਸ਼ ਆਵਾਸ ਘਰਾਂ'],
  ['Police','ਪੁਲਿਸ','police','ਪੁਲਿਸ ਪੁਹਲਸ ਪ੍ੁਹਲਸ ਪੁਵਲਸ ਪੁਸਲਸ ਿੁਲਿਸ'],
  ['Finance','ਵਿੱਤ','finance budget debt loan','ਵਿੱਤ ਹਵੱਤ ਬਜਟ ਕਰਜ਼ਾ ਕਰਜ਼ੇ'],
  ['Land','ਜ਼ਮੀਨ','land','ਜ਼ਮੀਨ ਜਮੀਨ ਭੂਮੀ'],
  ['Sport','ਖੇਡਾਂ','sport sports stadium','ਖੇਡ ਸਟੇਡੀਅਮ'],
  ['Floods','ਹੜ੍ਹ','flood floods flooding','ਹੜ੍ਹ ਿੜ੍ਹ'],
  ['Compensation','ਮੁਆਵਜ਼ਾ','compensation','ਮੁਆਵਜ਼ ਮੁਆਵਜ ਮੁਆਵਜ਼'],
  ['Tourism','ਸੈਰ ਸਪਾਟਾ','tourism','ਸੈਰਸਪਾਟਾ ਸੈਰ-ਸਪਾਟਾ'],
  ['Amritsar','ਅੰਮ੍ਰਿਤਸਰ','amritsar','ਅੰਮ੍ਰਿਤਸਰ ਅੰਮਰਿਤਸਰ ਅੰਹਮਰਤਸਰ ਅਮ੍ਰਿਤਸਰ'],
  ['Bathinda','ਬਠਿੰਡਾ','bathinda bhatinda','ਬਠਿੰਡ ਬਹਠੰਡ ਬਠੰਡ'],
  ['Faridkot','ਫਰੀਦਕੋਟ','faridkot','ਫਰੀਦਕੋਟ'],
  ['Ferozepur','ਫਿਰੋਜ਼ਪੁਰ','ferozepur firozpur','ਫਿਰੋਜ਼ਪੁਰ ਹਫਰੋਜ਼ਪੁਰ'],
  ['Gurdaspur','ਗੁਰਦਾਸਪੁਰ','gurdaspur','ਗੁਰਦਾਸਪੁਰ'],
  ['Hoshiarpur','ਹੁਸ਼ਿਆਰਪੁਰ','hoshiarpur','ਹੁਸ਼ਿਆਰਪੁਰ ਹੁਸ਼ਿਆਰਪੁਰ'],
  ['Jalandhar','ਜਲੰਧਰ','jalandhar','ਜਲੰਧਰ'],
  ['Kapurthala','ਕਪੂਰਥਲਾ','kapurthala','ਕਪੂਰਥਲਾ'],
  ['Ludhiana','ਲੁਧਿਆਣਾ','ludhiana','ਲੁਧਿਆਣ ਲੁਵਧਆਣ ਲੁਹਧਆਣ ਲੁਸਧਆਣ'],
  ['Mansa','ਮਾਨਸਾ','mansa','ਮਾਨਸਾ'],
  ['Moga','ਮੋਗਾ','moga','ਮੋਗਾ'],
  ['Mohali','ਮੋਹਾਲੀ','mohali','ਮੋਹਾਲੀ ਮੋਿਾਲੀ'],
  ['Muktsar','ਮੁਕਤਸਰ','muktsar','ਮੁਕਤਸਰ'],
  ['Pathankot','ਪਠਾਨਕੋਟ','pathankot','ਪਠਾਨਕੋਟ'],
  ['Patiala','ਪਟਿਆਲਾ','patiala','ਪਟਿਆਲ ਪਹਟਆਲ ਪਵਟਆਲ ਪਸਟਆਲ'],
  ['Rupnagar','ਰੂਪਨਗਰ','rupnagar ropar','ਰੂਪਨਗਰ ਰੋਪੜ'],
  ['Sangrur','ਸੰਗਰੂਰ','sangrur','ਸੰਗਰੂਰ'],
  ['Barnala','ਬਰਨਾਲਾ','barnala','ਬਰਨਾਲਾ'],
  ['Fazilka','ਫਾਜ਼ਿਲਕਾ','fazilka','ਫਾਜ਼ਿਲਕਾ ਫਾਜਿਲਕਾ'],
  ['Malerkotla','ਮਾਲੇਰਕੋਟਲਾ','malerkotla','ਮਾਲੇਰਕੋਟਲਾ'],
  ['Panchayats','ਪੰਚਾਇਤ','panchayat panchayats','ਪੰਚਾਇਤ ਸਰਪੰਚ'],
  ['Municipalities','ਨਗਰ ਨਿਗਮ','municipalities municipal municipality','ਨਗਰਨਿਗਮ ਨਗਰਵਨਗਮ ਨਗਰਕੌਂਸਲ ਨਗਰਪੰਚਾਇਤ'],
  ['Land records','ਜ਼ਮੀਨੀ ਰਿਕਾਰਡ','registry mutation','ਰਜਿਸਟਰੀ ਰਵਜਸਟਰੀ ਇੰਤਕਾਲ'],
  ['Rations','ਰਾਸ਼ਨ','ration rations pds','ਰਾਸ਼ਨ ਨੀਲੇਕਾਰਡ'],
  ['Livestock','ਪਸ਼ੂ','livestock veterinary cattle','ਪਸ਼ੂ ਪਸ਼ੂ ਵੈਟਰਨਰੀ'],
  ['Census','ਜਨਗਣਨਾ','census','ਜਨਗਣਨਾ ਮਰਦਮਸ਼ੁਮਾਰੀ'],
  ['Railways','ਰੇਲਵੇ','rail railway railways','ਰੇਲਵੇ ਰੇਲਿੇ'],
  ['MGNREGA','ਮਨਰੇਗਾ','mgnrega nrega mnrega','ਮਨਰੇਗਾ ਨਰੇਗਾ ਮਗਨਰੇਗਾ ਿਰੇਗਾ'],
  ['Fire services','ਅੱਗ ਬੁਝਾਊ ਸੇਵਾ','fire brigade','ਫਾਇਰ ਅੱਗਬੁਝਾਊ'],
  ['Libraries','ਲਾਇਬ੍ਰੇਰੀਆਂ','library libraries','ਲਾਇਬਰੇਰੀ ਲਾਇਬ੍ਰੇਰੀ'],
  ['Ashirwad','ਅਸ਼ੀਰਵਾਦ','ashirwad shagun','ਸ਼ਗਨ ਅਸ਼ੀਰਵਾਦ ਅਸ਼ੀਰਿਾਦ'],
  ['Students','ਵਿਦਿਆਰਥੀ','student students','ਵਿਦਿਆਰਥੀ ਵਿਵਦਆਰਥੀ ਹਵਹਦਆਰਥੀ'],
  ['Ponds','ਛੱਪੜ','pond ponds','ਛੱਪੜ'],
  ['Forestry','ਜੰਗਲ','forest forestry forests trees','ਜੰਗਲ ਵਣਵਿਭਾਗ ਪੌਦੇ'],
  ['Revenue','ਮਾਲ ਵਿਭਾਗ','revenue tehsil','ਮਾਲਵਿਭਾਗ ਤਹਿਸੀਲ ਤਵਹਸੀਲ'],
  ['Jagraon','ਜਗਰਾਉਂ','jagraon','ਜਗਰਾਉਂ'],
  ['Abohar','ਅਬੋਹਰ','abohar','ਅਬੋਹਰ'],
  ['Jalalabad','ਜਲਾਲਾਬਾਦ','jalalabad','ਜਲਾਲਾਬਾਦ'],
  ['Dera Bassi','ਡੇਰਾ ਬੱਸੀ','derabassi','ਡੇਰਾਬੱਸੀ ਿੇਰਾਬੱਸੀ'],
  ['Fatehgarh Sahib','ਫਤਿਹਗੜ੍ਹ ਸਾਹਿਬ','fatehgarh','ਫਤਿਹਗੜ੍ਹ ਫਵਤਹਗੜ੍ਹ'],
  ['SBS Nagar','ਸ਼ਹੀਦ ਭਗਤ ਸਿੰਘ ਨਗਰ','nawanshahr nawanshahar','ਨਵਾਂਸ਼ਹਿਰ ਨਿਾਂਸ਼ਵਹਰ'],
  ['Tarn Taran','ਤਰਨ ਤਾਰਨ','tarntaran','ਤਰਨਤਾਰਨ'],
  ['Diabetes','ਸ਼ੂਗਰ','diabetes','ਸ਼ੂਗਰ ਸ਼ੂਗਰ'],
  ['Reservation','ਰਾਖਵਾਂਕਰਨ','reservation quota','ਰਾਖਵਾਂਕਰਨ ਰਾਖਵਾਂਕਰ ਰਾਖਵੇਂਕਰਨ']
];
export const normalize=v=>v.normalize('NFD').toLowerCase().replace(/[੦-੯]/gu,c=>String(c.charCodeAt(0)-0xa66))
  .replace(/[਼੍ੱ\u200b-\u200d]/gu,'').replace(/ੂੰ/gu,'ੰ').replace(/\s+/gu,' ').trim();
const compact=v=>normalize(v).replaceAll(' ','');
const short=new Set('ਪੁਲ ਬਸ ਬਿਸ ਬੁਸ ਬੈਸ ਬਸਾਂ ਬਿਸਾਂ ਬੁਸਾਂ ਬੈਸਾਂ ਹੜ ਿੜ'.split(' '));
function contains(page,v){
  return short.has(v)?page.words.includes(v):page.text.includes(v);
}
const vocabulary=terms.map(([,label,aliases,variants])=>({
  keys:[...aliases.split(' '),normalize(label),...variants.split(' ').map(normalize)],
  forms:[...new Set([label,...variants.split(' ')].map(compact).filter(v=>v.length>=2))]
}));
export function prepare(r){
  const group=lines=>{
    const pages=new Map();
    for(const {p,t} of lines)pages.set(p,(pages.get(p)||'')+' '+t);
    return Array.from(pages,([p,t])=>({p,text:compact(t),words:normalize(t).split(/[\s,.।:;-]+/)}));
  };
  const question=group([{p:r.p,t:r.title},...r.question]),answer=group(r.answer);
  const tags=[];
  for(const [i,{forms}] of vocabulary.entries()){
    if(question.some(l=>forms.some(v=>contains(l,v))))tags.push(i);
  }
  return {...r,question,answer,tags,department:address(r.question),memberHeading:r.asker,asker:compact(r.asker),nameWords:normalize(r.asker).split(' ')};
}
export function queryWords(q){
  let query=normalize(q);
  for(const [en,label,aliases] of terms){
    if(en.includes(' '))query=query.replaceAll(en.toLowerCase(),aliases.split(' ')[0]);
    if(label.includes(' '))query=query.replaceAll(normalize(label),aliases.split(' ')[0]);
  }
  return query.split(' ').filter(Boolean).map(word=>{
    if(['singh','ਸਿੰਘ'].includes(word))return ['ਸਿੰਘ','ਵਸੰਘ','ਸਸੰਘ','ਹਸੰਘ','ਨਸੰਘ','singh'];
    if(['kaur','ਕੌਰ'].includes(word))return ['ਕੌਰ','kaur'];
    const entry=vocabulary.find(v=>v.keys.includes(word));
    return entry?[word,...entry.forms]:[word];
  });
}
export function match(r,words,scope){
  if(scope==='number')return !words.length||words.length===1&&words[0][0]===r.number?r.p:0;
  if(scope==='reply'&&!r.replyPage||scope==='member'&&!r.asker||scope==='question'&&r.ref)return 0;
  const pages=scope==='reply'?r.answer:scope==='question'?r.question:
    scope==='member'?[{p:r.p,text:r.asker,words:r.nameWords}]:[...r.question,...r.answer];
  let first=0;
  for(const forms of words){
    if(!scope&&forms[0]===r.number)continue;
    const hit=pages.find(l=>forms.some(v=>contains(l,v)));
    if(!hit)return 0;
    first ||= hit.p;
  }
  return first||(scope==='reply'?r.replyPage:r.p);
}
