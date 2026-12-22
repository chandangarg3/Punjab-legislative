// Search aid only. Compare the whole heading with the election roll by sound.
// Exclude initials, substitutions and abbreviated names that cover multiple seats.
const consonants={
  ਕ:'k',ਖ:'k',ਗ:'g',ਘ:'g',ਙ:'n',ਚ:'c',ਛ:'c',ਜ:'j',ਝ:'j',ਞ:'n',
  ਟ:'t',ਠ:'t',ਡ:'d',ਢ:'d',ਣ:'n',ਤ:'t',ਥ:'t',ਦ:'d',ਧ:'d',ਨ:'n',
  ਪ:'p',ਫ:'f',ਬ:'b',ਭ:'b',ਮ:'m',ਯ:'y',ਰ:'r',ਲ:'l',ਵ:'v',ੜ:'r',
  ਸ:'s',ਹ:'h','ੰ':'n','ਂ':'n'
};
function plain(text){
  return text.toLowerCase().normalize('NFD').replace(/[੍ੱ਼\u200b-\u200d]/gu,'')
    .replace(/ੂੰ/gu,'ੰ').replace(/\s+/gu,' ').trim();
}
function compress(text){
  return text.replace(/[^a-z]/g,'').replace(/([a-z])\1+/g,'$1');
}
export function nameKey(name){
  const value=plain(name);
  if(/[\u0a00-\u0a7f]/u.test(value)){
    const short=value.replace(/^\d[.]\s*/,'')
      .replace(/^(?:ਸਰ[ਦ ]ਾਰ(?:ਨੀ)?|ਸ[ਰਿ]ੀ(?:ਮਤੀ)?|ਡਾਕਟਰ|ਿਾਕਟਰ|ਪਰੋਫੈਸਰ|ਪਿੋਫ ਸਰ|ਪ੍ਰੋ|[ਵਸਹਪ]ਪਿੰਸੀਪਲ|[ਸਵਹਪ]?ਪਰੰ?ਸੀਪਲ|ਪਿ[ੋੰ]ਫੈਸਰ)\s+/u,'')
      .replace(/(?:[ਹਵਕਨਸਖ]ਸਿ?ੰਘ|ਸਿੰਘ)/gu,'ਸੰਘ')
      .replace(/ਸੰਘ [ਹਵਸ]ਗ/gu,'ਸੰਘ ਗ');
    return compress(Array.from(short,c=>consonants[c]||'').join(''));
  }
  return compress(value.replace(/^(?:dr|shri|mrs|mr|prof|adv|smt)[.]?\s+/,'').replace(/\(.*?\)/g,'')
    .replace(/\s+dr[.]?$/,'').replace(/y$/,'')
    .replace(/([ckgjtdpb])h+/g,'$1').replace(/sh/g,'s').replace(/ph/g,'f')
    .replace(/w/g,'v').replace(/z/g,'j').replace(/[aeiou]/g,''));
}
function distance(a,b){
  let costs=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=0;i<a.length;i++){
    const next=[i+1];
    for(let j=0;j<b.length;j++)next.push(Math.min(next[j]+1,costs[j+1]+1,costs[j]+Number(a[i]!==b[j])));
    costs=next;
  }
  return costs[b.length];
}
export function rosterIndex(returns){
  return returns.filter(r=>r.year===2022&&r.poll===0).map(r=>({...r,key:nameKey(r.name)}));
}
export function findName(heading,index){
  if(!heading||/[()\d]/u.test(heading)||heading.length>65)return null;
  const word=nameKey(heading);
  if(word.length<4||word.length>28)return null;
  const close=index.map(person=>({person,d:distance(word,person.key)})).sort((a,b)=>a.d-b.d);
  if(!close.length)return null;
  const {person,d}=close[0];
  const budget=word.length>=7?1:0;
  if(d>budget||close[1]?.d<=d+1)return null;
  if(word[0]!==person.key[0]&&!(word.length>=8&&word.slice(1)===person.key))return null;
  if(index.some(other=>other!==person&&other.key.startsWith(person.key)))return null;
  return person;
}
