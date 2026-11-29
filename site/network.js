(()=>{'use strict';
const B='/robot-radio-feed', l=document.body.dataset.lang, v=document.body.dataset.view, t=window.RR_LOCALES[l], qs=new URLSearchParams(location.search), show=qs.get('show'), query=(qs.get('q')||'').trim();
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase(l), by=id=>document.getElementById(id), route=(view='')=>B+(l==='es'?'/es':'')+'/'+(view?view+'/':''), load=async path=>{const r=await fetch(B+'/'+path);if(!r.ok)throw new Error('HTTP '+r.status);return r};
const el=(tag,text,cls)=>{const x=document.createElement(tag);if(text)x.textContent=text;if(cls)x.className=cls;return x}, link=(href,text,cls)=>Object.assign(el('a',text,cls),{href}), msg=(id,key)=>by(id)?.replaceChildren(el('p',t[key],'muted')), article=a=>B+'/articles/'+a.show+'/'+l+'/'+a.key+'/', find=(hay)=>!query||norm(hay).includes(norm(query));
try{const p=localStorage.getItem('rr.interface.locale');if(v==='home'&&l==='en'&&p==='es'&&!qs.has('lang')){location.replace(B+'/es/'+location.search+location.hash);return;}if(v==='home'&&l==='es')localStorage.setItem('rr.interface.locale','es')}catch{}
document.querySelectorAll('[data-locale-choice]').forEach(a=>{if(v!=='article'&&location.search){const dest=new URL(a.href);for(const k of ['show','q','sort','period','topic','date'])if(qs.has(k))dest.searchParams.set(k,qs.get(k));a.href=dest.href}if(location.hash==='#all-stories'&&(v==='home'||v==='news')){const u=new URL(a.href);u.hash=location.hash;a.href=u.href}if(v==='home'&&a.dataset.localeChoice==='en'){const u=new URL(a.href);u.searchParams.set('lang','en');a.href=u.href}a.addEventListener('click',()=>{if(v==='home'||v==='news'){const dest=new URL(a.href), current=new URL(location.href);for(const k of ['sort','period','topic','date']){if(current.searchParams.has(k))dest.searchParams.set(k,current.searchParams.get(k));else dest.searchParams.delete(k)}a.href=dest.href}try{localStorage.setItem('rr.interface.locale',a.dataset.localeChoice)}catch{}})});
const modes=['trending','hot','new','top'], periods={all:Infinity,week:7,month:30,year:365}, day=864e5;
const selectedMode=modes.includes(qs.get('sort'))?qs.get('sort'):'front';
const topWindow=Object.hasOwn(periods,qs.get('period'))?qs.get('period'):'all';
const activityKey='rr.reading.local.v1', storyID=a=>[a.show,a.lang,a.key].join('/');
function activity(){try{const data=JSON.parse(localStorage.getItem(activityKey)||'{}');return data&&typeof data==='object'&&!Array.isArray(data)?data:{}}catch{return {}}}
if(v==='article'&&!document.querySelector('meta[name=robots]')){
 try{const key=location.pathname.slice((B+'/articles/').length).replace(/\/$/,''), now=Date.now(), state=activity();
 if(/^[\w-]+\/(?:es|en)\/[\w-]+$/.test(key)){const prev=Array.isArray(state[key])?state[key]:[];
 if(!prev.some(n=>typeof n==='number'&&now-n<60e3&&now>=n)){
  state[key]=[now,...prev.filter(n=>typeof n==='number'&&now-n<=365*day&&now>=n)].slice(0,60);
  const all=Object.entries(state).filter(([,a])=>Array.isArray(a)).sort((a,b)=>(b[1][0]||0)-(a[1][0]||0)).slice(0,500);
  localStorage.setItem(activityKey,JSON.stringify(Object.fromEntries(all)));
 }}
 }catch{}
}
const revision=a=>Date.parse((a.published||'')+'T00:00:00Z')||0;
function discovery(rows){
 let mode=selectedMode, period=topWindow, topic=Object.hasOwn(window.RR_TOPICS,qs.get('topic'))?qs.get('topic'):'all', basis=qs.get('date')==='original'?'original':'site';
 const topics=by('story-topic'), dates=by('date-basis'), filterBox=by('discovery-filter-toggle');
 if(filterBox&&(period!=='all'||topic!=='all'||basis==='original'))filterBox.open=true;
 const topical={deployments:/\b(?:deployment|deploy(?:ed|s|ing)?|rollout|pilot|dispatch|despliegue|implementaci[oó]n)\b/i,fundraising:/\b(?:fundrais\w*|funding|capital raise|series [a-g]|financiaci[oó]n|levantamiento de capital)\b/i};
 function relevant(a){
  if(topic==='all')return true;
  if(window.RR_TOPICS[topic][2].split(' ').includes(a.show))return true;
  return topical[topic]?.test(a.title+' '+a.description)||false;
 }
 const nav=[...document.querySelectorAll('[data-sort-mode]')], select=by('top-window'), windowBox=by('rank-window'), note=by('discovery-note'), out=by('archive-results');
 if(!out)return;
 function update(){
  const now=Date.now(), history=activity();
  document.body.dataset.newsOrder=mode==='front'&&(topic!=='all'||period!=='all'||basis==='original')?'filtered':mode;
  const start=period==='all'?-Infinity:now-periods[period]*day;
  const chosen=a=>basis==='original'?(Date.parse(a.original+'T00:00:00Z')||0):revision(a);
  const recent=rows.filter(a=>relevant(a)&&chosen(a)>=start);
  const score=a=>{
   const opens=(Array.isArray(history[storyID(a)])?history[storyID(a)]:[]).filter(n=>typeof n==='number'&&n<=now&&n>=start);
   const age=Math.max(0,(now-revision(a))/day);
   if(mode==='top')return opens.length;
   if(mode==='hot')return opens.reduce((n,x)=>n+1/(1+(now-x)/day),0)/(1+age*.1);
   if(mode==='trending'){
    const last=opens.filter(n=>now-n<=2*day).length;
    const previous=opens.filter(n=>now-n>2*day&&now-n<=8*day).length;
    return last?Math.max(.01,last-previous/3)/(1+age*.18):0;
   }return 0;
  };
  const sorted=recent.map((a,i)=>({a,i,score:score(a)})).sort((a,b)=>b.score-a.score||chosen(b.a)-chosen(a.a)||a.i-b.i);
  if(note){note.hidden=mode==='front';note.textContent=mode==='front'?'':t[(mode==='top'?'best':mode)+'_note'];if(mode!=='front'&&mode!=='new'&&!sorted.some(x=>x.score>0))note.append(' '+t.no_activity)}
  for(const tab of nav){if(tab.dataset.sortMode===mode)tab.setAttribute('aria-current','true');else tab.removeAttribute('aria-current')}
  windowBox.hidden=false;select.value=period;topics.value=topic;dates.value=basis;
  out.replaceChildren(...(sorted.length?(v==='home'&&mode==='front'?sorted.slice(0,10):sorted).map(({a})=>makeStory(a,'archive-story')):[el('p',t.no_period,'muted')]));
 }
 function change(next,range){
  mode=next;period=range;const url=new URL(location.href);if(mode==='front')url.searchParams.delete('sort');else url.searchParams.set('sort',mode);url.hash='';if(period!=='all')url.searchParams.set('period',period);else url.searchParams.delete('period');
  if(topic!=='all')url.searchParams.set('topic',topic);else url.searchParams.delete('topic');
  if(basis==='original')url.searchParams.set('date',basis);else url.searchParams.delete('date');
  if(url.href!==location.href)history.pushState(null,'',url.href);update();
 }
 for(const tab of nav)tab.addEventListener('click',e=>{if(e.button||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;e.preventDefault();tab.dataset.sortMode==='front'?(topic='all',basis='site',change('front','all')):change(tab.dataset.sortMode,period)});
 select.addEventListener('change',()=>change(mode,select.value));
 topics.addEventListener('change',()=>{topic=topics.value;change(mode,period)});
 dates.addEventListener('change',()=>{basis=dates.value;change(mode,period)});
 addEventListener('popstate',()=>{const p=new URLSearchParams(location.search);mode=modes.includes(p.get('sort'))?p.get('sort'):'front';period=Object.hasOwn(periods,p.get('period'))?p.get('period'):'all';topic=Object.hasOwn(window.RR_TOPICS,p.get('topic'))?p.get('topic'):'all';basis=p.get('date')==='original'?'original':'site';update()});
 update();
}


const menu=document.querySelector('.lang-menu');document.addEventListener('click',e=>{if(menu?.open&&!menu.contains(e.target))menu.open=false});menu?.addEventListener('keydown',e=>{if(e.key==='Escape'){menu.open=false;menu.querySelector('summary').focus()}});
if(by('q'))by('q').value=query;
function player(section){const audio=section.querySelector('audio');if(!audio||section.dataset.enhanced)return;section.dataset.enhanced='true';const btn=el('button','▶ '+t.play,'btn primary'), seek=el('input'), timer=el('span','0:00','rr-time');seek.type='range';seek.min=0;seek.max=1;seek.step=.25;seek.value=0;seek.disabled=true;seek.setAttribute('aria-label',t.seek);btn.type='button';
const stamp=x=>Math.floor(x/60)+':'+String(Math.floor(x%60)).padStart(2,'0');
const reset=()=>{btn.textContent=(audio.paused?'▶ '+t.play:'❚❚ '+t.pause);btn.setAttribute('aria-label',audio.paused?t.play:t.pause);if(Number.isFinite(audio.duration)&&audio.duration>0){seek.disabled=false;seek.max=audio.duration;seek.value=audio.currentTime;timer.textContent=stamp(audio.currentTime)+' / '+stamp(audio.duration)}};
['play','pause','loadedmetadata','timeupdate','ended'].forEach(x=>audio.addEventListener(x,reset));btn.addEventListener('click',()=>audio.paused?audio.play().catch(()=>{audio.controls=true;audio.hidden=false}):audio.pause());seek.addEventListener('input',()=>audio.currentTime=Number(seek.value));audio.controls=false;audio.hidden=true;const line=el('div',null,'rr-player-ui');line.append(btn,seek,timer);section.prepend(line);
}
document.querySelectorAll('[data-player]').forEach(player);
const feedOf=(id)=>'shows/'+id+(l==='es'?'/es':'')+'/feed.xml';
const safeAudio=s=>{try{const u=new URL(s,location.href);return u.origin===location.origin&&u.pathname.startsWith(B+'/audio/')&&u.pathname.endsWith('.mp3')}catch{return false}};
async function showDetail(id){const out=by('show-results');if(by('directory-tools'))by('directory-tools').hidden=true;try{const xml=new DOMParser().parseFromString(await(await load(feedOf(id))).text(),'application/xml');const channel=xml.querySelector('channel');if(!channel||xml.querySelector('parsererror'))throw Error('rss');const val=(x,n)=>x.querySelector(n)?.textContent||'', title=val(channel,'title'), pane=el('section',null,'show-detail');const heading=el('h2',title);const back=link(route(v==='listen'?'listen':'shows'),t.back_shows,'back-link');pane.append(back);const cover=val(channel,'image > url');if(cover&&new URL(cover,location.href).origin===location.origin&&new URL(cover,location.href).pathname.startsWith(B+'/shows/')){const img=el('img');img.src=cover;img.alt='';img.width=96;img.height=96;img.addEventListener('error',()=>img.remove());pane.append(img)}pane.append(heading,el('p',val(channel,'description')),link(B+'/'+feedOf(id),t.feed,'btn'),el('h3',t.episodes));const items=[...channel.querySelectorAll('item')];if(!items.length)pane.append(el('p',t.notlive,'muted'));
for(const row of items){const box=el('article',null,'show-episode');const label=val(row,'title');box.append(el('h3',label),el('p',val(row,'description'),'muted'));const src=row.querySelector('enclosure')?.getAttribute('url');if(src&&safeAudio(src)){const play=el('section',null,'rr-player');const a=el('audio');a.src=src;a.controls=true;a.preload='none';a.setAttribute('aria-label',t.listen+': '+label);play.append(a,link(src,t.open_audio));box.append(play);player(play)}pane.append(box)}out.replaceChildren(pane);
}catch{out.replaceChildren(el('p',t.unavailable),link(route('shows'),t.overview,'btn'))}}
async function shows(){const index=await(await load('site/show-locales.json')).json();const rows=index[l]||{};const preferred=['robot-foundation-models','humanoid-dispatch','the-robot-cell','autonomous-delivery-vans','robotics-capital'];if(by('topic-links'))by('topic-links').replaceChildren(...preferred.filter(k=>rows[k]).map(k=>link(route('shows')+'?show='+k,rows[k].title,'chip')));for(const x of document.querySelectorAll('[data-show-label]'))if(rows[x.dataset.showLabel])x.textContent=rows[x.dataset.showLabel].title;
if(!by('show-results'))return;if(show&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(show))return showDetail(show);
const shelf=by('locale-feature');
if(shelf){
 const catalog=await(await load('site/catalog.json')).json();
 const chosen=Array.from(new Map(catalog.filter(a=>a.lang===l&&a.audio).map(a=>[a.show,a]).reverse()).values()).reverse().slice(0,3);
 if(chosen.length){const list=el('ul');for(const a of chosen){const li=el('li');li.append(el('small',rows[a.show]?.title||a.show_name),link(article(a)+'#listen',a.title));list.append(li)}shelf.replaceChildren(el('h2',t.featured_audio),list);shelf.hidden=false}
}
const input=by('filter-shows'), count=by('directory-count'), out=by('show-results');
 function render(){const filter=input?.value.trim()||query;const entries=Object.entries(rows).filter(([id,r])=>!filter||norm(r.title+' '+r.description).includes(norm(filter))).sort((a,b)=>a[1].title.localeCompare(b[1].title,l));
 if(count)count.textContent=entries.length+' '+t.results;
 const cards=entries.map(([id,r])=>{const card=el('article',null,'directory-card');const h=el('h3');h.append(link(route(v==='listen'?'listen':'shows')+'?show='+id,r.title));const rss=link(B+'/'+feedOf(id),t.rss_short,'directory-rss');rss.setAttribute('aria-label',t.feed+': '+r.title);card.append(h,el('p',r.description,'muted'),rss);return card;});
 out.replaceChildren(...(cards.length?cards:[el('p',t.empty,'muted')]));}
 input?.addEventListener('input',render);render();}
const storyPhotos={
 'ohio-hb1034-introduced-2026-10-28':{file:'waymo',en:'A Waymo vehicle in San Francisco, 2023. File photo.',es:'Vehículo de Waymo en San Francisco, 2023. Foto de archivo.',credit:'Dllu',page:'https://commons.wikimedia.org/wiki/File:Waymo_Jaguar_I-Pace_in_San_Francisco_2023_dllu.jpg',license:'https://creativecommons.org/licenses/by/4.0/',licenseName:'CC BY 4.0'},
 'westinghouse-docking-1970-12-29':{file:'noaa',en:'NOAA’s Deep Discoverer, 2026. A modern ROV, not the 1970 prototype.',es:'Deep Discoverer de la NOAA, 2026. Vehículo actual, no el diseño de 1970.',credit:'NOAA Ocean Exploration',page:'https://oceanexplorer.noaa.gov/multimedia/deep-discoverer-at-work/'},
 'turner-baggage-routing-1970-07-14':{file:'baggage',en:'Baggage claim at Zurich Airport, 2023. File photo.',es:'Recogida de equipaje en Zúrich, 2023. Foto de archivo.',credit:'Asurnipal',page:'https://commons.wikimedia.org/wiki/File:Zuerich_airport-Baggage_handling_system-02ASD.jpg',license:'https://creativecommons.org/licenses/by-sa/4.0/',licenseName:'CC BY-SA 4.0'}
};
function deskArt(a,cls){if(!['lead-story','secondary-story','archive-story'].includes(cls))return null;const r=storyPhotos[a.key];if(!r){
 const cover=link(article(a),null,'photo-link');cover.setAttribute('aria-label',t.read+': '+a.title);
 const figure=el('figure',null,'editorial-photo episode-thumbnail'), img=el('img');img.src=article(a)+'cover.svg';img.alt='';img.width=1040;img.height=585;img.loading=cls==='lead-story'?'eager':'lazy';img.decoding='async';cover.append(img);figure.append(cover);img.addEventListener('error',()=>figure.remove());return figure;
 }
 const figure=el('figure',null,'editorial-photo');figure.dataset.photo=r.file;
 const img=el('img');img.src=B+'/site/photo-'+r.file+'.jpg';img.alt=r[l];img.width=1180;img.height=664;img.decoding='async';img.loading=cls==='lead-story'?'eager':'lazy';if(cls==='lead-story')img.fetchPriority='high';
 const cap=el('figcaption');cap.append(document.createTextNode(r[l]+' '),link(r.page,r.credit));
 if(r.license)cap.append(document.createTextNode(' · '),link(r.license,r.licenseName),document.createTextNode(l==='es'?' · recorte':' · cropped'));
 const cover=link(article(a),null,'photo-link');cover.setAttribute('aria-label',t.read+': '+a.title);cover.append(img);figure.append(cover,cap);img.addEventListener('error',()=>figure.remove());return figure;}
function makeStory(a,cls){const x=el('article',null,cls);const k=el('p',a.show_name,'eyebrow');k.dataset.showLabel=a.show;
const title=el('h3');title.append(link(article(a),a.title));const time=el('time',new Intl.DateTimeFormat(l,{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(a.original+'T12:00:00Z')));time.dateTime=a.original;
const meta=el('div',null,'story-meta');meta.append(el('span','Robot Radio','desk-byline'),el('span','·'),time);if(a.audio)meta.append(el('span','·'),link(article(a)+'#listen',t.listen,'listen-link'));
const figure=deskArt(a,cls);if(figure)x.append(figure);x.append(k,title,el('p',a.description,'summary'),meta);return x}
async function stories(){if(!by('story-results'))return;const catalog=await(await load('site/catalog.json')).json();const picked=catalog.filter(a=>a.lang===l&&find(a.title+' '+a.description+' '+a.paragraphs.join(' ')));
if(!picked.length){by('all-stories')?.setAttribute('hidden','');return msg('story-results','empty');}
if(v==='home'||v==='news'){
 const photos=picked.filter(x=>storyPhotos[x.key]).slice(0,3);const front=[...photos,...picked.filter(x=>!photos.includes(x))].slice(0,3);
 const remaining=picked.filter(x=>!front.includes(x));const rail=el('aside',null,'desk-rail headline-list');
 rail.append(el('h2',t.rail_v8));for(const a of remaining.slice(0,6))rail.append(makeStory(a,'headline'));
 const lead=el('div',null,'front-stack');lead.append(makeStory(front[0],'lead-story'));
 const second=el('div',null,'front-secondaries');for(const a of front.slice(1))second.append(makeStory(a,'secondary-story'));
 const grid=by('story-results');
 if(!remaining.length){
  const lists=(await(await load('site/show-locales.json')).json())[l]||{};
  for(const key of ['robot-foundation-models','orbit-workshop','robotics-capital','the-robot-cell','warehouse-on-wheels']){
   const info=lists[key];if(!info)continue;
   const row=el('article',null,'headline suggested-show'), title=el('h3');
   title.append(link(route('shows')+'?show='+key,info.title));row.append(title,el('small',t.shows,'story-meta'));rail.append(row);
  }
 }
 if(front.length===1){grid.classList.add('sparse-edition');grid.replaceChildren(lead,rail);}else grid.replaceChildren(lead,second,rail);
 discovery(picked);
}else by('story-results').replaceChildren(...picked.map(a=>makeStory(a,'story-card')));}

const run=async()=>{try{await stories()}catch{msg('story-results','failed')}try{await shows()}catch{msg('show-results','failed')}};run();
})();
