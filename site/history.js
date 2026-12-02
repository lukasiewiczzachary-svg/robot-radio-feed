;(()=>{'use strict';
 const B='/robot-radio-feed', params=new URLSearchParams(location.search), by=id=>document.getElementById('rr-history-'+id);
 const es=document.documentElement.lang==='es', requested=params.get('lang');
 const language=/^[a-z]{2,3}(?:-[a-z0-9]{2,8}){0,2}$/.test(requested||'')?requested:es?'es':'en';
 const t=(a,b)=>es?b:a;
 const fmt=(locale,opts)=>new Intl.DateTimeFormat(locale,opts);
 const today=Object.fromEntries(fmt('en-US',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts().map(p=>[p.type,Number(p.value)]));
 const UTC=(m,d,y=2000)=>new Date(Date.UTC(y,m-1,d)), date=(m,d,y,opts)=>fmt(t('en-US','es'),{timeZone:'UTC',...opts}).format(UTC(m,d,y));
 const el=(tag,txt,cls)=>Object.assign(document.createElement(tag),{textContent:txt,className:cls||''});
 const a=(href,txt)=>Object.assign(el('a',txt),{href});
 const pad=x=>String(x).padStart(2,'0');
 const max=m=>new Date(Date.UTC(2000,m,0)).getUTCDate();
 const safe=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
 // The production catalog supplies independently reviewed article sources.
 const sourceURL=value=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&u.hostname.includes('.')?u.href:''}catch{return ''}};
 const localAudio=value=>{try{const u=new URL(value,location.origin);return u.origin===location.origin&&!u.search&&!u.hash&&/^\/robot-radio-feed\/audio\/[a-z0-9-]+\.mp3$/.test(u.pathname)?u.href:''}catch{return ''}};
 const listenKeys=new Set();let listenUnavailable=false;
 const identity=(show,lang,guid,url)=>JSON.stringify([show,lang,guid,url]);
 const audioURL=row=>{
   const url=row.audio?.url&&localAudio(row.audio.url);
   if(!url)return '';
   const guid=row.audio.id||new URL(url).pathname.split('/').at(-1).slice(0,-4);
   return listenKeys.has(identity(row.show,row.lang,guid,url))?url:'';
 };
 const srcText=t('Original source','Fuente original'), listen=t('Listen','Escuchar');
 const pattern=/^(\d{4})-(\d{2})-(\d{2})$/;
 // Editorial milestone: independently dated by NASA, separate from archive publication dates.
 const milestone={month:11,day:29,year:1961,href:'https://www.nasa.gov/missions/project-mercury/project-mercury-uncrewed-missions/'};
 let records=null, failed=false;
 let m=/^\d{1,2}$/.test(params.get('month')||'')?Number(params.get('month')):today.month;
 if(m<1||m>12)m=today.month;
 let d=/^\d{1,2}$/.test(params.get('day')||'')?Number(params.get('day')):today.day;
 if(d<1||d>max(m))d=Math.min(today.day,max(m));
 const setOptions=(where,amount,selected,label)=>{where.replaceChildren(...Array.from({length:amount},(_,i)=>new Option(label(i+1),i+1)));where.value=selected};
 setOptions(by('month'),12,m,i=>date(i,1,2000,{month:'long'}));
 const refreshDays=()=>setOptions(by('day'),max(m),d,String);
 refreshDays();
 const change=()=>{const u=new URL(location.href);u.searchParams.set('month',pad(m));u.searchParams.set('day',pad(d));history.replaceState(null,'',u);render()};
 const story=row=>{
   const card=el('article','','rr-history-story'), path=B+'/articles/'+row.show+'/'+row.lang+'/'+row.key+'/';
   const heading=el('h4','');heading.append(a(path,row.title));card.append(heading);
   const dateLabel=t('Original source date: ','Fecha de la fuente original: ');
   card.append(el('p',dateLabel+date(m,d,Number(row.original.slice(0,4)),{dateStyle:'long'}),'rr-history-meta'));
   if(row.description)card.append(el('p',row.description));
   const links=el('p','','rr-history-links');links.append(a(sourceURL(row.source),srcText));
   const audio=audioURL(row);if(audio)links.append(a(audio,listen));else links.append(el('span',listenUnavailable&&row.audio?t('Audio status unavailable','Estado del audio no disponible'):t('Article only','Solo artículo')));
   card.append(links);return card;
 };
 function render(){
   by('date').textContent=date(m,d,2000,{month:'long',day:'numeric'});
   const out=by('stories'), status=by('status');out.replaceChildren();
   if(failed){status.textContent=t('The archive could not be loaded. Please try again.','No se pudo cargar el archivo. Inténtalo de nuevo.');return}
   if(!records){status.textContent=t('Loading archive…','Cargando el archivo…');return}
   const matches=records.filter(r=>r.original.slice(5)===pad(m)+'-'+pad(d)).sort((a,b)=>b.original.localeCompare(a.original)||a.title.localeCompare(b.title));
   const showMilestone=m===milestone.month&&d===milestone.day&&/^(en|es)(-|$)/.test(language);
   if(showMilestone){
     const note=el('article','','rr-history-story rr-history-milestone');
     note.append(el('h3',t('Historical milestone','Hito histórico'),'rr-history-year'));
     note.append(el('h4',t('Mercury puts its orbital systems to the test','Mercury pone a prueba sus sistemas en órbita')));
     note.append(el('p',t('Event date: ','Fecha del acontecimiento: ')+date(m,d,milestone.year,{dateStyle:'long'}),'rr-history-meta'));
     note.append(el('p',t('Mercury-Atlas 5 completed two orbits with Enos aboard, testing the capsule’s systems before the first U.S. crewed orbital flight. NASA ended the mission one orbit early after technical problems.','Mercury-Atlas 5 completó dos órbitas con Enos a bordo y puso a prueba los sistemas de la cápsula antes del primer vuelo orbital tripulado de Estados Unidos. La NASA acortó la misión en una órbita por problemas técnicos.')));
     note.append(a(milestone.href,t('NASA mission record','Registro de la misión de la NASA')));out.append(note);
     const patent=el('article','','rr-history-story rr-history-milestone');
     patent.append(el('h4',t('Patent granted for a tendon-driven robotic hand','Patente concedida para una mano robótica accionada por tendones')));
     patent.append(el('p',t('Event date: ','Fecha del acontecimiento: ')+date(m,d,2016,{dateStyle:'long'}),'rr-history-meta'));
     patent.append(el('p',t('U.S. Patent 9505134 documents a lower robotic arm with fingers driven by tendons. This is the grant date, not a deployment date.','La patente estadounidense 9505134 documenta un antebrazo robótico con dedos accionados por tendones. Es la fecha de concesión, no la de su puesta en servicio.')));
     patent.append(a('https://ntrs.nasa.gov/citations/20160014462',t('NASA patent record','Registro de la patente en la NASA')));out.append(patent);
   }
   if(!matches.length){status.textContent=showMilestone?'':t('No published archive stories in this language for this date. Try another day.','No hay historias publicadas en este idioma para esta fecha. Prueba con otro día.');return}
   const playable=matches.filter(audioURL).length;
   status.textContent=(matches.length===1?t('1 story','1 historia'):matches.length+t(' stories',' historias'))+' · '+(listenUnavailable?t('audio status unavailable','estado del audio no disponible'):playable+t(' with audio',' con audio'));let year='', group;
   for(const row of matches){const y=row.original.slice(0,4);if(y!==year){year=y;group=el('div','');group.append(el('h3',year,'rr-history-year'));out.append(group)}group.append(story(row))}
 }
 by('picker').onsubmit=e=>e.preventDefault();
 by('month').onchange=()=>{m=Number(by('month').value);d=Math.min(d,max(m));refreshDays();change()};
 by('day').onchange=()=>{d=Number(by('day').value);change()};
 by('today').onclick=()=>{m=today.month;d=today.day;by('month').value=m;refreshDays();change()};
 render();
 const read=path=>fetch(B+'/'+path).then(r=>{if(!r.ok)throw Error(r.status);return r.json()});
 Promise.all([read('site/catalog.json'),read('site/listen-index.json').catch(()=>null)]).then(([data,queue])=>{
   listenUnavailable=!Array.isArray(queue);
   for(const entry of listenUnavailable?[]:queue){
     const url=entry?.audio&&localAudio(entry.audio);
     if(url&&entry.guid&&Number(entry.duration)>0)listenKeys.add(identity(entry.show,entry.lang,entry.guid,url));
   }
   const seen=new Set();
   records=data.filter(r=>{if(!r||r.lang!==language||!safe.test(r.show)||!safe.test(r.key)||!r.title||!pattern.test(r.original)||!pattern.test(r.published)||!sourceURL(r.source))return false;
     const [,y,m,d]=r.original.match(pattern).map(Number);
     if(y<1700||y>=today.year||UTC(m,d,y).toISOString().slice(0,10)!==r.original||r.original>r.published)return false;
     const key=r.show+'/'+r.key;if(seen.has(key))return false;seen.add(key);return true;
   });render();
 }).catch(()=>{failed=true;render()});
})();
