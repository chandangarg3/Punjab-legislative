// Keep the document and its extracted text in this tab only.
import {localFiles,verifyPair} from './receipts.mjs';
import {getDocument, GlobalWorkerOptions} from './pdfjs/pdf.min.mjs';
GlobalWorkerOptions.workerSrc=new URL('./pdfjs/pdf.worker.min.mjs',import.meta.url).href;
const $=id=>document.getElementById(id);
const reports=new Map();
let pa=new URL(location.href).searchParams.get('lang')==='pa';
let busy=false,stop=false,skipped=0,errors=0,invalid=0,progress=null;
const say=(en,pj)=>pa?pj:en;
const make=(tag,text,cls='')=>{const el=document.createElement(tag);el.textContent=text;el.className=cls;return el;};
function clean(value){
  return value.normalize('NFC').toLowerCase().replace(/[੦-੯]/gu,d=>String(d.charCodeAt(0)-0xA66)).replace(/\s+/gu,' ').trim();
}
function labels(){
  document.documentElement.lang=pa?'pa':'en';
  const words={
    language:['ਪੰਜਾਬੀ','English'],back:['← Questions','← ਸਵਾਲ'],kicker:['Private research · On this device','ਨਿੱਜੀ ਖੋਜ · ਇਸ ਉਪਕਰਨ ਉੱਤੇ'],
    title:['Search your PDFs','ਆਪਣੀਆਂ ਪੀਡੀਐਫ਼ ਫਾਈਲਾਂ ਵਿੱਚ ਲੱਭੋ'],
    description:['Search a set of Assembly reports by word or number. This tab reads PDFs on your device. Files stay here and the index clears when you reload or close the tab.','ਸ਼ਬਦ ਜਾਂ ਨੰਬਰ ਨਾਲ ਵਿਧਾਨ ਸਭਾ ਦੀਆਂ ਰਿਪੋਰਟਾਂ ਵਿੱਚ ਲੱਭੋ। ਫਾਈਲਾਂ ਤੁਹਾਡੇ ਉਪਕਰਨ ਉੱਤੇ ਹੀ ਰਹਿਣਗੀਆਂ। ਪੰਨਾ ਦੁਬਾਰਾ ਖੋਲ੍ਹਣ ਜਾਂ ਬੰਦ ਕਰਨ ਨਾਲ ਸੂਚੀ ਮਿਟ ਜਾਵੇਗੀ।'],
    offer:['Drop PDF files here','ਪੀਡੀਐਫ਼ ਫਾਈਲਾਂ ਇੱਥੇ ਛੱਡੋ'],
    explain:['Choose reports you are allowed to use. Duplicate copies are skipped. Image-only scans need a separate OCR pass.','ਵਰਤੋਂ ਦੀ ਆਗਿਆ ਵਾਲੀਆਂ ਰਿਪੋਰਟਾਂ ਚੁਣੋ। ਦੁਹਰਾਈ ਫਾਈਲ ਦੀ ਇੱਕ ਕਾਪੀ ਰੱਖੀ ਜਾਵੇਗੀ। ਸਿਰਫ਼ ਤਸਵੀਰ ਵਾਲੇ ਪੰਨਿਆਂ ਲਈ ਵੱਖਰੀ ਮਸ਼ੀਨੀ ਪੜ੍ਹਤ ਚਾਹੀਦੀ ਹੈ।'],
    pick:['Choose PDFs','ਫਾਈਲਾਂ ਚੁਣੋ'],browse:['Choose a folder','ਫੋਲਡਰ ਚੁਣੋ'],stop:['Stop reading','ਰੋਕੋ'],
    clear:['Clear files','ਫਾਈਲਾਂ ਹਟਾਓ'],reset:['Clear filters','ਫਿਲਟਰ ਹਟਾਓ'],export:['Export page list (CSV)','ਪੰਨੇ ਦੀ ਸੂਚੀ (CSV)'],
    help:['Page numbers open the original file. Gold indicates a possible question heading. A heading or a word match cannot establish how many questions were asked or answered.','ਪੰਨੇ ਦਾ ਨੰਬਰ ਅਸਲ ਫਾਈਲ ਖੋਲ੍ਹਦਾ ਹੈ। ਸੁਨਹਿਰੀ ਰੰਗ ਸੰਭਾਵੀ ਸਵਾਲ ਦੇ ਸਿਰਲੇਖ ਲਈ ਹੈ। ਸਿਰਲੇਖ ਜਾਂ ਸ਼ਬਦ ਨਾਲ ਸਵਾਲਾਂ ਤੇ ਜਵਾਬਾਂ ਦੀ ਗਿਣਤੀ ਸਾਬਤ ਨਹੀਂ ਹੁੰਦੀ।'],
    receiptHelp:['For older reports, choose the Punjab Legislative download folder. Keeping each PDF with receipt.csv and source.json enables sitting dates and Assembly page IDs. Incomplete or mismatched pairs are skipped. Standalone PDFs are searchable without dates.',
      'ਪੁਰਾਣੀਆਂ ਰਿਪੋਰਟਾਂ ਲਈ Punjab Legislative ਡਾਊਨਲੋਡ ਫੋਲਡਰ ਚੁਣੋ। ਮਿਤੀ ਅਤੇ ਵਿਧਾਨ ਸਭਾ ਦੇ ਪੰਨਾ ਨੰਬਰ ਵੇਖਣ ਲਈ PDF ਨਾਲ receipt.csv ਅਤੇ source.json ਰੱਖੋ। ਅਧੂਰੇ ਜਾਂ ਗ਼ਲਤ ਮੇਲ ਛੱਡੇ ਜਾਣਗੇ। ਇਕੱਲੀ PDF ਬਿਨਾਂ ਮਿਤੀ ਲੱਭ ਸਕਦੇ ਹੋ।'],
    credits:['The citation CSV lists files, fingerprints and available catalogue details. Keep it private.','ਸੀਐੱਸਵੀ ਵਿੱਚ ਸਿਰਫ਼ ਫਾਈਲਾਂ ਦੇ ਨਾਂ, ਪਛਾਣ ਅਤੇ ਪੰਨਿਆਂ ਦੇ ਹਵਾਲੇ ਹਨ। ਇਸ ਨੂੰ ਨਿੱਜੀ ਰੱਖੋ।']
  };
  for(const [id,pair] of Object.entries(words))$(id).textContent=say(...pair);
  $('back').href='questions.html'+(pa?'?lang=pa':'');
  $('query').placeholder=say('Search Punjabi, English or numbers','ਪੰਜਾਬੀ, ਅੰਗਰੇਜ਼ੀ ਜਾਂ ਨੰਬਰ ਲੱਭੋ');
  $('query').setAttribute('aria-label',$('query').placeholder);
  const type=$('type').value;
  $('type').replaceChildren(new Option(say('All pages','ਸਾਰੇ ਪੰਨੇ'),''),
    new Option(say('Question headings','ਸਵਾਲਾਂ ਦੇ ਸਿਰਲੇਖ'),'heading'),
    new Option(say('Very little text','ਬਹੁਤ ਘੱਟ ਲਿਖਤ'),'thin'));
  $('type').value=type;$('type').setAttribute('aria-label',say('Page filter','ਪੰਨਾ ਫਿਲਟਰ'));
  $('browse').hidden=!('webkitdirectory' in $('folder'));
  render();
}
function notify(){
  const msg=progress?say('Reading file ','ਫਾਈਲ ਪੜ੍ਹੀ ਜਾ ਰਹੀ ਹੈ ')+progress.index+' / '+progress.count+
    (progress.total?' · '+progress.page+' / '+progress.total:''):'';
  $('progress').textContent=[msg,skipped?skipped+say(skipped===1?' duplicate skipped':' duplicates skipped',' ਦੁਹਰਾਈਆਂ ਕਾਪੀਆਂ ਹਟਾਈਆਂ'):'',
    invalid?invalid+say(' skipped after a receipt or catalogue mismatch',' ਰਸੀਦ ਜਾਂ ਸੂਚੀ ਨਾਲ ਮੇਲ ਨਾ ਖਾਣ ਕਰਕੇ ਛੱਡੀਆਂ'):'',
    errors?errors+say(' unreadable or locked files',' ਫਾਈਲਾਂ ਪੜ੍ਹੀਆਂ ਨਹੀਂ ਜਾ ਸਕੀਆਂ'):'',
    stop?say('Reading stopped','ਪੜ੍ਹਨਾ ਰੁਕਿਆ'):''].filter(Boolean).join('  ·  ');
  $('pick').disabled=$('browse').disabled=busy;
  $('stop').hidden=!busy;
  $('clear').hidden=busy||(!reports.size&&!errors&&!invalid);
}
function selection(){
  const query=clean($('query').value),kind=$('type').value;
  const year=$('year').value;
  return [...reports.values()].filter(r=>!year||r.meta?.date.startsWith(year))
    .sort((a,b)=>(b.meta?.date||'').localeCompare(a.meta?.date||'')||a.name.localeCompare(b.name))
    .map(r=>[r,r.pages.filter(p=>
    (!kind||p[kind])&&(!query||p.text.includes(query)||query===r.meta?.ids[p.n-1]||
      r.meta?.date===query||r.name.toLowerCase()===query))]).filter(([,pages])=>pages.length);
}
function render(){
  notify();
  const year=$('year'),previous=year.value;
  const years=[...new Set([...reports.values()].filter(r=>r.meta).map(r=>r.meta.date.slice(0,4)))].sort().reverse();
  year.replaceChildren(new Option(say('All years','ਸਾਰੇ ਸਾਲ'),''),...years.map(y=>new Option(y,y)));
  year.hidden=!years.length;
  year.setAttribute('aria-label',say('Year','ਸਾਲ'));
  if(years.includes(previous))year.value=previous;
  const rows=selection();
  const hits=rows.reduce((n,p)=>n+p[1].length,0);
  $('fileCount').textContent=rows.length+say(rows.length===1?' file':' files',' ਫਾਈਲਾਂ')+' · '+hits+say(hits===1?' page':' pages',' ਪੰਨੇ');
  $('export').disabled=!rows.length;
  const list=$('results');list.replaceChildren();
  if(!rows.length&&reports.size)list.append(make('p',say('No matching pages. Try another spelling or check for scans.','ਮੇਲ ਨਹੀਂ ਮਿਲਿਆ। ਹੋਰ ਸ਼ਬਦ ਜਾਂ ਸਕੈਨ ਵੇਖੋ।')));
  for(const [doc,pages] of rows){
    const card=make('article',''),nums=make('div','','batchPages');
    const head=make('div','','fileTop');
    const title=doc.meta?[doc.meta.date,say('Assembly ','ਵਿਧਾਨ ਸਭਾ ')+doc.meta.term,doc.name].join(' · '):doc.name;
    head.append(make('h3',title),make('span',pages.length+' / '+doc.pages.length+say(' pages',' ਪੰਨੇ')));
    const heads=doc.pages.filter(p=>p.heading).length,low=doc.pages.filter(p=>p.thin).length;
    card.append(head,make('p',[heads+say(' possible heading pages',' ਸੰਭਾਵੀ ਸਿਰਲੇਖ ਵਾਲੇ ਪੰਨੇ'),
      low+say(' pages with little text',' ਘੱਟ ਲਿਖਤ ਵਾਲੇ ਪੰਨੇ')].join('  ·  ')),nums);
    function more(start){
      for(const p of pages.slice(start,start+24)){
        const a=make('a',String(p.n),p.heading?'lead':'');
        a.href=doc.url+'#page='+p.n;a.target='_blank';a.rel='noopener noreferrer';
        const id=doc.meta?.ids[p.n-1];
        a.title=id?say('Catalogue page ','ਸੂਚੀ ਪੰਨਾ ')+id:'';
        a.setAttribute('aria-label',title+' · '+p.n+(id?' · '+a.title:''));nums.append(a);
      }
      if(start+24<pages.length){
        const b=make('button',say('More','ਹੋਰ'));b.onclick=()=>{b.remove();more(start+24);};nums.append(b);
      }
    }
    more(0);card.append(make('small','SHA-256 · '+doc.digest));list.append(card);
  }
}
async function load(files){
  if(busy||!files.length)return;
  busy=true;stop=false;
  for(const [i,{file,receipt,source}] of files.entries()){
    if(stop)break;
    progress={index:i+1,count:files.length};notify();
    let task;
    try{
      const bytes=await file.arrayBuffer();
      const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
      const prior=reports.get(digest);
      if(prior&&!receipt&&!source){skipped++;continue;}
      task=getDocument({data:bytes,isEvalSupported:false,disableFontFace:true,useWorkerFetch:false,
        enableXfa:false,useWasm:false,verbosity:0});
      task.onPassword=update=>update(new Error('Password required'));
      const pdf=await task.promise;
      let meta=null;
      if(receipt||source){
        try{
          if(!receipt||!source||receipt.size>16384||source.size>2000000)throw Error('Invalid sidecar');
          meta=verifyPair(await receipt.text(),await source.text(),file.name,file.size,digest,pdf.numPages);
        }catch{invalid++;continue;}
      }
      if(prior){
        if(prior.meta&&JSON.stringify(prior.meta)!==JSON.stringify(meta)){invalid++;continue;}
        if(meta){prior.meta=meta;prior.name=file.name;}
        skipped++;continue;
      }
      const pages=[];
      progress.total=pdf.numPages;
      for(let n=1;n<=pdf.numPages;n++){
        if(stop)break;
        progress.page=n;
        if(n%5===1||n===pdf.numPages)notify();
        const page=await pdf.getPage(n);
        const content=await page.getTextContent();
        const text=clean(content.items.map(i=>i.str||'').join(' '));
        const heading=/\b(?:unstarred|starred|oral|written)\s+questions?\b|\bquestion\s+hour\b|\*\s*[0-9]{2,5}[. ]|(?:ਪ੍ਰਸ਼ਨ ਕਾਲ|ਤਾਰਾ ਲੱਗੇ ਸਵਾਲ)/u.test(text);
        pages.push({n,text,heading,thin:text.replace(/\s/g,'').length<24});
        page.cleanup();
      }
      if(!stop)reports.set(digest,{digest,name:file.name,meta,pages,url:URL.createObjectURL(file.slice(0,file.size,'application/pdf'))});
    }catch{errors++;}
    finally{if(task)await task.destroy().catch(()=>{});}
    if(i<4||i%10===0)render();
  }
  busy=false;progress=null;render();
}
function selected(files){return load(localFiles(Array.from(files)));}
for(const [button,input] of [['pick','picker'],['browse','folder']]){
  $(button).onclick=()=>$(input).click();
  $(input).onchange=()=>{selected($(input).files);$(input).value='';};
}
$('language').onclick=()=>{pa=!pa;labels();};
$('stop').onclick=()=>{stop=true;notify();};
$('reset').onclick=()=>{$('year').value=$('type').value=$('query').value='';render();};
$('clear').onclick=()=>{
  for(const file of reports.values())URL.revokeObjectURL(file.url);
  reports.clear();skipped=errors=invalid=0;stop=false;$('reset').click();
};
$('query').oninput=$('year').onchange=$('type').onchange=render;
for(const event of ['dragover','drop','dragleave']){
  $('start').addEventListener(event,e=>{
    e.preventDefault();$('start').classList.toggle('hover',event==='dragover');
    if(event==='drop')selected(e.dataTransfer.files);
  });
}
$('export').onclick=()=>{
  const lines=['filename,sha256,pdf_page,possible_heading,little_text,review_status,assembly,sitting_date,document_id,catalogue_page_id'];
  for(const [doc,pages] of selection()){
    const safe=(/^\s*[+@=-]|^[\t\r\n]/.test(doc.name)?"'":'')+doc.name;
    for(const p of pages)lines.push(['"'+safe.replaceAll('"','""')+'"',doc.digest,p.n,p.heading,p.thin,'pending',
      doc.meta?.term,doc.meta?.date,doc.meta?.id,doc.meta?.ids[p.n-1]].join(','));
  }
  const a=make('a','');a.href=URL.createObjectURL(new Blob(['\ufeff',lines.join('\r\n')],{type:'text/csv;charset=utf-8'}));
  a.download='private-report-pages.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
labels();
