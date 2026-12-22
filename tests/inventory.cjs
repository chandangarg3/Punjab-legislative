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

// A search hit and a catalogue entry describe different page sets.
const hit={id:41,title:'28 February, 2006',source:'2006',bookdate:'2006-02-28T00:00:00',
  assemblyName:'12th Punjab Legislative Assembly',matches:2,pageIds:'93,91'};
function response(overrides={}){
  const item={...hit,...overrides};
  return {image:item.pageIds,book:item,description:'sample'};
}
const found=parse(JSON.stringify([response(),response({id:42})]));
assert.equal(found[0].date,'2006-02-28');
assert.equal(found[0].pages,'');
assert.equal(found[0].hitIds.length,2);
assert.equal(merge(new Map(),found).size,2);
assert.equal(csv(found),'ID,Date,Assembly,Pages\r\n41,2006-02-28,12,\r\n42,2006-02-28,12,\r\n');
const second=parse(JSON.stringify([response({pageIds:'91,90'})]));
const merged=merge(merge(new Map(),found),second);
assert.deepEqual(merged.get('41').hitIds,['93','91','90']);
const meta=parse(JSON.stringify({id:41,title:hit.title,assemblyName:hit.assemblyName,bookDate:'28-02-2006',
  bookpages:'90,91,92,93',year:'2006'}));
for(const result of [merge(merged,meta),merge(merge(new Map(),meta),found)]){
  assert.equal(result.get('41').pages,'4');
  assert.ok(!result.get('41').conflict);
}
const outside=parse(JSON.stringify([response({pageIds:'90,99'})]));
assert.ok(merge(merge(new Map(),meta),outside).get('41').conflict);
assert.ok(merge(merge(new Map(),outside),meta).get('41').conflict);
for(const broken of [{},response({matches:3}),response({source:'2005'}),response({bookdate:'2006-02-29T00:00:00'}),
  response({id:null}),response({bookdate:'2006-02-28T01:00:00'}),response({pageIds:'91,91'}),
  {...response(),image:'9999'}])assert.throws(()=>parse(JSON.stringify([response(),broken])),/Result 2/);
const {yearLists}=require('../scripts/inventory.js');
const grouped=yearLists([...found,...input,...saved.values(),{url:'https://example.org'}]);
assert.deepEqual(grouped.map(([path])=>path),['2006/lookup.csv','2007/lookup.csv']);
assert.equal(grouped[0][1],'\ufeff'+csv(found));
