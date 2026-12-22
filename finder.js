'use strict';
// The source library stays accessible before, during and after a search.
const finder=(()=>{
  const indexed=new Map(), errors=new Map(), pageSize=12;
  let sources=[], parser, running, page=1, mounted=false, fileError=false;
  let requestNames=false,roster=null,matching=false,matchFailed=false,nameTools=null,matchRequest=null;
  const state={dept:'',seat:'',find:'',scope:'',date:'',kind:'',tag:'',order:'',show:''};
  const el=element, f=id=>$('find-'+id);
  function part(tag,id,cls=''){
    const node=el(tag,cls);
    node.id='find-'+id;
    return node;
  }
  function select(id,caption,options){
    const field=el('label','f-choice',caption);
    const s=part('select',id);
    for(const [value,text] of options)s.add(new Option(text,String(value)));
    s.value=state[id];
    if(s.selectedIndex<0)s.selectedIndex=0;
    s.onchange=()=>{
      state[id]=s.value;
      if(id==='date')state.tag='';
      page=1;
      update();
    };
    field.append(s);
    return field;
  }
  const selected=()=>sources.filter(d=>d.sitting_date.startsWith(state.date));
  const remaining=()=>selected().filter(d=>!indexed.has(d.id));
  function mount(list){
    if(!list.length)return;
    sources=list;
    if(!mounted){
      const params=new URLSearchParams(location.hash.slice(1));
      state.find=(params.get('find')||'').slice(0,120);
      if(/^[1-9]\d{0,2}$/.test(params.get('seat'))&&Number(params.get('seat'))<=117)state.seat=params.get('seat');
      if(/^[a-z]{2,18}$/.test(params.get('dept')))state.dept=params.get('dept');
      requestNames=params.get('names')==='1';
      const preset=new URLSearchParams(location.search);
      const date=params.get('date')||preset.get('date')||preset.get('q');
      if(date&&[4,10].includes(date.length)&&list.some(d=>d.sitting_date.startsWith(date)))state.date=date;
      for(const [id,allowed] of Object.entries({scope:['number','question','reply','member'],
        kind:['starred','unstarred'],show:['reply','reference','annex'],order:['oldest','number']})){
        if(allowed.includes(params.get(id)))state[id]=params.get(id);
      }
      if(/^\d{1,2}$/.test(params.get('tag')))state.tag=params.get('tag');
      $('sections').hidden=!(preset.has('q')||preset.has('date')||preset.has('type')||preset.has('year'));
      mounted=true;
    }
    const root=$('finder');
    root.hidden=false;
    root.replaceChildren();
    const panel=el('div','f-panel');
    const top=el('form','f-top');
    top.setAttribute('role','search');
    const label=el('label','f-phrase'),box=part('input','term');
    box.type='search';
    box.maxLength=120;
    box.autocomplete='off';
    box.value=state.find;
    box.oninput=()=>{state.find=box.value;page=1;results();};
    label.append(icon('search'),box);
    const go=part('button','go','primary');
    go.type='submit';
    top.onsubmit=e=>{e.preventDefault();if(!running)run();};
    const dates=[...new Set(list.map(d=>d.sitting_date.slice(0,4)))];
    top.append(label,select('date',say('Coverage','ਮਿਆਦ'),[
      ['',say('All sittings','ਸਾਰੀਆਂ ਬੈਠਕਾਂ')],
      ...dates.map(y=>[y,y]),...list.map(d=>[d.sitting_date,dateText(d)])]),go);
    const hints=el('div','f-hints');
    hints.append(el('span','',say('Try','ਅਜ਼ਮਾਓ')));
    for(const [en,punjabi] of [['Roads','ਸੜਕਾਂ'],['Water','ਪਾਣੀ'],['Buses','ਬੱਸਾਂ'],['Schools','ਸਕੂਲ'],['Amritsar','ਅੰਮ੍ਰਿਤਸਰ']]){
      hints.append(button(say(en,punjabi),()=>{
        state.find=box.value=say(en,punjabi);
        state.scope=state.tag=state.show=state.kind=state.dept=state.seat='';
        page=1;
        update();
        box.focus();
      }));
    }
    hints.append(button(say('Clear filters','ਫ਼ਿਲਟਰ ਹਟਾਓ'),()=>{
      for(const k in state)state[k]='';
      requestNames=false;
      page=1;
      mount(sources);
      f('term').focus();
    }));
    const message=part('div','progress');
    message.setAttribute('role','status');
    const stop=button(say('Stop','ਰੋਕੋ'),()=>running?.abort());
    stop.id='find-stop';
    const status=el('div','f-message');
    status.append(message,stop);
    panel.append(top,hints,part('div','filters','f-filters'),part('div','directory','f-directory'),status,part('div','errors'));
    const help=el('details','f-help');
    const summary=el('summary', '',say('How search works · Use a downloaded PDF','ਖੋਜ ਵਿਧੀ · ਡਾਊਨਲੋਡ ਕੀਤੀ PDF ਵਰਤੋ'));
    summary.append(icon('down'));
    help.append(summary,el('p','',say(
      'Your browser fetches the selected PDFs directly from NeVA and checks their fingerprints. The search runs in this tab and clears on reload. English topic and place terms also look for Punjabi spelling variants. Enter a name in Gurmukhi to search member headings.',
      'ਤੁਹਾਡਾ ਬ੍ਰਾਊਜ਼ਰ ਚੁਣੀਆਂ PDF ਫ਼ਾਈਲਾਂ ਸਿੱਧੀਆਂ NeVA ਤੋਂ ਲੈ ਕੇ ਜਾਂਚਦਾ ਹੈ। ਖੋਜ ਇਸ ਟੈਬ ਵਿੱਚ ਹੁੰਦੀ ਹੈ ਤੇ ਮੁੜ ਖੋਲ੍ਹਣ ਨਾਲ ਸਾਫ਼ ਹੋ ਜਾਵੇਗੀ। ਅੰਗਰੇਜ਼ੀ ਵਿਸ਼ਿਆਂ ਅਤੇ ਥਾਵਾਂ ਲਈ ਪੰਜਾਬੀ ਸ਼ਬਦ ਵੀ ਲੱਭੇ ਜਾਂਦੇ ਹਨ। ਮੈਂਬਰ ਦਾ ਨਾਮ ਗੁਰਮੁਖੀ ਵਿੱਚ ਲਿਖੋ।')),
      el('p','',say(
      'Matches use all search words within one entry. The page link marks the first term. Fonts and speaker changes can cause missed words, names or incorrect reply boundaries. Check the PDF before citing. A missing link does not establish non-response.',
      'ਹਰ ਨਤੀਜੇ ਵਿੱਚ ਖੋਜ ਦੇ ਸਾਰੇ ਸ਼ਬਦ ਹਨ। ਲਿੰਕ ਪਹਿਲੇ ਸ਼ਬਦ ਦਾ ਪੰਨਾ ਦਿਖਾਉਂਦਾ ਹੈ। ਫੌਂਟ ਜਾਂ ਬੁਲਾਰੇ ਬਦਲਣ ਨਾਲ ਸ਼ਬਦ, ਨਾਮ ਜਾਂ ਜਵਾਬ ਪੜ੍ਹਨ ਵਿੱਚ ਗ਼ਲਤੀ ਹੋ ਸਕਦੀ ਹੈ। ਹਵਾਲੇ ਤੋਂ ਪਹਿਲਾਂ PDF ਜਾਂਚੋ। ਲਿੰਕ ਨਾ ਹੋਣ ਤੋਂ ਇਹ ਸਿੱਧ ਨਹੀਂ ਹੁੰਦਾ ਕਿ ਜਵਾਬ ਨਹੀਂ ਦਿੱਤਾ ਗਿਆ।')));
    const local=el('label','f-local',say('Open listed PDFs from this device. Files stay here.','ਸੂਚੀ ਵਾਲੀਆਂ PDF ਫ਼ਾਈਲਾਂ ਆਪਣੇ ਯੰਤਰ ਉੱਤੇ ਖੋਲ੍ਹੋ। ਕੋਈ ਫ਼ਾਈਲ ਅੱਪਲੋਡ ਨਹੀਂ ਹੁੰਦੀ।'));
    const file=part('input','file');
    file.type='file';file.multiple=true;file.accept='.pdf,application/pdf';
    file.onchange=()=>{if(file.files.length&&!running)run([...file.files]);file.value='';};
    local.append(file);help.append(local);
    const browse=button('',()=>{
      $('sections').hidden=!$('sections').hidden;
      browseLabel();
      if(!$('sections').hidden)$('sections').scrollIntoView({block:'start'});
    });
    browse.id='find-browse';
    browse.setAttribute('aria-controls','sections');
    const footer=el('div','f-footer');
    const personalLink=el('a','',say('Search an Assembly folder','ਵਿਧਾਨ ਸਭਾ ਦਾ ਫੋਲਡਰ ਖੋਜੋ'));
    personalLink.href='reader.html'+(pa?'?lang=pa':'');
    footer.append(help,personalLink,browse);
    root.append(panel,part('div','matches'),footer);
    browseLabel();
    update();
  }
  function browseLabel(){
    f('browse').textContent=$('sections').hidden?say('Browse source sections','ਮੂਲ ਭਾਗ ਵੇਖੋ'):say('Hide source sections','ਮੂਲ ਭਾਗ ਲੁਕਾਓ');
    f('browse').setAttribute('aria-expanded',String(!$('sections').hidden));
  }
  async function download(doc,signal){
    const controller=new AbortController();
    const cancel=()=>controller.abort();
    signal.addEventListener('abort',cancel);
    const timer=setTimeout(cancel,45000);
    try{
      const r=await fetch(doc.url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
      if(!r.ok||Number(r.headers.get('content-length'))>20000000)throw Error('Download failed');
      const buf=await r.arrayBuffer();
      if(buf.byteLength>20000000)throw Error('Too large');
      return buf;
    }finally{
      clearTimeout(timer);
      signal.removeEventListener('abort',cancel);
    }
  }
  function attachPeople(rows){
    if(!roster)return;
    for(const r of rows)if(!('similar' in r)){
      r.similar=r.doc.assembly===16&&!r.ref?nameTools.findName(r.memberHeading,roster):null;
    }
  }
  async function loadNames(){
    if(matching)return matchRequest;
    if(roster)return;
    matching=true;matchFailed=false;
    update();
    matchRequest=(async()=>{
      try{
        const elections=await import('./elections.mjs');
        nameTools=await import('./name-search.mjs');
        roster=nameTools.rosterIndex(await elections.loadReturns(AbortSignal.timeout(30000)));
        for(const data of indexed.values())attachPeople(data);
      }catch{roster=null;matchFailed=true;}
      finally{matching=false;update();}
    })();
    return matchRequest;
  }
  function displayDirectory(){
    const bar=f('directory');
    bar.replaceChildren();
    const source=el('a','',say('TCPD data & terms','TCPD ਅੰਕੜੇ ਅਤੇ ਸ਼ਰਤਾਂ'));
    source.href='members.html'+(pa?'?lang=pa':'')+'#citation';
    source.target='_blank';source.rel='noopener noreferrer';
    if(!roster){
      const load=button(matching?say('Reading election file…','ਚੋਣ ਫ਼ਾਈਲ ਪੜ੍ਹ ਰਹੇ ਹਾਂ…'):
        say('Match 2022 names · 0.4 MB','2022 ਦੇ ਨਾਮ ਮਿਲਾਓ · 0.4 MB'),loadNames);
      load.id='find-names';load.disabled=matching;
      bar.append(load);
      if(state.seat||requestNames){
        const seat=state.seat?say('Seat ','ਸੀਟ ')+state.seat+' · ':'';
        bar.append(el('span','',seat+say('Search also loads the election file.','ਖੋਜ ਨਾਲ ਚੋਣ ਫ਼ਾਈਲ ਵੀ ਖੁੱਲ੍ਹੇਗੀ।')));
      }
      if(matchFailed)bar.append(el('span','',say('Election file unavailable. Retry or clear filters.','ਚੋਣ ਫ਼ਾਈਲ ਉਪਲਬਧ ਨਹੀਂ। ਮੁੜ ਕੋਸ਼ਿਸ਼ ਕਰੋ ਜਾਂ ਫ਼ਿਲਟਰ ਹਟਾਓ।')));
    }else{
      const opts=roster.map(r=>[String(r.seat),r.name+' · '+r.place]).sort((a,b)=>a[1].localeCompare(b[1]));
      bar.append(select('seat',say('Possible name match · 2022 election','ਸੰਭਾਵੀ ਨਾਮ ਮੇਲ · 2022 ਚੋਣ'),[
        ['',say('All names','ਸਾਰੇ ਨਾਮ')],...opts]));
      bar.append(el('span','',say('Similar spellings only. Verify who asked in the PDF. Later seat changes can affect matches.',
        'ਸਿਰਫ਼ ਮਿਲਦੇ ਹਿੱਜੇ। ਸਵਾਲ ਪੁੱਛਣ ਵਾਲੇ ਦਾ ਨਾਮ PDF ਵਿੱਚ ਜਾਂਚੋ। ਬਾਅਦ ਵਿੱਚ ਮੈਂਬਰ ਬਦਲੇ ਹੋ ਸਕਦੇ ਹਨ।')));
    }
    bar.append(source);
  }
  async function run(files){
    if(running)return;
    const queue=files||remaining();
    if(!queue.length){
      if((state.seat||requestNames)&&!roster)await loadNames();
      f('matches').scrollIntoView();return;
    }
    running=new AbortController();
    const {signal}=running;
    fileError=false;
    if(files){state.date='';f('date').value='';}
    update();
    try{
      parser ||= await import('./question-index.mjs');
      if((state.seat||requestNames)&&!roster&&!files)await loadNames();
      for(const item of queue){
        if(signal.aborted)break;
        let doc;
        try{
          let bytes;
          if(files){
            if(item.size>20000000)throw Error('Unlisted file');
            bytes=await item.arrayBuffer();
            const hash=await parser.digest(bytes);
            doc=sources.find(d=>d.sha256===hash);
            if(!doc)throw Error('Unlisted file');
            if(indexed.has(doc.id))continue;
          }else{
            doc=item;
            bytes=await download(doc,signal);
          }
          const rows=await parser.readEdition(doc,bytes,signal);
          if(signal.aborted)break;
          attachPeople(rows);
          indexed.set(doc.id,rows);
          errors.delete(doc.id);
        }catch(e){
          if(signal.aborted)break;
          if(doc)errors.set(doc.id,doc);
          else fileError=true;
        }
        update();
      }
    }catch{
      fileError=true;
    }finally{
      running=null;
      update();
    }
  }
  const current=()=>selected().flatMap(d=>indexed.get(d.id)||[]);
  function update(){
    const subset=selected(), left=remaining(), rows=current();
    const failures=left.filter(d=>errors.has(d.id));
    const n=subset.length, loaded=n-left.length;
    const busy=!!running;
    f('date').disabled=f('file').disabled=f('go').disabled=busy;
    f('stop').hidden=!busy;
    f('go').textContent=busy?say('Reading…','ਪੜ੍ਹ ਰਹੇ ਹਾਂ…'):!left.length?say('View results','ਨਤੀਜੇ ਵੇਖੋ'):
      failures.length===left.length?say('Retry','ਮੁੜ ਕੋਸ਼ਿਸ਼ ਕਰੋ'):
      (say('Search ','ਖੋਜੋ · ')+left.length+say(left.length===1?' report':' reports',' ਰਿਪੋਰਟਾਂ'));
    f('term').placeholder=state.scope==='member'?(roster?say('Member name','ਮੈਂਬਰ ਦਾ ਨਾਮ'):say('Member name in Gurmukhi','ਮੈਂਬਰ ਦਾ ਨਾਮ ਗੁਰਮੁਖੀ ਵਿੱਚ')):
      state.scope==='number'?say('Exact question number','ਸਵਾਲ ਦਾ ਪੂਰਾ ਨੰਬਰ'):
      say('Keyword, place or question number','ਸ਼ਬਦ, ਥਾਂ ਜਾਂ ਸਵਾਲ ਨੰਬਰ');
    f('term').setAttribute('aria-label',f('term').placeholder);
    const status=f('progress');
    status.textContent=busy?say('Reading official PDFs · ','ਸਰਕਾਰੀ PDF ਪੜ੍ਹ ਰਹੇ ਹਾਂ · ')+loaded+' / '+n:
      loaded?say('Reports searched','ਖੋਜੀਆਂ ਰਿਪੋਰਟਾਂ')+' · '+loaded+' / '+n+(left.length?say(' · Partial results',' · ਅਧੂਰੇ ਨਤੀਜੇ'):''):
      say('Search downloads the selected PDFs from NeVA to this tab. All reports total about 26 MB.',
          'ਖੋਜ ਲਈ ਚੁਣੀਆਂ PDF ਫ਼ਾਈਲਾਂ NeVA ਤੋਂ ਇਸ ਟੈਬ ਵਿੱਚ ਆਉਣਗੀਆਂ। ਸਾਰੀਆਂ ਰਿਪੋਰਟਾਂ ਲਗਭਗ 26 MB ਹਨ।');
    if(busy){
      const progress=el('progress');
      progress.max=n;
      progress.value=loaded;
      status.append(progress);
    }
    f('errors').replaceChildren();
    if(fileError)f('errors').append(el('p','',say('Could not open a file or start the PDF reader. Use a current browser and an exact copy of a listed PDF.',
      'ਫ਼ਾਈਲ ਜਾਂ PDF ਰੀਡਰ ਨਹੀਂ ਖੁੱਲ੍ਹਿਆ। ਨਵਾਂ ਬ੍ਰਾਊਜ਼ਰ ਅਤੇ ਸੂਚੀ ਵਾਲੀ PDF ਦੀ ਹੂਬਹੂ ਕਾਪੀ ਵਰਤੋ।')));
    if(failures.length&&!busy){
      f('errors').append(el('p','',say('Could not load or verify these editions. Retry or open the original.',
        'ਇਹ ਰਿਪੋਰਟਾਂ ਲੋਡ ਜਾਂ ਤਸਦੀਕ ਨਹੀਂ ਹੋ ਸਕੀਆਂ। ਮੁੜ ਕੋਸ਼ਿਸ਼ ਕਰੋ ਜਾਂ ਮੂਲ ਦਸਤਾਵੇਜ਼ ਵੇਖੋ।')));
      for(const d of failures){
        const a=link(d.url);
        a.textContent=dateText(d);
        f('errors').append(a);
      }
    }
    const filters=f('filters');
    const tags=new Set(rows.flatMap(r=>r.tags));
    const tagOptions=[...tags].map(i=>[i,parser.terms[i][pa]]).sort((a,b)=>a[1].localeCompare(b[1]));
    if(state.tag!==''&&parser?.terms[+state.tag]&&!tags.has(+state.tag))tagOptions.unshift([state.tag,parser.terms[+state.tag][pa]]);
    if(parser&&state.tag&&!parser.terms[+state.tag])state.tag='';
    filters.replaceChildren(
      select('scope',say('Search in','ਖੋਜ ਖੇਤਰ'),[['',say('All fields','ਸਭ ਖੇਤਰ')],['question',say('Question','ਸਵਾਲ')],['reply',say('Possible reply','ਸੰਭਾਵੀ ਜਵਾਬ')],['member',say('Member heading','ਮੈਂਬਰ ਦਾ ਨਾਮ')],['number',say('Number only','ਸਿਰਫ਼ ਨੰਬਰ')]]),
      select('kind',say('Question type','ਸਵਾਲ ਦੀ ਕਿਸਮ'),[['',say('Both types','ਦੋਵੇਂ ਕਿਸਮਾਂ')],['starred',t('starred')],['unstarred',t('unstarred')]]),
      select('show',say('Page links','ਪੰਨਿਆਂ ਦੇ ਲਿੰਕ'),[['',say('All entries','ਸਾਰੇ ਹਵਾਲੇ')],['reply',say('Possible reply','ਸੰਭਾਵੀ ਜਵਾਬ')],['reference',say('Reference only','ਕੇਵਲ ਜ਼ਿਕਰ')],['annex',say('Annexure','ਅੰਤਿਕਾ')]]));
    if(rows.length)filters.append(
      select('tag',say('Question keywords','ਸਵਾਲ ਦੇ ਸ਼ਬਦ'),[['',say('All keywords','ਸਾਰੇ ਸ਼ਬਦ')],...tagOptions]),
      select('order',say('Order','ਕ੍ਰਮ'),[['',say('Newest first','ਨਵੀਆਂ ਪਹਿਲਾਂ')],['oldest',say('Oldest first','ਪੁਰਾਣੀਆਂ ਪਹਿਲਾਂ')],['number',say('Question no.','ਸਵਾਲ ਨੰਬਰ')]]));
    if(parser&&state.dept&&state.dept!=='unknown'&&!Object.hasOwn(parser.portfolios,state.dept))state.dept='';
    if(parser&&(rows.length||state.dept)){
      const depts=Object.entries(parser.portfolios).map(([id,labels])=>[id,labels[pa]])
        .sort((a,b)=>a[1].localeCompare(b[1]));
      filters.append(select('dept',say('Portfolio addressed','ਸੰਬੋਧਿਤ ਵਿਭਾਗ'),[['',say('All portfolios','ਸਾਰੇ ਵਿਭਾਗ')],...depts,['unknown',say('Unclassified','ਅਣਪਛਾਤੇ')]]));
    }else if(state.dept){
      filters.append(el('span','f-choice',say('Portfolio filter · ','ਵਿਭਾਗ ਫ਼ਿਲਟਰ · ')+state.dept));
    }
    displayDirectory();
    results();
  }
  function results(){
    const holder=f('matches'),rows=current();
    holder.replaceChildren();
    if(!rows.length){
      if(!running){
        const avail=el('div','f-sources');
        const note=el('div');
        note.append(el('h2','',say('Available sittings','ਉਪਲਬਧ ਬੈਠਕਾਂ')),
          el('p','',say('Choose a date to search one report or open its Question Hour pages on NeVA.',
            'ਇੱਕ ਰਿਪੋਰਟ ਵਿੱਚ ਖੋਜਣ ਲਈ ਮਿਤੀ ਚੁਣੋ ਜਾਂ NeVA ਉੱਤੇ ਪ੍ਰਸ਼ਨ ਕਾਲ ਦੇ ਪੰਨੇ ਖੋਲ੍ਹੋ।')));
        const dates=el('div','f-days');
        for(const d of sources){
          const group=el('div');
          const choose=button(dateText(d),()=>{
            state.date=f('date').value=d.sitting_date;
            state.tag='';page=1;update();f('go').focus();
          });
          choose.setAttribute('aria-pressed',String(state.date===d.sitting_date));
          const a=link(d.url+'#page='+d.sections.starred.pdf_page);
          a.setAttribute('aria-label',dateText(d)+' · NeVA PDF');
          a.append(icon('external'));
          group.append(choose,a);dates.append(group);
        }
        avail.append(note,dates);holder.append(avail);
      }
      return;
    }
    if((state.seat||requestNames)&&!roster){
      holder.append(el('p','empty',matching?say('Checking name spellings…','ਨਾਮ ਦੇ ਹਿੱਜੇ ਜਾਂਚ ਰਹੇ ਹਾਂ…'):
        say('Load the election file or clear the seat filter.','ਚੋਣ ਫ਼ਾਈਲ ਖੋਲ੍ਹੋ ਜਾਂ ਸੀਟ ਫ਼ਿਲਟਰ ਹਟਾਓ।')));
      return;
    }
    const words=parser.queryWords(state.find);
    const matches=[];
    for(const r of rows){
      if(state.kind&&r.type!==state.kind||state.tag!==''&&!r.tags.includes(Number(state.tag)))continue;
      if(state.show==='reply'&&!r.replyPage||state.show==='reference'&&!r.ref||state.show==='annex'&&!r.annex)continue;
      if(state.dept&&state.dept!==(r.department||'unknown')||state.seat&&r.similar?.seat!==+state.seat)continue;
      const memberWords=r.similar&&(!state.scope||state.scope==='member')?
        (r.similar.name+(state.scope==='member'?' '+r.similar.place:'')).toLowerCase():'';
      const requested=memberWords?words.filter(([word])=>!/^[a-z]+$/.test(word)||!memberWords.includes(word)):words;
      const hit=parser.match(r,requested,state.scope);
      if(hit)matches.push({r,hit});
    }
    if(state.order==='number')matches.sort((a,b)=>Number(a.r.number)-Number(b.r.number));
    if(state.order==='oldest')matches.sort((a,b)=>a.r.doc.sitting_date.localeCompare(b.r.doc.sitting_date));
    const head=el('div','f-count'),count=el('h2','',matches.length+say(' of ',' / ')+rows.length+say(' entries',' ਹਵਾਲੇ'));
    count.setAttribute('role','status');
    const share=button(say('Copy search','ਖੋਜ ਲਿੰਕ ਕਾਪੀ ਕਰੋ'),async()=>{
      const url=new URL(location.pathname,location.origin);
      if(pa)url.searchParams.set('lang','pa');
      const params=new URLSearchParams(Object.entries(state).filter(([,v])=>v));
      if(roster&&!state.seat)params.set('names','1');
      url.hash=params.toString();
      try{
        await navigator.clipboard.writeText(url.href);
        share.textContent=say('Link copied','ਲਿੰਕ ਕਾਪੀ ਹੋਇਆ');
      }catch{window.prompt(say('Copy this link','ਇਹ ਲਿੰਕ ਕਾਪੀ ਕਰੋ'),url.href);}
    },'copy');
    head.append(count,share);
    if(matches.length){
      const download=button(say('Export citations','ਹਵਾਲੇ ਲਓ')+' · CSV',()=>saveCSV(matches),'file');
      download.id='find-csv';
      head.append(download);
    }
    holder.append(head);
    if(!matches.length){
      holder.append(el('p','empty',say('No matches in the reports read so far. Try another spelling or clear filters. Some names cannot be matched.',
        'ਹੁਣ ਤੱਕ ਪੜ੍ਹੀਆਂ ਰਿਪੋਰਟਾਂ ਵਿੱਚ ਕੋਈ ਮੇਲ ਨਹੀਂ। ਹੋਰ ਸ਼ਬਦ ਵਰਤੋ ਜਾਂ ਫ਼ਿਲਟਰ ਹਟਾਓ।')));
      return;
    }
    const layout=el('div','f-layout'),list=el('div','f-list');
    holder.append(el('p','f-warning',say('Automatic page matches. Check the original before citing. Numbers may repeat across sittings.',
      'ਆਪਣੇ ਆਪ ਲੱਭੇ ਪੰਨੇ। ਹਵਾਲਾ ਦੇਣ ਤੋਂ ਪਹਿਲਾਂ ਮੂਲ ਪੰਨਾ ਵੇਖੋ। ਵੱਖਰੀਆਂ ਬੈਠਕਾਂ ਵਿੱਚ ਇੱਕੋ ਨੰਬਰ ਹੋ ਸਕਦਾ ਹੈ।')));
    const total=Math.ceil(matches.length/pageSize);
    page=Math.min(total,page);
    for(const entry of matches.slice((page-1)*pageSize,page*pageSize))list.append(card(entry,rows));
    if(total>1){
      const nav=el('div','f-pager');
      function move(change){
        page+=change;results();holder.scrollIntoView({block:'start'});
      }
      const prev=button(say('Previous','ਪਿਛਲਾ'),()=>move(-1)),next=button(say('Next','ਅੱਗੇ'),()=>move(1));
      prev.disabled=page===1;next.disabled=page===total;
      nav.append(prev,page+' / '+total,next);
      list.append(nav);
    }
    layout.append(list,breakdown(matches));
    holder.append(layout);
  }
  function breakdown(matches){
    const aside=el('section','f-counts');
    aside.append(el('h3','',say('Matching entries','ਮੇਲ ਖਾਂਦੇ ਹਵਾਲੇ')));
    const tally=fn=>matches.filter(({r})=>fn(r)).length;
    for(const [label,value] of [[t('starred'),tally(r=>r.type==='starred')],[t('unstarred'),tally(r=>r.type==='unstarred')],
          [say('Possible reply links','ਸੰਭਾਵੀ ਜਵਾਬ ਦੇ ਲਿੰਕ'),tally(r=>r.replyPage)],[say('Reference only','ਕੇਵਲ ਜ਼ਿਕਰ'),tally(r=>r.ref)]]){
      const row=el('div','',label);
      row.append(el('strong','',String(value)));aside.append(row);
    }
    aside.append(el('h3','',say('By sitting','ਬੈਠਕ ਮੁਤਾਬਕ')));
    const counts=selected().filter(d=>indexed.has(d.id)).map(d=>[d,tally(r=>r.doc===d)]);
    const max=Math.max(...counts.map(([,v])=>v),1);
    for(const [d,value] of counts){
      const day=button(dateText(d),()=>{
        state.date=f('date').value=state.date===d.sitting_date?'':d.sitting_date;page=1;update();
        f('matches').scrollIntoView();
      });
      day.setAttribute('aria-pressed',String(state.date===d.sitting_date));
      const bar=el('span');
      bar.style.width=100*value/max+'%';
      day.append(el('strong','',String(value)),bar);
      aside.append(day);
    }
    const groups=new Map();
    for(const {r} of matches){
      const id=r.department||'unknown';
      groups.set(id,(groups.get(id)||0)+1);
    }
    const dist=[...groups].sort((a,b)=>b[1]-a[1]);
    const chart=el('div','f-bars');
    aside.append(el('h3','',say('Portfolio matches','ਸੰਭਾਵੀ ਵਿਭਾਗ')),chart);
    function draw(expanded){
      chart.replaceChildren();
      for(const [id,count] of dist.slice(0,expanded?dist.length:6)){
        const label=id==='unknown'?say('Unclassified','ਅਣਪਛਾਤੇ'):parser.portfolios[id][pa];
        const b=button(label,()=>{
          state.dept=state.dept===id?'':id;page=1;update();f('matches').scrollIntoView();
        });
        b.setAttribute('aria-pressed',String(state.dept===id));
        const line=el('span');
        line.style.width=100*count/dist[0][1]+'%';
        b.append(el('strong','',String(count)),line);chart.append(b);
      }
      if(dist.length>6){
        const more=button(expanded?say('Show fewer','ਘੱਟ ਵੇਖੋ'):say('Show all','ਸਾਰੇ ਵੇਖੋ')+' · '+dist.length,()=>draw(!expanded));
        more.className='f-more';more.setAttribute('aria-expanded',String(expanded));
        chart.append(more);
      }
    }
    draw(false);
    aside.append(el('p','',say('Only loaded reports are counted. A reference may point to a question on another date.',
      'ਸਿਰਫ਼ ਲੋਡ ਕੀਤੀਆਂ ਰਿਪੋਰਟਾਂ ਗਿਣੀਆਂ ਹਨ। ਜ਼ਿਕਰ ਕਿਸੇ ਹੋਰ ਮਿਤੀ ਦੇ ਸਵਾਲ ਦਾ ਵੀ ਹੋ ਸਕਦਾ ਹੈ।')));
    return aside;
  }
  function card({r,hit},rows){
    const box=el('article','f-entry');
    const type=r.type==='starred'?say('Starred','ਤਾਰਾ ਲੱਗਾ'):say('Unstarred','ਬਿਨਾਂ ਤਾਰੇ ਵਾਲਾ');
    const heading=el('div','f-id');
    heading.append(el('h3','',say('Question ','ਸਵਾਲ ')+r.number),el('span','',type),
      el('small','',dateText(r.doc)+' · '+t(r.doc.edition)));
    box.append(heading);
    if(r.department||r.similar){
      const detail=el('div','f-context');
      if(r.department){
        const title=parser.portfolios[r.department][pa];
        const dept=button(title,()=>{state.dept=r.department;page=1;update();f('filters').scrollIntoView();});
        const block=el('span','',say('Portfolio match · ','ਸੰਭਾਵੀ ਵਿਭਾਗ · '));block.append(dept);detail.append(block);
      }
      if(r.similar){
        const block=el('span','',say('Similar 2022 name · ','2022 ਦਾ ਮਿਲਦਾ ਨਾਮ · '));
        const a=el('a','',r.similar.name+' · '+r.similar.place);
        a.href='members.html'+(pa?'?lang=pa':'')+'#year=2022&seat=4-'+r.similar.seat;
        a.target='_blank';a.rel='noopener noreferrer';
        block.append(a);detail.append(block);
      }
      box.append(detail);
    }
    const tags=el('div','f-tags');
    if(r.ref)tags.textContent=say('Reference only','ਕੇਵਲ ਜ਼ਿਕਰ');
    else if(r.tags.length){
      for(const id of r.tags)tags.append(button(parser.terms[id][pa],()=>{
        state.tag=String(id);page=1;update();f('matches').scrollIntoView();
      }));
    }else tags.textContent=say('Check the original for the subject','ਵਿਸ਼ੇ ਲਈ ਮੂਲ ਪੰਨਾ ਵੇਖੋ');
    const links=el('div','f-links');
    function add(label,p,doc=r.doc){
      const a=link(doc.url+'#page='+p);
      a.textContent=label+' · '+t('pdf')+' '+p;
      a.append(icon('external'));
      links.append(a);
    }
    add(r.ref?say('Reference','ਹਵਾਲਾ'):r.annex?say('Annexure','ਅੰਤਿਕਾ'):say('Question','ਸਵਾਲ'),r.p);
    if(r.replyPage)add(say('Possible reply','ਸੰਭਾਵੀ ਜਵਾਬ'),r.replyPage);
    if(r.earlier)add(say('First mention','ਪਹਿਲਾ ਜ਼ਿਕਰ'),r.earlier);
    if(hit!==r.p&&hit!==r.replyPage)add(say('Keyword','ਸ਼ਬਦ'),hit);
    for(const other of rows){
      if(r!==other&&r.number===other.number&&r.type===other.type&&r.doc.session===other.doc.session&&r.doc.assembly===other.doc.assembly){
        add(say('Same number','ਉਹੀ ਨੰਬਰ')+' · '+dateText(other.doc),other.p,other.doc);
      }
    }
    const cite=button(say('Copy citation','ਹਵਾਲਾ ਕਾਪੀ ਕਰੋ'),async()=>{
      const source=['Punjab Vidhan Sabha',dateText(r.doc),t(r.doc.edition),type+' '+r.number,
        r.ref?say('Reference','ਹਵਾਲਾ'):r.annex?say('Annexure','ਅੰਤਿਕਾ'):say('Question','ਸਵਾਲ'),
        t('pdf')+' '+r.p,r.doc.url+'#page='+r.p].join(' · ');
      try{
        await navigator.clipboard.writeText(source);
        cite.textContent=say('Copied','ਕਾਪੀ ਹੋਇਆ');
      }catch{window.prompt(say('Copy citation','ਹਵਾਲਾ ਕਾਪੀ ਕਰੋ'),source);}
    },'copy');
    links.append(cite);
    box.append(tags,links);
    return box;
  }
  function saveCSV(matches){
    const lines=['sitting_date,assembly,session,edition,question_type,number,entry_kind,source,possible_reply,first_mention,match,sha256,verification,possible_portfolio,similar_name_2022_seat'];
    for(const {r,hit} of matches){
      const d=r.doc,url=p=>p?d.url+'#page='+p:'';
      lines.push([d.sitting_date,d.assembly,d.session,d.edition,r.type,r.number,
        r.ref?'reference':r.annex?'annexure':'heading',url(r.p),url(r.replyPage),url(r.earlier),url(hit),
        d.sha256,'automated_check_original',parser.portfolios[r.department]?.[0]||'',r.similar?.seat||''].join(','));
    }
    const a=el('a');
    a.download='punjab-question-citations.csv';
    a.href=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/csv;charset=utf-8'}));
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }
  return {mount};
})();
