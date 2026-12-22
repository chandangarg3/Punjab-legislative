import assert from 'node:assert/strict';
import {readCSV,resultRows,profileSeat,loadReturns} from '../web/elections.mjs';
import {findName,rosterIndex} from '../web/name-search.mjs';
import {address} from '../web/portfolios.mjs';
import {webcrypto} from 'node:crypto';
if(!globalThis.crypto)globalThis.crypto=webcrypto;

assert.deepEqual([...readCSV('one,"test, field","nested ""quote"""\r\n"two\nlines",b,c')],[
  ['one','test, field','nested "quote"'],['two\nlines','b','c']]);
assert.throws(()=>[...readCSV('bad,"quote')]);
const fields='State_Name,Year,Assembly_No,Constituency_No,Constituency_Name,Position,Candidate,Party,DelimID,Poll_No,Votes,Margin,Vote_Share_Percentage\n';
const row='Punjab,2022,16,43,Test,1,"Example, A.",IND,4,0,20500,800,42.32\n';
const by='Punjab,2014,14,43,Test,1,Example,IND,4,1,20300,20,42.1\n';
const entries=resultRows(fields+row+by+row.replace('Test,1','Test,2')+row.replace('2022','1997'));
assert.equal(entries.length,2);
assert.equal(entries[0].name,'Example, A.');
assert.equal(entries[1].poll,1);
for(const bad of [row+row,row.replace(',4,0,',',3,0,'),row.replace('2022','2017'),
  by.replace('2014','2020'),row.replace('20500','NaN'),row.replace('Punjab','Other')]){
  assert.throws(()=>resultRows(fields+bad));
}
assert.equal(profileSeat('MEMBER NAME (PARTY) 43 – Example (SC) - 2022'),43);
assert.equal(profileSeat('Details here 43 - Example - 2017'),0);
assert.equal(profileSeat('No constituency marker'),0);
const savedFetch=globalThis.fetch;
let called;
globalThis.fetch=async (url,options)=>{
  called={url,options};
  return {ok:true,headers:new Map(),arrayBuffer:async()=>new Uint8Array([7,5,1]).buffer};
};
try{
  await assert.rejects(loadReturns(),/Unexpected source edition/);
  assert.equal(called.options.credentials,'omit');
  assert.equal(called.options.redirect,'error');
  assert.equal(called.options.referrerPolicy,'no-referrer');
}finally{globalThis.fetch=savedFetch;}
const candidates=names=>rosterIndex(names.map((name,i)=>({name,year:2022,poll:0,seat:i+1})));
const index=candidates(['GURDEEP SINGH','AMAN KAUR']);
assert.equal(findName('ਸਰਦਾਰ ਗੁਰਦੀਪ ਸਿੰਘ',index)?.seat,1);
assert.equal(findName('ਸਰਦਾਰ ਗੁਰਦੀਪ ਵਸੰਘ',index)?.seat,1);
assert.equal(findName('ਗੁਰਦੀਪ ਸਿੰਘ (ਦੂਜਾ ਨਾਮ)',index),null);
assert.equal(findName('1. ਗੁਰਦੀਪ ਸਿੰਘ',index),null);
assert.equal(findName('ਗੁਰਦੀਪ ਸਿੰਘ',candidates(['GURDEEP SINGH','GURDEEP SINGH EXAMPLE'])),null);
assert.equal(findName('ਗੁਰਦੀਪ ਸਿੰਘ',candidates(['GURDEEP SINGH','GURDIP SINGH'])),null);
assert.equal(findName('ਅ',index),null);
assert.equal(rosterIndex([{year:2007,poll:0},{year:2022,poll:1}]).length,0);
assert.equal(address([{t:'ਨਾਮ : ਕੀ ਸਿਹਤ ਅਤੇ ਪਰਿਵਾਰ ਭਲਾਈ ਮੰਤਰੀ ਸਕੂਲ ਦੇ ਨੇੜੇ ਬੱਸ ਸੇਵਾ'}]),'health');
assert.equal(address([{t:'ਨਾਮ : ਕੀ ਟਰਾਂਸਪੋਰਟ ਮੰਤਰੀ'}]),'transport');
assert.equal(address([{t:'ਨਾਮ : ਕੀ ਜਲ'},{t:'ਸਰੋਤ ਮੰਤਰੀ'}]),'water');
assert.equal(address([{t:'ਨਾਮ : ਕੀ ਹੋਰ ਮੰਤਰੀ ਨੇ ਸਿਹਤ ਮੰਤਰੀ ਨੂੰ ਪੁੱਛਿਆ'}]),'');
assert.equal(address([{t:'ਨਾਮ : ਕੀ ਸਿਹਤ ਵਿਭਾਗ ਵਿੱਚ'}]),'');
assert.equal(address([]),'');
