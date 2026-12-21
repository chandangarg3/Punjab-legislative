const {parse,merge,csv}=require('../scripts/inventory.js');
const assert=require('node:assert/strict');
const url='https://punjabassembly.gov.in/vidhan-search/view?id=33&title=02+April%2C+2007&assembly=-1&matchedPages=1%2C3';
const book={id:33,title:'02 April, 2007',assemblyName:'13th Punjab Legislative Assembly',
  year:'2007',bookDate:'02-04-2007',bookpages:'20,50,12'};
const rows=parse(url+'\n'+url);
assert.equal(rows[0].pages,'');
assert.equal(rows[0].assembly,'');
const input=parse(JSON.stringify({results:[book,{...book,id:34}]}));
let saved=merge(merge(new Map(),rows),input);
assert.equal(saved.size,2);
assert.equal(saved.get('33').pages,'3');
const list=csv([...saved.values()]);
assert.equal(parse(list).length,2);
assert.match(list,/33,2007-04-02,13,3/);
const receipt='\ufeff"ID","Date","Assembly","Pages","Bytes","SHA256","RetrievedUTC","Source"\r\n'+
  '"33","2007-04-02","13","3","1234","'+'A'.repeat(64)+'","2007-04-03T12:00:00Z","https://punjabassembly.gov.in/DigitizationApllication/api/VSSearch/pdf/33.pdf"';
saved=merge(saved,parse(receipt));
saved=merge(saved,parse(url.replace('id=33','id=34').replace('02+April','03+April')));
assert.ok(saved.get('34').conflict);
assert.equal(csv([...saved.values()]),'ID,Date,Assembly,Pages\r\n');
for(const raw of ['13-100',url.replace('02+April','31+April'),url+'&id=34',url.replace('gov.in','gov.in.example'),
    url.replace('33','1-20'),url.replace('title=','title=='),JSON.stringify({...book,bookpages:'4,4'}),
    JSON.stringify({...book,year:'1997'}),JSON.stringify({log:{entries:[book]}}),JSON.stringify({wrong:123}),
    list.replace('33,','=33,')])assert.throws(()=>parse(raw));
