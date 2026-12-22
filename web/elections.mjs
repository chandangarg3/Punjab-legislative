// Browser-only lookup. No names, election returns or handbook pages are bundled.
export const electionSource='https://github.com/tcpd/tcpd-ld-data-archive/blob/main/downloads/Punjab/Punjab_AE.csv.gz';
export const handbook='https://cms.neva.gov.in/NeVA/PB/FileStructures/Notices/abe54cbd-3d10-408a-bf29-121d8913c189.pdf';
const raw='https://raw.githubusercontent.com/tcpd/tcpd-ld-data-archive/main/downloads/Punjab/Punjab_AE.csv.gz';
const pollHash='f73cd5976db68b82d1406072301b5ec9aa88d9c873e8b7056aaab037cc6677b1';
const bookHash='b37b5392592d0184f526887d9fdde71002a8e1722b2ca198cd2a08a275265fd6';
export const years=[2002,2007,2012,2017,2022];

function check(value){
  if(!value)throw Error('Unexpected source edition or layout');
}
async function checkedFile(url,hash,limit,signal){
  const response=await fetch(url,{redirect:'error',referrerPolicy:'no-referrer',credentials:'omit',signal});
  check(response.ok&&Number(response.headers.get('content-length'))<=limit);
  const bytes=await response.arrayBuffer();
  check(bytes.byteLength>0&&bytes.byteLength<=limit);
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  check([...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('')===hash);
  return bytes;
}
export function* readCSV(text){
  let quoted=false,row=[],value='';
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(c==='"'){
      if(quoted&&text[i+1]==='"'){value+='"';i++;}
      else quoted=!quoted;
    }else if(!quoted&&(c===','||c==='\r'||c==='\n')){
      row.push(value);value='';
      if(c!==','){
        if(c==='\r'&&text[i+1]==='\n')i++;
        if(row.length>1)yield row;
        row=[];
      }
    }else value+=c;
  }
  check(!quoted);
  if(row.length||value)yield [...row,value];
}
export function resultRows(data){
  const iter=readCSV(data.replace(/^\uFEFF/,''));
  const fields=iter.next().value;
  const rows=[],seen=new Set();
  check(fields&&new Set(fields).size===fields.length);
  const idx=Object.fromEntries(fields.map((label,i)=>[label,i]));
  for(const record of iter){
    check(record.length===fields.length);
    const get=key=>record[idx[key]].trim();
    if(+get('Year')<years[0]||get('Position')!=='1')continue;
    const year=+get('Year'),term=+get('Assembly_No'),seat=+get('Constituency_No'),delim=+get('DelimID');
    const poll=+get('Poll_No'),name=get('Candidate'),party=get('Party'),place=get('Constituency_Name');
    const votes=+get('Votes'),margin=+get('Margin'),share=+get('Vote_Share_Percentage');
    const id=[term,seat,poll].join('-'),start=years[term-12];
    check(get('State_Name')==='Punjab'&&start&&!seen.has(id)&&name&&party&&place);
    check(Number.isInteger(seat)&&seat>=1&&seat<=117&&delim===(term<14?3:4));
    check((poll===0&&year===start)||(poll===1&&year>=start&&year<start+5));
    check(Number.isSafeInteger(votes)&&votes>0&&Number.isSafeInteger(margin)&&margin>=0&&share>0&&share<=100);
    seen.add(id);
    rows.push({year,term,seat,poll,delim,name,place,party,votes,margin,share});
  }
  return rows;
}
export async function openReturns(buffer){
  const stream=new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'));
  const rows=resultRows(await new Response(stream).text());
  const keys=new Set(rows.filter(r=>!r.poll).map(r=>r.year+'-'+r.seat));
  for(const year of years)for(let seat=1;seat<=117;seat++){
    check(keys.has(year+'-'+seat)!==(year===2007&&seat===12));
  }
  check(rows.length===603&&keys.size===584);
  return rows.sort((a,b)=>b.year-a.year||a.poll-b.poll||a.seat-b.seat);
}
export async function loadReturns(signal){
  return openReturns(await checkedFile(raw,pollHash,1000000,signal));
}
export function profileSeat(text){
  const head=text.replace(/\s+/g,' ').trim().slice(0,165);
  return Number(/\b(\d{1,3})\s*[-–]\s*.{2,44}?\s*[-–]\s*2022\b/.exec(head)?.[1]||0);
}
export async function loadProfiles(signal,progress){
  const data=await checkedFile(handbook,bookHash,15000000,signal);
  const lib=await import('./pdfjs/pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc=new URL('./pdfjs/pdf.worker.min.mjs',import.meta.url).href;
  const task=lib.getDocument({data:new Uint8Array(data),isEvalSupported:false,disableFontFace:true,
    useWorkerFetch:false,enableXfa:false,useWasm:false,verbosity:0});
  try{
    const pdf=await task.promise;
    check(pdf.numPages===279);
    const seats=new Map();
    for(let p=1;p<=pdf.numPages;p++){
      signal.throwIfAborted();
      const page=await pdf.getPage(p);
      const items=(await page.getTextContent()).items;
      const seat=profileSeat(items.map(i=>i.str).join(' '));
      page.cleanup();
      if(seat){
        check(seat<=117&&!seats.has(seat));
        seats.set(seat,p);
      }
      if(p%8===0)progress?.(p,pdf.numPages);
    }
    check(seats.size===117);
    return seats;
  }finally{await task.destroy();}
}
