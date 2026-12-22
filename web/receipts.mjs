// Read the exact CSV layout written by the Windows downloader. No paths, links
// or markup supplied by a file are passed through to the interface.
const fields=['ID','Date','Assembly','Pages','Bytes','SHA256','RetrievedUTC','Source'];
const months='January February March April May June July August September October November December'.split(' ');
const digits=/^[1-9]\d{0,8}$/;
function requireMatch(ok){
  if(!ok)throw Error('The report, receipt and catalogue do not match');
}
function line(text){
  // The downloader emits quoted cells. None of these fields can contain a comma.
  return text.split(',').map(value=>{
    const m=/^(?:"([^"]*)"|([^"]+))$/.exec(value);
    requireMatch(m);
    return m[1]??m[2];
  });
}
export function verifyPair(receipt,source,name,size,digest,count){
  const lines=receipt.replace(/^\uFEFF/,'').trimEnd().split(/\r?\n/);
  requireMatch(lines.length===2&&line(lines[0]).join(',')===fields.join(','));
  const values=line(lines[1]);
  requireMatch(values.length===fields.length);
  const [id,date,term,pages,bytes,hash,utc,url]=values;
  requireMatch(digits.test(id)&&/^[1-9]\d?$/.test(term)&&name===id+'.pdf');
  requireMatch(hash.toLowerCase()===digest&&/^[0-9a-f]{64}$/.test(digest)&&String(size)===bytes);
  requireMatch(String(count)===pages&&digits.test(pages));
  requireMatch(url==='https://punjabassembly.gov.in/DigitizationApllication/api/VSSearch/pdf/'+name);
  requireMatch(/^\d{4}-\d\d-\d\d$/.test(date)&&new Date(date).toISOString().slice(0,10)===date);
  requireMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(utc)&&Number.isFinite(Date.parse(utc)));
  const book=JSON.parse(source.replace(/^\uFEFF/,''));
  const [year,month,day]=date.split('-');
  const suffix=['11','12','13'].includes(term)?'th':({'1':'st','2':'nd','3':'rd'}[term.at(-1)]||'th');
  requireMatch(String(book.id)===id&&String(book.year)===year&&book.bookDate===[day,month,year].join('-'));
  requireMatch(book.assemblyName===term+suffix+' Punjab Legislative Assembly');
  requireMatch(book.title.trim()===day+' '+months[Number(month)-1]+', '+year);
  const ids=book.bookpages.split(',').map(v=>v.trim());
  requireMatch(ids.length===count&&new Set(ids).size===count&&ids.every(v=>/^[1-9]\d*$/.test(v)));
  return {id,date,term,ids};
}

export function localFiles(files){
  const paths=new Map(files.filter(f=>f.webkitRelativePath).map(f=>[f.webkitRelativePath.toLowerCase(),f]));
  return files.filter(f=>/\.pdf$/i.test(f.name)&&!/(?:^|\/)\.partial-/i.test(f.webkitRelativePath||'')).map(file=>{
    const path=file.webkitRelativePath||'';
    const dir=path.slice(0,path.lastIndexOf('/')+1).toLowerCase();
    return {file,receipt:paths.get(dir+'receipt.csv'),source:paths.get(dir+'source.json')};
  });
}
