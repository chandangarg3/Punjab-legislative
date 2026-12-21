'use strict';
// Only the public catalogue keys needed for the inventory leave the parser.
const months='January February March April May June July August September October November December'.split(' ');
const idPattern=/^[1-9][0-9]{0,8}$/;
function day(value){
  const s=String(value).trim();
  const m=/^(\d{1,2})\s+([a-z]+),?\s+(\d{4})$/i.exec(s);
  const d=/^(\d{2})-(\d{2})-(\d{4})$/.exec(s);
  const pad=x=>String(x).padStart(2,'0');
  let iso=s;
  if(m)iso=[m[3],pad(1+months.findIndex(v=>v.toLowerCase()===m[2].toLowerCase())),pad(m[1])].join('-');
  if(d)iso=[d[3],d[2],d[1]].join('-');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(iso)||!Number.isFinite(Date.parse(iso))||
     new Date(iso).toISOString().slice(0,10)!==iso||iso<'1947-01-01')throw Error('Invalid sitting date.');
  return iso;
}
function entry(id,date,assembly='',pages='',saved=false){
  if(!idPattern.test(id)||!/^([1-9]\d?)?$/.test(assembly)||!/^([1-9]\d{0,4})?$/.test(pages))
    throw Error('Check ID, Assembly and page count.');
  return {id:String(id),date:day(date),assembly:String(assembly),pages:String(pages),saved};
}
function fromBook(obj){
  const f=Object.fromEntries(Object.entries(obj).map(([k,v])=>[k.toLowerCase(),v]));
  const id=f.bookid??f.id;
  const date=f.bookdate||f.title||f.booktitle;
  if(id==null||!date||(!f.assemblyname&&!f.bookdate&&!f.bookid&&!f.bookpages&&!f.matchedpages))return;
  const term=f.assemblyname?/^(\d+)(?:st|nd|rd|th) Punjab Legislative Assembly$/i.exec(f.assemblyname):null;
  if(f.assemblyname&&!term)throw Error('Unrecognized Assembly name.');
  const row=entry(id,date,term?term[1]:'');
  if((f.title&&day(f.title)!==row.date)||(f.year&&String(f.year)!==row.date.slice(0,4)))
    throw Error('Catalogue dates conflict.');
  if(f.bookpages){
    const ids=String(f.bookpages).split(',').map(v=>v.trim());
    if(ids.some(v=>!/^\d+$/.test(v))||ids.length!==new Set(ids).size||ids.length>99999)
      throw Error('Check full page list.');
    row.pages=String(ids.length);
  }
  return row;
}
function parse(text){
  text=text.trim();
  if(!text||text.length>12000000)throw Error('Use a nonempty file up to 12 MB.');
  const rows=[];
  if(/^[\[{]/.test(text)){
    let root;
    try{root=JSON.parse(text);}catch{throw Error('Invalid JSON. Copy just the public search response.');}
    if(root?.log?.entries||root?.request?.headers)throw Error('Do not use HAR files or request details.');
    const stack=[root];
    while(stack.length){
      const item=stack.pop();
      if(!item||typeof item!=='object')continue;
      const row=Array.isArray(item)?null:fromBook(item);
      if(row)rows.push(row);
      else for(const v of Object.values(item))if(v&&typeof v==='object')stack.push(v);
    }
  }else if(/^"?ID"?,/i.test(text)){
    const [header,...lines]=text.split(/\r?\n/).map(line=>line.split(',').map(cell=>cell.trim().replace(/^"([^"]*)"$/,'$1')));
    const saved=header.join(',')==='ID,Date,Assembly,Pages,Bytes,SHA256,RetrievedUTC,Source';
    if(!saved&&header.join(',')!=='ID,Date,Assembly,Pages')throw Error('Use lookup.csv, records.csv or the downloader register.');
    for(const fields of lines){
      const [id,date,term,pages,bytes,hash,,url]=fields;
      if(fields.length!==header.length||(saved&&(!/^[a-f0-9]{64}$/i.test(hash)||!/^\d+$/.test(bytes)||
          url!=='https://punjabassembly.gov.in/DigitizationApllication/api/VSSearch/pdf/'+id+'.pdf')))
        throw Error('Check the register format.');
      rows.push(entry(id,date,term,pages,saved));
    }
  }else{
    for(const line of text.split(/\r?\n/).filter(v=>v.trim())){
      let u;
      try{u=new URL(line.trim());}catch{throw Error('Paste official viewer links, one per line, or a public JSON response.');}
      const q=u.searchParams;
      if(u.origin!=='https://punjabassembly.gov.in'||u.username||u.password||u.pathname!=='/vidhan-search/view'||
         q.getAll('id').length!==1||q.getAll('title').length!==1)throw Error('Use the dated Assembly viewer link.');
      // The assembly filter can be -1 and matchedPages is only a subset.
      rows.push(entry(q.get('id'),q.get('title')));
    }
  }
  if(!rows.length)throw Error('No dated Assembly books recognized. Try a viewer link.');
  return rows;
}
function merge(store,items){
  const updated=new Map(store);
  for(const r of items){
    const prev=updated.get(r.id);
    if(!prev){updated.set(r.id,r);continue;}
    const conflict=['date','assembly','pages'].some(k=>prev[k]&&r[k]&&prev[k]!==r[k]);
    updated.set(r.id,{...prev,assembly:prev.assembly||r.assembly,pages:prev.pages||r.pages,
      saved:prev.saved||r.saved,conflict:prev.conflict||conflict});
  }
  return updated;
}
function csv(rows){
  return ['ID,Date,Assembly,Pages',...rows.filter(r=>!r.saved&&!r.conflict&&!r.url)
    .map(r=>[r.id,r.date,r.assembly,r.pages].join(',')),''].join('\r\n');
}
if(typeof module!=='undefined')module.exports={parse,merge,csv};
