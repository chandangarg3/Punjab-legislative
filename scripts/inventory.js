'use strict';
// Only the public catalogue keys needed for the inventory leave the parser.
const months='January February March April May June July August September October November December'.split(' ');
const idPattern=/^[1-9][0-9]{0,8}$/;
function day(value){
  const s=String(value).trim();
  const m=/^(\d{1,2})\s+([a-z]+),?\s+(\d{4})$/i.exec(s);
  const d=/^(\d{2})-(\d{2})-(\d{4})$/.exec(s);
  const pad=x=>String(x).padStart(2,'0');
  // The search service returns local midnight. Never shift the sitting date by timezone.
  const midnight=/^(\d{4}-\d{2}-\d{2})T00:00:00(?:\.0+)?$/.exec(s);
  let iso=midnight?midnight[1]:s;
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
function pageList(value){
  const ids=String(value).split(',').map(v=>v.trim());
  if(ids.some(v=>!/^[1-9]\d*$/.test(v))||ids.length!==new Set(ids).size||ids.length>99999)
    throw Error('Check catalogue or search page IDs.');
  return ids;
}
function fromBook(obj,search=false){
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
    row.fullIds=pageList(f.bookpages);
    row.pages=String(row.fullIds.length);
  }
  // pageIds describes only pages hit by this query. Even a long list can omit pages.
  if(search){
    if(!term||!f.title||!f.bookdate||!f.pageids||!Number.isSafeInteger(f.matches))
      throw Error('Incomplete Assembly search result.');
    row.hitIds=pageList(f.pageids);
    if(row.hitIds.length!==f.matches)throw Error('Matching page count disagrees with the search result.');
    if(/^\d{4}$/.test(f.source)&&String(f.source)!==row.date.slice(0,4))
      throw Error('Search year disagrees with the sitting date.');
    if(pageConflict(row))throw Error('Search pages disagree with the catalogue.');
  }
  return row;
}
function pageConflict(row){
  if(!row.pages||!row.hitIds)return false;
  if(row.hitIds.length>Number(row.pages))return true;
  if(!row.fullIds)return false;
  const full=new Set(row.fullIds);
  return row.hitIds.some(id=>!full.has(id));
}
function parse(text){
  text=text.trim();
  if(!text||text.length>12000000)throw Error('Use a nonempty file up to 12 MB.');
  const rows=[];
  if(/^[\[{]/.test(text)){
    let root;
    try{root=JSON.parse(text);}catch{throw Error('Invalid JSON. Copy just the public search response.');}
    if(root?.log?.entries||root?.request?.headers)throw Error('Do not use HAR files or request details.');
    if(Array.isArray(root)&&root.some(v=>v?.book&&('pageIds' in Object(v.book)||'matches' in Object(v.book)))){
      return root.map((item,i)=>{
        try{
          if(!item?.book)throw Error('Missing book.');
          const row=fromBook(item.book,true);
          if(!row)throw Error('Missing document ID or date.');
          if(item.image!=null&&String(item.image)!==String(item.book.pageIds))
            throw Error('Different page lists in the same result.');
          return row;
        }catch(e){throw Error('Result '+(i+1)+'. '+e.message);}
      });
    }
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
    const combined={...prev,assembly:prev.assembly||r.assembly,pages:prev.pages||r.pages,
      saved:prev.saved||r.saved,fullIds:prev.fullIds||r.fullIds};
    if(r.hitIds)combined.hitIds=[...new Set([...(prev.hitIds||[]),...r.hitIds])];
    combined.conflict=prev.conflict||conflict||pageConflict(combined)||
      Boolean(prev.fullIds&&r.fullIds&&prev.fullIds.join(',')!==r.fullIds.join(','));
    updated.set(r.id,combined);
  }
  return updated;
}
function csv(rows){
  return ['ID,Date,Assembly,Pages',...rows.filter(r=>!r.saved&&!r.conflict&&!r.url)
    .sort((a,b)=>a.date.localeCompare(b.date)||Number(a.id)-Number(b.id))
    .map(r=>[r.id,r.date,r.assembly,r.pages].join(',')),''].join('\r\n');
}

// Produce one standard ZIP download. Entries use fixed ASCII names, UTF-8 CSV and
// the uncompressed ZIP method so that the offline page needs no external libraries.
function yearLists(rows){
  const years=new Map();
  for(const r of rows){
    if(r.saved||r.conflict||r.url)continue;
    const y=r.date.slice(0,4);
    if(!years.has(y))years.set(y,[]);
    years.get(y).push(r);
  }
  return [...years.keys()].sort().map(y=>[y+'/lookup.csv','\ufeff'+csv(years.get(y))]);
}

function zipLists(rows){
  const entries=yearLists(rows),encoder=new TextEncoder();
  const parts=[],directory=[];
  let offset=0,size=0;
  for(const [path,content] of entries){
    const name=encoder.encode(path),body=encoder.encode(content);
    let crc=0xffffffff;
    for(const byte of body){
      crc^=byte;
      for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
    }
    // The two ZIP headers share fields from the extraction version through the name length.
    const local=new DataView(new ArrayBuffer(30));
    local.setUint32(0,0x04034b50,true);
    local.setUint16(4,20,true);
    local.setUint16(12,33,true); // earliest DOS date
    local.setUint32(14,~crc,true);
    local.setUint32(18,body.length,true);
    local.setUint32(22,body.length,true);
    local.setUint16(26,name.length,true);
    const central=new DataView(new ArrayBuffer(46));
    central.setUint32(0,0x02014b50,true);
    central.setUint16(4,20,true);
    new Uint8Array(central.buffer,6).set(new Uint8Array(local.buffer,4));
    central.setUint32(42,offset,true);
    parts.push(local,name,body);
    directory.push(central,name);
    offset+=30+name.length+body.length;
    size+=46+name.length;
  }
  const end=new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true);
  end.setUint16(8,entries.length,true);
  end.setUint16(10,entries.length,true);
  end.setUint32(12,size,true);
  end.setUint32(16,offset,true);
  return new Blob([...parts,...directory,end],{type:'application/zip'});
}

if(typeof module!=='undefined')module.exports={parse,merge,csv,yearLists,zipLists};
