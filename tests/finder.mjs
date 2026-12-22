import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { pageLines, endsBusiness, indexReport, prepare, queryWords, match, readEdition } from '../web/question-index.mjs';

if(!globalThis.crypto)globalThis.crypto=webcrypto;
const source={id:'example',sha256:'a'.repeat(64)};
const lines=(p,...texts)=>texts.map(t=>({p,x:75,t}));
const begin='STARRED QUESTIONS AND ANSWERS',end='MATTERS RAISED DURING ZERO HOUR';
const question='*9991. ਸਰਦਾਰ ਉਦਾਹਰਨ ਵਸੰਘ : ਸਕੂਲ';
const member='ਸਰਦਾਰ ਮਿਸਾਲ : ਸੜਕਾਂ';
const main=[
  ...lines(2,question,begin,'*9991. 1. ਸਰਦਾਰ ਉਦਾਹਰਨ ਵਸੰਘ : ਸਕੂਲ','2. ਨਾਮ ਕੌਰ :','ਡੇਰਾ ਬੱਸੀ'),
  ...lines(3,member),...lines(4,'ਪਾਣੀ','ਬੁਲਾਰਾ : ਬੱਸਾਂ','ਨਿਸ਼ਾਨ ਵਾਲਾ ਪ੍ਰਸ਼ਨ ਨੰਬਰ *9992'),
  ...lines(5,'UNSTARRED QUESTIONS AND ANSWERS','9993. ਸਰਦਾਰ ਨਾਮ : ਬੱਸਾਂ',member,end,'9994. ਸਰਦਾਰ ਨਾਮ : ਛੱਪੜ')
];
const annex=lines(17,begin,'*9992. ਸਰਦਾਰ ਨਾਮ : ਬਿਜਲੀ',member);
const base=indexReport(source,{main});
assert.equal(base.length,3);
assert.equal(base[1].ref,true);
assert.equal(base[1].replyPage,null);
const [a,b,c]=indexReport(source,{main,annex}).map(prepare);
assert.equal(a.replyPage,3);
assert.equal(a.type,'starred');
assert.equal(c.type,'unstarred');
assert.equal(b.p,17);
assert.equal(b.earlier,4);
assert.equal(b.annex,true);
assert.equal(b.ref,false);
assert.equal(match(a,queryWords('schools roads'),''),2);
assert.equal(match(a,queryWords('schools'),'reply'),0);
assert.equal(match(a,queryWords('ਸਕੂਲ'),'question'),2);
assert.equal(match(a,queryWords('water'),'reply'),4);
assert.equal(match(a,queryWords('ਬੱਸ'),''),0);
assert.equal(match(c,queryWords('bus'),'question'),5);
assert.equal(match(a,queryWords('Dera Bassi'),'question'),2);
assert.equal(match(a,queryWords('ਸਿੰਘ'),'member'),2);
assert.equal(match(a,queryWords('ਕੌਰ'),'member'),2);
assert.equal(match(a,queryWords('੯੯੯੧'),'number'),2);
assert.equal(match(a,queryWords('99'),'number'),0);
assert.equal(match(b,queryWords('electricity'),'question'),17);
assert.throws(()=>indexReport(source,{main:lines(5,begin,question)}),/incomplete/);
assert.throws(()=>indexReport(source,{main:lines(5,begin,question,question,end)}),/Ambiguous/);
assert.throws(()=>indexReport(source,{main,annex:lines(19,begin,question)}),/Unmatched/);
assert.equal(endsBusiness(main),true);
const item=(str,x,y)=>({str,width:12,transform:[1,0,0,1,x,y]});
assert.deepEqual(pageLines([item('second',40,85),item('line',65,96),item('first',40,97)],3),
  [{p:3,x:40,t:'first line'},{p:3,x:40,t:'second'}]);
await assert.rejects(readEdition(source,new Uint8Array([7,9]),new AbortController().signal),/Edition changed/);
