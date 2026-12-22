// Look only at the salutation before the first minister marker. Each expression
// describes a portfolio, including font substitutions in the PDF text layer.
// Topic words elsewhere in the question or reply never establish the addressee.
export const portfolios={
  agriculture:['Agriculture','ਖੇਤੀਬਾੜੀ',/^[ਖਿ]ੇਤੀਬਾੜੀ/],
  animals:['Animal husbandry','ਪਸ਼ੂ ਪਾਲਣ',/^ਪਸੂ?ਪਾਲਣ/],
  chief:['Chief Minister','ਮੁੱਖ ਮੰਤਰੀ',/^ਮੁਿ?ਖ$/],
  culture:['Cultural affairs','ਸੱਭਿਆਚਾਰਕ ਮਾਮਲੇ',/^ਸ[ਕਭ]ਭ?ਿ?ਆਚਾਰਕ/],
  defence:['Defence services welfare','ਰੱਖਿਆ ਸੇਵਾਵਾਂ ਭਲਾਈ',/^ਰਿ?[ਹਖ]ਖ?ਿ?ਆਸੇ/],
  education:['Education','ਸਿੱਖਿਆ',/^(?:[ਹਕਖਨ]ਸ[ੁਿ]?[ਹਕਖਨ]ਖਆ|ਸਿਖਿਆ|ਸਕੂਲਸਿਖਿਆ)$/],
  energy:['Energy','ਊਰਜਾ',/^ਊਰਜਾ$/],
  excise:['Excise and taxation','ਆਬਕਾਰੀ ਅਤੇ ਕਰ',/^ਆਬਕਾਰੀ/],
  food:['Food and civil supplies','ਖੁਰਾਕ ਅਤੇ ਸਿਵਲ ਸਪਲਾਈ',/^ਖੁ?ਰਾਕ/],
  forests:['Forests','ਜੰਗਲਾਤ',/^ਜੰਗਲਾਤ/],
  freedom:['Freedom fighters’ welfare','ਆਜ਼ਾਦੀ ਘੁਲਾਟੀਆਂ ਦੀ ਭਲਾਈ',/^[ਅਆ]ਜਾਦੀਘੁਲਾਟੀ/],
  health:['Health and family welfare','ਸਿਹਤ ਅਤੇ ਪਰਿਵਾਰ ਭਲਾਈ',/^(?:ਸਿਹਤ|[ਹਕਨਖ]ਸ[ਿਹ]ਤ)/],
  higher:['Higher education','ਉਚੇਰੀ ਸਿੱਖਿਆ',/^ਉਚੇਰੀ/],
  horticulture:['Horticulture','ਬਾਗਬਾਨੀ',/^ਬਾਗਬਾਨੀ/],
  housing:['Housing and urban development','ਮਕਾਨ ਉਸਾਰੀ ਅਤੇ ਸ਼ਹਿਰੀ ਵਿਕਾਸ',/^ਮਕਾਨਉਸਾਰੀ/],
  industry:['Industry and commerce','ਉਦਯੋਗ ਅਤੇ ਵਣਜ',/^ਉਦਯੋਗ/],
  investment:['Investment promotion','ਨਿਵੇਸ਼ ਪ੍ਰੋਤਸਾਹਨ',/^(?:[ਹਖ]ਨ[ਿਵ]ੇਸ|ਨਿਵੇਸ)ਪਰੋਤ/],
  labour:['Labour','ਕਿਰਤ',/^(?:[ਹਨ]ਕਰਤ|ਕਿਰਤ)$/],
  local:['Local government','ਸਥਾਨਕ ਸਰਕਾਰ',/^ਸ[ਥਿ]ਾਨਕ/],
  medical:['Medical education and research','ਮੈਡੀਕਲ ਸਿੱਖਿਆ ਅਤੇ ਖੋਜ',/^ਮੈਡੀਕਲ/],
  power:['Power','ਬਿਜਲੀ',/^(?:[ਕਹਖਨਵਸ]ਬਜਲੀ|ਬਿਜਲੀ)$/],
  prisons:['Prisons','ਜੇਲ੍ਹਾਂ',/^ਜੇਲ/],
  works:['Public works','ਲੋਕ ਨਿਰਮਾਣ',/^ਲੋਕ(?:[ਹਖਨ]ਨ|ਨਿ)ਰਮਾਣ/],
  revenue:['Revenue','ਮਾਲ',/^ਮਾਲ(?:ਅਤੇ|ਤੇ|$)/],
  rural:['Rural development','ਪੇਂਡੂ ਵਿਕਾਸ',/^(?:[ਹਖਨ]ਦ[ਹਿ]ਾਤੀ|ਦਿਹਾਤੀ|ਪੇਂਡੂ)/],
  justice:['Social justice','ਸਮਾਜਿਕ ਨਿਆਂ',/^ਸਮਾ(?:ਹਜ|ਜਿ)ਕ(?:ਹਨ|ਨਿ)ਆਂ/],
  security:['Social security','ਸਮਾਜਿਕ ਸੁਰੱਖਿਆ',/^ਸਮਾ(?:ਹਜ|ਜਿ)ਕਸ[ੁਰ]/],
  conservation:['Soil and water conservation','ਭੂਮੀ ਅਤੇ ਜਲ ਸੰਭਾਲ',/^ਭੂ?ਮੀਅਤੇਜਲ/],
  technical:['Technical education','ਤਕਨੀਕੀ ਸਿੱਖਿਆ',/^ਤਕ[ਨਿ]ੀਕੀ/],
  tourism:['Tourism','ਸੈਰ ਸਪਾਟਾ',/^ਸੈਰ-?ਸਪਾਟਾ/],
  transport:['Transport','ਟਰਾਂਸਪੋਰਟ',/^ਟਰਾਂਸਪੋਰਟ/],
  water:['Water resources','ਜਲ ਸਰੋਤ',/^ਜਲਸਰੋਤ/],
  supply:['Water supply and sanitation','ਜਲ ਸਪਲਾਈ ਅਤੇ ਸੈਨੀਟੇਸ਼ਨ',/^ਜਲਸਪਲਾਈ/]
};
export function address(question){
  const start=question.slice(0,4).map(l=>l.t).join(' ').replace(/^[^:]{1,85}:\s*/u,'')
    .replace(/^2[.]\s*[^:]{1,65}:\s*/u,'').normalize('NFD').replace(/[੍ੱ਼\s\u200b-\u200d]/gu,'')
    .replace(/ੂੰ/gu,'ੰ');
  const part=/^ਕੀ([^:;?।]{1,85}?)ਮੰਤਰੀ/u.exec(start);
  if(!part)return '';
  return Object.keys(portfolios).find(key=>portfolios[key][2].test(part[1]))||'';
}
